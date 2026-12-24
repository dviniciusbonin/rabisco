"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { JoinForm } from "@/components/JoinForm";
import { PlayerGame } from "@/components/PlayerGame";
import { RoomError } from "@/components/RoomError";
import { loadRememberedSession, loadSession, type Session } from "@/lib/session";
import { useRoom } from "@/lib/useRoom";

function ConnectedRoom({ code, session }: { code: string; session: Session }) {
  const room = useRoom(code, { kind: "player", session });
  if (room.error?.fatal) return <RoomError message={room.error.message} />;
  return <PlayerGame room={room} />;
}

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [remembered, setRemembered] = useState<Session | null>(null);

  useEffect(() => {
    setSession(loadSession(code));
    setRemembered(loadRememberedSession(code));
  }, [code]);

  if (session === undefined) return null;
  if (!session) return <JoinForm code={code} remembered={remembered} onJoined={setSession} />;
  return <ConnectedRoom code={code} session={session} />;
}
