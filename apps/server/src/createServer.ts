import { createServer as createHttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { Server } from "socket.io";
import {
  TURN_DURATION_MS,
  TURN_END_DURATION_MS,
  WEB_PORT,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from "@rabisco/shared";
import { registerHandlers } from "./handlers";
import { getLanAddresses } from "./network";
import type { Broadcaster } from "./rooms/Room";
import { RoomManager, type RoomManagerOptions } from "./rooms/RoomManager";
import type { WordEntry } from "./game/words";

export interface RabiscoServerOptions extends Partial<Omit<RoomManagerOptions, "words">> {
  words: readonly WordEntry[];
  webPort?: number;
}

export function createRabiscoServer(options: RabiscoServerOptions) {
  const httpServer = createHttpServer((req, res) => {
    if (req.url === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    res.writeHead(404);
    res.end();
  });

  // Rede local apenas: qualquer origem da LAN pode conectar.
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: { origin: true },
    maxHttpBufferSize: 200_000,
  });

  const out: Broadcaster = {
    toRoom: (code, event, ...args) => {
      io.to(code).emit(event, ...args);
    },
    toRoomExcept: (code, socketId, event, ...args) => {
      io.to(code).except(socketId).emit(event, ...args);
    },
    toSocket: (socketId, event, ...args) => {
      io.to(socketId).emit(event, ...args);
    },
  };

  const manager = new RoomManager(out, {
    words: options.words,
    turnDurationMs: options.turnDurationMs ?? TURN_DURATION_MS,
    turnEndDurationMs: options.turnEndDurationMs ?? TURN_END_DURATION_MS,
    disconnectGraceMs: options.disconnectGraceMs ?? 15_000,
    guessCooldownMs: options.guessCooldownMs ?? 300,
    winningScore: options.winningScore,
    emptyRoomTtlMs: options.emptyRoomTtlMs ?? 10 * 60_000,
    random: options.random,
  });

  const webPort = options.webPort ?? WEB_PORT;
  registerHandlers(io, manager, () => ({ lanAddresses: getLanAddresses(), webPort }));

  return {
    io,
    manager,
    httpServer,
    listen(port: number, host = "0.0.0.0"): Promise<number> {
      return new Promise((resolve, reject) => {
        httpServer.once("error", reject);
        httpServer.listen(port, host, () => resolve((httpServer.address() as AddressInfo).port));
      });
    },
    async close(): Promise<void> {
      manager.dispose();
      await io.close();
    },
  };
}
