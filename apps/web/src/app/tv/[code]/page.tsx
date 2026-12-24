"use client";

import { useParams } from "next/navigation";
import { RoomError } from "@/components/RoomError";
import { TvView } from "@/components/TvView";
import { useRoom } from "@/lib/useRoom";

export default function TvPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const room = useRoom(code, { kind: "screen" });
  if (room.error?.fatal) return <RoomError message={room.error.message} />;
  return <TvView room={room} />;
}
