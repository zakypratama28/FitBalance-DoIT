import { z } from "zod";
import { isAdminEmail } from "@/lib/admin";
import {
  createAdminFood,
  listAdminFoods,
  pgErrorCode,
} from "@/lib/food/admin";
import { getRequestUser } from "@/lib/session";
import { adminFoodSchema } from "@/lib/validation/admin";

function issues(error: z.ZodError) {
  return {
    error: "invalid_input",
    issues: error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  };
}

export async function GET(request: Request) {
  const user = await getRequestUser(request);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!isAdminEmail(user.email)) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  return Response.json({ foods: await listAdminFoods(query) });
}

export async function POST(request: Request) {
  const user = await getRequestUser(request);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!isAdminEmail(user.email)) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminFoodSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(issues(parsed.error), { status: 400 });
  }

  try {
    const food = await createAdminFood(parsed.data);
    return Response.json({ food }, { status: 201 });
  } catch (error) {
    if (pgErrorCode(error) === "23505") {
      return Response.json({ error: "slug_taken" }, { status: 409 });
    }
    throw error;
  }
}
