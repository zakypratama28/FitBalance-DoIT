import type { ActivityLevel } from "./types";

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export function calcTdee(bmr: number, activityLevel: ActivityLevel) {
  return bmr * ACTIVITY_FACTORS[activityLevel];
}
