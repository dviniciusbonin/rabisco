"use client";

import { LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "./ui";

/** Sair exige dois toques, para ninguém abandonar a partida sem querer. */
export function LeaveButton({ onLeave }: { onLeave: () => void }) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const id = window.setTimeout(() => setArmed(false), 3000);
    return () => window.clearTimeout(id);
  }, [armed]);

  return (
    <button
      type="button"
      onClick={() => (armed ? onLeave() : setArmed(true))}
      aria-label={armed ? "Confirmar saída da sala" : "Sair da sala"}
      className={cn(
        "flex h-9 items-center justify-center gap-1.5 rounded-xl border-2 text-white transition-all",
        armed ? "border-berry bg-berry px-3 font-display text-sm font-bold animate-pop-in" : "w-9 border-white/30 bg-white/10 hover:bg-white/20",
      )}
    >
      <LogOut className="size-4" />
      {armed && "Sair?"}
    </button>
  );
}
