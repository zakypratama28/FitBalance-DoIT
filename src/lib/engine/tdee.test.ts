import { describe, expect, it } from "vitest";
import { calcTdee } from "./tdee";

describe("calcTdee", () => {
  it.each([
    ["sedentary", 1.2],
    ["light", 1.375],
    ["moderate", 1.55],
    ["active", 1.725],
    ["very_active", 1.9],
  ] as const)("faktor %s = %s", (level, factor) => {
    expect(calcTdee(1000, level)).toBeCloseTo(1000 * factor, 6);
  });

  it("menghitung contoh README 5.6", () => {
    expect(calcTdee(1642.5, "light")).toBeCloseTo(2258.4375, 4);
    expect(calcTdee(1314, "sedentary")).toBeCloseTo(1576.8, 4);
  });
});
