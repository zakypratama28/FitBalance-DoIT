# DESIGN.md: UI/UX SeimbangKu

Panduan desain untuk dipakai bersama `README.md` dan `AGENTS.md`. Untuk urusan tampilan, file ini yang berlaku. Contoh layar ada di folder `desain/` (HTML dengan inline style; baca sebagai acuan ukuran, warna, dan teks, jangan disalin mentah ke React).

## 1. Analisa referensi

| Referensi | Yang diambil | Yang dihindari |
|---|---|---|
| MyFitnessPal | Persamaan kalori yang terang (target, masuk, sisa) | Redesain April 2026 dikeluhkan: diary tersembunyi, kartu terlalu besar, ketukan bertambah, barcode berbayar |
| EatWell, SnapCal (kumpulan layar ScreensDesign) | Slot makan kosong terlihat, sisa kalori langsung berubah; cara catat (cari, barcode, riwayat) ada di satu tempat | Terlalu banyak pilihan sekaligus |
| Cal AI, BitePal | Hasil deteksi bisa diedit sebelum disimpan (dipakai di lembar porsi) | Mengandalkan tebakan foto yang bisa meleset tanpa jalur manual |
| Cronometer, Lose It! | Pencatatan cepat dan data gizi jelas | Iklan, paywall, hasil cari yang menenggelamkan bahan dasar |
| Yazio, Lifesum | Kartu ramah dan visual yang hangat | Meniru tampilan mereka |
| Pola mobile 2026 (muz.li) | Aksi utama di area jempol, bottom sheet, mode gelap yang dirancang | Efek kaca dan gerak berlebihan |

Sumber:
- https://piunikaweb.com/2026/04/24/myfitnesspal-new-update-complaints/
- https://screensdesign.com/articles/calorie-tracker-app-design/
- https://www.mynetdiary.com/diet-app-scorecard-june-2026.html (diterbitkan salah satu aplikasi yang diperingkat, baca dengan kritis)
- https://muz.li/blog/whats-changing-in-mobile-app-design-ui-patterns-that-matter-in-2026/

Tampilan SeimbangKu dibuat sendiri. Referensi hanya dipakai untuk pola, bukan aset atau tata letak.

## 2. Arah visual

- **Ciri khas:** mangkuk yang terisi sesuai porsi target yang sudah masuk.
- **Rasa:** segar, hangat, tidak menghakimi. Hijau tua dengan aksen lime, kartu bento membulat.
- **Aturan:** tidak ada merah untuk kelebihan kalori, tidak ada streak defisit, tidak ada emoji sebagai ikon.

## 3. Token

| Token | Terang | Gelap |
|---|---|---|
| `background` | #F3F6EE | #0C1813 |
| `card` | #FFFFFF | #142620 |
| `primary` | #12372A | #CDF463 |
| `primary-foreground` | #FFFFFF | #10241B |
| `hero` (kartu utama) | #12372A | #163127 |
| `accent` | #CDF463 | #CDF463 |
| `foreground` | #10241B | #EAF3E4 |
| `muted-foreground` | #4D5F55 | #9DB5A8 |
| `muted` (chip, track) | #E3EADB | #25493A |
| `border` input | #D5DECB | #25493A |
| `warning` (grafik) | #E8833D | #E8833D |
| `warning-soft` (latar) | #FFE7D3, #FFD9BC | belum dirancang |

`#E8833D` hanya untuk grafik dan isian, bukan teks kecil di latar terang (kontrasnya kurang).

**Font:** Plus Jakarta Sans 400, 500, 600, 700, 800 (pakai `next/font`).

| Peran | Ukuran / tebal |
|---|---|
| Angka utama | 54 sampai 64 / 800 |
| Judul layar | 30 / 800 (onboarding), 20 / 800 (header) |
| Judul kartu | 15 sampai 16 / 700 |
| Isi | 14 / 400 sampai 700 |
| Keterangan | 12 |
| Label navigasi | 11 / 700 |

**Bentuk:** radius 14 (tombol kecil), 18 (tombol, chip besar), 22 (kartu), 28 (kartu utama). Jarak antarbagian 12 sampai 16, tepi layar 20. Area sentuh minimal 44 px, tombol utama 56 px.

## 4. Komponen

| Komponen | Catatan |
|---|---|
| `CalorieBowlCard` | Sisa, mangkuk SVG, baris target - masuk = sisa. Isi mangkuk = masuk / target, maksimal 100% |
| `MacroTile` | 3 kolom: nama, gram terpakai / target, bar |
| `MealRow` | Tinggi 56, nama slot, ringkasan, kkal atau tombol tambah |
| `BottomNav` | Beranda, Saran, tombol + di tengah, Gerak, Progres |
| `FoodRow` | Nama, porsi dan kkal, tombol + 44 px |
| `PortionSheet` | Stepper porsi, gizi dihitung langsung, sisa setelah ditambah, sumber data |
| `SuggestionCard` | Satu pilihan "Paling pas" besar, dua pilihan ringkas, filter |
| `ReminderRow` | Nama, pengulangan, input jam, sakelar aktif |
| `CalendarCard` | Status sambungan dan tombol hubungkan |
| `WeekChart` | 7 batang, garis target putus-putus, batang lewat target berwarna jingga |

Profil dibuka dari avatar di kanan atas Beranda, bukan dari navigasi bawah.

## 5. Alur layar

Nomor mengikuti judul di kanvas.

| Kelompok | Layar (file di `desain/`) |
|---|---|
| Mulai | 01 Cover (`Cover`), 02 Homescreen (`Selamat`), 03 Masuk (`Masuk`), 04 Tujuan (`Tujuan`), 05 Cek aman (`Skrining`), 06 Data tubuh (`Data`), 07 Target (`Target`) |
| Dashboard dan catat | 08 Dashboard awal (`Awal`), 09 Dashboard harian (`Main`), 10 Tambah makanan (`Tambah`), 11 Atur porsi (`Porsi`), 12 Saran makan (`Saran`), 13 Mode gelap (`Gelap`) |
| Pengingat | 14 Pengingat (`Pengingat`), 15 Hubungkan kalender (`Hubungkan`), 16 Kalender terhubung (`Terhubung`) |
| Pantau | 17 Lewat target (`Lewat`), 18 Gerak (`Gerak`), 19 Progres (`Progres`), 20 Profil (`Profil`) |

- Pengguna baru: Cover, Homescreen, Masuk, Tujuan sampai Target, lalu Dashboard awal.
- Pengguna lama: Masuk, lalu Dashboard harian. Dashboard awal diganti Dashboard harian setelah ada catatan pertama.
- Cover tampil singkat saat aplikasi dibuka, lalu lanjut otomatis (di mockup pakai ketukan).
- Data kesehatan belum disimpan sebelum persetujuan di Cek aman.
- Pengingat dibuka dari ikon lonceng di Dashboard atau dari Profil.
- Catat makanan dari riwayat: tombol + , + pada makanan, "Tambah". Tiga ketukan.

## 6. Belum dirancang

Kerjakan dengan token di atas, atau minta desainnya lebih dulu:

- Jalur tidak aman (tanpa target defisit) setelah cek aman. **Wajib ada sebelum rilis.** Di mockup, tombol Lanjut belum membedakan jawaban
- Dashboard untuk "Mode tanpa angka"
- Kamera barcode, ketik bebas, buat makanan sendiri
- Daftar dengan email, verifikasi, dan atur ulang kata sandi
- Sambungan kalender terputus atau gagal
- Keadaan memuat, gagal, dan offline
- Mode gelap untuk layar selain Dashboard harian
- Tampilan desktop

## 7. Catatan implementasi

- Mockup berukuran 390 x 844. Implementasi harus tetap rapi di lebar 360 px dan bisa digulir bila isi lebih panjang.
- Pakai elemen asli (`button`, `a`, `input` dengan `label`), ikon Lucide dengan `aria-label` untuk tombol tanpa teks.
- Token dipasang sebagai CSS variable untuk tema shadcn/ui.
- Semua angka gizi dan data pengguna di mockup adalah contoh. Jangan dijadikan seed data.
