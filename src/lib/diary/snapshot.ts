export type NutritionPer100g = {
  kcal100g: number;
  protein100g: number;
  fat100g: number;
  carb100g: number;
};

export type NutritionSnapshot = {
  grams: number;
  kcalSnapshot: number;
  proteinSnapshot: number;
  fatSnapshot: number;
  carbSnapshot: number;
};

export function snapshotNutrition(
  food: NutritionPer100g,
  grams: number,
): NutritionSnapshot {
  const factor = grams / 100;

  return {
    grams,
    kcalSnapshot: food.kcal100g * factor,
    proteinSnapshot: food.protein100g * factor,
    fatSnapshot: food.fat100g * factor,
    carbSnapshot: food.carb100g * factor,
  };
}

export function rescaleSnapshot(
  current: NutritionSnapshot,
  grams: number,
): NutritionSnapshot {
  const factor = grams / current.grams;

  return {
    grams,
    kcalSnapshot: current.kcalSnapshot * factor,
    proteinSnapshot: current.proteinSnapshot * factor,
    fatSnapshot: current.fatSnapshot * factor,
    carbSnapshot: current.carbSnapshot * factor,
  };
}
