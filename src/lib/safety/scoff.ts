export const SCOFF_QUESTION_COUNT = 5;
export const SCOFF_POSITIVE_THRESHOLD = 2;

export function scoreScoff(answers: readonly boolean[]) {
  if (answers.length !== SCOFF_QUESTION_COUNT) {
    throw new RangeError(
      `SCOFF membutuhkan ${SCOFF_QUESTION_COUNT} jawaban`,
    );
  }

  return answers.filter(Boolean).length;
}

export function isScoffPositive(answers: readonly boolean[]) {
  return scoreScoff(answers) >= SCOFF_POSITIVE_THRESHOLD;
}
