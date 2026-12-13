import { describe, expect, it } from "vitest";
import { calcBmi, categorizeBmi } from "./bmi";

describe("calcBmi", () => {
  it("menghitung contoh README 5.6", () => {
    expect(calcBmi(70, 170)).toBeCloseTo(24.22, 2);
    expect(calcBmi(60, 160)).toBeCloseTo(23.44, 2);
  });
});

describe("categorizeBmi", () => {
  it.each([
    [18.49, "underweight"],
    [18.5, "normal"],
    [22.99, "normal"],
    [23, "overweight"],
    [24.99, "overweight"],
    [25, "obese_1"],
    [29.99, "obese_1"],
    [30, "obese_2"],
  ] as const)("IMT %s menjadi %s", (value, expected) => {
    expect(categorizeBmi(value)).toBe(expected);
  });
});
