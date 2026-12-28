import 'package:flutter_test/flutter_test.dart';
import 'package:seimbangku/data/seed.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('aset seed bawaan lengkap dan punya sumber', () async {
    final seed = await SeedData.load();
    expect(seed.foods, hasLength(30));
    expect(seed.portions, hasLength(32));
    expect(seed.activities, hasLength(12));

    final slugs = seed.foods.map((food) => food.slug).toSet();
    expect(slugs, hasLength(30));
    for (final food in seed.foods) {
      expect(food.source.trim(), isNotEmpty, reason: food.slug);
      expect(food.sourceRef.trim(), isNotEmpty, reason: food.slug);
      expect(food.source, anyOf('usda', 'resep'), reason: food.slug);
      expect(food.kcal100g, greaterThanOrEqualTo(0), reason: food.slug);
    }

    final portionsBySlug = <String, int>{};
    for (final portion in seed.portions) {
      expect(slugs, contains(portion.foodSlug));
      expect(portion.label.trim(), isNotEmpty);
      expect(portion.grams, greaterThan(0));
      portionsBySlug[portion.foodSlug] = (portionsBySlug[portion.foodSlug] ?? 0) + 1;
    }
    // Setiap makanan punya minimal satu porsi rumah tangga.
    for (final slug in slugs) {
      expect(portionsBySlug[slug], isNotNull, reason: slug);
    }

    final codes = seed.activities.map((activity) => activity.code).toSet();
    expect(codes, hasLength(12));
    for (final activity in seed.activities) {
      expect(activity.met, greaterThan(1), reason: activity.code);
      expect(activity.name.trim(), isNotEmpty);
    }

    final nasi = seed.foods.firstWhere((food) => food.slug == 'nasi-putih');
    expect(nasi.kcal100g, 130);
    expect(nasi.sourceRef, 'USDA FDC 168878');
    final tempe = seed.foods.firstWhere((food) => food.slug == 'tempe');
    expect(tempe.fiber100g, isNull);
    expect(tempe.sugar100g, isNull);
    final nasiUduk = seed.foods.firstWhere((food) => food.slug == 'nasi-uduk');
    expect(nasiUduk.source, 'resep');
  });

  test('baris tanpa sumber ditolak', () {
    expect(
      () => SeedData.fromCsv(
        foodsCsv: 'slug,name,aliases,kcal_100g,protein_100g,fat_100g,carb_100g,fiber_100g,sugar_100g,sodium_mg_100g,tags,source,source_ref\n'
            'uji,Uji,,100,10,5,10,0,0,0,pokok,,\n',
        portionsCsv: 'food_slug,label,grams\n',
        activitiesCsv: 'code,name,met\n',
      ),
      throwsFormatException,
    );
  });

  test('porsi untuk makanan tak dikenal ditolak', () {
    expect(
      () => SeedData.fromCsv(
        foodsCsv: 'slug,name,aliases,kcal_100g,protein_100g,fat_100g,carb_100g,fiber_100g,sugar_100g,sodium_mg_100g,tags,source,source_ref\n'
            'uji,Uji,,100,10,5,10,0,0,0,pokok,test,palsu\n',
        portionsCsv: 'food_slug,label,grams\nhilang,1 porsi,100\n',
        activitiesCsv: 'code,name,met\n',
      ),
      throwsFormatException,
    );
  });
}
