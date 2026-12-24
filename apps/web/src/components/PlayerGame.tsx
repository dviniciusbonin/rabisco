"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BRUSH_SIZES, PALETTE, type PublicRoomState } from "@rabisco/shared";
import { useWakeLock } from "@/lib/device";
import { getSocket } from "@/lib/socket";
import type { RoomView } from "@/lib/useRoom";
import { ChatFeed } from "./ChatFeed";
import { CorrectBurst } from "./CorrectBurst";
import { DrawingCanvas, type Brush } from "./DrawingCanvas";
import { GameOver } from "./GameOver";
import { HintButton, ScoreStrip, SecretWordBanner, SkipButton, Timer, WordHint } from "./GameHud";
import { GuessInput } from "./GuessInput";
import { LeaveButton } from "./LeaveButton";
import { Lobby } from "./Lobby";
import { Toolbar } from "./Toolbar";
import { TurnEndOverlay } from "./TurnEndOverlay";
import { YourTurnSplash } from "./YourTurnSplash";
import { ConnectionBadge, Logo, cn } from "./ui";

const DEFAULT_BRUSH: Brush = { tool: "pencil", color: PALETTE[0], size: BRUSH_SIZES[1] };

function TurnView({ room, state }: { room: RoomView; state: PublicRoomState }) {
  const [brush, setBrush] = useState<Brush>(DEFAULT_BRUSH);
  const game = state.game;
  if (!game) return null;

  const drawer = state.players.find((p) => p.id === game.drawerId);
  const isDrawer = room.myId === game.drawerId;
  const guessed = room.myId !== null && game.guessedIds.includes(room.myId);
  const drawing = state.phase === "drawing";

  const giveHint = () => getSocket().emit("turn:hint");
  const skip = () => getSocket().emit("turn:skip");

  const clear = () => {
    room.drawing.clear();
    getSocket().emit("draw:clear");
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-2 sm:gap-3 lg:grid lg:grid-cols-[1fr_320px] lg:items-start">
      <div className="flex flex-1 flex-col gap-2 sm:gap-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl border-[3px] border-ink bg-paper px-2.5 py-2 shadow-pop sm:px-3">
          <span className="hidden font-display text-sm font-bold text-ink/60 sm:block">
            Rodada {game.round} · meta {game.winningScore}
          </span>
          <div className="min-w-0 flex-1 sm:px-2">
            {isDrawer && room.secret ? (
              <div className="flex flex-col items-center gap-1.5">
                <SecretWordBanner secret={room.secret} />
                {drawing && (
                  <>
                    {game.hintsUsed > 0 && <WordHint hint={game.hint} />}
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <HintButton game={game} onHint={giveHint} />
                      <SkipButton onSkip={skip} />
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <span className="max-w-full truncate text-center text-xs font-bold text-ink/60 sm:text-sm">
                  <span className="sm:hidden">
                    🏆{game.winningScore} ·{" "}
                  </span>
                  ✏️ {drawer?.nickname ?? "Alguém"} · {game.category}
                </span>
                <WordHint hint={game.hint} />
              </div>
            )}
          </div>
          {drawing && <Timer endsAt={game.endsAt} clockOffset={room.clockOffset} />}
        </div>

        {/* Em telas baixas (notebook/paisagem) limita pela altura para as ferramentas caberem. */}
        <div
          className="mx-auto w-full"
          style={{ maxWidth: `max(280px, calc((100dvh - ${isDrawer ? 360 : 250}px) * 4 / 3))` }}
        >
          <DrawingCanvas store={room.drawing} canDraw={isDrawer && drawing} brush={brush} />
        </div>

        {isDrawer && drawing && <Toolbar brush={brush} onChange={setBrush} onClear={clear} />}

        <div className="lg:hidden">
          <ScoreStrip players={state.players} game={game} myId={room.myId} />
        </div>

        {/* No celular o campo de palpite fica fixo no rodapé, sempre ao alcance do polegar. */}
        {!isDrawer && drawing && (
          <div className="sticky bottom-0 z-20 -mx-2 mt-auto bg-night-deep/85 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md sm:-mx-4 sm:px-4 lg:static lg:mx-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
            {guessed ? (
              <div className="rounded-2xl border-[3px] border-ink bg-mint px-4 py-3 text-center font-display text-xl font-bold text-white shadow-pop">
                Você acertou! Aguarde os outros… 🎉
              </div>
            ) : (
              <GuessInput onSubmit={room.actions.sendGuess} />
            )}
          </div>
        )}
      </div>

      <aside className="hidden flex-col gap-3 lg:flex">
        <ScoreStrip players={state.players} game={game} myId={room.myId} />
        <div className="rounded-2xl border-[3px] border-ink bg-cream/90 p-2 shadow-pop">
          <ChatFeed messages={room.messages} className="h-[520px]" />
        </div>
      </aside>

      {state.phase === "turnEnd" && <TurnEndOverlay game={game} players={state.players} clockOffset={room.clockOffset} />}
      {isDrawer && drawing && <YourTurnSplash turn={game.turn} secret={room.secret} />}
      <CorrectBurst messages={room.messages} myId={room.myId} />
    </div>
  );
}

export function PlayerGame({ room }: { room: RoomView }) {
  const router = useRouter();
  const { state } = room;

  useWakeLock(state !== null && state.phase !== "lobby");

  const leave = () => {
    room.actions.leave();
    router.push("/");
  };

  const inTurn = state?.phase === "drawing" || state?.phase === "turnEnd";

  return (
    <main className={cn("flex min-h-dvh flex-col gap-2 px-2 pt-2 sm:gap-3 sm:px-4 sm:pt-3", inTurn ? "pb-0 lg:pb-6" : "pb-6")}>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2">
        <Logo size="sm" />
        <div className="flex items-center gap-2">
          <ConnectionBadge connected={room.connected} />
          <LeaveButton onLeave={leave} />
        </div>
      </header>

      {!state ? (
        <p className="mt-20 text-center font-display text-2xl text-white/80">Entrando na sala…</p>
      ) : state.phase === "lobby" ? (
        <Lobby room={room} state={state} />
      ) : state.phase === "gameOver" ? (
        <GameOver state={state} room={room} />
      ) : (
        <TurnView room={room} state={state} />
      )}
    </main>
  );
}
