# Deploy SeimbangKu (VPS + Cloudflare Tunnel)

Produksi berjalan di VPS `150.109.20.178` (Ubuntu 24.04, Docker Compose), folder `/opt/seimbangku`, dengan Cloudflare Tunnel yang sudah terpasang sebagai service.

- URL publik yang aktif: **https://fitdo.pertamaport.my.id** → `http://localhost:3000` (published application di Cloudflare Tunnel).
- Domain `fitdo.teentation.my.id` belum punya DNS record; jika nanti dipakai, tambahkan route yang sama di Cloudflare lalu ubah `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS` di `.env` VPS dan `API_BASE_URL` saat build Android.
- App hanya listen di `127.0.0.1:3000`; PostgreSQL tidak diekspos ke publik.

## File penting di VPS

- `/opt/seimbangku/.env` (izin 600, tidak masuk git): `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS`, `ADMIN_EMAILS`, opsional Google Calendar.
- `docker-compose.prod.yml`: `db`, `migrate` (jalan sekali sebelum app), `seeder` (profil `tools` untuk impor data/seed), `app`.
- `ADMIN_EMAILS=admin@seimbangku.local` — daftar email admin dashboard. Email ini boleh berupa alamat semu (tanpa verifikasi email); saat mendaftar di aplikasi/web gunakan `admin@seimbangku.local` sebagai "username" + kata sandi pilihanmu, maka menu **Dashboard admin** muncul di Profil dan `/admin` bisa dibuka. Ganti nilai ini bila ingin email lain.

## Perintah operasional

Jalankan dari VPS di `/opt/seimbangku`:

```bash
# deploy / update kode
git pull
docker compose -f docker-compose.prod.yml up -d --build

# cek kesehatan
curl -sS http://127.0.0.1:3000/api/health
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f app

# impor/segarkan 30 makanan + 32 porsi seed (idempoten)
docker compose -f docker-compose.prod.yml --profile tools build seeder
docker compose -f docker-compose.prod.yml --profile tools run --rm --no-deps seeder

# backup database
docker exec seimbangku-prod-db-1 pg_dump -U seimbangku seimbangku > backup-$(date +%F).sql
```

Hapus akun uji yang tidak dipakai:

```bash
docker exec seimbangku-prod-db-1 psql -U seimbangku -d seimbangku \
  -c "DELETE FROM \"user\" WHERE email LIKE 'uji-%@example.com';"
```

## Dashboard admin (`/admin`)

Login dengan akun yang emailnya ada di `ADMIN_EMAILS`.

- **Ringkasan**: jumlah makanan, porsi, aktivitas.
- **Makanan**: cari, tambah, ubah, hapus; atur gizi, alias, tag, `source`, `source_ref`, status terverifikasi, dan porsi rumah tangga. Setiap makanan wajib punya sumber.
- **Aktivitas**: ubah nama/MET, tambah, hapus (hapus ditolak jika sudah tercatat di riwayat).
- Perubahan katalog publik otomatis tersedia di `/api/catalog`; aplikasi Android menyinkronkannya saat online. Data kesehatan pengguna tidak ditampilkan di admin.

## Keamanan

- Jangan commit `.env`, `key.properties`, atau file keystore.
- Simpan backup `flutter_app/android/keystore/seimbangku-release.jks` + `key.properties`; tanpa itu APK update tidak bisa menimpa instalasi lama.
- Rate limit Better Auth aktif saat `NODE_ENV=production`; sesi Android memakai Bearer token dan `DELETE /api/account` mewajibkan kata sandi.
- `ADMIN_EMAILS` kosong = dashboard admin nonaktif.
