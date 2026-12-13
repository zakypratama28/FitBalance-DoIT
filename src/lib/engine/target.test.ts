import { describe, expect, it } from "vitest";
import { calcTarget } from "./target";

describe("calcTarget", () => {
  it("menghitung target pria dari README 5.6", () => {
    const result = calcTarget({
      tdee: 2258.4375,
      bmi: 24.22,
      sex: "male",
      goal: "lose",
      deficit: "standard",
    });

    expect(result.kcal).toBeCloseTo(1758.4375, 4);
    expect(result.mode).toBe("deficit");
    expect(result.deficitKcal).toBeCloseTo(500, 4);
    expect(result.limitedByFloor).toBe(false);
    expect(result.limitedByNormalBmi).toBe(false);
  });

  it("menahan target wanita di batas bawah 1200", () => {
    const result = calcTarget({
      tdee: 1576.8,
      bmi: 23.44,
      sex: "female",
      goal: "lose",
      deficit: "standard",
    });

    expect(result.kcal).toBe(1200);
    expect(result.mode).toBe("deficit");
    expect(result.deficitKcal).toBeCloseTo(376.8, 4);
    expect(result.limitedByFloor).toBe(true);
  });

  it("hanya memberi defisit santai untuk IMT normal", () => {
    const result = calcTarget({
      tdee: 2000,
      bmi: 22.5,
      sex: "female",
      goal: "lose",
      deficit: "standard",
    });

    expect(result.kcal).toBe(1750);
    expect(result.requestedDeficitKcal).toBe(500);
    expect(result.deficitKcal).toBe(250);
    expect(result.limitedByNormalBmi).toBe(true);
  });

  it("memberi defisit standar mulai IMT 23", () => {
    const result = calcTarget({
      tdee: 2000,
      bmi: 23,
      sex: "female",
      goal: "lose",
      deficit: "standard",
    });

    expect(result.kcal).toBe(1500);
    expect(result.limitedByNormalBmi).toBe(false);
  });

  it("tidak menandai batas IMT normal bila sudah memilih santai", () => {
    const result = calcTarget({
      tdee: 2000,
      bmi: 22,
      sex: "female",
      goal: "lose",
      deficit: "gentle",
    });

    expect(result.kcal).toBe(1750);
    expect(result.requestedDeficitKcal).toBe(250);
    expect(result.limitedByNormalBmi).toBe(false);
  });

  it("memakai TDEE untuk tujuan jaga berat badan", () => {
    const result = calcTarget({
      tdee: 2000,
      bmi: 22,
      sex: "female",
      goal: "maintain",
    });

    expect(result.kcal).toBe(2000);
    expect(result.mode).toBe("maintain");
    expect(result.deficitKcal).toBe(0);
    expect(result.requestedDeficitKcal).toBe(0);
  });

  it("tidak memberi defisit saat IMT di bawah 18,5", () => {
    const result = calcTarget({
      tdee: 1800,
      bmi: 18.4,
      sex: "female",
      goal: "lose",
      deficit: "gentle",
    });

    expect(result.kcal).toBe(1800);
    expect(result.mode).toBe("maintain");
    expect(result.deficitKcal).toBe(0);
    expect(result.underweightNoDeficit).toBe(true);
  });

  it("menahan pria di batas bawah 1500", () => {
    const result = calcTarget({
      tdee: 1700,
      bmi: 27,
      sex: "male",
      goal: "lose",
      deficit: "standard",
    });

    expect(result.kcal).toBe(1500);
    expect(result.deficitKcal).toBe(200);
    expect(result.limitedByFloor).toBe(true);
  });

  it("menyarankan jaga bila batas bawah mencapai TDEE", () => {
    const result = calcTarget({
      tdee: 1100,
      bmi: 20,
      sex: "female",
      goal: "lose",
      deficit: "gentle",
    });

    expect(result.kcal).toBe(1200);
    expect(result.mode).toBe("maintain");
    expect(result.limitedByFloor).toBe(true);
    expect(result.deficitKcal).toBe(-100);
  });
});
