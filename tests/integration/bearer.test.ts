import { like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DELETE as deleteAccount } from "@/app/api/account/route";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { authFetch, TEST_BASE_URL, TEST_PASSWORD } from "../helpers/auth";
import { migrateTestDb } from "../helpers/db";

beforeAll(migrateTestDb, 60_000);

afterAll(async () => {
  await getDb().delete(user).where(like(user.email, "uji-%@example.com"));
});

async function signUpWithBearer(name: string) {
  const email = `uji-bearer-${crypto.randomUUID()}@example.com`;
  const response = await authFetch("/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json", origin: TEST_BASE_URL },
    body: JSON.stringify({ name, email, password: TEST_PASSWORD }),
  });
  const token = response.headers.get("set-auth-token");
  return { email, response, token };
}

describe("bearer plugin untuk aplikasi Android", () => {
  it("mengembalikan set-auth-token saat daftar dan menerima Authorization Bearer", async () => {
    const { response, token } = await signUpWithBearer("Bearer Uji");
    expect(response.status).toBe(200);
    expect(token).toBeTruthy();

    const session = await authFetch("/get-session", {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(session.status).toBe(200);
    const data = await session.json();
    expect(data.user.name).toBe("Bearer Uji");
  });

  it("login mengembalikan token baru dan sign-out mencabutnya", async () => {
    const signUp = await signUpWithBearer("Bearer Login");
    const signIn = await authFetch("/sign-in/email", {
      method: "POST",
      headers: { "content-type": "application/json", origin: TEST_BASE_URL },
      body: JSON.stringify({ email: signUp.email, password: TEST_PASSWORD }),
    });
    expect(signIn.status).toBe(200);
    const token = signIn.headers.get("set-auth-token");
    expect(token).toBeTruthy();

    const session = await authFetch("/get-session", {
      headers: { authorization: `Bearer ${token}` },
    });
    expect((await session.json()).user.email).toBe(signUp.email);

    const signOut = await authFetch("/sign-out", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        origin: TEST_BASE_URL,
      },
      body: "{}",
    });
    expect(signOut.status).toBe(200);

    const after = await authFetch("/get-session", {
      headers: { authorization: `Bearer ${token}` },
    });
    const afterData = await after.json();
    expect(afterData).toBeFalsy();
  });

  it("menolak token palsu", async () => {
    const session = await authFetch("/get-session", {
      headers: { authorization: "Bearer token-palsu" },
    });
    expect(await session.json()).toBeFalsy();
  });

  it("DELETE /api/account menerima bearer", async () => {
    const { token } = await signUpWithBearer("Bearer Hapus");
    const response = await deleteAccount(
      new Request(`${TEST_BASE_URL}/api/account`, {
        method: "DELETE",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ password: TEST_PASSWORD }),
      }),
    );
    expect(response.status).toBe(200);
  });
});
