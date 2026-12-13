# Pengembangan SeimbangKu

Spesifikasi produk ada di `README.md`. Panduan tampilan di `DESIGN.md`.

## Prasyarat

- Node.js 22 atau lebih baru (disarankan 22.13+)
- npm 10 atau lebih baru
- Docker Desktop (dibutuhkan mulai T2)

ESLint 9 dan Vitest 4 dipilih karena Node 22.11 belum didukung ESLint 10 dan Vitest 5. Naikkan saat Node diperbarui.

## Perintah

```bash
npm ci
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm run test
npm run build
```

E2E (Playwright, Chromium): pasang peramban sekali, lalu jalankan.

```bash
npx playwright install chromium
npm run test:e2e
```

Database, variabel lingkungan, dan `docker compose` ditambahkan pada T2.
