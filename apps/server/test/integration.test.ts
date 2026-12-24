import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { io as connect, type Socket } from "socket.io-client";
import type {
  ChatMessage,
  ClientToServerEvents,
  PublicRoomState,
  SecretWord,
  ServerToClientEvents,
  Stroke,
  StrokeChunk,
} from "@rabisco/shared";
import { createRabiscoServer } from "../src/createServer";
import { TEST_WORDS } from "./helpers";

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

interface Observed {
  socket: Client;
  states: PublicRoomState[];
  words: SecretWord[];
  chunks: StrokeChunk[];
  syncs: Stroke[][];
  messages: ChatMessage[];
  latest: () => PublicRoomState | undefined;
}

let server: ReturnType<typeof createRabiscoServer>;
let url = "";
const clients: Client[] = [];

function observe(): Observed {
  const socket: Client = connect(url, { transports: ["websocket"], forceNew: true });
  clients.push(socket);
  const o: Observed = { socket, states: [], words: [], chunks: [], syncs: [], messages: [], latest: () => o.states.at(-1) };
  socket.on("room:state", (s) => o.states.push(s));
  socket.on("turn:word", (w) => o.words.push(w));
  socket.on("draw:chunk", (c) => o.chunks.push(c));
  socket.on("draw:sync", (s) => o.syncs.push(s));
  socket.on("chat:message", (m) => o.messages.push(m));
  return o;
}

async function until(check: () => boolean, timeoutMs = 2000): Promise<void> {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error("Tempo esgotado esperando condição");
    await new Promise((r) => setTimeout(r, 10));
  }
}

beforeEach(async () => {
  server = createRabiscoServer({
    words: TEST_WORDS,
    turnDurationMs: 2000,
    turnEndDurationMs: 200,
    disconnectGraceMs: 300,
    guessCooldownMs: 0,
    winningScore: 18,
  });
  const port = await server.listen(0, "127.0.0.1");
  url = `http://127.0.0.1:${port}`;
});

afterEach(async () => {
  for (const c of clients.splice(0)) c.disconnect();
  await server.close();
});

describe("partida completa com dois clientes reais e uma TV", () => {
  it("cria sala, entra, desenha, adivinha, pontua e termina", async () => {
    const ana = observe();
    const bia = observe();
    const tv = observe();

    const created = await ana.socket.emitWithAck("room:create", { nickname: "Ana" });
    if (!created.ok) throw new Error(created.message);
    const code = created.data.code;
    expect(code).toMatch(/^[A-Z]{4}$/);

    const dup = await bia.socket.emitWithAck("room:join", { code, nickname: "ana" });
    expect(dup.ok).toBe(false);

    const joined = await bia.socket.emitWithAck("room:join", { code: code.toLowerCase(), nickname: "Bia" });
    expect(joined.ok).toBe(true);
    expect((await tv.socket.emitWithAck("room:watch", { code })).ok).toBe(true);

    await until(() => tv.latest()?.players.length === 2);

    const notHost = await bia.socket.emitWithAck("game:start");
    expect(notHost.ok).toBe(false);

    ana.socket.emit("room:settings", { difficulty: "facil" });
    await until(() => ana.latest()?.settings.difficulty === "facil");
    expect((await ana.socket.emitWithAck("game:start")).ok).toBe(true);
    await until(() => tv.latest()?.phase === "drawing");

    const state = tv.latest();
    const anaId = created.data.playerId;
    const drawer = state?.game?.drawerId === anaId ? ana : bia;
    const guesser = drawer === ana ? bia : ana;
    await until(() => drawer.words.length === 1);
    const word = drawer.words[0]?.word ?? "";
    expect(guesser.words).toHaveLength(0);
    expect(tv.words).toHaveLength(0);

    // Desenho: o adivinhador e a TV recebem; quem não é desenhista é ignorado.
    guesser.socket.emit("draw:chunk", { strokeId: "fake", tool: "pencil", color: "#000000", size: 0.01, points: [[0.9, 0.9]] });
    drawer.socket.emit("draw:chunk", { strokeId: "s1", tool: "pencil", color: "#e63946", size: 0.01, points: [[0.1, 0.1], [0.2, 0.2]] });
    await until(() => tv.chunks.length === 1 && guesser.chunks.length === 1);
    expect(tv.chunks[0]?.strokeId).toBe("s1");
    expect(drawer.chunks).toHaveLength(0);

    // Eventos inválidos são descartados sem derrubar o servidor.
    drawer.socket.emit("draw:chunk", { strokeId: "x", tool: "laser", color: "red", size: 99, points: [] } as unknown as StrokeChunk);
    guesser.socket.emit("guess:submit", { text: "" });

    // Palpite errado, depois o certo (com acento/caixa diferentes).
    guesser.socket.emit("guess:submit", { text: "banana" });
    await until(() => tv.messages.some((m) => m.kind === "guess" && m.text === "banana"));
    guesser.socket.emit("guess:submit", { text: ` ${word.toUpperCase()} ` });
    await until(() => tv.latest()?.phase === "turnEnd");

    const afterTurn = tv.latest();
    expect(afterTurn?.game?.revealedWord).toBe(word);
    const scores = Object.fromEntries(afterTurn?.players.map((p) => [p.nickname, p.score]) ?? []);
    expect(scores[drawer === ana ? "Ana" : "Bia"]).toBe(8);
    expect(scores[guesser === ana ? "Ana" : "Bia"]).toBe(10);

    // Palavra nunca foi enviada ao adivinhador antes da revelação.
    const revealIndex = guesser.states.findIndex((s) => s.phase === "turnEnd");
    const beforeReveal = guesser.states.slice(0, revealIndex);
    expect(beforeReveal.some((s) => JSON.stringify(s).includes(word))).toBe(false);

    // Segundo turno: os papéis se invertem; o acerto leva quem desenhou antes (8) a 18 = meta.
    await until(() => tv.latest()?.game?.turn === 2 && tv.latest()?.phase === "drawing");
    expect(tv.latest()?.game?.drawerId).not.toBe(afterTurn?.game?.drawerId);
    await until(() => guesser.words.length === 1);
    drawer.socket.emit("guess:submit", { text: guesser.words[0]?.word ?? "" });
    await until(() => tv.latest()?.phase === "gameOver", 4000);
    const final = tv.latest();
    const finalScores = Object.fromEntries(final?.players.map((p) => [p.nickname, p.score]) ?? []);
    expect(finalScores[drawer === ana ? "Ana" : "Bia"]).toBe(18);
    expect(finalScores[guesser === ana ? "Ana" : "Bia"]).toBe(18);

    // Jogar novamente sem recriar a sala.
    expect((await ana.socket.emitWithAck("game:start")).ok).toBe(true);
    await until(() => tv.latest()?.phase === "drawing");
    expect(tv.latest()?.players.every((p) => p.score === 0)).toBe(true);
  });

  it("reconecta um jogador no meio do turno com o desenho sincronizado", async () => {
    const ana = observe();
    const bia = observe();
    const created = await ana.socket.emitWithAck("room:create", { nickname: "Ana" });
    if (!created.ok) throw new Error(created.message);
    const code = created.data.code;
    const joined = await bia.socket.emitWithAck("room:join", { code, nickname: "Bia" });
    if (!joined.ok) throw new Error(joined.message);
    await ana.socket.emitWithAck("game:start");
    await until(() => bia.latest()?.phase === "drawing");

    const drawer = bia.latest()?.game?.drawerId === created.data.playerId ? ana : bia;
    const other = drawer === ana ? { o: bia, data: joined.data } : { o: ana, data: created.data };
    drawer.socket.emit("draw:chunk", { strokeId: "k", tool: "pencil", color: "#3a86ff", size: 0.02, points: [[0.5, 0.5], [0.6, 0.6]] });
    await until(() => other.o.chunks.length === 1);

    other.o.socket.disconnect();
    await until(() => drawer.latest()?.players.some((p) => !p.connected) === true);

    const back = observe();
    const rejoin = await back.socket.emitWithAck("room:join", { code, nickname: "qualquer", token: other.data.token });
    expect(rejoin.ok && rejoin.data.playerId).toBe(other.data.playerId);
    await until(() => back.syncs.length > 0);
    expect(back.syncs.at(-1)?.[0]?.points).toEqual([[0.5, 0.5], [0.6, 0.6]]);
    await until(() => drawer.latest()?.players.every((p) => p.connected) === true);
  });

  it("sala inexistente retorna erro amigável", async () => {
    const c = observe();
    const result = await c.socket.emitWithAck("room:join", { code: "ZZZZ", nickname: "Teste" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("ROOM_NOT_FOUND");
  });
});
