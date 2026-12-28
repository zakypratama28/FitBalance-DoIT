import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

import '../core/engine.dart';
import '../core/models.dart';
import '../core/safety.dart';
import '../core/validation.dart';
import 'seed.dart';

class ProfileContext {
  const ProfileContext({
    required this.profile,
    required this.screening,
    required this.consent,
    required this.plan,
  });

  final Profile? profile;
  final ScreeningRecord? screening;
  final bool consent;
  final Plan? plan;
}

class WeeklyIntakeSummary {
  const WeeklyIntakeSummary({required this.daysLogged, required this.averageKcal});

  final int daysLogged;
  final double averageKcal;
}

class AppDatabase {
  AppDatabase._(this._db);

  final Database _db;

  static const int _schemaVersion = 3;

  static Future<AppDatabase> open({
    String? path,
    SeedData? seed,
    DatabaseFactory? factory,
  }) async {
    final dbFactory = factory ?? databaseFactory;
    final dbPath = path ?? p.join(await getDatabasesPath(), 'seimbangku.db');
    final db = await dbFactory.openDatabase(
      dbPath,
      options: OpenDatabaseOptions(
        version: _schemaVersion,
        onConfigure: (db) async {
          await db.execute('PRAGMA foreign_keys = ON');
        },
        onCreate: _createSchema,
        onUpgrade: _upgradeSchema,
      ),
    );
    final instance = AppDatabase._(db);
    if (seed != null) await instance._seedIfEmpty(seed);
    return instance;
  }

  Future<void> close() => _db.close();

  static Future<void> _createSchema(Database db, int version) async {
    const statements = [
      '''
      CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        server_user_id TEXT,
        name TEXT NOT NULL,
        email TEXT,
        password_hash TEXT NOT NULL DEFAULT '',
        salt TEXT NOT NULL DEFAULT '',
        password_iterations INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )
      ''',
      'CREATE UNIQUE INDEX users_server_user_id_idx ON users(server_user_id)',
      '''
      CREATE TABLE consents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        version TEXT NOT NULL,
        granted_at TEXT NOT NULL,
        revoked_at TEXT
      )
      ''',
      '''
      CREATE TABLE profiles (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        birth_date TEXT NOT NULL,
        timezone TEXT NOT NULL,
        sex TEXT NOT NULL,
        height_cm REAL NOT NULL,
        weight_kg REAL NOT NULL,
        activity_level TEXT NOT NULL,
        goal TEXT NOT NULL,
        target_weight_kg REAL,
        updated_at TEXT NOT NULL
      )
      ''',
      '''
      CREATE TABLE safety_screenings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status TEXT NOT NULL,
        result_flags TEXT NOT NULL,
        scoff_score INTEGER NOT NULL,
        created_at TEXT NOT NULL
      )
      ''',
      '''
      CREATE TABLE daily_targets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        kcal REAL NOT NULL,
        protein_g REAL NOT NULL,
        fat_g REAL NOT NULL,
        carb_g REAL NOT NULL,
        UNIQUE (user_id, date)
      )
      ''',
      '''
      CREATE TABLE foods (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT UNIQUE,
        name TEXT NOT NULL,
        aliases TEXT NOT NULL DEFAULT '',
        kcal_100g REAL NOT NULL,
        protein_100g REAL NOT NULL,
        fat_100g REAL NOT NULL,
        carb_100g REAL NOT NULL,
        fiber_100g REAL,
        sugar_100g REAL,
        sodium_mg_100g REAL,
        tags TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL,
        source_ref TEXT NOT NULL,
        verified INTEGER NOT NULL DEFAULT 0,
        owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE
      )
      ''',
      '''
      CREATE TABLE food_portions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        food_id INTEGER NOT NULL REFERENCES foods(id) ON DELETE CASCADE,
        label TEXT NOT NULL,
        grams REAL NOT NULL
      )
      ''',
      '''
      CREATE TABLE food_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        meal_type TEXT NOT NULL,
        UNIQUE (user_id, date, meal_type)
      )
      ''',
      '''
      CREATE TABLE food_log_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        log_id INTEGER NOT NULL REFERENCES food_logs(id) ON DELETE CASCADE,
        food_id INTEGER REFERENCES foods(id) ON DELETE SET NULL,
        name_snapshot TEXT NOT NULL,
        grams REAL NOT NULL,
        kcal_snapshot REAL NOT NULL,
        protein_snapshot REAL NOT NULL,
        fat_snapshot REAL NOT NULL,
        carb_snapshot REAL NOT NULL,
        created_at TEXT NOT NULL
      )
      ''',
      '''
      CREATE TABLE activities (
        code TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        met REAL NOT NULL
      )
      ''',
      '''
      CREATE TABLE activity_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        activity_code TEXT NOT NULL,
        name_snapshot TEXT NOT NULL,
        minutes INTEGER NOT NULL,
        met REAL NOT NULL,
        kcal_est REAL NOT NULL,
        date TEXT NOT NULL,
        created_at TEXT NOT NULL
      )
      ''',
      '''
      CREATE TABLE weight_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        weight_kg REAL NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE (user_id, date)
      )
      ''',
      '''
      CREATE TABLE reminders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        time TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 0,
        UNIQUE (user_id, kind)
      )
      ''',
      '''
      CREATE TABLE custom_reminders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        label TEXT NOT NULL,
        time TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      )
      ''',
    ];

    for (final statement in statements) {
      await db.execute(statement);
    }
  }

  static Future<void> _upgradeSchema(Database db, int oldVersion, int newVersion) async {
    if (oldVersion < 2) {
      await db.execute('ALTER TABLE users ADD COLUMN server_user_id TEXT');
      await db.execute('ALTER TABLE users ADD COLUMN email TEXT');
      await db.execute('CREATE UNIQUE INDEX IF NOT EXISTS users_server_user_id_idx ON users(server_user_id)');
    }
    if (oldVersion < 3) {
      await db.execute('''
        CREATE TABLE IF NOT EXISTS custom_reminders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          label TEXT NOT NULL,
          time TEXT NOT NULL,
          enabled INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL
        )
      ''');
    }
  }

  static String _nowIso() => DateTime.now().toUtc().toIso8601String();

  Future<void> _seedIfEmpty(SeedData seed) async {
    final seeded = Sqflite.firstIntValue(
          await _db.rawQuery('SELECT COUNT(*) FROM foods WHERE slug IS NOT NULL'),
        ) ??
        0;
    if (seeded > 0 || seed.foods.isEmpty) return;

    await _db.transaction((txn) async {
      final idBySlug = <String, int>{};
      for (final food in seed.foods) {
        final id = await txn.insert('foods', {
          'slug': food.slug,
          'name': food.name,
          'aliases': food.aliases.join('|'),
          'kcal_100g': food.kcal100g,
          'protein_100g': food.protein100g,
          'fat_100g': food.fat100g,
          'carb_100g': food.carb100g,
          'fiber_100g': food.fiber100g,
          'sugar_100g': food.sugar100g,
          'sodium_mg_100g': food.sodiumMg100g,
          'tags': food.tags.join('|'),
          'source': food.source,
          'source_ref': food.sourceRef,
          'verified': 1,
          'owner_id': null,
        });
        idBySlug[food.slug] = id;
      }

      for (final portion in seed.portions) {
        final foodId = idBySlug[portion.foodSlug];
        if (foodId == null) continue;
        await txn.insert('food_portions', {
          'food_id': foodId,
          'label': portion.label,
          'grams': portion.grams,
        });
      }

      for (final activity in seed.activities) {
        await txn.insert('activities', {
          'code': activity.code,
          'name': activity.name,
          'met': activity.met,
        });
      }
    });
  }

  // ---------- Akun ----------

  UserAccount _accountFromRow(Map<String, Object?> row) => UserAccount(
        id: row['id'] as int,
        name: row['name'] as String,
        email: row['email'] as String?,
        serverUserId: row['server_user_id'] as String?,
      );

  Future<UserAccount?> getAccountById(int userId) async {
    final rows = await _db.query('users', where: 'id = ?', whereArgs: [userId], limit: 1);
    return rows.isEmpty ? null : _accountFromRow(rows.first);
  }

  /// Mengaitkan akun server ke wadah data lokal. Akun lokal lama (tanpa
  /// server_user_id) diadopsi pada login pertama agar datanya tidak hilang.
  Future<UserAccount> getOrCreateLocalUser({
    required String serverUserId,
    required String name,
    required String email,
  }) async {
    final trimmedName = name.trim();
    final trimmedEmail = email.trim();
    return _db.transaction((txn) async {
      final existing = await txn.query(
        'users',
        where: 'server_user_id = ?',
        whereArgs: [serverUserId],
        limit: 1,
      );
      if (existing.isNotEmpty) {
        final id = existing.first['id'] as int;
        await txn.update(
          'users',
          {'name': trimmedName, 'email': trimmedEmail},
          where: 'id = ?',
          whereArgs: [id],
        );
        return UserAccount(id: id, name: trimmedName, email: trimmedEmail, serverUserId: serverUserId);
      }

      final legacy = await txn.query(
        'users',
        where: 'server_user_id IS NULL',
        orderBy: 'id ASC',
        limit: 1,
      );
      if (legacy.isNotEmpty) {
        final id = legacy.first['id'] as int;
        await txn.update(
          'users',
          {'server_user_id': serverUserId, 'name': trimmedName, 'email': trimmedEmail},
          where: 'id = ?',
          whereArgs: [id],
        );
        return UserAccount(id: id, name: trimmedName, email: trimmedEmail, serverUserId: serverUserId);
      }

      final id = await txn.insert('users', {
        'server_user_id': serverUserId,
        'name': trimmedName,
        'email': trimmedEmail,
        'password_hash': '',
        'salt': '',
        'password_iterations': 0,
        'created_at': _nowIso(),
      });
      return UserAccount(id: id, name: trimmedName, email: trimmedEmail, serverUserId: serverUserId);
    });
  }

  Future<void> deleteAccount(int userId) async {
    await _db.delete('users', where: 'id = ?', whereArgs: [userId]);
  }

  /// Ganti katalog publik (makanan seed/admin + aktivitas) dengan data server.
  /// Makanan kustom pengguna dan snapshot diary tidak disentuh.
  Future<void> replaceCatalog({
    required List<CatalogFood> foods,
    required List<CatalogActivity> activities,
  }) async {
    await _db.transaction((txn) async {
      final slugs = foods.map((food) => food.slug).toList();
      if (slugs.isEmpty) {
        await txn.delete('foods', where: 'owner_id IS NULL');
      } else {
        final placeholders = List.filled(slugs.length, '?').join(',');
        await txn.delete(
          'foods',
          where: 'owner_id IS NULL AND slug NOT IN ($placeholders)',
          whereArgs: slugs,
        );
      }

      for (final food in foods) {
        final values = {
          'name': food.name,
          'aliases': food.aliases.join('|'),
          'kcal_100g': food.kcal100g,
          'protein_100g': food.protein100g,
          'fat_100g': food.fat100g,
          'carb_100g': food.carb100g,
          'fiber_100g': food.fiber100g,
          'sugar_100g': food.sugar100g,
          'sodium_mg_100g': food.sodiumMg100g,
          'tags': food.tags.join('|'),
          'source': food.source,
          'source_ref': food.sourceRef,
          'verified': food.verified ? 1 : 0,
        };
        final existing = await txn.query(
          'foods',
          columns: ['id'],
          where: 'slug = ? AND owner_id IS NULL',
          whereArgs: [food.slug],
          limit: 1,
        );
        final int foodId;
        if (existing.isNotEmpty) {
          foodId = existing.first['id'] as int;
          await txn.update('foods', values, where: 'id = ?', whereArgs: [foodId]);
          await txn.delete('food_portions', where: 'food_id = ?', whereArgs: [foodId]);
        } else {
          foodId = await txn.insert('foods', {...values, 'slug': food.slug, 'owner_id': null});
        }
        for (final portion in food.portions) {
          await txn.insert('food_portions', {
            'food_id': foodId,
            'label': portion.label,
            'grams': portion.grams,
          });
        }
      }

      for (final activity in activities) {
        await txn.rawInsert(
          '''INSERT INTO activities (code, name, met) VALUES (?, ?, ?)
             ON CONFLICT(code) DO UPDATE SET name = excluded.name, met = excluded.met''',
          [activity.code, activity.name, activity.met],
        );
      }
    });
  }

  // ---------- Persetujuan & profil ----------

  Future<bool> hasActiveConsent(int userId, [String version = kHealthConsentVersion]) async {
    final rows = await _db.query(
      'consents',
      columns: ['id'],
      where: 'user_id = ? AND type = ? AND version = ? AND revoked_at IS NULL',
      whereArgs: [userId, kHealthConsentType, version],
      limit: 1,
    );
    return rows.isNotEmpty;
  }

  Future<void> grantConsent(int userId, {String version = kHealthConsentVersion}) async {
    await _db.insert('consents', {
      'user_id': userId,
      'type': kHealthConsentType,
      'version': version,
      'granted_at': _nowIso(),
    });
  }

  Future<void> revokeConsent(int userId) async {
    await _db.update(
      'consents',
      {'revoked_at': _nowIso()},
      where: 'user_id = ? AND type = ? AND revoked_at IS NULL',
      whereArgs: [userId, kHealthConsentType],
    );
  }

  Future<Profile?> getProfile(int userId) async {
    final rows = await _db.query('profiles', where: 'user_id = ?', whereArgs: [userId], limit: 1);
    return rows.isEmpty ? null : Profile.fromRow(rows.first);
  }

  Future<void> saveProfile(Profile profile) async {
    await _db.insert(
      'profiles',
      profile.toRow(),
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<ScreeningRecord?> getLatestScreening(int userId) async {
    final rows = await _db.query(
      'safety_screenings',
      where: 'user_id = ?',
      whereArgs: [userId],
      orderBy: 'id DESC',
      limit: 1,
    );
    return rows.isEmpty ? null : ScreeningRecord.fromRow(rows.first);
  }

  Future<void> completeOnboarding({
    required int userId,
    required Profile profile,
    required SafetyResult screening,
    required bool consent,
  }) async {
    if (!consent) throw ArgumentError('Persetujuan data kesehatan wajib');
    final now = _nowIso();
    await _db.transaction((txn) async {
      await txn.insert('consents', {
        'user_id': userId,
        'type': kHealthConsentType,
        'version': kHealthConsentVersion,
        'granted_at': now,
      });
      await txn.insert('safety_screenings', {
        'user_id': userId,
        'status': screening.status.name,
        'result_flags': screening.flags.map((flag) => flag.name).join('|'),
        'scoff_score': screening.scoffScore,
        'created_at': now,
      });
      await txn.insert('profiles', profile.toRow(), conflictAlgorithm: ConflictAlgorithm.replace);
    });
  }

  Future<ProfileContext> getProfileContext(int userId, {DateTime? now}) async {
    final profile = await getProfile(userId);
    final screening = await getLatestScreening(userId);
    final consent = await hasActiveConsent(userId);
    final plan = profile != null && consent && screening != null
        ? buildPlan(profile, screening.status, now: now)
        : null;
    return ProfileContext(profile: profile, screening: screening, consent: consent, plan: plan);
  }

  // ---------- Makanan ----------

  Food _foodFromRow(Map<String, Object?> row, List<FoodPortion> portions) => Food(
        id: row['id'] as int,
        slug: row['slug'] as String?,
        name: row['name'] as String,
        aliases: decodeList(row['aliases'] as String? ?? ''),
        kcal100g: (row['kcal_100g'] as num).toDouble(),
        protein100g: (row['protein_100g'] as num).toDouble(),
        fat100g: (row['fat_100g'] as num).toDouble(),
        carb100g: (row['carb_100g'] as num).toDouble(),
        fiber100g: (row['fiber_100g'] as num?)?.toDouble(),
        sugar100g: (row['sugar_100g'] as num?)?.toDouble(),
        sodiumMg100g: (row['sodium_mg_100g'] as num?)?.toDouble(),
        tags: decodeList(row['tags'] as String? ?? ''),
        source: row['source'] as String,
        sourceRef: row['source_ref'] as String,
        verified: (row['verified'] as int) == 1,
        ownerId: row['owner_id'] as int?,
        portions: portions,
      );

  Future<Map<int, List<FoodPortion>>> _portionsForFoodIds(List<int> foodIds) async {
    if (foodIds.isEmpty) return const {};
    final placeholders = List.filled(foodIds.length, '?').join(',');
    final rows = await _db.query(
      'food_portions',
      where: 'food_id IN ($placeholders)',
      whereArgs: foodIds,
      orderBy: 'grams ASC, id ASC',
    );
    final map = <int, List<FoodPortion>>{};
    for (final row in rows) {
      final foodId = row['food_id'] as int;
      map.putIfAbsent(foodId, () => []).add(
            FoodPortion(
              id: row['id'] as int,
              label: row['label'] as String,
              grams: (row['grams'] as num).toDouble(),
            ),
          );
    }
    return map;
  }

  Future<List<Food>> searchFoods(int userId, String query, {int limit = 30}) async {
    final trimmed = query.trim().toLowerCase();
    final cappedLimit = limit.clamp(1, 500);
    final rows = trimmed.isEmpty
        ? await _db.rawQuery(
            'SELECT * FROM foods WHERE owner_id IS NULL OR owner_id = ? ORDER BY name ASC LIMIT ?',
            [userId, cappedLimit],
          )
        : await _db.rawQuery(
            '''SELECT * FROM foods
               WHERE (owner_id IS NULL OR owner_id = ?)
                 AND (lower(name) LIKE ? OR lower(aliases) LIKE ?)
               ORDER BY name ASC LIMIT ?''',
            [userId, '%$trimmed%', '%$trimmed%', cappedLimit],
          );
    final portions = await _portionsForFoodIds(rows.map((row) => row['id'] as int).toList());
    return rows.map((row) => _foodFromRow(row, portions[row['id'] as int] ?? const [])).toList();
  }

  Future<Food?> getFoodWithPortions(int userId, int foodId) async {
    final rows = await _db.rawQuery(
      'SELECT * FROM foods WHERE id = ? AND (owner_id IS NULL OR owner_id = ?) LIMIT 1',
      [foodId, userId],
    );
    if (rows.isEmpty) return null;
    final portions = await _portionsForFoodIds([foodId]);
    return _foodFromRow(rows.first, portions[foodId] ?? const []);
  }

  Future<Food> createCustomFood(int userId, CustomFoodInput input) async {
    final error = validateCustomFood(
      name: input.name,
      kcal100g: input.kcal100g,
      protein100g: input.protein100g,
      fat100g: input.fat100g,
      carb100g: input.carb100g,
      fiber100g: input.fiber100g,
      sugar100g: input.sugar100g,
      sodiumMg100g: input.sodiumMg100g,
    );
    if (error != null) throw ArgumentError(error);

    return _db.transaction((txn) async {
      final foodId = await txn.insert('foods', {
        'slug': null,
        'name': input.name.trim(),
        'aliases': '',
        'kcal_100g': input.kcal100g,
        'protein_100g': input.protein100g,
        'fat_100g': input.fat100g,
        'carb_100g': input.carb100g,
        'fiber_100g': input.fiber100g,
        'sugar_100g': input.sugar100g,
        'sodium_mg_100g': input.sodiumMg100g,
        'tags': '',
        'source': 'user',
        'source_ref': 'input pengguna',
        'verified': 0,
        'owner_id': userId,
      });
      final portions = <FoodPortion>[];
      for (final portion in input.portions) {
        final portionId = await txn.insert('food_portions', {
          'food_id': foodId,
          'label': portion.label.trim(),
          'grams': portion.grams,
        });
        portions.add(FoodPortion(id: portionId, label: portion.label.trim(), grams: portion.grams));
      }
      final rows = await txn.query('foods', where: 'id = ?', whereArgs: [foodId], limit: 1);
      return _foodFromRow(rows.first, portions);
    });
  }

  // ---------- Diary ----------

  Future<List<DiaryMeal>> getDiary(int userId, String date) async {
    if (!isValidIsoDate(date)) throw ArgumentError('Tanggal tidak valid');
    final logs = await _db.query(
      'food_logs',
      where: 'user_id = ? AND date = ?',
      whereArgs: [userId, date],
    );
    final logIds = logs.map((log) => log['id'] as int).toList();
    final items = <Map<String, Object?>>[];
    if (logIds.isNotEmpty) {
      final placeholders = List.filled(logIds.length, '?').join(',');
      items.addAll(
        await _db.query(
          'food_log_items',
          where: 'log_id IN ($placeholders)',
          whereArgs: logIds,
          orderBy: 'created_at ASC, id ASC',
        ),
      );
    }
    final itemsByLog = <int, List<DiaryItem>>{};
    for (final row in items) {
      final logId = row['log_id'] as int;
      itemsByLog.putIfAbsent(logId, () => []).add(DiaryItem.fromRow(row));
    }

    return MealType.values.map((mealType) {
      final matching = logs.where((entry) => entry['meal_type'] == mealType.name);
      final log = matching.isEmpty ? null : matching.first;
      final mealItems = log == null ? <DiaryItem>[] : itemsByLog[log['id'] as int] ?? <DiaryItem>[];
      return DiaryMeal(mealType: mealType, items: mealItems, totals: sumItems(mealItems));
    }).toList();
  }

  Future<DiaryItem?> addDiaryItem({
    required int userId,
    required String date,
    required MealType mealType,
    required int foodId,
    required double grams,
  }) async {
    if (!isValidIsoDate(date)) throw ArgumentError('Tanggal tidak valid');
    if (grams < 0.1 || grams > 5000) throw ArgumentError('Jumlah porsi belum valid');

    return _db.transaction((txn) async {
      final foodRows = await txn.rawQuery(
        'SELECT * FROM foods WHERE id = ? AND (owner_id IS NULL OR owner_id = ?) LIMIT 1',
        [foodId, userId],
      );
      if (foodRows.isEmpty) return null;
      final food = _foodFromRow(foodRows.first, const []);
      final snapshot = snapshotNutrition(food, grams);

      final existingLogs = await txn.query(
        'food_logs',
        columns: ['id'],
        where: 'user_id = ? AND date = ? AND meal_type = ?',
        whereArgs: [userId, date, mealType.name],
        limit: 1,
      );
      final int logId;
      if (existingLogs.isEmpty) {
        logId = await txn.insert('food_logs', {
          'user_id': userId,
          'date': date,
          'meal_type': mealType.name,
        });
      } else {
        logId = existingLogs.first['id'] as int;
      }

      final createdAt = _nowIso();
      final itemId = await txn.insert('food_log_items', {
        'log_id': logId,
        'food_id': food.id,
        'name_snapshot': food.name,
        'grams': snapshot.grams,
        'kcal_snapshot': snapshot.kcal,
        'protein_snapshot': snapshot.proteinG,
        'fat_snapshot': snapshot.fatG,
        'carb_snapshot': snapshot.carbG,
        'created_at': createdAt,
      });

      return DiaryItem(
        id: itemId,
        foodId: food.id,
        nameSnapshot: food.name,
        grams: snapshot.grams,
        kcalSnapshot: snapshot.kcal,
        proteinSnapshot: snapshot.proteinG,
        fatSnapshot: snapshot.fatG,
        carbSnapshot: snapshot.carbG,
        createdAt: createdAt,
      );
    });
  }

  Future<DailyTarget?> getOrCreateDailyTarget(int userId, String date, {DateTime? now}) async {
    if (!isValidIsoDate(date)) throw ArgumentError('Tanggal tidak valid');
    final context = await getProfileContext(userId, now: now);
    final plan = context.plan;
    if (plan == null) return null;

    final existing = await _db.query(
      'daily_targets',
      where: 'user_id = ? AND date = ?',
      whereArgs: [userId, date],
      limit: 1,
    );
    if (existing.isNotEmpty) return _targetFromRow(existing.first);

    await _db.insert(
      'daily_targets',
      {
        'user_id': userId,
        'date': date,
        'kcal': plan.targetKcal.roundToDouble(),
        'protein_g': plan.macros.proteinG.roundToDouble(),
        'fat_g': plan.macros.fatG.roundToDouble(),
        'carb_g': plan.macros.carbG.roundToDouble(),
      },
      conflictAlgorithm: ConflictAlgorithm.ignore,
    );
    final rows = await _db.query(
      'daily_targets',
      where: 'user_id = ? AND date = ?',
      whereArgs: [userId, date],
      limit: 1,
    );
    return rows.isEmpty ? null : _targetFromRow(rows.first);
  }

  DailyTarget _targetFromRow(Map<String, Object?> row) => DailyTarget(
        date: row['date'] as String,
        kcal: (row['kcal'] as num).toDouble(),
        proteinG: (row['protein_g'] as num).toDouble(),
        fatG: (row['fat_g'] as num).toDouble(),
        carbG: (row['carb_g'] as num).toDouble(),
      );

  // ---------- Aktivitas ----------

  Future<List<Activity>> getActivities() async {
    final rows = await _db.query('activities', orderBy: 'name ASC');
    return rows
        .map((row) => Activity(
              code: row['code'] as String,
              name: row['name'] as String,
              met: (row['met'] as num).toDouble(),
            ))
        .toList();
  }

  Future<List<ActivityLog>> getActivityLogs(int userId, String startDate, String endDate) async {
    final rows = await _db.query(
      'activity_logs',
      where: 'user_id = ? AND date >= ? AND date <= ?',
      whereArgs: [userId, startDate, endDate],
      orderBy: 'date ASC, created_at ASC, id ASC',
    );
    return rows.map(ActivityLog.fromRow).toList();
  }

  Future<ActivityLog?> addActivityLog({
    required int userId,
    required String activityCode,
    required String date,
    required int minutes,
    required double weightKg,
  }) async {
    final error = validateActivityMinutes(minutes);
    if (error != null) throw ArgumentError(error);
    if (!isValidIsoDate(date)) throw ArgumentError('Tanggal tidak valid');

    final activityRows = await _db.query(
      'activities',
      where: 'code = ?',
      whereArgs: [activityCode],
      limit: 1,
    );
    if (activityRows.isEmpty) return null;
    final activity = Activity(
      code: activityRows.first['code'] as String,
      name: activityRows.first['name'] as String,
      met: (activityRows.first['met'] as num).toDouble(),
    );
    final kcalEst = estimateActivityKcal(met: activity.met, weightKg: weightKg, minutes: minutes.toDouble());
    final createdAt = _nowIso();
    final id = await _db.insert('activity_logs', {
      'user_id': userId,
      'activity_code': activity.code,
      'name_snapshot': activity.name,
      'minutes': minutes,
      'met': activity.met,
      'kcal_est': kcalEst,
      'date': date,
      'created_at': createdAt,
    });
    return ActivityLog(
      id: id,
      activityCode: activity.code,
      name: activity.name,
      minutes: minutes,
      met: activity.met,
      kcalEst: kcalEst,
      date: date,
      createdAt: createdAt,
    );
  }

  // ---------- Berat badan ----------

  Future<List<WeightLog>> getWeightLogs(int userId) async {
    final rows = await _db.query('weight_logs', where: 'user_id = ?', whereArgs: [userId], orderBy: 'date ASC');
    return rows
        .map((row) => WeightLog(date: row['date'] as String, weightKg: (row['weight_kg'] as num).toDouble()))
        .toList();
  }

  Future<WeightLog> upsertWeight(int userId, String date, double weightKg) async {
    final error = validateWeight(weightKg);
    if (error != null) throw ArgumentError(error);
    if (!isValidIsoDate(date)) throw ArgumentError('Tanggal tidak valid');
    await _db.rawInsert(
      '''INSERT INTO weight_logs (user_id, date, weight_kg, created_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id, date) DO UPDATE SET
           weight_kg = excluded.weight_kg,
           created_at = excluded.created_at''',
      [userId, date, weightKg, _nowIso()],
    );
    return WeightLog(date: date, weightKg: weightKg);
  }

  Future<WeeklyIntakeSummary> getWeeklyIntakeSummary(int userId, String startDate, String endDate) async {
    final rows = await _db.rawQuery(
      '''SELECT l.date AS date, COALESCE(SUM(i.kcal_snapshot), 0) AS kcal
         FROM food_logs l
         INNER JOIN food_log_items i ON i.log_id = l.id
         WHERE l.user_id = ? AND l.date >= ? AND l.date <= ?
         GROUP BY l.date''',
      [userId, startDate, endDate],
    );
    if (rows.isEmpty) return const WeeklyIntakeSummary(daysLogged: 0, averageKcal: 0);
    final total = rows.fold<double>(0, (sum, row) => sum + (row['kcal'] as num).toDouble());
    return WeeklyIntakeSummary(daysLogged: rows.length, averageKcal: total / rows.length);
  }

  // ---------- Pengingat ----------

  Future<List<ReminderSetting>> getReminders(int userId) async {
    final rows = await _db.query('reminders', where: 'user_id = ?', whereArgs: [userId]);
    final byKind = {for (final row in rows) row['kind'] as String: row};
    return ReminderKind.values.map((kind) {
      final row = byKind[kind.name];
      return ReminderSetting(
        kind: kind,
        time: row == null ? kind.defaultTime : row['time'] as String,
        enabled: row != null && (row['enabled'] as int) == 1,
      );
    }).toList();
  }

  Future<void> saveReminders(int userId, List<ReminderSetting> settings) async {
    for (final setting in settings) {
      final error = validateReminderTime(setting.time);
      if (error != null) throw ArgumentError(error);
    }
    await _db.transaction((txn) async {
      for (final setting in settings) {
        await txn.insert(
          'reminders',
          {
            'user_id': userId,
            'kind': setting.kind.name,
            'time': setting.time,
            'enabled': setting.enabled ? 1 : 0,
          },
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }
    });
  }

  CustomReminder _customReminderFromRow(Map<String, Object?> row) => CustomReminder(
        id: row['id'] as int,
        label: row['label'] as String,
        time: row['time'] as String,
        enabled: (row['enabled'] as int) == 1,
      );

  Future<List<CustomReminder>> getCustomReminders(int userId) async {
    final rows = await _db.query(
      'custom_reminders',
      where: 'user_id = ?',
      whereArgs: [userId],
      orderBy: 'created_at ASC, id ASC',
    );
    return rows.map(_customReminderFromRow).toList();
  }

  Future<CustomReminder> addCustomReminder({
    required int userId,
    required String label,
    required String time,
  }) async {
    final labelError = validateReminderLabel(label);
    if (labelError != null) throw ArgumentError(labelError);
    final timeError = validateReminderTime(time);
    if (timeError != null) throw ArgumentError(timeError);
    final trimmed = label.trim();
    final id = await _db.insert('custom_reminders', {
      'user_id': userId,
      'label': trimmed,
      'time': time,
      'enabled': 1,
      'created_at': _nowIso(),
    });
    return CustomReminder(id: id, label: trimmed, time: time, enabled: true);
  }

  Future<CustomReminder?> updateCustomReminder({
    required int userId,
    required int id,
    String? label,
    String? time,
    bool? enabled,
  }) async {
    final rows = await _db.query(
      'custom_reminders',
      where: 'id = ? AND user_id = ?',
      whereArgs: [id, userId],
      limit: 1,
    );
    if (rows.isEmpty) return null;
    final current = _customReminderFromRow(rows.first);

    var nextLabel = current.label;
    if (label != null) {
      final labelError = validateReminderLabel(label);
      if (labelError != null) throw ArgumentError(labelError);
      nextLabel = label.trim();
    }
    var nextTime = current.time;
    if (time != null) {
      final timeError = validateReminderTime(time);
      if (timeError != null) throw ArgumentError(timeError);
      nextTime = time;
    }
    final nextEnabled = enabled ?? current.enabled;

    await _db.update(
      'custom_reminders',
      {'label': nextLabel, 'time': nextTime, 'enabled': nextEnabled ? 1 : 0},
      where: 'id = ? AND user_id = ?',
      whereArgs: [id, userId],
    );
    return CustomReminder(id: id, label: nextLabel, time: nextTime, enabled: nextEnabled);
  }

  Future<bool> deleteCustomReminder(int userId, int id) async {
    final count = await _db.delete(
      'custom_reminders',
      where: 'id = ? AND user_id = ?',
      whereArgs: [id, userId],
    );
    return count > 0;
  }
}
