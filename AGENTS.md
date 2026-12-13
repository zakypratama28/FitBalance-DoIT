# AGENTS.md: SeimbangKu

Instruksi untuk agen coding. Spesifikasi lengkap ada di `README.md`; baca bagian yang relevan sebelum mengerjakan tugas. Untuk semua pekerjaan antarmuka, baca juga `DESIGN.md` dan contoh layar di `desain/`. Untuk pengingat dan Google Kalender, ikuti `PENGINGAT.md`: judul acara netral, scope hanya `calendar.app.created`, token hanya di server.

## Proyek
PWA pencatat kalori dan pendamping diet berbahasa Indonesia. Stack: Next.js (App Router), TypeScript strict, Tailwind + shadcn/ui, PostgreSQL + Drizzle, Better Auth, Zod, Vitest, Playwright, Docker Compose.

## Cara kerja
1. Untuk tugas yang lebih dari satu file, tulis rencana singkat dulu.
2. Kerjakan hanya yang diminta. Jangan menambah fitur atau dependensi tanpa menjelaskan alasannya.
3. Logika di `src/lib/engine`, `src/lib/safety`, dan `src/lib/recommend`: tulis test dulu.
4. Sebelum menyatakan selesai, jalankan lint, typecheck, test, dan build. Laporkan hasil asli, termasuk yang gagal.
5. Jangan menghapus atau melemahkan test agar lulus.
6. Kalau README ambigu atau bertentangan, tanyakan. Jangan menebak.

## Struktur
- `src/app` halaman dan API
- `src/components` UI
- `src/lib/engine` rumus murni (tanpa I/O)
- `src/lib/safety` aturan skrining
- `src/lib/recommend` filter dan skor
- `src/lib/food` adaptor sumber data
- `src/db` schema, migrasi, seed

## Aturan domain (tidak boleh dilanggar)
- Jangan mengarang data gizi atau nilai MET. Setiap data makanan punya `source` dan `source_ref`. Data palsu hanya untuk test dan diberi label jelas.
- Target kalori tidak boleh di bawah 1200 (wanita) atau 1500 (pria).
- Tanpa mode defisit untuk: usia di bawah 18, hamil atau menyusui, IMT di bawah 18,5, kondisi medis terkait diet, atau skrining gangguan makan positif.
- Jangan membuat fitur yang menyuruh melewatkan makan atau berolahraga untuk menebus makanan.
- Tanpa streak defisit, tanpa leaderboard berat badan.
- Kalori aktivitas tidak otomatis menambah jatah makan.
- Simpan snapshot gizi pada setiap catatan makanan.

## Keamanan dan privasi
- `user_id` selalu dari sesi. Setiap endpoint data pengguna wajib punya test otorisasi.
- Validasi semua input dengan Zod di server.
- Secret hanya di environment; sediakan `.env.example` tanpa nilai asli.
- Jangan menulis data kesehatan atau token ke log.
- Data kesehatan hanya diproses setelah ada persetujuan yang tersimpan.
- Ke layanan AI, jangan kirim identitas atau data tubuh pengguna.

## Gaya
- Kode dan nama variabel dalam bahasa Inggris; teks antarmuka dalam bahasa Indonesia ("kamu", ramah, tidak menghakimi).
- Mobile-first 360 px, mendukung mode gelap, label form lengkap.
- Commit kecil dengan pesan yang jelas.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
