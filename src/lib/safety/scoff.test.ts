import { describe, expect, it } from "vitest";
import { isScoffPositive, scoreScoff } from "./scoff";

const answers = (...indexes: number[]) => {
  const result = Array<boolean>(5).fill(false);
  for (const index of indexes) result[index] = true;
  return result;
};

describe("scoreScoff", () => {
  it("menghitung semua jawaban ya", () => {
    expect(scoreScoff(answers(0, 2, 4))).toBe(3);
    expect(scoreScoff(answers())).toBe(0);
  });

  it("menolak jumlah jawaban selain 5", () => {
    expect(() => scoreScoff([true, false, true, false])).toThrow(RangeError);
    expect(() =>
      scoreScoff([true, false, true, false, true, false]),
    ).toThrow(RangeError);
  });
});

describe("isScoffPositive", () => {
  it("positif mulai 2 jawaban ya", () => {
    expect(isScoffPositive(answers(0))).toBe(false);
    expect(isScoffPositive(answers(0, 1))).toBe(true);
    expect(isScoffPositive(answers(0, 1, 2))).toBe(true);
  });
});
