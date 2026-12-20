import { hasActiveConsent } from "@/lib/consent";
import { getProfile } from "@/lib/profile/store";
import { syncCalendar } from "@/lib/reminder/calendar-service";
import { resolveTimeZone } from "@/lib/reminder/reminder";
import {
  getReminders,
  saveReminders,
} from "@/lib/reminder/store";
import { getRequestUser } from "@/lib/session";
import { reminderSettingsSchema } from "@/lib/validation/reminder";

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

  const timeZone = resolveTimeZone(profile.timezone);

  return Response.json({
    timeZone,
    reminders: await getReminders(user.id, timeZone),
  });
}

export async function PUT(request: Request) {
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
  const parsed = reminderSettingsSchema.safeParse(body);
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

  const timeZone = resolveTimeZone(profile.timezone);
  await saveReminders(user.id, timeZone, parsed.data.reminders);

  // Sinkron kalender tidak membatalkan simpan pengingat; kegagalan dikembalikan sebagai info.
  const calendar = await syncCalendar(user.id, request.headers);

  return Response.json({
    timeZone,
    reminders: await getReminders(user.id, timeZone),
    calendarSynced: calendar.synced,
  });
}
