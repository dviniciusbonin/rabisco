"use client";

import { useEffect, useState } from "react";
import { getServerInfo } from "./actions";
import { useBrowserValue } from "./useBrowser";

const LOOPBACK = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/** Endereço que os celulares devem abrir. Se a página foi aberta via localhost, usa o IP da rede local. */
export function useJoinUrl(code: string): string | null {
  const page = useBrowserValue(
    () => ({ origin: window.location.origin, protocol: window.location.protocol, loopback: LOOPBACK.has(window.location.hostname) }),
    null,
  );
  const [lanOrigin, setLanOrigin] = useState<string | null>(null);

  useEffect(() => {
    if (!page?.loopback) return;
    let cancelled = false;
    void getServerInfo().then((info) => {
      if (cancelled) return;
      const ip = info?.lanAddresses[0];
      setLanOrigin(ip ? `${page.protocol}//${ip}:${info.webPort}` : page.origin);
    });
    return () => {
      cancelled = true;
    };
  }, [page]);

  if (!page) return null;
  const origin = page.loopback ? lanOrigin : page.origin;
  return origin ? `${origin}/sala/${code}` : null;
}
