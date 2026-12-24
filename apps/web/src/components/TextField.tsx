"use client";

import type { InputHTMLAttributes } from "react";
import { cn } from "./ui";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export function TextField({ label, className, id, ...rest }: TextFieldProps) {
  const inputId = id ?? `field-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <label htmlFor={inputId} className="flex flex-col gap-1.5">
      <span className="font-display text-sm font-semibold uppercase tracking-wide text-ink/70">{label}</span>
      <input
        id={inputId}
        {...rest}
        className={cn(
          "min-h-14 w-full rounded-2xl border-[3px] border-ink bg-white px-4 text-xl font-bold text-ink outline-none transition placeholder:font-semibold placeholder:text-ink/30",
          "focus:-translate-y-0.5 focus:shadow-pop focus:ring-4 focus:ring-sun/60",
          className,
        )}
      />
    </label>
  );
}
