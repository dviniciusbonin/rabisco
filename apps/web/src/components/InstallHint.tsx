"use client";

import { Share, Smartphone, X } from "lucide-react";
import { useEffect, useState } from "react";
import { isStandalone } from "@/lib/device";
import { getInstallPrompt, subscribeInstallPrompt, type BeforeInstallPromptEvent } from "@/lib/install";

type Platform = "ios" | "android" | "other";

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  // iPadOS se apresenta como Mac, mas tem toque.
  if (/iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}

export function InstallHint() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;
    setPlatform(detectPlatform());
    setPrompt(getInstallPrompt());
    return subscribeInstallPrompt(() => setPrompt(getInstallPrompt()));
  }, []);

  if (platform === null) return null;

  if (prompt) {
    return (
      <button
        type="button"
        onClick={async () => {
          await prompt.prompt();
          await prompt.userChoice;
          setPrompt(null);
        }}
        className="inline-flex items-center gap-2 rounded-2xl border-2 border-white/30 bg-white/10 px-4 py-2 font-display font-semibold text-white hover:bg-white/20"
      >
        <Smartphone className="size-5" /> Instalar o app
      </button>
    );
  }

  if (platform === "other") return null;

  return open ? (
    <div className="relative w-full rounded-2xl border-2 border-white/30 bg-white/10 p-4 pr-10 text-white animate-pop-in">
      <button type="button" aria-label="Fechar" onClick={() => setOpen(false)} className="absolute right-2 top-2 p-1 text-white/70">
        <X className="size-5" />
      </button>
      <p className="font-display text-lg font-semibold">Jogue como app 📲</p>
      {platform === "ios" ? (
        <p className="mt-1 text-sm font-semibold text-white/80">
          No Safari, toque em <Share className="inline size-4 -translate-y-0.5" /> <b>Compartilhar</b> e depois em{" "}
          <b>Adicionar à Tela de Início</b>. O Rabisco! abre em tela cheia.
        </p>
      ) : (
        <p className="mt-1 text-sm font-semibold text-white/80">
          No Chrome, abra o menu <b>⋮</b> e toque em <b>Adicionar à tela inicial</b>.
        </p>
      )}
    </div>
  ) : (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="inline-flex items-center gap-2 font-display font-semibold text-white/70 underline-offset-4 hover:underline"
    >
      <Smartphone className="size-5" /> Adicionar à tela inicial
    </button>
  );
}
