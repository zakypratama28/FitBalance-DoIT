import { getDb } from "@/db";
import { foodPortions, foods } from "@/db/schema";
import type { CustomFoodInput } from "@/lib/validation/food";

export async function createCustomFood(
  userId: string,
  input: CustomFoodInput,
) {
  return getDb().transaction(async (tx) => {
    const [food] = await tx
      .insert(foods)
      .values({
        name: input.name,
        aliases: input.aliases,
        kcal100g: input.kcal100g,
        protein100g: input.protein100g,
        fat100g: input.fat100g,
        carb100g: input.carb100g,
        fiber100g: input.fiber100g ?? null,
        sugar100g: input.sugar100g ?? null,
        sodiumMg100g: input.sodiumMg100g ?? null,
        tags: input.tags,
        source: "user",
        sourceRef: "input pengguna",
        verified: false,
        ownerId: userId,
      })
      .returning();

    if (!food) {
      throw new Error("Gagal menyimpan makanan");
    }

    const portions =
      input.portions.length > 0
        ? await tx
            .insert(foodPortions)
            .values(
              input.portions.map((portion) => ({
                foodId: food.id,
                label: portion.label,
                grams: portion.grams,
              })),
            )
            .returning()
        : [];

    return { ...food, portions };
  });
}
