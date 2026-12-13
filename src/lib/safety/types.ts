export type SafetyStatus =
  | "eligible"
  | "no-deficit"
  | "hide-numbers"
  | "blocked";

export type SafetyFlag =
  | "underage"
  | "older_adult"
  | "pregnant_or_breastfeeding"
  | "underweight"
  | "medical_condition"
  | "eating_disorder_risk";

export type ScreeningInput = {
  age: number;
  bmi: number;
  pregnantOrBreastfeeding: boolean;
  medicalCondition: boolean;
  scoffAnswers: readonly boolean[];
};

export type SafetyResult = {
  status: SafetyStatus;
  flags: SafetyFlag[];
  scoffScore: number;
};
