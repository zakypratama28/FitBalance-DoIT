export const SCOFF_QUESTION_COUNT = 5;
export const SCOFF_POSITIVE_THRESHOLD = 2;

// Salinan demo. Ganti dengan terjemahan Indonesia tervalidasi sebelum rilis.
export const SCOFF_QUESTIONS = [
  "Pernah sengaja memuntahkan makanan karena merasa terlalu kenyang?",
  "Khawatir kehilangan kendali atas seberapa banyak kamu makan?",
  "Berat badan turun lebih dari 6,5 kg dalam tiga bulan terakhir?",
  "Merasa tubuh terlalu gemuk padahal orang lain bilang terlalu kurus?",
  "Makanan mendominasi pikiranmu?",
] as const;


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
