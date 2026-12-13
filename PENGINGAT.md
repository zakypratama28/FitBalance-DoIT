# PENGINGAT.md: Pengingat lewat Google Kalender

Spesifikasi modul M9. Dibaca bersama `README.md`, `DESIGN.md`, dan `AGENTS.md`. Kode acuan ada di `contoh-kode/reminder/`.

## 1. Lingkup

Pengingat berulang untuk sarapan, makan siang, makan malam (harian), dan timbang (tiap Senin, mati secara default). Semuanya opt-in. Ada tiga cara, kerjakan berurutan:

| Tahap | Cara | Perlu OAuth | Kelebihan | Kekurangan |
|---|---|---|---|---|
| A | Unduh file `.ics` | Tidak | Tidak minta akses apa pun, bisa untuk aplikasi kalender lain | Ubah jam harus diimpor ulang. Pengaturan notifikasi di file bisa diabaikan aplikasi kalender |
| B | Tautan "Tambah ke Google Kalender" | Tidak | Paling cepat dibuat | Satu acara per ketukan. Format tautan bukan API resmi, pengulangan perlu diuji di HP |
| C | Sinkron lewat Google Calendar API | Ya | Jam berubah otomatis, bisa diputus dari aplikasi | Perlu pengaturan Google Cloud dan verifikasi |

Tahap A dan B sudah cukup untuk uji pengguna. Layar di mockup (14 sampai 16) menggambarkan tahap C ditambah tombol `.ics`.

## 2. Aturan yang tidak boleh dilanggar

- Judul dan isi acara netral. Tidak ada kalori, berat, target, atau kata "diet".
- Izin kalender diminta saat pengguna menekan "Hubungkan", bukan saat daftar.
- Hanya scope `https://www.googleapis.com/auth/calendar.app.created`. Scope ini untuk membuat kalender sekunder dan mengelola acara di dalamnya, jadi aplikasi tidak perlu membaca agenda lain.
- Token hanya di server, dienkripsi di database, tidak masuk log.
- Hapus akun juga menghapus kalender SeimbangKu dan mencabut token.

## 3. Pengaturan Google Cloud (tahap C)

1. Buat project, aktifkan **Google Calendar API**.
2. Atur layar persetujuan OAuth: nama aplikasi, email dukungan, domain, tautan kebijakan privasi.
3. Tambahkan scope di atas. Cek di Cloud Console apakah scope itu ditandai sensitif, karena itu menentukan proses verifikasi. Halaman dokumentasi yang saya buka tidak menyebutkan klasifikasinya.
4. Buat OAuth Client jenis Web. Redirect URI: `{APP_URL}/api/auth/callback/google`.
5. Selama status publikasi masih **Testing** dengan tipe pengguna External, hanya pengguna uji yang bisa masuk dan refresh token untuk scope kalender kedaluwarsa dalam 7 hari. Publikasikan sebelum rilis.

Variabel `.env`: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL`.

## 4. Auth (Better Auth)

- Aktifkan `account.encryptOAuthTokens: true` (default-nya `false`).
- Di provider Google, set `accessType: "offline"` agar dapat refresh token. Lihat dokumentasi provider Google untuk `prompt`.
- Saat "Hubungkan": `authClient.linkSocial({ provider: "google", scopes: [SCOPE] })`.
- Di server: `auth.api.getAccessToken({ body: { accountId }, headers })`. Token yang kedaluwarsa diperbarui otomatis. Bentuk parameternya berbeda antar versi, jadi cocokkan dengan versi yang terpasang.
- Pengguna yang daftar dengan email juga harus bisa menautkan akun Google, walau emailnya berbeda. Cek opsi account linking.

## 5. Data

| Tabel | Kolom |
|---|---|
| reminders | user_id, kind, time ("HH:mm"), time_zone, enabled. Unik per (user_id, kind) |
| calendar_links | user_id, calendar_id, event_ids (jsonb), connected_at, last_synced_at, last_error |

## 6. API

| Method | Endpoint | Fungsi |
|---|---|---|
| GET, PUT | /api/reminders | Baca dan simpan jadwal. PUT memicu sinkron bila terhubung |
| GET | /api/reminders.ics | Unduh jadwal aktif |
| POST | /api/calendar/connect | Setelah izin diberikan: buat kalender, lalu sinkron |
| DELETE | /api/calendar | Hapus kalender, cabut token, hapus baris calendar_links |

Semua endpoint memakai `user_id` dari sesi.

## 7. Kasus yang harus ditangani

| Kasus | Perilaku |
|---|---|
| Pengguna menolak izin | Kembali ke layar Pengingat, tawarkan `.ics` |
| Token dicabut atau kedaluwarsa | Tampilkan "Sambungan terputus", tombol hubungkan lagi |
| Acara dihapus manual di Google | Dibuat ulang (sudah ditangani `syncReminders`) |
| Kalender SeimbangKu dihapus manual | Saat POST acara gagal 404, buat kalender baru lalu sinkron ulang |
| Sinkron gagal di tengah | Simpan id lewat `onSaved`, ulangi tanpa membuat duplikat |
| Tombol ditekan dua kali | Kunci per pengguna di server agar kalender tidak dibuat dua kali |
| Kena batas kuota (403 atau 429) | Coba lagi dengan jeda bertambah |

## 8. Kode acuan

| File | Isi |
|---|---|
| `reminder.ts` | Waktu, pengulangan, tautan Google Kalender, file `.ics`, bentuk acara API |
| `google-sync.ts` | Buat kalender, sinkron, putuskan |
| `reminder.test.ts` | 13 tes Vitest |

Yang sudah diuji: tes lulus, cek tipe TypeScript strict lulus, contoh `.ics` terbaca oleh pustaka Python `icalendar`. Yang **belum** diuji: panggilan ke Google yang sebenarnya, impor `.ics` di HP, dan tautan tahap B di aplikasi Kalender. Zona waktu yang didukung hanya WIB, WITA, dan WIT.

## 9. Prompt untuk opencode

```
Baca PENGINGAT.md dan contoh-kode/reminder/. Kerjakan tahap A dan B dulu:
pindahkan reminder.ts ke src/lib/reminder/, jalankan tesnya, buat tabel
reminders, endpoint /api/reminders dan /api/reminders.ics, lalu layar Pengingat
sesuai DESIGN.md. Jangan sentuh OAuth. Tampilkan rencana dulu.
```

```
Kerjakan tahap C sesuai PENGINGAT.md bagian 3 sampai 7. Pakai google-sync.ts.
Token tidak boleh sampai ke browser atau log. Tambahkan test untuk kepemilikan
data, izin ditolak, dan kalender yang dihapus manual.
```

## 10. Sumber

- https://developers.google.com/workspace/calendar/api/auth
- https://developers.google.com/workspace/calendar/api/v3/reference/events/insert
- https://developers.google.com/workspace/calendar/api/v3/reference/calendars/insert
- https://developers.google.com/workspace/calendar/api/v3/reference/calendars/delete
- https://developers.google.com/identity/protocols/oauth2
- https://www.better-auth.com/docs/concepts/oauth
- https://www.better-auth.com/docs/authentication/google
- https://www.better-auth.com/docs/reference/options
- https://github.com/InteractionDesignFoundation/add-event-to-calendar-docs/blob/main/services/google.md (dokumentasi komunitas untuk format tautan)
