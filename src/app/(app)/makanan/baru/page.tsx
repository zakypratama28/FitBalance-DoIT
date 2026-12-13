import { redirect } from "next/navigation";
import { hasActiveConsent } from "@/lib/consent";
import { formatDateInTimeZone, isValidIsoDate } from "@/lib/date";
import { MEAL_TYPES } from "@/lib/diary/types";
import { getProfile } from "@/lib/profile/store";
import { getSessionUser } from "@/lib/session";
import { CustomFoodForm } from "./custom-food-form";

type MakananBaruPageProps = {
  searchParams: Promise<{ meal?: string; date?: string }>;
};

export default async function MakananBaruPage({
  searchParams,
}: MakananBaruPageProps) {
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

  return <CustomFoodForm meal={meal} date={date} />;
}
