import 'package:flutter_test/flutter_test.dart';
import 'package:seimbangku/core/engine.dart';
import 'package:seimbangku/core/models.dart';
import 'package:seimbangku/core/safety.dart';
import 'package:seimbangku/data/database.dart';
import 'package:seimbangku/data/seed.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

/// Fixture tes, BUKAN data gizi asli.
SeedData testSeed() => const SeedData(
      foods: [
        SeedFood(
          slug: 'uji-nasi',
          name: 'Nasi Uji',
          aliases: ['nasi', 'rice'],
          kcal100g: 130,
          protein100g: 2.7,
          fat100g: 0.3,
          carb100g: 28.17,
          fiber100g: 0.4,
          sugar100g: 0.1,
          sodiumMg100g: 1,
          tags: ['makan-siang', 'makan-malam', 'pokok'],
          source: 'test',
          sourceRef: 'fixture palsu',
        ),
        SeedFood(
          slug: 'uji-tempe',
          name: 'Tempe Uji',
          aliases: ['tempeh', 'tempe'],
          kcal100g: 192,
          protein100g: 20.29,
          fat100g: 10.8,
          carb100g: 7.64,
          sodiumMg100g: 9,
          tags: ['makan-siang', 'makan-malam', 'vegetarian'],
          source: 'test',
          sourceRef: 'fixture palsu',
        ),
        SeedFood(
          slug: 'uji-pisang',
          name: 'Pisang Uji',
          aliases: ['banana', 'pisang'],
          kcal100g: 89,
          protein100g: 1.09,
          fat100g: 0.33,
          carb100g: 22.84,
          fiber100g: 2.6,
          sugar100g: 12.23,
          sodiumMg100g: 1,
          tags: ['sarapan', 'camilan', 'vegetarian'],
          source: 'test',
          sourceRef: 'fixture palsu',
        ),
      ],
      portions: [
        SeedPortion(foodSlug: 'uji-nasi', label: '1 centong', grams: 100),
        SeedPortion(foodSlug: 'uji-nasi', label: '1 piring', grams: 200),
        SeedPortion(foodSlug: 'uji-tempe', label: '2 potong', grams: 60),
        SeedPortion(foodSlug: 'uji-pisang', label: '1 buah', grams: 100),
      ],
      activities: [
        SeedActivity(code: '17190', name: 'Jalan uji', met: 3.8),
        SeedActivity(code: '12020', name: 'Jogging uji', met: 7.5),
        SeedActivity(code: '02054', name: 'Beban uji', met: 3.5),
      ],
    );

Profile eligibleProfile(int userId, {double weightKg = 70, Goal goal = Goal.lose}) => Profile(
      userId: userId,
      birthDate: '2001-06-15',
      timezone: 'Asia/Jakarta',
      sex: Sex.male,
      heightCm: 170,
      weightKg: weightKg,
      activityLevel: ActivityLevel.light,
      goal: goal,
      targetWeightKg: null,
      updatedAt: '2026-12-12T00:00:00.000Z',
    );

SafetyResult eligibleScreening() => evaluateScreening(
      const ScreeningInput(
        age: 25,
        bmi: 24.2,
        pregnantOrBreastfeeding: false,
        medicalCondition: false,
        scoffAnswers: [false, false, false, false, false],
      ),
    );

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() {
    sqfliteFfiInit();
  });

  late AppDatabase db;

  setUp(() async {
    db = await AppDatabase.open(path: inMemoryDatabasePath, factory: databaseFactoryFfiNoIsolate, seed: testSeed());
  });

  tearDown(() async {
    await db.close();
  });

  Future<UserAccount> newUser(String name) => db.getOrCreateLocalUser(
        serverUserId: 'server-$name',
        name: name,
        email: '${name.toLowerCase()}@example.test',
      );

  Future<UserAccount> onboarded(String name, {double weightKg = 70}) async {
    final user = await newUser(name);
    await db.completeOnboarding(
      userId: user.id,
      profile: eligibleProfile(user.id, weightKg: weightKg),
      screening: eligibleScreening(),
      consent: true,
    );
    return user;
  }

  group('seed dan makanan', () {
    test('seed masuk sekali dengan porsi dan aktivitas', () async {
      final user = await newUser('Sari');
      final foods = await db.searchFoods(user.id, '');
      expect(foods.map((food) => food.name), ['Nasi Uji', 'Pisang Uji', 'Tempe Uji']);
      expect(foods.first.portions.map((portion) => portion.label), ['1 centong', '1 piring']);
      expect(foods.first.source, 'test');
      expect(foods.first.sourceRef, 'fixture palsu');

      expect(await db.searchFoods(user.id, 'TEMPHEH'), isEmpty);
      expect((await db.searchFoods(user.id, 'tempeh')).single.slug, 'uji-tempe');
      expect((await db.searchFoods(user.id, 'Nasi')).single.slug, 'uji-nasi');

      final activities = await db.getActivities();
      expect(activities.map((activity) => activity.code).toSet(), {'17190', '12020', '02054'});
    });

    test('makanan kustom hanya terlihat oleh pemiliknya', () async {
      final sari = await newUser('Sari');
      final budi = await newUser('Budi');
      final custom = await db.createCustomFood(
        sari.id,
        const CustomFoodInput(
          name: 'Resep Sari',
          kcal100g: 150,
          protein100g: 8,
          fat100g: 5,
          carb100g: 18,
          fiber100g: 2,
          portions: [FoodPortion(label: '1 mangkuk', grams: 250)],
        ),
      );
      expect(custom.source, 'user');
      expect(custom.sourceRef, 'input pengguna');
      expect(custom.verified, isFalse);
      expect(custom.ownerId, sari.id);
      expect(custom.portions.single.grams, 250);

      expect((await db.searchFoods(sari.id, 'resep')).single.name, 'Resep Sari');
      expect(await db.searchFoods(budi.id, 'resep'), isEmpty);
      expect((await db.searchFoods(budi.id, '')).any((food) => food.name == 'Resep Sari'), isFalse);
      expect(await db.getFoodWithPortions(budi.id, custom.id), isNull);
      expect(await db.getFoodWithPortions(sari.id, custom.id), isNotNull);

      await expectLater(
        db.createCustomFood(
          sari.id,
          const CustomFoodInput(name: ' ', kcal100g: 150, protein100g: 8, fat100g: 5, carb100g: 18),
        ),
        throwsArgumentError,
      );
    });
  });

  group('persetujuan, skrining, profil, dan target', () {
    test('onboarding wajib persetujuan dan menyimpan skrining', () async {
      final user = await newUser('Sari');
      await expectLater(
        db.completeOnboarding(
          userId: user.id,
          profile: eligibleProfile(user.id),
          screening: eligibleScreening(),
          consent: false,
        ),
        throwsArgumentError,
      );
      expect(await db.getProfile(user.id), isNull);
      expect(await db.hasActiveConsent(user.id), isFalse);

      await db.completeOnboarding(
        userId: user.id,
        profile: eligibleProfile(user.id),
        screening: eligibleScreening(),
        consent: true,
      );
      expect(await db.hasActiveConsent(user.id), isTrue);
      final context = await db.getProfileContext(user.id, now: DateTime(2026, 12, 12));
      expect(context.screening!.status, SafetyStatus.eligible);
      expect(context.screening!.scoffScore, 0);
      expect(context.plan!.targetKcal, closeTo(1758.4375, 0.001));

      await db.revokeConsent(user.id);
      final revoked = await db.getProfileContext(user.id);
      expect(revoked.consent, isFalse);
      expect(revoked.plan, isNull);

      await db.grantConsent(user.id);
      final granted = await db.getProfileContext(user.id);
      expect(granted.consent, isTrue);
      expect(granted.plan, isNotNull);
    });

    test('skrining hide-numbers menyimpan status dan plan null', () async {
      final user = await newUser('Sari');
      final screening = evaluateScreening(
        const ScreeningInput(
          age: 25,
          bmi: 24.2,
          pregnantOrBreastfeeding: false,
          medicalCondition: false,
          scoffAnswers: [true, true, false, false, false],
        ),
      );
      await db.completeOnboarding(
        userId: user.id,
        profile: eligibleProfile(user.id),
        screening: screening,
        consent: true,
      );
      final context = await db.getProfileContext(user.id);
      expect(context.screening!.status, SafetyStatus.hideNumbers);
      expect(context.screening!.flags, [SafetyFlag.eatingDisorderRisk]);
      expect(context.screening!.scoffScore, 2);
      expect(context.plan, isNull);
      expect(await db.getOrCreateDailyTarget(user.id, '2026-12-28'), isNull);
    });

    test('target harian dibulatkan dan tidak berubah untuk tanggal yang sama', () async {
      final user = await onboarded('Sari');
      const date = '2026-12-28';
      final target = await db.getOrCreateDailyTarget(user.id, date, now: DateTime(2026, 12, 12));
      expect(target, isNotNull);
      expect(target!.kcal, 1758);
      expect(target.proteinG, 88);
      expect(target.fatG, 59);
      expect(target.carbG, 220);

      await db.saveProfile(eligibleProfile(user.id, weightKg: 90));
      final sameDay = await db.getOrCreateDailyTarget(user.id, date, now: DateTime(2026, 12, 12));
      expect(sameDay!.kcal, 1758);

      final nextDay = await db.getOrCreateDailyTarget(user.id, '2026-12-29', now: DateTime(2026, 12, 12));
      expect(nextDay!.kcal, greaterThan(1758));
      await expectLater(
        db.getOrCreateDailyTarget(user.id, '28-12-2026', now: DateTime(2026, 12, 12)),
        throwsArgumentError,
      );
    });
  });

  group('diary', () {
    test('menyimpan snapshot gizi, menggabungkan item per waktu makan', () async {
      final user = await onboarded('Sari');
      final foods = await db.searchFoods(user.id, '');
      final nasi = foods.firstWhere((food) => food.slug == 'uji-nasi');
      final tempe = foods.firstWhere((food) => food.slug == 'uji-tempe');

      final item = await db.addDiaryItem(
        userId: user.id,
        date: '2026-12-28',
        mealType: MealType.lunch,
        foodId: nasi.id,
        grams: 150,
      );
      expect(item!.kcalSnapshot, closeTo(195, 0.001));
      expect(item.proteinSnapshot, closeTo(4.05, 0.001));
      expect(item.fatSnapshot, closeTo(0.45, 0.001));
      expect(item.carbSnapshot, closeTo(42.255, 0.001));

      await db.addDiaryItem(
        userId: user.id,
        date: '2026-12-28',
        mealType: MealType.lunch,
        foodId: tempe.id,
        grams: 60,
      );

      final meals = await db.getDiary(user.id, '2026-12-28');
      expect(meals.map((meal) => meal.mealType), MealType.values);
      final lunch = meals.firstWhere((meal) => meal.mealType == MealType.lunch);
      expect(lunch.items, hasLength(2));
      expect(lunch.items.map((entry) => entry.foodId), [nasi.id, tempe.id]);
      expect(lunch.items.first.nameSnapshot, 'Nasi Uji');
      expect(lunch.totals.kcal, closeTo(195 + 115.2, 0.001));
      expect(meals.firstWhere((meal) => meal.mealType == MealType.dinner).items, isEmpty);
      expect(sumMeals(meals).kcal, closeTo(310.2, 0.001));

      await expectLater(
        db.addDiaryItem(userId: user.id, date: '2026-12-28', mealType: MealType.lunch, foodId: nasi.id, grams: 0),
        throwsArgumentError,
      );
      final afterInvalid = await db.getDiary(user.id, '2026-12-28');
      expect(afterInvalid.firstWhere((meal) => meal.mealType == MealType.lunch).items, hasLength(2));
    });

    test('pengguna lain tidak bisa mencatat makanan kustom milik orang lain', () async {
      final sari = await onboarded('Sari');
      final budi = await onboarded('Budi');
      final custom = await db.createCustomFood(
        sari.id,
        const CustomFoodInput(name: 'Resep Sari', kcal100g: 150, protein100g: 8, fat100g: 5, carb100g: 18),
      );
      final result = await db.addDiaryItem(
        userId: budi.id,
        date: '2026-12-28',
        mealType: MealType.lunch,
        foodId: custom.id,
        grams: 100,
      );
      expect(result, isNull);
      expect((await db.getDiary(budi.id, '2026-12-28')).every((meal) => meal.items.isEmpty), isTrue);
    });
  });

  group('berat, aktivitas, pengingat', () {
    test('upsert berat mengganti tanggal yang sama', () async {
      final user = await onboarded('Sari');
      await db.upsertWeight(user.id, '2026-12-27', 70);
      await db.upsertWeight(user.id, '2026-12-28', 69.5);
      await db.upsertWeight(user.id, '2026-12-28', 69.2);
      final logs = await db.getWeightLogs(user.id);
      expect(logs, hasLength(2));
      expect(logs.first.date, '2026-12-27');
      expect(logs.last.weightKg, 69.2);
      await expectLater(db.upsertWeight(user.id, '2026-12-28', 29), throwsArgumentError);
    });

    test('ringkasan asupan mingguan hanya menghitung hari tercatat', () async {
      final user = await onboarded('Sari');
      final nasi = (await db.searchFoods(user.id, 'nasi')).single;
      await db.addDiaryItem(userId: user.id, date: '2026-12-27', mealType: MealType.lunch, foodId: nasi.id, grams: 100);
      await db.addDiaryItem(userId: user.id, date: '2026-12-28', mealType: MealType.dinner, foodId: nasi.id, grams: 200);
      await db.addDiaryItem(userId: user.id, date: '2026-12-20', mealType: MealType.lunch, foodId: nasi.id, grams: 500);

      final summary = await db.getWeeklyIntakeSummary(user.id, '2026-12-22', '2026-12-28');
      expect(summary.daysLogged, 2);
      expect(summary.averageKcal, closeTo(195, 0.001));
      final empty = await db.getWeeklyIntakeSummary(user.id, '2026-01-01', '2026-01-07');
      expect(empty.daysLogged, 0);
      expect(empty.averageKcal, 0);
    });

    test('mencatat aktivitas dengan estimasi MET dari berat saat itu', () async {
      final user = await onboarded('Sari');
      final log = await db.addActivityLog(
        userId: user.id,
        activityCode: '12020',
        date: '2026-12-28',
        minutes: 30,
        weightKg: 70,
      );
      expect(log!.name, 'Jogging uji');
      expect(log.kcalEst, closeTo(238.875, 0.001));
      final logs = await db.getActivityLogs(user.id, '2026-12-22', '2026-12-28');
      expect(logs.single.activityCode, '12020');
      expect(await db.getActivityLogs(user.id, '2026-12-01', '2026-12-20'), isEmpty);
      expect(
        await db.addActivityLog(userId: user.id, activityCode: 'tidak-ada', date: '2026-12-28', minutes: 30, weightKg: 70),
        isNull,
      );
      await expectLater(
        db.addActivityLog(userId: user.id, activityCode: '12020', date: '2026-12-28', minutes: 4, weightKg: 70),
        throwsArgumentError,
      );
    });

    test('pengingat default mati dan pengaturan tersimpan per pengguna', () async {
      final sari = await onboarded('Sari');
      final budi = await onboarded('Budi');
      final defaults = await db.getReminders(sari.id);
      expect(defaults.map((reminder) => reminder.kind), ReminderKind.values);
      expect(defaults.every((reminder) => !reminder.enabled), isTrue);
      expect(defaults.map((reminder) => reminder.time), ['07:00', '12:00', '18:30', '06:30']);

      const settings = [
        ReminderSetting(kind: ReminderKind.breakfast, time: '06:30', enabled: true),
        ReminderSetting(kind: ReminderKind.lunch, time: '12:15', enabled: false),
        ReminderSetting(kind: ReminderKind.dinner, time: '19:00', enabled: true),
        ReminderSetting(kind: ReminderKind.weighIn, time: '07:00', enabled: false),
      ];
      await db.saveReminders(sari.id, settings);
      final saved = await db.getReminders(sari.id);
      expect(saved.map((reminder) => reminder.time), ['06:30', '12:15', '19:00', '07:00']);
      expect(saved.map((reminder) => reminder.enabled), [true, false, true, false]);
      expect((await db.getReminders(budi.id)).every((reminder) => !reminder.enabled), isTrue);

      await expectLater(
        db.saveReminders(sari.id, const [ReminderSetting(kind: ReminderKind.breakfast, time: '7:00', enabled: true)]),
        throwsArgumentError,
      );
    });

    test('pengingat pribadi: tambah, ubah, aktif/nonaktif, hapus, terisolasi per pengguna', () async {
      final sari = await onboarded('Sari');
      final budi = await onboarded('Budi');

      final minum = await db.addCustomReminder(userId: sari.id, label: ' Minum air ', time: '09:00');
      expect(minum.label, 'Minum air');
      expect(minum.enabled, isTrue);
      expect(minum.notificationId, 200 + minum.id);

      final list = await db.getCustomReminders(sari.id);
      expect(list, hasLength(1));
      expect(await db.getCustomReminders(budi.id), isEmpty);

      final updated = await db.updateCustomReminder(
        userId: sari.id,
        id: minum.id,
        label: 'Minum air putih',
        time: '10:30',
        enabled: false,
      );
      expect(updated!.label, 'Minum air putih');
      expect(updated.time, '10:30');
      expect(updated.enabled, isFalse);
      expect(await db.getCustomReminders(budi.id), isEmpty);

      expect(
        await db.updateCustomReminder(userId: budi.id, id: minum.id, label: 'Ambil alih'),
        isNull,
      );
      expect(await db.deleteCustomReminder(budi.id, minum.id), isFalse);
      expect(await db.getCustomReminders(sari.id), hasLength(1));

      await expectLater(db.addCustomReminder(userId: sari.id, label: '   ', time: '09:00'), throwsArgumentError);
      await expectLater(db.addCustomReminder(userId: sari.id, label: 'a' * 41, time: '09:00'), throwsArgumentError);
      await expectLater(db.addCustomReminder(userId: sari.id, label: 'Uji', time: '9:00'), throwsArgumentError);

      expect(await db.deleteCustomReminder(sari.id, minum.id), isTrue);
      expect(await db.getCustomReminders(sari.id), isEmpty);
      expect(await db.deleteCustomReminder(sari.id, minum.id), isFalse);
    });
  });

  test('hapus akun menghapus semua data pengguna tanpa menyentuh pengguna lain', () async {
    final sari = await onboarded('Sari');
    final budi = await onboarded('Budi');
    final nasiSari = (await db.searchFoods(sari.id, 'nasi')).single;
    final nasiBudi = (await db.searchFoods(budi.id, 'nasi')).single;
    final customSari = await db.createCustomFood(
      sari.id,
      const CustomFoodInput(name: 'Resep Sari', kcal100g: 150, protein100g: 8, fat100g: 5, carb100g: 18),
    );

    await db.addDiaryItem(userId: sari.id, date: '2026-12-28', mealType: MealType.lunch, foodId: nasiSari.id, grams: 100);
    await db.addDiaryItem(userId: sari.id, date: '2026-12-28', mealType: MealType.dinner, foodId: customSari.id, grams: 100);
    await db.addDiaryItem(userId: budi.id, date: '2026-12-28', mealType: MealType.lunch, foodId: nasiBudi.id, grams: 150);
    await db.upsertWeight(sari.id, '2026-12-28', 68);
    await db.upsertWeight(budi.id, '2026-12-28', 80);
    await db.addActivityLog(userId: sari.id, activityCode: '12020', date: '2026-12-28', minutes: 30, weightKg: 70);
    await db.addActivityLog(userId: budi.id, activityCode: '17190', date: '2026-12-28', minutes: 30, weightKg: 80);
    await db.saveReminders(sari.id, const [
      ReminderSetting(kind: ReminderKind.breakfast, time: '06:00', enabled: true),
    ]);
    await db.saveReminders(budi.id, const [
      ReminderSetting(kind: ReminderKind.dinner, time: '19:30', enabled: true),
    ]);
    await db.addCustomReminder(userId: sari.id, label: 'Pengingat Sari', time: '08:00');
    await db.addCustomReminder(userId: budi.id, label: 'Pengingat Budi', time: '20:00');

    await db.deleteAccount(sari.id);

    expect(await db.getAccountById(sari.id), isNull);
    expect(await db.getAccountById(budi.id), isNotNull);
    expect(await db.getProfile(sari.id), isNull);
    expect(await db.hasActiveConsent(sari.id), isFalse);
    expect(await db.getLatestScreening(sari.id), isNull);
    expect((await db.getDiary(sari.id, '2026-12-28')).every((meal) => meal.items.isEmpty), isTrue);
    expect(await db.getWeightLogs(sari.id), isEmpty);
    expect(await db.getActivityLogs(sari.id, '2026-12-01', '2026-12-31'), isEmpty);
    expect((await db.getReminders(sari.id)).every((reminder) => !reminder.enabled), isTrue);
    expect(await db.getCustomReminders(sari.id), isEmpty);
    expect(await db.searchFoods(budi.id, 'resep'), isEmpty);
    expect(await db.getFoodWithPortions(sari.id, customSari.id), isNull);

    // Data Budi tetap utuh.
    expect((await db.getProfile(budi.id))!.weightKg, 70);
    final budiLunch = (await db.getDiary(budi.id, '2026-12-28')).firstWhere((meal) => meal.mealType == MealType.lunch);
    expect(budiLunch.totals.kcal, closeTo(195, 0.001));
    expect((await db.getWeightLogs(budi.id)).single.weightKg, 80);
    expect((await db.getActivityLogs(budi.id, '2026-12-01', '2026-12-31')).single.activityCode, '17190');
    expect(
      (await db.getReminders(budi.id)).firstWhere((reminder) => reminder.kind == ReminderKind.dinner).time,
      '19:30',
    );
    expect((await db.getCustomReminders(budi.id)).single.label, 'Pengingat Budi');
  });
}
