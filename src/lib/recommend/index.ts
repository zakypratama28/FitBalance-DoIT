import {
  DEFAULT_RECOMMENDATION_CONFIG,
  type RecommendationConfig,
} from "./config";
import { filterFoods } from "./filter";
import { scoreCandidate, type ScoredCandidate } from "./score";
import type {
  RecommendationFilters,
  RecommendationFood,
  RecommendationResult,
} from "./types";

type RecommendInput = {
  foods: RecommendationFood[];
  filters: RecommendationFilters;
  remainingKcal: number;
  remainingProteinG: number;
  eatenToday: Set<string>;
  config?: RecommendationConfig;
};

export function recommendFoods({
  foods,
  filters,
  remainingKcal,
  remainingProteinG,
  eatenToday,
  config = DEFAULT_RECOMMENDATION_CONFIG,
}: RecommendInput): RecommendationResult {
  if (remainingKcal < config.nearTargetKcal) {
    return {
      status: "near-target",
      message:
        remainingKcal <= 0
          ? "Targetmu sudah lewat hari ini. Kalau masih lapar, pilih porsi ringan; tidak perlu melewatkan makan."
          : "Targetmu sudah hampir pas. Kalau masih lapar, pilih porsi ringan.",
      recommendations: [],
    };
  }

  const eligible = filterFoods(foods, filters);
  const bestByFood = new Map<string, ScoredCandidate>();

  for (const food of eligible) {
    const portions =
      food.portions.length > 0
        ? food.portions
        : [{ id: "", label: "100 g", grams: 100 }];

    for (const portion of portions) {
      for (const multiplier of config.portionMultipliers) {
        const grams = portion.grams * multiplier;
        const kcal = (food.kcal100g * grams) / 100;

        if (kcal > remainingKcal || kcal <= 0) continue;

        const candidate = scoreCandidate(
          food,
          `${portion.label} (${multiplier}x)`,
          grams,
          {
            remainingKcal,
            remainingProteinG,
            eatenToday,
            config,
          },
        );

        const current = bestByFood.get(food.id);
        if (!current || candidate.score > current.score) {
          bestByFood.set(food.id, candidate);
        }
      }
    }
  }

  const recommendations = [...bestByFood.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, config.limit);

  if (recommendations.length === 0) {
    return {
      status: "no-match",
      message:
        "Belum ada pilihan yang cocok dengan sisa kalori dan filtermu. Coba atur porsi makanan yang sudah ada.",
      recommendations: [],
    };
  }

  return {
    status: "ok",
    message: "Ini pilihan yang paling pas dengan sisa kalorimu.",
    recommendations,
  };
}
