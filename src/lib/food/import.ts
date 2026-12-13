import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { foodPortions, foods } from "@/db/schema";
import type { FoodCsvRow, PortionCsvRow } from "./csv";

export type ImportResult = {
  foods: number;
  portions: number;
};

export async function importFoods(
  foodRows: FoodCsvRow[],
  portionRows: PortionCsvRow[],
): Promise<ImportResult> {
  const slugs = new Set(foodRows.map((food) => food.slug));

  for (const portion of portionRows) {
    if (!slugs.has(portion.food_slug)) {
      throw new Error(
        `Porsi ${portion.label} memakai food_slug yang tidak ada: ${portion.food_slug}`,
      );
    }
  }

  const portionsBySlug = new Map<string, PortionCsvRow[]>();
  for (const portion of portionRows) {
    const list = portionsBySlug.get(portion.food_slug) ?? [];
    list.push(portion);
    portionsBySlug.set(portion.food_slug, list);
  }

  return getDb().transaction(async (tx) => {
    let portionCount = 0;

    for (const food of foodRows) {
      const values = {
        slug: food.slug,
        name: food.name,
        aliases: food.aliases,
        kcal100g: food.kcal_100g,
        protein100g: food.protein_100g,
        fat100g: food.fat_100g,
        carb100g: food.carb_100g,
        fiber100g: food.fiber_100g,
        sugar100g: food.sugar_100g,
        sodiumMg100g: food.sodium_mg_100g,
        tags: food.tags,
        source: food.source,
        sourceRef: food.source_ref,
        verified: true,
        ownerId: null,
      };

      const [saved] = await tx
        .insert(foods)
        .values(values)
        .onConflictDoUpdate({ target: foods.slug, set: values })
        .returning({ id: foods.id });

      if (!saved) {
        throw new Error(`Gagal menyimpan makanan ${food.slug}`);
      }

      await tx
        .delete(foodPortions)
        .where(eq(foodPortions.foodId, saved.id));

      const portions = portionsBySlug.get(food.slug) ?? [];
      if (portions.length > 0) {
        await tx.insert(foodPortions).values(
          portions.map((portion) => ({
            foodId: saved.id,
            label: portion.label,
            grams: portion.grams,
          })),
        );
        portionCount += portions.length;
      }
    }

    return { foods: foodRows.length, portions: portionCount };
  });
}
