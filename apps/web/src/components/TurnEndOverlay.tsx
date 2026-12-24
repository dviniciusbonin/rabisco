"use client";

import type { PublicGameState, PublicPlayer } from "@rabisco/shared";
import { useCountdown } from "@/lib/useCountdown";
import { AvatarBubble, cn } from "./ui";

export function TurnEndOverlay({
  game,
  players,
  clockOffset,
  large = false,
}: {
  game: PublicGameState;
  players: PublicPlayer[];
  clockOffset: number;
  large?: boolean;
}) {
  const seconds = useCountdown(game.endsAt, clockOffset);
  const scorers = players
    .filter((p) => game.turnPoints[p.id] !== undefined)
    .sort((a, b) => (game.turnPoints[b.id] ?? 0) - (game.turnPoints[a.id] ?? 0));
  const isLast = players.some((p) => p.score >= game.winningScore);
  const drawer = players.find((p) => p.id === game.drawerId);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-night-deep/70 p-4 backdrop-blur-sm">
      <div
        className={cn(
          "flex w-full flex-col items-center gap-4 rounded-3xl border-[3px] border-ink bg-paper p-6 text-center shadow-pop-lg animate-celebrate",
          large ? "max-w-2xl" : "max-w-sm",
        )}
      >
        <span className="font-display text-lg font-semibold uppercase tracking-wider text-ink/60">A palavra era</span>
        <span className={cn("font-display font-bold uppercase leading-none text-berry", large ? "text-7xl" : "text-5xl")}>
          {game.revealedWord}
        </span>
        {game.skipped && (
          <p className={cn("font-display font-semibold text-ink/60", large ? "text-2xl" : "text-lg")}>
            ⏭️ {drawer?.nickname ?? "Quem desenhava"} passou a vez
          </p>
        )}
        {scorers.length > 0 ? (
          <ul className="flex w-full flex-col gap-2">
            {scorers.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-white px-3 py-1.5">
                <AvatarBubble player={p} size="sm" />
                <span className={cn("flex-1 truncate text-left font-bold", large && "text-2xl")}>
                  {p.nickname} {p.id === game.drawerId && "✏️"}
                </span>
                <span className={cn("font-display font-bold text-mint", large ? "text-3xl" : "text-xl")}>
                  +{game.turnPoints[p.id]}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-display text-xl font-semibold text-ink/60">Ninguém acertou dessa vez! 😅</p>
        )}
        <p className="font-bold text-ink/50">{isLast ? "Resultado final" : "Próximo desenho"} em {seconds}s…</p>
      </div>
    </div>
  );
}
