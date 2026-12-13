import { and, asc, eq, inArray, isNull, or } from "drizzle-orm";
import { getDb } from "@/db";
import {
  dailyTargets,
  foodLogItems,
  foodLogs,
  foodPortions,
  foods,
} from "@/db/schema";
import { getProfileContext } from "@/lib/profile/context";
import { rescaleSnapshot, snapshotNutrition } from "./snapshot";
import { sumItems } from "./totals";
import {
  MEAL_TYPES,
  type DiaryTotals,
  type MealType,
} from "./types";

export type DiaryItem = typeof foodLogItems.$inferSelect;
export type DailyTarget = typeof dailyTargets.$inferSelect;

export type DiaryMeal = {
  mealType: MealType;
  items: DiaryItem[];
  totals: DiaryTotals;
};

export async function getDiary(
  userId: string,
  date: string,
): Promise<DiaryMeal[]> {
  const logs = await getDb()
    .select()
    .from(foodLogs)
    .where(and(eq(foodLogs.userId, userId), eq(foodLogs.date, date)));

  const logIds = logs.map((log) => log.id);
  const items =
    logIds.length > 0
      ? await getDb()
          .select()
          .from(foodLogItems)
          .where(inArray(foodLogItems.logId, logIds))
          .orderBy(asc(foodLogItems.createdAt), asc(foodLogItems.id))
      : [];

  return MEAL_TYPES.map((mealType) => {
    const log = logs.find((entry) => entry.mealType === mealType);
    const mealItems = log
      ? items.filter((item) => item.logId === log.id)
      : [];

    return {
      mealType,
      items: mealItems,
      totals: sumItems(mealItems),
    };
  });
}

export async function getFoodForUser(userId: string, foodId: string) {
  const [row] = await getDb()
    .select()
    .from(foods)
    .where(
      and(
        eq(foods.id, foodId),
        or(isNull(foods.ownerId), eq(foods.ownerId, userId)),
      ),
    )
    .limit(1);

  return row ?? null;
}

export async function getFoodWithPortionsForUser(
  userId: string,
  foodId: string,
) {
  const food = await getFoodForUser(userId, foodId);
  if (!food) return null;

  const portions = await getDb()
    .select()
    .from(foodPortions)
    .where(eq(foodPortions.foodId, food.id))
    .orderBy(asc(foodPortions.grams));

  return { ...food, portions };
}

type AddDiaryItemInput = {
  userId: string;
  date: string;
  mealType: MealType;
  foodId: string;
  grams: number;
};

export async function addDiaryItem({
  userId,
  date,
  mealType,
  foodId,
  grams,
}: AddDiaryItemInput) {
  const food = await getFoodForUser(userId, foodId);
  if (!food) return null;

  const snapshot = snapshotNutrition(food, grams);

  return getDb().transaction(async (tx) => {
    const [createdLog] = await tx
      .insert(foodLogs)
      .values({ userId, date, mealType })
      .onConflictDoNothing({
        target: [foodLogs.userId, foodLogs.date, foodLogs.mealType],
      })
      .returning({ id: foodLogs.id });

    let logId = createdLog?.id;
    if (!logId) {
      const [existing] = await tx
        .select({ id: foodLogs.id })
        .from(foodLogs)
        .where(
          and(
            eq(foodLogs.userId, userId),
            eq(foodLogs.date, date),
            eq(foodLogs.mealType, mealType),
          ),
        )
        .limit(1);
      logId = existing?.id;
    }

    if (!logId) {
      throw new Error("Gagal membuat catatan makan");
    }

    const [item] = await tx
      .insert(foodLogItems)
      .values({
        logId,
        foodId: food.id,
        nameSnapshot: food.name,
        ...snapshot,
      })
      .returning();

    if (!item) {
      throw new Error("Gagal menyimpan makanan");
    }

    return item;
  });
}

async function getOwnedItem(userId: string, itemId: string) {
  const [row] = await getDb()
    .select({ item: foodLogItems })
    .from(foodLogItems)
    .innerJoin(foodLogs, eq(foodLogItems.logId, foodLogs.id))
    .where(and(eq(foodLogItems.id, itemId), eq(foodLogs.userId, userId)))
    .limit(1);

  return row?.item ?? null;
}

export async function updateDiaryItem(
  userId: string,
  itemId: string,
  grams: number,
) {
  const item = await getOwnedItem(userId, itemId);
  if (!item) return null;

  const snapshot = rescaleSnapshot(item, grams);
  const [updated] = await getDb()
    .update(foodLogItems)
    .set(snapshot)
    .where(eq(foodLogItems.id, item.id))
    .returning();

  return updated ?? null;
}

export async function deleteDiaryItem(userId: string, itemId: string) {
  const item = await getOwnedItem(userId, itemId);
  if (!item) return false;

  await getDb().delete(foodLogItems).where(eq(foodLogItems.id, item.id));
  return true;
}

export async function getOrCreateDailyTarget(
  userId: string,
  date: string,
): Promise<DailyTarget | null> {
  const context = await getProfileContext(userId);
  if (!context.plan) return null;

  const [existing] = await getDb()
    .select()
    .from(dailyTargets)
    .where(and(eq(dailyTargets.userId, userId), eq(dailyTargets.date, date)))
    .limit(1);

  if (existing) return existing;

  const values = {
    userId,
    date,
    kcal: Math.round(context.plan.targetKcal),
    proteinG: Math.round(context.plan.macros.proteinG),
    fatG: Math.round(context.plan.macros.fatG),
    carbG: Math.round(context.plan.macros.carbG),
  };

  const [created] = await getDb()
    .insert(dailyTargets)
    .values(values)
    .onConflictDoNothing({
      target: [dailyTargets.userId, dailyTargets.date],
    })
    .returning();

  if (created) return created;

  const [row] = await getDb()
    .select()
    .from(dailyTargets)
    .where(and(eq(dailyTargets.userId, userId), eq(dailyTargets.date, date)))
    .limit(1);

  return row ?? null;
}
