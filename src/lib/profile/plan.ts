import {
  calcBmi,
  calcBmr,
  calcMacros,
  calcTarget,
  calcTdee,
  categorizeBmi,
  type ActivityLevel,
  type BmiCategory,
  type Goal,
  type Macros,
  type Sex,
  type TargetMode,
} from "@/lib/engine";
import { calculateAge } from "@/lib/date";
import type { SafetyStatus } from "@/lib/safety";

export type PlanProfile = {
  birthDate: string;
  timezone: string;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
};

export type Plan = {
  age: number;
  bmi: number;
  bmiCategory: BmiCategory;
  bmr: number;
  tdee: number;
  targetKcal: number;
  targetMode: TargetMode;
  deficitKcal: number;
  macros: Macros;
  limitedByNormalBmi: boolean;
  limitedByFloor: boolean;
};

export function buildPlan(
  profile: PlanProfile,
  safetyStatus: SafetyStatus | null,
  now = new Date(),
): Plan | null {
  if (
    !safetyStatus ||
    safetyStatus === "blocked" ||
    safetyStatus === "hide-numbers"
  ) {
    return null;
  }

  const age = calculateAge(profile.birthDate, profile.timezone, now);
  const bmi = calcBmi(profile.weightKg, profile.heightCm);
  const bmr = calcBmr({
    sex: profile.sex,
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    age,
  });
  const tdee = calcTdee(bmr, profile.activityLevel);
  const goal = safetyStatus === "no-deficit" ? "maintain" : profile.goal;
  const target = calcTarget({
    tdee,
    bmi,
    sex: profile.sex,
    goal,
    deficit: "standard",
  });

  return {
    age,
    bmi,
    bmiCategory: categorizeBmi(bmi),
    bmr,
    tdee,
    targetKcal: target.kcal,
    targetMode: target.mode,
    deficitKcal: target.deficitKcal,
    macros: calcMacros(target.kcal),
    limitedByNormalBmi: target.limitedByNormalBmi,
    limitedByFloor: target.limitedByFloor,
  };
}
