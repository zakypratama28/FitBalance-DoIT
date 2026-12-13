import { hasActiveConsent } from "@/lib/consent";
import { createCustomFood } from "@/lib/food/custom";
import { searchFoods } from "@/lib/food/search";
import { getRequestUser } from "@/lib/session";
import { customFoodSchema } from "@/lib/validation/food";

export async function GET(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const rawLimit = Number(url.searchParams.get("limit") ?? "20");
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(Math.trunc(rawLimit), 1), 50)
    : 20;

  return Response.json({
    foods: await searchFoods({ userId: user.id, query, limit }),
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

  const body = await request.json().catch(() => null);
  const parsed = customFoodSchema.safeParse(body);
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

  const food = await createCustomFood(user.id, parsed.data);

  return Response.json({ food }, { status: 201 });
}
