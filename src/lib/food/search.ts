import { and, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { foodPortions, foods } from "@/db/schema";

export type FoodWithPortions = typeof foods.$inferSelect & {
  portions: (typeof foodPortions.$inferSelect)[];
};

type SearchFoodsInput = {
  userId: string;
  query: string;
  limit?: number;
};

export async function searchFoods({
  userId,
  query,
  limit = 20,
}: SearchFoodsInput): Promise<FoodWithPortions[]> {
  const trimmed = query.trim();
  const visible = or(isNull(foods.ownerId), eq(foods.ownerId, userId));
  const pattern = `%${trimmed}%`;

  const rows = await getDb()
    .select()
    .from(foods)
    .where(
      trimmed
        ? and(
            visible,
            or(
              ilike(foods.name, pattern),
              sql`array_to_string(${foods.aliases}, ' ') ILIKE ${pattern}`,
            ),
          )
        : visible,
    )
    .orderBy(foods.name)
    .limit(limit);

  if (rows.length === 0) return [];

  const portions = await getDb()
    .select()
    .from(foodPortions)
    .where(inArray(foodPortions.foodId, rows.map((food) => food.id)))
    .orderBy(foodPortions.grams);

  const portionsByFood = new Map<
    string,
    (typeof foodPortions.$inferSelect)[]
  >();
  for (const portion of portions) {
    const list = portionsByFood.get(portion.foodId) ?? [];
    list.push(portion);
    portionsByFood.set(portion.foodId, list);
  }

  return rows.map((food) => ({
    ...food,
    portions: portionsByFood.get(food.id) ?? [],
  }));
}
