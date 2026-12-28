import { asc, count, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { activities, foodPortions, foods } from "@/db/schema";
import type {
  AdminActivityInput,
  AdminActivityUpdateInput,
  AdminFoodInput,
} from "@/lib/validation/admin";

export type AdminFood = typeof foods.$inferSelect & {
  portions: { label: string; grams: number }[];
};

export function pgErrorCode(error: unknown): string | undefined {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current && typeof current === "object"; depth++) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string") return code;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}

function slugify(value: string) {
  const base = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "makanan";
}

async function attachPortions(rows: (typeof foods.$inferSelect)[]): Promise<AdminFood[]> {
  if (rows.length === 0) return [];
  const portions = await getDb()
    .select()
    .from(foodPortions)
    .where(
      inArray(
        foodPortions.foodId,
        rows.map((row) => row.id),
      ),
    )
    .orderBy(asc(foodPortions.grams), asc(foodPortions.label));

  const byFood = new Map<string, { label: string; grams: number }[]>();
  for (const portion of portions) {
    const list = byFood.get(portion.foodId) ?? [];
    list.push({ label: portion.label, grams: portion.grams });
    byFood.set(portion.foodId, list);
  }

  return rows.map((row) => ({
    ...row,
    portions: byFood.get(row.id) ?? [],
  }));
}

export async function listAdminFoods(query = "", limit = 200): Promise<AdminFood[]> {
  const trimmed = query.trim();
  const pattern = `%${trimmed}%`;
  const rows = await getDb()
    .select()
    .from(foods)
    .where(
      trimmed
        ? or(
            ilike(foods.name, pattern),
            ilike(foods.slug, pattern),
            sql`array_to_string(${foods.aliases}, ' ') ILIKE ${pattern}`,
          )
        : undefined,
    )
    .orderBy(asc(foods.name))
    .limit(Math.min(Math.max(limit, 1), 500));
  return attachPortions(rows);
}

export async function getAdminFood(id: string): Promise<AdminFood | null> {
  const [row] = await getDb()
    .select()
    .from(foods)
    .where(eq(foods.id, id))
    .limit(1);
  if (!row) return null;
  const [food] = await attachPortions([row]);
  return food ?? null;
}

function foodValues(input: AdminFoodInput) {
  return {
    name: input.name.trim(),
    aliases: input.aliases,
    kcal100g: input.kcal100g,
    protein100g: input.protein100g,
    fat100g: input.fat100g,
    carb100g: input.carb100g,
    fiber100g: input.fiber100g ?? null,
    sugar100g: input.sugar100g ?? null,
    sodiumMg100g: input.sodiumMg100g ?? null,
    tags: input.tags,
    source: input.source.trim(),
    sourceRef: input.sourceRef.trim(),
    verified: input.verified,
  };
}

export async function createAdminFood(input: AdminFoodInput): Promise<AdminFood> {
  const db = getDb();
  const id = await db.transaction(async (tx) => {
    let slug = input.slug?.trim() || slugify(input.name);
    if (!input.slug?.trim()) {
      const existing = await tx
        .select({ slug: foods.slug })
        .from(foods)
        .where(sql`${foods.slug} = ${slug} OR ${foods.slug} LIKE ${`${slug}-%`}`);
      const taken = new Set(existing.map((row) => row.slug));
      let candidate = slug;
      let suffix = 2;
      while (taken.has(candidate)) {
        candidate = `${slug}-${suffix}`;
        suffix += 1;
      }
      slug = candidate;
    }

    const [saved] = await tx
      .insert(foods)
      .values({ ...foodValues(input), slug, ownerId: null })
      .returning({ id: foods.id });
    if (!saved) throw new Error("Gagal menyimpan makanan");

    if (input.portions.length > 0) {
      await tx.insert(foodPortions).values(
        input.portions.map((portion) => ({
          foodId: saved.id,
          label: portion.label.trim(),
          grams: portion.grams,
        })),
      );
    }
    return saved.id;
  });

  const food = await getAdminFood(id);
  if (!food) throw new Error("Gagal membaca makanan tersimpan");
  return food;
}

export async function updateAdminFood(
  id: string,
  input: AdminFoodInput,
): Promise<AdminFood | null> {
  const db = getDb();
  const updated = await db.transaction(async (tx) => {
    const [current] = await tx
      .select({ id: foods.id, slug: foods.slug })
      .from(foods)
      .where(eq(foods.id, id))
      .limit(1);
    if (!current) return false;

    const slug = input.slug?.trim() || current.slug;
    await tx
      .update(foods)
      .set({ ...foodValues(input), slug })
      .where(eq(foods.id, id));

    await tx.delete(foodPortions).where(eq(foodPortions.foodId, id));
    if (input.portions.length > 0) {
      await tx.insert(foodPortions).values(
        input.portions.map((portion) => ({
          foodId: id,
          label: portion.label.trim(),
          grams: portion.grams,
        })),
      );
    }
    return true;
  });

  if (!updated) return null;
  return getAdminFood(id);
}

export async function deleteAdminFood(id: string): Promise<boolean> {
  const rows = await getDb()
    .delete(foods)
    .where(eq(foods.id, id))
    .returning({ id: foods.id });
  return rows.length > 0;
}

export async function listAdminActivities() {
  return getDb().select().from(activities).orderBy(asc(activities.name));
}

export async function createAdminActivity(input: AdminActivityInput) {
  const [row] = await getDb()
    .insert(activities)
    .values({ code: input.code.trim(), name: input.name.trim(), met: input.met })
    .returning();
  return row ?? null;
}

export async function updateAdminActivity(
  code: string,
  input: AdminActivityUpdateInput,
) {
  const [row] = await getDb()
    .update(activities)
    .set({ name: input.name.trim(), met: input.met })
    .where(eq(activities.code, code))
    .returning();
  return row ?? null;
}

export async function deleteAdminActivity(code: string): Promise<"deleted" | "missing" | "in_use"> {
  try {
    const rows = await getDb()
      .delete(activities)
      .where(eq(activities.code, code))
      .returning({ code: activities.code });
    return rows.length > 0 ? "deleted" : "missing";
  } catch (error) {
    if (pgErrorCode(error) === "23503") return "in_use";
    throw error;
  }
}

export async function getAdminStats() {
  const [foodCount] = await getDb().select({ value: count() }).from(foods);
  const [portionCount] = await getDb().select({ value: count() }).from(foodPortions);
  const [activityCount] = await getDb().select({ value: count() }).from(activities);
  return {
    foods: Number(foodCount?.value ?? 0),
    portions: Number(portionCount?.value ?? 0),
    activities: Number(activityCount?.value ?? 0),
  };
}

export type CatalogPayload = {
  foods: {
    slug: string;
    name: string;
    aliases: string[];
    kcal100g: number;
    protein100g: number;
    fat100g: number;
    carb100g: number;
    fiber100g: number | null;
    sugar100g: number | null;
    sodiumMg100g: number | null;
    tags: string[];
    source: string;
    sourceRef: string;
    verified: boolean;
    portions: { label: string; grams: number }[];
  }[];
  activities: { code: string; name: string; met: number }[];
};

/** Katalog publik untuk sinkronisasi aplikasi Android. Tanpa data kesehatan. */
export async function getCatalog(): Promise<CatalogPayload> {
  const rows = await getDb()
    .select()
    .from(foods)
    .where(isNull(foods.ownerId))
    .orderBy(asc(foods.name));
  const withPortions = await attachPortions(rows);
  const activityRows = await getDb().select().from(activities).orderBy(asc(activities.name));

  return {
    foods: withPortions.map((food) => ({
      slug: food.slug!,
      name: food.name,
      aliases: food.aliases,
      kcal100g: food.kcal100g,
      protein100g: food.protein100g,
      fat100g: food.fat100g,
      carb100g: food.carb100g,
      fiber100g: food.fiber100g,
      sugar100g: food.sugar100g,
      sodiumMg100g: food.sodiumMg100g,
      tags: food.tags,
      source: food.source,
      sourceRef: food.sourceRef,
      verified: food.verified,
      portions: food.portions,
    })),
    activities: activityRows.map((activity) => ({
      code: activity.code,
      name: activity.name,
      met: activity.met,
    })),
  };
}
