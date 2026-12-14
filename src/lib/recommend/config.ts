export type RecommendationConfig = {
  weights: {
    closeness: number;
    protein: number;
    fiber: number;
    variety: number;
  };
  fiberReferenceG: number;
  sugarPenalty: {
    thresholdPer100g: number;
    rangePer100g: number;
    max: number;
  };
  sodiumPenalty: {
    thresholdMgPer100g: number;
    rangeMgPer100g: number;
    max: number;
  };
  portionMultipliers: number[];
  limit: number;
  nearTargetKcal: number;
};

export const DEFAULT_RECOMMENDATION_CONFIG: RecommendationConfig = {
  weights: {
    closeness: 0.4,
    protein: 0.3,
    fiber: 0.2,
    variety: 0.1,
  },
  fiberReferenceG: 5,
  sugarPenalty: {
    thresholdPer100g: 10,
    rangePer100g: 20,
    max: 0.15,
  },
  sodiumPenalty: {
    thresholdMgPer100g: 600,
    rangeMgPer100g: 600,
    max: 0.15,
  },
  portionMultipliers: [0.5, 1, 1.5],
  limit: 5,
  nearTargetKcal: 100,
};
