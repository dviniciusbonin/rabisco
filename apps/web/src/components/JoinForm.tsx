"use client";

import { DoorOpen, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { NICKNAME_MAX_LENGTH, nicknameSchema } from "@rabisco/shared";
import { joinRoom } from "@/lib/actions";
import { getSocket } from "@/lib/socket";
import type { Session } from "@/lib/session";
import { PhotoPicker } from "./PhotoPicker";
import { TextField } from "./TextField";
import { Button, Card, Logo } from "./ui";

/** Usado quando alguém abre o link/QR Code da sala sem ter entrado ainda (ou reabriu o app). */
export function JoinForm({
  code,
  remembered,
  onJoined,
}: {
  code: string;
  /** Sessão anterior deste aparelho nesta sala: permite voltar com um toque, mantendo os pontos. */
  remembered: Session | null;
  onJoined: (session: Session) => void;
}) {
  const [nickname, setNickname] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showContinue, setShowContinue] = useState(remembered !== null);

  const handleContinue = async () => {
    if (!remembered) return;
    setError(null);
    setBusy(true);
    const result = await joinRoom(code, remembered.nickname, remembered.token);
    setBusy(false);
    if (result.ok) onJoined({ ...result.data, nickname: remembered.nickname });
    else {
      setShowContinue(false);
      setError(result.message);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const parsed = nicknameSchema.safeParse(nickname);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Apelido inválido");
      return;
    }
    setBusy(true);
    const result = await joinRoom(code, parsed.data);
    setBusy(false);
    if (result.ok) {
      if (photo) getSocket().emit("player:photo", { photo });
      onJoined({ ...result.data, nickname: parsed.data });
    }
    else setError(result.message);
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 px-4 py-10">
      <Logo size="md" />
      {showContinue && remembered && (
        <Card className="flex w-full flex-col gap-3 animate-pop-in">
          <p className="text-center font-display text-lg font-semibold text-ink/70">Bem-vindo de volta! 👋</p>
          <Button size="lg" variant="accent" icon={<RotateCcw className="size-6" />} loading={busy} onClick={handleContinue}>
            Continuar como {remembered.nickname}
          </Button>
          <button type="button" onClick={() => setShowContinue(false)} className="font-bold text-ink/50 underline-offset-4 hover:underline">
            Entrar com outro apelido
          </button>
        </Card>
      )}
      <Card className={showContinue && remembered ? "hidden" : "w-full animate-pop-in"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="text-center">
            <p className="font-display text-lg font-semibold text-ink/60">Entrando na sala</p>
            <p className="font-display text-5xl font-bold tracking-[0.25em] text-grape">{code}</p>
          </div>
          <div className="flex items-start gap-3">
            <PhotoPicker photo={photo} onChange={setPhoto} />
            <div className="min-w-0 flex-1">
              <TextField
                label="Seu apelido"
                placeholder="Ex.: Vovô Zé"
                value={nickname}
                maxLength={NICKNAME_MAX_LENGTH}
                onChange={(e) => setNickname(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" size="lg" icon={<DoorOpen className="size-6" />} loading={busy}>
            Entrar
          </Button>
          {error && (
            <p role="alert" className="rounded-2xl border-2 border-berry bg-berry/10 px-4 py-3 text-center font-bold text-berry">
              {error}
            </p>
          )}
        </form>
      </Card>
      <Link href="/" className="font-bold text-white/70 underline-offset-4 hover:underline">
        Voltar ao início
      </Link>
    </main>
  );
}
