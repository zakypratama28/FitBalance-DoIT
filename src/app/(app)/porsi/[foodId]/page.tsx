import { notFound, redirect } from "next/navigation";
import { PortionSheet } from "@/components/portion-sheet";
import { hasActiveConsent } from "@/lib/consent";
import { formatDateInTimeZone, isValidIsoDate } from "@/lib/date";
import {
  getDiary,
  getFoodWithPortionsForUser,
  getOrCreateDailyTarget,
} from "@/lib/diary/store";
import { sumMeals } from "@/lib/diary/totals";
import { MEAL_TYPES, type MealType } from "@/lib/diary/types";
import { getProfile } from "@/lib/profile/store";
import { getSessionUser } from "@/lib/session";

type PorsiPageProps = {
  params: Promise<{ foodId: string }>;
  searchParams: Promise<{ meal?: string; date?: string }>;
};

export default async function PorsiPage({
  params,
  searchParams,
}: PorsiPageProps) {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const profile = await getProfile(user.id);
  if (!profile) redirect("/tujuan");
  if (!(await hasActiveConsent(user.id))) redirect("/profil");

  const [{ foodId }, search] = await Promise.all([params, searchParams]);
  const meal =
    MEAL_TYPES.find((value) => value === search.meal) ?? "lunch";
  const date =
    search.date && isValidIsoDate(search.date)
      ? search.date
      : formatDateInTimeZone(new Date(), profile.timezone);

  const food = await getFoodWithPortionsForUser(user.id, foodId);
  if (!food) notFound();

  const [target, meals] = await Promise.all([
    getOrCreateDailyTarget(user.id, date),
    getDiary(user.id, date),
  ]);
  const remaining = target
    ? target.kcal - sumMeals(meals).kcal
    : null;

  return (
    <PortionSheet
      food={{
        id: food.id,
        name: food.name,
        kcal100g: food.kcal100g,
        protein100g: food.protein100g,
        fat100g: food.fat100g,
        carb100g: food.carb100g,
        source: food.source,
        sourceRef: food.sourceRef,
        portions: food.portions.map((portion) => ({
          id: portion.id,
          label: portion.label,
          grams: portion.grams,
        })),
      }}
      meal={meal as MealType}
      date={date}
      remaining={remaining}
    />
  );
}
