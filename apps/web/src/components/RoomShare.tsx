"use client";

import { Check, Copy } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { copyText } from "@/lib/clipboard";
import { useJoinUrl } from "@/lib/useJoinUrl";
import { cn } from "./ui";

export function RoomCode({ code, size = "md" }: { code: string; size?: "md" | "xl" }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (await copyText(code)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="font-display text-sm font-semibold uppercase tracking-widest text-ink/60">Código da sala</span>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "font-display font-bold tracking-[0.2em] text-grape",
            size === "xl" ? "text-8xl" : "text-6xl",
          )}
        >
          {code}
        </span>
        {size === "md" && (
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copiar código"
            className={cn(
              "flex size-12 items-center justify-center rounded-2xl border-[3px] border-ink shadow-pop-sm transition active:translate-y-0.5 active:shadow-none",
              copied ? "bg-mint text-white" : "bg-sun text-ink",
            )}
          >
            {copied ? <Check className="size-6" strokeWidth={3} /> : <Copy className="size-5" strokeWidth={2.5} />}
          </button>
        )}
      </div>
      {copied && <span className="text-sm font-bold text-mint animate-pop-in">Copiado!</span>}
    </div>
  );
}

export function RoomQr({ code, size = 168 }: { code: string; size?: number }) {
  const url = useJoinUrl(code);
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="flex items-center justify-center rounded-2xl border-[3px] border-ink bg-white p-3 shadow-pop-sm"
        style={{ width: size + 30, height: size + 30 }}
      >
        {url ? <QRCodeSVG value={url} size={size} fgColor="#1f1534" marginSize={0} /> : <span className="text-ink/40">…</span>}
      </div>
      {url && <span className="break-all text-center text-sm font-bold text-ink/60">{url.replace(/^https?:\/\//, "")}</span>}
    </div>
  );
}
