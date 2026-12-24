"use client";

import { Drum, Music, Pause, Play, Volume1, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { RoomMusic } from "@rabisco/shared";
import { loadYouTubeApi, PLAYER_STATE, type YouTubePlayer } from "@/lib/youtube";
import { cn } from "./ui";

type Status = "loading" | "blocked" | "playing" | "paused" | "error" | "offline";

const VOLUME_STEP = 15;

/**
 * Background music for the TV: a small YouTube player pinned to a corner.
 * YouTube's terms do not allow a hidden, audio-only player, so it stays visible but tiny.
 * Render it with a key per track so a new link starts from a fresh player.
 */
export function TvMusic({
  music,
  bpm,
  onPlayingChange,
  onBeatTap,
}: {
  music: RoomMusic;
  bpm: number;
  onPlayingChange: (playing: boolean) => void;
  onBeatTap: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YouTubePlayer | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [volume, setVolume] = useState(50);
  const volumeRef = useRef(volume);

  // The TV makes the avatars dance only while the music actually plays.
  useEffect(() => onPlayingChange(status === "playing"), [status, onPlayingChange]);
  useEffect(() => () => onPlayingChange(false), [onPlayingChange]);

  useEffect(() => {
    let cancelled = false;
    // Browsers block autoplay with sound; without a user tap the player never reaches PLAYING.
    let blockedTimer: number | undefined;
    const mount = document.createElement("div");
    host.current?.appendChild(mount);

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return;
        player.current = new YT.Player(mount, {
          width: "100%",
          height: "100%",
          ...(music.kind === "video" ? { videoId: music.id } : {}),
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            loop: 1,
            playsinline: 1,
            rel: 0,
            // A single video only loops when it is also its own playlist.
            ...(music.kind === "video" ? { playlist: music.id } : { listType: "playlist", list: music.id }),
          },
          events: {
            onReady: ({ target }) => {
              target.setVolume(volumeRef.current);
              if (music.kind === "playlist") target.setLoop(true);
              target.playVideo();
              blockedTimer = window.setTimeout(() => setStatus((s) => (s === "loading" ? "blocked" : s)), 2500);
            },
            onStateChange: ({ data, target }) => {
              if (data === PLAYER_STATE.PLAYING) setStatus("playing");
              else if (data === PLAYER_STATE.PAUSED) setStatus("paused");
              else if (data === PLAYER_STATE.ENDED) target.playVideo();
            },
            onAutoplayBlocked: () => setStatus("blocked"),
            onError: () => setStatus("error"),
          },
        });
      })
      .catch(() => {
        if (!cancelled) setStatus("offline");
      });

    return () => {
      cancelled = true;
      window.clearTimeout(blockedTimer);
      player.current?.destroy();
      player.current = null;
      mount.remove();
    };
  }, [music.kind, music.id]);

  const changeVolume = (delta: number) => {
    const next = Math.min(100, Math.max(0, volume + delta));
    volumeRef.current = next;
    setVolume(next);
    player.current?.setVolume(next);
  };

  const toggle = () => {
    if (status === "playing") player.current?.pauseVideo();
    else player.current?.playVideo();
  };

  const message =
    status === "error"
      ? "Esse vídeo não pode tocar fora do YouTube. Escolha outro no lobby."
      : status === "offline"
        ? "Sem internet: a música não carregou."
        : null;

  return (
    <div className="fixed bottom-4 right-4 z-30 w-64 overflow-hidden rounded-2xl border-[3px] border-ink bg-ink shadow-pop-lg">
      <div className="relative aspect-video w-full bg-night-deep">
        <div ref={host} className="absolute inset-0 [&>iframe]:size-full" />
        {(status === "blocked" || status === "loading") && (
          <button
            type="button"
            onClick={() => player.current?.playVideo()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-night-deep/80 font-display text-lg font-bold text-white"
          >
            <Music className={cn("size-7 text-sun", status === "loading" && "animate-pulse")} />
            {status === "loading" ? "Carregando música…" : "Tocar música"}
          </button>
        )}
        {message && (
          <p className="absolute inset-0 flex items-center justify-center bg-night-deep/90 p-3 text-center text-sm font-bold text-white">
            {message}
          </p>
        )}
      </div>
      {!message && (
        <div className="flex items-center justify-between gap-1 bg-paper px-2 py-1">
          <button type="button" onClick={toggle} aria-label={status === "playing" ? "Pausar música" : "Tocar música"} className="rounded-lg p-1.5 hover:bg-ink/10">
            {status === "playing" ? <Pause className="size-5" /> : <Play className="size-5" />}
          </button>
          <button
            type="button"
            onClick={onBeatTap}
            title="Toque algumas vezes no ritmo da música para as fotos dançarem junto"
            className="flex items-center gap-1 rounded-lg px-1.5 py-1 font-display text-xs font-bold tabular-nums hover:bg-ink/10 active:scale-95"
          >
            <Drum className="size-5 text-berry" /> {bpm}
          </button>
          <div className="flex items-center">
            <button type="button" onClick={() => changeVolume(-VOLUME_STEP)} aria-label="Diminuir volume" className="rounded-lg p-1.5 hover:bg-ink/10">
              <Volume1 className="size-5" />
            </button>
            <span className="w-8 text-center font-display text-xs font-bold tabular-nums">{volume}%</span>
            <button type="button" onClick={() => changeVolume(VOLUME_STEP)} aria-label="Aumentar volume" className="rounded-lg p-1.5 hover:bg-ink/10">
              <Volume2 className="size-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
