/**
 * Normaliza texto para comparação: minúsculo, pontuação e espaços extras removidos.
 * Accents are dropped unless `keepAccents` is set (NFC makes composed and decomposed forms equal).
 */
export function normalizeText(value: string, keepAccents = false): string {
  const base = keepAccents ? value.normalize("NFC") : value.normalize("NFD").replace(/[̀-ͯ]/g, "");
  return base
    .toLowerCase()
    .replace(/[-_.,;:!?'"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** "accent": right letters, wrong or missing accents. Case, spaces and punctuation never matter. */
export function checkGuess(guess: string, word: string): "correct" | "accent" | "wrong" {
  const loose = normalizeText(guess);
  if (loose.length === 0 || loose !== normalizeText(word)) return "wrong";
  return normalizeText(guess, true) === normalizeText(word, true) ? "correct" : "accent";
}

export function isCorrectGuess(guess: string, word: string): boolean {
  return checkGuess(guess, word) === "correct";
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
