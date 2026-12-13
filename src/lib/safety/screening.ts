import { UNDERWEIGHT_LIMIT } from "@/lib/engine/target";
import {
  SCOFF_POSITIVE_THRESHOLD,
  scoreScoff,
} from "./scoff";
import type {
  SafetyFlag,
  SafetyResult,
  ScreeningInput,
} from "./types";

export const ADULT_MIN_AGE = 18;
export const OLDER_ADULT_MIN_AGE = 60;

const NO_DEFICIT_FLAGS: SafetyFlag[] = [
  "older_adult",
  "pregnant_or_breastfeeding",
  "underweight",
  "medical_condition",
];

export function evaluateScreening({
  age,
  bmi,
  pregnantOrBreastfeeding,
  medicalCondition,
  scoffAnswers,
}: ScreeningInput): SafetyResult {
  const scoffScore = scoreScoff(scoffAnswers);
  const flags: SafetyFlag[] = [];

  if (age < ADULT_MIN_AGE) flags.push("underage");
  if (age >= OLDER_ADULT_MIN_AGE) flags.push("older_adult");
  if (pregnantOrBreastfeeding) flags.push("pregnant_or_breastfeeding");
  if (bmi < UNDERWEIGHT_LIMIT) flags.push("underweight");
  if (medicalCondition) flags.push("medical_condition");
  if (scoffScore >= SCOFF_POSITIVE_THRESHOLD) {
    flags.push("eating_disorder_risk");
  }

  if (flags.includes("underage")) {
    return { status: "blocked", flags, scoffScore };
  }

  if (flags.includes("eating_disorder_risk")) {
    return { status: "hide-numbers", flags, scoffScore };
  }

  if (flags.some((flag) => NO_DEFICIT_FLAGS.includes(flag))) {
    return { status: "no-deficit", flags, scoffScore };
  }

  return { status: "eligible", flags, scoffScore };
}
