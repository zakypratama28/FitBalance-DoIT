import { hasActiveConsent } from "@/lib/consent";
import { disconnectCalendar } from "@/lib/reminder/calendar-service";
import { getRequestUser } from "@/lib/session";

export async function DELETE(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!(await hasActiveConsent(user.id))) {
    return Response.json({ error: "consent_required" }, { status: 403 });
  }

  try {
    return Response.json(await disconnectCalendar(user.id, request.headers));
  } catch {
    return Response.json({ error: "disconnect_failed" }, { status: 502 });
  }
}
