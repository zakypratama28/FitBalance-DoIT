import { getRequestUser, getSessionUser } from "@/lib/session";

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return adminEmails().includes(email.trim().toLowerCase());
}

export async function getAdminUser() {
  const user = await getSessionUser();
  return user && isAdminEmail(user.email) ? user : null;
}

export async function getAdminRequestUser(request: Request) {
  const user = await getRequestUser(request);
  return user && isAdminEmail(user.email) ? user : null;
}

export function adminErrorResponse(user: { email: string } | null, anonymous: boolean) {
  if (anonymous) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!user) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  return null;
}
