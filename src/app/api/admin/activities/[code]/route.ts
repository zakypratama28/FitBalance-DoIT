import { z } from "zod";
import { isAdminEmail } from "@/lib/admin";
import {
  deleteAdminActivity,
  updateAdminActivity,
} from "@/lib/food/admin";
import { getRequestUser } from "@/lib/session";
import { adminActivityUpdateSchema } from "@/lib/validation/admin";

const codeSchema = z.string().trim().min(1).max(20);

function issues(error: z.ZodError) {
  return {
    error: "invalid_input",
    issues: error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  };
}

type RouteContext = { params: Promise<{ code: string }> };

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

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await authorize(request);
  if (auth.response) return auth.response;

  const { code } = await context.params;
  const parsedCode = codeSchema.safeParse(code);
  if (!parsedCode.success) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminActivityUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(issues(parsed.error), { status: 400 });
  }

  const activity = await updateAdminActivity(parsedCode.data, parsed.data);
  if (!activity) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json({ activity });
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await authorize(request);
  if (auth.response) return auth.response;

  const { code } = await context.params;
  const parsedCode = codeSchema.safeParse(code);
  if (!parsedCode.success) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const result = await deleteAdminActivity(parsedCode.data);
  if (result === "missing") {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  if (result === "in_use") {
    return Response.json({ error: "in_use" }, { status: 409 });
  }
  return new Response(null, { status: 204 });
}
