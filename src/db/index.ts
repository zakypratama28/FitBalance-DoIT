import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function createDb(): PostgresJsDatabase<typeof schema> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const client = postgres(connectionString, { max: 10 });
  return drizzle(client, { schema });
}

const globalForDb = globalThis as unknown as {
  db?: PostgresJsDatabase<typeof schema>;
};

export function getDb() {
  globalForDb.db ??= createDb();
  return globalForDb.db;
}
