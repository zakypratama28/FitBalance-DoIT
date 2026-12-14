# Seed data makanan

Isi sendiri dari sumber yang jelas. Jangan mengarang angka gizi.

## Cara pakai

1. Salin template:
   ```bash
   Copy-Item data/seed/foods.template.csv data/seed/foods.csv
   Copy-Item data/seed/portions.template.csv data/seed/portions.csv
   ```
2. Isi satu baris per makanan. Pisahkan alias/tag dengan `|`, contoh `beras|nasi putih`.
3. `source` dan `source_ref` wajib. Contoh `tkpi` + halaman/buku, atau `usda` + FDC ID.
4. Isi `portions.csv` bila ada porsi rumah tangga. `food_slug` harus ada di `foods.csv`.
5. Impor:
   ```bash
   npm run db:import-foods
   ```
   Atau tentukan file lain:
   ```bash
   npm run db:import-foods -- data/seed/foods.csv data/seed/portions.csv
   ```

Importer menandai baris seed sebagai `verified: true` karena kamu yang memeriksa sumbernya. Makanan buatan pengguna lewat aplikasi tetap `verified: false`.

## Kolom

| Kolom | Isi |
|---|---|
| `slug` | unik, huruf kecil/angka/tanda hubung |
| `kcal_100g` | kkal per 100 g |
| `protein_100g`, `fat_100g`, `carb_100g` | gram per 100 g |
| `fiber_100g`, `sugar_100g`, `sodium_mg_100g` | boleh kosong bila tidak diketahui |
| `source` | misalnya `tkpi`, `usda`, `resep` |
| `source_ref` | rujukan spesifik, bukan nama situs saja |

Open Food Facts tidak masuk seed ini; tabelnya dipisah pada fase barcode. File di `tests/fixtures/*.fake.csv` hanya data palsu untuk test.

## Aktivitas

`activities.csv` berisi 12 nilai MET dari README 5.10 (2024 Adult Compendium). Migrasi `0004` mengisi tabel `activities`; tidak perlu impor terpisah. Jangan mengubah nilai tanpa mencatat sumbernya.
