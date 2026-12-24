"use client";

// Minimal typings for the YouTube IFrame Player API (https://developers.google.com/youtube/iframe_api_reference).
export interface YouTubePlayer {
  playVideo(): void;
  pauseVideo(): void;
  setVolume(volume: number): void;
  setLoop(loop: boolean): void;
  setShuffle(shuffle: boolean): void;
  destroy(): void;
}

export const PLAYER_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2 } as const;

interface PlayerEvent {
  target: YouTubePlayer;
  data: number;
}

export interface PlayerOptions {
  width: string;
  height: string;
  videoId?: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady?: (event: PlayerEvent) => void;
    onStateChange?: (event: PlayerEvent) => void;
    onError?: (event: PlayerEvent) => void;
    onAutoplayBlocked?: (event: PlayerEvent) => void;
  };
}

interface YouTubeApi {
  Player: new (element: HTMLElement, options: PlayerOptions) => YouTubePlayer;
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let loading: Promise<YouTubeApi> | null = null;

/** Loads the IFrame API script once. Rejects when YouTube is unreachable (no internet). */
export function loadYouTubeApi(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("YouTube indisponível"));
    };
    document.head.appendChild(script);
  });
  return loading;
}
