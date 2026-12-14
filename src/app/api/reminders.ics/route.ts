import { hasActiveConsent } from "@/lib/consent";
import { formatDateInTimeZone } from "@/lib/date";
import { getProfile } from "@/lib/profile/store";
import { buildIcs } from "@/lib/reminder/reminder";
import { getEnabledReminders } from "@/lib/reminder/store";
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

  const startDate = formatDateInTimeZone(new Date(), profile.timezone);
  const enabled = await getEnabledReminders(user.id);
  const ics = buildIcs(
    enabled.map((reminder) => ({
      ...reminder,
      startDate,
    })),
  );

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="seimbangku.ics"',
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
