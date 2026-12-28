import 'package:flutter_test/flutter_test.dart';
import 'package:seimbangku/core/models.dart';
import 'package:seimbangku/core/safety.dart';

List<bool> answers([List<int> yes = const []]) =>
    List<bool>.generate(5, (index) => yes.contains(index));

ScreeningInput clear({List<bool>? scoff}) => ScreeningInput(
      age: 30,
      bmi: 24,
      pregnantOrBreastfeeding: false,
      medicalCondition: false,
      scoffAnswers: scoff ?? answers(),
    );

void main() {
  group('scoreScoff', () {
    test('menghitung semua jawaban ya', () {
      expect(scoreScoff(answers([0, 2, 4])), 3);
      expect(scoreScoff(answers()), 0);
    });

    test('menolak jumlah jawaban selain 5', () {
      expect(() => scoreScoff([true, false, true, false]), throwsRangeError);
      expect(() => scoreScoff([true, false, true, false, true, false]), throwsRangeError);
    });

    test('positif mulai 2 jawaban ya', () {
      expect(isScoffPositive(answers([0])), isFalse);
      expect(isScoffPositive(answers([0, 1])), isTrue);
      expect(isScoffPositive(answers([0, 1, 2])), isTrue);
    });
  });

  group('pemeriksaan awal interim (versi teman)', () {
    test('satu kekhawatiran pola makan menyembunyikan angka', () {
      final result = evaluateInterimScreening(
        age: 25,
        bmi: 22,
        pregnantOrBreastfeeding: false,
        medicalCondition: false,
        eatingConcern: true,
      );
      expect(result.status, SafetyStatus.hideNumbers);
      expect(result.flags, [SafetyFlag.eatingDisorderRisk]);
      expect(result.scoffScore, 0);
    });

    test('tanpa kekhawatiran meloloskan dewasa sehat', () {
      final result = evaluateInterimScreening(
        age: 25,
        bmi: 22,
        pregnantOrBreastfeeding: false,
        medicalCondition: false,
        eatingConcern: false,
      );
      expect(result.status, SafetyStatus.eligible);
      expect(result.flags, isEmpty);
    });

    test('hamil atau kondisi medis tanpa defisit; di bawah 18 diblokir', () {
      final pregnant = evaluateInterimScreening(
        age: 30,
        bmi: 24,
        pregnantOrBreastfeeding: true,
        medicalCondition: false,
        eatingConcern: false,
      );
      expect(pregnant.status, SafetyStatus.noDeficit);
      expect(pregnant.flags, [SafetyFlag.pregnantOrBreastfeeding]);

      final underage = evaluateInterimScreening(
        age: 16,
        bmi: 24,
        pregnantOrBreastfeeding: true,
        medicalCondition: false,
        eatingConcern: true,
      );
      expect(underage.status, SafetyStatus.blocked);
      expect(underage.flags, [
        SafetyFlag.underage,
        SafetyFlag.pregnantOrBreastfeeding,
        SafetyFlag.eatingDisorderRisk,
      ]);

      final underweight = evaluateInterimScreening(
        age: 30,
        bmi: 18.4,
        pregnantOrBreastfeeding: false,
        medicalCondition: false,
        eatingConcern: false,
      );
      expect(underweight.status, SafetyStatus.noDeficit);
      expect(underweight.flags, [SafetyFlag.underweight]);
    });
  });

  group('evaluateScreening', () {
    test('meloloskan dewasa tanpa kondisi khusus', () {
      final result = evaluateScreening(clear());
      expect(result.status, SafetyStatus.eligible);
      expect(result.flags, isEmpty);
      expect(result.scoffScore, 0);
    });

    test('memblokir usia di bawah 18', () {
      final result = evaluateScreening(ScreeningInput(
        age: 17,
        bmi: 24,
        pregnantOrBreastfeeding: false,
        medicalCondition: false,
        scoffAnswers: answers(),
      ));
      expect(result.status, SafetyStatus.blocked);
      expect(result.flags, contains(SafetyFlag.underage));
    });

    test('meloloskan usia 18 dan 59', () {
      ScreeningInput at(int age) => ScreeningInput(
            age: age,
            bmi: 24,
            pregnantOrBreastfeeding: false,
            medicalCondition: false,
            scoffAnswers: answers(),
          );
      expect(evaluateScreening(at(18)).status, SafetyStatus.eligible);
      expect(evaluateScreening(at(59)).status, SafetyStatus.eligible);
    });

    test('tanpa defisit untuk usia 60 ke atas', () {
      final result = evaluateScreening(ScreeningInput(
        age: 60,
        bmi: 24,
        pregnantOrBreastfeeding: false,
        medicalCondition: false,
        scoffAnswers: answers(),
      ));
      expect(result.status, SafetyStatus.noDeficit);
      expect(result.flags, [SafetyFlag.olderAdult]);
    });

    test('tanpa defisit saat hamil atau menyusui', () {
      final result = evaluateScreening(ScreeningInput(
        age: 30,
        bmi: 24,
        pregnantOrBreastfeeding: true,
        medicalCondition: false,
        scoffAnswers: answers(),
      ));
      expect(result.status, SafetyStatus.noDeficit);
      expect(result.flags, [SafetyFlag.pregnantOrBreastfeeding]);
    });

    test('tanpa defisit saat ada kondisi medis', () {
      final result = evaluateScreening(ScreeningInput(
        age: 30,
        bmi: 24,
        pregnantOrBreastfeeding: false,
        medicalCondition: true,
        scoffAnswers: answers(),
      ));
      expect(result.status, SafetyStatus.noDeficit);
      expect(result.flags, [SafetyFlag.medicalCondition]);
    });

    test('tanpa defisit saat IMT di bawah 18,5', () {
      final result = evaluateScreening(ScreeningInput(
        age: 30,
        bmi: 18.49,
        pregnantOrBreastfeeding: false,
        medicalCondition: false,
        scoffAnswers: answers(),
      ));
      expect(result.status, SafetyStatus.noDeficit);
      expect(result.flags, [SafetyFlag.underweight]);
    });

    test('lolos saat IMT tepat 18,5', () {
      final result = evaluateScreening(ScreeningInput(
        age: 30,
        bmi: 18.5,
        pregnantOrBreastfeeding: false,
        medicalCondition: false,
        scoffAnswers: answers(),
      ));
      expect(result.status, SafetyStatus.eligible);
    });

    test('menyembunyikan angka saat skrining makan positif', () {
      final result = evaluateScreening(clear(scoff: answers([0, 3])));
      expect(result.status, SafetyStatus.hideNumbers);
      expect(result.flags, [SafetyFlag.eatingDisorderRisk]);
      expect(result.scoffScore, 2);
    });

    test('satu jawaban ya belum positif', () {
      final result = evaluateScreening(clear(scoff: answers([1])));
      expect(result.status, SafetyStatus.eligible);
      expect(result.flags, isEmpty);
    });

    test('menggabungkan semua kondisi tanpa defisit', () {
      final result = evaluateScreening(ScreeningInput(
        age: 60,
        bmi: 17,
        pregnantOrBreastfeeding: true,
        medicalCondition: true,
        scoffAnswers: answers(),
      ));
      expect(result.status, SafetyStatus.noDeficit);
      expect(result.flags, [
        SafetyFlag.olderAdult,
        SafetyFlag.pregnantOrBreastfeeding,
        SafetyFlag.underweight,
        SafetyFlag.medicalCondition,
      ]);
    });

    test('skrining positif lebih ketat daripada tanpa defisit', () {
      final result = evaluateScreening(ScreeningInput(
        age: 30,
        bmi: 24,
        pregnantOrBreastfeeding: true,
        medicalCondition: false,
        scoffAnswers: answers([0, 1]),
      ));
      expect(result.status, SafetyStatus.hideNumbers);
      expect(result.flags, contains(SafetyFlag.pregnantOrBreastfeeding));
      expect(result.flags, contains(SafetyFlag.eatingDisorderRisk));
    });

    test('usia di bawah 18 tetap diblokir meski skrining positif', () {
      final result = evaluateScreening(ScreeningInput(
        age: 16,
        bmi: 24,
        pregnantOrBreastfeeding: true,
        medicalCondition: false,
        scoffAnswers: answers([0, 1]),
      ));
      expect(result.status, SafetyStatus.blocked);
      expect(result.flags, [
        SafetyFlag.underage,
        SafetyFlag.pregnantOrBreastfeeding,
        SafetyFlag.eatingDisorderRisk,
      ]);
    });
  });
}
