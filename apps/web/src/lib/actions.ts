import type { ErrorCode, JoinResult, ServerInfo, WatchResult } from "@rabisco/shared";
import { getSocket } from "./socket";
import { saveSession } from "./session";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error?: ErrorCode; message: string };

const TIMEOUT_MS = 6000;
const OFFLINE: ActionResult<never> = {
  ok: false,
  message: "Não foi possível falar com o servidor. Confira se está no mesmo Wi-Fi.",
};

async function safely<T>(run: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await run();
  } catch {
    return OFFLINE;
  }
}

function remember(result: ActionResult<JoinResult>, nickname: string): ActionResult<JoinResult> {
  if (result.ok) saveSession({ ...result.data, nickname });
  return result;
}

export function createRoom(nickname: string): Promise<ActionResult<JoinResult>> {
  return safely(async () =>
    remember(await getSocket().timeout(TIMEOUT_MS).emitWithAck("room:create", { nickname }), nickname),
  );
}

export function joinRoom(code: string, nickname: string, token?: string): Promise<ActionResult<JoinResult>> {
  return safely(async () =>
    remember(await getSocket().timeout(TIMEOUT_MS).emitWithAck("room:join", { code, nickname, token }), nickname),
  );
}

export function createTvRoom(): Promise<ActionResult<WatchResult>> {
  return safely(() => getSocket().timeout(TIMEOUT_MS).emitWithAck("room:createForTv"));
}

export function watchRoom(code: string): Promise<ActionResult<WatchResult>> {
  return safely(() => getSocket().timeout(TIMEOUT_MS).emitWithAck("room:watch", { code }));
}

export function startGame(): Promise<ActionResult<null>> {
  return safely(() => getSocket().timeout(TIMEOUT_MS).emitWithAck("game:start"));
}

export async function getServerInfo(): Promise<ServerInfo | null> {
  try {
    return await getSocket().timeout(TIMEOUT_MS).emitWithAck("server:info");
  } catch {
    return null;
  }
}
