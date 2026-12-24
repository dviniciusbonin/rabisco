import type { ServerToClientEvents } from "@rabisco/shared";
import type { Broadcaster, RoomOptions } from "../src/rooms/Room";
import type { WordEntry } from "../src/game/words";

export interface SentEvent {
  target: { kind: "room" } | { kind: "except"; socketId: string } | { kind: "socket"; socketId: string };
  event: keyof ServerToClientEvents;
  payload: unknown;
}

/** Broadcaster falso que registra tudo o que seria enviado. */
export function createRecorder() {
  const sent: SentEvent[] = [];
  const out: Broadcaster = {
    toRoom: (_code, event, ...args) => {
      sent.push({ target: { kind: "room" }, event, payload: args[0] });
    },
    toRoomExcept: (_code, socketId, event, ...args) => {
      sent.push({ target: { kind: "except", socketId }, event, payload: args[0] });
    },
    toSocket: (socketId, event, ...args) => {
      sent.push({ target: { kind: "socket", socketId }, event, payload: args[0] });
    },
  };

  /** Eventos que um socket específico teria recebido (assumindo que todos estão na sala). */
  const receivedBy = (socketId: string) =>
    sent.filter(
      (e) =>
        e.target.kind === "room" ||
        (e.target.kind === "except" && e.target.socketId !== socketId) ||
        (e.target.kind === "socket" && e.target.socketId === socketId),
    );

  return { sent, out, receivedBy, reset: () => sent.splice(0, sent.length) };
}

export const TEST_WORDS: WordEntry[] = [
  { word: "Árvore de Natal", category: "Natal", difficulty: "facil" },
  { word: "Papai Noel", category: "Natal", difficulty: "facil" },
  { word: "Guarda-chuva", category: "Objetos", difficulty: "medio" },
  { word: "Ornitorrinco", category: "Animais", difficulty: "dificil" },
];

export const TEST_OPTIONS: RoomOptions = {
  words: TEST_WORDS,
  turnDurationMs: 60_000,
  turnEndDurationMs: 5_000,
  disconnectGraceMs: 10_000,
  guessCooldownMs: 0,
};
