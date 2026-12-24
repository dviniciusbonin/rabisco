/** Normaliza texto para comparação: sem acentos, minúsculo, pontuação e espaços extras removidos. */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[-_.,;:!?'"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isCorrectGuess(guess: string, word: string): boolean {
  const normalized = normalizeText(guess);
  return normalized.length > 0 && normalized === normalizeText(word);
}

function isHiddenChar(char: string): boolean {
  return !/[\s-]/.test(char);
}

/** Esconde as letras da palavra, mantendo espaços, hífens e as posições já reveladas. */
export function maskWord(word: string, revealed: ReadonlySet<number> = new Set()): string {
  return [...word].map((char, i) => (isHiddenChar(char) && !revealed.has(i) ? "_" : char)).join("");
}

/** Posições que podem ser reveladas por dicas (letras e números). */
export function letterPositions(word: string): number[] {
  return [...word].flatMap((char, i) => (isHiddenChar(char) ? [i] : []));
}
