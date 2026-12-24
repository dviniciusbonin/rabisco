import type { PublicPlayer } from "@rabisco/shared";

export interface RankedPlayer extends PublicPlayer {
  rank: number;
}

/** Ordena por pontuação; empates dividem a mesma posição. */
export function rankPlayers(players: readonly PublicPlayer[]): RankedPlayer[] {
  const sorted = [...players].sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname, "pt-BR"));
  return sorted.map((player) => ({
    ...player,
    rank: 1 + sorted.filter((other) => other.score > player.score).length,
  }));
}
