import 'package:flutter_test/flutter_test.dart';
import 'package:seimbangku/core/engine.dart';
import 'package:seimbangku/core/models.dart';

Profile profile({
  Sex sex = Sex.male,
  Goal goal = Goal.lose,
  double heightCm = 170,
  double weightKg = 70,
  ActivityLevel activity = ActivityLevel.light,
  String birthDate = '2001-06-15',
  double? targetWeightKg,
}) =>
    Profile(
      userId: 1,
      birthDate: birthDate,
      timezone: 'Asia/Jakarta',
      sex: sex,
      heightCm: heightCm,
      weightKg: weightKg,
      activityLevel: activity,
      goal: goal,
      targetWeightKg: targetWeightKg,
      updatedAt: '2026-12-12T00:00:00Z',
    );

void main() {
  final now = DateTime(2026, 12, 12, 12);

  group('README 5.6 contoh hitungan', () {
    test('pria 25 th, 70 kg, 170 cm, aktivitas ringan', () {
      final bmi = calcBmi(70, 170);
      final bmr = calcBmr(sex: Sex.male, weightKg: 70, heightCm: 170, age: 25);
      final tdee = calcTdee(bmr, ActivityLevel.light);
      final target = calcTarget(tdee: tdee, bmi: bmi, sex: Sex.male, goal: Goal.lose);

      expect(bmi, closeTo(24.22, 0.01));
      expect(bmr, 1642.5);
      expect(tdee, closeTo(2258.4375, 0.0001));
      expect(tdee - 500, closeTo(1758.4375, 0.0001));
      expect(target.kcal, closeTo(1758.4375, 0.0001));
      expect(target.mode, TargetMode.deficit);
      expect(target.limitedByFloor, isFalse);
      expect(target.limitedByNormalBmi, isFalse);

      final macros = calcMacros(target.kcal);
      expect(macros.proteinG, closeTo(87.92, 0.01));
      expect(macros.fatG, closeTo(58.61, 0.01));
      expect(macros.carbG, closeTo(219.8, 0.01));
    });

    test('wanita 25 th, 60 kg, 160 cm, jarang bergerak kena batas bawah', () {
      final bmi = calcBmi(60, 160);
      final bmr = calcBmr(sex: Sex.female, weightKg: 60, heightCm: 160, age: 25);
      final tdee = calcTdee(bmr, ActivityLevel.sedentary);
      final target = calcTarget(tdee: tdee, bmi: bmi, sex: Sex.female, goal: Goal.lose);

      expect(bmr, 1314);
      expect(tdee, closeTo(1576.8, 0.0001));
      expect(target.kcal, 1200);
      expect(target.limitedByFloor, isTrue);
      expect(target.deficitKcal, closeTo(376.8, 0.0001));
      expect(target.mode, TargetMode.deficit);
    });
  });

  group('IMT dan target', () {
    test('kategori IMT ambang Asia-Pasifik', () {
      expect(categorizeBmi(18.49), BmiCategory.underweight);
      expect(categorizeBmi(18.5), BmiCategory.normal);
      expect(categorizeBmi(22.9), BmiCategory.normal);
      expect(categorizeBmi(23), BmiCategory.overweight);
      expect(categorizeBmi(24.9), BmiCategory.overweight);
      expect(categorizeBmi(25), BmiCategory.obese1);
      expect(categorizeBmi(29.9), BmiCategory.obese1);
      expect(categorizeBmi(30), BmiCategory.obese2);
    });

    test('goal jaga memakai TDEE penuh', () {
      final result = calcTarget(tdee: 2000, bmi: 26, sex: Sex.male, goal: Goal.maintain);
      expect(result.kcal, 2000);
      expect(result.mode, TargetMode.maintain);
      expect(result.deficitKcal, 0);
    });

    test('IMT di bawah 18,5 tidak mendapat defisit', () {
      final result = calcTarget(tdee: 1800, bmi: 18.4, sex: Sex.female, goal: Goal.lose);
      expect(result.kcal, 1800);
      expect(result.mode, TargetMode.maintain);
      expect(result.underweightNoDeficit, isTrue);
    });

    test('IMT normal 18,5-22,9 hanya defisit santai 250', () {
      final result = calcTarget(tdee: 2000, bmi: 22, sex: Sex.female, goal: Goal.lose, deficit: 500);
      expect(result.kcal, 1750);
      expect(result.limitedByNormalBmi, isTrue);
      expect(result.deficitKcal, 250);
    });

    test('batas bawah pria 1500 dan wanita 1200', () {
      expect(calcTarget(tdee: 1700, bmi: 25, sex: Sex.male, goal: Goal.lose).kcal, 1500);
      expect(calcTarget(tdee: 1400, bmi: 25, sex: Sex.female, goal: Goal.lose).kcal, 1200);
    });

    test('defisit santai 250 dipakai apa adanya', () {
      final result = calcTarget(tdee: 2200, bmi: 26, sex: Sex.male, goal: Goal.lose, deficit: 250);
      expect(result.kcal, 1950);
      expect(result.limitedByNormalBmi, isFalse);
    });
  });

  group('plan', () {
    test('menghitung plan pria dari README 5.6', () {
      final plan = buildPlan(profile(), SafetyStatus.eligible, now: now)!;
      expect(plan.age, 25);
      expect(plan.bmi, closeTo(24.22, 0.01));
      expect(plan.bmiCategory, BmiCategory.overweight);
      expect(plan.bmr, 1642.5);
      expect(plan.tdee, closeTo(2258.4375, 0.0001));
      expect(plan.targetKcal, closeTo(1758.4375, 0.0001));
      expect(plan.targetMode, TargetMode.deficit);
      expect(plan.macros.proteinG, closeTo(87.92, 0.01));
    });

    test('no-deficit memaksa mode jaga', () {
      final plan = buildPlan(profile(), SafetyStatus.noDeficit, now: now)!;
      expect(plan.targetMode, TargetMode.maintain);
      expect(plan.targetKcal, closeTo(2258.4375, 0.0001));
      expect(plan.deficitKcal, 0);
    });

    test('tidak memberi angka untuk hide-numbers, blocked, atau belum skrining', () {
      expect(buildPlan(profile(), SafetyStatus.hideNumbers, now: now), isNull);
      expect(buildPlan(profile(), SafetyStatus.blocked, now: now), isNull);
      expect(buildPlan(profile(), null, now: now), isNull);
    });
  });

  group('aktivitas, snapshot, dan tanggal', () {
    test('contoh 70 kg jalan cepat 30 menit sekitar 140 kkal', () {
      final kcal = estimateActivityKcal(met: 4.8, weightKg: 70, minutes: 30);
      expect(kcal, closeTo(139.65, 0.01));
      expect(kcal.round(), 140);
    });

    test('snapshot gizi dan rescale', () {
      const food = Food(
        id: 1,
        name: 'Uji',
        kcal100g: 200,
        protein100g: 10,
        fat100g: 5,
        carb100g: 20,
        source: 'test',
        sourceRef: 'fake',
      );
      final snap = snapshotNutrition(food, 150);
      expect(snap.kcal, 300);
      expect(snap.proteinG, 15);
      final rescaled = rescaleSnapshot(snap, 100);
      expect(rescaled.kcal, 200);
      expect(rescaled.carbG, closeTo(20, 0.001));
      expect(rescaled.grams, 100);
    });

    test('usia mengikuti ulang tahun', () {
      expect(calculateAge('2001-12-13', now: DateTime(2026, 12, 12)), 24);
      expect(calculateAge('2001-12-12', now: DateTime(2026, 12, 12)), 25);
      expect(calculateAge('2008-12-13', now: DateTime(2026, 12, 12)), 17);
    });

    test('tanggal ISO, tambah hari, awal minggu', () {
      expect(isValidIsoDate('2026-02-28'), isTrue);
      expect(isValidIsoDate('2026-02-30'), isFalse);
      expect(addDaysIso('2026-03-01', -1), '2026-02-28');
      expect(addDaysIso('2026-12-31', 1), '2027-01-01');
      expect(startOfWeekIso('2026-12-28'), '2026-12-28'); // Senin
      expect(startOfWeekIso('2026-12-31'), '2026-12-28');
      expect(startOfWeekIso('2027-01-03'), '2026-12-28'); // Minggu
    });

    test('format angka Indonesia', () {
      expect(formatKcal(1758.4375), '1.758');
      expect(formatKcal(0), '0');
      expect(formatGrams(70), '70');
      expect(formatGrams(70.25), '70,3');
      expect(formatGrams(1.5), '1,5');
    });

    test('mealForTime mengikuti jam', () {
      expect(mealForTime(DateTime(2026, 1, 1, 4)), MealType.breakfast);
      expect(mealForTime(DateTime(2026, 1, 1, 10, 59)), MealType.breakfast);
      expect(mealForTime(DateTime(2026, 1, 1, 11)), MealType.lunch);
      expect(mealForTime(DateTime(2026, 1, 1, 15)), MealType.snack);
      expect(mealForTime(DateTime(2026, 1, 1, 18)), MealType.dinner);
      expect(mealForTime(DateTime(2026, 1, 1, 3)), MealType.dinner);
    });

    test('todayInTimeZone memakai offset WIB/WITA/WIT', () {
      final utc = DateTime.utc(2026, 12, 28, 17, 30);
      expect(todayInTimeZone('Asia/Jakarta', now: utc), '2026-12-29');
      expect(todayInTimeZone('Asia/Makassar', now: utc), '2026-12-29');
      expect(todayInTimeZone('Asia/Jayapura', now: utc), '2026-12-29');
      final early = DateTime.utc(2026, 12, 28, 16, 30);
      expect(todayInTimeZone('Asia/Jakarta', now: early), '2026-12-28');
      expect(todayInTimeZone('Asia/Makassar', now: early), '2026-12-29');
      expect(todayInTimeZone('Asia/Jayapura', now: early), '2026-12-29');
    });
  });

  group('berat dan aktivitas mingguan', () {
    test('rata-rata 7 hari hanya dari jendela 7 hari', () {
      final logs = [
        const WeightLog(date: '2026-12-01', weightKg: 70),
        const WeightLog(date: '2026-12-22', weightKg: 68),
        const WeightLog(date: '2026-12-28', weightKg: 67),
      ];
      expect(average7Day(logs, '2026-12-28'), closeTo(67.5, 0.001));
      expect(average7Day([], '2026-12-28'), isNull);
    });

    test('perubahan berat dari catatan pertama ke terakhir', () {
      expect(weightChange([const WeightLog(date: '2026-12-01', weightKg: 70)]), isNull);
      expect(
        weightChange([
          const WeightLog(date: '2026-12-10', weightKg: 68.5),
          const WeightLog(date: '2026-12-01', weightKg: 70),
        ]),
        closeTo(-1.5, 0.0001),
      );
    });

    test('ringkasan mingguan: MET >= 6 dihitung dua kali, latihan beban beda hari', () {
      ActivityLog log(String code, double met, int minutes, String date) => ActivityLog(
            id: 1,
            activityCode: code,
            name: code,
            minutes: minutes,
            met: met,
            kcalEst: 100,
            date: date,
            createdAt: '',
          );
      final summary = summarizeWeek([
        log('12020', 7.5, 20, '2026-12-28'),
        log('17190', 3.8, 30, '2026-12-28'),
        log('02150', 2.3, 15, '2026-12-28'),
        log('02054', 3.5, 20, '2026-12-29'),
        log('02054', 3.5, 20, '2026-12-29'),
        log('02054', 3.5, 20, '2026-12-30'),
      ]);
      expect(summary.moderateMinutes, 130); // 20*2 + 30 + 20 + 20 + 20 (yoga MET < 3 tidak dihitung)
      expect(summary.strengthDays, 2);
      expect(summary.kcal, 600);
    });
  });
}
