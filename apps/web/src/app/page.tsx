"use client";

import { DoorOpen, RotateCcw, Sparkles, Tv } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { NICKNAME_MAX_LENGTH, ROOM_CODE_LENGTH, nicknameSchema, roomCodeSchema } from "@rabisco/shared";
import { createRoom, createTvRoom, joinRoom } from "@/lib/actions";
import { getSocket } from "@/lib/socket";
import { clearSession, loadRememberedSession, type Session } from "@/lib/session";
import { useBrowserValue } from "@/lib/useBrowser";
import { InstallHint } from "@/components/InstallHint";
import { PhotoPicker } from "@/components/PhotoPicker";
import { TextField } from "@/components/TextField";
import { Button, Card, Logo } from "@/components/ui";

type Busy = "create" | "join" | "tv" | "resume" | null;

export default function HomePage() {
  const router = useRouter();
  const stored = useBrowserValue<Session | null>(() => loadRememberedSession(), null);
  const [dismissed, setDismissed] = useState(false);
  const remembered = dismissed ? null : stored;
  // Untouched field (null) shows the remembered nickname.
  const [typedNickname, setNickname] = useState<string | null>(null);
  const nickname = typedNickname ?? stored?.nickname ?? "";
  const [photo, setPhoto] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);

  const handleResume = async () => {
    if (!remembered) return;
    setError(null);
    setBusy("resume");
    const result = await joinRoom(remembered.code, remembered.nickname, remembered.token);
    if (result.ok) router.push(`/sala/${result.data.code}`);
    else {
      clearSession(remembered.code);
      setDismissed(true);
      setError(result.message);
      setBusy(null);
    }
  };

  const validNickname = (): string | null => {
    const parsed = nicknameSchema.safeParse(nickname);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Apelido inválido");
      return null;
    }
    return parsed.data;
  };

  const enterRoom = (roomCode: string) => {
    if (photo) getSocket().emit("player:photo", { photo });
    router.push(`/sala/${roomCode}`);
  };

  const handleCreate = async () => {
    setError(null);
    const name = validNickname();
    if (!name) return;
    setBusy("create");
    const result = await createRoom(name);
    if (result.ok) enterRoom(result.data.code);
    else {
      setError(result.message);
      setBusy(null);
    }
  };

  const handleJoin = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const parsedCode = roomCodeSchema.safeParse(code);
    if (!parsedCode.success) {
      setError(`O código da sala tem ${ROOM_CODE_LENGTH} letras`);
      return;
    }
    const name = validNickname();
    if (!name) return;
    setBusy("join");
    const result = await joinRoom(parsedCode.data, name);
    if (result.ok) enterRoom(result.data.code);
    else {
      setError(result.message);
      setBusy(null);
    }
  };

  const handleTv = async () => {
    setError(null);
    setBusy("tv");
    const result = await createTvRoom();
    if (result.ok) router.push(`/tv/${result.data.code}`);
    else {
      setError(result.message);
      setBusy(null);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-5 px-4 py-8 sm:gap-6 sm:py-10">
      <div className="flex flex-col items-center gap-3 text-center animate-pop-in">
        <Logo size="xl" />
        <p className="max-w-xs font-display text-xl font-medium text-white/90">
          Desenhe, adivinhe e caia na risada com a família! 🎄
        </p>
      </div>

      {remembered && (
        <Button
          size="lg"
          variant="accent"
          className="w-full animate-pop-in"
          icon={<RotateCcw className="size-6" />}
          loading={busy === "resume"}
          disabled={busy !== null}
          onClick={handleResume}
        >
          Voltar para a sala {remembered.code}
        </Button>
      )}

      <Card className="flex w-full flex-col gap-4 animate-slide-up">
        <div className="flex items-start gap-3">
          <PhotoPicker photo={photo} onChange={setPhoto} />
          <div className="min-w-0 flex-1">
            <TextField
              label="Seu apelido"
              placeholder="Ex.: Tia Bia"
              value={nickname}
              maxLength={NICKNAME_MAX_LENGTH}
              autoComplete="nickname"
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>
        </div>

        <Button
          size="lg"
          variant="primary"
          icon={<Sparkles className="size-6" />}
          loading={busy === "create"}
          disabled={busy !== null}
          onClick={handleCreate}
        >
          Criar sala
        </Button>

        <div className="flex items-center gap-3 text-sm font-bold uppercase text-ink/40">
          <span className="h-0.5 flex-1 rounded bg-ink/15" /> ou entre numa sala <span className="h-0.5 flex-1 rounded bg-ink/15" />
        </div>

        <form onSubmit={handleJoin} className="flex flex-col gap-3">
          <TextField
            label="Código da sala"
            placeholder="ABCD"
            value={code}
            maxLength={ROOM_CODE_LENGTH}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="text-center font-display text-3xl tracking-[0.4em] uppercase"
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
          />
          <Button
            type="submit"
            size="lg"
            variant="accent"
            icon={<DoorOpen className="size-6" />}
            loading={busy === "join"}
            disabled={busy !== null}
          >
            Entrar na sala
          </Button>
        </form>

        {error && (
          <p role="alert" className="rounded-2xl border-2 border-berry bg-berry/10 px-4 py-3 text-center font-bold text-berry animate-pop-in">
            {error}
          </p>
        )}
      </Card>

      <Button variant="ghost" icon={<Tv className="size-5" />} loading={busy === "tv"} disabled={busy !== null} onClick={handleTv}>
        Usar esta tela como TV
      </Button>
      <InstallHint />
    </main>
  );
}
