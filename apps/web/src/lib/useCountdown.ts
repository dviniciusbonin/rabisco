"use client";

import { useEffect, useState } from "react";

/** Segundos restantes até `endsAt` (relógio do servidor), corrigido pelo offset do relógio local. */
export function useCountdown(endsAt: number | null, clockOffset: number): number {
  const compute = () => (endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - (Date.now() + clockOffset)) / 1000)));
  const [seconds, setSeconds] = useState(compute);

  useEffect(() => {
    setSeconds(compute());
    if (endsAt === null) return;
    const id = window.setInterval(() => setSeconds(compute()), 250);
    return () => window.clearInterval(id);
  }, [endsAt, clockOffset]);

  return seconds;
}
