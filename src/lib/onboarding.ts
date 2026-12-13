export const SCREENING_DRAFT_KEY = "seimbangku:screening-draft";

export type ScreeningDraft = {
  pregnantOrBreastfeeding: boolean;
  medicalCondition: boolean;
  scoffAnswers: boolean[];
};

export function saveScreeningDraft(draft: ScreeningDraft) {
  sessionStorage.setItem(SCREENING_DRAFT_KEY, JSON.stringify(draft));
}

export function readScreeningDraft(): ScreeningDraft | null {
  const raw = sessionStorage.getItem(SCREENING_DRAFT_KEY);
  if (!raw) return null;

  try {
    const value = JSON.parse(raw) as Partial<ScreeningDraft>;
    if (
      typeof value.pregnantOrBreastfeeding !== "boolean" ||
      typeof value.medicalCondition !== "boolean" ||
      !Array.isArray(value.scoffAnswers) ||
      value.scoffAnswers.length !== 5 ||
      !value.scoffAnswers.every((answer) => typeof answer === "boolean")
    ) {
      return null;
    }

    return {
      pregnantOrBreastfeeding: value.pregnantOrBreastfeeding,
      medicalCondition: value.medicalCondition,
      scoffAnswers: value.scoffAnswers,
    };
  } catch {
    return null;
  }
}

export function clearScreeningDraft() {
  sessionStorage.removeItem(SCREENING_DRAFT_KEY);
}
