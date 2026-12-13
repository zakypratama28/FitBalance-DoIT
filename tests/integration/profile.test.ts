import { eq, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET, PUT } from "@/app/api/profile/route";
import { POST as screeningPost } from "@/app/api/screening/route";
import { getDb } from "@/db";
import { profiles, safetyScreenings, user } from "@/db/schema";
import { grantConsent, revokeConsent } from "@/lib/consent";
import { signUpTestUser, TEST_BASE_URL } from "../helpers/auth";
import { migrateTestDb } from "../helpers/db";

beforeAll(migrateTestDb, 60_000);

afterAll(async () => {
  await getDb().delete(user).where(like(user.email, "uji-%@example.com"));
});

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

async function consentedUser() {
  const account = await signUpTestUser();
  await grantConsent(account.userId);
  return account;
}

describe("profile dan screening", () => {
  it("menyimpan profil lalu menghitung target setelah skrining", async () => {
    const account = await consentedUser();

    const before = await (await GET(request("/api/profile", "GET", undefined, account.cookie))).json();
    expect(before.profile).toBeNull();
    expect(before.plan).toBeNull();

    const saved = await PUT(
      request("/api/profile", "PUT", profileBody, account.cookie),
    );
    expect(saved.status).toBe(200);
    const savedBody = await saved.json();
    expect(savedBody.profile.weightKg).toBe(70);
    expect(savedBody.plan).toBeNull();

    const screened = await screeningPost(
      request("/api/screening", "POST", screeningBody, account.cookie),
    );
    expect(screened.status).toBe(200);
    const screenedBody = await screened.json();
    expect(screenedBody.screening.status).toBe("eligible");
    expect(screenedBody.plan.targetKcal).toBeCloseTo(1758.4375, 4);
    expect(screenedBody.plan.bmr).toBe(1642.5);
    expect(screenedBody.plan.bmi).toBeCloseTo(24.22, 2);

    const current = await (
      await GET(request("/api/profile", "GET", undefined, account.cookie))
    ).json();
    expect(current.profile.weightKg).toBe(70);
    expect(current.screening.status).toBe("eligible");
    expect(current.plan.targetKcal).toBeCloseTo(1758.4375, 4);
    expect(current.plan.macros.proteinG).toBeCloseTo(87.92, 2);

    const updated = await (
      await PUT(
        request(
          "/api/profile",
          "PUT",
          { ...profileBody, weightKg: 75 },
          account.cookie,
        ),
      )
    ).json();
    expect(updated.plan.tdee).toBeGreaterThan(screenedBody.plan.tdee);
    expect(updated.plan.targetKcal).toBeGreaterThan(
      screenedBody.plan.targetKcal,
    );
  });

  it("menolak input tidak valid", async () => {
    const account = await consentedUser();

    const badHeight = await PUT(
      request(
        "/api/profile",
        "PUT",
        { ...profileBody, heightCm: 20 },
        account.cookie,
      ),
    );
    expect(badHeight.status).toBe(400);

    const badTarget = await PUT(
      request(
        "/api/profile",
        "PUT",
        { ...profileBody, targetWeightKg: 50 },
        account.cookie,
      ),
    );
    expect(badTarget.status).toBe(400);

    const badScoff = await screeningPost(
      request(
        "/api/screening",
        "POST",
        { ...screeningBody, scoffAnswers: [true, false, true, false] },
        account.cookie,
      ),
    );
    expect(badScoff.status).toBe(400);
  });

  it("mewajibkan sesi dan consent", async () => {
    const account = await signUpTestUser();

    const withoutConsent = await PUT(
      request("/api/profile", "PUT", profileBody, account.cookie),
    );
    expect(withoutConsent.status).toBe(403);

    const screeningWithoutConsent = await screeningPost(
      request("/api/screening", "POST", screeningBody, account.cookie),
    );
    expect(screeningWithoutConsent.status).toBe(403);

    const withoutSession = await GET(request("/api/profile", "GET"));
    expect(withoutSession.status).toBe(401);
  });

  it("memblokir usia di bawah 18 tanpa menyimpan skrining", async () => {
    const account = await consentedUser();
    const underage = {
      ...screeningBody,
      birthDate: "2010-01-01",
    };

    const screened = await screeningPost(
      request("/api/screening", "POST", underage, account.cookie),
    );
    expect(screened.status).toBe(200);
    const body = await screened.json();
    expect(body.screening.status).toBe("blocked");
    expect(body.saved).toBe(false);

    const rows = await getDb()
      .select()
      .from(safetyScreenings)
      .where(eq(safetyScreenings.userId, account.userId));
    expect(rows).toHaveLength(0);

    const saved = await PUT(
      request(
        "/api/profile",
        "PUT",
        { ...profileBody, birthDate: "2010-01-01" },
        account.cookie,
      ),
    );
    expect(saved.status).toBe(403);

    const profileRows = await getDb()
      .select()
      .from(profiles)
      .where(eq(profiles.userId, account.userId));
    expect(profileRows).toHaveLength(0);
  });

  it("menyembunyikan angka saat skrining makan positif", async () => {
    const account = await consentedUser();
    await PUT(request("/api/profile", "PUT", profileBody, account.cookie));

    const screened = await screeningPost(
      request(
        "/api/screening",
        "POST",
        { ...screeningBody, scoffAnswers: [true, true, false, false, false] },
        account.cookie,
      ),
    );
    const body = await screened.json();
    expect(body.screening.status).toBe("hide-numbers");
    expect(body.saved).toBe(true);
    expect(body.plan).toBeNull();

    const current = await (
      await GET(request("/api/profile", "GET", undefined, account.cookie))
    ).json();
    expect(current.profile).not.toBeNull();
    expect(current.plan).toBeNull();
  });

  it("memakai mode jaga saat hamil atau menyusui", async () => {
    const account = await consentedUser();
    const saved = await (
      await PUT(request("/api/profile", "PUT", profileBody, account.cookie))
    ).json();

    const screened = await screeningPost(
      request(
        "/api/screening",
        "POST",
        { ...screeningBody, pregnantOrBreastfeeding: true },
        account.cookie,
      ),
    );
    const body = await screened.json();
    expect(body.screening.status).toBe("no-deficit");
    expect(body.plan.targetMode).toBe("maintain");
    expect(body.plan.targetKcal).toBeCloseTo(body.plan.tdee, 4);
    expect(saved.profile.goal).toBe("lose");
  });

  it("tidak membocorkan profil pengguna lain", async () => {
    const first = await consentedUser();
    const second = await consentedUser();

    await PUT(request("/api/profile", "PUT", profileBody, first.cookie));

    const secondProfile = await (
      await GET(request("/api/profile", "GET", undefined, second.cookie))
    ).json();
    expect(secondProfile.profile).toBeNull();

    await PUT(
      request(
        "/api/profile",
        "PUT",
        { ...profileBody, weightKg: 80 },
        second.cookie,
      ),
    );

    const firstProfile = await (
      await GET(request("/api/profile", "GET", undefined, first.cookie))
    ).json();
    expect(firstProfile.profile.weightKg).toBe(70);
  });

  it("berhenti menghitung target setelah consent dicabut", async () => {
    const account = await consentedUser();
    await PUT(request("/api/profile", "PUT", profileBody, account.cookie));
    await screeningPost(
      request("/api/screening", "POST", screeningBody, account.cookie),
    );
    await revokeConsent(account.userId);

    const current = await (
      await GET(request("/api/profile", "GET", undefined, account.cookie))
    ).json();
    expect(current.profile).not.toBeNull();
    expect(current.consent).toBe(false);
    expect(current.plan).toBeNull();

    const update = await PUT(
      request("/api/profile", "PUT", profileBody, account.cookie),
    );
    expect(update.status).toBe(403);
  });
});
