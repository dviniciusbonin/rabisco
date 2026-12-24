import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadWordBank, pickWord } from "../src/game/words";
import { normalizeText } from "../src/game/text";
import { TEST_WORDS } from "./helpers";

const wordsDir = fileURLToPath(new URL("../words", import.meta.url));

describe("banco de palavras", () => {
  it("carrega ao menos 150 palavras em 10 categorias com dificuldade", () => {
    const bank = loadWordBank(wordsDir);
    expect(bank.length).toBeGreaterThanOrEqual(150);
    expect(new Set(bank.map((w) => w.category)).size).toBe(10);
    for (const w of bank) expect(["facil", "medio", "dificil"]).toContain(w.difficulty);
    expect(new Set(bank.map((w) => normalizeText(w.word))).size).toBe(bank.length);
  });

  it("não repete palavras enquanto houver disponíveis", () => {
    const used = new Set<string>();
    const picked = TEST_WORDS.map(() => pickWord(TEST_WORDS, "misto", used).word);
    expect(new Set(picked).size).toBe(TEST_WORDS.length);
    // Esgotado: volta a sortear sem travar.
    expect(TEST_WORDS.map((w) => w.word)).toContain(pickWord(TEST_WORDS, "misto", used).word);
  });

  it("respeita a dificuldade escolhida", () => {
    const used = new Set<string>();
    for (let i = 0; i < 5; i++) expect(pickWord(TEST_WORDS, "facil", used).difficulty).toBe("facil");
    expect(pickWord(TEST_WORDS, "dificil", new Set()).word).toBe("Ornitorrinco");
  });
});
