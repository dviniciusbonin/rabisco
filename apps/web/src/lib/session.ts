export interface Session {
  code: string;
  playerId: string;
  token: string;
  nickname: string;
}

// sessionStorage é por aba: reconecta ao recarregar e permite testar vários jogadores no mesmo navegador.
// A cópia em localStorage sobrevive ao fechar o navegador/app e vira o atalho "Continuar como…".
const tabKey = (code: string) => `rabisco:session:${code.toUpperCase()}`;
const LAST_KEY = "rabisco:last-session";

function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (
      typeof value === "object" &&
      value !== null &&
      "code" in value &&
      "token" in value &&
      "playerId" in value &&
      "nickname" in value &&
      typeof value.code === "string" &&
      typeof value.token === "string" &&
      typeof value.playerId === "string" &&
      typeof value.nickname === "string"
    ) {
      return { code: value.code.toUpperCase(), token: value.token, playerId: value.playerId, nickname: value.nickname };
    }
  } catch {
    // JSON corrompido: segue sem sessão.
  }
  return null;
}

function read(storage: () => Storage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

/** Sessão desta aba para a sala. */
export function loadSession(code: string): Session | null {
  return parseSession(read(() => window.sessionStorage, tabKey(code)));
}

/** Última sala em que este aparelho jogou (sobrevive a fechar o navegador). */
export function loadRememberedSession(code?: string): Session | null {
  const session = parseSession(read(() => window.localStorage, LAST_KEY));
  if (!session || (code && session.code !== code.toUpperCase())) return null;
  return session;
}

export function saveSession(session: Session): void {
  const value = JSON.stringify({ ...session, code: session.code.toUpperCase() });
  try {
    window.sessionStorage.setItem(tabKey(session.code), value);
    window.localStorage.setItem(LAST_KEY, value);
  } catch {
    // Sem persistência: o jogador só não reconecta automaticamente.
  }
}

export function clearSession(code: string): void {
  try {
    window.sessionStorage.removeItem(tabKey(code));
    if (loadRememberedSession(code)) window.localStorage.removeItem(LAST_KEY);
  } catch {
    // ignorado
  }
}
