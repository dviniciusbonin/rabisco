import { describe, expect, it } from "vitest";
import { isCorrectGuess, maskWord, normalizeText } from "../src/game/text";
import { maxHintsFor, pointsForGuessPosition } from "../src/game/scoring";

describe("normalização de palpites", () => {
  it("ignora maiúsculas, acentos e espaços extras", () => {
    expect(normalizeText("  ÁRVORE   de  natal ")).toBe("arvore de natal");
    expect(isCorrectGuess("arvore de natal", "Árvore de Natal")).toBe(true);
    expect(isCorrectGuess("ARVORE DE NATAL!", "Árvore de Natal")).toBe(true);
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
