import { readFileSync } from "node:fs";
import { like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST as diaryPost } from "@/app/api/diary/route";
import { POST as foodsPost } from "@/app/api/foods/route";
import { GET as recommendationsGet } from "@/app/api/recommendations/route";
import { PUT as profilePut } from "@/app/api/profile/route";
import { POST as screeningPost } from "@/app/api/screening/route";
import { getDb } from "@/db";
import { foods, user } from "@/db/schema";
import { grantConsent, revokeConsent } from "@/lib/consent";
import { parseFoodsCsv, parsePortionsCsv } from "@/lib/food/csv";
import { importFoods } from "@/lib/food/import";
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

beforeAll(async () => {
  await migrateTestDb();
  await importFoods(
    parseFoodsCsv(readFileSync("tests/fixtures/foods.fake.csv", "utf8")),
    parsePortionsCsv(
      readFileSync("tests/fixtures/portions.fake.csv", "utf8"),
    ),
  );
}, 60_000);

afterAll(async () => {
  await getDb().delete(user).where(like(user.email, "uji-%@example.com"));
  await getDb().delete(foods).where(like(foods.slug, "uji-%"));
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

async function addNasi(cookie: string) {
  const db = getDb();
  const [nasi] = await db
    .select()
    .from(foods)
    .where(like(foods.slug, "uji-nasi-palsu"))
    .limit(1);
  if (!nasi) throw new Error("Fixture nasi tidak ada");

  return diaryPost(
    request(
      "/api/diary",
      "POST",
      { mealType: "lunch", foodId: nasi.id, grams: 100 },
      cookie,
    ),
  );
}

describe("GET /api/recommendations", () => {
  it("memberi saran dari makanan yang tersedia", async () => {
    const account = await setupUser();
    await addNasi(account.cookie);

    const response = await recommendationsGet(
      request(
        "/api/recommendations?meal=dinner",
        "GET",
        undefined,
        account.cookie,
      ),
    );
    expect(response.status).toBe(200);
    const body = await response.json();

    expect(body.status).toBe("ok");
    expect(body.recommendations.length).toBeGreaterThan(0);
    expect(body.recommendations.length).toBeLessThanOrEqual(5);
    expect(body.remainingKcal).toBeGreaterThan(0);
    for (const item of body.recommendations) {
      expect(item.kcal).toBeLessThanOrEqual(body.remainingKcal);
      expect(item.reason.length).toBeGreaterThan(0);
    }
  });

  it("menerapkan filter tag dan diet", async () => {
    const account = await setupUser();

    const excluded = await (
      await recommendationsGet(
        request(
          "/api/recommendations?meal=lunch&exclude=uji",
          "GET",
          undefined,
          account.cookie,
        ),
      )
    ).json();
    expect(excluded.status).toBe("no-match");

    const vegetarian = await (
      await recommendationsGet(
        request(
          "/api/recommendations?meal=lunch&diet=vegetarian",
          "GET",
          undefined,
          account.cookie,
        ),
      )
    ).json();
    expect(vegetarian.status).toBe("no-match");
  });

  it("memberi pesan dekat target setelah asupan besar", async () => {
    const account = await setupUser();
    const foodResponse = await foodsPost(
      request(
        "/api/foods",
        "POST",
        {
          name: "Uji kalori besar PALSU",
          kcal100g: 900,
          protein100g: 10,
          fat100g: 10,
          carb100g: 10,
        },
        account.cookie,
      ),
    );
    const food = (await foodResponse.json()).food;

    await diaryPost(
      request(
        "/api/diary",
        "POST",
        {
          mealType: "dinner",
          foodId: food.id,
          grams: 5000,
        },
        account.cookie,
      ),
    );

    const body = await (
      await recommendationsGet(
        request("/api/recommendations", "GET", undefined, account.cookie),
      )
    ).json();
    expect(body.status).toBe("near-target");
    expect(body.message).toMatch(/sudah lewat/);
    expect(body.recommendations).toEqual([]);
  });

  it("mewajibkan sesi, consent, dan profil", async () => {
    const noSession = await recommendationsGet(
      request("/api/recommendations", "GET"),
    );
    expect(noSession.status).toBe(401);

    const noProfile = await signUpTestUser();
    await grantConsent(noProfile.userId);
    const noProfileResponse = await recommendationsGet(
      request(
        "/api/recommendations",
        "GET",
        undefined,
        noProfile.cookie,
      ),
    );
    expect(noProfileResponse.status).toBe(409);

    const account = await setupUser();
    await revokeConsent(account.userId);
    const noConsent = await recommendationsGet(
      request(
        "/api/recommendations",
        "GET",
        undefined,
        account.cookie,
      ),
    );
    expect(noConsent.status).toBe(403);
  });
});
