# Pengembangan SeimbangKu

Spesifikasi produk ada di `README.md`. Panduan tampilan di `DESIGN.md`.

## Prasyarat

- Node.js 22 atau lebih baru (disarankan 22.13+)
- npm 10 atau lebih baru
- Docker Desktop

ESLint 9 dan Vitest 4 dipilih karena Node 22.11 belum didukung ESLint 10 dan Vitest 5. Naikkan saat Node diperbarui.

## Perintah

```bash
npm ci
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm run test
npm run test:integration   # butuh database uji
npm run build
npm run test:e2e
```

E2E memakai Playwright. Pasang Chromium sekali:

```bash
npx playwright install chromium
```

## Database

```bash
Copy-Item .env.example .env
docker compose up -d db db-test
npm run db:generate   # setelah tabel ditambahkan di src/db/schema.ts
npm run db:migrate
```

- Aplikasi: `postgres://seimbangku:seimbangku@localhost:5434/seimbangku`
- Database uji: `localhost:5433/seimbangku_test`
- `npm test` menjalankan unit test tanpa database.
- `npm run test:integration` memakai `TEST_DATABASE_URL` dan butuh `docker compose up -d db-test`.

Jalankan seluruh stack, termasuk build aplikasi:

```bash
docker compose up --build
curl http://localhost:3000/api/health
```

Compose menjalankan layanan `migrate` sebelum aplikasi, jadi migrasi database otomatis pada stack Docker.

## Demo

```bash
npm run db:import-foods
npm run demo:seed
```

Akun demo memakai `DEMO_EMAIL` dan `DEMO_PASSWORD` dari `.env`. Jalankan `npm run demo:seed` lagi untuk mengembalikan data demo ke kondisi awal.

Akses dari HP di Wi-Fi yang sama:

1. Isi `BETTER_AUTH_TRUSTED_ORIGINS=http://<IP-LAN-laptop>:3000` di `.env`.
2. Jalankan `docker compose up -d --build`.
3. Buka `http://<IP-LAN-laptop>:3000` dari HP.
4. Izinkan port 3000 di firewall Windows bila diminta.

IP LAN bisa dilihat dengan `ipconfig`. Demo dari HP tidak memakai barcode/kamera.

Port 5434, 5433, dan 3000 harus kosong.
