import { like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  GET as adminActivitiesGet,
  POST as adminActivitiesPost,
} from "@/app/api/admin/activities/route";
import {
  DELETE as adminActivityDelete,
  PATCH as adminActivityPatch,
} from "@/app/api/admin/activities/[code]/route";
import {
  GET as adminFoodsGet,
  POST as adminFoodsPost,
} from "@/app/api/admin/foods/route";
import {
  DELETE as adminFoodDelete,
  GET as adminFoodGet,
  PATCH as adminFoodPatch,
} from "@/app/api/admin/foods/[id]/route";
import { GET as catalogGet } from "@/app/api/catalog/route";
import { getDb } from "@/db";
import { activities, activityLogs, foods, user } from "@/db/schema";
import { createCustomFood } from "@/lib/food/custom";
import { signUpTestUser, TEST_BASE_URL } from "../helpers/auth";
import { migrateTestDb } from "../helpers/db";

const originalAdminEmails = process.env.ADMIN_EMAILS;
let adminCookie = "";
let adminEmail = "";
let normalCookie = "";

function request(path: string, method: string, body?: unknown, cookie?: string) {
  return new Request(`${TEST_BASE_URL}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const foodBody = {
  name: "Makanan Uji Admin",
  slug: "uji-admin-nasi",
  aliases: ["uji admin"],
  kcal100g: 120,
  protein100g: 3,
  fat100g: 1,
  carb100g: 25,
  fiber100g: 1,
  sugar100g: null,
  sodiumMg100g: 5,
  tags: ["pokok"],
  source: "test",
  sourceRef: "fixture palsu",
  verified: true,
  portions: [{ label: "1 porsi uji", grams: 150 }],
};

beforeAll(async () => {
  await migrateTestDb();
  await getDb().delete(user).where(like(user.email, "uji-%@example.com"));
  await getDb().delete(foods).where(like(foods.slug, "uji-admin-%"));
  await getDb().delete(activities).where(like(activities.code, "UJI-%"));
  const admin = await signUpTestUser("Admin Uji");
  const normal = await signUpTestUser("Biasa Uji");
  adminCookie = admin.cookie;
  adminEmail = admin.email;
  normalCookie = normal.cookie;
  process.env.ADMIN_EMAILS = adminEmail;
}, 60_000);

afterAll(async () => {
  process.env.ADMIN_EMAILS = originalAdminEmails;
  if (originalAdminEmails === undefined) delete process.env.ADMIN_EMAILS;
  await getDb().delete(user).where(like(user.email, "uji-%@example.com"));
  await getDb().delete(foods).where(like(foods.slug, "uji-admin-%"));
  await getDb().delete(activities).where(like(activities.code, "UJI-%"));
});

describe("otorisasi API admin", () => {
  it("menolak tanpa sesi (401) dan non-admin (403)", async () => {
    expect((await adminFoodsGet(request("/api/admin/foods", "GET"))).status).toBe(401);
    expect(
      (await adminFoodsGet(request("/api/admin/foods", "GET", undefined, normalCookie))).status,
    ).toBe(403);
    expect(
      (
        await adminFoodsPost(
          request("/api/admin/foods", "POST", foodBody, normalCookie),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await adminActivitiesPost(
          request("/api/admin/activities", "POST", { code: "UJI-X", name: "X", met: 3 }, normalCookie),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await adminActivityPatch(
          request("/api/admin/activities/17190", "PATCH", { name: "X", met: 3 }, normalCookie),
          { params: Promise.resolve({ code: "17190" }) },
        )
      ).status,
    ).toBe(403);
  });

  it("mengizinkan admin", async () => {
    const response = await adminFoodsGet(request("/api/admin/foods", "GET", undefined, adminCookie));
    expect(response.status).toBe(200);
  });
});

describe("CRUD makanan admin", () => {
  let foodId = "";

  it("membuat makanan dengan sumber dan porsi", async () => {
    const response = await adminFoodsPost(
      request("/api/admin/foods", "POST", foodBody, adminCookie),
    );
    expect(response.status).toBe(201);
    const { food } = await response.json();
    foodId = food.id;
    expect(food.slug).toBe("uji-admin-nasi");
    expect(food.verified).toBe(true);
    expect(food.ownerId).toBeNull();
    expect(food.portions).toEqual([{ label: "1 porsi uji", grams: 150 }]);
  });

  it("menolak slug dobel dan input tanpa sumber", async () => {
    const duplicate = await adminFoodsPost(
      request("/api/admin/foods", "POST", foodBody, adminCookie),
    );
    expect(duplicate.status).toBe(409);

    const noSource = await adminFoodsPost(
      request("/api/admin/foods", "POST", { ...foodBody, slug: "uji-admin-lain", sourceRef: "" }, adminCookie),
    );
    expect(noSource.status).toBe(400);

    const duplicatePortion = await adminFoodsPost(
      request(
        "/api/admin/foods",
        "POST",
        {
          ...foodBody,
          slug: "uji-admin-lain",
          portions: [
            { label: "1 porsi", grams: 100 },
            { label: "1 porsi", grams: 200 },
          ],
        },
        adminCookie,
      ),
    );
    expect(duplicatePortion.status).toBe(400);
  });

  it("mengubah makanan, porsi, dan status verifikasi", async () => {
    const response = await adminFoodPatch(
      request(
        `/api/admin/foods/${foodId}`,
        "PATCH",
        {
          ...foodBody,
          name: "Makanan Uji Admin Diubah",
          kcal100g: 150,
          verified: false,
          portions: [{ label: "1 potong", grams: 80 }],
        },
        adminCookie,
      ),
      { params: Promise.resolve({ id: foodId }) },
    );
    expect(response.status).toBe(200);
    const { food } = await response.json();
    expect(food.name).toBe("Makanan Uji Admin Diubah");
    expect(food.kcal100g).toBe(150);
    expect(food.verified).toBe(false);
    expect(food.portions).toEqual([{ label: "1 potong", grams: 80 }]);

    const fetched = await adminFoodGet(
      request(`/api/admin/foods/${foodId}`, "GET", undefined, adminCookie),
      { params: Promise.resolve({ id: foodId }) },
    );
    expect(fetched.status).toBe(200);
  });

  it("katalog publik memuat makanan admin tetapi bukan makanan kustom pengguna", async () => {
    const normal = await signUpTestUser("Pemilik Kustom");
    await createCustomFood(normal.userId, {
      name: "Kustom Uji Admin",
      aliases: [],
      kcal100g: 100,
      protein100g: 1,
      fat100g: 1,
      carb100g: 10,
      fiber100g: null,
      sugar100g: null,
      sodiumMg100g: null,
      tags: [],
      portions: [],
    });

    const response = await catalogGet();
    expect(response.status).toBe(200);
    const catalog = await response.json();
    const slugs = catalog.foods.map((food: { slug: string }) => food.slug);
    expect(slugs).toContain("uji-admin-nasi");
    expect(slugs).not.toContain(null);
    expect(
      catalog.foods.some((food: { name: string }) => food.name === "Kustom Uji Admin"),
    ).toBe(false);
    const found = catalog.foods.find((food: { slug: string }) => food.slug === "uji-admin-nasi");
    expect(found.portions).toEqual([{ label: "1 potong", grams: 80 }]);
    expect(Array.isArray(catalog.activities)).toBe(true);
  });

  it("menghapus makanan", async () => {
    const response = await adminFoodDelete(
      request(`/api/admin/foods/${foodId}`, "DELETE", undefined, adminCookie),
      { params: Promise.resolve({ id: foodId }) },
    );
    expect(response.status).toBe(204);
    const fetched = await adminFoodGet(
      request(`/api/admin/foods/${foodId}`, "GET", undefined, adminCookie),
      { params: Promise.resolve({ id: foodId }) },
    );
    expect(fetched.status).toBe(404);
  });
});

describe("CRUD aktivitas admin", () => {
  it("membuat, mengubah, dan menolak hapus aktivitas yang terpakai", async () => {
    const created = await adminActivitiesPost(
      request(
        "/api/admin/activities",
        "POST",
        { code: "UJI-1", name: "Aktivitas Uji", met: 4.5 },
        adminCookie,
      ),
    );
    expect(created.status).toBe(201);
    const duplicate = await adminActivitiesPost(
      request(
        "/api/admin/activities",
        "POST",
        { code: "UJI-1", name: "Aktivitas Uji", met: 4.5 },
        adminCookie,
      ),
    );
    expect(duplicate.status).toBe(409);

    const patched = await adminActivityPatch(
      request(
        "/api/admin/activities/UJI-1",
        "PATCH",
        { name: "Aktivitas Uji Diubah", met: 5 },
        adminCookie,
      ),
      { params: Promise.resolve({ code: "UJI-1" }) },
    );
    expect(patched.status).toBe(200);
    expect((await patched.json()).activity.name).toBe("Aktivitas Uji Diubah");

    const list = await adminActivitiesGet(
      request("/api/admin/activities", "GET", undefined, adminCookie),
    );
    expect(list.status).toBe(200);
    expect((await list.json()).activities.some((a: { code: string }) => a.code === "UJI-1")).toBe(true);

    const normal = await signUpTestUser("Pemakai Aktivitas");
    await getDb().insert(activityLogs).values({
      userId: normal.userId,
      activityCode: "UJI-1",
      date: "2026-12-28",
      minutes: 30,
      kcalEst: 100,
    });
    const blocked = await adminActivityDelete(
      request("/api/admin/activities/UJI-1", "DELETE", undefined, adminCookie),
      { params: Promise.resolve({ code: "UJI-1" }) },
    );
    expect(blocked.status).toBe(409);

    const created2 = await adminActivitiesPost(
      request(
        "/api/admin/activities",
        "POST",
        { code: "UJI-2", name: "Aktivitas Uji 2", met: 3 },
        adminCookie,
      ),
    );
    expect(created2.status).toBe(201);
    const deleted = await adminActivityDelete(
      request("/api/admin/activities/UJI-2", "DELETE", undefined, adminCookie),
      { params: Promise.resolve({ code: "UJI-2" }) },
    );
    expect(deleted.status).toBe(204);
  });
});
