"use client";

import { useEffect, useRef, useState } from "react";
import type { SecretWord } from "@rabisco/shared";
import { vibrate } from "@/lib/device";

/** Aviso em tela cheia quando o turno de desenhar começa, com a palavra em destaque. */
export function YourTurnSplash({ turn, secret }: { turn: number; secret: SecretWord | null }) {
  const [visibleTurn, setVisibleTurn] = useState<number | null>(null);
  const announced = useRef<number | null>(null);
  const hideTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!secret || announced.current === turn) return;
    announced.current = turn;
    setVisibleTurn(turn);
    vibrate([70, 50, 70]);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setVisibleTurn(null), 2600);
  }, [turn, secret]);

  useEffect(() => () => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
  }, []);

  if (visibleTurn !== turn || !secret) return null;

  return (
    <button
      type="button"
      onClick={() => setVisibleTurn(null)}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-night-deep/80 p-6 text-center backdrop-blur-sm"
    >
      <span className="text-6xl animate-wiggle">✏️</span>
      <span className="font-display text-3xl font-bold text-white animate-pop-in">Sua vez de desenhar!</span>
      <span className="rounded-3xl border-[3px] border-ink bg-paper px-6 py-4 shadow-pop-lg animate-celebrate">
        <span className="block font-display text-sm font-semibold uppercase tracking-wider text-ink/60">A palavra é</span>
        <span className="block font-display text-4xl font-bold uppercase text-berry">{secret.word}</span>
      </span>
      <span className="text-sm font-bold text-white/60">Toque para começar</span>
    </button>
  );
}
