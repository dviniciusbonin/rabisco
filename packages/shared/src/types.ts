export type Phase = "lobby" | "drawing" | "turnEnd" | "gameOver";
export type Difficulty = "facil" | "medio" | "dificil";
export type DifficultySetting = Difficulty | "misto";
export type Tool = "pencil" | "eraser";

export interface Avatar {
  emoji: string;
  color: string;
}

export interface PublicPlayer {
  id: string;
  nickname: string;
  avatar: Avatar;
  score: number;
  connected: boolean;
}

/** YouTube video or playlist played by the TV during the game. */
export interface RoomMusic {
  kind: "video" | "playlist";
  id: string;
}

export interface RoomSettings {
  difficulty: DifficultySetting;
  music: RoomMusic | null;
}

export interface PublicGameState {
  /** Volta atual pela roda de jogadores (cada um desenha uma vez por volta). */
  round: number;
  turn: number;
  winningScore: number;
  drawerId: string;
  /** Máscara da palavra: letras viram "_", exceto as reveladas por dicas; espaços e hífens são mantidos. */
  hint: string;
  hintsUsed: number;
  maxHints: number;
  category: string;
  /** Timestamp (relógio do servidor) em que o turno ou o intervalo termina. */
  endsAt: number;
  guessedIds: string[];
  turnPoints: Record<string, number>;
  /** Só é preenchida quando o turno termina. */
  revealedWord: string | null;
  /** O desenhista passou a vez antes do tempo acabar. */
  skipped: boolean;
}

export interface PublicRoomState {
  code: string;
  phase: Phase;
  hostId: string | null;
  players: PublicPlayer[];
  settings: RoomSettings;
  game: PublicGameState | null;
  serverNow: number;
}

export interface SecretWord {
  word: string;
  category: string;
  difficulty: Difficulty;
}

export type Point = [x: number, y: number];

export interface StrokeChunk {
  strokeId: string;
  tool: Tool;
  color: string;
  size: number;
  points: Point[];
}

export interface Stroke {
  strokeId: string;
  tool: Tool;
  color: string;
  size: number;
  points: Point[];
}

export type ChatMessage =
  | { id: string; kind: "guess"; playerId: string; nickname: string; text: string }
  | { id: string; kind: "correct"; playerId: string; nickname: string; points: number }
  | { id: string; kind: "system"; text: string };

export interface ServerInfo {
  lanAddresses: string[];
  webPort: number;
}

export type ErrorCode =
  | "INVALID_PAYLOAD"
  | "ROOM_NOT_FOUND"
  | "ROOM_FULL"
  | "NICKNAME_TAKEN"
  | "GAME_IN_PROGRESS"
  | "NOT_IN_ROOM"
  | "NOT_HOST"
  | "NOT_ENOUGH_PLAYERS"
  | "INVALID_PHASE";

export type Ack<T> = { ok: true; data: T } | { ok: false; error: ErrorCode; message: string };

export interface JoinResult {
  code: string;
  playerId: string;
  token: string;
}

export interface WatchResult {
  code: string;
}
