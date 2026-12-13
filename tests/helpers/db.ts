import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const databaseUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

if (databaseUrl) {
  process.env.DATABASE_URL = databaseUrl;
}

export const hasDatabase = Boolean(databaseUrl);

let migration: Promise<void> | undefined;

export function migrateTestDb() {
  migration ??= (async () => {
    if (!databaseUrl) {
      throw new Error("TEST_DATABASE_URL atau DATABASE_URL belum diisi");
    }

    const client = postgres(databaseUrl, { max: 1 });
    try {
      await migrate(drizzle(client), { migrationsFolder: "drizzle" });
    } finally {
      await client.end();
    }
  })();

  return migration;
}
