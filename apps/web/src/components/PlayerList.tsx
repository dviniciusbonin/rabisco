"use client";

import type { PublicPlayer } from "@rabisco/shared";
import { AvatarBubble, HostCrown, cn } from "./ui";

export function PlayerList({
  players,
  hostId,
  myId,
  large = false,
}: {
  players: PublicPlayer[];
  hostId: string | null;
  myId: string | null;
  large?: boolean;
}) {
  return (
    <ul className={cn("grid gap-2.5", large ? "grid-cols-2 xl:grid-cols-3" : "grid-cols-1 sm:grid-cols-2")}>
      {players.map((player) => (
        <li
          key={player.id}
          className={cn(
            "flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-white px-3 py-2 animate-pop-in",
            player.id === myId && "bg-sun/30",
            large && "py-3",
          )}
        >
          <AvatarBubble player={player} size={large ? "2xl" : "md"} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className={cn("truncate font-display font-semibold", large ? "text-3xl" : "text-lg")}>
                {player.nickname}
              </span>
              {player.id === hostId && <HostCrown />}
            </div>
            <span className={cn("font-bold", large ? "text-base" : "text-xs", player.connected ? "text-mint" : "text-berry")}>
              {player.id === myId ? "Você · " : ""}
              {player.connected ? "online" : "reconectando…"}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
