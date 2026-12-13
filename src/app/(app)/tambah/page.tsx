import { redirect } from "next/navigation";
import { FoodSearch } from "@/components/food-search";
import { hasActiveConsent } from "@/lib/consent";
import { formatDateInTimeZone, isValidIsoDate } from "@/lib/date";
import { MEAL_TYPES, type MealType } from "@/lib/diary/types";
import { getProfile } from "@/lib/profile/store";
import { getSessionUser } from "@/lib/session";

type TambahPageProps = {
  searchParams: Promise<{ meal?: string; date?: string }>;
};

export default async function TambahPage({ searchParams }: TambahPageProps) {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const profile = await getProfile(user.id);
  if (!profile) redirect("/tujuan");
  if (!(await hasActiveConsent(user.id))) redirect("/profil");

  const params = await searchParams;
  const meal =
    MEAL_TYPES.find((value) => value === params.meal) ?? "lunch";
  const date =
    params.date && isValidIsoDate(params.date)
      ? params.date
      : formatDateInTimeZone(new Date(), profile.timezone);

  return <FoodSearch meal={meal as MealType} date={date} />;
}
