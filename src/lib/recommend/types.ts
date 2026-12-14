import type { MealType } from "@/lib/diary/types";

export const MEAL_TAGS: Record<MealType, string> = {
  breakfast: "sarapan",
  lunch: "makan-siang",
  snack: "camilan",
  dinner: "makan-malam",
};

export type RecommendationFood = {
  id: string;
  name: string;
  kcal100g: number;
  protein100g: number;
  fiber100g: number | null;
  sugar100g: number | null;
  sodiumMg100g: number | null;
  tags: string[];
  portions: {
    id: string;
    label: string;
    grams: number;
  }[];
};

export type RecommendationFilters = {
  meal: MealType;
  excludeTags: string[];
  diet: "vegetarian" | "halal" | null;
};

export type Recommendation = {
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

export type RecommendationResult = {
  status: "ok" | "near-target" | "no-match";
  message: string;
  recommendations: Recommendation[];
};
