import {
  AVATARS,
  CANVAS_BACKGROUND,
  DRAWER_POINTS,
  MAX_PLAYERS,
  MAX_POINTS_PER_TURN,
  MIN_PLAYERS_TO_START,
  WINNING_SCORE,
  type Ack,
  type Avatar,
  type ChatMessage,
  type ErrorCode,
  type Phase,
  type PublicGameState,
  type PublicRoomState,
  type RoomSettings,
  type ServerToClientEvents,
  type Stroke,
  type StrokeChunk,
} from "@rabisco/shared";
import { randomId } from "../ids";
import { maxHintsFor, pointsForGuessPosition } from "../game/scoring";
import { checkGuess, letterPositions, maskWord, normalizeText } from "../game/text";
import { pickWord, type WordEntry } from "../game/words";

type ServerEvent = keyof ServerToClientEvents;
type EventArgs<E extends ServerEvent> = Parameters<ServerToClientEvents[E]>;

/** Abstração do transporte, para que as regras não dependam do Socket.IO. */
export interface Broadcaster {
  toRoom<E extends ServerEvent>(code: string, event: E, ...args: EventArgs<E>): void;
  toRoomExcept<E extends ServerEvent>(code: string, socketId: string, event: E, ...args: EventArgs<E>): void;
  toSocket<E extends ServerEvent>(socketId: string, event: E, ...args: EventArgs<E>): void;
}

export interface RoomOptions {
  words: readonly WordEntry[];
  turnDurationMs: number;
  turnEndDurationMs: number;
  /** Tempo de tolerância para um jogador desconectado voltar antes de ser tratado como ausente. */
  disconnectGraceMs: number;
  /** Intervalo mínimo entre palpites do mesmo jogador. */
  guessCooldownMs: number;
  /** Pontuação que encerra a partida (padrão: WINNING_SCORE). */
  winningScore?: number;
  random?: () => number;
}

type Timer = ReturnType<typeof setTimeout>;

interface Player {
  id: string;
  token: string;
  nickname: string;
  avatar: Avatar;
  score: number;
  socketId: string | null;
  lastGuessAt: number;
  disconnectTimer: Timer | null;
  photo: string | null;
}

interface Turn {
  drawerId: string;
  word: WordEntry;
  endsAt: number;
  guessedIds: string[];
  turnPoints: Record<string, number>;
  revealed: Set<number>;
  maxHints: number;
  strokes: Stroke[];
  strokeIndex: Map<string, Stroke>;
  totalPoints: number;
  skipped: boolean;
}

interface Game {
  order: string[];
  turnIndex: number;
  turn: Turn | null;
  /** Alguém alcançou a meta: o turno atual é o último. */
  decided: boolean;
}

export type Result<T> = Ack<T>;

const ERROR_MESSAGES: Record<ErrorCode, string> = {
  INVALID_PAYLOAD: "Dados inválidos.",
  ROOM_NOT_FOUND: "Sala não encontrada. Confira o código.",
  ROOM_FULL: `Sala cheia (máximo de ${MAX_PLAYERS} jogadores).`,
  NICKNAME_TAKEN: "Esse apelido já está em uso nesta sala.",
  GAME_IN_PROGRESS: "A partida já começou. Aguarde ela terminar para entrar.",
  NOT_IN_ROOM: "Você não está nesta sala.",
  NOT_HOST: "Somente o anfitrião pode fazer isso.",
  NOT_ENOUGH_PLAYERS: `São necessários pelo menos ${MIN_PLAYERS_TO_START} jogadores conectados.`,
  INVALID_PHASE: "Ação indisponível neste momento.",
};

export function fail(error: ErrorCode, message = ERROR_MESSAGES[error]): { ok: false; error: ErrorCode; message: string } {
  return { ok: false, error, message };
}

const MAX_CHAT_HISTORY = 50;

export class Room {
  phase: Phase = "lobby";
  hostId: string | null = null;
  settings: RoomSettings = { difficulty: "misto", music: null };

  private readonly players = new Map<string, Player>();
  private readonly socketToPlayer = new Map<string, string>();
  private readonly screens = new Set<string>();
  private readonly usedWords = new Set<string>();
  private chat: ChatMessage[] = [];
  private game: Game | null = null;
  private phaseTimer: Timer | null = null;

  constructor(
    readonly code: string,
    private readonly out: Broadcaster,
    private readonly options: RoomOptions,
  ) {}

  // ---------------------------------------------------------------- conexão

  addPlayer(socketId: string, nickname: string): Result<{ playerId: string; token: string }> {
    if (this.phase !== "lobby" && this.phase !== "gameOver") return fail("GAME_IN_PROGRESS");
    if (this.players.size >= MAX_PLAYERS) return fail("ROOM_FULL");
    const key = normalizeText(nickname);
    for (const p of this.players.values()) {
      if (normalizeText(p.nickname) === key) return fail("NICKNAME_TAKEN");
    }

    const player: Player = {
      id: randomId(6),
      token: randomId(18),
      nickname,
      avatar: this.nextAvatar(),
      score: 0,
      socketId,
      lastGuessAt: 0,
      disconnectTimer: null,
      photo: null,
    };
    this.players.set(player.id, player);
    this.socketToPlayer.set(socketId, player.id);
    if (!this.hostId) this.hostId = player.id;

    this.system(`${nickname} entrou na sala`);
    this.broadcastState();
    this.sendSnapshot(socketId);
    return { ok: true, data: { playerId: player.id, token: player.token } };
  }

  /** Reconecta um jogador existente pelo token secreto. Retorna null se o token não pertence à sala. */
  rejoin(socketId: string, token: string): { playerId: string; token: string } | null {
    const player = [...this.players.values()].find((p) => p.token === token);
    if (!player) return null;

    if (player.socketId) this.socketToPlayer.delete(player.socketId);
    if (player.disconnectTimer) clearTimeout(player.disconnectTimer);
    player.disconnectTimer = null;
    player.socketId = socketId;
    this.socketToPlayer.set(socketId, player.id);
    if (!this.hostId) this.hostId = player.id;

    this.broadcastState();
    this.sendSnapshot(socketId);
    return { playerId: player.id, token: player.token };
  }

  addScreen(socketId: string): void {
    this.screens.add(socketId);
    this.sendSnapshot(socketId);
  }

  /** Socket caiu (rede, tela bloqueada, recarregou). O jogador tem um tempo para voltar. */
  handleDisconnect(socketId: string): void {
    if (this.screens.delete(socketId)) return;
    const player = this.playerBySocket(socketId);
    this.socketToPlayer.delete(socketId);
    if (!player || player.socketId !== socketId) return;

    player.socketId = null;
    player.disconnectTimer = setTimeout(() => this.onGraceExpired(player.id), this.options.disconnectGraceMs);
    this.broadcastState();
  }

  /** Saída voluntária: remove o jogador imediatamente. */
  leave(socketId: string): void {
    if (this.screens.delete(socketId)) return;
    const player = this.playerBySocket(socketId);
    if (player) this.removePlayer(player.id);
  }

  connectedCount(): number {
    return this.screens.size + this.connectedPlayers().length;
  }

  playerIdForSocket(socketId: string): string | null {
    return this.socketToPlayer.get(socketId) ?? null;
  }

  dispose(): void {
    this.clearPhaseTimer();
    for (const p of this.players.values()) {
      if (p.disconnectTimer) clearTimeout(p.disconnectTimer);
    }
  }

  setPhoto(socketId: string, photo: string | null): boolean {
    const player = this.playerBySocket(socketId);
    if (!player) return false;
    player.photo = photo;
    this.broadcastPhotos();
    return true;
  }

  // ---------------------------------------------------------------- lobby

  updateSettings(socketId: string, settings: Partial<RoomSettings>): Result<null> {
    const check = this.requireHost(socketId);
    if (!check.ok) return check;
    if (this.phase !== "lobby" && this.phase !== "gameOver") return fail("INVALID_PHASE");
    this.settings = { ...this.settings, ...settings };
    this.broadcastState();
    return { ok: true, data: null };
  }

  startGame(socketId: string): Result<null> {
    const check = this.requireHost(socketId);
    if (!check.ok) return check;
    if (this.phase !== "lobby" && this.phase !== "gameOver") return fail("INVALID_PHASE");

    const connected = this.connectedPlayers();
    if (connected.length < MIN_PLAYERS_TO_START) return fail("NOT_ENOUGH_PLAYERS");

    this.dropDisconnectedPlayers();
    for (const p of this.players.values()) p.score = 0;

    const order = this.shuffle(connected.map((p) => p.id));
    this.game = {
      order,
      turnIndex: -1,
      turn: null,
      decided: false,
    };
    this.system("A partida começou! 🎉");
    this.nextTurn();
    return { ok: true, data: null };
  }

  backToLobby(socketId: string): Result<null> {
    const check = this.requireHost(socketId);
    if (!check.ok) return check;
    if (this.phase !== "gameOver") return fail("INVALID_PHASE");

    this.clearPhaseTimer();
    this.dropDisconnectedPlayers();
    for (const p of this.players.values()) p.score = 0;
    this.game = null;
    this.phase = "lobby";
    this.out.toRoom(this.code, "draw:clear");
    this.broadcastState();
    return { ok: true, data: null };
  }

  // ---------------------------------------------------------------- desenho

  drawChunk(socketId: string, chunk: StrokeChunk): boolean {
    const turn = this.activeTurnForDrawer(socketId);
    if (!turn) return false;
    if (turn.totalPoints + chunk.points.length > MAX_POINTS_PER_TURN) return false;

    let stroke = turn.strokeIndex.get(chunk.strokeId);
    if (!stroke) {
      stroke = {
        strokeId: chunk.strokeId,
        tool: chunk.tool,
        color: chunk.tool === "eraser" ? CANVAS_BACKGROUND : chunk.color,
        size: chunk.size,
        points: [],
      };
      turn.strokes.push(stroke);
      turn.strokeIndex.set(stroke.strokeId, stroke);
    }
    stroke.points.push(...chunk.points);
    turn.totalPoints += chunk.points.length;

    this.out.toRoomExcept(this.code, socketId, "draw:chunk", {
      strokeId: stroke.strokeId,
      tool: stroke.tool,
      color: stroke.color,
      size: stroke.size,
      points: chunk.points,
    });
    return true;
  }

  clearCanvas(socketId: string): boolean {
    const turn = this.activeTurnForDrawer(socketId);
    if (!turn) return false;
    turn.strokes = [];
    turn.strokeIndex.clear();
    turn.totalPoints = 0;
    this.out.toRoomExcept(this.code, socketId, "draw:clear");
    return true;
  }

  // ---------------------------------------------------------------- dicas

  /** O desenhista revela uma letra aleatória ainda escondida, respeitando o limite do turno. */
  giveHint(socketId: string): boolean {
    const turn = this.activeTurnForDrawer(socketId);
    if (!turn || turn.revealed.size >= turn.maxHints) return false;
    const hidden = letterPositions(turn.word.word).filter((i) => !turn.revealed.has(i));
    const random = this.options.random ?? Math.random;
    const position = hidden[Math.floor(random() * hidden.length)];
    if (position === undefined) return false;

    turn.revealed.add(position);
    const drawer = this.players.get(turn.drawerId);
    this.system(`💡 ${drawer?.nickname ?? "O desenhista"} deu uma dica!`);
    this.broadcastState();
    return true;
  }

  /** O desenhista passa a vez: a palavra é revelada e quem já acertou mantém os pontos. */
  skipTurn(socketId: string): boolean {
    const turn = this.activeTurnForDrawer(socketId);
    if (!turn) return false;
    turn.skipped = true;
    const drawer = this.players.get(turn.drawerId);
    this.system(`⏭️ ${drawer?.nickname ?? "O desenhista"} passou a vez`);
    this.endTurn();
    return true;
  }

  // ---------------------------------------------------------------- palpites

  /**
   * Valida um palpite. Todo o processamento é síncrono, então dois acertos
   * "simultâneos" são serializados pelo event loop e recebem posições distintas.
   */
  guess(socketId: string, text: string): "correct" | "accent" | "wrong" | "ignored" {
    const turn = this.game?.turn;
    const player = this.playerBySocket(socketId);
    if (this.phase !== "drawing" || !turn || !player) return "ignored";
    if (player.id === turn.drawerId || turn.guessedIds.includes(player.id)) return "ignored";

    const now = Date.now();
    if (now - player.lastGuessAt < this.options.guessCooldownMs) return "ignored";
    player.lastGuessAt = now;

    const result = checkGuess(text, turn.word.word);
    // Only the guesser hears about a near miss: in the chat it would give the word away.
    if (result === "accent") {
      this.out.toSocket(socketId, "guess:accent");
      return "accent";
    }
    if (result === "wrong") {
      this.pushChat({ id: randomId(6), kind: "guess", playerId: player.id, nickname: player.nickname, text });
      return "wrong";
    }

    const points = pointsForGuessPosition(turn.guessedIds.length);
    turn.guessedIds.push(player.id);
    player.score += points;
    turn.turnPoints[player.id] = points;

    const drawer = this.players.get(turn.drawerId);
    if (drawer && turn.turnPoints[drawer.id] === undefined) {
      drawer.score += DRAWER_POINTS;
      turn.turnPoints[drawer.id] = DRAWER_POINTS;
    }

    this.pushChat({ id: randomId(6), kind: "correct", playerId: player.id, nickname: player.nickname, points });
    const reachedGoal = [...this.players.values()].some((p) => p.score >= this.winningScore);
    if (reachedGoal && this.game) this.game.decided = true;
    this.broadcastState();
    // Quem alcança a meta encerra o turno na hora: ninguém mais pontua.
    if (reachedGoal || this.everyoneGuessed(turn)) this.endTurn();
    return "correct";
  }

  // ---------------------------------------------------------------- estado público

  getPublicState(): PublicRoomState {
    return {
      code: this.code,
      phase: this.phase,
      hostId: this.hostId,
      players: [...this.players.values()].map((p) => ({
        id: p.id,
        nickname: p.nickname,
        avatar: p.avatar,
        score: p.score,
        connected: p.socketId !== null,
      })),
      settings: { ...this.settings },
      game: this.publicGame(),
      serverNow: Date.now(),
    };
  }

  private get winningScore(): number {
    return this.options.winningScore ?? WINNING_SCORE;
  }

  private publicGame(): PublicGameState | null {
    const game = this.game;
    const turn = game?.turn;
    if (!game || !turn || this.phase === "lobby" || this.phase === "gameOver") return null;
    const playersPerRound = game.order.length;
    return {
      round: Math.floor(game.turnIndex / playersPerRound) + 1,

      turn: game.turnIndex + 1,
      winningScore: this.winningScore,
      drawerId: turn.drawerId,
      hint: maskWord(turn.word.word, turn.revealed),
      hintsUsed: turn.revealed.size,
      maxHints: turn.maxHints,
      category: turn.word.category,
      endsAt: turn.endsAt,
      guessedIds: [...turn.guessedIds],
      turnPoints: { ...turn.turnPoints },
      revealedWord: this.phase === "turnEnd" ? turn.word.word : null,
      skipped: turn.skipped,
    };
  }

  private broadcastState(): void {
    this.out.toRoom(this.code, "room:state", this.getPublicState());
  }

  private photos(): Record<string, string> {
    const photos: Record<string, string> = {};
    for (const p of this.players.values()) if (p.photo) photos[p.id] = p.photo;
    return photos;
  }

  private broadcastPhotos(): void {
    this.out.toRoom(this.code, "room:photos", this.photos());
  }

  /** Estado completo para quem acabou de entrar ou reconectar. */
  private sendSnapshot(socketId: string): void {
    this.out.toSocket(socketId, "room:state", this.getPublicState());
    this.out.toSocket(socketId, "chat:history", [...this.chat]);
    this.out.toSocket(socketId, "room:photos", this.photos());
    const turn = this.game?.turn;
    const showDrawing = turn && (this.phase === "drawing" || this.phase === "turnEnd");
    this.out.toSocket(socketId, "draw:sync", showDrawing ? turn.strokes.map((s) => ({ ...s, points: [...s.points] })) : []);
    if (turn && this.phase === "drawing" && this.playerIdForSocket(socketId) === turn.drawerId) {
      this.out.toSocket(socketId, "turn:word", {
        word: turn.word.word,
        category: turn.word.category,
        difficulty: turn.word.difficulty,
      });
    }
  }

  // ---------------------------------------------------------------- turnos

  private nextTurn(): void {
    this.clearPhaseTimer();
    const game = this.game;
    if (!game) return;

    if (game.decided) {
      this.finishGame();
      return;
    }

    // Gira pela ordem até achar alguém conectado; sem ninguém, encerra.
    let drawer: Player | undefined;
    for (let attempt = 0; attempt < game.order.length && !drawer; attempt++) {
      game.turnIndex++;
      const candidate = this.players.get(game.order[game.turnIndex % game.order.length] ?? "");
      if (candidate?.socketId) drawer = candidate;
    }
    if (!drawer) {
      this.finishGame();
      return;
    }

    const word = pickWord(this.options.words, this.settings.difficulty, this.usedWords, this.options.random);
    game.turn = {
      drawerId: drawer.id,
      word,
      endsAt: Date.now() + this.options.turnDurationMs,
      guessedIds: [],
      turnPoints: {},
      revealed: new Set(),
      maxHints: maxHintsFor(letterPositions(word.word).length),
      strokes: [],
      strokeIndex: new Map(),
      totalPoints: 0,
      skipped: false,
    };
    this.phase = "drawing";
    this.out.toRoom(this.code, "draw:clear");
    if (drawer.socketId) {
      this.out.toSocket(drawer.socketId, "turn:word", {
        word: word.word,
        category: word.category,
        difficulty: word.difficulty,
      });
    }
    this.system(`✏️ ${drawer.nickname} está desenhando`);
    this.broadcastState();
    this.phaseTimer = setTimeout(() => this.endTurn(), this.options.turnDurationMs);
  }

  private endTurn(): void {
    const turn = this.game?.turn;
    if (this.phase !== "drawing" || !turn) return;
    this.clearPhaseTimer();
    this.phase = "turnEnd";
    turn.endsAt = Date.now() + this.options.turnEndDurationMs;
    this.system(`A palavra era: ${turn.word.word}`);
    this.broadcastState();
    this.phaseTimer = setTimeout(() => this.nextTurn(), this.options.turnEndDurationMs);
  }

  private finishGame(): void {
    this.clearPhaseTimer();
    this.phase = "gameOver";
    if (this.game) this.game.turn = null;
    this.system("Fim de jogo! 🏆");
    this.broadcastState();
  }

  private everyoneGuessed(turn: Turn): boolean {
    const guessers = this.connectedPlayers().filter((p) => p.id !== turn.drawerId);
    return guessers.length > 0 && guessers.every((p) => turn.guessedIds.includes(p.id));
  }

  // ---------------------------------------------------------------- saída de jogadores

  private onGraceExpired(playerId: string): void {
    const player = this.players.get(playerId);
    if (!player || player.socketId) return;
    player.disconnectTimer = null;

    if (this.phase === "lobby") {
      this.removePlayer(playerId);
      return;
    }
    // Durante a partida o jogador é mantido (preserva a pontuação), mas deixa de bloquear o jogo.
    if (this.hostId === playerId) this.hostId = this.connectedPlayers()[0]?.id ?? this.hostId;
    this.afterPlayerGone(playerId);
    this.broadcastState();
  }

  private removePlayer(playerId: string): void {
    const player = this.players.get(playerId);
    if (!player) return;
    if (player.disconnectTimer) clearTimeout(player.disconnectTimer);
    if (player.socketId) this.socketToPlayer.delete(player.socketId);
    this.players.delete(playerId);
    if (player.photo) this.broadcastPhotos();

    if (this.hostId === playerId) {
      this.hostId = this.connectedPlayers()[0]?.id ?? [...this.players.keys()][0] ?? null;
    }
    this.system(`${player.nickname} saiu da sala`);
    this.afterPlayerGone(playerId);
    this.broadcastState();
  }

  /** Reavalia a partida quando um jogador deixa de participar. */
  private afterPlayerGone(playerId: string): void {
    if (this.phase !== "drawing" && this.phase !== "turnEnd") return;
    if (this.connectedPlayers().length < MIN_PLAYERS_TO_START) {
      this.finishGame();
      return;
    }
    const turn = this.game?.turn;
    if (this.phase === "drawing" && turn && (turn.drawerId === playerId || this.everyoneGuessed(turn))) {
      this.endTurn();
    }
  }

  private dropDisconnectedPlayers(): void {
    let photoRemoved = false;
    for (const p of [...this.players.values()]) {
      if (!p.socketId) {
        if (p.disconnectTimer) clearTimeout(p.disconnectTimer);
        this.players.delete(p.id);
        photoRemoved ||= p.photo !== null;
      }
    }
    if (photoRemoved) this.broadcastPhotos();
  }

  // ---------------------------------------------------------------- utilitários

  private requireHost(socketId: string): Result<Player> {
    const player = this.playerBySocket(socketId);
    if (!player) return fail("NOT_IN_ROOM");
    if (player.id !== this.hostId) return fail("NOT_HOST");
    return { ok: true, data: player };
  }

  private activeTurnForDrawer(socketId: string): Turn | null {
    const turn = this.game?.turn;
    if (this.phase !== "drawing" || !turn) return null;
    return this.playerIdForSocket(socketId) === turn.drawerId ? turn : null;
  }

  private playerBySocket(socketId: string): Player | undefined {
    const id = this.socketToPlayer.get(socketId);
    return id ? this.players.get(id) : undefined;
  }

  private isConnected(playerId: string): boolean {
    return Boolean(this.players.get(playerId)?.socketId);
  }

  private connectedPlayers(): Player[] {
    return [...this.players.values()].filter((p) => p.socketId !== null);
  }

  private nextAvatar(): Avatar {
    const used = new Set([...this.players.values()].map((p) => p.avatar.emoji));
    const free = AVATARS.find((a) => !used.has(a.emoji)) ?? AVATARS[this.players.size % AVATARS.length];
    return { ...(free ?? AVATARS[0]) };
  }

  private shuffle<T>(items: T[]): T[] {
    const random = this.options.random ?? Math.random;
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
    }
    return copy;
  }

  private system(text: string): void {
    this.pushChat({ id: randomId(6), kind: "system", text });
  }

  private pushChat(message: ChatMessage): void {
    this.chat.push(message);
    if (this.chat.length > MAX_CHAT_HISTORY) this.chat = this.chat.slice(-MAX_CHAT_HISTORY);
    this.out.toRoom(this.code, "chat:message", message);
  }

  private clearPhaseTimer(): void {
    if (this.phaseTimer) clearTimeout(this.phaseTimer);
    this.phaseTimer = null;
  }
}
