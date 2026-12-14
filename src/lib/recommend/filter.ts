import { MEAL_TAGS } from "./types";
import type {
  RecommendationFilters,
  RecommendationFood,
} from "./types";

const ALL_MEAL_TAGS = Object.values(MEAL_TAGS);

export function filterFoods(
  foods: RecommendationFood[],
  filters: RecommendationFilters,
) {
  const excluded = new Set(
    filters.excludeTags.map((tag) => tag.trim().toLowerCase()),
  );
  const wantedMealTag = MEAL_TAGS[filters.meal];

  return foods.filter((food) => {
    const tags = food.tags.map((tag) => tag.toLowerCase());

    if ([...excluded].some((tag) => tags.includes(tag))) return false;
    if (filters.diet && !tags.includes(filters.diet)) return false;

    const mealTags = tags.filter((tag) => ALL_MEAL_TAGS.includes(tag));
    return mealTags.length === 0 || mealTags.includes(wantedMealTag);
  });
}
