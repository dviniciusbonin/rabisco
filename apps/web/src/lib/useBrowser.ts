"use client";

import { useRef, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** False during the server render and hydration, true afterwards. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/**
 * Reads a browser-only value (storage, location, user agent) once hydrated.
 * The server render and hydration see `serverValue`, so markup always matches.
 * Results are compared by JSON so equal objects keep the same identity.
 */
export function useBrowserValue<T>(read: () => T, serverValue: T): T {
  const cache = useRef<{ key: string; value: T } | null>(null);
  return useSyncExternalStore(
    noopSubscribe,
    () => {
      const value = read();
      const key = JSON.stringify(value) ?? "undefined";
      if (cache.current?.key !== key) cache.current = { key, value };
      return cache.current.value;
    },
    () => serverValue,
  );
}
