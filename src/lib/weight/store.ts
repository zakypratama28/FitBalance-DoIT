import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  foodLogItems,
  foodLogs,
  weightLogs,
} from "@/db/schema";

export async function getWeightLogs(userId: string) {
  return getDb()
    .select()
    .from(weightLogs)
    .where(eq(weightLogs.userId, userId))
    .orderBy(asc(weightLogs.date));
}

export async function upsertWeight(
  userId: string,
  date: string,
  weightKg: number,
) {
  const [row] = await getDb()
    .insert(weightLogs)
    .values({ userId, date, weightKg })
    .onConflictDoUpdate({
      target: [weightLogs.userId, weightLogs.date],
      set: { weightKg, createdAt: new Date() },
    })
    .returning();

  if (!row) {
    throw new Error("Gagal menyimpan berat badan");
  }

  return row;
}

export async function getWeeklyIntakeSummary(
  userId: string,
  startDate: string,
  endDate: string,
) {
  const rows = await getDb()
    .select({
      date: foodLogs.date,
      kcal: sql<number>`coalesce(sum(${foodLogItems.kcalSnapshot}), 0)`,
    })
    .from(foodLogs)
    .innerJoin(foodLogItems, eq(foodLogItems.logId, foodLogs.id))
    .where(
      and(
        eq(foodLogs.userId, userId),
        gte(foodLogs.date, startDate),
        lte(foodLogs.date, endDate),
      ),
    )
    .groupBy(foodLogs.date);

  const daysLogged = rows.length;
  const averageKcal =
    daysLogged > 0
      ? rows.reduce((total, row) => total + Number(row.kcal), 0) / daysLogged
      : 0;

  return { daysLogged, averageKcal };
}
