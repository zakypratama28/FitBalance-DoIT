import "dotenv/config";

// Semua tes integrasi memakai database uji, bukan database pengembangan.
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
