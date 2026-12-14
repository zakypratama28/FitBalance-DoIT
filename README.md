# SeimbangKu FitBalance, Do It!

Aplikasi pencatat kalori dan pendamping diet berbahasa Indonesia: profesional, ramah, dan aman.

Status: dokumen perencanaan (PRD + panduan teknis). Belum ada kode. Disusun 12 Desember 2026.
Nama "SeimbangKu" hanya nama kerja; cek ketersediaannya sebelum dipublikasikan.

---

## 1. Analisis Masalah

### 1.1 Kebutuhan pengguna

| Pertanyaan pengguna | Kemampuan aplikasi |
|---|---|
| Hari ini saya sudah makan berapa kalori? | Diary makanan |
| Kalau mau diet, sebaiknya berapa? | Mesin target kalori |
| Sisa 500 kkal, enaknya makan apa? | Rekomendasi makanan |
| Kelebihan kalori, harus bagaimana? | Umpan balik netral + saran aktivitas |
| Apakah saya ada kemajuan? | Tren berat badan dan konsistensi |

### 1.2 Masalah yang harus diselesaikan

1. **Mencatat itu melelahkan.** Catat makanan harus bisa selesai dalam hitungan detik: riwayat, favorit, "ulangi sarapan kemarin", porsi rumah tangga (centong, potong, mangkuk).
2. **Makanan lokal.** Pengguna makan nasi uduk, pecel lele, tempe mendoan, bukan hanya roti dan salad.
3. **Angka terasa menghakimi.** Warna merah dan kata "gagal" membuat orang berhenti, atau lebih buruk, membatasi makan berlebihan.
4. **Akurasi semu.** Semua angka kalori adalah estimasi. Aplikasi harus jujur soal itu.

### 1.3 Temuan penting

- Tinjauan sistematis Burke dkk. (2011) menemukan pencatatan diri (makanan, olahraga, timbang badan) konsisten berhubungan dengan penurunan berat badan, tetapi tingkat buktinya lemah karena keterbatasan metode. [R1]
- Aplikasi hitung kalori juga punya risiko. Pada 493 mahasiswa, penggunaannya berasosiasi dengan gejala gangguan makan [R2]. Pada 105 pasien gangguan makan, banyak pengguna MyFitnessPal merasa aplikasi itu ikut memperburuk gejala [R3]. Ini asosiasi dan persepsi, belum bukti sebab-akibat, tetapi cukup kuat untuk menjadikan pengaman sebagai **fitur inti**.
- Aturan "3500 kkal = 0,45 kg" melebih-lebihkan penurunan berat badan karena tubuh beradaptasi. [R4] Jadi aplikasi **tidak boleh menjanjikan** "turun 5 kg dalam 5 minggu".

### 1.4 Aplikasi pembanding

| Aplikasi | Dikenal karena | Pelajaran |
|---|---|---|
| MyFitnessPal | Database besar, banyak integrasi | Sejumlah fitur (misalnya barcode) dilaporkan sudah berbayar |
| Cronometer | Detail mikronutrien | Data yang rapi membangun kepercayaan |
| FatSecret | Fitur gratis cukup lengkap | Fitur dasar sebaiknya tidak dikunci |
| Lose It! | Alur sederhana untuk turun berat badan | Onboarding singkat |
| Yazio | Puasa dan resep | Tampilan menarik |

Sumber perbandingan berasal dari ulasan pihak ketiga (sebagian ditulis pembuat aplikasi sendiri) [R5], jadi coba langsung aplikasinya sebelum meniru pola tertentu.

**Penilaian jujur:** pasar ini sudah sangat padat. Peluang SeimbangKu bukan "satu lagi penghitung kalori", tetapi:
1. makanan dan porsi Indonesia,
2. rekomendasi "sisa kalori" yang masuk akal,
3. nada ramah tanpa rasa bersalah.

---

## 2. Persona dan Ruang Lingkup

**Persona utama:** dewasa 18 sampai 59 tahun, ingin turun atau menjaga berat badan, sibuk, memakai HP.

**Di luar lingkup versi 1:** anak dan remaja di bawah 18 tahun, ibu hamil atau menyusui, pengaturan diet medis (diabetes dengan obat, penyakit ginjal, dan sebagainya), diagnosis penyakit, serta integrasi smartwatch.

Aplikasi ini alat bantu edukasi, bukan pengganti dokter atau ahli gizi. Untuk peluncuran publik, minta seorang ahli gizi meninjau aturan di bagian 5.

---

## 3. Requirements

### 3.1 Fungsional

| ID | Requirement | Prioritas |
|---|---|---|
| F-01 | Daftar, masuk, keluar, hapus akun | Wajib |
| F-02 | Persetujuan pemrosesan data kesehatan | Wajib |
| F-03 | Profil: usia, jenis kelamin, tinggi, berat, aktivitas, tujuan | Wajib |
| F-04 | Skrining keamanan sebelum memberi target defisit | Wajib |
| F-05 | Hitung IMT, BMR, TDEE, target kalori dan makro | Wajib |
| F-06 | Cari makanan, pilih porsi, catat per waktu makan | Wajib |
| F-07 | Tambah makanan sendiri | Wajib |
| F-08 | Dashboard harian: target, masuk, sisa | Wajib |
| F-09 | Rekomendasi makanan berdasarkan sisa kalori | Wajib |
| F-10 | Catat aktivitas dan estimasi kalori | Wajib |
| F-11 | Catat berat badan dan tampilkan tren | Wajib |
| F-12 | Favorit, riwayat, salin menu kemarin | Penting |
| F-13 | Pengingat makan dan timbang lewat Google Kalender atau file .ics (opt-in, detail di `PENGINGAT.md`) | Penting |
| F-14 | Scan barcode produk kemasan | Penting |
| F-15 | Ekspor data (CSV/JSON) | Penting |
| F-16 | Input kalimat bebas dengan AI ("nasi 1 centong, ayam goreng 1") | Tambahan |
| F-17 | Panel admin untuk verifikasi data makanan | Tambahan |

### 3.2 Non-fungsional

| Aspek | Target |
|---|---|
| Kecepatan | Halaman utama tampil di bawah 2,5 detik pada jaringan 4G; pencarian makanan di bawah 500 ms |
| Mobile | Mobile-first, lebar minimum 360 px, bisa dipasang (PWA) |
| Keamanan | HTTPS, cookie aman, rate limit, validasi input, secret di environment |
| Privasi | Data minimal, bisa dihapus dan diekspor |
| Aksesibilitas | Kontras cukup, label pada form, status tidak hanya dibedakan lewat warna |
| Keandalan | Backup database harian dan uji restore bulanan |
| Kualitas | Unit test untuk semua rumus, E2E untuk alur utama |

### 3.3 Kepatuhan (Indonesia)

UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi menggolongkan data kesehatan dan data anak sebagai data pribadi spesifik (Pasal 4) [R6]. Praktik yang diterapkan: persetujuan eksplisit, tujuan yang jelas, kebijakan privasi, hak hapus dan ekspor, pembatasan akses. Ini panduan teknis, bukan nasihat hukum.

---

## 4. Fitur dan Modul

| Modul | Isi | Fase |
|---|---|---|
| M0 Fondasi | Repo, Docker, database, CI, design system | 1 |
| M1 Auth & Consent | Akun, sesi, persetujuan data | 1 |
| M2 Profil & Skrining | Data tubuh, tujuan, pengaman | 1 |
| M3 Mesin Kalori | IMT, BMR, TDEE, target, makro (fungsi murni) | 1 |
| M4 Database Makanan | Pencarian, porsi, sumber data, makanan kustom | 1 |
| M5 Diary | Catat per waktu makan, dashboard sisa kalori | 1 |
| M6 Rekomendasi | Saran dari sisa kalori | 2 |
| M7 Aktivitas | Tabel MET, estimasi, saran gerak | 2 |
| M8 Progres | Berat badan, rata-rata 7 hari, ringkasan mingguan | 2 |
| M9 Pengingat | Google Kalender dan file .ics, opt-in (lihat `PENGINGAT.md`) | 2 |
| M10 Barcode | Open Food Facts | 3 |
| M11 AI Asisten | Parsing kalimat, penjelasan menu | 3 |
| M12 Admin | Verifikasi dan impor data | 3 |
| M13 Catat Minum | Catat air minum | 3 |

---

## 5. Logika Inti

### 5.1 BMR (Mifflin-St Jeor) [R7]

```
Pria   : BMR = 10*berat_kg + 6.25*tinggi_cm - 5*usia + 5
Wanita : BMR = 10*berat_kg + 6.25*tinggi_cm - 5*usia - 161
```

### 5.2 TDEE

`TDEE = BMR * faktor_aktivitas`, dengan faktor yang umum dipakai [R8]:

| Level | Faktor |
|---|---|
| Jarang bergerak | 1.2 |
| Ringan | 1.375 |
| Sedang | 1.55 |
| Aktif | 1.725 |
| Sangat aktif | 1.9 |

Faktor ini perkiraan kasar. Setelah 2 sampai 4 minggu data, tampilkan tren berat badan agar pengguna bisa menyesuaikan.

### 5.3 Target kalori

Panduan AHA/ACC/TOS 2013 untuk orang dewasa dengan berat berlebih menyebut beberapa cara, antara lain 1200-1500 kkal (wanita), 1500-1800 kkal (pria), atau defisit 500 sampai 750 kkal per hari. [R9]

**Keputusan desain aplikasi** (lebih konservatif, bukan kutipan dari panduan):

```
jika lolos skrining dan IMT >= 18.5:
    defisit = 250 (santai) atau 500 (standar)
    batas_bawah = 1200 (wanita) atau 1500 (pria)
    target = max(TDEE - defisit, batas_bawah)
    jika target >= TDEE: mode jaga berat badan, sarankan konsultasi
selain itu:
    tidak ada mode defisit
```

Tambahan pengaman: untuk IMT 18,5 sampai 22,9 (sudah normal), hanya mode santai (250) yang tersedia, dan target berat badan tidak boleh berada di bawah IMT 18,5.

Tidak ada opsi diet sangat rendah kalori. Target tidak pernah diturunkan untuk "menebus" hari sebelumnya.

### 5.4 IMT (ambang Asia-Pasifik) [R10]

| IMT | Kategori |
|---|---|
| < 18,5 | Berat badan kurang |
| 18,5 - 22,9 | Normal |
| 23,0 - 24,9 | Berat badan lebih |
| 25,0 - 29,9 | Obesitas I |
| >= 30 | Obesitas II |

IMT alat skrining, bukan diagnosis (tidak membedakan otot dan lemak).

### 5.5 Makro

Default desain yang bisa diubah: protein 20%, lemak 30%, karbohidrat 50% dari target. Konversi: protein dan karbohidrat 4 kkal/g, lemak 9 kkal/g. Untuk rujukan kecukupan gizi Indonesia lihat AKG, Permenkes No. 28 Tahun 2019. [R11]

### 5.6 Contoh hitungan (jadikan unit test)

| Data | Pria | Wanita |
|---|---|---|
| Usia, berat, tinggi | 25 th, 70 kg, 170 cm | 25 th, 60 kg, 160 cm |
| Aktivitas | Ringan (1.375) | Jarang bergerak (1.2) |
| IMT | 24,2 | 23,4 |
| BMR | 1642,5 | 1314,0 |
| TDEE | 2258,4 | 1576,8 |
| TDEE - 500 | 1758,4 | 1076,8 |
| **Target akhir** | **1758** | **1200** (kena batas bawah) |

Kasus wanita menunjukkan kenapa batas bawah penting: defisit nyata hanya sekitar 377 kkal, dan aplikasi harus menjelaskannya dengan ramah.

Aturan pembulatan: hitung dengan angka penuh, bulatkan hanya saat ditampilkan.

### 5.7 Pengaman pengguna

| Kondisi | Tindakan |
|---|---|
| Usia < 18 | Tidak bisa memakai mode diet |
| Hamil atau menyusui | Tanpa target defisit, arahkan ke tenaga kesehatan |
| IMT < 18,5 | Tanpa target defisit |
| Kondisi medis yang memengaruhi diet | Tanpa target defisit, arahkan ke dokter atau ahli gizi |
| Skrining gangguan makan positif | Sembunyikan target dan sisa kalori, tawarkan bantuan profesional |
| Asupan berulang jauh di bawah batas bawah | Pesan peduli, bukan pujian |

Untuk skrining, kuesioner **SCOFF** (5 pertanyaan, ambang 2 jawaban "ya") adalah alat yang dikenal luas [R12]. Ini hanya penyaring, bukan diagnosis, dan akurasinya berbeda antar populasi [R13]. Gunakan terjemahan Indonesia yang sudah divalidasi dan cek ketentuan pemakaiannya.

Tidak ada streak "hari di bawah target", tidak ada leaderboard berat badan.

### 5.8 Algoritma rekomendasi ("sisa 500 kkal makan apa?")

Berbasis aturan, bisa dijelaskan, dan tidak bergantung pada AI.

```
sisa = target - asupan_hari_ini

jika sisa < 100:
    tampilkan "Targetmu sudah hampir pas" (tanpa menyuruh melewatkan makan;
    jika masih lapar, tawarkan pilihan ringan)
selain itu:
    1. Filter: alergi, pantangan, halal/vegetarian, waktu makan
    2. Pilih porsi 0.5x, 1x, 1.5x yang kalorinya <= sisa
    3. Skor:
         0.40 * kedekatan_dengan_sisa
       + 0.30 * pemenuhan_sisa_protein
       + 0.20 * serat
       + 0.10 * variasi (belum dimakan hari ini)
       - penalti gula dan natrium tinggi
    4. Tampilkan 3 sampai 5 pilihan + alasan singkat
```

Contoh tampilan (angka hanya ilustrasi, bukan data gizi):
> Sisa 500 kkal. Coba: **Menu A** (450 kkal, protein tinggi), **Menu B** (380 kkal, banyak sayur), atau **Menu C** (200 kkal) + buah.

### 5.9 Kalau kelebihan kalori

Saran saya: **jangan buat fitur "bakar kelebihan kalori"**. Olahraga sebagai hukuman setelah makan dekat dengan pola olahraga kompulsif yang dipantau dalam riset gangguan makan. Jawaban untuk kebutuhanmu:

1. Pesan netral: "Hari ini lewat 300 kkal. Satu hari tidak menentukan hasil. Besok kembali ke target biasa."
2. Info pola: tampilkan rata-rata 7 hari, bukan hanya hari ini.
3. Kartu opsional "Mau gerak santai?" berisi pilihan aktivitas, **tanpa** menghitung berapa menit untuk "melunasi" makanan.
4. Target mingguan umum dari WHO: 150 sampai 300 menit aktivitas sedang (atau 75 sampai 150 menit berat), plus latihan otot minimal 2 hari. [R14]

### 5.10 Estimasi kalori aktivitas

```
kkal_bersih = (MET - 1) * 3.5 * berat_kg / 200 * menit
```

Dikurangi 1 MET karena energi istirahat sudah ada di TDEE, sehingga tidak terhitung dua kali. Kalori aktivitas **tidak otomatis menambah** jatah makan (bisa diaktifkan pengguna).

Data awal dari 2024 Adult Compendium (usia 19-59) [R15]. Untuk usia 60+ gunakan Older Adult Compendium.

| Kode | Aktivitas | MET |
|---|---|---|
| 17190 | Jalan 4,5-5,5 km/jam | 3.8 |
| 17200 | Jalan cepat 5,6-6,3 km/jam | 4.8 |
| 12020 | Jogging santai | 7.5 |
| 01010 | Sepeda santai < 16 km/jam | 4.0 |
| 18310 | Berenang santai | 6.0 |
| 02054 | Latihan beban, banyak gerakan | 3.5 |
| 02150 | Yoga Hatha | 2.3 |
| 02310 | Zumba kelas | 6.5 |
| 15030 | Badminton santai | 5.5 |
| 15610 | Sepak bola santai | 7.0 |
| 02068 | Lompat tali | 11.0 |
| 05010 | Menyapu / membersihkan lantai | 3.3 |

Contoh: 70 kg, jalan cepat 30 menit = sekitar 140 kkal bersih.

---

## 6. Data Makanan

| Sumber | Kegunaan | Catatan penting |
|---|---|---|
| TKPI (panganku.org, Kemenkes) [R16] | Pangan Indonesia | Saya tidak menemukan API publik resmi. Minta izin atau cek ketentuan sebelum menyalin massal |
| USDA FoodData Central [R17] | Bahan makanan umum | CC0 (domain publik). API key gratis, 1.000 request/jam per IP. Key harus di server |
| Open Food Facts [R18] | Produk kemasan + barcode | Lisensi ODbL: wajib atribusi dan share-alike. Wajib User-Agent sendiri. Batas per IP: baca produk 15 request/menit, pencarian 10/menit (jangan dipakai untuk search-as-you-type) |
| Input pengguna | Melengkapi data | Tandai "belum diverifikasi" |

Strategi:
1. MVP: 150 sampai 300 makanan Indonesia yang paling sering dimakan, tiap baris punya `source` dan `source_ref`.
2. Masakan campur (nasi goreng, soto) dihitung dari resep, lalu ditandai "estimasi".
3. Simpan data Open Food Facts di tabel terpisah agar kewajiban lisensinya tidak tercampur.
4. **AI tidak boleh mengarang angka gizi.** Semua angka berasal dari database.

---

## 7. Teknologi

Pilihan: **PWA berbasis web**, satu codebase, mudah kamu deploy sendiri.

| Lapisan | Teknologi |
|---|---|
| Bahasa | TypeScript (strict) |
| Framework | Next.js (App Router) |
| UI | Tailwind CSS + shadcn/ui, ikon Lucide |
| Grafik | Recharts |
| Form & validasi | React Hook Form + Zod |
| Database | PostgreSQL + Drizzle ORM |
| Auth | Better Auth |
| Barcode | @zxing/browser (kamera butuh HTTPS) |
| Test | Vitest (unit), Playwright (E2E) |
| Deploy | Docker Compose + Caddy/Nginx |
| CI/CD | GitHub Actions |
| Monitoring | Healthcheck, log terstruktur, uptime monitor |
| AI (opsional) | DeepSeek API, dipanggil dari server |

Pakai versi stabil terbaru dan kunci di lockfile. Alternatif kalau wajib aplikasi native: Flutter dengan backend API yang sama.

---

## 8. Arsitektur dan Data

```
HP / Browser (PWA)
      | HTTPS
Reverse proxy (Caddy/Nginx)
      |
Next.js (UI + API)
  |-- lib/engine      : rumus murni, tanpa database
  |-- lib/recommend   : filter + skor
  |-- lib/food        : adaptor sumber data
      |
PostgreSQL          (eksternal: USDA, Open Food Facts, DeepSeek)
```

### Struktur folder

```
src/
  app/            halaman dan route API
  components/     komponen UI
  lib/engine/     bmi.ts, bmr.ts, target.ts, activity.ts
  lib/recommend/
  lib/safety/     aturan skrining
  lib/food/
  db/             schema, migrasi, seed
tests/
data/seed/        foods.csv, activities.csv
```

### Tabel utama

| Tabel | Kolom penting |
|---|---|
| users | id, email, created_at |
| consents | user_id, type, version, granted_at, revoked_at |
| profiles | user_id, birth_date, sex, height_cm, activity_level, goal |
| safety_screenings | user_id, result_flags, created_at |
| daily_targets | user_id, date, kcal, protein_g, fat_g, carb_g |
| foods | id, name, aliases, kcal_100g, protein_100g, fat_100g, carb_100g, fiber_100g, sugar_100g, sodium_mg_100g, tags, source, source_ref, verified, owner_id |
| food_portions | food_id, label ("1 centong"), grams |
| food_logs | user_id, date, meal_type |
| food_log_items | log_id, food_id, grams, kcal_snapshot, macro_snapshot |
| activities | code, name, met |
| activity_logs | user_id, activity_code, minutes, kcal_est, date |
| weight_logs | user_id, date, weight_kg |
| reminders | user_id, kind, time, time_zone, enabled |
| calendar_links | user_id, calendar_id, event_ids, connected_at |

`kcal_snapshot` menjaga riwayat tidak berubah ketika data makanan diperbaiki.

### API

| Method | Endpoint | Fungsi |
|---|---|---|
| GET/PUT | /api/profile | Profil |
| POST | /api/screening | Skrining |
| GET | /api/targets?date= | Target harian |
| GET | /api/foods?q= | Cari makanan |
| POST | /api/foods | Makanan kustom |
| GET/POST | /api/diary?date= | Diary |
| PATCH/DELETE | /api/diary/:itemId | Ubah atau hapus |
| GET | /api/recommendations?meal= | Rekomendasi |
| GET | /api/activities | Daftar aktivitas |
| POST | /api/activity-logs | Catat aktivitas |
| GET/POST | /api/weights | Berat badan |
| GET | /api/export | Ekspor data |
| DELETE | /api/account | Hapus akun |
| GET/PUT | /api/reminders | Jadwal pengingat |
| GET | /api/reminders.ics | Unduh file kalender |
| POST | /api/calendar/connect | Buat kalender dan sinkron |
| DELETE | /api/calendar | Putuskan Google Kalender |

Semua endpoint data pengguna wajib memeriksa kepemilikan (`user_id` dari sesi, bukan dari body request).

---

## 9. Desain UI/UX

**Karakter:** seperti teman yang suportif, bukan polisi makanan. Detail token, komponen, dan layar ada di `DESIGN.md`; kalau berbeda dengan bagian ini, `DESIGN.md` yang berlaku.

| Elemen | Arahan |
|---|---|
| Warna | Hijau tua (utama), lime (aksen), putih kehijauan (latar), jingga lembut (perhatian). Hindari merah untuk kelebihan kalori |
| Tipografi | Plus Jakarta Sans, angka besar dan jelas |
| Bentuk | Kartu membulat, ruang lega, ilustrasi original |
| Interaksi | Tombol "+" besar, catat makanan maksimal 3 ketukan untuk menu favorit |
| Bahasa | "Kamu", singkat, hangat |
| Gelap/terang | Keduanya didukung |

**Layar utama:**
1. Onboarding (tujuan, data tubuh, persetujuan, skrining)
2. Beranda: cincin kalori (masuk/sisa), bar makro, daftar waktu makan
3. Cari & tambah makanan
4. Rekomendasi
5. Aktivitas
6. Progres
7. Profil & privasi

**Contoh microcopy:**

| Situasi | Jangan | Gunakan |
|---|---|---|
| Lewat target | "Gagal! Kamu berlebihan" | "Lewat sedikit hari ini, tidak apa. Lanjut besok" |
| Lupa mencatat | "Streak hilang" | "Senang kamu kembali" |
| Sisa banyak di malam hari | "Hebat, hemat kalori!" | "Masih ada ruang, jangan lupa makan ya" |

---

## 10. AI di Dalam Aplikasi (Fase 3, opsional)

- Model: `deepseek-flash` (cepat dan murah) dengan JSON output [R19].
- Tugas: mengubah kalimat bebas menjadi daftar `{nama, jumlah, satuan}`, lalu aplikasi mencocokkannya ke database. Pengguna mengonfirmasi sebelum disimpan.
- Jangan kirim nama, email, atau data tubuh. Jelaskan di kebijakan privasi bahwa teks diproses layanan pihak ketiga di luar server.
- Sediakan batas pemakaian per pengguna dan tetap berfungsi saat AI mati.

---

## 11. Roadmap

| Fase | Perkiraan (kerja sambilan) | Hasil |
|---|---|---|
| 1 MVP | 3-4 minggu | M0-M5: daftar, target, catat makanan, dashboard |
| 2 Pintar | 3-4 minggu | M6-M9: rekomendasi, aktivitas, progres, pengingat |
| 3 Lengkap | 3-4 minggu | M10-M13: barcode, AI, admin, catat minum |
| 4 Rilis | 1-2 minggu | Uji 5-10 pengguna, audit keamanan, backup, kebijakan privasi |

Estimasi waktu adalah perkiraan saya dan sangat tergantung jam kerjamu.

### Definition of Done Fase 1
- [ ] Contoh hitungan 5.6 lulus unit test
- [ ] Aturan 5.7 lulus test, termasuk kasus yang harus ditolak
- [ ] Pengguna A tidak bisa membaca data pengguna B (ada test)
- [ ] Alur daftar sampai catat makanan lulus E2E di viewport 360 px
- [ ] `docker compose up` jalan dari clone bersih

---

## 12. Cara Coding di OpenCode + DeepSeek

### 12.1 Siapkan

1. Pasang opencode dari https://opencode.ai/download (panduan DeepSeek menyarankan versi 1.18.30 ke atas) [R20].
2. Buat API key di https://platform.deepseek.com/api_keys.
3. Di folder proyek:

```bash
mkdir seimbangku && cd seimbangku
git init
# salin README.md dan AGENTS.md ke sini
opencode
```

4. Ketik `/connect`, pilih `deepseek`, masukkan API key, lalu pilih model.

### 12.2 Pilih model

| Model | Pakai untuk | Harga output per 1 juta token (off-peak / peak) |
|---|---|---|
| DeepSeek Flash (`deepseek-flash`) | Coding harian | $0,60 / $1,20 |
| DeepSeek V4 Pro (`deepseek-v4-pro`) | Perencanaan, bug sulit, review keamanan | $1,98 / $3,96 |

Di menu opencode, Flash bisa masih bernama "V4-Flash"; menurut halaman harga, nama lama itu dilayani V4.1 Flash. Jam puncak: Senin sampai Jumat 08.00-11.00 dan 13.00-17.00 WIB (di luar libur resmi Tiongkok). Coding malam atau akhir pekan separuh harga. Cek lagi halaman harga karena bisa berubah [R19].

### 12.3 Aturan kerja

- `AGENTS.md` otomatis dibaca opencode sebagai instruksi proyek [R21].
- Gunakan agen **Plan** dulu, baca rencananya, baru pindah ke **Build** (di OpenCode V1 dengan tombol Tab; di V2 cek dokumentasinya karena bisa berbeda).
- Satu prompt = satu modul kecil. Commit setiap kali test hijau.
- Jangan tempel API key atau data asli pengguna ke chat.

### 12.4 Prompt berurutan

**Prompt 0: rencana**
```
Baca README.md dan AGENTS.md. Jangan tulis kode dulu. Buat rencana Fase 1
dipecah menjadi task kecil yang bisa diuji, sebutkan file yang akan dibuat,
dan daftar hal yang menurutmu ambigu atau berisiko.
```

**Prompt 1: fondasi**
```
Kerjakan M0 saja: Next.js + TypeScript strict, Tailwind, shadcn/ui,
Drizzle + PostgreSQL, Dockerfile, docker-compose.yml, .env.example,
Vitest, Playwright, dan workflow GitHub Actions (lint, typecheck, test, build).
Buktikan dengan menjalankan semua perintah itu.
```

**Prompt 2: mesin kalori (test dulu)**
```
Kerjakan M3 di src/lib/engine sebagai fungsi murni. Tulis test dulu memakai
contoh di README bagian 5.6 dan batas IMT di 5.4, baru implementasinya.
```

**Prompt 3: auth, profil, skrining**
```
Kerjakan M1 dan M2 sesuai README 3.1, 3.3, dan 5.7. Persetujuan data kesehatan
harus tersimpan dengan versi dan waktu. Tulis test untuk setiap kondisi penolakan.
```

**Prompt 4: database makanan**
```
Kerjakan M4: schema foods dan food_portions, importer data/seed/foods.csv
dengan validasi Zod, dan pencarian nama/alias. Jangan mengarang data gizi.
Buat template CSV kosong dengan kolom source dan source_ref; saya yang mengisi.
Untuk test gunakan fixture yang jelas diberi label palsu.
```

**Prompt 5: diary dan beranda**
```
Kerjakan M5 sesuai README bagian 9, mobile-first 360 px. Simpan snapshot gizi.
Tambahkan test otorisasi antar pengguna dan E2E alur utama.
```

**Prompt 6: rekomendasi**
```
Kerjakan M6 persis seperti README 5.8. Bobot skor dibuat konfigurasi.
Setiap rekomendasi menyertakan alasan. Test: sisa < 100, filter alergi,
dan tidak ada kandidat yang cocok.
```

**Prompt 7: aktivitas dan progres**
```
Kerjakan M7 dan M8 sesuai README 5.9 dan 5.10. Ikuti aturan nada: tidak ada
hukuman atau "bakar kalori". Tampilkan rata-rata berat 7 hari.
```

Untuk pengingat (M9), pakai prompt di `PENGINGAT.md` bagian 9.

**Prompt 8: review**
```
Review seluruh repo terhadap README: keamanan (auth, IDOR, rate limit, secret),
aturan keselamatan 5.7, dan aksesibilitas. Laporkan temuan berurutan dari yang
paling parah, lalu perbaiki satu per satu dengan test.
```

---

## 13. Risiko

| Risiko | Mitigasi |
|---|---|
| Data gizi tidak akurat | Catat sumber, label "estimasi", verifikasi admin |
| Pengguna membatasi makan berlebihan | Skrining, batas bawah, nada netral, mode tanpa angka |
| Kebocoran data kesehatan | Otorisasi ketat, backup terenkripsi, log tanpa data sensitif |
| Lisensi data | Pisahkan sumber, atribusi, minta izin |
| Pengguna berhenti mencatat | Input cepat, favorit, tanpa hukuman streak |
| Kode AI salah tanpa terlihat | Test dulu, review diff, commit kecil |

---

## 14. Referensi

- [R1] Burke dkk. 2011, Self-monitoring in weight loss: https://pubmed.ncbi.nlm.nih.gov/21185970/
- [R2] Simpson & Mazzeo 2017, Calorie counting and fitness tracking technology: https://pubmed.ncbi.nlm.nih.gov/28214452/
- [R3] Levinson dkk. 2017, MyFitnessPal in eating disorders: https://pubmed.ncbi.nlm.nih.gov/28843591/
- [R4] Hall dkk. 2011, Lancet: https://pmc.ncbi.nlm.nih.gov/articles/PMC3880593 dan NIDDK Body Weight Planner: https://www.niddk.nih.gov/research-funding/at-niddk/labs-branches/laboratory-biological-modeling/integrative-physiology-section/research/body-weight-planner
- [R5] Ulasan aplikasi: https://www.mynetdiary.com/best-free-calorie-tracking-apps.html , https://www.sarasotamagazine.com/advantagepoint/2026/06/12-best-free-daily-calorie-tracker-apps-in-2026-top-picks-for-smarter-nutrition , https://www.bgr.com/2246095/best-food-apps-to-track-your-calories/
- [R6] UU 27/2022: https://jdih.komdigi.go.id/produk_hukum/view/id/832/t/undangundang%2Bnomor%2B27%2Btahun%2B2022
- [R7] Mifflin dkk. 1990, Am J Clin Nutr 51(2):241-7, doi:10.1093/ajcn/51.2.241
- [R8] QxMD, Mifflin-St Jeor dan faktor aktivitas: https://calculate.qxmd.com/storage/calculators/846/Mifflin-StJeorEquation.html
- [R9] AHA/ACC/TOS 2013: https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889/table/T4
- [R10] Amerta Nutrition (UNAIR) 2023, IMT WHO vs Asia-Pasifik: https://e-journal.unair.ac.id/AMNT/article/download/49779/27702/270293
- [R11] Permenkes 28/2019 (AKG): https://jdih.kemkes.go.id/common/dokumen/PMK%20No.%2028%20Th%202019%20ttg%20Angka%20Kecukupan%20Gizi%20Yang%20Dianjurkan%20Untuk%20Masyarakat%20Indonesia.pdf
- [R12] Morgan dkk. 1999, SCOFF, BMJ: https://pmc.ncbi.nlm.nih.gov/articles/PMC28290
- [R13] Validasi SCOFF di populasi umum: https://pmc.ncbi.nlm.nih.gov/articles/PMC2656502
- [R14] WHO Guidelines on Physical Activity 2020: https://www.ncbi.nlm.nih.gov/books/NBK566048/
- [R15] 2024 Adult Compendium: https://pacompendium.com dan https://pmc.ncbi.nlm.nih.gov/articles/PMC10818145/
- [R16] TKPI: https://www.panganku.org
- [R17] USDA FoodData Central API: https://fdc.nal.usda.gov/api-guide
- [R18] Open Food Facts API: https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/
- [R19] DeepSeek Models & Pricing: https://api-docs.deepseek.com/quick_start/pricing/
- [R20] DeepSeek, integrasi OpenCode: https://api-docs.deepseek.com/quick_start/agent_integrations/opencode/
- [R21] OpenCode Instructions: https://opencode.ai/v2/docs/instructions/ dan Agents (tombol Tab): https://opencode.ai/v1/docs/agents/
