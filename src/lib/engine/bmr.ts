import type { BmrInput } from "./types";

export function calcBmr({ sex, weightKg, heightCm, age }: BmrInput) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === "male" ? base + 5 : base - 161;
}
