import { getActivityLogs, logActivity } from "@/lib/activity/store";
import { hasActiveConsent } from "@/lib/consent";
import {
  formatDateInTimeZone,
  isValidIsoDate,
} from "@/lib/date";
import { getProfile } from "@/lib/profile/store";
import { getRequestUser } from "@/lib/session";
import { activityLogSchema } from "@/lib/validation/activity";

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
    logs: await getActivityLogs(user.id, date, date),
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
  const parsed = activityLogSchema.safeParse(body);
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
  const log = await logActivity({
    userId: user.id,
    activityCode: parsed.data.activityCode,
    date,
    minutes: parsed.data.minutes,
    weightKg: profile.weightKg,
  });

  if (!log) {
    return Response.json({ error: "activity_not_found" }, { status: 404 });
  }

  return Response.json({ log }, { status: 201 });
}
