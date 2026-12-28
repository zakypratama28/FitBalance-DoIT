import 'dart:math' as math;

import 'models.dart';

class RecommendationFilters {
  const RecommendationFilters({
    required this.meal,
    this.excludeTags = const [],
    this.diet,
  });

  final MealType meal;
  final List<String> excludeTags;
  final String? diet;
}

class RecommendationConfig {
  const RecommendationConfig({
    this.closenessWeight = 0.4,
    this.proteinWeight = 0.3,
    this.fiberWeight = 0.2,
    this.varietyWeight = 0.1,
    this.fiberReferenceG = 5,
    this.sugarThresholdPer100g = 10,
    this.sugarRangePer100g = 20,
    this.sugarMaxPenalty = 0.15,
    this.sodiumThresholdMgPer100g = 600,
    this.sodiumRangeMgPer100g = 600,
    this.sodiumMaxPenalty = 0.15,
    this.portionMultipliers = const [0.5, 1, 1.5],
    this.limit = 5,
    this.nearTargetKcal = 100,
  });

  final double closenessWeight;
  final double proteinWeight;
  final double fiberWeight;
  final double varietyWeight;
  final double fiberReferenceG;
  final double sugarThresholdPer100g;
  final double sugarRangePer100g;
  final double sugarMaxPenalty;
  final double sodiumThresholdMgPer100g;
  final double sodiumRangeMgPer100g;
  final double sodiumMaxPenalty;
  final List<double> portionMultipliers;
  final int limit;
  final double nearTargetKcal;
}

const kDefaultRecommendationConfig = RecommendationConfig();

const List<String> _allMealTags = ['sarapan', 'makan-siang', 'camilan', 'makan-malam'];

double _clamp(double value, [double min = 0, double max = 1]) => math.min(math.max(value, min), max);

List<Food> filterFoods(List<Food> foods, RecommendationFilters filters) {
  final excluded = filters.excludeTags.map((tag) => tag.trim().toLowerCase()).toSet();
  final wantedMealTag = filters.meal.tag;

  return foods.where((food) {
    final tags = food.tags.map((tag) => tag.toLowerCase()).toSet();
    if (excluded.any(tags.contains)) return false;
    if (filters.diet != null && !tags.contains(filters.diet)) return false;
    final mealTags = tags.where(_allMealTags.contains);
    return mealTags.isEmpty || mealTags.contains(wantedMealTag);
  }).toList();
}

String _buildReason({
  required double closeness,
  required double proteinScore,
  required double fiberScore,
  required bool varied,
}) {
  final parts = <String>[];
  if (closeness >= 0.75) {
    parts.add('paling dekat dengan sisa kalorimu');
  } else if (closeness >= 0.5) {
    parts.add('cukup mengisi sisa kalori');
  }
  if (proteinScore >= 0.6) parts.add('proteinnya tinggi');
  if (fiberScore >= 0.6) parts.add('seratnya banyak');
  if (varied) parts.add('belum kamu makan hari ini');
  if (parts.isEmpty) parts.add('pilihan yang tersedia hari ini');

  final sentence = parts.take(2).join(' dan ');
  return '${sentence[0].toUpperCase()}${sentence.substring(1)}.';
}

String _multiplierLabel(double value) {
  final rounded = value == value.roundToDouble() ? value.toStringAsFixed(0) : value.toString();
  return '${rounded}x';
}

Recommendation scoreCandidate(
  Food food,
  String portionLabel,
  double grams, {
  required double remainingKcal,
  required double remainingProteinG,
  required Set<int> eatenToday,
  RecommendationConfig config = kDefaultRecommendationConfig,
}) {
  final factor = grams / 100;
  final kcal = food.kcal100g * factor;
  final proteinG = food.protein100g * factor;
  final fiberG = (food.fiber100g ?? 0) * factor;
  final sugar100g = food.sugar100g ?? 0;
  final sodiumMg100g = food.sodiumMg100g ?? 0;

  final closeness = _clamp(1 - (remainingKcal - kcal).abs() / remainingKcal);
  final proteinScore = remainingProteinG > 0 ? _clamp(proteinG / remainingProteinG) : 0.0;
  final fiberScore = _clamp(fiberG / config.fiberReferenceG);
  final varied = !eatenToday.contains(food.id);

  final sugarPenalty =
      _clamp((sugar100g - config.sugarThresholdPer100g) / config.sugarRangePer100g) * config.sugarMaxPenalty;
  final sodiumPenalty = _clamp((sodiumMg100g - config.sodiumThresholdMgPer100g) / config.sodiumRangeMgPer100g) *
      config.sodiumMaxPenalty;

  final score = _clamp(config.closenessWeight * closeness +
      config.proteinWeight * proteinScore +
      config.fiberWeight * fiberScore +
      config.varietyWeight * (varied ? 1 : 0) -
      sugarPenalty -
      sodiumPenalty);

  return Recommendation(
    foodId: food.id,
    name: food.name,
    portionLabel: portionLabel,
    grams: grams,
    kcal: kcal,
    proteinG: proteinG,
    fiberG: fiberG,
    score: score,
    reason: _buildReason(
      closeness: closeness,
      proteinScore: proteinScore,
      fiberScore: fiberScore,
      varied: varied,
    ),
  );
}

RecommendationResult recommendFoods({
  required List<Food> foods,
  required RecommendationFilters filters,
  required double remainingKcal,
  required double remainingProteinG,
  required Set<int> eatenToday,
  RecommendationConfig config = kDefaultRecommendationConfig,
}) {
  if (remainingKcal < config.nearTargetKcal) {
    return RecommendationResult(
      status: 'near-target',
      message: remainingKcal <= 0
          ? 'Targetmu sudah lewat hari ini. Kalau masih lapar, pilih porsi ringan; tidak perlu melewatkan makan.'
          : 'Targetmu sudah hampir pas. Kalau masih lapar, pilih porsi ringan.',
      recommendations: const [],
    );
  }

  final eligible = filterFoods(foods, filters);
  final bestByFood = <int, Recommendation>{};

  for (final food in eligible) {
    final portions = food.portions.isNotEmpty
        ? food.portions
        : const [FoodPortion(label: '100 g', grams: 100)];

    for (final portion in portions) {
      for (final multiplier in config.portionMultipliers) {
        final grams = portion.grams * multiplier;
        final kcal = food.kcal100g * grams / 100;
        if (kcal > remainingKcal || kcal <= 0) continue;

        final candidate = scoreCandidate(
          food,
          '${portion.label} (${_multiplierLabel(multiplier)})',
          grams,
          remainingKcal: remainingKcal,
          remainingProteinG: remainingProteinG,
          eatenToday: eatenToday,
          config: config,
        );

        final current = bestByFood[food.id];
        if (current == null || candidate.score > current.score) {
          bestByFood[food.id] = candidate;
        }
      }
    }
  }

  final recommendations = bestByFood.values.toList()
    ..sort((a, b) {
      final byScore = b.score.compareTo(a.score);
      if (byScore != 0) return byScore;
      return a.foodId.compareTo(b.foodId);
    });

  final limited = recommendations.take(config.limit).toList();
  if (limited.isEmpty) {
    return const RecommendationResult(
      status: 'no-match',
      message:
          'Belum ada pilihan yang cocok dengan sisa kalori dan filtermu. Coba atur porsi makanan yang sudah ada.',
      recommendations: [],
    );
  }

  return RecommendationResult(
    status: 'ok',
    message: 'Ini pilihan yang paling pas dengan sisa kalorimu.',
    recommendations: limited,
  );
}

List<Recommendation> applySaranFilter(List<Recommendation> items, SaranFilter filter) {
  switch (filter) {
    case SaranFilter.all:
      return items;
    case SaranFilter.protein:
      return [...items]..sort((a, b) => b.proteinG.compareTo(a.proteinG));
    case SaranFilter.light:
      final light = items.where((item) => item.kcal <= 350).toList()
        ..sort((a, b) => a.kcal.compareTo(b.kcal));
      if (light.isNotEmpty) return light;
      final fallback = items.take(3).toList()..sort((a, b) => a.kcal.compareTo(b.kcal));
      return fallback;
  }
}
