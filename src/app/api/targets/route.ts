import { hasActiveConsent } from "@/lib/consent";
import { formatDateInTimeZone, isValidIsoDate } from "@/lib/date";
import { getOrCreateDailyTarget } from "@/lib/diary/store";
import { getProfile } from "@/lib/profile/store";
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

  return Response.json({
    date,
    target: await getOrCreateDailyTarget(user.id, date),
  });
}
