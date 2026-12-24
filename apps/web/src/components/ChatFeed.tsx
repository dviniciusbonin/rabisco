"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage } from "@rabisco/shared";
import { cn } from "./ui";

export function ChatFeed({ messages, className, large = false }: { messages: ChatMessage[]; className?: string; large?: boolean }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  return (
    <div className={cn("flex flex-col gap-1.5 overflow-y-auto", className)}>
      {messages.map((m) => (
        <div
          key={m.id}
          className={cn(
            "rounded-xl px-3 py-1.5 font-semibold animate-slide-up",
            large ? "text-lg" : "text-sm",
            m.kind === "guess" && "bg-white text-ink",
            m.kind === "correct" && "border-2 border-ink bg-mint font-bold text-white",
            m.kind === "system" && "bg-transparent text-center text-ink/50",
          )}
        >
          {m.kind === "guess" && (
            <>
              <span className="font-bold text-grape">{m.nickname}:</span> {m.text}
            </>
          )}
          {m.kind === "correct" && (
            <>
              🎉 {m.nickname} acertou! <span className="text-sun">+{m.points}</span>
            </>
          )}
          {m.kind === "system" && m.text}
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
}
