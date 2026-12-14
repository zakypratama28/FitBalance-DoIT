import { describe, expect, it } from "vitest";
import { DEFAULT_RECOMMENDATION_CONFIG } from "./config";
import { filterFoods } from "./filter";
import { recommendFoods } from "./index";
import type { RecommendationFood } from "./types";

const food = (
  overrides: Partial<RecommendationFood> & { id: string; name: string },
): RecommendationFood => ({
  kcal100g: 200,
  protein100g: 10,
  fiber100g: 2,
  sugar100g: 2,
  sodiumMg100g: 100,
  tags: [],
  portions: [{ id: `${overrides.id}-p`, label: "1 porsi", grams: 100 }],
  ...overrides,
});

const filters = { meal: "lunch" as const, excludeTags: [], diet: null };

describe("filterFoods", () => {
  it("membuang tag alergi dan pantangan", () => {
    const foods = [
      food({ id: "a", name: "A", tags: ["mengandung-kacang"] }),
      food({ id: "b", name: "B", tags: ["aman"] }),
    ];

    const result = filterFoods(foods, {
      ...filters,
      excludeTags: ["mengandung-kacang"],
    });

    expect(result.map((item) => item.id)).toEqual(["b"]);
  });

  it("menyaring vegetarian bila diminta", () => {
    const foods = [
      food({ id: "a", name: "A", tags: ["vegetarian"] }),
      food({ id: "b", name: "B", tags: [] }),
    ];

    expect(
      filterFoods(foods, { ...filters, diet: "vegetarian" }).map(
        (item) => item.id,
      ),
    ).toEqual(["a"]);
  });

  it("mengikuti tag waktu makan tanpa membuang makanan tanpa tag", () => {
    const foods = [
      food({ id: "sarapan", name: "Sarapan", tags: ["sarapan"] }),
      food({ id: "malam", name: "Malam", tags: ["makan-malam"] }),
      food({ id: "bebas", name: "Bebas", tags: ["tinggi-protein"] }),
    ];

    expect(
      filterFoods(foods, { ...filters, meal: "breakfast" }).map(
        (item) => item.id,
      ),
    ).toEqual(["sarapan", "bebas"]);
  });
});

describe("recommendFoods", () => {
  it("memberi pesan khusus saat sisa di bawah 100 kkal", () => {
    const result = recommendFoods({
      foods: [food({ id: "a", name: "A" })],
      filters,
      remainingKcal: 80,
      remainingProteinG: 20,
      eatenToday: new Set(),
    });

    expect(result.status).toBe("near-target");
    expect(result.recommendations).toEqual([]);
    expect(result.message).toMatch(/hampir pas/);
  });

  it("mengembalikan no-match bila semua porsi terlalu besar", () => {
    const result = recommendFoods({
      foods: [
        food({
          id: "besar",
          name: "Besar",
          kcal100g: 900,
          portions: [{ id: "p", label: "1 piring", grams: 500 }],
        }),
      ],
      filters,
      remainingKcal: 400,
      remainingProteinG: 20,
      eatenToday: new Set(),
    });

    expect(result.status).toBe("no-match");
    expect(result.recommendations).toEqual([]);
  });

  it("mengurutkan skor, membatasi jumlah, dan tidak menduplikasi makanan", () => {
    const result = recommendFoods({
      foods: [
        food({
          id: "protein",
          name: "Protein",
          protein100g: 30,
          portions: [
            { id: "p1", label: "1 potong", grams: 100 },
            { id: "p2", label: "2 potong", grams: 200 },
          ],
        }),
        food({ id: "serat", name: "Serat", fiber100g: 12 }),
        food({ id: "biasa", name: "Biasa" }),
      ],
      filters,
      remainingKcal: 500,
      remainingProteinG: 30,
      eatenToday: new Set(["biasa"]),
      config: {
        ...DEFAULT_RECOMMENDATION_CONFIG,
        limit: 2,
      },
    });

    expect(result.status).toBe("ok");
    expect(result.recommendations).toHaveLength(2);
    expect(new Set(result.recommendations.map((item) => item.foodId)).size).toBe(
      2,
    );
    expect(result.recommendations[0].foodId).toBe("protein");
    expect(result.recommendations[0].reason.length).toBeGreaterThan(0);
  });

  it("bobot protein dapat diubah lewat konfigurasi", () => {
    const config = {
      ...DEFAULT_RECOMMENDATION_CONFIG,
      weights: { closeness: 0, protein: 1, fiber: 0, variety: 0 },
      sugarPenalty: { ...DEFAULT_RECOMMENDATION_CONFIG.sugarPenalty, max: 0 },
      sodiumPenalty: {
        ...DEFAULT_RECOMMENDATION_CONFIG.sodiumPenalty,
        max: 0,
      },
    };

    const result = recommendFoods({
      foods: [
        food({ id: "rendah", name: "Rendah", protein100g: 2 }),
        food({ id: "tinggi", name: "Tinggi", protein100g: 30 }),
      ],
      filters,
      remainingKcal: 500,
      remainingProteinG: 40,
      eatenToday: new Set(),
      config,
    });

    expect(result.recommendations[0].foodId).toBe("tinggi");
  });
});
