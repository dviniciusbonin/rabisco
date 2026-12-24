"use client";

import { Users } from "lucide-react";
import { MAX_PLAYERS, type PublicRoomState } from "@rabisco/shared";
import { useWakeLock } from "@/lib/device";
import type { RoomView } from "@/lib/useRoom";
import { ChatFeed } from "./ChatFeed";
import { CorrectBurst } from "./CorrectBurst";
import { DrawingCanvas } from "./DrawingCanvas";
import { GameOver } from "./GameOver";
import { Scoreboard, Timer, WordHint } from "./GameHud";
import { WaitingDots } from "./Lobby";
import { PlayerList } from "./PlayerList";
import { RoomCode, RoomQr } from "./RoomShare";
import { AvatarBubble, Card, ConnectionBadge, Logo } from "./ui";

function TvLobby({ state }: { state: PublicRoomState }) {
  return (
    <div className="grid w-full flex-1 items-start gap-6 lg:grid-cols-[auto_1fr]">
      <Card className="flex flex-col items-center gap-6 p-8">
        <RoomCode code={state.code} size="xl" />
        <RoomQr code={state.code} size={260} />
        <p className="max-w-sm text-center font-display text-xl font-semibold text-ink/60">
          Escaneie o QR Code com o celular ou abra o endereço acima e digite o código.
        </p>
      </Card>
      <Card className="flex flex-col gap-5 p-8">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-3 font-display text-4xl font-bold">
            <Users className="size-10 text-grape" strokeWidth={2.5} /> Jogadores
          </h2>
          <span className="rounded-full border-[3px] border-ink bg-sun px-4 py-1 font-display text-2xl font-bold">
            {state.players.length}/{MAX_PLAYERS}
          </span>
        </div>
        {state.players.length === 0 ? (
          <p className="py-10 text-center font-display text-2xl font-semibold text-ink/50">
            Ninguém entrou ainda. O primeiro a entrar será o anfitrião 👑
          </p>
        ) : (
          <PlayerList players={state.players} hostId={state.hostId} myId={null} large />
        )}
        <WaitingDots text={state.players.length < 2 ? "Aguardando jogadores" : "Aguardando o anfitrião começar"} />
      </Card>
    </div>
  );
}

function TvTurn({ room, state }: { room: RoomView; state: PublicRoomState }) {
  const game = state.game;
  if (!game) return null;
  const drawer = state.players.find((p) => p.id === game.drawerId);

  return (
    <div className="grid w-full flex-1 gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex items-center justify-between gap-4 rounded-3xl border-[3px] border-ink bg-paper px-6 py-4 shadow-pop-lg">
          <div className="flex items-center gap-4">
            {drawer && <AvatarBubble player={drawer} size="lg" />}
            <div>
              <div className="font-display text-lg font-semibold text-ink/60">
                Rodada {game.round} · {game.category} · 🏆 vence quem chegar a {game.winningScore}
              </div>
              <div className="font-display text-4xl font-bold">✏️ {drawer?.nickname ?? "Alguém"} está desenhando</div>
            </div>
          </div>
          {state.phase === "drawing" && <Timer endsAt={game.endsAt} clockOffset={room.clockOffset} large />}
        </div>
        <div className="mx-auto w-full" style={{ maxWidth: "calc((100dvh - 360px) * 4 / 3)" }}>
          <DrawingCanvas store={room.drawing} canDraw={false} className="border-4 shadow-pop-lg" />
        </div>
        <div className="rounded-3xl border-[3px] border-ink bg-paper px-6 py-4 shadow-pop">
          {state.phase === "turnEnd" ? (
            <p className="text-center font-display text-5xl font-bold uppercase text-berry animate-celebrate">
              {game.revealedWord}
            </p>
          ) : (
            <WordHint hint={game.hint} large />
          )}
        </div>
      </div>

      <aside className="flex flex-col gap-4">
        <Card className="p-4">
          <h2 className="mb-3 font-display text-2xl font-bold">Ranking</h2>
          <Scoreboard players={state.players} game={game} />
        </Card>
        <Card className="flex min-h-0 flex-1 flex-col p-4">
          <h2 className="mb-2 font-display text-2xl font-bold">Palpites</h2>
          <ChatFeed messages={room.messages.slice(-14)} className="max-h-[40dvh] flex-1" large />
        </Card>
      </aside>
      <CorrectBurst messages={room.messages} myId={null} large />
    </div>
  );
}

export function TvView({ room }: { room: RoomView }) {
  const { state } = room;
  useWakeLock(true);
  return (
    <main className="flex min-h-dvh flex-col gap-6 p-6 2xl:p-10">
      <header className="flex items-center justify-between">
        <Logo size="md" />
        <div className="flex items-center gap-4">
          {state && (
            <span className="rounded-2xl border-[3px] border-ink bg-white px-4 py-1 font-display text-2xl font-bold tracking-widest text-grape shadow-pop-sm">
              {state.code}
            </span>
          )}
          <ConnectionBadge connected={room.connected} />
        </div>
      </header>
      {!state ? (
        <p className="mt-20 text-center font-display text-3xl text-white/80">Conectando…</p>
      ) : state.phase === "lobby" ? (
        <TvLobby state={state} />
      ) : state.phase === "gameOver" ? (
        <GameOver state={state} room={null} large />
      ) : (
        <TvTurn room={room} state={state} />
      )}
    </main>
  );
}
