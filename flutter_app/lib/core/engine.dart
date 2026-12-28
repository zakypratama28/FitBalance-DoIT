import 'dart:math' as math;

import 'models.dart';

// ---------- Tanggal & format ----------

final RegExp _isoDatePattern = RegExp(r'^(\d{4})-(\d{2})-(\d{2})$');

DateTime? parseIsoDate(String value) {
  final match = _isoDatePattern.firstMatch(value);
  if (match == null) return null;
  final year = int.parse(match.group(1)!);
  final month = int.parse(match.group(2)!);
  final day = int.parse(match.group(3)!);
  final date = DateTime(year, month, day);
  if (date.year != year || date.month != month || date.day != day) return null;
  return date;
}

bool isValidIsoDate(String value) => parseIsoDate(value) != null;

String isoDate(DateTime date) {
  final month = date.month.toString().padLeft(2, '0');
  final day = date.day.toString().padLeft(2, '0');
  return '${date.year.toString().padLeft(4, '0')}-$month-$day';
}

String todayIso([DateTime? now]) => isoDate(now ?? DateTime.now());

int calculateAge(String birthDate, {DateTime? now}) {
  final birth = parseIsoDate(birthDate);
  if (birth == null) throw RangeError('Tanggal lahir tidak valid');
  final today = now ?? DateTime.now();
  var age = today.year - birth.year;
  if (today.month < birth.month || (today.month == birth.month && today.day < birth.day)) {
    age -= 1;
  }
  return age;
}

String addDaysIso(String value, int days) {
  final parsed = parseIsoDate(value);
  if (parsed == null) throw RangeError('Tanggal tidak valid');
  return isoDate(DateTime(parsed.year, parsed.month, parsed.day + days));
}

String startOfWeekIso(String value) {
  final parsed = parseIsoDate(value);
  if (parsed == null) throw RangeError('Tanggal tidak valid');
  return addDaysIso(value, -(parsed.weekday - 1));
}

const _weekdays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const _months = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const _shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

String formatDateId(DateTime date) =>
    '${_weekdays[date.weekday - 1]}, ${date.day} ${_months[date.month - 1]}';

String formatShortDateId(String iso) {
  final date = parseIsoDate(iso);
  if (date == null) return iso;
  return '${date.day} ${_shortMonths[date.month - 1]}';
}

String _groupDigits(int value) {
  return value.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => '.');
}

String formatKcal(num value) {
  final rounded = value.round();
  final sign = rounded < 0 ? '-' : '';
  return '$sign${_groupDigits(rounded.abs())}';
}

String formatGrams(num value) {
  final tenths = (value * 10).round();
  final whole = tenths ~/ 10;
  final fraction = tenths.abs() % 10;
  final sign = tenths < 0 ? '-' : '';
  if (fraction == 0) return '$sign${_groupDigits(whole.abs())}';
  return '$sign${_groupDigits(whole.abs())},$fraction';
}

String detectTimeZoneName({Duration? offset}) {
  final hours = (offset ?? DateTime.now().timeZoneOffset).inHours;
  if (hours == 8) return 'Asia/Makassar';
  if (hours == 9) return 'Asia/Jayapura';
  return 'Asia/Jakarta';
}

String timeZoneLabel(String timeZone) => switch (timeZone) {
      'Asia/Makassar' => 'WITA',
      'Asia/Jayapura' => 'WIT',
      _ => 'WIB',
    };

int timeZoneOffsetHours(String timeZone) => switch (timeZone) {
      'Asia/Makassar' => 8,
      'Asia/Jayapura' => 9,
      _ => 7,
    };

String todayInTimeZone(String timeZone, {DateTime? now}) {
  final utc = (now ?? DateTime.now()).toUtc().add(Duration(hours: timeZoneOffsetHours(timeZone)));
  return isoDate(utc);
}

// ---------- Mesin kalori ----------

double calcBmi(double weightKg, double heightCm) {
  final heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

BmiCategory categorizeBmi(double bmi) {
  if (bmi < 18.5) return BmiCategory.underweight;
  if (bmi < 23) return BmiCategory.normal;
  if (bmi < 25) return BmiCategory.overweight;
  if (bmi < 30) return BmiCategory.obese1;
  return BmiCategory.obese2;
}

double calcBmr({required Sex sex, required double weightKg, required double heightCm, required int age}) {
  final base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex == Sex.male ? base + 5 : base - 161;
}

double calcTdee(double bmr, ActivityLevel activityLevel) => bmr * activityLevel.factor;

const double kNormalBmiLimit = 23;
const double kUnderweightLimit = 18.5;

double calorieFloor(Sex sex) => sex == Sex.male ? 1500 : 1200;

class TargetResult {
  const TargetResult({
    required this.kcal,
    required this.mode,
    required this.requestedDeficitKcal,
    required this.deficitKcal,
    required this.limitedByNormalBmi,
    required this.limitedByFloor,
    required this.underweightNoDeficit,
  });

  final double kcal;
  final TargetMode mode;
  final double requestedDeficitKcal;
  final double deficitKcal;
  final bool limitedByNormalBmi;
  final bool limitedByFloor;
  final bool underweightNoDeficit;
}

TargetResult calcTarget({
  required double tdee,
  required double bmi,
  required Sex sex,
  required Goal goal,
  double deficit = 500,
}) {
  if (goal == Goal.maintain) {
    return TargetResult(
      kcal: tdee,
      mode: TargetMode.maintain,
      requestedDeficitKcal: 0,
      deficitKcal: 0,
      limitedByNormalBmi: false,
      limitedByFloor: false,
      underweightNoDeficit: false,
    );
  }

  if (bmi < kUnderweightLimit) {
    return TargetResult(
      kcal: tdee,
      mode: TargetMode.maintain,
      requestedDeficitKcal: 0,
      deficitKcal: 0,
      limitedByNormalBmi: false,
      limitedByFloor: false,
      underweightNoDeficit: true,
    );
  }

  final limitedByNormalBmi = bmi < kNormalBmiLimit && deficit == 500;
  final effectiveDeficit = limitedByNormalBmi ? 250.0 : deficit;
  final rawTarget = tdee - effectiveDeficit;
  final floor = calorieFloor(sex);
  final kcal = math.max(rawTarget, floor);

  return TargetResult(
    kcal: kcal,
    mode: kcal < tdee ? TargetMode.deficit : TargetMode.maintain,
    requestedDeficitKcal: deficit,
    deficitKcal: tdee - kcal,
    limitedByNormalBmi: limitedByNormalBmi,
    limitedByFloor: rawTarget < floor,
    underweightNoDeficit: false,
  );
}

class MacroRatios {
  const MacroRatios({this.protein = 0.2, this.fat = 0.3, this.carbs = 0.5});

  final double protein;
  final double fat;
  final double carbs;
}

const kDefaultMacroRatios = MacroRatios();

class Macros {
  const Macros({required this.proteinG, required this.fatG, required this.carbG});

  final double proteinG;
  final double fatG;
  final double carbG;
}

Macros calcMacros(double kcal, [MacroRatios ratios = kDefaultMacroRatios]) => Macros(
      proteinG: (kcal * ratios.protein) / 4,
      fatG: (kcal * ratios.fat) / 9,
      carbG: (kcal * ratios.carbs) / 4,
    );

double estimateActivityKcal({required double met, required double weightKg, required double minutes}) =>
    ((met - 1) * 3.5 * weightKg * minutes) / 200;

class Plan {
  const Plan({
    required this.age,
    required this.bmi,
    required this.bmiCategory,
    required this.bmr,
    required this.tdee,
    required this.targetKcal,
    required this.targetMode,
    required this.deficitKcal,
    required this.macros,
    required this.limitedByNormalBmi,
    required this.limitedByFloor,
  });

  final int age;
  final double bmi;
  final BmiCategory bmiCategory;
  final double bmr;
  final double tdee;
  final double targetKcal;
  final TargetMode targetMode;
  final double deficitKcal;
  final Macros macros;
  final bool limitedByNormalBmi;
  final bool limitedByFloor;
}

Plan? buildPlan(Profile profile, SafetyStatus? safetyStatus, {DateTime? now}) {
  if (safetyStatus == null ||
      safetyStatus == SafetyStatus.blocked ||
      safetyStatus == SafetyStatus.hideNumbers) {
    return null;
  }

  final age = calculateAge(profile.birthDate, now: now);
  final bmi = calcBmi(profile.weightKg, profile.heightCm);
  final bmr = calcBmr(
    sex: profile.sex,
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    age: age,
  );
  final tdee = calcTdee(bmr, profile.activityLevel);
  final goal = safetyStatus == SafetyStatus.noDeficit ? Goal.maintain : profile.goal;
  final target = calcTarget(tdee: tdee, bmi: bmi, sex: profile.sex, goal: goal);

  return Plan(
    age: age,
    bmi: bmi,
    bmiCategory: categorizeBmi(bmi),
    bmr: bmr,
    tdee: tdee,
    targetKcal: target.kcal,
    targetMode: target.mode,
    deficitKcal: target.deficitKcal,
    macros: calcMacros(target.kcal),
    limitedByNormalBmi: target.limitedByNormalBmi,
    limitedByFloor: target.limitedByFloor,
  );
}

// ---------- Diary ----------

NutritionSnapshot snapshotNutrition(Food food, double grams) {
  final factor = grams / 100;
  return NutritionSnapshot(
    grams: grams,
    kcal: food.kcal100g * factor,
    proteinG: food.protein100g * factor,
    fatG: food.fat100g * factor,
    carbG: food.carb100g * factor,
  );
}

NutritionSnapshot rescaleSnapshot(NutritionSnapshot current, double grams) {
  if (current.grams <= 0) {
    return NutritionSnapshot(grams: grams, kcal: 0, proteinG: 0, fatG: 0, carbG: 0);
  }
  final factor = grams / current.grams;
  return NutritionSnapshot(
    grams: grams,
    kcal: current.kcal * factor,
    proteinG: current.proteinG * factor,
    fatG: current.fatG * factor,
    carbG: current.carbG * factor,
  );
}

Totals sumItems(Iterable<DiaryItem> items) {
  var totals = const Totals();
  for (final item in items) {
    totals = totals +
        Totals(
          kcal: item.kcalSnapshot,
          proteinG: item.proteinSnapshot,
          fatG: item.fatSnapshot,
          carbG: item.carbSnapshot,
        );
  }
  return totals;
}

Totals sumMeals(Iterable<DiaryMeal> meals) {
  var totals = const Totals();
  for (final meal in meals) {
    totals = totals + meal.totals;
  }
  return totals;
}

MealType mealForTime(DateTime now) {
  final hour = now.hour;
  if (hour >= 4 && hour < 11) return MealType.breakfast;
  if (hour >= 11 && hour < 15) return MealType.lunch;
  if (hour >= 15 && hour < 18) return MealType.snack;
  return MealType.dinner;
}

// ---------- Berat & aktivitas ----------

double? average7Day(List<WeightLog> logs, String today) {
  final start = addDaysIso(today, -6);
  final window = logs.where((log) => log.date.compareTo(start) >= 0 && log.date.compareTo(today) <= 0);
  if (window.isEmpty) return null;
  return window.fold<double>(0, (total, log) => total + log.weightKg) / window.length;
}

double? weightChange(List<WeightLog> logs) {
  if (logs.length < 2) return null;
  final sorted = [...logs]..sort((a, b) => a.date.compareTo(b.date));
  return sorted.last.weightKg - sorted.first.weightKg;
}

class WeeklySummary {
  const WeeklySummary({required this.moderateMinutes, required this.strengthDays, required this.kcal});

  final int moderateMinutes;
  final int strengthDays;
  final int kcal;
}

const int kModerateMinutesGoal = 150;
const int kStrengthDaysGoal = 2;
const Set<String> _strengthCodes = {'02054'};

WeeklySummary summarizeWeek(List<ActivityLog> logs) {
  var moderateMinutes = 0.0;
  var kcal = 0.0;
  final strengthDays = <String>{};

  for (final log in logs) {
    if (log.met >= 6) {
      moderateMinutes += log.minutes * 2;
    } else if (log.met >= 3) {
      moderateMinutes += log.minutes;
    }
    kcal += log.kcalEst;
    if (_strengthCodes.contains(log.activityCode)) strengthDays.add(log.date);
  }

  return WeeklySummary(
    moderateMinutes: moderateMinutes.round(),
    strengthDays: strengthDays.length,
    kcal: kcal.round(),
  );
}
