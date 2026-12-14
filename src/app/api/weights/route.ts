import { hasActiveConsent } from "@/lib/consent";
import { formatDateInTimeZone } from "@/lib/date";
import { getProfile } from "@/lib/profile/store";
import { getRequestUser } from "@/lib/session";
import { weightLogSchema } from "@/lib/validation/weight";
import { average7Day } from "@/lib/weight/summary";
import { getWeightLogs, upsertWeight } from "@/lib/weight/store";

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

  const today = formatDateInTimeZone(new Date(), profile.timezone);
  const logs = await getWeightLogs(user.id);

  return Response.json({
    today,
    average7Day: average7Day(logs, today),
    logs,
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
  const parsed = weightLogSchema.safeParse(body);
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

  const today = formatDateInTimeZone(new Date(), profile.timezone);
  const date = parsed.data.date ?? today;

  if (date > today) {
    return Response.json({ error: "future_date" }, { status: 400 });
  }

  const log = await upsertWeight(user.id, date, parsed.data.weightKg);

  return Response.json({ log }, { status: 201 });
}
