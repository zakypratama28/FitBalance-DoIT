import { hasActiveConsent } from "@/lib/consent";
import {
  deleteDiaryItem,
  updateDiaryItem,
} from "@/lib/diary/store";
import { getRequestUser } from "@/lib/session";
import { updateDiaryItemSchema } from "@/lib/validation/diary";

type RouteContext = {
  params: Promise<{ itemId: string }>;
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await getRequestUser(request);
  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!(await hasActiveConsent(user.id))) {
    return Response.json({ error: "consent_required" }, { status: 403 });
  }

  const { itemId } = await params;
  if (!UUID.test(itemId)) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateDiaryItemSchema.safeParse(body);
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

  const item = await updateDiaryItem(user.id, itemId, parsed.data.grams);
  if (!item) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  return Response.json({ item });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getRequestUser(_request);
  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!(await hasActiveConsent(user.id))) {
    return Response.json({ error: "consent_required" }, { status: 403 });
  }

  const { itemId } = await params;
  if (!UUID.test(itemId)) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const deleted = await deleteDiaryItem(user.id, itemId);
  if (!deleted) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  return Response.json({ success: true });
}
