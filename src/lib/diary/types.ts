export const MEAL_TYPES = [
  "breakfast",
  "lunch",
  "snack",
  "dinner",
] as const;

export type MealType = (typeof MEAL_TYPES)[number];

export type DiaryTotals = {
  kcal: number;
  proteinG: number;
  fatG: number;
  carbG: number;
};
