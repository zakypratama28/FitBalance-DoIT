import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import * as schema from "./schema";

function createDb(): PostgresJsDatabase<typeof schema> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const client = postgres(connectionString, { max: 10 });
  globalForDb.client = client;
  return drizzle(client, { schema });
}

const globalForDb = globalThis as unknown as {
  db?: PostgresJsDatabase<typeof schema>;
  client?: Sql;
};

export function getDb() {
  globalForDb.db ??= createDb();
  return globalForDb.db;
}

export async function closeDb() {
  const client = globalForDb.client;
  globalForDb.db = undefined;
  globalForDb.client = undefined;

  if (client) {
    await client.end({ timeout: 5 });
  }
}
