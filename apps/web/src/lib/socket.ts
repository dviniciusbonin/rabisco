import { io, type Socket } from "socket.io-client";
import { SERVER_PORT, type ClientToServerEvents, type ServerToClientEvents } from "@rabisco/shared";

export type RabiscoSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: RabiscoSocket | null = null;

/** Conecta ao servidor multiplayer no mesmo host que serviu a página (localhost ou IP da rede). */
export function getSocket(): RabiscoSocket {
  if (!socket) {
    const port = process.env.NEXT_PUBLIC_SERVER_PORT ?? String(SERVER_PORT);
    socket = io(`${window.location.protocol}//${window.location.hostname}:${port}`, {
      reconnectionDelay: 500,
      reconnectionDelayMax: 3000,
    });
  }
  return socket;
}
