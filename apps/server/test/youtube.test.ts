import { describe, expect, it } from "vitest";
import { parseYouTubeUrl, settingsSchema } from "@rabisco/shared";

describe("links do YouTube", () => {
  it("reconhece os formatos comuns de vídeo", () => {
    const video = { kind: "video", id: "dQw4w9WgXcQ" };
    expect(parseYouTubeUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toEqual(video);
    expect(parseYouTubeUrl("youtube.com/watch?v=dQw4w9WgXcQ&t=42s")).toEqual(video);
    expect(parseYouTubeUrl("https://youtu.be/dQw4w9WgXcQ?si=abc")).toEqual(video);
    expect(parseYouTubeUrl("https://m.youtube.com/shorts/dQw4w9WgXcQ")).toEqual(video);
    expect(parseYouTubeUrl("https://music.youtube.com/watch?v=dQw4w9WgXcQ")).toEqual(video);
  });

  it("prefere a playlist quando o link tem uma", () => {
    const playlist = { kind: "playlist", id: "PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG" };
    expect(parseYouTubeUrl("https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG")).toEqual(playlist);
    expect(parseYouTubeUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG")).toEqual(playlist);
  });

  it("rejeita links que não são do YouTube ou estão incompletos", () => {
    expect(parseYouTubeUrl("https://vimeo.com/123456")).toBeNull();
    expect(parseYouTubeUrl("https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseYouTubeUrl("https://www.youtube.com/watch?v=curto")).toBeNull();
    expect(parseYouTubeUrl("não é link")).toBeNull();
  });

  it("o servidor só aceita ids válidos", () => {
    expect(settingsSchema.safeParse({ music: { kind: "video", id: "dQw4w9WgXcQ" } }).success).toBe(true);
    expect(settingsSchema.safeParse({ music: null }).success).toBe(true);
    expect(settingsSchema.safeParse({ music: { kind: "video", id: "<script>" } }).success).toBe(false);
    expect(settingsSchema.safeParse({ music: { kind: "audio", id: "dQw4w9WgXcQ" } }).success).toBe(false);
  });
});
