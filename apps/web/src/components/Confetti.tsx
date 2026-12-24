"use client";

import { useState } from "react";
import { useIsClient } from "@/lib/useBrowser";

const COLORS = ["#e63946", "#ff8c42", "#ffd23f", "#2ec27e", "#3a86ff", "#8338ec", "#ff5da2"];

interface Piece {
  left: number;
  color: string;
  duration: number;
  delay: number;
  drift: number;
  round: boolean;
}

export function Confetti({ count = 90 }: { count?: number }) {
  const isClient = useIsClient();
  const [pieces] = useState<Piece[]>(() =>
    Array.from({ length: count }, (_, i) => ({
      left: Math.random() * 100,
      color: COLORS[i % COLORS.length] ?? "#ffd23f",
      duration: 2.6 + Math.random() * 2.6,
      delay: Math.random() * 1.5,
      drift: (Math.random() - 0.5) * 240,
      round: Math.random() > 0.6,
    })),
  );
  if (!isClient) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={
            {
              left: `${p.left}%`,
              background: p.color,
              borderRadius: p.round ? "9999px" : "2px",
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              "--drift": `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
