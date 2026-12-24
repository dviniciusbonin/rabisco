"use client";

import { Check, Clock, Lightbulb, SkipForward } from "lucide-react";
import { useEffect, useState } from "react";
import type { PublicGameState, PublicPlayer, SecretWord } from "@rabisco/shared";
import { rankPlayers } from "@/lib/ranking";
import { useCountdown } from "@/lib/useCountdown";
import { AvatarBubble, cn } from "./ui";

const DIFFICULTY_LABEL = { facil: "Fácil", medio: "Médio", dificil: "Difícil" } as const;

export function Timer({ endsAt, clockOffset, large = false }: { endsAt: number; clockOffset: number; large?: boolean }) {
  const seconds = useCountdown(endsAt, clockOffset);
  const urgent = seconds <= 10;
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-2xl border-[3px] border-ink font-display font-bold tabular-nums shadow-pop-sm",
        urgent ? "animate-pulse bg-berry text-white" : "bg-white text-ink",
        large ? "px-5 py-2 text-5xl" : "px-3 py-1 text-2xl",
      )}
    >
      <Clock className={large ? "size-9" : "size-5"} strokeWidth={3} />
      {seconds}
    </div>
  );
}

export function WordHint({ hint, large = false }: { hint: string; large?: boolean }) {
  return (
    <div className={cn("flex flex-wrap justify-center gap-x-4 gap-y-2", large && "gap-x-6")}>
      {hint.split(" ").map((word, wi) => (
        <span key={wi} className="flex gap-1">
          {word.split("").map((char, ci) =>
            char === "-" ? (
              <span key={ci} className={cn("font-display font-bold text-ink", large ? "text-4xl" : "text-xl")}>
                -
              </span>
            ) : (
              <span
                key={ci}
                className={cn(
                  "flex items-end justify-center rounded-sm border-b-4 border-ink font-display font-bold uppercase leading-none",
                  large ? "h-11 w-8 text-4xl" : "h-6 w-4 text-lg",
                  char !== "_" && "border-tangerine text-tangerine animate-pop-in",
                )}
              >
                {char !== "_" && char}
              </span>
            ),
          )}
        </span>
      ))}
    </div>
  );
}

/** Botão do desenhista para revelar uma letra. */
export function HintButton({ game, onHint }: { game: PublicGameState; onHint: () => void }) {
  const left = game.maxHints - game.hintsUsed;
  if (game.maxHints === 0) return null;
  return (
    <button
      type="button"
      onClick={onHint}
      disabled={left <= 0}
      className="inline-flex items-center gap-1.5 rounded-xl border-[3px] border-ink bg-sun px-3 py-1 font-display text-sm font-bold text-ink shadow-pop-sm transition active:translate-y-0.5 active:shadow-none disabled:opacity-40"
    >
      <Lightbulb className="size-4" strokeWidth={2.5} />
      {left > 0 ? `Dar dica (${left})` : "Sem dicas"}
    </button>
  );
}

/** Passar a vez exige dois toques, para não pular o desenho sem querer. */
export function SkipButton({ onSkip }: { onSkip: () => void }) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const id = window.setTimeout(() => setArmed(false), 3000);
    return () => window.clearTimeout(id);
  }, [armed]);

  return (
    <button
      type="button"
      onClick={() => (armed ? onSkip() : setArmed(true))}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-xl border-[3px] border-ink px-3 py-1 font-display text-sm font-bold shadow-pop-sm transition active:translate-y-0.5 active:shadow-none",
        armed ? "bg-berry text-white animate-pop-in" : "bg-white text-ink",
      )}
    >
      <SkipForward className="size-4" strokeWidth={2.5} />
      {armed ? "Confirmar?" : "Passar a vez"}
    </button>
  );
}

export function SecretWordBanner({ secret }: { secret: SecretWord }) {
  return (
    <div className="flex flex-col items-center gap-0.5 text-center">
      <span className="font-display text-sm font-semibold uppercase tracking-wider text-ink/60">Desenhe:</span>
      <span className="font-display text-3xl font-bold uppercase leading-tight text-berry sm:text-4xl">{secret.word}</span>
      <span className="text-xs font-bold text-ink/50">
        {secret.category} · {DIFFICULTY_LABEL[secret.difficulty]}
      </span>
    </div>
  );
}

/** Quanto falta para a meta de pontos. */
function ScoreProgress({ score, goal }: { score: number; goal: number }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-ink/15">
      <span
        className="block h-full rounded-full bg-gradient-to-r from-mint to-sun transition-[width] duration-700"
        style={{ width: `${Math.min(100, (score / goal) * 100)}%` }}
      />
    </span>
  );
}

/** Faixa compacta com jogadores, pontos e quem já acertou. */
export function ScoreStrip({ players, game, myId }: { players: PublicPlayer[]; game: PublicGameState; myId: string | null }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {rankPlayers(players).map((p) => {
        const guessed = game.guessedIds.includes(p.id);
        const drawing = game.drawerId === p.id;
        return (
          <div
            key={p.id}
            className={cn(
              "relative flex shrink-0 items-center gap-2 rounded-2xl border-[3px] border-ink bg-white py-1 pl-1 pr-3",
              guessed && "bg-mint/25",
              drawing && "bg-sun/40",
              p.id === myId && "ring-4 ring-sky/40",
            )}
          >
            <AvatarBubble player={p} size="sm" />
            <div className="flex flex-col leading-tight">
              <span className="max-w-20 truncate text-sm font-bold">{p.nickname}</span>
              <span className="font-display text-sm font-bold text-grape">{p.score}</span>
              <ScoreProgress score={p.score} goal={game.winningScore} />
            </div>
            {guessed && (
              <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border-2 border-ink bg-mint text-white animate-pop-in">
                <Check className="size-3" strokeWidth={4} />
              </span>
            )}
            {drawing && <span className="absolute -right-1.5 -top-2 text-base">✏️</span>}
          </div>
        );
      })}
    </div>
  );
}

/** Ranking vertical (TV e telas grandes). */
export function Scoreboard({ players, game }: { players: PublicPlayer[]; game: PublicGameState }) {
  // TV only: big photos while they fit next to the guesses; smaller with a full room.
  const avatarSize = players.length <= 5 ? "xl" : "lg";
  return (
    <ol className="flex flex-col gap-2">
      {rankPlayers(players).map((p) => {
        const guessed = game.guessedIds.includes(p.id);
        const drawing = game.drawerId === p.id;
        const gained = game.turnPoints[p.id];
        return (
          <li
            key={p.id}
            className={cn(
              "flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-white px-3 py-2 transition-colors",
              guessed && "bg-mint/25",
              drawing && "bg-sun/40",
            )}
          >
            <span className="w-6 text-center font-display text-xl font-bold text-ink/50">{p.rank}</span>
            <AvatarBubble player={p} size={avatarSize} />
            <span className="min-w-0 flex-1 truncate font-display text-2xl font-semibold">
              {p.nickname} {drawing && "✏️"}
            </span>
            {gained !== undefined && (
              <span className="font-display text-lg font-bold text-mint animate-pop-in">+{gained}</span>
            )}
            <div className="flex w-16 flex-col items-end gap-1">
              <span className="font-display text-2xl font-bold leading-none text-grape tabular-nums">{p.score}</span>
              <ScoreProgress score={p.score} goal={game.winningScore} />
            </div>
            {guessed && (
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-ink bg-mint text-white animate-pop-in">
                <Check className="size-4" strokeWidth={4} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
