import 'engine.dart';
import 'models.dart';

const int kScoffQuestionCount = 5;
const int kScoffPositiveThreshold = 2;
const int kAdultMinAge = 18;
const int kOlderAdultMinAge = 60;

// Teks SCOFF berbahasa Indonesia yang tervalidasi belum tersedia. Untuk versi
// teman, onboarding memakai [evaluateInterimScreening] (satu pemeriksaan awal
// yang lebih konservatif). Fungsi SCOFF di bawah dipertahankan agar teks
// tervalidasi bisa dipasang tanpa mengubah mesin skrining.
int scoreScoff(List<bool> answers) {
  if (answers.length != kScoffQuestionCount) {
    throw RangeError('SCOFF membutuhkan $kScoffQuestionCount jawaban');
  }
  return answers.where((answer) => answer).length;
}

bool isScoffPositive(List<bool> answers) => scoreScoff(answers) >= kScoffPositiveThreshold;

class ScreeningInput {
  const ScreeningInput({
    required this.age,
    required this.bmi,
    required this.pregnantOrBreastfeeding,
    required this.medicalCondition,
    required this.scoffAnswers,
  });

  final int age;
  final double bmi;
  final bool pregnantOrBreastfeeding;
  final bool medicalCondition;
  final List<bool> scoffAnswers;
}

class SafetyResult {
  const SafetyResult({required this.status, required this.flags, required this.scoffScore});

  final SafetyStatus status;
  final List<SafetyFlag> flags;
  final int scoffScore;
}

const Set<SafetyFlag> _noDeficitFlags = {
  SafetyFlag.olderAdult,
  SafetyFlag.pregnantOrBreastfeeding,
  SafetyFlag.underweight,
  SafetyFlag.medicalCondition,
};

SafetyResult _combine(List<SafetyFlag> flags, int scoffScore) {
  if (flags.contains(SafetyFlag.underage)) {
    return SafetyResult(status: SafetyStatus.blocked, flags: flags, scoffScore: scoffScore);
  }
  if (flags.contains(SafetyFlag.eatingDisorderRisk)) {
    return SafetyResult(status: SafetyStatus.hideNumbers, flags: flags, scoffScore: scoffScore);
  }
  if (flags.any(_noDeficitFlags.contains)) {
    return SafetyResult(status: SafetyStatus.noDeficit, flags: flags, scoffScore: scoffScore);
  }
  return SafetyResult(status: SafetyStatus.eligible, flags: flags, scoffScore: scoffScore);
}

SafetyResult evaluateScreening(ScreeningInput input) {
  final scoffScore = scoreScoff(input.scoffAnswers);
  final flags = <SafetyFlag>[];

  if (input.age < kAdultMinAge) flags.add(SafetyFlag.underage);
  if (input.age >= kOlderAdultMinAge) flags.add(SafetyFlag.olderAdult);
  if (input.pregnantOrBreastfeeding) flags.add(SafetyFlag.pregnantOrBreastfeeding);
  if (input.bmi < kUnderweightLimit) flags.add(SafetyFlag.underweight);
  if (input.medicalCondition) flags.add(SafetyFlag.medicalCondition);
  if (scoffScore >= kScoffPositiveThreshold) flags.add(SafetyFlag.eatingDisorderRisk);

  return _combine(flags, scoffScore);
}

/// Pemeriksaan awal interim untuk versi teman sampai teks SCOFF Indonesia yang
/// tervalidasi tersedia. Satu jawaban "ya" pada [eatingConcern] langsung
/// menyembunyikan angka target (lebih konservatif dari ambang SCOFF).
SafetyResult evaluateInterimScreening({
  required int age,
  required double bmi,
  required bool pregnantOrBreastfeeding,
  required bool medicalCondition,
  required bool eatingConcern,
}) {
  final flags = <SafetyFlag>[];

  if (age < kAdultMinAge) flags.add(SafetyFlag.underage);
  if (age >= kOlderAdultMinAge) flags.add(SafetyFlag.olderAdult);
  if (pregnantOrBreastfeeding) flags.add(SafetyFlag.pregnantOrBreastfeeding);
  if (bmi < kUnderweightLimit) flags.add(SafetyFlag.underweight);
  if (medicalCondition) flags.add(SafetyFlag.medicalCondition);
  if (eatingConcern) flags.add(SafetyFlag.eatingDisorderRisk);

  return _combine(flags, 0);
}
