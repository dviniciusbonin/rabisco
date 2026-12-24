import type { RoomMusic } from "./types";

export const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
export const YOUTUBE_PLAYLIST_ID = /^[A-Za-z0-9_-]{10,64}$/;

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"]);

/**
 * Extracts a video or playlist from a pasted YouTube link (watch, youtu.be, shorts,
 * embed, playlist or music.youtube.com). A link with both plays the playlist.
 */
export function parseYouTubeUrl(input: string): RoomMusic | null {
  let url: URL;
  try {
    url = new URL(input.trim().replace(/^(?!https?:\/\/)/, "https://"));
  } catch {
    return null;
  }
  if (!YOUTUBE_HOSTS.has(url.hostname)) return null;

  const list = url.searchParams.get("list");
  if (list && YOUTUBE_PLAYLIST_ID.test(list)) return { kind: "playlist", id: list };

  const segments = url.pathname.split("/").filter(Boolean);
  const candidate =
    url.hostname === "youtu.be"
      ? segments[0]
      : segments[0] === "shorts" || segments[0] === "embed" || segments[0] === "live"
        ? segments[1]
        : url.searchParams.get("v");
  return candidate && YOUTUBE_VIDEO_ID.test(candidate) ? { kind: "video", id: candidate } : null;
}
