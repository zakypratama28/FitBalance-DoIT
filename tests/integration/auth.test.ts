import { eq, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DELETE } from "@/app/api/account/route";
import { getDb } from "@/db";
import { consents, user } from "@/db/schema";
import {
  CONSENT_TYPE,
  HEALTH_CONSENT_VERSION,
  getActiveConsent,
  grantConsent,
  hasActiveConsent,
  revokeConsent,
} from "@/lib/consent";
import {
  authFetch,
  getSessionFromCookie,
  signInTestUser,
  signUpTestUser,
  TEST_BASE_URL,
  TEST_PASSWORD,
} from "../helpers/auth";
import { migrateTestDb } from "../helpers/db";

beforeAll(migrateTestDb, 60_000);

afterAll(async () => {
  await getDb().delete(user).where(like(user.email, "uji-%@example.com"));
});

function deleteAccount(cookie?: string, password = TEST_PASSWORD) {
  return DELETE(
    new Request(`${TEST_BASE_URL}/api/account`, {
      method: "DELETE",
      headers: {
        "content-type": "application/json",
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify({ password }),
    }),
  );
}

describe("auth", () => {
  it("daftar, cek sesi, keluar, lalu masuk lagi", async () => {
    const account = await signUpTestUser("Raka Uji");
    const session = await getSessionFromCookie(account.cookie);

    expect(session.user.email).toBe(account.email);

    const sessionCookie = account.response.headers
      .getSetCookie()
      .find((cookie) => cookie.toLowerCase().includes("session"));

    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.toLowerCase()).toContain("httponly");
    expect(sessionCookie?.toLowerCase()).toContain("samesite=lax");

    const signOut = await authFetch("/sign-out", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: account.cookie,
        origin: TEST_BASE_URL,
      },
      body: "{}",
    });

    expect(signOut.ok).toBe(true);
    expect(await getSessionFromCookie(account.cookie)).toBeNull();

    const { cookie } = await signInTestUser(account.email);
    const again = await getSessionFromCookie(cookie);
    expect(again.user.email).toBe(account.email);
  });

  it("menolak hapus akun tanpa sesi", async () => {
    const response = await deleteAccount();

    expect(response.status).toBe(401);
  });

  it("menolak hapus akun dengan kata sandi salah", async () => {
    const account = await signUpTestUser();
    const response = await deleteAccount(account.cookie, "salah-salah-123");

    expect(response.status).toBe(400);

    const session = await getSessionFromCookie(account.cookie);
    expect(session.user.id).toBe(account.userId);
  });

  it("hanya menghapus akun pemilik sesi dan ikut menghapus consent", async () => {
    const owner = await signUpTestUser("Pemilik");
    const other = await signUpTestUser("Pengguna Lain");

    await grantConsent(owner.userId);

    const response = await deleteAccount(owner.cookie);
    expect(response.status).toBe(200);

    expect(await getSessionFromCookie(owner.cookie)).toBeNull();

    const otherSession = await getSessionFromCookie(other.cookie);
    expect(otherSession.user.id).toBe(other.userId);

    const ownerRows = await getDb()
      .select()
      .from(user)
      .where(eq(user.id, owner.userId));
    expect(ownerRows).toHaveLength(0);

    const consentRows = await getDb()
      .select()
      .from(consents)
      .where(eq(consents.userId, owner.userId));
    expect(consentRows).toHaveLength(0);
  });
});

describe("consent", () => {
  it("mencatat versi, waktu, pencabutan, dan pemberian ulang", async () => {
    const account = await signUpTestUser();
    const granted = await grantConsent(account.userId);

    expect(granted.type).toBe(CONSENT_TYPE);
    expect(granted.version).toBe(HEALTH_CONSENT_VERSION);
    expect(granted.grantedAt).toBeInstanceOf(Date);
    expect(await hasActiveConsent(account.userId)).toBe(true);
    expect(await hasActiveConsent(account.userId, "health-data-v0")).toBe(
      false,
    );

    const active = await getActiveConsent(account.userId);
    expect(active?.id).toBe(granted.id);

    expect(await revokeConsent(account.userId)).toBe(1);
    expect(await hasActiveConsent(account.userId)).toBe(false);
    expect(await revokeConsent(account.userId)).toBe(0);

    const regranted = await grantConsent(account.userId);
    expect(regranted.id).not.toBe(granted.id);
    expect(await hasActiveConsent(account.userId)).toBe(true);
  });
});
