import 'engine.dart';

String? validateProfileInput({
  required String birthDate,
  required double? heightCm,
  required double? weightKg,
  double? targetWeightKg,
  DateTime? now,
}) {
  if (parseIsoDate(birthDate) == null) return 'Tanggal lahir tidak valid';
  final age = calculateAge(birthDate, now: now);
  if (age < 0) return 'Tanggal lahir belum lewat';
  if (age > 120) return 'Usia maksimal 120 tahun';
  if (heightCm == null || heightCm < 100 || heightCm > 250) return 'Tinggi harus 100-250 cm';
  if (weightKg == null || weightKg < 30 || weightKg > 300) return 'Berat harus 30-300 kg';
  if (targetWeightKg != null) {
    if (targetWeightKg < 30 || targetWeightKg > 300) return 'Berat tujuan harus 30-300 kg';
    if (calcBmi(targetWeightKg, heightCm) < kUnderweightLimit) {
      return 'Berat tujuan tidak boleh di bawah IMT 18,5';
    }
  }
  return null;
}

String? validateCustomFood({
  required String name,
  required double? kcal100g,
  required double? protein100g,
  required double? fat100g,
  required double? carb100g,
  double? fiber100g,
  double? sugar100g,
  double? sodiumMg100g,
  String? portionLabel,
  double? portionGrams,
  String? extraPortionLabel,
}) {
  final trimmed = name.trim();
  if (trimmed.isEmpty || trimmed.length > 120) return 'Nama makanan wajib diisi (maksimal 120 huruf)';
  if (kcal100g == null || kcal100g < 0 || kcal100g > 1000) return 'Kalori per 100 g harus 0-1000';
  for (final value in [protein100g, fat100g, carb100g]) {
    if (value == null || value < 0 || value > 100) return 'Angka gizi harus 0-100 per 100 g';
  }
  for (final value in [fiber100g, sugar100g]) {
    if (value != null && (value < 0 || value > 100)) return 'Angka gizi harus 0-100 per 100 g';
  }
  if (sodiumMg100g != null && (sodiumMg100g < 0 || sodiumMg100g > 100000)) {
    return 'Natrium harus 0-100000 mg';
  }
  final hasLabel = (portionLabel ?? '').trim().isNotEmpty;
  final hasGrams = portionGrams != null;
  if (hasLabel != hasGrams) return 'Lengkapi nama dan gram porsi';
  if (hasLabel && (portionLabel!.trim().length > 40)) return 'Nama porsi maksimal 40 huruf';
  if (hasGrams && (portionGrams < 0.1 || portionGrams > 5000)) return 'Gram porsi harus 0,1-5000';
  if (hasLabel && extraPortionLabel != null && extraPortionLabel.trim() == portionLabel!.trim()) {
    return 'Label porsi tidak boleh dobel';
  }
  return null;
}

String? validateWeight(double? weightKg) {
  if (weightKg == null || weightKg < 30 || weightKg > 300) return 'Berat harus 30-300 kg';
  return null;
}

String? validateActivityMinutes(int? minutes) {
  if (minutes == null || minutes < 5 || minutes > 600) return 'Durasi harus 5-600 menit';
  return null;
}

final RegExp _timePattern = RegExp(r'^([01]\d|2[0-3]):[0-5]\d$');

String? validateReminderTime(String value) {
  if (!_timePattern.hasMatch(value)) return 'Jam harus berformat HH:mm';
  return null;
}

String? validateReminderLabel(String value) {
  final trimmed = value.trim();
  if (trimmed.isEmpty) return 'Nama pengingat wajib diisi';
  if (trimmed.length > 40) return 'Nama pengingat maksimal 40 huruf';
  return null;
}

String? validateDisplayName(String name) {
  final trimmed = name.trim();
  if (trimmed.isEmpty) return 'Nama wajib diisi';
  if (trimmed.length > 80) return 'Nama maksimal 80 huruf';
  return null;
}

final RegExp _emailPattern = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');

String? validateEmail(String email) {
  final trimmed = email.trim();
  if (trimmed.isEmpty) return 'Email wajib diisi';
  if (trimmed.length > 254 || !_emailPattern.hasMatch(trimmed)) return 'Format email belum valid';
  return null;
}

String? validatePassword(String password) {
  if (password.length < 8) return 'Kata sandi minimal 8 karakter';
  if (password.length > 128) return 'Kata sandi maksimal 128 karakter';
  return null;
}
