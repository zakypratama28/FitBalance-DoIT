import { hasActiveConsent } from "@/lib/consent";
import { formatDateInTimeZone, isValidIsoDate } from "@/lib/date";
import {
  addDiaryItem,
  getDiary,
  getOrCreateDailyTarget,
} from "@/lib/diary/store";
import { sumMeals } from "@/lib/diary/totals";
import { getProfile } from "@/lib/profile/store";
import { getRequestUser } from "@/lib/session";
import { addDiaryItemSchema } from "@/lib/validation/diary";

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

  const [target, meals] = await Promise.all([
    getOrCreateDailyTarget(user.id, date),
    getDiary(user.id, date),
  ]);

  return Response.json({
    date,
    target,
    meals,
    totals: sumMeals(meals),
  });
}

export async function POST(request: Request) {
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

  const body = await request.json().catch(() => null);
  const parsed = addDiaryItemSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "invalid_input",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  const date =
    parsed.data.date ?? formatDateInTimeZone(new Date(), profile.timezone);
  const item = await addDiaryItem({
    userId: user.id,
    date,
    mealType: parsed.data.mealType,
    foodId: parsed.data.foodId,
    grams: parsed.data.grams,
  });

  if (!item) {
    return Response.json({ error: "food_not_found" }, { status: 404 });
  }

  return Response.json({ item }, { status: 201 });
}
