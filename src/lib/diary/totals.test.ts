import { describe, expect, it } from "vitest";
import { sumItems, sumMeals } from "./totals";

const item = {
  kcalSnapshot: 100,
  proteinSnapshot: 5,
  fatSnapshot: 2,
  carbSnapshot: 10,
};

describe("sumItems", () => {
  it("menjumlahkan snapshot item", () => {
    expect(sumItems([item, item])).toEqual({
      kcal: 200,
      proteinG: 10,
      fatG: 4,
      carbG: 20,
    });
  });

  it("mengembalikan nol untuk daftar kosong", () => {
    expect(sumItems([])).toEqual({
      kcal: 0,
      proteinG: 0,
      fatG: 0,
      carbG: 0,
    });
  });
});

describe("sumMeals", () => {
  it("menjumlahkan total tiap waktu makan", () => {
    expect(
      sumMeals([
        { totals: { kcal: 100, proteinG: 5, fatG: 2, carbG: 10 } },
        { totals: { kcal: 50, proteinG: 1, fatG: 1, carbG: 8 } },
      ]),
    ).toEqual({ kcal: 150, proteinG: 6, fatG: 3, carbG: 18 });
  });
});
