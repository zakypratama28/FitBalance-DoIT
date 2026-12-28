# SeimbangKu Android (Flutter)

Aplikasi Android sideload untuk mencatat kalori dan mendampingi diet, berbahasa Indonesia. Berjalan **offline penuh**: tidak ada izin `INTERNET`, tidak ada server, dan tidak ada sinkronisasi.

## Yang sudah ada

- Akun lokal di HP: daftar/masuk/keluar/hapus akun. Kata sandi di-hash PBKDF2-HMAC-SHA256 (100.000 iterasi) dengan garam acak; sesi disimpan di `flutter_secure_storage`. Tidak ada pemulihan kata sandi. Hapus aplikasi = data hilang.
- Persetujuan data kesehatan berversi (`health-data-v1`) dengan pencabutan/persetujuan ulang di Profil.
- Onboarding: tujuan → cek aman (skrining + SCOFF) → data tubuh → target.
- Mesin kalori: IMT Asia-Pasifik, BMR Mifflin-St Jeor, TDEE, target dengan batas bawah 1200/1500 dan tanpa defisit untuk kondisi berisiko, makro 20/30/50, estimasi aktivitas MET.
- Beranda: kartu mangkuk kalori, makro, diary 4 waktu makan, tautan saran/gerak/pengingat/profil.
- Tambah makanan: 30 makanan seed + 32 porsi rumah tangga, pencarian nama/alias, buat makanan sendiri, lembar porsi dengan stepper dan snapshot gizi.
- Saran makan: filter & skor sesuai README 5.8 (kedekatan sisa kalori, protein, serat, variasi, penalti gula/natrium), filter Semua/Protein/Ringan.
- Gerak: 12 aktivitas MET, catat durasi, ringkasan mingguan (150 menit sedang, 2 hari latihan otot).
- Progres: rata-rata berat 7 hari, grafik 30 catatan terakhir, ringkasan asupan mingguan, catat berat hari ini.
- Pengingat lokal (notifikasi Android, inexact/hemat baterai): sarapan, makan siang, makan malam, timbang tiap Senin; semua mati secara default; judul netral; reschedule saat boot lewat receiver plugin dan saat aplikasi dibuka.
- Mode terang/gelap mengikuti sistem, font Plus Jakarta Sans dibundel (OFL).
- Tanpa cadangan/ekspor, tanpa kamera/barcode, tanpa Google Kalender, tanpa AI, tanpa admin, tanpa catat minum.

## SCOFF: gerbang rilis

Teks SCOFF Indonesia yang tervalidasi **belum tersedia**. Karena itu:

- `lib/core/safety.dart` memakai 5 **fixture pengembangan** yang berlabel jelas (`kScoffDemoFixtureLabel`), bukan teks SCOFF asli.
- `kScoffValidated = false`. Build rilis biasa **menolak melanjutkan onboarding** di langkah cek aman sampai teks tervalidasi dipasang.
- Untuk APK uji coba, build dengan `--dart-define=USE_SCOFF_FIXTURE=true` agar fixture boleh dipakai. APK ini khusus uji internal, bukan rilis.
- Setelah teks tervalidasi tersedia: ganti `scoffQuestionFixtures` dengan teks tersebut dan ubah `kScoffValidated = true`, lalu jalankan ulang tes.

## Struktur

```
lib/
  main.dart              bootstrap, cover, routing akun/onboarding/home, AppScope
  controller.dart        AppController (sesi, akun, pengingat)
  theme.dart             token DESIGN.md (terang/gelap)
  core/
    models.dart          enum, data class, label Indonesia
    engine.dart          kalori, IMT, BMR, TDEE, target, makro, MET, tanggal, format
    safety.dart          SCOFF + skrining
    recommend.dart       filter + skor + hasil saran
    validation.dart      validasi input formulir
  data/
    seed.dart            parser CSV seed (wajib source & source_ref)
    database.dart        SQLite (sqflite), skema, seed, semua query ber-user_id
  services/
    auth.dart            PBKDF2, AuthService, session store
    notifications.dart   flutter_local_notifications + timezone
  ui/                    layar-layar
assets/seed/             foods.csv, portions.csv, activities.csv (dari data/seed)
assets/fonts/            Plus Jakarta Sans + OFL.txt
test/                    unit test engine, safety, recommend, validasi, auth, DB, seed, widget
```

Data seed disalin apa adanya dari `data/seed/`. Data palsu hanya ada di fixture tes dan diberi label `fixture palsu`/`test`.

## Keamanan & privasi

- `AndroidManifest.xml` tidak memuat izin `INTERNET`; hanya `POST_NOTIFICATIONS` (dari plugin), `VIBRATE`, dan `RECEIVE_BOOT_COMPLETED`.
- `android:allowBackup="false"` + aturan ekstraksi data mengecualikan database/preferensi dari cadangan cloud dan transfer perangkat.
- Semua query data pengguna memakai `user_id` dari sesi; tes DB memeriksa isolasi antarpengguna dan hapus akun berantai.
- Database lokal tidak dienkripsi (SQLite biasa); kata sandi tidak pernah disimpan mentah. Lindungi perangkat dengan kunci layar.

## Perintah

Butuh Flutter 3.50+ (Dart 3.14+), JDK 17/21, Android SDK platform 37 + build-tools 37.

```powershell
flutter pub get
flutter analyze
flutter test
# APK uji coba dengan fixture SCOFF (bukan rilis):
flutter build apk --release --dart-define=USE_SCOFF_FIXTURE=true
# APK rilis (onboarding tertahan di gerbang SCOFF):
flutter build apk --release
```

Hasil: `build/app/outputs/flutter-apk/app-release.apk`.

### Tanda tangan rilis

Build rilis memakai `android/key.properties` + `android/keystore/seimbangku-release.jks` bila ada (keduanya di-ignore git), dan jatuh ke debug key mesin bila tidak ada. **Simpan keystore dan kata sandinya baik-baik**: tanpa itu APK pembaruan tidak bisa dipasang di atas versi lama (harus uninstall dan data hilang).

## QA manual yang belum bisa dijalankan di sini (tidak ada HP/emulator)

- Pasang APK di Samsung M23, buat akun, selesaikan onboarding, catat makanan, gerak, berat.
- Izin notifikasi Android 13+: tolak lalu izinkan lewat pengaturan; aktifkan pengingat, uji terima notifikasi.
- Restart HP: pengingat harus terjadwal ulang (receiver boot).
- Ubah zona waktu perangkat: buka aplikasi agar jadwal disinkronkan ulang ke waktu lokal.
- Uji Doze/mode hemat baterai; di Samsung atur baterai SeimbangKu ke **Tanpa batas** bila pengingat tertunda (notifikasi memang inexact, bisa bergeser beberapa menit).
- Uji mode gelap, ukuran font besar, lebar 360 px, dan hapus akun (notifikasi ikut hilang).
