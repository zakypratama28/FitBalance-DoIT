import { describe, expect, it } from "vitest";
import { rescaleSnapshot, snapshotNutrition } from "./snapshot";

describe("snapshotNutrition", () => {
  it("menghitung gizi sesuai gram", () => {
    const snapshot = snapshotNutrition(
      {
        kcal100g: 175,
        protein100g: 3.5,
        fat100g: 0.5,
        carb100g: 40,
      },
      150,
    );

    expect(snapshot.grams).toBe(150);
    expect(snapshot.kcalSnapshot).toBe(262.5);
    expect(snapshot.proteinSnapshot).toBe(5.25);
    expect(snapshot.fatSnapshot).toBe(0.75);
    expect(snapshot.carbSnapshot).toBe(60);
  });
});

describe("rescaleSnapshot", () => {
  it("mengubah gram tanpa mengambil data makanan terbaru", () => {
    const snapshot = rescaleSnapshot(
      {
        grams: 100,
        kcalSnapshot: 175,
        proteinSnapshot: 3.5,
        fatSnapshot: 0.5,
        carbSnapshot: 40,
      },
      50,
    );

    expect(snapshot.kcalSnapshot).toBe(87.5);
    expect(snapshot.proteinSnapshot).toBe(1.75);
    expect(snapshot.carbSnapshot).toBe(20);
  });
});
