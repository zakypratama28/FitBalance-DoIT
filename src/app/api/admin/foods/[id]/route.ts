import { z } from "zod";
import { isAdminEmail } from "@/lib/admin";
import {
  deleteAdminFood,
  getAdminFood,
  pgErrorCode,
  updateAdminFood,
} from "@/lib/food/admin";
import { getRequestUser } from "@/lib/session";
import { adminFoodSchema } from "@/lib/validation/admin";

const idSchema = z.uuid();

function issues(error: z.ZodError) {
  return {
    error: "invalid_input",
    issues: error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  };
}

type RouteContext = { params: Promise<{ id: string }> };

async function authorize(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return { response: Response.json({ error: "unauthorized" }, { status: 401 }) };
  }
  if (!isAdminEmail(user.email)) {
    return { response: Response.json({ error: "forbidden" }, { status: 403 }) };
  }
  return { user };
}

export async function GET(request: Request, context: RouteContext) {
  const auth = await authorize(request);
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  const food = await getAdminFood(parsedId.data);
  if (!food) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json({ food });
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await authorize(request);
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminFoodSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(issues(parsed.error), { status: 400 });
  }

  try {
    const food = await updateAdminFood(parsedId.data, parsed.data);
    if (!food) return Response.json({ error: "not_found" }, { status: 404 });
    return Response.json({ food });
  } catch (error) {
    if (pgErrorCode(error) === "23505") {
      return Response.json({ error: "slug_taken" }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await authorize(request);
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  const deleted = await deleteAdminFood(parsedId.data);
  if (!deleted) return Response.json({ error: "not_found" }, { status: 404 });
  return new Response(null, { status: 204 });
}
