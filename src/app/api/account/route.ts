import { getAuth } from "@/lib/auth";

export async function DELETE(request: Request) {
  const auth = getAuth();
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let password: string | undefined;
  try {
    const body = (await request.json()) as { password?: unknown };
    if (typeof body.password === "string") {
      password = body.password;
    }
  } catch {
    // Body kosong; ditolak di bawah.
  }

  if (!password) {
    return Response.json({ error: "password_required" }, { status: 400 });
  }

  try {
    await auth.api.deleteUser({
      body: { password },
      headers: request.headers,
    });
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "delete_failed" }, { status: 400 });
  }
}
