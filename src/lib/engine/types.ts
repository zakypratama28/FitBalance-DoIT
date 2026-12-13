export const SEXES = ["male", "female"] as const;
export type Sex = (typeof SEXES)[number];

export const ACTIVITY_LEVELS = [
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export type BmiCategory =
  | "underweight"
  | "normal"
  | "overweight"
  | "obese_1"
  | "obese_2";

export const GOALS = ["lose", "maintain"] as const;
export type Goal = (typeof GOALS)[number];

export const DEFICIT_MODES = ["gentle", "standard"] as const;
export type DeficitMode = (typeof DEFICIT_MODES)[number];

export type TargetMode = "deficit" | "maintain";

export type BmrInput = {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  age: number;
};

export type TargetInput = {
  tdee: number;
  bmi: number;
  sex: Sex;
  goal: Goal;
  deficit?: DeficitMode;
};

export type TargetResult = {
  kcal: number;
  mode: TargetMode;
  requestedDeficitKcal: number;
  deficitKcal: number;
  limitedByNormalBmi: boolean;
  limitedByFloor: boolean;
  underweightNoDeficit: boolean;
};

export type MacroRatios = {
  protein: number;
  fat: number;
  carbs: number;
};

export type Macros = {
  proteinG: number;
  fatG: number;
  carbG: number;
};
