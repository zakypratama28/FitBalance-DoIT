import { hasActiveConsent } from "@/lib/consent";
import { calculateAge } from "@/lib/date";
import { buildPlan } from "@/lib/profile/plan";
import {
  getLatestScreening,
  getProfile,
  saveProfile,
} from "@/lib/profile/store";
import { getRequestUser } from "@/lib/session";
import { profileInputSchema } from "@/lib/validation/profile";

async function payload(userId: string) {
  const [profile, screening, consent] = await Promise.all([
    getProfile(userId),
    getLatestScreening(userId),
    hasActiveConsent(userId),
  ]);

  return {
    profile,
    consent,
    screening: screening
      ? {
          status: screening.status,
          flags: screening.resultFlags,
          scoffScore: screening.scoffScore,
          createdAt: screening.createdAt,
        }
      : null,
    plan:
      profile && consent && screening
        ? buildPlan(profile, screening.status)
        : null,
  };
}

function invalidResponse(error: {
  issues: { path: PropertyKey[]; message: string }[];
}) {
  return Response.json(
    {
      error: "invalid_input",
      issues: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    },
    { status: 400 },
  );
}

export async function GET(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  return Response.json(await payload(user.id));
}

export async function PUT(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!(await hasActiveConsent(user.id))) {
    return Response.json({ error: "consent_required" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = profileInputSchema.safeParse(body);
  if (!parsed.success) {
    return invalidResponse(parsed.error);
  }

  const age = calculateAge(parsed.data.birthDate, parsed.data.timezone);
  if (age < 18) {
    return Response.json({ error: "underage" }, { status: 403 });
  }

  await saveProfile(user.id, parsed.data);

  return Response.json(await payload(user.id));
}
