import type { DiaryTotals } from "./types";

type ItemNutrition = {
  kcalSnapshot: number;
  proteinSnapshot: number;
  fatSnapshot: number;
  carbSnapshot: number;
};

export function sumItems(items: ItemNutrition[]): DiaryTotals {
  return items.reduce<DiaryTotals>(
    (total, item) => ({
      kcal: total.kcal + item.kcalSnapshot,
      proteinG: total.proteinG + item.proteinSnapshot,
      fatG: total.fatG + item.fatSnapshot,
      carbG: total.carbG + item.carbSnapshot,
    }),
    { kcal: 0, proteinG: 0, fatG: 0, carbG: 0 },
  );
}

export function sumMeals(meals: { totals: DiaryTotals }[]): DiaryTotals {
  return meals.reduce<DiaryTotals>(
    (total, meal) => ({
      kcal: total.kcal + meal.totals.kcal,
      proteinG: total.proteinG + meal.totals.proteinG,
      fatG: total.fatG + meal.totals.fatG,
      carbG: total.carbG + meal.totals.carbG,
    }),
    { kcal: 0, proteinG: 0, fatG: 0, carbG: 0 },
  );
}
