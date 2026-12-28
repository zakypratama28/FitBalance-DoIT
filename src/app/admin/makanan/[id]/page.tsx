import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminFoodForm } from "@/components/admin/admin-food-form";
import { getAdminFood } from "@/lib/food/admin";

type AdminEditFoodPageProps = {
  params: Promise<{ id: string }>;
};

function num(value: number | null | undefined) {
  return value == null ? "" : String(value);
}

export default async function AdminEditFoodPage({ params }: AdminEditFoodPageProps) {
  const { id } = await params;
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) notFound();

  const food = await getAdminFood(parsedId.data);
  if (!food) notFound();

  return (
    <>
      <div>
        <h2 className="text-[26px] font-extrabold tracking-tight">Ubah makanan</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{food.name}</p>
      </div>
      <AdminFoodForm
        initial={{
          id: food.id,
          name: food.name,
          slug: food.slug ?? "",
          aliases: food.aliases.join(", "),
          tags: food.tags.join(", "),
          kcal100g: num(food.kcal100g),
          protein100g: num(food.protein100g),
          fat100g: num(food.fat100g),
          carb100g: num(food.carb100g),
          fiber100g: num(food.fiber100g),
          sugar100g: num(food.sugar100g),
          sodiumMg100g: num(food.sodiumMg100g),
          source: food.source,
          sourceRef: food.sourceRef,
          verified: food.verified,
          portions: food.portions.map((portion) => ({
            label: portion.label,
            grams: String(portion.grams),
          })),
        }}
      />
    </>
  );
}
