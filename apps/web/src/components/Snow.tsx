"use client";

import { useState } from "react";
import { useIsClient } from "@/lib/useBrowser";

interface Flake {
  left: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
}

/** Neve leve ao fundo. Gerada só no cliente para evitar diferença de hidratação. */
export function Snow({ count = 26 }: { count?: number }) {
  const isClient = useIsClient();
  const [flakes] = useState<Flake[]>(() =>
    Array.from({ length: count }, () => ({
      left: Math.random() * 100,
      size: 2 + Math.random() * 4,
      duration: 9 + Math.random() * 12,
      delay: -Math.random() * 20,
      opacity: 0.25 + Math.random() * 0.5,
    })),
  );
  if (!isClient) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
