import type {
  DeficitMode,
  Sex,
  TargetInput,
  TargetResult,
} from "./types";

export const DEFICIT_KCAL: Record<DeficitMode, number> = {
  gentle: 250,
  standard: 500,
};

export const CALORIE_FLOOR: Record<Sex, number> = {
  female: 1200,
  male: 1500,
};

export const NORMAL_BMI_LIMIT = 23;
export const UNDERWEIGHT_LIMIT = 18.5;

export function calcTarget({
  tdee,
  bmi,
  sex,
  goal,
  deficit = "standard",
}: TargetInput): TargetResult {
  if (goal === "maintain") {
    return {
      kcal: tdee,
      mode: "maintain",
      requestedDeficitKcal: 0,
      deficitKcal: 0,
      limitedByNormalBmi: false,
      limitedByFloor: false,
      underweightNoDeficit: false,
    };
  }

  if (bmi < UNDERWEIGHT_LIMIT) {
    return {
      kcal: tdee,
      mode: "maintain",
      requestedDeficitKcal: 0,
      deficitKcal: 0,
      limitedByNormalBmi: false,
      limitedByFloor: false,
      underweightNoDeficit: true,
    };
  }

  const requestedDeficitKcal = DEFICIT_KCAL[deficit];
  const limitedByNormalBmi = bmi < NORMAL_BMI_LIMIT && deficit === "standard";
  const effectiveDeficit = limitedByNormalBmi
    ? DEFICIT_KCAL.gentle
    : requestedDeficitKcal;

  const rawTarget = tdee - effectiveDeficit;
  const floor = CALORIE_FLOOR[sex];
  const kcal = Math.max(rawTarget, floor);

  return {
    kcal,
    mode: kcal < tdee ? "deficit" : "maintain",
    requestedDeficitKcal,
    deficitKcal: tdee - kcal,
    limitedByNormalBmi,
    limitedByFloor: rawTarget < floor,
    underweightNoDeficit: false,
  };
}
