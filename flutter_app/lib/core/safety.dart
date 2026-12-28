import 'package:flutter/foundation.dart';

import 'engine.dart';
import 'models.dart';

const int kScoffQuestionCount = 5;
const int kScoffPositiveThreshold = 2;
const int kAdultMinAge = 18;
const int kOlderAdultMinAge = 60;

/// True hanya setelah teks SCOFF berbahasa Indonesia yang tervalidasi dipasang.
const bool kScoffValidated = false;

/// Fixture pengembangan, BUKAN teks SCOFF tervalidasi.
const List<String> scoffQuestionFixtures = [
  '$kScoffDemoFixtureLabel 1',
  '$kScoffDemoFixtureLabel 2',
  '$kScoffDemoFixtureLabel 3',
  '$kScoffDemoFixtureLabel 4',
  '$kScoffDemoFixtureLabel 5',
];

/// Build rilis menolak onboarding sampai [kScoffValidated] true, kecuali
/// dibangun khusus untuk uji dengan --dart-define=USE_SCOFF_FIXTURE=true.
bool get scoffFixtureAllowed =>
    !kReleaseMode || const bool.fromEnvironment('USE_SCOFF_FIXTURE');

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

SafetyResult evaluateScreening(ScreeningInput input) {
  final scoffScore = scoreScoff(input.scoffAnswers);
  final flags = <SafetyFlag>[];

  if (input.age < kAdultMinAge) flags.add(SafetyFlag.underage);
  if (input.age >= kOlderAdultMinAge) flags.add(SafetyFlag.olderAdult);
  if (input.pregnantOrBreastfeeding) flags.add(SafetyFlag.pregnantOrBreastfeeding);
  if (input.bmi < kUnderweightLimit) flags.add(SafetyFlag.underweight);
  if (input.medicalCondition) flags.add(SafetyFlag.medicalCondition);
  if (scoffScore >= kScoffPositiveThreshold) flags.add(SafetyFlag.eatingDisorderRisk);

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
