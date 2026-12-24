import { describe, expect, it } from "vitest";
import { checkGuess, isCorrectGuess, maskWord, normalizeText } from "../src/game/text";
import { maxHintsFor, pointsForGuessPosition } from "../src/game/scoring";

describe("normalização de palpites", () => {
  it("ignora maiúsculas, pontuação e espaços extras", () => {
    expect(normalizeText("  ÁRVORE   de  natal ")).toBe("arvore de natal");
    expect(isCorrectGuess("  árvore DE natal ", "Árvore de Natal")).toBe(true);
    expect(isCorrectGuess("ÁRVORE DE NATAL!", "Árvore de Natal")).toBe(true);
  });

  it("exige os acentos, avisando quando só eles estão errados", () => {
    expect(checkGuess("arvore de natal", "Árvore de Natal")).toBe("accent");
    expect(checkGuess("pão", "pao")).toBe("accent");
    expect(checkGuess("avô", "avó")).toBe("accent");
    expect(checkGuess("cachorro", "Árvore")).toBe("wrong");
    // Accents typed as combining marks (some keyboards) count the same as precomposed ones.
    expect(checkGuess("A\u0301rvore", "Árvore")).toBe("correct");
  });

  it("trata hífen como espaço", () => {
    expect(isCorrectGuess("guarda chuva", "Guarda-chuva")).toBe(true);
  });

  it("rejeita palpites diferentes ou vazios", () => {
    expect(isCorrectGuess("árvore", "Árvore de Natal")).toBe(false);
    expect(isCorrectGuess("   ", "Árvore")).toBe(false);
  });

  it("mostra as letras reveladas por dicas", () => {
    expect(maskWord("Papai Noel", new Set([0, 6]))).toBe("P____ N___");
  });

  it("mascara letras mantendo espaços e hífens", () => {
    expect(maskWord("Papai Noel")).toBe("_____ ____");
    expect(maskWord("Guarda-chuva")).toBe("______-_____");
  });
});

describe("pontuação", () => {
  it("segue a tabela por ordem de acerto", () => {
    expect([0, 1, 2, 3, 7].map(pointsForGuessPosition)).toEqual([10, 7, 5, 3, 3]);
  });
});

describe("limite de dicas", () => {
  it("permite ~1 dica a cada 3 letras, até 3", () => {
    expect([2, 3, 4, 6, 9, 13, 20].map(maxHintsFor)).toEqual([0, 1, 1, 2, 3, 3, 3]);
  });
});

describe("validação de fotos", () => {
  it("aceita só imagens em data URL e dentro do limite", async () => {
    const { photoSchema, PHOTO_MAX_LENGTH } = await import("@rabisco/shared");
    const ok = (photo: string | null) => photoSchema.safeParse({ photo }).success;
    expect(ok("data:image/jpeg;base64,/9j/AAAA")).toBe(true);
    expect(ok(null)).toBe(true);
    expect(ok("javascript:alert(1)")).toBe(false);
    expect(ok("data:text/html;base64,PGgxPg==")).toBe(false);
    expect(ok("https://example.com/a.jpg")).toBe(false);
    expect(ok(`data:image/jpeg;base64,${"A".repeat(PHOTO_MAX_LENGTH)}`)).toBe(false);
  });
});
