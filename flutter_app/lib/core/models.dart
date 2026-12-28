enum Sex { male, female }

enum ActivityLevel { sedentary, light, moderate, active, veryActive }

enum Goal { lose, maintain }

enum MealType { breakfast, lunch, snack, dinner }

enum BmiCategory { underweight, normal, overweight, obese1, obese2 }

enum TargetMode { deficit, maintain }

enum SafetyStatus { eligible, noDeficit, hideNumbers, blocked }

enum SafetyFlag {
  underage,
  olderAdult,
  pregnantOrBreastfeeding,
  underweight,
  medicalCondition,
  eatingDisorderRisk,
}

enum ReminderKind { breakfast, lunch, dinner, weighIn }

enum SaranFilter { all, protein, light }

extension SexX on Sex {
  String get label => this == Sex.male ? 'Laki-laki' : 'Perempuan';
}

extension ActivityLevelX on ActivityLevel {
  double get factor => switch (this) {
        ActivityLevel.sedentary => 1.2,
        ActivityLevel.light => 1.375,
        ActivityLevel.moderate => 1.55,
        ActivityLevel.active => 1.725,
        ActivityLevel.veryActive => 1.9,
      };

  String get label => switch (this) {
        ActivityLevel.sedentary => 'Jarang bergerak',
        ActivityLevel.light => 'Aktivitas ringan',
        ActivityLevel.moderate => 'Aktivitas sedang',
        ActivityLevel.active => 'Aktif',
        ActivityLevel.veryActive => 'Sangat aktif',
      };
}

extension GoalX on Goal {
  String get label => this == Goal.lose ? 'Turun pelan-pelan' : 'Jaga berat badan';
  String get description => this == Goal.lose
      ? 'Defisit ringan yang realistis'
      : 'Makan sesuai kebutuhan harian';
}

extension MealTypeX on MealType {
  String get label => switch (this) {
        MealType.breakfast => 'Sarapan',
        MealType.lunch => 'Makan siang',
        MealType.snack => 'Camilan',
        MealType.dinner => 'Makan malam',
      };

  String get tag => switch (this) {
        MealType.breakfast => 'sarapan',
        MealType.lunch => 'makan-siang',
        MealType.snack => 'camilan',
        MealType.dinner => 'makan-malam',
      };
}

extension BmiCategoryX on BmiCategory {
  String get label => switch (this) {
        BmiCategory.underweight => 'Berat badan kurang',
        BmiCategory.normal => 'Normal',
        BmiCategory.overweight => 'Berat badan lebih',
        BmiCategory.obese1 => 'Obesitas I',
        BmiCategory.obese2 => 'Obesitas II',
      };
}

extension ReminderKindX on ReminderKind {
  String get label => switch (this) {
        ReminderKind.breakfast => 'Sarapan',
        ReminderKind.lunch => 'Makan siang',
        ReminderKind.dinner => 'Makan malam',
        ReminderKind.weighIn => 'Timbang berat',
      };

  String get repeat => this == ReminderKind.weighIn ? 'Tiap Senin' : 'Setiap hari';

  String get defaultTime => switch (this) {
        ReminderKind.breakfast => '07:00',
        ReminderKind.lunch => '12:00',
        ReminderKind.dinner => '18:30',
        ReminderKind.weighIn => '06:30',
      };

  // Judul netral: notifikasi bisa terlihat orang lain.
  String get title => switch (this) {
        ReminderKind.breakfast => 'Waktunya sarapan',
        ReminderKind.lunch => 'Waktunya makan siang',
        ReminderKind.dinner => 'Waktunya makan malam',
        ReminderKind.weighIn => 'Cek rutin mingguan',
      };

  int get notificationId => 100 + index;
}

const String kReminderBody = 'Buka SeimbangKu untuk mencatat.';
// Judul netral untuk pengingat pribadi; label asli hanya tampil di dalam aplikasi.
const String kCustomReminderTitle = 'Waktu istirahat sejenak';
const String kHealthConsentType = 'health_data';
const String kHealthConsentVersion = 'health-data-v1';

class Totals {
  const Totals({
    this.kcal = 0,
    this.proteinG = 0,
    this.fatG = 0,
    this.carbG = 0,
  });

  final double kcal;
  final double proteinG;
  final double fatG;
  final double carbG;

  Totals operator +(Totals other) => Totals(
        kcal: kcal + other.kcal,
        proteinG: proteinG + other.proteinG,
        fatG: fatG + other.fatG,
        carbG: carbG + other.carbG,
      );
}

class UserAccount {
  const UserAccount({required this.id, required this.name, this.email, this.serverUserId});

  final int id;
  final String name;
  final String? email;
  final String? serverUserId;
}

class CatalogFood {
  const CatalogFood({
    required this.slug,
    required this.name,
    required this.aliases,
    required this.kcal100g,
    required this.protein100g,
    required this.fat100g,
    required this.carb100g,
    this.fiber100g,
    this.sugar100g,
    this.sodiumMg100g,
    required this.tags,
    required this.source,
    required this.sourceRef,
    required this.verified,
    required this.portions,
  });

  final String slug;
  final String name;
  final List<String> aliases;
  final double kcal100g;
  final double protein100g;
  final double fat100g;
  final double carb100g;
  final double? fiber100g;
  final double? sugar100g;
  final double? sodiumMg100g;
  final List<String> tags;
  final String source;
  final String sourceRef;
  final bool verified;
  final List<FoodPortion> portions;
}

class CatalogActivity {
  const CatalogActivity({required this.code, required this.name, required this.met});

  final String code;
  final String name;
  final double met;
}

class FoodPortion {
  const FoodPortion({this.id, required this.label, required this.grams});

  final int? id;
  final String label;
  final double grams;
}

class Food {
  const Food({
    required this.id,
    this.slug,
    required this.name,
    this.aliases = const [],
    required this.kcal100g,
    required this.protein100g,
    required this.fat100g,
    required this.carb100g,
    this.fiber100g,
    this.sugar100g,
    this.sodiumMg100g,
    this.tags = const [],
    required this.source,
    required this.sourceRef,
    this.verified = false,
    this.ownerId,
    this.portions = const [],
  });

  final int id;
  final String? slug;
  final String name;
  final List<String> aliases;
  final double kcal100g;
  final double protein100g;
  final double fat100g;
  final double carb100g;
  final double? fiber100g;
  final double? sugar100g;
  final double? sodiumMg100g;
  final List<String> tags;
  final String source;
  final String sourceRef;
  final bool verified;
  final int? ownerId;
  final List<FoodPortion> portions;

  Food copyWith({List<FoodPortion>? portions}) => Food(
        id: id,
        slug: slug,
        name: name,
        aliases: aliases,
        kcal100g: kcal100g,
        protein100g: protein100g,
        fat100g: fat100g,
        carb100g: carb100g,
        fiber100g: fiber100g,
        sugar100g: sugar100g,
        sodiumMg100g: sodiumMg100g,
        tags: tags,
        source: source,
        sourceRef: sourceRef,
        verified: verified,
        ownerId: ownerId,
        portions: portions ?? this.portions,
      );
}

class Profile {
  const Profile({
    required this.userId,
    required this.birthDate,
    required this.timezone,
    required this.sex,
    required this.heightCm,
    required this.weightKg,
    required this.activityLevel,
    required this.goal,
    this.targetWeightKg,
    required this.updatedAt,
  });

  factory Profile.fromRow(Map<String, Object?> row) => Profile(
        userId: row['user_id'] as int,
        birthDate: row['birth_date'] as String,
        timezone: row['timezone'] as String,
        sex: Sex.values.byName(row['sex'] as String),
        heightCm: (row['height_cm'] as num).toDouble(),
        weightKg: (row['weight_kg'] as num).toDouble(),
        activityLevel: ActivityLevel.values.byName(row['activity_level'] as String),
        goal: Goal.values.byName(row['goal'] as String),
        targetWeightKg: (row['target_weight_kg'] as num?)?.toDouble(),
        updatedAt: row['updated_at'] as String,
      );

  final int userId;
  final String birthDate;
  final String timezone;
  final Sex sex;
  final double heightCm;
  final double weightKg;
  final ActivityLevel activityLevel;
  final Goal goal;
  final double? targetWeightKg;
  final String updatedAt;

  Map<String, Object?> toRow() => {
        'user_id': userId,
        'birth_date': birthDate,
        'timezone': timezone,
        'sex': sex.name,
        'height_cm': heightCm,
        'weight_kg': weightKg,
        'activity_level': activityLevel.name,
        'goal': goal.name,
        'target_weight_kg': targetWeightKg,
        'updated_at': updatedAt,
      };
}

class ScreeningRecord {
  const ScreeningRecord({
    required this.status,
    required this.flags,
    required this.scoffScore,
    required this.createdAt,
  });

  factory ScreeningRecord.fromRow(Map<String, Object?> row) => ScreeningRecord(
        status: SafetyStatus.values.byName(row['status'] as String),
        flags: decodeList(row['result_flags'] as String)
            .map(SafetyFlag.values.byName)
            .toList(),
        scoffScore: row['scoff_score'] as int,
        createdAt: row['created_at'] as String,
      );

  final SafetyStatus status;
  final List<SafetyFlag> flags;
  final int scoffScore;
  final String createdAt;
}

class DailyTarget {
  const DailyTarget({
    required this.date,
    required this.kcal,
    required this.proteinG,
    required this.fatG,
    required this.carbG,
  });

  final String date;
  final double kcal;
  final double proteinG;
  final double fatG;
  final double carbG;
}

class NutritionSnapshot {
  const NutritionSnapshot({
    required this.grams,
    required this.kcal,
    required this.proteinG,
    required this.fatG,
    required this.carbG,
  });

  final double grams;
  final double kcal;
  final double proteinG;
  final double fatG;
  final double carbG;
}

class DiaryItem {
  const DiaryItem({
    required this.id,
    this.foodId,
    required this.nameSnapshot,
    required this.grams,
    required this.kcalSnapshot,
    required this.proteinSnapshot,
    required this.fatSnapshot,
    required this.carbSnapshot,
    required this.createdAt,
  });

  factory DiaryItem.fromRow(Map<String, Object?> row) => DiaryItem(
        id: row['id'] as int,
        foodId: row['food_id'] as int?,
        nameSnapshot: row['name_snapshot'] as String,
        grams: (row['grams'] as num).toDouble(),
        kcalSnapshot: (row['kcal_snapshot'] as num).toDouble(),
        proteinSnapshot: (row['protein_snapshot'] as num).toDouble(),
        fatSnapshot: (row['fat_snapshot'] as num).toDouble(),
        carbSnapshot: (row['carb_snapshot'] as num).toDouble(),
        createdAt: row['created_at'] as String,
      );

  final int id;
  final int? foodId;
  final String nameSnapshot;
  final double grams;
  final double kcalSnapshot;
  final double proteinSnapshot;
  final double fatSnapshot;
  final double carbSnapshot;
  final String createdAt;

  NutritionSnapshot get snapshot => NutritionSnapshot(
        grams: grams,
        kcal: kcalSnapshot,
        proteinG: proteinSnapshot,
        fatG: fatSnapshot,
        carbG: carbSnapshot,
      );
}

class DiaryMeal {
  const DiaryMeal({required this.mealType, required this.items, required this.totals});

  final MealType mealType;
  final List<DiaryItem> items;
  final Totals totals;
}

class Activity {
  const Activity({required this.code, required this.name, required this.met});

  final String code;
  final String name;
  final double met;
}

class ActivityLog {
  const ActivityLog({
    required this.id,
    required this.activityCode,
    required this.name,
    required this.minutes,
    required this.met,
    required this.kcalEst,
    required this.date,
    required this.createdAt,
  });

  factory ActivityLog.fromRow(Map<String, Object?> row) => ActivityLog(
        id: row['id'] as int,
        activityCode: row['activity_code'] as String,
        name: row['name_snapshot'] as String,
        minutes: row['minutes'] as int,
        met: (row['met'] as num).toDouble(),
        kcalEst: (row['kcal_est'] as num).toDouble(),
        date: row['date'] as String,
        createdAt: row['created_at'] as String,
      );

  final int id;
  final String activityCode;
  final String name;
  final int minutes;
  final double met;
  final double kcalEst;
  final String date;
  final String createdAt;
}

class WeightLog {
  const WeightLog({required this.date, required this.weightKg});

  final String date;
  final double weightKg;
}

class ReminderSetting {
  const ReminderSetting({required this.kind, required this.time, required this.enabled});

  final ReminderKind kind;
  final String time;
  final bool enabled;

  ReminderSetting copyWith({String? time, bool? enabled}) =>
      ReminderSetting(kind: kind, time: time ?? this.time, enabled: enabled ?? this.enabled);
}

class CustomReminder {
  const CustomReminder({required this.id, required this.label, required this.time, required this.enabled});

  final int id;
  final String label;
  final String time;
  final bool enabled;

  int get notificationId => 200 + id;

  CustomReminder copyWith({String? label, String? time, bool? enabled}) => CustomReminder(
        id: id,
        label: label ?? this.label,
        time: time ?? this.time,
        enabled: enabled ?? this.enabled,
      );
}

class Recommendation {
  const Recommendation({
    required this.foodId,
    required this.name,
    required this.portionLabel,
    required this.grams,
    required this.kcal,
    required this.proteinG,
    required this.fiberG,
    required this.score,
    required this.reason,
  });

  final int foodId;
  final String name;
  final String portionLabel;
  final double grams;
  final double kcal;
  final double proteinG;
  final double fiberG;
  final double score;
  final String reason;
}

class RecommendationResult {
  const RecommendationResult({
    required this.status,
    required this.message,
    required this.recommendations,
  });

  final String status;
  final String message;
  final List<Recommendation> recommendations;
}

class CustomFoodInput {
  const CustomFoodInput({
    required this.name,
    required this.kcal100g,
    required this.protein100g,
    required this.fat100g,
    required this.carb100g,
    this.fiber100g,
    this.sugar100g,
    this.sodiumMg100g,
    this.portions = const [],
  });

  final String name;
  final double kcal100g;
  final double protein100g;
  final double fat100g;
  final double carb100g;
  final double? fiber100g;
  final double? sugar100g;
  final double? sodiumMg100g;
  final List<FoodPortion> portions;
}

List<String> decodeList(String raw) {
  if (raw.trim().isEmpty) return const [];
  return raw.split('|').where((part) => part.isNotEmpty).toList();
}
