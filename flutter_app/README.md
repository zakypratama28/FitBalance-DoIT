# SeimbangKu Android (Flutter)

Aplikasi Android sideload untuk mencatat kalori dan mendampingi diet, berbahasa Indonesia. Akun login memakai server SeimbangKu (`https://fitdo.pertamaport.my.id`); data kesehatan tetap disimpan lokal di HP dan bisa dibuka offline setelah pernah masuk.

## Yang sudah ada

- **Akun server (Better Auth)**: daftar/masuk/keluar/hapus akun lewat HTTPS. Aplikasi memakai token Bearer dari header `set-auth-token` yang disimpan di `flutter_secure_storage`; kata sandi tidak pernah disimpan di HP.
- **Offline**: sesi tersimpan dipakai saat aplikasi dibuka tanpa internet. Saat online, sesi diverifikasi ulang; jika server menjawab 401, pengguna diminta masuk lagi. Daftar/masuk pertama butuh internet.
- **Data kesehatan lokal**: persetujuan data berversi (`health-data-v1`), profil, diary, saran, aktivitas, berat, pengingat, dan makanan kustom tersimpan di SQLite HP. Tidak ada data kesehatan yang dikirim ke server. ID pengguna server dipetakan ke wadah data lokal; akun lokal lama diadopsi saat login pertama.
- **Sinkron katalog publik**: saat online, aplikasi mengambil `/api/catalog` lalu memperbarui katalog makanan/aktivitas publik di SQLite (best effort; gagal jaringan = katalog lama tetap dipakai). Perubahan dari dashboard admin web ikut terbawa. Makanan kustom dan snapshot diary tidak tersentuh.
- Onboarding: tujuan → cek aman (pemeriksaan awal interim + persetujuan data) → data tubuh → target.
- Mesin kalori: IMT Asia-Pasifik, BMR Mifflin-St Jeor, TDEE, target dengan batas bawah 1200/1500 dan tanpa defisit untuk kondisi berisiko, makro 20/30/50, estimasi aktivitas MET.
- Beranda, tambah makanan (30 makanan seed + 32 porsi rumah tangga), makanan kustom, lembar porsi dengan snapshot gizi, saran makan (skor sesuai README 5.8), gerak (12 aktivitas MET), progres (berat 7 hari + grafik), pengingat lokal inexact, profil.
- **Pengingat pribadi**: tambah pengingat sendiri (nama + jam, harian), ubah, aktif/nonaktif, hapus; tersimpan lokal di tabel `custom_reminders`; notifikasi memakai judul netral “Waktu istirahat sejenak” dan label hanya tampil di aplikasi. Pengingat bawaan tetap 4 (sarapan, makan siang, makan malam, timbang tiap Senin).
- Hapus akun: memanggil `DELETE /api/account` (butuh kata sandi), lalu menghapus seluruh data lokal + membatalkan notifikasi.
- Mode terang/gelap mengikuti sistem, font Plus Jakarta Sans dibundel (OFL), ikon aplikasi kustom.
- Tanpa cadangan/ekspor, tanpa kamera/barcode, tanpa Google Kalender, tanpa AI, tanpa catat minum.

## Pemeriksaan awal pola makan (pengganti SCOFF sementara)

Pencarian di PubMed, Europe PMC, dan Crossref tidak menemukan teks SCOFF Bahasa Indonesia yang tervalidasi/tersedia bebas. Karena aplikasi ini untuk lingkaran teman, onboarding memakai **pemeriksaan awal interim** (bukan SCOFF, tidak dilabeli SCOFF):

- Dua cek umum: hamil/menyusui dan kondisi medis soal makanan.
- Satu cek pengaman: “Pola makan saya terasa sangat sulit dikendalikan atau sangat mengganggu pikiran.” Mengacu pada tema SCOFF (kehilangan kendali dan preokupasi makanan; Morgan dkk., 1999, BMJ). Satu jawaban “ya” langsung menyembunyikan target/sisa kalori.
- Fungsi SCOFF (`scoreScoff`, `evaluateScreening`) tetap ada di `lib/core/safety.dart` agar teks tervalidasi bisa dipasang nanti. Sebelum dipublikasikan lebih luas, ganti pemeriksaan interim dengan SCOFF Indonesia tervalidasi + izin/sitasi.
- Web (`src/lib/safety/scoff.ts`) masih memakai teks demo SCOFF dan belum diubah.

## Konfigurasi server

- Default `API_BASE_URL` ada di `lib/config.dart`: `https://fitdo.pertamaport.my.id`.
- Bisa diganti saat build: `--dart-define=API_BASE_URL=https://domain-lain`.
- Endpoint yang dipakai: `POST /api/auth/sign-up/email`, `POST /api/auth/sign-in/email`, `GET /api/auth/get-session`, `POST /api/auth/sign-out`, `DELETE /api/account`, dan `GET /api/catalog`.
- Izin Android: `INTERNET`, `POST_NOTIFICATIONS`, `VIBRATE`, `RECEIVE_BOOT_COMPLETED`. Tidak ada izin lokasi/kamera/kontak.
- `allowBackup=false` + aturan ekstraksi data mengecualikan database/preferensi dari cadangan cloud dan transfer perangkat.

## Struktur

```
lib/
  main.dart              bootstrap, cover, AppScope di atas Navigator, routing akun/onboarding/home
  controller.dart        AppController (sesi, akun, pengingat, sinkron katalog)
  config.dart            API_BASE_URL
  theme.dart             token DESIGN.md (terang/gelap)
  core/
    models.dart          enum, data class, label Indonesia, CatalogFood/CatalogActivity
    engine.dart          kalori, IMT, BMR, TDEE, target, makro, MET, tanggal, format
    safety.dart          SCOFF + skrining
    recommend.dart       filter + skor + hasil saran
    validation.dart      validasi formulir (termasuk email)
  data/
    seed.dart            parser CSV seed (wajib source & source_ref)
    database.dart        SQLite skema v2 (migrasi v1→v2), seed, query ber-user_id, replaceCatalog
  services/
    auth_api.dart        klien HTTP Better Auth + pemetaan pesan error
    auth.dart            StoredSession, SecureSessionStore, AuthService (refresh/logout/delete)
    catalog_sync.dart    pengambil katalog publik + validasi
    notifications.dart   flutter_local_notifications + timezone
  ui/                    layar-layar
integration_test/        E2E di perangkat nyata (Samsung M23) memakai server asli
assets/seed/             foods.csv, portions.csv, activities.csv (dari data/seed)
assets/fonts/            Plus Jakarta Sans + OFL.txt
test/                    unit + DB + widget tests
```

## QA yang sudah dijalankan

- `flutter analyze`: bersih.
- `flutter test`: 98 tes lulus (engine, safety, recommend, validasi, auth API/refresh/offline, DB + migrasi v1→v3, katalog, controller, widget).
- `flutter test integration_test/app_test.dart -d RRCW1032QRZ --dart-define=API_BASE_URL=https://fitdo.pertamaport.my.id`: **lulus di Samsung M23** (daftar akun server, onboarding dengan pemeriksaan awal interim, catat makan, saran, gerak, progres, tambah pengingat pribadi “Minum air”, simpan pengingat, keluar, masuk lagi).
- Penjadwalan notifikasi diverifikasi lewat `adb shell dumpsys alarm`: alarm `ScheduledNotificationReceiver` untuk `id.seimbangku.seimbangku` terjadwal 07:00 (pengingat bawaan) dan 09:00 (pengingat pribadi), mode inexact window 1 jam.
- APK release (`SeimbangKu-1.0.0.apk`): login ke domain asli berhasil sampai layar tujuan; setelah airplane mode + force-stop, aplikasi dibuka lagi dengan sesi tersimpan (tidak kembali ke layar masuk).
- Catatan: dua bug nyata ditemukan dan diperbaiki saat QA perangkat: `AppScope` tidak terjangkau dari layar hasil push Navigator, dan `Row` dengan `stretch` tanpa `IntrinsicHeight` di layar Progres.

## Perintah

Butuh Flutter 3.50+ (Dart 3.14+), JDK 17/21, Android SDK platform 37 + build-tools 37.

```powershell
flutter pub get
flutter analyze
flutter test
# APK release (API default https://fitdo.pertamaport.my.id):
flutter build apk --release
# E2E di perangkat (butuh HP terhubung + server hidup):
flutter test integration_test/app_test.dart -d <device-id> --dart-define=API_BASE_URL=https://fitdo.pertamaport.my.id
```

Hasil build: `build/app/outputs/flutter-apk/app-release.apk`.

### Tanda tangan rilis

Build rilis memakai `android/key.properties` + `android/keystore/seimbangku-release.jks` bila ada (keduanya di-ignore git), dan jatuh ke debug key mesin bila tidak ada. **Simpan keystore dan kata sandinya baik-baik**: tanpa itu APK pembaruan tidak bisa dipasang di atas versi lama (harus uninstall dan data hilang).

## QA manual yang masih disarankan

- Uji Doze/mode hemat baterai jangka panjang; di Samsung atur baterai SeimbangKu ke **Tanpa batas** bila pengingat tertunda (notifikasi memang inexact, bisa bergeser beberapa menit).
- Uji reboot perangkat untuk memastikan receiver boot menjadwalkan ulang pengingat (plugin sudah terpasang; belum diuji lewat reboot fisik).
- Uji tampilan ukuran font besar dan mode terang.
