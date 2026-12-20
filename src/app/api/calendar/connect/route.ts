import { hasActiveConsent } from "@/lib/consent";
import { isGoogleCalendarConfigured } from "@/lib/auth";
import { getProfile } from "@/lib/profile/store";
import {
  CalendarNotLinkedError,
  connectCalendar,
} from "@/lib/reminder/calendar-service";
import { getRequestUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!(await hasActiveConsent(user.id))) {
    return Response.json({ error: "consent_required" }, { status: 403 });
  }

  if (!(await getProfile(user.id))) {
    return Response.json({ error: "profile_required" }, { status: 409 });
  }

  if (!isGoogleCalendarConfigured()) {
    return Response.json({ error: "not_configured" }, { status: 503 });
  }

  try {
    const result = await connectCalendar(user.id, request.headers);
    return Response.json(result);
  } catch (error) {
    if (error instanceof CalendarNotLinkedError) {
      return Response.json({ error: "google_not_linked" }, { status: 409 });
    }
    return Response.json({ error: "connect_failed" }, { status: 502 });
  }
}
