import { like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET as activitiesGet } from "@/app/api/activities/route";
import {
  GET as logsGet,
  POST as logsPost,
} from "@/app/api/activity-logs/route";
import { PUT as profilePut } from "@/app/api/profile/route";
import { POST as screeningPost } from "@/app/api/screening/route";
import { GET as targetsGet } from "@/app/api/targets/route";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { grantConsent } from "@/lib/consent";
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

describe("aktivitas", () => {
  it("mengembalikan 12 aktivitas MET", async () => {
    const account = await setupUser();
    const response = await activitiesGet(
      request("/api/activities", "GET", undefined, account.cookie),
    );
    expect(response.status).toBe(200);
    const body = await response.json();

    expect(body.activities).toHaveLength(12);
    const walking = body.activities.find(
      (activity: { code: string }) => activity.code === "17200",
    );
    expect(walking).toMatchObject({
      name: "Jalan cepat 5,6-6,3 km/jam",
      met: 4.8,
    });
  });

  it("mencatat aktivitas tanpa menambah target makan", async () => {
    const account = await setupUser();
    const date = "2026-12-14";

    const before = await (
      await targetsGet(
        request(`/api/targets?date=${date}`, "GET", undefined, account.cookie),
      )
    ).json();
    expect(before.target.kcal).toBe(1758);

    const response = await logsPost(
      request(
        "/api/activity-logs",
        "POST",
        { activityCode: "17200", minutes: 30, date },
        account.cookie,
      ),
    );
    expect(response.status).toBe(201);
    const log = (await response.json()).log;
    expect(log.name).toBe("Jalan cepat 5,6-6,3 km/jam");
    expect(log.kcalEst).toBeCloseTo(139.65, 2);

    const after = await (
      await targetsGet(
        request(`/api/targets?date=${date}`, "GET", undefined, account.cookie),
      )
    ).json();
    expect(after.target.kcal).toBe(1758);

    const day = await (
      await logsGet(
        request(
          `/api/activity-logs?date=${date}`,
          "GET",
          undefined,
          account.cookie,
        ),
      )
    ).json();
    expect(day.logs).toHaveLength(1);
    expect(day.logs[0].minutes).toBe(30);
  });

  it("memakai berat terbaru dan memisahkan pengguna", async () => {
    const owner = await setupUser();
    const other = await setupUser();
    const date = "2026-12-15";

    await profilePut(
      request(
        "/api/profile",
        "PUT",
        { ...profileBody, weightKg: 80 },
        owner.cookie,
      ),
    );

    const response = await logsPost(
      request(
        "/api/activity-logs",
        "POST",
        { activityCode: "17200", minutes: 30, date },
        owner.cookie,
      ),
    );
    const log = (await response.json()).log;
    expect(log.kcalEst).toBeGreaterThan(139.65);

    const otherDay = await (
      await logsGet(
        request(
          `/api/activity-logs?date=${date}`,
          "GET",
          undefined,
          other.cookie,
        ),
      )
    ).json();
    expect(otherDay.logs).toEqual([]);
  });

  it("memvalidasi sesi, consent, profil, kode, dan menit", async () => {
    const noSession = await activitiesGet(request("/api/activities", "GET"));
    expect(noSession.status).toBe(401);

    const account = await setupUser();
    const invalid = await logsPost(
      request(
        "/api/activity-logs",
        "POST",
        { activityCode: "17200", minutes: 0 },
        account.cookie,
      ),
    );
    expect(invalid.status).toBe(400);

    const unknown = await logsPost(
      request(
        "/api/activity-logs",
        "POST",
        { activityCode: "tidak-ada", minutes: 30 },
        account.cookie,
      ),
    );
    expect(unknown.status).toBe(404);

    const noProfile = await signUpTestUser();
    await grantConsent(noProfile.userId);
    const noProfileLog = await logsPost(
      request(
        "/api/activity-logs",
        "POST",
        { activityCode: "17200", minutes: 30 },
        noProfile.cookie,
      ),
    );
    expect(noProfileLog.status).toBe(409);
  });
});
