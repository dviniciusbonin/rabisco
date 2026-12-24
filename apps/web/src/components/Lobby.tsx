"use client";

import { Play, Trophy, Tv, Users } from "lucide-react";
import {
  DRAWER_POINTS,
  GUESS_POINTS,
  GUESS_POINTS_OTHERS,
  MAX_PLAYERS,
  MIN_PLAYERS_TO_START,
  WINNING_SCORE,
  type DifficultySetting,
  type PublicRoomState,
  type RoomSettings,
} from "@rabisco/shared";
import { useState } from "react";
import type { RoomView } from "@/lib/useRoom";
import { PlayerList } from "./PlayerList";
import { RoomCode, RoomQr } from "./RoomShare";
import { Button, Card, cn } from "./ui";

const DIFFICULTIES: Array<{ value: DifficultySetting; label: string }> = [
  { value: "misto", label: "Misto" },
  { value: "facil", label: "Fácil" },
  { value: "medio", label: "Médio" },
  { value: "dificil", label: "Difícil" },
];

export function SettingsPanel({
  settings,
  editable,
  onChange,
}: {
  settings: RoomSettings;
  editable: boolean;
  onChange: (settings: RoomSettings) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-sun/40 px-4 py-3">
        <Trophy className="size-8 shrink-0 text-tangerine" strokeWidth={2.5} />
        <p className="font-display text-lg font-semibold leading-tight">
          Vence quem chegar a <span className="text-grape">{WINNING_SCORE} pontos</span> primeiro!
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <span className="font-display text-lg font-semibold">Dificuldade</span>
        <div className="grid grid-cols-4 gap-1.5 rounded-2xl border-[3px] border-ink bg-white p-1">
          {DIFFICULTIES.map((d) => (
            <button
              key={d.value}
              type="button"
              disabled={!editable}
              onClick={() => onChange({ ...settings, difficulty: d.value })}
              className={cn(
                "rounded-xl px-1 py-2 font-display text-sm font-semibold transition",
                settings.difficulty === d.value ? "bg-grape text-white" : "text-ink/60",
                editable && settings.difficulty !== d.value && "hover:bg-ink/5",
              )}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm font-semibold text-ink/50">
        Acertos valem {GUESS_POINTS.join(", ")} e {GUESS_POINTS_OTHERS} pontos · quem desenha ganha {DRAWER_POINTS} · 60s por desenho
      </p>
    </div>
  );
}

export function WaitingDots({ text }: { text: string }) {
  return (
    <p className="flex items-center justify-center gap-2 font-display text-lg font-semibold text-ink/60">
      {text}
      <span className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2 animate-bounce rounded-full bg-ink/50" style={{ animationDelay: `${i * 150}ms` }} />
        ))}
      </span>
    </p>
  );
}

export function Lobby({ room, state }: { room: RoomView; state: PublicRoomState }) {
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const connectedCount = state.players.filter((p) => p.connected).length;
  const canStart = connectedCount >= MIN_PLAYERS_TO_START;

  const handleStart = async () => {
    setError(null);
    setStarting(true);
    const result = await room.actions.startGame();
    setStarting(false);
    if (!result.ok) setError(result.message);
  };

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-4 lg:grid-cols-[1fr_1.2fr]">
      {/* No celular quem já entrou vê primeiro os jogadores e o botão de começar. */}
      <Card className="order-2 flex flex-col items-center gap-5 animate-slide-up lg:order-1">
        <RoomCode code={state.code} />
        <RoomQr code={state.code} />
        <p className="text-center text-sm font-semibold text-ink/60">
          Aponte a câmera do celular para o QR Code ou digite o código na tela inicial.
        </p>
        <a
          href={`/tv/${state.code}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 font-display font-semibold text-sky underline-offset-4 hover:underline"
        >
          <Tv className="size-5" /> Abrir modo TV
        </a>
      </Card>

      <div className="order-1 flex flex-col gap-4 lg:order-2">
        <Card className="flex flex-col gap-4 animate-slide-up">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
              <Users className="size-6 text-grape" strokeWidth={2.5} /> Jogadores
            </h2>
            <span className="rounded-full border-2 border-ink bg-sun px-3 py-0.5 font-display font-bold">
              {state.players.length}/{MAX_PLAYERS}
            </span>
          </div>
          <PlayerList players={state.players} hostId={state.hostId} myId={room.myId} />
        </Card>

        <Card className="flex flex-col gap-4 animate-slide-up">
          <SettingsPanel settings={state.settings} editable={room.isHost} onChange={room.actions.updateSettings} />
          {room.isHost ? (
            <>
              <Button size="lg" icon={<Play className="size-6 fill-white" />} disabled={!canStart} loading={starting} onClick={handleStart}>
                Começar partida
              </Button>
              {!canStart && (
                <p className="text-center text-sm font-bold text-ink/50">
                  Precisa de pelo menos {MIN_PLAYERS_TO_START} jogadores conectados.
                </p>
              )}
            </>
          ) : (
            <WaitingDots text="Aguardando o anfitrião começar" />
          )}
          {error && <p className="text-center font-bold text-berry">{error}</p>}
        </Card>
      </div>
    </div>
  );
}
