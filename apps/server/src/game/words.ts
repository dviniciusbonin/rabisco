import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { Difficulty, DifficultySetting } from "@rabisco/shared";
import { normalizeText } from "./text";

export interface WordEntry {
  word: string;
  category: string;
  difficulty: Difficulty;
}

const wordFileSchema = z.object({
  category: z.string().min(1),
  words: z.array(
    z.object({
      word: z.string().trim().min(1),
      difficulty: z.enum(["facil", "medio", "dificil"]),
    }),
  ),
});

/** Carrega todos os arquivos .json do diretório. Cada arquivo é uma categoria. */
export function loadWordBank(dir: string): WordEntry[] {
  const seen = new Set<string>();
  const bank: WordEntry[] = [];
  const files = readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .sort();

  for (const file of files) {
    const parsed = wordFileSchema.safeParse(JSON.parse(readFileSync(join(dir, file), "utf8")));
    if (!parsed.success) {
      throw new Error(`Arquivo de palavras inválido: ${file}\n${parsed.error.message}`);
    }
    for (const entry of parsed.data.words) {
      const key = normalizeText(entry.word);
      if (seen.has(key)) continue;
      seen.add(key);
      bank.push({ word: entry.word, category: parsed.data.category, difficulty: entry.difficulty });
    }
  }

  if (bank.length === 0) throw new Error(`Nenhuma palavra encontrada em ${dir}`);
  return bank;
}

/**
 * Sorteia uma palavra ainda não usada. Quando todas as candidatas já saíram,
 * libera as candidatas para repetição.
 */
export function pickWord(
  bank: readonly WordEntry[],
  difficulty: DifficultySetting,
  used: Set<string>,
  random: () => number = Math.random,
): WordEntry {
  let candidates = difficulty === "misto" ? bank : bank.filter((w) => w.difficulty === difficulty);
  if (candidates.length === 0) candidates = bank;

  let available: readonly WordEntry[] = candidates.filter((w) => !used.has(normalizeText(w.word)));
  if (available.length === 0) {
    for (const w of candidates) used.delete(normalizeText(w.word));
    available = candidates;
  }

  const entry = available[Math.floor(random() * available.length)] ?? available[0];
  if (!entry) throw new Error("Banco de palavras vazio");
  used.add(normalizeText(entry.word));
  return entry;
}
