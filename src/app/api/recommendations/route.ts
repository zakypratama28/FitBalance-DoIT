import { hasActiveConsent } from "@/lib/consent";
import {
  formatDateInTimeZone,
  isValidIsoDate,
} from "@/lib/date";
import { MEAL_TYPES, type MealType } from "@/lib/diary/types";
import { mealForTime } from "@/lib/diary/meal-time";
import { getProfile } from "@/lib/profile/store";
import { buildRecommendations } from "@/lib/recommend/service";
import { getRequestUser } from "@/lib/session";

export async function GET(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!(await hasActiveConsent(user.id))) {
    return Response.json({ error: "consent_required" }, { status: 403 });
  }

  const profile = await getProfile(user.id);
  if (!profile) {
    return Response.json({ error: "profile_required" }, { status: 409 });
  }

  const url = new URL(request.url);
  const date =
    url.searchParams.get("date") ??
    formatDateInTimeZone(new Date(), profile.timezone);

  if (!isValidIsoDate(date)) {
    return Response.json({ error: "invalid_date" }, { status: 400 });
  }

  const mealParam = url.searchParams.get("meal");
  const meal: MealType =
    MEAL_TYPES.find((value) => value === mealParam) ??
    mealForTime(new Date(), profile.timezone);

  const excludeTags = (url.searchParams.get("exclude") ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 10);
  const dietParam = url.searchParams.get("diet");
  const diet =
    dietParam === "vegetarian" || dietParam === "halal" ? dietParam : null;

  const data = await buildRecommendations({
    userId: user.id,
    date,
    filters: { meal, excludeTags, diet },
  });

  if (!data) {
    return Response.json({
      date,
      meal,
      status: "no-numbers",
      message: "Angka target sedang disembunyikan.",
      recommendations: [],
    });
  }

  return Response.json({
    date,
    meal,
    remainingKcal: data.remainingKcal,
    ...data.result,
  });
}
