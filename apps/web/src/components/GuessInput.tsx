"use client";

import { Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { GUESS_MAX_LENGTH } from "@rabisco/shared";

export function GuessInput({ onSubmit }: { onSubmit: (text: string) => void }) {
  const [text, setText] = useState("");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    onSubmit(value);
    setText("");
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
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
