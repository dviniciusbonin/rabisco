"use client";

import { useEffect, useState } from "react";
import { getServerInfo } from "./actions";

const LOOPBACK = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/** Endereço que os celulares devem abrir. Se a página foi aberta via localhost, usa o IP da rede local. */
export function useJoinUrl(code: string): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const { hostname, origin, protocol } = window.location;
    if (!LOOPBACK.has(hostname)) {
      setUrl(`${origin}/sala/${code}`);
      return;
    }
    void getServerInfo().then((info) => {
      if (cancelled) return;
      const ip = info?.lanAddresses[0];
      setUrl(ip ? `${protocol}//${ip}:${info.webPort}/sala/${code}` : `${origin}/sala/${code}`);
    });
    return () => {
      cancelled = true;
    };
  }, [code]);

  return url;
}
