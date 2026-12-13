import { readFileSync } from "node:fs";
import { eq, inArray, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET, POST } from "@/app/api/foods/route";
import { getDb } from "@/db";
import { foodPortions, foods, user } from "@/db/schema";
import { grantConsent } from "@/lib/consent";
import { parseFoodsCsv, parsePortionsCsv } from "@/lib/food/csv";
import { importFoods } from "@/lib/food/import";
import { signUpTestUser, TEST_BASE_URL } from "../helpers/auth";
import { migrateTestDb } from "../helpers/db";

beforeAll(async () => {
  await migrateTestDb();

  const foodRows = parseFoodsCsv(
    readFileSync("tests/fixtures/foods.fake.csv", "utf8"),
  );
  const portionRows = parsePortionsCsv(
    readFileSync("tests/fixtures/portions.fake.csv", "utf8"),
  );
  await importFoods(foodRows, portionRows);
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

async function search(cookie: string, query: string) {
  return (await GET(request(`/api/foods?q=${encodeURIComponent(query)}`, "GET", undefined, cookie))).json();
}

describe("seed foods", () => {
  it("impor idempoten dan menyertakan porsi", async () => {
    const before = await getDb()
      .select()
      .from(foods)
      .where(like(foods.slug, "uji-%"));
    expect(before).toHaveLength(2);
    expect(before.every((food) => food.verified)).toBe(true);

    const result = await importFoods(
      parseFoodsCsv(readFileSync("tests/fixtures/foods.fake.csv", "utf8")),
      parsePortionsCsv(
        readFileSync("tests/fixtures/portions.fake.csv", "utf8"),
      ),
    );
    expect(result).toEqual({ foods: 2, portions: 2 });

    const after = await getDb()
      .select()
      .from(foods)
      .where(like(foods.slug, "uji-%"));
    expect(after).toHaveLength(2);

    const portions = await getDb()
      .select()
      .from(foodPortions)
      .where(
        inArray(
          foodPortions.foodId,
          after.map((food) => food.id),
        ),
      );
    expect(portions).toHaveLength(2);
  });

  it("mencari nama dan alias tanpa peka huruf besar", async () => {
    const account = await signUpTestUser();

    const byName = await search(account.cookie, "nasi");
    expect(byName.foods[0].name).toContain("PALSU");
    expect(byName.foods[0].portions).toHaveLength(1);

    const byAlias = await search(account.cookie, "beras");
    expect(byAlias.foods[0].slug).toBe("uji-nasi-palsu");

    const byCase = await search(account.cookie, "TEMPE");
    expect(byCase.foods[0].slug).toBe("uji-tempe-palsu");
  });

  it("menolak porsi dengan food_slug yang tidak dikenal", async () => {
    await expect(
      importFoods(
        parseFoodsCsv(readFileSync("tests/fixtures/foods.fake.csv", "utf8")),
        [{ food_slug: "tidak-ada", label: "1 porsi", grams: 100 }],
      ),
    ).rejects.toThrow(/tidak ada/);
  });
});

describe("makanan kustom", () => {
  it("membuat makanan milik sendiri dan menyembunyikannya dari pengguna lain", async () => {
    const owner = await signUpTestUser();
    const other = await signUpTestUser();
    await grantConsent(owner.userId);

    const response = await POST(
      request(
        "/api/foods",
        "POST",
        {
          name: "Bubur uji PALSU",
          aliases: ["bubur"],
          kcal100g: 100,
          protein100g: 2,
          fat100g: 1,
          carb100g: 20,
          fiber100g: 1,
          sugar100g: 3,
          sodiumMg100g: 50,
          tags: ["uji"],
          portions: [{ label: "1 mangkuk", grams: 200 }],
        },
        owner.cookie,
      ),
    );

    expect(response.status).toBe(201);
    const created = await response.json();
    expect(created.food.source).toBe("user");
    expect(created.food.verified).toBe(false);
    expect(created.food.portions).toHaveLength(1);

    const ownSearch = await search(owner.cookie, "bubur");
    expect(ownSearch.foods.map((food: { name: string }) => food.name)).toContain(
      "Bubur uji PALSU",
    );

    const otherSearch = await search(other.cookie, "bubur");
    expect(otherSearch.foods).toHaveLength(0);
  });

  it("mewajibkan sesi, consent, dan input valid", async () => {
    const account = await signUpTestUser();
    const body = {
      name: "Uji",
      kcal100g: 100,
      protein100g: 1,
      fat100g: 1,
      carb100g: 1,
    };

    const withoutSession = await POST(request("/api/foods", "POST", body));
    expect(withoutSession.status).toBe(401);

    const withoutConsent = await POST(
      request("/api/foods", "POST", body, account.cookie),
    );
    expect(withoutConsent.status).toBe(403);

    await grantConsent(account.userId);

    const invalid = await POST(
      request(
        "/api/foods",
        "POST",
        { ...body, kcal100g: -1 },
        account.cookie,
      ),
    );
    expect(invalid.status).toBe(400);

    const duplicatePortion = await POST(
      request(
        "/api/foods",
        "POST",
        {
          ...body,
          portions: [
            { label: "1 porsi", grams: 100 },
            { label: "1 porsi", grams: 150 },
          ],
        },
        account.cookie,
      ),
    );
    expect(duplicatePortion.status).toBe(400);

    const valid = await POST(
      request("/api/foods", "POST", body, account.cookie),
    );
    expect(valid.status).toBe(201);

    const rows = await getDb()
      .select()
      .from(foods)
      .where(eq(foods.ownerId, account.userId));
    expect(rows).toHaveLength(1);
  });

  it("menolak pencarian tanpa sesi", async () => {
    const response = await GET(request("/api/foods", "GET"));
    expect(response.status).toBe(401);
  });
});
