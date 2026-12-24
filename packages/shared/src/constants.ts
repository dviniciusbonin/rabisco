export const SERVER_PORT = 3001;
export const WEB_PORT = 3000;

export const MAX_PLAYERS = 10;
export const MIN_PLAYERS_TO_START = 2;
export const NICKNAME_MAX_LENGTH = 16;
export const ROOM_CODE_LENGTH = 4;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";

export const TURN_DURATION_MS = 60_000;
export const TURN_END_DURATION_MS = 6_000;

/** A partida termina quando alguém alcança esta pontuação. */
export const WINNING_SCORE = 100;

/** Pontos por ordem de acerto: 1º, 2º, 3º, demais. */
export const GUESS_POINTS = [10, 7, 5] as const;
export const GUESS_POINTS_OTHERS = 3;
/** Pontos do desenhista quando ao menos um jogador acerta. */
export const DRAWER_POINTS = 8;

/** Máximo de letras que o desenhista pode revelar por turno (também limitado a ~1/3 das letras). */
export const MAX_HINTS = 3;
export const LETTERS_PER_HINT = 3;

export const GUESS_MAX_LENGTH = 60;
/** Player photos are square JPEGs of this size, resized on the phone before upload. */
export const PHOTO_SIZE = 320;
export const PHOTO_MAX_LENGTH = 150_000;
export const MAX_POINTS_PER_CHUNK = 256;
export const MAX_POINTS_PER_TURN = 60_000;
export const BRUSH_SIZES = [0.006, 0.014, 0.028, 0.05] as const;
export const MIN_BRUSH_SIZE = 0.002;
export const MAX_BRUSH_SIZE = 0.08;

export const CANVAS_BACKGROUND = "#ffffff";
export const PALETTE = [
  "#1f1534",
  "#ffffff",
  "#8a8a99",
  "#e63946",
  "#ff8c42",
  "#ffd23f",
  "#2ec27e",
  "#1b7f4c",
  "#3a86ff",
  "#8338ec",
  "#ff5da2",
  "#8b5a2b",
] as const;

export const AVATARS = [
  { emoji: "🦊", color: "#ff8c42" },
  { emoji: "🐼", color: "#3a86ff" },
  { emoji: "🐸", color: "#2ec27e" },
  { emoji: "🐧", color: "#8338ec" },
  { emoji: "🦄", color: "#ff5da2" },
  { emoji: "🐙", color: "#e63946" },
  { emoji: "🐻", color: "#8b5a2b" },
  { emoji: "🐯", color: "#f4a261" },
  { emoji: "🐨", color: "#5c677d" },
  { emoji: "🦁", color: "#e9b200" },
] as const;
