"use client";

import { Home, RotateCcw, Trophy } from "lucide-react";
import { useState } from "react";
import { MIN_PLAYERS_TO_START, type PublicRoomState } from "@rabisco/shared";
import { usePhoto } from "@/lib/photos";
import { rankPlayers, type RankedPlayer } from "@/lib/ranking";
import type { RoomView } from "@/lib/useRoom";
import { Confetti } from "./Confetti";
import { WaitingDots } from "./Lobby";
import { AvatarBubble, Button, Card, cn, danceMove } from "./ui";

const PODIUM = [
  { place: 2, height: "h-24", color: "bg-[#c9d2e3]" },
  { place: 1, height: "h-36", color: "bg-sun" },
  { place: 3, height: "h-16", color: "bg-[#e7a86b]" },
] as const;

// A medalha segue a posição real, para que empatados recebam a mesma.
const MEDALS = ["🥇", "🥈", "🥉"];

function PodiumColumn({ player, place, height, color, large }: {
  player: RankedPlayer | undefined;
  place: number;
  height: string;
  color: string;
  large: boolean;
}) {
  if (!player) return <div className="flex-1" />;
  const medal = MEDALS[player.rank - 1] ?? "🏅";
  return (
    <div className="flex flex-1 flex-col items-center gap-2 animate-slide-up" style={{ animationDelay: `${(3 - place) * 250}ms` }}>
      {player.rank === 1 && <span className="text-4xl animate-float">👑</span>}
      <AvatarBubble player={player} size={large ? "2xl" : "lg"} className={place === 1 ? "scale-125" : undefined} />
      <span className={cn("max-w-full truncate px-1 font-display font-bold text-white", large ? "text-3xl" : "text-lg")}>
        {player.nickname}
      </span>
      <span className={cn("font-display font-bold text-sun", large ? "text-2xl" : "text-base")}>{player.score} pts</span>
      <div
        className={cn(
          "flex w-full items-start justify-center rounded-t-2xl border-[3px] border-b-0 border-ink pt-2 text-3xl",
          large ? (place === 1 ? "h-52" : place === 2 ? "h-36" : "h-24") : height,
          color,
        )}
      >
        {medal}
      </div>
    </div>
  );
}

/** The winner's photo, big, with a congratulations banner. Renders nothing without a photo. */
function ChampionPhoto({ player, large }: { player: RankedPlayer; large: boolean }) {
  const photo = usePhoto(player.id);
  if (!photo) return null;
  return (
    <figure className={cn("relative flex flex-col items-center animate-celebrate", large ? "mt-16" : "mt-10")}>
      <span className={cn("absolute z-10 animate-float", large ? "-top-16 text-8xl" : "-top-10 text-6xl")}>👑</span>
      {/* eslint-disable-next-line @next/next/no-img-element -- data URL, nothing for next/image to optimize */}
      <img
        src={photo}
        alt={`Foto de ${player.nickname}`}
        data-move={danceMove(player.id)}
        className={cn(
          "avatar-dance rounded-full border-[6px] border-sun object-cover shadow-[0_8px_0_#1f1534,0_0_60px_rgb(255_210_63/0.6)]",
          large ? "size-80" : "size-52",
        )}
      />
      <figcaption
        className={cn(
          "-mt-6 -rotate-2 rounded-2xl border-[3px] border-ink bg-berry px-5 py-1.5 text-center font-display font-bold text-white shadow-pop",
          large ? "text-4xl" : "text-2xl",
        )}
      >
        Parabéns, {player.nickname}! 🎉
      </figcaption>
    </figure>
  );
}

export function GameOver({ state, room, large = false }: { state: PublicRoomState; room: RoomView | null; large?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ranked = rankPlayers(state.players);
  const champions = ranked.filter((p) => p.rank === 1);
  const canRestart = state.players.filter((p) => p.connected).length >= MIN_PLAYERS_TO_START;

  const playAgain = async () => {
    if (!room) return;
    setBusy(true);
    setError(null);
    const result = await room.actions.startGame();
    setBusy(false);
    if (!result.ok) setError(result.message);
  };

  return (
    <div className={cn("mx-auto flex w-full flex-col items-center gap-6", large ? "max-w-5xl" : "max-w-lg")}>
      <Confetti />
      <div className="flex flex-wrap justify-center gap-8">
        {champions.map((p) => (
          <ChampionPhoto key={p.id} player={p} large={large} />
        ))}
      </div>

      <div className="flex flex-col items-center gap-1 text-center animate-celebrate">
        <Trophy className={cn("text-sun drop-shadow-[0_4px_0_#1f1534]", large ? "size-24" : "size-16")} strokeWidth={2.5} />
        <h1 className={cn("font-display font-bold text-white", large ? "text-7xl" : "text-4xl")}>
          {champions.length > 1 ? "Empate no topo!" : `${champions[0]?.nickname ?? "Ninguém"} venceu!`}
        </h1>
      </div>

      <div className="flex w-full items-end gap-2 px-2">
        {PODIUM.map((slot) => (
          <PodiumColumn key={slot.place} player={ranked[slot.place - 1]} {...slot} large={large} />
        ))}
      </div>

      <Card className="w-full">
        <ol className="flex flex-col gap-2">
          {ranked.map((p) => (
            <li key={p.id} className={cn("flex items-center gap-3 rounded-2xl px-2 py-1.5", p.id === room?.myId && "bg-sun/30")}>
              <span className={cn("w-8 text-center font-display font-bold text-ink/50", large ? "text-3xl" : "text-xl")}>{p.rank}º</span>
              <AvatarBubble player={p} size={large ? "lg" : "sm"} />
              <span className={cn("flex-1 truncate font-display font-semibold", large ? "text-3xl" : "text-lg")}>{p.nickname}</span>
              <span className={cn("font-display font-bold text-grape tabular-nums", large ? "text-3xl" : "text-xl")}>{p.score}</span>
            </li>
          ))}
        </ol>
      </Card>

      {room?.isHost ? (
        <div className="flex w-full flex-col gap-3 sm:flex-row">
          <Button size="lg" className="flex-1" icon={<RotateCcw className="size-6" />} loading={busy} disabled={!canRestart} onClick={playAgain}>
            Jogar novamente
          </Button>
          <Button size="lg" variant="secondary" className="flex-1" icon={<Home className="size-6" />} onClick={room.actions.backToLobby}>
            Voltar ao lobby
          </Button>
        </div>
      ) : (
        <Card className="w-full py-3">
          <WaitingDots text="Aguardando o anfitrião" />
        </Card>
      )}
      {error && <p className="font-bold text-sun">{error}</p>}
    </div>
  );
}
