import { describe, expect, it } from "vitest";
import { buildPlan, type PlanProfile } from "./plan";

const now = new Date("2026-12-12T12:00:00Z");

const male: PlanProfile = {
  birthDate: "2001-06-15",
  timezone: "UTC",
  sex: "male",
  heightCm: 170,
  weightKg: 70,
  activityLevel: "light",
  goal: "lose",
};

describe("buildPlan", () => {
  it("menghitung target pria dari README 5.6", () => {
    const plan = buildPlan(male, "eligible", now);

    expect(plan).not.toBeNull();
    expect(plan?.age).toBe(25);
    expect(plan?.bmi).toBeCloseTo(24.22, 2);
    expect(plan?.bmiCategory).toBe("overweight");
    expect(plan?.bmr).toBe(1642.5);
    expect(plan?.tdee).toBeCloseTo(2258.4375, 4);
    expect(plan?.targetKcal).toBeCloseTo(1758.4375, 4);
    expect(plan?.targetMode).toBe("deficit");
    expect(plan?.macros.proteinG).toBeCloseTo(87.92, 2);
    expect(plan?.macros.fatG).toBeCloseTo(58.61, 2);
    expect(plan?.macros.carbG).toBeCloseTo(219.8, 2);
  });

  it("memaksa mode jaga saat skrining tanpa defisit", () => {
    const plan = buildPlan(male, "no-deficit", now);

    expect(plan?.targetMode).toBe("maintain");
    expect(plan?.targetKcal).toBeCloseTo(2258.4375, 4);
    expect(plan?.deficitKcal).toBe(0);
  });

  it("tidak menghasilkan angka untuk skrining positif", () => {
    expect(buildPlan(male, "hide-numbers", now)).toBeNull();
  });

  it("tidak menghasilkan angka untuk usia di bawah 18", () => {
    expect(buildPlan(male, "blocked", now)).toBeNull();
  });

  it("tidak menghasilkan angka sebelum skrining", () => {
    expect(buildPlan(male, null, now)).toBeNull();
  });
});
