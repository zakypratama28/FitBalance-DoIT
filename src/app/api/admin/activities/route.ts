import { z } from "zod";
import { isAdminEmail } from "@/lib/admin";
import {
  createAdminActivity,
  listAdminActivities,
  pgErrorCode,
} from "@/lib/food/admin";
import { getRequestUser } from "@/lib/session";
import { adminActivitySchema } from "@/lib/validation/admin";

function issues(error: z.ZodError) {
  return {
    error: "invalid_input",
    issues: error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  };
}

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

export async function GET(request: Request) {
  const auth = await authorize(request);
  if (auth.response) return auth.response;
  return Response.json({ activities: await listAdminActivities() });
}

export async function POST(request: Request) {
  const auth = await authorize(request);
  if (auth.response) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = adminActivitySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(issues(parsed.error), { status: 400 });
  }

  try {
    const activity = await createAdminActivity(parsed.data);
    return Response.json({ activity }, { status: 201 });
  } catch (error) {
    if (pgErrorCode(error) === "23505") {
      return Response.json({ error: "code_taken" }, { status: 409 });
    }
    throw error;
  }
}
