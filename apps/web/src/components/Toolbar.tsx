"use client";

import { Eraser, Pencil, Trash2 } from "lucide-react";
import { BRUSH_SIZES, PALETTE } from "@rabisco/shared";
import type { Brush } from "./DrawingCanvas";
import { cn } from "./ui";

export function Toolbar({ brush, onChange, onClear }: { brush: Brush; onChange: (brush: Brush) => void; onClear: () => void }) {
  const toolButton = (active: boolean) =>
    cn(
      "flex size-11 shrink-0 items-center justify-center rounded-xl border-[3px] border-ink shadow-pop-sm transition active:translate-y-0.5 active:shadow-none sm:size-12",
      active ? "bg-grape text-white" : "bg-white text-ink",
    );

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border-[3px] border-ink bg-paper p-2.5 shadow-pop sm:gap-3 sm:p-3">
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button type="button" aria-label="Lápis" className={toolButton(brush.tool === "pencil")} onClick={() => onChange({ ...brush, tool: "pencil" })}>
          <Pencil className="size-6" strokeWidth={2.5} />
        </button>
        <button type="button" aria-label="Borracha" className={toolButton(brush.tool === "eraser")} onClick={() => onChange({ ...brush, tool: "eraser" })}>
          <Eraser className="size-6" strokeWidth={2.5} />
        </button>
        <div className="mx-1 hidden h-8 w-0.5 rounded bg-ink/15 sm:block" />
        <div className="flex min-w-0 flex-1 items-center justify-around">
          {BRUSH_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              aria-label={`Espessura ${size}`}
              onClick={() => onChange({ ...brush, size })}
              className={cn(
                "flex size-9 items-center justify-center rounded-xl border-[3px] transition sm:size-11",
                brush.size === size ? "border-ink bg-sun" : "border-transparent",
              )}
            >
              <span
                className="rounded-full bg-ink"
                style={{ width: Math.max(5, size * 440), height: Math.max(5, size * 440) }}
              />
            </button>
          ))}
        </div>
        <div className="mx-1 hidden h-8 w-0.5 rounded bg-ink/15 sm:block" />
        <button
          type="button"
          aria-label="Limpar desenho"
          onClick={onClear}
          className="flex size-11 shrink-0 items-center justify-center sm:size-12 rounded-xl border-[3px] border-ink bg-white text-berry shadow-pop-sm active:translate-y-0.5 active:shadow-none"
        >
          <Trash2 className="size-6" strokeWidth={2.5} />
        </button>
      </div>
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
        {PALETTE.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`Cor ${color}`}
            onClick={() => onChange({ ...brush, color, tool: "pencil" })}
            className={cn(
              "aspect-square rounded-full border-[3px] border-ink transition",
              brush.tool === "pencil" && brush.color === color ? "scale-110 ring-4 ring-sun" : "hover:scale-105",
            )}
            style={{ background: color }}
          />
        ))}
      </div>
    </div>
  );
}
