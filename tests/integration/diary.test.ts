import { readFileSync } from "node:fs";
import { eq, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST as diaryPost, GET as diaryGet } from "@/app/api/diary/route";
import {
  DELETE as itemDelete,
  PATCH as itemPatch,
} from "@/app/api/diary/[itemId]/route";
import { GET as targetsGet } from "@/app/api/targets/route";
import { POST as foodsPost } from "@/app/api/foods/route";
import { GET as profileGet, PUT as profilePut } from "@/app/api/profile/route";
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

async function fixtureFood(slug: string) {
  const [row] = await getDb()
    .select()
    .from(foods)
    .where(eq(foods.slug, slug))
    .limit(1);
  if (!row) throw new Error(`Fixture ${slug} tidak ada`);
  return row;
}

async function addItem(
  cookie: string,
  input: {
    date: string;
    mealType: string;
    foodId: string;
    grams: number;
  },
) {
  const response = await diaryPost(
    request("/api/diary", "POST", input, cookie),
  );
  return response;
}

describe("target harian", () => {
  it("menyimpan snapshot target per tanggal", async () => {
    const account = await setupUser();

    const first = await (
      await targetsGet(
        request("/api/targets?date=2026-12-13", "GET", undefined, account.cookie),
      )
    ).json();
    expect(first.target.kcal).toBe(1758);
    expect(first.target.proteinG).toBe(88);

    await profilePut(
      request(
        "/api/profile",
        "PUT",
        { ...profileBody, weightKg: 80 },
        account.cookie,
      ),
    );

    const sameDay = await (
      await targetsGet(
        request("/api/targets?date=2026-12-13", "GET", undefined, account.cookie),
      )
    ).json();
    expect(sameDay.target.kcal).toBe(1758);

    const nextDay = await (
      await targetsGet(
        request("/api/targets?date=2026-12-14", "GET", undefined, account.cookie),
      )
    ).json();
    expect(nextDay.target.kcal).toBeGreaterThan(1758);
  });

  it("menyembunyikan snapshot target setelah skrining positif", async () => {
    const account = await setupUser();
    const date = "2026-12-22";

    const created = await (
      await targetsGet(
        request(`/api/targets?date=${date}`, "GET", undefined, account.cookie),
      )
    ).json();
    expect(created.target.kcal).toBe(1758);

    await screeningPost(
      request(
        "/api/screening",
        "POST",
        { ...screeningBody, scoffAnswers: [true, true, false, false, false] },
        account.cookie,
      ),
    );

    const hidden = await (
      await targetsGet(
        request(`/api/targets?date=${date}`, "GET", undefined, account.cookie),
      )
    ).json();
    expect(hidden.target).toBeNull();
  });
});

describe("diary", () => {
  it("mencatat, menjumlahkan, mengubah gram, dan menghapus", async () => {
    const account = await setupUser();
    const nasi = await fixtureFood("uji-nasi-palsu");
    const date = "2026-12-15";

    const created = await addItem(account.cookie, {
      date,
      mealType: "lunch",
      foodId: nasi.id,
      grams: 150,
    });
    expect(created.status).toBe(201);
    const createdItem = (await created.json()).item;
    expect(createdItem.nameSnapshot).toContain("PALSU");
    expect(createdItem.kcalSnapshot).toBe(262.5);

    const diary = await (
      await diaryGet(
        request(`/api/diary?date=${date}`, "GET", undefined, account.cookie),
      )
    ).json();
    expect(diary.meals).toHaveLength(4);
    expect(diary.meals[1].mealType).toBe("lunch");
    expect(diary.meals[1].totals.kcal).toBe(262.5);
    expect(diary.totals.kcal).toBe(262.5);
    expect(diary.target.kcal).toBe(1758);

    const updated = await itemPatch(
      request(`/api/diary/${createdItem.id}`, "PATCH", { grams: 100 }, account.cookie),
      { params: Promise.resolve({ itemId: createdItem.id }) },
    );
    expect(updated.status).toBe(200);
    expect((await updated.json()).item.kcalSnapshot).toBe(175);

    const deleted = await itemDelete(
      request(`/api/diary/${createdItem.id}`, "DELETE", undefined, account.cookie),
      { params: Promise.resolve({ itemId: createdItem.id }) },
    );
    expect(deleted.status).toBe(200);

    const empty = await (
      await diaryGet(
        request(`/api/diary?date=${date}`, "GET", undefined, account.cookie),
      )
    ).json();
    expect(empty.totals.kcal).toBe(0);
  });

  it("mempertahankan snapshot saat makanan berubah", async () => {
    const account = await setupUser();
    const response = await foodsPost(
      request(
        "/api/foods",
        "POST",
        {
          name: "Snapshot uji PALSU",
          kcal100g: 200,
          protein100g: 10,
          fat100g: 5,
          carb100g: 20,
          portions: [{ label: "1 potong", grams: 50 }],
        },
        account.cookie,
      ),
    );
    const food = (await response.json()).food;
    expect(response.status).toBe(201);

    const created = await addItem(account.cookie, {
      date: "2026-12-16",
      mealType: "dinner",
      foodId: food.id,
      grams: 50,
    });
    const item = (await created.json()).item;
    expect(item.kcalSnapshot).toBe(100);

    await getDb()
      .update(foods)
      .set({ kcal100g: 999 })
      .where(eq(foods.id, food.id));

    const current = await (
      await diaryGet(
        request("/api/diary?date=2026-12-16", "GET", undefined, account.cookie),
      )
    ).json();
    expect(current.meals[3].items[0].kcalSnapshot).toBe(100);

    const resized = await itemPatch(
      request(`/api/diary/${item.id}`, "PATCH", { grams: 100 }, account.cookie),
      { params: Promise.resolve({ itemId: item.id }) },
    );
    expect((await resized.json()).item.kcalSnapshot).toBe(200);
  });

  it("memisahkan catatan per tanggal", async () => {
    const account = await setupUser();
    const nasi = await fixtureFood("uji-nasi-palsu");

    await addItem(account.cookie, {
      date: "2026-12-17",
      mealType: "breakfast",
      foodId: nasi.id,
      grams: 100,
    });
    await addItem(account.cookie, {
      date: "2026-12-18",
      mealType: "breakfast",
      foodId: nasi.id,
      grams: 200,
    });

    const dayOne = await (
      await diaryGet(
        request("/api/diary?date=2026-12-17", "GET", undefined, account.cookie),
      )
    ).json();
    const dayTwo = await (
      await diaryGet(
        request("/api/diary?date=2026-12-18", "GET", undefined, account.cookie),
      )
    ).json();

    expect(dayOne.totals.kcal).toBe(175);
    expect(dayTwo.totals.kcal).toBe(350);
  });

  it("tidak membocorkan atau mengubah catatan pengguna lain", async () => {
    const owner = await setupUser();
    const other = await setupUser();
    const nasi = await fixtureFood("uji-nasi-palsu");

    const created = await addItem(owner.cookie, {
      date: "2026-12-19",
      mealType: "lunch",
      foodId: nasi.id,
      grams: 100,
    });
    const item = (await created.json()).item;

    const otherDiary = await (
      await diaryGet(
        request("/api/diary?date=2026-12-19", "GET", undefined, other.cookie),
      )
    ).json();
    expect(otherDiary.totals.kcal).toBe(0);

    const patch = await itemPatch(
      request(`/api/diary/${item.id}`, "PATCH", { grams: 200 }, other.cookie),
      { params: Promise.resolve({ itemId: item.id }) },
    );
    expect(patch.status).toBe(404);

    const remove = await itemDelete(
      request(`/api/diary/${item.id}`, "DELETE", undefined, other.cookie),
      { params: Promise.resolve({ itemId: item.id }) },
    );
    expect(remove.status).toBe(404);
  });

  it("tidak bisa memakai makanan kustom milik orang lain", async () => {
    const owner = await setupUser();
    const other = await setupUser();
    const response = await foodsPost(
      request(
        "/api/foods",
        "POST",
        {
          name: "Kustom privat PALSU",
          kcal100g: 100,
          protein100g: 1,
          fat100g: 1,
          carb100g: 1,
        },
        owner.cookie,
      ),
    );
    const food = (await response.json()).food;

    const forbidden = await addItem(other.cookie, {
      date: "2026-12-20",
      mealType: "snack",
      foodId: food.id,
      grams: 100,
    });
    expect(forbidden.status).toBe(404);

    const allowed = await addItem(owner.cookie, {
      date: "2026-12-20",
      mealType: "snack",
      foodId: food.id,
      grams: 100,
    });
    expect(allowed.status).toBe(201);
  });

  it("mewajibkan sesi, consent, profil, dan input valid", async () => {
    const withoutSession = await diaryGet(request("/api/diary", "GET"));
    expect(withoutSession.status).toBe(401);

    const noProfile = await signUpTestUser();
    await grantConsent(noProfile.userId);
    const noProfileDiary = await diaryGet(
      request("/api/diary", "GET", undefined, noProfile.cookie),
    );
    expect(noProfileDiary.status).toBe(409);

    const account = await setupUser();
    const invalidDate = await diaryGet(
      request("/api/diary?date=2026-02-30", "GET", undefined, account.cookie),
    );
    expect(invalidDate.status).toBe(400);

    const nasi = await fixtureFood("uji-nasi-palsu");
    const invalidGrams = await addItem(account.cookie, {
      date: "2026-12-21",
      mealType: "lunch",
      foodId: nasi.id,
      grams: 0,
    });
    expect(invalidGrams.status).toBe(400);

    await revokeConsent(account.userId);
    const noConsent = await diaryGet(
      request("/api/diary", "GET", undefined, account.cookie),
    );
    expect(noConsent.status).toBe(403);

    const profile = await profileGet(
      request("/api/profile", "GET", undefined, account.cookie),
    );
    expect(profile.status).toBe(200);
  });
});
