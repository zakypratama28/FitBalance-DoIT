import type { RecommendationConfig } from "./config";
import type { RecommendationFood } from "./types";

export type ScoredCandidate = {
  foodId: string;
  name: string;
  portionLabel: string;
  grams: number;
  kcal: number;
  proteinG: number;
  fiberG: number;
  score: number;
  reason: string;
};

export type ScoreContext = {
  remainingKcal: number;
  remainingProteinG: number;
  eatenToday: Set<string>;
  config: RecommendationConfig;
};

function clamp(value: number, min = 0, max = 1) {
  return Math.min(Math.max(value, min), max);
}

function buildReason(input: {
  closeness: number;
  proteinScore: number;
  fiberScore: number;
  varied: boolean;
}) {
  const parts: string[] = [];

  if (input.closeness >= 0.75) {
    parts.push("paling dekat dengan sisa kalorimu");
  } else if (input.closeness >= 0.5) {
    parts.push("cukup mengisi sisa kalori");
  }
  if (input.proteinScore >= 0.6) parts.push("proteinnya tinggi");
  if (input.fiberScore >= 0.6) parts.push("seratnya banyak");
  if (input.varied) parts.push("belum kamu makan hari ini");

  if (parts.length === 0) {
    parts.push("pilihan yang tersedia hari ini");
  }

  const sentence = parts.slice(0, 2).join(" dan ");
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}

export function scoreCandidate(
  food: RecommendationFood,
  portionLabel: string,
  grams: number,
  context: ScoreContext,
): ScoredCandidate {
  const factor = grams / 100;
  const kcal = food.kcal100g * factor;
  const proteinG = food.protein100g * factor;
  const fiberG = (food.fiber100g ?? 0) * factor;
  const sugar100g = food.sugar100g ?? 0;
  const sodiumMg100g = food.sodiumMg100g ?? 0;
  const { config } = context;

  const closeness = clamp(
    1 - Math.abs(context.remainingKcal - kcal) / context.remainingKcal,
  );
  const proteinScore =
    context.remainingProteinG > 0
      ? clamp(proteinG / context.remainingProteinG)
      : 0;
  const fiberScore = clamp(fiberG / config.fiberReferenceG);
  const varied = !context.eatenToday.has(food.id);

  const sugarPenalty =
    clamp(
      (sugar100g - config.sugarPenalty.thresholdPer100g) /
        config.sugarPenalty.rangePer100g,
    ) * config.sugarPenalty.max;
  const sodiumPenalty =
    clamp(
      (sodiumMg100g - config.sodiumPenalty.thresholdMgPer100g) /
        config.sodiumPenalty.rangeMgPer100g,
    ) * config.sodiumPenalty.max;

  const score = clamp(
    config.weights.closeness * closeness +
      config.weights.protein * proteinScore +
      config.weights.fiber * fiberScore +
      config.weights.variety * (varied ? 1 : 0) -
      sugarPenalty -
      sodiumPenalty,
  );

  return {
    foodId: food.id,
    name: food.name,
    portionLabel,
    grams,
    kcal,
    proteinG,
    fiberG,
    score,
    reason: buildReason({ closeness, proteinScore, fiberScore, varied }),
  };
}
