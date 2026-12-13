import { hasActiveConsent } from "@/lib/consent";
import { calculateAge } from "@/lib/date";
import { calcBmi } from "@/lib/engine";
import { buildPlan } from "@/lib/profile/plan";
import {
  getProfile,
  saveScreening,
} from "@/lib/profile/store";
import { evaluateScreening } from "@/lib/safety";
import { getRequestUser } from "@/lib/session";
import { screeningInputSchema } from "@/lib/validation/profile";

export async function POST(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!(await hasActiveConsent(user.id))) {
    return Response.json({ error: "consent_required" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = screeningInputSchema.safeParse(body);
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

  const input = parsed.data;
  const age = calculateAge(input.birthDate, input.timezone);
  const bmi = calcBmi(input.weightKg, input.heightCm);

  const result = evaluateScreening({
    age,
    bmi,
    pregnantOrBreastfeeding: input.pregnantOrBreastfeeding,
    medicalCondition: input.medicalCondition,
    scoffAnswers: input.scoffAnswers,
  });

  if (result.status !== "blocked") {
    await saveScreening(user.id, result);
  }

  const profile = await getProfile(user.id);

  return Response.json({
    screening: result,
    saved: result.status !== "blocked",
    plan: profile ? buildPlan(profile, result.status) : null,
  });
}
