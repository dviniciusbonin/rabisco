"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage, PublicRoomState, RoomSettings, SecretWord } from "@rabisco/shared";
import { joinRoom, startGame, watchRoom, type ActionResult } from "./actions";
import { DrawingStore } from "./drawing";
import { setPhotos } from "./photos";
import { clearSession, loadSession, type Session } from "./session";
import { getSocket } from "./socket";

export type RoomRole = { kind: "player"; session: Session } | { kind: "screen" };

export interface RoomError {
  message: string;
  fatal: boolean;
}

const MAX_MESSAGES = 50;

export function useRoom(code: string, role: RoomRole) {
  const [state, setState] = useState<PublicRoomState | null>(null);
  const [secret, setSecret] = useState<SecretWord | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<RoomError | null>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const [drawing] = useState(() => new DrawingStore());
  const roleRef = useRef(role);
  useEffect(() => {
    roleRef.current = role;
  });

  const myId = role.kind === "player" ? role.session.playerId : null;

  useEffect(() => {
    const socket = getSocket();

    const join = async () => {
      const current = roleRef.current;
      // O token salvo pode ter mudado desde a montagem (ex.: sala reiniciada), então relê a sessão.
      const session = current.kind === "player" ? (loadSession(code) ?? current.session) : null;
      const result: ActionResult<unknown> = session
        ? await joinRoom(code, session.nickname, session.token)
        : await watchRoom(code);
      if (result.ok) {
        setError(null);
      } else {
        const fatal = result.error !== undefined;
        if (fatal && current.kind === "player") clearSession(code);
        setError({ message: result.message, fatal });
      }
    };

    const onConnect = () => {
      setConnected(true);
      void join();
    };
    const onDisconnect = () => setConnected(false);
    const onState = (next: PublicRoomState) => {
      setClockOffset(next.serverNow - Date.now());
      setState(next);
      if (next.phase !== "drawing") setSecret(null);
    };
    const onMessage = (message: ChatMessage) => setMessages((prev) => [...prev, message].slice(-MAX_MESSAGES));

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room:state", onState);
    socket.on("turn:word", setSecret);
    socket.on("chat:message", onMessage);
    socket.on("chat:history", setMessages);
    socket.on("draw:chunk", (chunk) => drawing.apply(chunk));
    socket.on("draw:clear", () => drawing.clear());
    socket.on("draw:sync", (strokes) => drawing.replace(strokes));
    socket.on("room:photos", setPhotos);

    if (socket.connected) onConnect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room:state", onState);
      socket.off("turn:word", setSecret);
      socket.off("chat:message", onMessage);
      socket.off("chat:history", setMessages);
      socket.off("draw:chunk");
      socket.off("draw:clear");
      socket.off("draw:sync");
      socket.off("room:photos", setPhotos);
      setPhotos({});
    };
  }, [code, drawing]);

  const leave = useCallback(() => {
    getSocket().emit("room:leave");
    clearSession(code);
  }, [code]);

  const updateSettings = useCallback((settings: Partial<RoomSettings>) => getSocket().emit("room:settings", settings), []);
  const backToLobby = useCallback(() => getSocket().emit("game:lobby"), []);
  const sendGuess = useCallback((text: string) => getSocket().emit("guess:submit", { text }), []);
  const setPhoto = useCallback((photo: string | null) => getSocket().emit("player:photo", { photo }), []);

  return {
    state,
    secret,
    messages,
    connected,
    error,
    clockOffset,
    drawing,
    myId,
    isHost: myId !== null && state?.hostId === myId,
    actions: { leave, updateSettings, startGame, backToLobby, sendGuess, setPhoto },
  };
}

export type RoomView = ReturnType<typeof useRoom>;
