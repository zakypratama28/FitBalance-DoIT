import { getDiary, getOrCreateDailyTarget } from "@/lib/diary/store";
import { sumMeals } from "@/lib/diary/totals";
import { searchFoods } from "@/lib/food/search";
import { recommendFoods } from "./index";
import type {
  RecommendationFilters,
  RecommendationResult,
} from "./types";

type BuildRecommendationsInput = {
  userId: string;
  date: string;
  filters: RecommendationFilters;
};

export async function buildRecommendations({
  userId,
  date,
  filters,
}: BuildRecommendationsInput) {
  const target = await getOrCreateDailyTarget(userId, date);
  if (!target) return null;

  const [foods, meals] = await Promise.all([
    searchFoods({ userId, query: "", limit: 500 }),
    getDiary(userId, date),
  ]);
  const totals = sumMeals(meals);
  const eatenToday = new Set(
    meals
      .flatMap((meal) => meal.items)
      .map((item) => item.foodId)
      .filter((id): id is string => id !== null),
  );

  const remainingKcal = target.kcal - totals.kcal;
  const result: RecommendationResult = recommendFoods({
    foods,
    filters,
    remainingKcal,
    remainingProteinG: target.proteinG - totals.proteinG,
    eatenToday,
  });

  return {
    target,
    totals,
    remainingKcal,
    result,
  };
}
