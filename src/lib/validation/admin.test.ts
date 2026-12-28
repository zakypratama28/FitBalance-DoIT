import { describe, expect, it } from "vitest";
import {
  adminActivitySchema,
  adminActivityUpdateSchema,
  adminFoodSchema,
} from "./admin";

const food = {
  name: "Nasi uji",
  slug: "nasi-uji",
  aliases: ["nasi"],
  kcal100g: 130,
  protein100g: 2.7,
  fat100g: 0.3,
  carb100g: 28.2,
  fiber100g: 0.4,
  sugar100g: null,
  sodiumMg100g: 1,
  tags: ["pokok"],
  source: "usda",
  sourceRef: "USDA FDC 168878",
  verified: true,
  portions: [{ label: "1 centong", grams: 100 }],
};

describe("adminFoodSchema", () => {
  it("menerima data lengkap dengan sumber", () => {
    expect(adminFoodSchema.safeParse(food).success).toBe(true);
  });

  it("mewajibkan source dan source_ref", () => {
    expect(adminFoodSchema.safeParse({ ...food, source: " " }).success).toBe(false);
    expect(adminFoodSchema.safeParse({ ...food, sourceRef: "" }).success).toBe(false);
  });

  it("menolak slug tidak valid dan angka di luar batas", () => {
    expect(adminFoodSchema.safeParse({ ...food, slug: "Nasi Uji" }).success).toBe(false);
    expect(adminFoodSchema.safeParse({ ...food, kcal100g: -1 }).success).toBe(false);
    expect(adminFoodSchema.safeParse({ ...food, protein100g: 101 }).success).toBe(false);
    expect(adminFoodSchema.safeParse({ ...food, sodiumMg100g: 100001 }).success).toBe(false);
  });

  it("menolak label porsi dobel", () => {
    const result = adminFoodSchema.safeParse({
      ...food,
      portions: [
        { label: "1 centong", grams: 100 },
        { label: "1 centong", grams: 120 },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("slug boleh kosong untuk dibuat otomatis", () => {
    expect(adminFoodSchema.safeParse({ ...food, slug: null }).success).toBe(true);
    expect(adminFoodSchema.safeParse({ ...food, slug: undefined }).success).toBe(true);
  });
});

describe("schema aktivitas", () => {
  it("menerima kode, nama, dan MET wajar", () => {
    expect(
      adminActivitySchema.safeParse({ code: "17190", name: "Jalan", met: 3.8 }).success,
    ).toBe(true);
    expect(adminActivityUpdateSchema.safeParse({ name: "Jalan", met: 3.8 }).success).toBe(true);
  });

  it("menolak kode aneh dan MET di luar batas", () => {
    expect(adminActivitySchema.safeParse({ code: "a b", name: "Uji", met: 3 }).success).toBe(false);
    expect(adminActivitySchema.safeParse({ code: "1", name: " ", met: 3 }).success).toBe(false);
    expect(adminActivitySchema.safeParse({ code: "1", name: "Uji", met: 0.4 }).success).toBe(false);
    expect(adminActivitySchema.safeParse({ code: "1", name: "Uji", met: 31 }).success).toBe(false);
  });
});
