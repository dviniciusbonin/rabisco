"use client";

import { useSyncExternalStore } from "react";
import { PHOTO_SIZE } from "@rabisco/shared";

// Photos by player id, shared by every avatar without threading props through the tree.
let photos: Record<string, string> = {};
const listeners = new Set<() => void>();

export function setPhotos(next: Record<string, string>): void {
  photos = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePhoto(playerId: string | null | undefined): string | null {
  return useSyncExternalStore(
    subscribe,
    () => (playerId ? (photos[playerId] ?? null) : null),
    () => null,
  );
}

/** Center-crops the picture to a square and shrinks it to a small JPEG data URL. */
export async function resizePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = PHOTO_SIZE;
    canvas.height = PHOTO_SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas indisponível");
    context.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      PHOTO_SIZE,
      PHOTO_SIZE,
    );
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}
