import type { MacroRatios, Macros } from "./types";

export const DEFAULT_MACRO_RATIOS: MacroRatios = {
  protein: 0.2,
  fat: 0.3,
  carbs: 0.5,
};

export const KCAL_PER_GRAM = {
  protein: 4,
  fat: 9,
  carb: 4,
} as const;

export function calcMacros(
  kcal: number,
  ratios: MacroRatios = DEFAULT_MACRO_RATIOS,
): Macros {
  return {
    proteinG: (kcal * ratios.protein) / KCAL_PER_GRAM.protein,
    fatG: (kcal * ratios.fat) / KCAL_PER_GRAM.fat,
    carbG: (kcal * ratios.carbs) / KCAL_PER_GRAM.carb,
  };
}
