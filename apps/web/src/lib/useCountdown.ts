"use client";

import { useCallback, useSyncExternalStore } from "react";

function subscribeTicks(onTick: () => void): () => void {
  const id = window.setInterval(onTick, 250);
  return () => window.clearInterval(id);
}

/** Segundos restantes até `endsAt` (relógio do servidor), corrigido pelo offset do relógio local. */
export function useCountdown(endsAt: number | null, clockOffset: number): number {
  const compute = useCallback(
    () => (endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - (Date.now() + clockOffset)) / 1000))),
    [endsAt, clockOffset],
  );
  return useSyncExternalStore(subscribeTicks, compute, () => 0);
}
