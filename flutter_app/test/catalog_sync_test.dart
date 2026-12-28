import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:seimbangku/core/models.dart';
import 'package:seimbangku/data/database.dart';
import 'package:seimbangku/data/seed.dart';
import 'package:seimbangku/services/catalog_sync.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

/// Fixture tes, BUKAN data gizi asli.
SeedData testSeed() => const SeedData(
      foods: [
        SeedFood(
          slug: 'uji-nasi',
          name: 'Nasi Uji',
          aliases: ['nasi'],
          kcal100g: 130,
          protein100g: 2.7,
          fat100g: 0.3,
          carb100g: 28.17,
          fiber100g: 0.4,
          sugar100g: 0.1,
          sodiumMg100g: 1,
          tags: ['makan-siang', 'pokok'],
          source: 'test',
          sourceRef: 'fixture palsu',
        ),
        SeedFood(
          slug: 'uji-tempe',
          name: 'Tempe Uji',
          aliases: ['tempeh'],
          kcal100g: 192,
          protein100g: 20.29,
          fat100g: 10.8,
          carb100g: 7.64,
          tags: ['makan-siang', 'vegetarian'],
          source: 'test',
          sourceRef: 'fixture palsu',
        ),
        SeedFood(
          slug: 'uji-pisang',
          name: 'Pisang Uji',
          aliases: ['banana'],
          kcal100g: 89,
          protein100g: 1.09,
          fat100g: 0.33,
          carb100g: 22.84,
          fiber100g: 2.6,
          sugar100g: 12.23,
          sodiumMg100g: 1,
          tags: ['sarapan', 'camilan'],
          source: 'test',
          sourceRef: 'fixture palsu',
        ),
      ],
      portions: [
        SeedPortion(foodSlug: 'uji-nasi', label: '1 centong', grams: 100),
        SeedPortion(foodSlug: 'uji-tempe', label: '2 potong', grams: 60),
        SeedPortion(foodSlug: 'uji-pisang', label: '1 buah', grams: 100),
      ],
      activities: [
        SeedActivity(code: '17190', name: 'Jalan uji', met: 3.8),
        SeedActivity(code: '12020', name: 'Jogging uji', met: 7.5),
      ],
    );

http.Response catalogResponse(Object body, {int status = 200}) => http.Response(
      jsonEncode(body),
      status,
      headers: {'content-type': 'application/json; charset=utf-8'},
    );

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() {
    sqfliteFfiInit();
  });

  late AppDatabase db;
  late UserAccount user;

  setUp(() async {
    db = await AppDatabase.open(path: inMemoryDatabasePath, factory: databaseFactoryFfiNoIsolate, seed: testSeed());
    user = await db.getOrCreateLocalUser(serverUserId: 'srv-1', name: 'Sari', email: 'sari@example.com');
  });

  tearDown(() async {
    await db.close();
  });

  test('sinkron katalog memperbarui makanan publik, menambah yang baru, dan menjaga data pengguna', () async {
    final nasiBefore = (await db.searchFoods(user.id, 'nasi')).single;
    final custom = await db.createCustomFood(
      user.id,
      const CustomFoodInput(name: 'Resep Sari', kcal100g: 150, protein100g: 8, fat100g: 5, carb100g: 18),
    );
    await db.addDiaryItem(userId: user.id, date: '2026-12-28', mealType: MealType.lunch, foodId: nasiBefore.id, grams: 100);

    final payload = {
      'foods': [
        {
          'slug': 'uji-nasi',
          'name': 'Nasi Server',
          'aliases': ['nasi server'],
          'kcal100g': 140,
          'protein100g': 3,
          'fat100g': 0.5,
          'carb100g': 30,
          'fiber100g': 1,
          'sugar100g': null,
          'sodiumMg100g': 2,
          'tags': ['pokok'],
          'source': 'usda',
          'sourceRef': 'USDA X',
          'verified': true,
          'portions': [
            {'label': '1 porsi server', 'grams': 200},
          ],
        },
        {
          'slug': 'uji-baru',
          'name': 'Makanan Baru',
          'aliases': ['baru'],
          'kcal100g': 90,
          'protein100g': 4,
          'fat100g': 2,
          'carb100g': 12,
          'fiber100g': null,
          'sugar100g': null,
          'sodiumMg100g': null,
          'tags': ['camilan'],
          'source': 'resep',
          'sourceRef': 'resep-1',
          'verified': false,
          'portions': [
            {'label': '1 potong', 'grams': 80},
          ],
        },
      ],
      'activities': [
        {'code': '12020', 'name': 'Jogging server', 'met': 8.0},
        {'code': '99999', 'name': 'Aktivitas Baru', 'met': 5.0},
      ],
    };

    final sync = CatalogSyncService(
      baseUrl: 'https://api.test',
      client: MockClient((request) async {
        expect(request.url.path, '/api/catalog');
        return catalogResponse(payload);
      }),
    );
    expect(await sync.sync(db), isTrue);

    final names = (await db.searchFoods(user.id, '')).map((food) => food.name).toSet();
    expect(names, containsAll(['Nasi Server', 'Makanan Baru', 'Resep Sari']));
    expect(names, isNot(contains('Tempe Uji')));
    expect(names, isNot(contains('Pisang Uji')));

    final nasiAfter = (await db.searchFoods(user.id, 'nasi')).firstWhere((food) => food.slug == 'uji-nasi');
    expect(nasiAfter.id, nasiBefore.id);
    expect(nasiAfter.kcal100g, 140);
    expect(nasiAfter.sourceRef, 'USDA X');
    expect(nasiAfter.portions.single.label, '1 porsi server');
    expect(nasiAfter.portions.single.grams, 200);

    final baru = (await db.searchFoods(user.id, 'baru')).single;
    expect(baru.verified, isFalse);
    expect(baru.portions.single.grams, 80);

    expect(await db.getFoodWithPortions(user.id, custom.id), isNotNull);

    final diary = await db.getDiary(user.id, '2026-12-28');
    final lunch = diary.firstWhere((meal) => meal.mealType == MealType.lunch);
    expect(lunch.items.single.kcalSnapshot, closeTo(130, 0.001));
    expect(lunch.items.single.nameSnapshot, 'Nasi Uji');

    final activities = await db.getActivities();
    final jogging = activities.firstWhere((activity) => activity.code == '12020');
    expect(jogging.name, 'Jogging server');
    expect(jogging.met, 8.0);
    expect(activities.any((activity) => activity.code == '99999'), isTrue);
    expect(activities.any((activity) => activity.code == '17190'), isTrue);
  });

  test('respons gagal atau rusak tidak mengubah katalog', () async {
    final before = (await db.searchFoods(user.id, '')).map((food) => food.name).toList();

    Future<void> expectUnchanged(CatalogSyncService sync) async {
      expect(await sync.sync(db), isFalse);
      expect((await db.searchFoods(user.id, '')).map((food) => food.name).toList(), before);
    }

    await expectUnchanged(CatalogSyncService(
      baseUrl: 'https://api.test',
      client: MockClient((_) async => http.Response('error', 500)),
    ));
    await expectUnchanged(CatalogSyncService(
      baseUrl: 'https://api.test',
      client: MockClient((_) async => throw http.ClientException('offline')),
    ));
    await expectUnchanged(CatalogSyncService(
      baseUrl: 'https://api.test',
      client: MockClient((_) async => catalogResponse({
            'foods': [
              {
                'slug': 'uji-nasi',
                'name': 'Tanpa Sumber',
                'kcal100g': 100,
                'protein100g': 1,
                'fat100g': 1,
                'carb100g': 1,
                'source': '',
                'sourceRef': '',
                'portions': [],
              },
            ],
            'activities': [],
          })),
    ));
    await expectUnchanged(CatalogSyncService(
      baseUrl: 'https://api.test',
      client: MockClient((_) async => catalogResponse({
            'foods': [
              {
                'slug': 'uji-nasi',
                'name': 'Gizi Negatif',
                'kcal100g': -5,
                'protein100g': 1,
                'fat100g': 1,
                'carb100g': 1,
                'source': 'test',
                'sourceRef': 'x',
                'portions': [],
              },
            ],
            'activities': [],
          })),
    ));
  });
}
