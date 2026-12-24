import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicRoomState, SecretWord, Stroke } from "@rabisco/shared";
import { Room, type RoomOptions } from "../src/rooms/Room";
import { createRecorder, TEST_OPTIONS } from "./helpers";

function setup(playerCount: number, options: Partial<RoomOptions> = {}) {
  const rec = createRecorder();
  const room = new Room("ABCD", rec.out, { ...TEST_OPTIONS, ...options });
  const ids: string[] = [];
  const tokens: string[] = [];
  for (let i = 0; i < playerCount; i++) {
    const result = room.addPlayer(`s${i}`, `Jogador ${i}`);
    if (!result.ok) throw new Error(result.message);
    ids.push(result.data.playerId);
    tokens.push(result.data.token);
  }
  const state = () => room.getPublicState();
  const socketOf = (playerId: string) => `s${ids.indexOf(playerId)}`;
  const drawerSocket = () => socketOf(state().game?.drawerId ?? "");
  const guesserSockets = () => ids.map((_, i) => `s${i}`).filter((s) => s !== drawerSocket());
  const secretFor = (socketId: string) =>
    rec.receivedBy(socketId).filter((e) => e.event === "turn:word").map((e) => e.payload as SecretWord).at(-1);
  return { rec, room, ids, tokens, state, socketOf, drawerSocket, guesserSockets, secretFor };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("criação de sala e entrada de jogadores", () => {
  it("o primeiro jogador vira anfitrião e todos aparecem no estado", () => {
    const { state, ids } = setup(3);
    expect(state().hostId).toBe(ids[0]);
    expect(state().players.map((p) => p.nickname)).toEqual(["Jogador 0", "Jogador 1", "Jogador 2"]);
    expect(state().phase).toBe("lobby");
  });

  it("impede apelidos duplicados ignorando maiúsculas e acentos", () => {
    const { room } = setup(0);
    expect(room.addPlayer("a", "João").ok).toBe(true);
    const dup = room.addPlayer("b", "  joao ");
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error).toBe("NICKNAME_TAKEN");
  });

  it("limita a 10 jogadores", () => {
    const { room } = setup(10);
    const extra = room.addPlayer("x", "Extra");
    expect(!extra.ok && extra.error).toBe("ROOM_FULL");
  });

  it("não expõe o token secreto no estado público", () => {
    const { state, tokens } = setup(2);
    expect(JSON.stringify(state())).not.toContain(tokens[0]);
  });

  it("não permite entrar durante a partida", () => {
    const { room } = setup(2);
    room.startGame("s0");
    const late = room.addPlayer("late", "Atrasado");
    expect(!late.ok && late.error).toBe("GAME_IN_PROGRESS");
  });
});

describe("início de partida", () => {
  it("somente o anfitrião inicia", () => {
    const { room, state } = setup(2);
    const result = room.startGame("s1");
    expect(!result.ok && result.error).toBe("NOT_HOST");
    expect(state().phase).toBe("lobby");
  });

  it("exige pelo menos dois jogadores", () => {
    const { room } = setup(1);
    const result = room.startGame("s0");
    expect(!result.ok && result.error).toBe("NOT_ENOUGH_PLAYERS");
  });

  it("inicia com um desenhista e o temporizador do servidor", () => {
    const { room, state, ids } = setup(3);
    expect(room.startGame("s0").ok).toBe(true);
    const game = state().game;
    expect(state().phase).toBe("drawing");
    expect(ids).toContain(game?.drawerId);
    expect(game?.winningScore).toBe(100);
    expect(game?.endsAt).toBe(Date.now() + TEST_OPTIONS.turnDurationMs);
  });

  it("apenas o anfitrião altera configurações", () => {
    const { room, state } = setup(2);
    expect(room.updateSettings("s1", { difficulty: "dificil" }).ok).toBe(false);
    expect(state().settings.difficulty).toBe("misto");
    expect(room.updateSettings("s0", { difficulty: "facil" }).ok).toBe(true);
    const music = { kind: "video" as const, id: "dQw4w9WgXcQ" };
    expect(room.updateSettings("s0", { music }).ok).toBe(true);
    // Partial updates keep the other fields.
    expect(room.getPublicState().settings).toEqual({ difficulty: "facil", music });
    expect(state().settings.difficulty).toBe("facil");
  });
});

describe("privacidade da palavra secreta", () => {
  it("só o desenhista recebe a palavra; o estado público não a contém", () => {
    const { room, state, rec, drawerSocket, guesserSockets, secretFor } = setup(3);
    room.startGame("s0");
    const secret = secretFor(drawerSocket());
    expect(secret?.word).toBeTruthy();

    for (const guesser of guesserSockets()) {
      const leaked = rec.receivedBy(guesser).some((e) => JSON.stringify(e.payload ?? null).includes(secret?.word ?? "???"));
      expect(leaked).toBe(false);
      expect(secretFor(guesser)).toBeUndefined();
    }
    expect(state().game?.revealedWord).toBeNull();
    expect(state().game?.hint).toMatch(/^[_\s-]+$/);
  });

  it("revela a palavra quando o turno termina", () => {
    const { room, state, drawerSocket, secretFor } = setup(2);
    room.startGame("s0");
    const secret = secretFor(drawerSocket());
    vi.advanceTimersByTime(TEST_OPTIONS.turnDurationMs);
    expect(state().phase).toBe("turnEnd");
    expect(state().game?.revealedWord).toBe(secret?.word);
  });
});

describe("desenho", () => {
  const chunk = { strokeId: "a1", tool: "pencil" as const, color: "#ff0000", size: 0.01, points: [[0.1, 0.2] as [number, number]] };

  it("aceita traços apenas do desenhista atual e repassa aos outros", () => {
    const { room, rec, drawerSocket, guesserSockets } = setup(3);
    room.startGame("s0");
    rec.reset();
    const guesser = guesserSockets()[0] ?? "";
    expect(room.drawChunk(guesser, chunk)).toBe(false);
    expect(room.drawChunk(drawerSocket(), chunk)).toBe(true);
    const relayed = rec.sent.filter((e) => e.event === "draw:chunk");
    expect(relayed).toHaveLength(1);
    expect(relayed[0]?.target).toEqual({ kind: "except", socketId: drawerSocket() });
  });

  it("envia o desenho completo para quem reconecta no meio do turno", () => {
    const { room, rec, drawerSocket, guesserSockets, tokens, socketOf, ids } = setup(2);
    room.startGame("s0");
    room.drawChunk(drawerSocket(), chunk);
    room.drawChunk(drawerSocket(), { ...chunk, points: [[0.3, 0.4]] });

    const guesser = guesserSockets()[0] ?? "";
    const guesserToken = tokens[ids.findIndex((id) => socketOf(id) === guesser)] ?? "";
    room.handleDisconnect(guesser);
    rec.reset();
    expect(room.rejoin("novo-socket", guesserToken)).not.toBeNull();
    const sync = rec.sent.find((e) => e.event === "draw:sync" && e.target.kind === "socket" && e.target.socketId === "novo-socket");
    const strokes = sync?.payload as Stroke[];
    expect(strokes).toHaveLength(1);
    expect(strokes[0]?.points).toEqual([[0.1, 0.2], [0.3, 0.4]]);
  });

  it("limpar o canvas apaga os traços guardados", () => {
    const { room, drawerSocket, guesserSockets, rec } = setup(2);
    room.startGame("s0");
    room.drawChunk(drawerSocket(), chunk);
    expect(room.clearCanvas(guesserSockets()[0] ?? "")).toBe(false);
    expect(room.clearCanvas(drawerSocket())).toBe(true);
    rec.reset();
    room.addScreen("tv");
    const sync = rec.sent.find((e) => e.event === "draw:sync");
    expect(sync?.payload).toEqual([]);
  });
});

describe("dicas", () => {
  const letters = (hint: string | undefined) => (hint ?? "").replace(/[_\s-]/g, "").length;

  it("só o desenhista revela letras, uma por vez, até o limite", () => {
    const { room, state, drawerSocket, guesserSockets, secretFor } = setup(2);
    room.startGame("s0");
    const word = secretFor(drawerSocket())?.word ?? "";
    const max = state().game?.maxHints ?? 0;
    expect(max).toBeGreaterThan(0);

    expect(room.giveHint(guesserSockets()[0] ?? "")).toBe(false);
    expect(letters(state().game?.hint)).toBe(0);

    for (let i = 1; i <= max; i++) {
      expect(room.giveHint(drawerSocket())).toBe(true);
      expect(state().game?.hintsUsed).toBe(i);
      expect(letters(state().game?.hint)).toBe(i);
    }
    expect(room.giveHint(drawerSocket())).toBe(false);

    // Cada letra revelada está na posição certa e a palavra nunca fica completa.
    const hint = state().game?.hint ?? "";
    expect(hint).toHaveLength(word.length);
    [...hint].forEach((char, i) => {
      if (char !== "_") expect(char).toBe(word[i]);
    });
    expect(hint).toContain("_");
  });

  it("dicas não valem fora do turno e zeram no próximo", () => {
    const { room, state, drawerSocket } = setup(2);
    room.startGame("s0");
    room.giveHint(drawerSocket());
    vi.advanceTimersByTime(TEST_OPTIONS.turnDurationMs);
    expect(state().phase).toBe("turnEnd");
    expect(room.giveHint(drawerSocket())).toBe(false);
    vi.advanceTimersByTime(TEST_OPTIONS.turnEndDurationMs);
    expect(state().game?.hintsUsed).toBe(0);
  });
});

describe("acentos nos palpites", () => {
  it("palpite sem acento não pontua nem aparece no chat; só quem errou é avisado", () => {
    const { room, rec, state, guesserSockets } = setup(3, {
      words: [{ word: "Árvore de Natal", category: "Natal", difficulty: "facil" }],
    });
    room.startGame("s0");
    const word = "Árvore de Natal";
    const plain = "arvore de natal";
    const guesser = guesserSockets()[0] ?? "";
    const other = guesserSockets()[1] ?? "";

    rec.reset();
    expect(room.guess(guesser, plain)).toBe("accent");
    expect(rec.receivedBy(guesser).some((e) => e.event === "guess:accent")).toBe(true);
    expect(rec.receivedBy(other).some((e) => e.event === "guess:accent" || JSON.stringify(e.payload ?? null).includes(plain))).toBe(false);
    expect(state().game?.guessedIds).toEqual([]);
    vi.advanceTimersByTime(TEST_OPTIONS.guessCooldownMs);
    expect(room.guess(guesser, word)).toBe("correct");
  });
});

describe("fotos", () => {
  const PHOTO = "data:image/jpeg;base64,/9j/AAAA";
  const photosFor = (rec: ReturnType<typeof setup>["rec"], socketId: string) =>
    rec.receivedBy(socketId).filter((e) => e.event === "room:photos").map((e) => e.payload as Record<string, string>).at(-1);

  it("distribui a foto do jogador para a sala e para quem entra depois", () => {
    const { room, rec, ids } = setup(2);
    expect(room.setPhoto("s1", PHOTO)).toBe(true);
    expect(photosFor(rec, "s0")).toEqual({ [ids[1] ?? ""]: PHOTO });

    room.addPlayer("s9", "Novo");
    expect(photosFor(rec, "s9")).toEqual({ [ids[1] ?? ""]: PHOTO });
    expect(JSON.stringify(room.getPublicState())).not.toContain(PHOTO);
  });

  it("remove a foto quando o jogador apaga ou sai, e mantém ao reconectar", () => {
    const { room, rec, ids, tokens } = setup(3);
    room.setPhoto("s1", PHOTO);
    room.handleDisconnect("s1");
    room.rejoin("s1b", tokens[1] ?? "");
    expect(photosFor(rec, "s1b")).toEqual({ [ids[1] ?? ""]: PHOTO });

    room.setPhoto("s1b", null);
    expect(photosFor(rec, "s0")).toEqual({});

    room.setPhoto("s2", PHOTO);
    room.leave("s2");
    expect(photosFor(rec, "s0")).toEqual({});
    expect(room.setPhoto("desconhecido", PHOTO)).toBe(false);
  });
});

describe("passar a vez", () => {
  it("só o desenhista passa a vez; a palavra é revelada e o próximo desenha", () => {
    const { room, state, drawerSocket, guesserSockets, secretFor } = setup(3);
    room.startGame("s0");
    const first = state().game?.drawerId;
    const word = secretFor(drawerSocket())?.word ?? "";

    expect(room.skipTurn(guesserSockets()[0] ?? "")).toBe(false);
    expect(state().phase).toBe("drawing");

    expect(room.skipTurn(drawerSocket())).toBe(true);
    expect(state().phase).toBe("turnEnd");
    expect(state().game?.skipped).toBe(true);
    expect(state().game?.revealedWord).toBe(word);
    expect(room.skipTurn(drawerSocket())).toBe(false);

    vi.advanceTimersByTime(TEST_OPTIONS.turnEndDurationMs);
    expect(state().phase).toBe("drawing");
    expect(state().game?.drawerId).not.toBe(first);
    expect(state().game?.skipped).toBe(false);
  });

  it("quem já acertou mantém os pontos ao passar a vez", () => {
    const { room, state, drawerSocket, guesserSockets, secretFor } = setup(3);
    room.startGame("s0");
    const drawerId = state().game?.drawerId;
    room.guess(guesserSockets()[0] ?? "", secretFor(drawerSocket())?.word ?? "");
    room.skipTurn(drawerSocket());
    const scores = state().players.map((p) => (p.id === drawerId ? -p.score : p.score)).sort((a, b) => a - b);
    expect(scores).toEqual([-8, 0, 10]);
  });
});

describe("palpites e pontuação", () => {
  it("pontua por ordem de acerto (10/7/5/3) e dá 8 ao desenhista uma única vez", () => {
    const { room, state, drawerSocket, guesserSockets, secretFor } = setup(5);
    room.startGame("s0");
    const word = secretFor(drawerSocket())?.word ?? "";
    const drawerId = state().game?.drawerId;
    const guessers = guesserSockets();
    const order = guessers.slice(0, 3);

    for (const s of order) expect(room.guess(s, word.toUpperCase())).toBe("correct");

    const scores = Object.fromEntries(state().players.map((p) => [p.id, p.score]));
    const guesserIds = state().players.filter((p) => p.id !== drawerId).map((p) => p.id);
    expect(state().game?.guessedIds).toHaveLength(3);
    expect(state().game?.guessedIds.map((id) => scores[id])).toEqual([10, 7, 5]);
    expect(scores[drawerId ?? ""]).toBe(8);
    expect(guesserIds).toHaveLength(4);

    room.guess(guessers[3] ?? "", word);
    expect(state().players.find((p) => p.id === state().game?.guessedIds[3])?.score).toBe(3);
  });

  it("não pontua duas vezes o mesmo jogador nem aceita palpite do desenhista", () => {
    const { room, state, drawerSocket, guesserSockets, secretFor } = setup(3);
    room.startGame("s0");
    const word = secretFor(drawerSocket())?.word ?? "";
    const guesser = guesserSockets()[0] ?? "";
    expect(room.guess(drawerSocket(), word)).toBe("ignored");
    expect(room.guess(guesser, word)).toBe("correct");
    expect(room.guess(guesser, word)).toBe("ignored");
    const total = state().players.reduce((sum, p) => sum + p.score, 0);
    expect(total).toBe(10 + 8);
  });

  it("palpites errados aparecem no chat sem pontuar", () => {
    const { room, rec, state, guesserSockets } = setup(2);
    room.startGame("s0");
    expect(room.guess(guesserSockets()[0] ?? "", "abacaxi voador")).toBe("wrong");
    const message = rec.sent.filter((e) => e.event === "chat:message").at(-1)?.payload;
    expect(message).toMatchObject({ kind: "guess", text: "abacaxi voador" });
    expect(state().players.every((p) => p.score === 0)).toBe(true);
  });

  it("aplica intervalo mínimo entre palpites", () => {
    const rec = createRecorder();
    const room = new Room("WXYZ", rec.out, { ...TEST_OPTIONS, guessCooldownMs: 500 });
    room.addPlayer("a", "A");
    room.addPlayer("b", "B");
    room.startGame("a");
    const drawer = room.getPublicState().game?.drawerId;
    const guesser = room.playerIdForSocket("a") === drawer ? "b" : "a";
    expect(room.guess(guesser, "um")).toBe("wrong");
    expect(room.guess(guesser, "dois")).toBe("ignored");
    vi.advanceTimersByTime(600);
    expect(room.guess(guesser, "três")).toBe("wrong");
  });
});

describe("encerramento de rodadas e da partida", () => {
  it("encerra o turno quando todos acertam e inicia o próximo após o intervalo", () => {
    const { room, state, drawerSocket, guesserSockets, secretFor } = setup(3);
    room.startGame("s0");
    const firstDrawer = state().game?.drawerId;
    const word = secretFor(drawerSocket())?.word ?? "";
    for (const s of guesserSockets()) room.guess(s, word);
    expect(state().phase).toBe("turnEnd");

    vi.advanceTimersByTime(TEST_OPTIONS.turnEndDurationMs);
    expect(state().phase).toBe("drawing");
    expect(state().game?.turn).toBe(2);
    expect(state().game?.drawerId).not.toBe(firstDrawer);
  });

  it("cada jogador desenha uma vez por volta e o jogo segue enquanto ninguém chega à meta", () => {
    const { room, state } = setup(3);
    room.startGame("s0");
    const drawers: string[] = [];
    for (let i = 0; i < 6; i++) {
      expect(state().phase).toBe("drawing");
      expect(state().game?.round).toBe(i < 3 ? 1 : 2);
      drawers.push(state().game?.drawerId ?? "");
      vi.advanceTimersByTime(TEST_OPTIONS.turnDurationMs);
      vi.advanceTimersByTime(TEST_OPTIONS.turnEndDurationMs);
    }
    expect(state().phase).toBe("drawing");
    expect(new Set(drawers.slice(0, 3)).size).toBe(3);
    expect(drawers.slice(3)).toEqual(drawers.slice(0, 3));
  });

  it("quem alcança a meta encerra o turno na hora e vence a partida", () => {
    const { room, state, drawerSocket, guesserSockets, secretFor } = setup(3, { winningScore: 15 });
    room.startGame("s0");

    // Turno 1: acerto de 10 e desenhista com 8 — ninguém chegou a 15.
    const first = guesserSockets()[0] ?? "";
    room.guess(first, secretFor(drawerSocket())?.word ?? "");
    room.guess(guesserSockets()[1] ?? "", secretFor(drawerSocket())?.word ?? "");
    expect(state().phase).toBe("turnEnd");
    vi.advanceTimersByTime(TEST_OPTIONS.turnEndDurationMs);
    expect(state().phase).toBe("drawing");

    // Turno 2: quem já tinha 10 acerta primeiro de novo e passa de 15.
    const leaderId = room.playerIdForSocket(first);
    if (state().game?.drawerId === leaderId) {
      vi.advanceTimersByTime(TEST_OPTIONS.turnDurationMs + TEST_OPTIONS.turnEndDurationMs);
    }
    const word = secretFor(drawerSocket())?.word ?? "";
    expect(room.guess(first, word)).toBe("correct");
    expect(state().phase).toBe("turnEnd");
    const others = guesserSockets().filter((s) => s !== first);
    for (const s of others) expect(room.guess(s, word)).toBe("ignored");

    vi.advanceTimersByTime(TEST_OPTIONS.turnEndDurationMs);
    expect(state().phase).toBe("gameOver");
    const top = [...state().players].sort((a, b) => b.score - a.score)[0];
    expect(top?.id).toBe(leaderId);
    expect(top?.score).toBeGreaterThanOrEqual(15);
  });

  it("sem acertos o desenhista não pontua", () => {
    const { room, state } = setup(2);
    room.startGame("s0");
    vi.advanceTimersByTime(TEST_OPTIONS.turnDurationMs);
    expect(state().players.every((p) => p.score === 0)).toBe(true);
  });

  it("jogar novamente zera pontos sem recriar a sala; voltar ao lobby também", () => {
    const { room, state, drawerSocket, guesserSockets, secretFor } = setup(2, { winningScore: 10 });
    room.startGame("s0");
    room.guess(guesserSockets()[0] ?? "", secretFor(drawerSocket())?.word ?? "");
    vi.advanceTimersByTime(TEST_OPTIONS.turnEndDurationMs);
    expect(state().phase).toBe("gameOver");
    expect(state().players.some((p) => p.score > 0)).toBe(true);

    expect(room.backToLobby("s1").ok).toBe(false);
    expect(room.backToLobby("s0").ok).toBe(true);
    expect(state().phase).toBe("lobby");
    expect(state().players.every((p) => p.score === 0)).toBe(true);
    expect(room.startGame("s0").ok).toBe(true);
  });
});

describe("desconexões e reconexões", () => {
  it("reconecta pelo token mantendo pontos e reenvia a palavra ao desenhista", () => {
    const { room, state, rec, ids, tokens, drawerSocket } = setup(2);
    room.startGame("s0");
    const drawerId = state().game?.drawerId ?? "";
    const drawerToken = tokens[ids.indexOf(drawerId)] ?? "";
    room.handleDisconnect(drawerSocket());
    expect(state().players.find((p) => p.id === drawerId)?.connected).toBe(false);

    rec.reset();
    expect(room.rejoin("novo", drawerToken)?.playerId).toBe(drawerId);
    expect(state().players.find((p) => p.id === drawerId)?.connected).toBe(true);
    expect(rec.sent.some((e) => e.event === "turn:word" && e.target.kind === "socket" && e.target.socketId === "novo")).toBe(true);
    vi.advanceTimersByTime(TEST_OPTIONS.disconnectGraceMs + 1);
    expect(state().phase).toBe("drawing");
  });

  it("token desconhecido não reconecta", () => {
    const { room } = setup(1);
    expect(room.rejoin("x", "token-que-nao-existe")).toBeNull();
  });

  it("no lobby, quem não volta é removido e o anfitrião é transferido", () => {
    const { room, state, ids } = setup(2);
    room.handleDisconnect("s0");
    expect(state().players).toHaveLength(2);
    vi.advanceTimersByTime(TEST_OPTIONS.disconnectGraceMs);
    expect(state().players.map((p) => p.id)).toEqual([ids[1]]);
    expect(state().hostId).toBe(ids[1]);
  });

  it("se o desenhista sai, o turno termina", () => {
    const { room, state, drawerSocket } = setup(3);
    room.startGame("s0");
    room.leave(drawerSocket());
    expect(state().phase).toBe("turnEnd");
  });

  it("desenhista desconectado encerra o turno após a tolerância", () => {
    const { room, state, drawerSocket } = setup(3);
    room.startGame("s0");
    room.handleDisconnect(drawerSocket());
    expect(state().phase).toBe("drawing");
    vi.advanceTimersByTime(TEST_OPTIONS.disconnectGraceMs);
    expect(state().phase).toBe("turnEnd");
  });

  it("com menos de dois jogadores a partida termina", () => {
    const { room, state } = setup(2);
    room.startGame("s0");
    room.leave("s1");
    expect(state().phase).toBe("gameOver");
  });

  it("anfitrião desconectado durante a partida passa o posto adiante", () => {
    const { room, state, ids } = setup(3);
    room.startGame("s0");
    room.handleDisconnect("s0");
    vi.advanceTimersByTime(TEST_OPTIONS.disconnectGraceMs);
    expect(state().hostId).not.toBe(ids[0]);
    expect(state().players.find((p) => p.id === ids[0])).toBeDefined();
  });

  it("um socket antigo que cai depois da reconexão não derruba o jogador", () => {
    const { room, state, ids, tokens } = setup(2);
    room.rejoin("s0-novo", tokens[0] ?? "");
    room.handleDisconnect("s0");
    expect(state().players.find((p) => p.id === ids[0])?.connected).toBe(true);
  });

  it("o estado público reflete conexões das telas sem criar jogadores", () => {
    const { room, state } = setup(1);
    room.addScreen("tv");
    expect(state().players).toHaveLength(1);
    expect(room.connectedCount()).toBe(2);
    room.handleDisconnect("tv");
    expect(room.connectedCount()).toBe(1);
    const s: PublicRoomState = state();
    expect(s.code).toBe("ABCD");
  });
});
