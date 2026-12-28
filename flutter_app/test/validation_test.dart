import 'package:flutter_test/flutter_test.dart';
import 'package:seimbangku/core/validation.dart';

void main() {
  group('validateProfileInput', () {
    final now = DateTime(2026, 12, 12);

    test('menerima data dewasa yang wajar', () {
      expect(
        validateProfileInput(
          birthDate: '2001-06-15',
          heightCm: 170,
          weightKg: 70,
          targetWeightKg: 65,
          now: now,
        ),
        isNull,
      );
      expect(
        validateProfileInput(birthDate: '2001-06-15', heightCm: 170, weightKg: 70, now: now),
        isNull,
      );
    });

    test('menolak tanggal lahir tidak valid atau belum lewat', () {
      expect(validateProfileInput(birthDate: '2026-02-30', heightCm: 170, weightKg: 70, now: now), 'Tanggal lahir tidak valid');
      expect(validateProfileInput(birthDate: '2026-12-13', heightCm: 170, weightKg: 70, now: now), 'Tanggal lahir belum lewat');
    });

    test('menolak usia lebih dari 120 tahun', () {
      expect(
        validateProfileInput(birthDate: '1900-01-01', heightCm: 170, weightKg: 70, now: now),
        'Usia maksimal 120 tahun',
      );
    });

    test('menolak tinggi dan berat di luar batas', () {
      expect(validateProfileInput(birthDate: '2001-06-15', heightCm: 99, weightKg: 70, now: now), contains('Tinggi'));
      expect(validateProfileInput(birthDate: '2001-06-15', heightCm: 251, weightKg: 70, now: now), contains('Tinggi'));
      expect(validateProfileInput(birthDate: '2001-06-15', heightCm: 170, weightKg: 29.9, now: now), contains('Berat'));
      expect(validateProfileInput(birthDate: '2001-06-15', heightCm: 170, weightKg: 300.1, now: now), contains('Berat'));
      expect(validateProfileInput(birthDate: '2001-06-15', heightCm: null, weightKg: 70, now: now), contains('Tinggi'));
    });

    test('berat tujuan tidak boleh di bawah IMT 18,5', () {
      expect(
        validateProfileInput(birthDate: '2001-06-15', heightCm: 170, weightKg: 70, targetWeightKg: 53, now: now),
        'Berat tujuan tidak boleh di bawah IMT 18,5',
      );
      expect(
        validateProfileInput(birthDate: '2001-06-15', heightCm: 170, weightKg: 70, targetWeightKg: 54, now: now),
        isNull,
      );
    });
  });

  group('validateCustomFood', () {
    String? check({
      String name = 'Makanan uji',
      double? kcal = 100,
      double? protein = 5,
      double? fat = 5,
      double? carb = 10,
      double? fiber,
      double? sugar,
      double? sodium,
      String? portionLabel,
      double? portionGrams,
      String? extraPortionLabel,
    }) =>
        validateCustomFood(
          name: name,
          kcal100g: kcal,
          protein100g: protein,
          fat100g: fat,
          carb100g: carb,
          fiber100g: fiber,
          sugar100g: sugar,
          sodiumMg100g: sodium,
          portionLabel: portionLabel,
          portionGrams: portionGrams,
          extraPortionLabel: extraPortionLabel,
        );

    test('menerima data valid dengan atau tanpa porsi', () {
      expect(check(), isNull);
      expect(check(portionLabel: '1 centong', portionGrams: 100), isNull);
      expect(check(sodium: 100000, fiber: 0, sugar: 100), isNull);
    });

    test('menolak nama kosong atau terlalu panjang', () {
      expect(check(name: '   '), isNotNull);
      expect(check(name: 'a' * 121), isNotNull);
    });

    test('menolak angka gizi di luar batas', () {
      expect(check(kcal: -1), isNotNull);
      expect(check(kcal: 1001), isNotNull);
      expect(check(kcal: null), isNotNull);
      expect(check(protein: 101), isNotNull);
      expect(check(fat: -0.1), isNotNull);
      expect(check(carb: null), isNotNull);
      expect(check(sodium: 100001), isNotNull);
      expect(check(fiber: 101), isNotNull);
      expect(check(sugar: -1), isNotNull);
    });

    test('porsi harus lengkap dan tidak dobel', () {
      expect(check(portionLabel: '1 centong'), isNotNull);
      expect(check(portionGrams: 100), isNotNull);
      expect(check(portionLabel: '1 centong', portionGrams: 0.05), isNotNull);
      expect(check(portionLabel: '1 centong', portionGrams: 5001), isNotNull);
      expect(check(portionLabel: '1 centong', portionGrams: 100, extraPortionLabel: '1 centong'), isNotNull);
      expect(check(portionLabel: 'a' * 41, portionGrams: 100), isNotNull);
    });
  });

  test('validasi berat, durasi, jam, nama, kata sandi', () {
    expect(validateWeight(null), isNotNull);
    expect(validateWeight(29.9), isNotNull);
    expect(validateWeight(30), isNull);
    expect(validateWeight(300), isNull);
    expect(validateWeight(300.1), isNotNull);

    expect(validateActivityMinutes(null), isNotNull);
    expect(validateActivityMinutes(4), isNotNull);
    expect(validateActivityMinutes(5), isNull);
    expect(validateActivityMinutes(600), isNull);
    expect(validateActivityMinutes(601), isNotNull);

    expect(validateReminderTime('07:00'), isNull);
    expect(validateReminderTime('23:59'), isNull);
    expect(validateReminderTime('24:00'), isNotNull);
    expect(validateReminderTime('7:00'), isNotNull);
    expect(validateReminderTime('07:60'), isNotNull);

    expect(validateReminderLabel(''), isNotNull);
    expect(validateReminderLabel('   '), isNotNull);
    expect(validateReminderLabel('a' * 41), isNotNull);
    expect(validateReminderLabel(' Minum air '), isNull);

    expect(validateDisplayName('   '), isNotNull);
    expect(validateDisplayName('a' * 81), isNotNull);
    expect(validateDisplayName(' Sari '), isNull);

    expect(validatePassword('1234567'), isNotNull);
    expect(validatePassword('12345678'), isNull);
    expect(validatePassword('a' * 129), isNotNull);

    expect(validateEmail(''), isNotNull);
    expect(validateEmail('bukan-email'), isNotNull);
    expect(validateEmail('sari@example.com'), isNull);
    expect(validateEmail(' sari@example.com '), isNull);
    expect(validateEmail('a@b'), isNotNull);
  });
}
