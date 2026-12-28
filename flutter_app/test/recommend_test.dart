import 'package:flutter_test/flutter_test.dart';
import 'package:seimbangku/core/models.dart';
import 'package:seimbangku/core/recommend.dart';

Food food(
  int id,
  String name, {
  double kcal100g = 200,
  double protein100g = 10,
  double? fiber100g = 2,
  double? sugar100g = 2,
  double? sodiumMg100g = 100,
  List<String> tags = const [],
  List<FoodPortion>? portions,
}) =>
    Food(
      id: id,
      name: name,
      kcal100g: kcal100g,
      protein100g: protein100g,
      fat100g: 5,
      carb100g: 20,
      fiber100g: fiber100g,
      sugar100g: sugar100g,
      sodiumMg100g: sodiumMg100g,
      tags: tags,
      source: 'test',
      sourceRef: 'fixture palsu',
      portions: portions ?? [FoodPortion(id: id, label: '1 porsi', grams: 100)],
    );

const filters = RecommendationFilters(meal: MealType.lunch);

void main() {
  group('filterFoods', () {
    test('membuang tag alergi dan pantangan', () {
      final foods = [
        food(1, 'A', tags: ['mengandung-kacang']),
        food(2, 'B', tags: ['aman']),
      ];
      final result = filterFoods(foods, const RecommendationFilters(meal: MealType.lunch, excludeTags: ['mengandung-kacang']));
      expect(result.map((item) => item.id), [2]);
    });

    test('menyaring vegetarian bila diminta', () {
      final foods = [
        food(1, 'A', tags: ['vegetarian']),
        food(2, 'B'),
      ];
      final result = filterFoods(foods, const RecommendationFilters(meal: MealType.lunch, diet: 'vegetarian'));
      expect(result.map((item) => item.id), [1]);
    });

    test('mengikuti tag waktu makan tanpa membuang makanan tanpa tag', () {
      final foods = [
        food(1, 'Sarapan', tags: ['sarapan']),
        food(2, 'Malam', tags: ['makan-malam']),
        food(3, 'Bebas', tags: ['tinggi-protein']),
      ];
      final result = filterFoods(foods, const RecommendationFilters(meal: MealType.breakfast));
      expect(result.map((item) => item.id), [1, 3]);
    });
  });

  group('recommendFoods', () {
    test('memberi pesan khusus saat sisa di bawah 100 kkal', () {
      final result = recommendFoods(
        foods: [food(1, 'A')],
        filters: filters,
        remainingKcal: 80,
        remainingProteinG: 20,
        eatenToday: const {},
      );
      expect(result.status, 'near-target');
      expect(result.recommendations, isEmpty);
      expect(result.message, contains('hampir pas'));

      final over = recommendFoods(
        foods: [food(1, 'A')],
        filters: filters,
        remainingKcal: -50,
        remainingProteinG: 20,
        eatenToday: const {},
      );
      expect(over.status, 'near-target');
      expect(over.message, contains('lewat'));
    });

    test('mengembalikan no-match bila semua porsi terlalu besar', () {
      final result = recommendFoods(
        foods: [
          food(1, 'Besar', kcal100g: 900, portions: const [FoodPortion(id: 1, label: '1 piring', grams: 500)]),
        ],
        filters: filters,
        remainingKcal: 400,
        remainingProteinG: 20,
        eatenToday: const {},
      );
      expect(result.status, 'no-match');
      expect(result.recommendations, isEmpty);
    });

    test('mengurutkan skor, membatasi jumlah, dan tidak menduplikasi makanan', () {
      final result = recommendFoods(
        foods: [
          food(1, 'Protein', protein100g: 30, portions: const [
            FoodPortion(id: 11, label: '1 potong', grams: 100),
            FoodPortion(id: 12, label: '2 potong', grams: 200),
          ]),
          food(2, 'Serat', fiber100g: 12),
          food(3, 'Biasa'),
        ],
        filters: filters,
        remainingKcal: 500,
        remainingProteinG: 30,
        eatenToday: const {3},
        config: const RecommendationConfig(limit: 2),
      );
      expect(result.status, 'ok');
      expect(result.recommendations, hasLength(2));
      expect(result.recommendations.map((item) => item.foodId).toSet(), hasLength(2));
      expect(result.recommendations.first.foodId, 1);
      expect(result.recommendations.first.reason, isNotEmpty);
    });

    test('bobot protein dapat diubah lewat konfigurasi', () {
      const config = RecommendationConfig(
        closenessWeight: 0,
        proteinWeight: 1,
        fiberWeight: 0,
        varietyWeight: 0,
        sugarMaxPenalty: 0,
        sodiumMaxPenalty: 0,
      );
      final result = recommendFoods(
        foods: [food(1, 'Rendah', protein100g: 2), food(2, 'Tinggi', protein100g: 30)],
        filters: filters,
        remainingKcal: 500,
        remainingProteinG: 40,
        eatenToday: const {},
        config: config,
      );
      expect(result.recommendations.first.foodId, 2);
    });

    test('porsi bawaan 100 g dipakai bila makanan tidak punya porsi', () {
      final result = recommendFoods(
        foods: [food(1, 'Tanpa porsi', portions: const [])],
        filters: filters,
        remainingKcal: 200,
        remainingProteinG: 20,
        eatenToday: const {},
      );
      expect(result.recommendations.single.portionLabel, '100 g (1x)');
      expect(result.recommendations.single.kcal, 200);
    });
  });

  group('applySaranFilter', () {
    const items = [
      Recommendation(foodId: 1, name: 'A', portionLabel: '1', grams: 100, kcal: 400, proteinG: 30, fiberG: 1, score: 0.8, reason: '.'),
      Recommendation(foodId: 2, name: 'B', portionLabel: '1', grams: 100, kcal: 200, proteinG: 5, fiberG: 1, score: 0.7, reason: '.'),
      Recommendation(foodId: 3, name: 'C', portionLabel: '1', grams: 100, kcal: 300, proteinG: 20, fiberG: 1, score: 0.6, reason: '.'),
    ];

    test('protein mengurutkan protein terbesar', () {
      expect(applySaranFilter(items, SaranFilter.protein).map((item) => item.foodId), [1, 3, 2]);
    });

    test('ringan mengambil <= 350 kkal, urut kalori naik', () {
      expect(applySaranFilter(items, SaranFilter.light).map((item) => item.foodId), [2, 3]);
    });

    test('semua tidak mengubah urutan', () {
      expect(applySaranFilter(items, SaranFilter.all).map((item) => item.foodId), [1, 2, 3]);
    });
  });
}
