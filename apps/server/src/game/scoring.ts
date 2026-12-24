import { GUESS_POINTS, GUESS_POINTS_OTHERS, LETTERS_PER_HINT, MAX_HINTS } from "@rabisco/shared";

/** Pontos para quem acerta na posição informada (0 = primeiro). */
export function pointsForGuessPosition(position: number): number {
  return GUESS_POINTS[position] ?? GUESS_POINTS_OTHERS;
}

/** Quantas letras podem ser reveladas: ~1 a cada 3 letras, até o máximo. Nunca a palavra toda. */
export function maxHintsFor(letterCount: number): number {
  return Math.min(MAX_HINTS, Math.floor(letterCount / LETTERS_PER_HINT));
}
