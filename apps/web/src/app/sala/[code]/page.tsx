"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { JoinForm } from "@/components/JoinForm";
import { PlayerGame } from "@/components/PlayerGame";
import { RoomError } from "@/components/RoomError";
import { loadRememberedSession, loadSession, type Session } from "@/lib/session";
import { useBrowserValue } from "@/lib/useBrowser";
import { useRoom } from "@/lib/useRoom";

function ConnectedRoom({ code, session }: { code: string; session: Session }) {
  const room = useRoom(code, { kind: "player", session });
  if (room.error?.fatal) return <RoomError message={room.error.message} />;
  return <PlayerGame room={room} />;
}

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  // undefined until hydrated, so the server never guesses whether a session exists.
  const stored = useBrowserValue<{ session: Session | null; remembered: Session | null } | undefined>(
    () => ({ session: loadSession(code), remembered: loadRememberedSession(code) }),
    undefined,
  );
  const [joined, setJoined] = useState<Session | null>(null);

  if (stored === undefined) return null;
  const session = joined ?? stored.session;
  if (!session) return <JoinForm code={code} remembered={stored.remembered} onJoined={setJoined} />;
  return <ConnectedRoom code={code} session={session} />;
}
