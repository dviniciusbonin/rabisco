"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@rabisco/shared";
import { vibrate } from "@/lib/device";
import { cn } from "./ui";

type Correct = Extract<ChatMessage, { kind: "correct" }>;

/** Feedback de acerto: destaque grande para quem acertou, aviso menor para os demais. */
export function CorrectBurst({ messages, myId, large = false }: { messages: ChatMessage[]; myId: string | null; large?: boolean }) {
  const [current, setCurrent] = useState<Correct | null>(null);
  const seen = useRef<Set<string> | null>(null);
  // O timer fica fora do ciclo do efeito: novas mensagens não podem cancelá-lo.
  const hideTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
  }, []);

  useEffect(() => {
    // Na primeira renderização ignora o histórico: só anima acertos novos.
    if (seen.current === null) {
      seen.current = new Set(messages.map((m) => m.id));
      return;
    }
    const fresh = messages.filter((m): m is Correct => m.kind === "correct" && !seen.current?.has(m.id));
    for (const m of messages) seen.current.add(m.id);
    const latest = fresh[fresh.length - 1];
    if (!latest) return;
    setCurrent(latest);
    if (latest.playerId === myId) vibrate([40, 30, 120]);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setCurrent(null), 2200);
  }, [messages, myId]);

  if (!current) return null;
  const mine = current.playerId === myId;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-1/4 z-50 flex justify-center px-4">
      <div
        key={current.id}
        className={cn(
          "rounded-3xl border-[3px] border-ink text-center font-display font-bold shadow-pop-lg animate-celebrate",
          mine ? "bg-mint px-8 py-5 text-white" : "bg-sun px-6 py-3 text-ink",
          large && "px-12 py-6",
        )}
      >
        <div className={cn(mine ? "text-4xl" : "text-2xl", large && "text-6xl")}>
          {mine ? "Você acertou! 🎉" : `${current.nickname} acertou! 🎉`}
        </div>
        <div className={cn("text-2xl", mine ? "text-sun" : "text-grape", large && "text-4xl")}>+{current.points}</div>
      </div>
    </div>
  );
}
