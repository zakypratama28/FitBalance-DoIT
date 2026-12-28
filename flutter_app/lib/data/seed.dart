import 'package:csv/csv.dart';
import 'package:flutter/services.dart' show rootBundle;

class SeedFood {
  const SeedFood({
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
}

class SeedPortion {
  const SeedPortion({required this.foodSlug, required this.label, required this.grams});

  final String foodSlug;
  final String label;
  final double grams;
}

class SeedActivity {
  const SeedActivity({required this.code, required this.name, required this.met});

  final String code;
  final String name;
  final double met;
}

List<Map<String, String>> _parseCsv(String text) {
  final rows = csv.decode(text).where((row) => row.isNotEmpty).toList();
  if (rows.isEmpty) return const [];
  final headers = rows.first.map((cell) => cell.toString().trim()).toList();
  return rows.skip(1).map((row) {
    final map = <String, String>{};
    for (var i = 0; i < headers.length; i++) {
      map[headers[i]] = i < row.length ? row[i].toString().trim() : '';
    }
    return map;
  }).toList();
}

double _requiredDouble(Map<String, String> row, String key) {
  final value = double.tryParse(row[key] ?? '');
  if (value == null) throw FormatException('Nilai $key tidak valid: ${row[key]}');
  return value;
}

double? _optionalDouble(Map<String, String> row, String key) {
  final raw = row[key] ?? '';
  if (raw.isEmpty) return null;
  final value = double.tryParse(raw);
  if (value == null) throw FormatException('Nilai $key tidak valid: $raw');
  return value;
}

List<String> _splitTags(String raw) =>
    raw.split('|').map((tag) => tag.trim()).where((tag) => tag.isNotEmpty).toList();

class SeedData {
  const SeedData({required this.foods, required this.portions, required this.activities});

  final List<SeedFood> foods;
  final List<SeedPortion> portions;
  final List<SeedActivity> activities;

  factory SeedData.fromCsv({
    required String foodsCsv,
    required String portionsCsv,
    required String activitiesCsv,
  }) {
    final foods = _parseCsv(foodsCsv).map((row) {
      final source = row['source'] ?? '';
      final sourceRef = row['source_ref'] ?? '';
      if (source.isEmpty || sourceRef.isEmpty) {
        throw const FormatException('Setiap makanan wajib punya source dan source_ref');
      }
      return SeedFood(
        slug: row['slug']!,
        name: row['name']!,
        aliases: _splitTags(row['aliases'] ?? ''),
        kcal100g: _requiredDouble(row, 'kcal_100g'),
        protein100g: _requiredDouble(row, 'protein_100g'),
        fat100g: _requiredDouble(row, 'fat_100g'),
        carb100g: _requiredDouble(row, 'carb_100g'),
        fiber100g: _optionalDouble(row, 'fiber_100g'),
        sugar100g: _optionalDouble(row, 'sugar_100g'),
        sodiumMg100g: _optionalDouble(row, 'sodium_mg_100g'),
        tags: _splitTags(row['tags'] ?? ''),
        source: source,
        sourceRef: sourceRef,
      );
    }).toList();

    final slugs = foods.map((food) => food.slug).toSet();
    final portions = _parseCsv(portionsCsv).map((row) {
      final slug = row['food_slug']!;
      if (!slugs.contains(slug)) {
        throw FormatException('Porsi untuk makanan yang tidak dikenal: $slug');
      }
      return SeedPortion(
        foodSlug: slug,
        label: row['label']!,
        grams: _requiredDouble(row, 'grams'),
      );
    }).toList();

    final activities = _parseCsv(activitiesCsv).map((row) {
      final met = _requiredDouble(row, 'met');
      if (met <= 0) throw FormatException('MET tidak valid untuk ${row['code']}');
      return SeedActivity(code: row['code']!, name: row['name']!, met: met);
    }).toList();

    return SeedData(foods: foods, portions: portions, activities: activities);
  }

  static Future<SeedData> load() async {
    final results = await Future.wait([
      rootBundle.loadString('assets/seed/foods.csv'),
      rootBundle.loadString('assets/seed/portions.csv'),
      rootBundle.loadString('assets/seed/activities.csv'),
    ]);
    return SeedData.fromCsv(
      foodsCsv: results[0],
      portionsCsv: results[1],
      activitiesCsv: results[2],
    );
  }
}
