"use client";

import { Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { GUESS_MAX_LENGTH } from "@rabisco/shared";
import { vibrate } from "@/lib/device";
import { getSocket } from "@/lib/socket";

export function GuessInput({ onSubmit }: { onSubmit: (text: string) => void }) {
  const [text, setText] = useState("");
  const [accentHint, setAccentHint] = useState(false);
  const lastGuess = useRef("");

  // Near miss on accents: put the guess back so it can be fixed, and say why.
  useEffect(() => {
    const socket = getSocket();
    let timer: number | undefined;
    const onAccent = () => {
      setText(lastGuess.current);
      setAccentHint(true);
      vibrate(60);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setAccentHint(false), 3000);
    };
    socket.on("guess:accent", onAccent);
    return () => {
      socket.off("guess:accent", onAccent);
      window.clearTimeout(timer);
    };
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    lastGuess.current = value;
    setAccentHint(false);
    onSubmit(value);
    setText("");
  };

  return (
    <form onSubmit={handleSubmit} className="relative flex gap-2">
      {accentHint && (
        <p
          role="status"
          className="absolute -top-12 left-0 right-16 rounded-2xl border-[3px] border-ink bg-sun px-3 py-1.5 text-center font-display font-bold text-ink shadow-pop animate-pop-in"
        >
          Quase! Confira os acentos ✍️
        </p>
      )}
      <input
        value={text}
        maxLength={GUESS_MAX_LENGTH}
        onChange={(e) => setText(e.target.value)}
        placeholder="Qual é o desenho?"
        autoComplete="off"
        autoCorrect="off"
        enterKeyHint="send"
        className="min-h-14 min-w-0 flex-1 rounded-2xl border-[3px] border-ink bg-white px-4 text-lg font-bold outline-none focus:ring-4 focus:ring-sun/60"
      />
      <button
        type="submit"
        aria-label="Enviar palpite"
        className="flex size-14 shrink-0 items-center justify-center rounded-2xl border-[3px] border-ink bg-berry text-white shadow-pop active:translate-y-1 active:shadow-none"
      >
        <Send className="size-6" strokeWidth={2.5} />
      </button>
    </form>
  );
}
