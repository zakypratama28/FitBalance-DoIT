/// Alamat server SeimbangKu untuk login dan sinkronisasi katalog publik.
/// Data kesehatan tetap disimpan lokal di HP.
const String kApiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'https://fitdo.pertamaport.my.id',
);
