"use client";

import { Camera, X } from "lucide-react";
import { useRef, useState } from "react";
import { resizePhoto } from "@/lib/photos";
import { cn } from "./ui";

/**
 * Opens the phone's selfie camera through a file input. Unlike getUserMedia,
 * this works on plain http://LAN-IP pages, which is how phones reach the game.
 */
export function PhotoPicker({
  photo,
  onChange,
  size = "md",
}: {
  photo: string | null;
  onChange: (photo: string | null) => void;
  size?: "md" | "lg";
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(false);
    try {
      onChange(await resizePhoto(file));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative">
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label={photo ? "Trocar foto" : "Tirar foto"}
          className={cn(
            "flex items-center justify-center overflow-hidden rounded-full border-[3px] border-ink bg-cream shadow-pop-sm transition active:translate-y-0.5 active:shadow-none",
            size === "lg" ? "size-28" : "size-20",
            busy && "animate-pulse",
          )}
        >
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- data URL, nothing for next/image to optimize
            <img src={photo} alt="Sua foto" className="size-full object-cover" />
          ) : (
            <Camera className={cn("text-ink/50", size === "lg" ? "size-11" : "size-8")} strokeWidth={2.5} />
          )}
        </button>
        {photo && (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Remover foto"
            className="absolute -right-1 -top-1 flex size-7 items-center justify-center rounded-full border-2 border-ink bg-white text-ink"
          >
            <X className="size-4" strokeWidth={3} />
          </button>
        )}
      </div>
      <span className="text-xs font-bold text-ink/50">
        {error ? "Não deu, tente de novo" : photo ? "Toque para trocar" : "Foto (opcional)"}
      </span>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
    </div>
  );
}
