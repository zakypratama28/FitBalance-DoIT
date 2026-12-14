import { like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET as profileGet, PUT as profilePut } from "@/app/api/profile/route";
import { POST as screeningPost } from "@/app/api/screening/route";
import { GET as weightsGet, POST as weightsPost } from "@/app/api/weights/route";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { grantConsent, revokeConsent } from "@/lib/consent";
import {
  addDaysIso,
  formatDateInTimeZone,
} from "@/lib/date";
import { signUpTestUser, TEST_BASE_URL } from "../helpers/auth";
import { migrateTestDb } from "../helpers/db";

const profileBody = {
  birthDate: "2001-01-01",
  timezone: "Asia/Jakarta",
  sex: "male",
  heightCm: 170,
  weightKg: 70,
  activityLevel: "light",
  goal: "lose",
  targetWeightKg: 67,
};

const screeningBody = {
  birthDate: "2001-01-01",
  timezone: "Asia/Jakarta",
  heightCm: 170,
  weightKg: 70,
  pregnantOrBreastfeeding: false,
  medicalCondition: false,
  scoffAnswers: [false, false, false, false, false],
};

beforeAll(migrateTestDb, 60_000);

afterAll(async () => {
  await getDb().delete(user).where(like(user.email, "uji-%@example.com"));
});

function request(
  path: string,
  method: string,
  body?: unknown,
  cookie?: string,
) {
  return new Request(`${TEST_BASE_URL}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function setupUser() {
  const account = await signUpTestUser();
  await grantConsent(account.userId);
  await profilePut(request("/api/profile", "PUT", profileBody, account.cookie));
  await screeningPost(
    request("/api/screening", "POST", screeningBody, account.cookie),
  );
  return account;
}

describe("berat badan", () => {
  it("menyimpan, memperbarui, dan menghitung rata-rata 7 hari", async () => {
    const account = await setupUser();
    const today = formatDateInTimeZone(new Date(), "Asia/Jakarta");

    await weightsPost(
      request(
        "/api/weights",
        "POST",
        { date: addDaysIso(today, -7), weightKg: 72 },
        account.cookie,
      ),
    );
    await weightsPost(
      request(
        "/api/weights",
        "POST",
        { date: addDaysIso(today, -6), weightKg: 71 },
        account.cookie,
      ),
    );
    const response = await weightsPost(
      request(
        "/api/weights",
        "POST",
        { date: today, weightKg: 69.8 },
        account.cookie,
      ),
    );
    expect(response.status).toBe(201);

    const latest = await (
      await weightsGet(
        request("/api/weights", "GET", undefined, account.cookie),
      )
    ).json();
    expect(latest.logs).toHaveLength(3);
    expect(latest.average7Day).toBeCloseTo(70.4, 4);

    const updated = await weightsPost(
      request(
        "/api/weights",
        "POST",
        { date: today, weightKg: 69.5 },
        account.cookie,
      ),
    );
    expect(updated.status).toBe(201);

    const again = await (
      await weightsGet(
        request("/api/weights", "GET", undefined, account.cookie),
      )
    ).json();
    expect(again.logs).toHaveLength(3);
    expect(again.average7Day).toBeCloseTo(70.25, 4);
  });

  it("memvalidasi tanggal, berat, sesi, consent, dan profil", async () => {
    const account = await setupUser();
    const today = formatDateInTimeZone(new Date(), "Asia/Jakarta");

    const future = await weightsPost(
      request(
        "/api/weights",
        "POST",
        { date: addDaysIso(today, 1), weightKg: 70 },
        account.cookie,
      ),
    );
    expect(future.status).toBe(400);

    const invalid = await weightsPost(
      request(
        "/api/weights",
        "POST",
        { weightKg: 10 },
        account.cookie,
      ),
    );
    expect(invalid.status).toBe(400);

    const noSession = await weightsGet(request("/api/weights", "GET"));
    expect(noSession.status).toBe(401);

    const noProfile = await signUpTestUser();
    await grantConsent(noProfile.userId);
    const noProfileResponse = await weightsGet(
      request("/api/weights", "GET", undefined, noProfile.cookie),
    );
    expect(noProfileResponse.status).toBe(409);

    await revokeConsent(account.userId);
    const noConsent = await weightsGet(
      request("/api/weights", "GET", undefined, account.cookie),
    );
    expect(noConsent.status).toBe(403);
  });

  it("memisahkan catatan berat pengguna", async () => {
    const owner = await setupUser();
    const other = await setupUser();
    const today = formatDateInTimeZone(new Date(), "Asia/Jakarta");

    await weightsPost(
      request(
        "/api/weights",
        "POST",
        { date: today, weightKg: 69.5 },
        owner.cookie,
      ),
    );

    const otherLogs = await (
      await weightsGet(
        request("/api/weights", "GET", undefined, other.cookie),
      )
    ).json();
    expect(otherLogs.logs).toEqual([]);

    const profile = await (
      await profileGet(
        request("/api/profile", "GET", undefined, owner.cookie),
      )
    ).json();
    expect(profile.profile.weightKg).toBe(70);
  });
});
