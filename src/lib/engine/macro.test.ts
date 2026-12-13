import { describe, expect, it } from "vitest";
import { calcMacros } from "./macro";

describe("calcMacros", () => {
  it("memakai 20/30/50 dari target pria README 5.6", () => {
    const macros = calcMacros(1758.4375);

    expect(macros.proteinG).toBeCloseTo(87.92, 2);
    expect(macros.fatG).toBeCloseTo(58.61, 2);
    expect(macros.carbG).toBeCloseTo(219.8, 2);
  });

  it("menghitung target wanita yang kena batas bawah", () => {
    const macros = calcMacros(1200);

    expect(macros.proteinG).toBe(60);
    expect(macros.fatG).toBe(40);
    expect(macros.carbG).toBe(150);
  });
});
