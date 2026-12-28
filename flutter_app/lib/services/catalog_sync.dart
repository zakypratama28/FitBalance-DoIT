import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config.dart';
import '../core/models.dart';
import '../data/database.dart';

/// Menyinkronkan katalog publik (makanan & aktivitas) dari server saat online.
/// Data kesehatan pengguna tidak pernah dikirim atau diambil di sini.
class CatalogSyncService {
  CatalogSyncService({String baseUrl = kApiBaseUrl, http.Client? client})
      : _baseUrl = baseUrl.replaceAll(RegExp(r'/+$'), ''),
        _client = client ?? http.Client();

  final String _baseUrl;
  final http.Client _client;

  Future<bool> sync(AppDatabase db) async {
    try {
      final response = await _client
          .get(Uri.parse('$_baseUrl/api/catalog'))
          .timeout(const Duration(seconds: 15));
      if (response.statusCode != 200) return false;
      final data = jsonDecode(utf8.decode(response.bodyBytes));
      if (data is! Map<String, dynamic>) return false;
      final foodsRaw = data['foods'];
      final activitiesRaw = data['activities'];
      if (foodsRaw is! List || activitiesRaw is! List) return false;

      final foods = foodsRaw.map((raw) => _parseFood(raw)).toList();
      final activities = activitiesRaw.map((raw) => _parseActivity(raw)).toList();
      final slugs = foods.map((food) => food.slug).toSet();
      if (slugs.length != foods.length) return false;

      await db.replaceCatalog(foods: foods, activities: activities);
      return true;
    } catch (_) {
      return false;
    }
  }

  static String _requiredString(Map<dynamic, dynamic> map, String key) {
    final value = map[key];
    if (value is! String || value.trim().isEmpty) {
      throw FormatException('Field $key tidak valid');
    }
    return value.trim();
  }

  static double _number(Map<dynamic, dynamic> map, String key) {
    final value = map[key];
    if (value is! num || !value.isFinite) throw FormatException('Field $key tidak valid');
    return value.toDouble();
  }

  static double? _optionalNumber(Map<dynamic, dynamic> map, String key) {
    final value = map[key];
    if (value == null) return null;
    if (value is! num || !value.isFinite) throw FormatException('Field $key tidak valid');
    return value.toDouble();
  }

  static List<String> _stringList(Map<dynamic, dynamic> map, String key) {
    final value = map[key];
    if (value == null) return const [];
    if (value is! List) throw FormatException('Field $key tidak valid');
    return value.map((item) {
      if (item is! String) throw FormatException('Field $key tidak valid');
      return item.trim();
    }).where((item) => item.isNotEmpty).toList();
  }

  static CatalogFood _parseFood(dynamic raw) {
    if (raw is! Map) throw const FormatException('Makanan tidak valid');
    final map = Map<String, dynamic>.from(raw);
    final kcal = _number(map, 'kcal100g');
    final protein = _number(map, 'protein100g');
    final fat = _number(map, 'fat100g');
    final carb = _number(map, 'carb100g');
    if (kcal < 0 || protein < 0 || fat < 0 || carb < 0) {
      throw const FormatException('Gizi negatif');
    }
    final portionsRaw = map['portions'];
    if (portionsRaw is! List) throw const FormatException('Porsi tidak valid');
    final portions = portionsRaw.map((item) {
      if (item is! Map) throw const FormatException('Porsi tidak valid');
      final label = _requiredString(item, 'label');
      final grams = _number(item, 'grams');
      if (grams < 0.1 || grams > 5000) throw const FormatException('Gram porsi tidak valid');
      return FoodPortion(label: label, grams: grams);
    }).toList();

    return CatalogFood(
      slug: _requiredString(map, 'slug'),
      name: _requiredString(map, 'name'),
      aliases: _stringList(map, 'aliases'),
      kcal100g: kcal,
      protein100g: protein,
      fat100g: fat,
      carb100g: carb,
      fiber100g: _optionalNumber(map, 'fiber100g'),
      sugar100g: _optionalNumber(map, 'sugar100g'),
      sodiumMg100g: _optionalNumber(map, 'sodiumMg100g'),
      tags: _stringList(map, 'tags'),
      source: _requiredString(map, 'source'),
      sourceRef: _requiredString(map, 'sourceRef'),
      verified: map['verified'] == true,
      portions: portions,
    );
  }

  static CatalogActivity _parseActivity(dynamic raw) {
    if (raw is! Map) throw const FormatException('Aktivitas tidak valid');
    final map = Map<String, dynamic>.from(raw);
    final met = _number(map, 'met');
    if (met <= 0) throw const FormatException('MET tidak valid');
    return CatalogActivity(
      code: _requiredString(map, 'code'),
      name: _requiredString(map, 'name'),
      met: met,
    );
  }
}
