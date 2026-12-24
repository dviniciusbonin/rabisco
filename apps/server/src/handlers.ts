import type { Server, Socket } from "socket.io";
import {
  createRoomSchema,
  guessSchema,
  joinRoomSchema,
  photoSchema,
  settingsSchema,
  strokeChunkSchema,
  watchRoomSchema,
  type Ack,
  type ClientToServerEvents,
  type JoinResult,
  type ServerInfo,
  type ServerToClientEvents,
} from "@rabisco/shared";
import type { Room } from "./rooms/Room";
import { fail } from "./rooms/Room";
import type { RoomManager } from "./rooms/RoomManager";

type RabiscoServer = Server<ClientToServerEvents, ServerToClientEvents>;
type RabiscoSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

/** Garante que o callback recebido do cliente é realmente uma função. */
function safeCallback<T>(callback: unknown): (ack: T) => void {
  return typeof callback === "function" ? (ack: T) => (callback as (ack: T) => void)(ack) : () => {};
}

export function registerHandlers(io: RabiscoServer, manager: RoomManager, getInfo: () => ServerInfo): void {
  io.on("connection", (socket: RabiscoSocket) => {
    let currentCode: string | null = null;

    const currentRoom = (): Room | undefined => (currentCode ? manager.get(currentCode) : undefined);

    const detach = (explicit: boolean): void => {
      const room = currentRoom();
      if (room && currentCode) {
        if (explicit) room.leave(socket.id);
        else room.handleDisconnect(socket.id);
        void socket.leave(currentCode);
        manager.scheduleCleanupIfEmpty(currentCode);
      }
      currentCode = null;
    };

    const attach = (room: Room): void => {
      if (currentCode && currentCode !== room.code) detach(true);
      currentCode = room.code;
      void socket.join(room.code);
    };

    socket.on("server:info", (callback) => {
      safeCallback<ServerInfo>(callback)(getInfo());
    });

    socket.on("room:create", (payload, callback) => {
      const reply = safeCallback<Ack<JoinResult>>(callback);
      const parsed = createRoomSchema.safeParse(payload);
      if (!parsed.success) return reply(fail("INVALID_PAYLOAD", parsed.error.issues[0]?.message));

      const room = manager.create();
      attach(room);
      const result = room.addPlayer(socket.id, parsed.data.nickname);
      if (!result.ok) return reply(result);
      reply({ ok: true, data: { code: room.code, ...result.data } });
    });

    socket.on("room:join", (payload, callback) => {
      const reply = safeCallback<Ack<JoinResult>>(callback);
      const parsed = joinRoomSchema.safeParse(payload);
      if (!parsed.success) return reply(fail("INVALID_PAYLOAD", parsed.error.issues[0]?.message));

      const { code, nickname, token } = parsed.data;
      const room = manager.get(code);
      if (!room) return reply(fail("ROOM_NOT_FOUND"));

      attach(room);
      const rejoined = token ? room.rejoin(socket.id, token) : null;
      if (rejoined) return reply({ ok: true, data: { code, ...rejoined } });

      const result = room.addPlayer(socket.id, nickname);
      if (!result.ok) {
        void socket.leave(code);
        currentCode = null;
        manager.scheduleCleanupIfEmpty(code);
        return reply(result);
      }
      reply({ ok: true, data: { code, ...result.data } });
    });

    socket.on("room:watch", (payload, callback) => {
      const reply = safeCallback<Ack<{ code: string }>>(callback);
      const parsed = watchRoomSchema.safeParse(payload);
      if (!parsed.success) return reply(fail("INVALID_PAYLOAD", parsed.error.issues[0]?.message));
      const room = manager.get(parsed.data.code);
      if (!room) return reply(fail("ROOM_NOT_FOUND"));
      attach(room);
      room.addScreen(socket.id);
      reply({ ok: true, data: { code: room.code } });
    });

    socket.on("room:createForTv", (callback) => {
      const reply = safeCallback<Ack<{ code: string }>>(callback);
      const room = manager.create();
      attach(room);
      room.addScreen(socket.id);
      reply({ ok: true, data: { code: room.code } });
    });

    socket.on("room:leave", () => detach(true));

    socket.on("room:settings", (payload) => {
      const parsed = settingsSchema.safeParse(payload);
      if (parsed.success) currentRoom()?.updateSettings(socket.id, parsed.data);
    });

    socket.on("game:start", (callback) => {
      const reply = safeCallback<Ack<null>>(callback);
      const room = currentRoom();
      reply(room ? room.startGame(socket.id) : fail("NOT_IN_ROOM"));
    });

    socket.on("game:lobby", () => {
      currentRoom()?.backToLobby(socket.id);
    });

    socket.on("draw:chunk", (payload) => {
      const parsed = strokeChunkSchema.safeParse(payload);
      if (parsed.success) currentRoom()?.drawChunk(socket.id, parsed.data);
    });

    socket.on("draw:clear", () => {
      currentRoom()?.clearCanvas(socket.id);
    });

    socket.on("turn:hint", () => {
      currentRoom()?.giveHint(socket.id);
    });

    socket.on("turn:skip", () => {
      currentRoom()?.skipTurn(socket.id);
    });

    socket.on("guess:submit", (payload) => {
      const parsed = guessSchema.safeParse(payload);
      if (parsed.success) currentRoom()?.guess(socket.id, parsed.data.text);
    });

    socket.on("player:photo", (payload) => {
      const parsed = photoSchema.safeParse(payload);
      if (parsed.success) currentRoom()?.setPhoto(socket.id, parsed.data.photo);
    });

    socket.on("disconnect", () => detach(false));
  });
}
