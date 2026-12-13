import { describe, expect, it } from "vitest";
import { evaluateScreening } from "./screening";
import type { ScreeningInput } from "./types";

const clear: ScreeningInput = {
  age: 30,
  bmi: 24,
  pregnantOrBreastfeeding: false,
  medicalCondition: false,
  scoffAnswers: [false, false, false, false, false],
};

const withAnswers = (...indexes: number[]) => {
  const result = Array<boolean>(5).fill(false);
  for (const index of indexes) result[index] = true;
  return result;
};

describe("evaluateScreening", () => {
  it("meloloskan dewasa tanpa kondisi khusus", () => {
    const result = evaluateScreening(clear);

    expect(result.status).toBe("eligible");
    expect(result.flags).toEqual([]);
    expect(result.scoffScore).toBe(0);
  });

  it("memblokir usia di bawah 18", () => {
    const result = evaluateScreening({ ...clear, age: 17 });

    expect(result.status).toBe("blocked");
    expect(result.flags).toContain("underage");
  });

  it("meloloskan usia 18 dan 59", () => {
    expect(evaluateScreening({ ...clear, age: 18 }).status).toBe("eligible");
    expect(evaluateScreening({ ...clear, age: 59 }).status).toBe("eligible");
  });

  it("tanpa defisit untuk usia 60 ke atas", () => {
    const result = evaluateScreening({ ...clear, age: 60 });

    expect(result.status).toBe("no-deficit");
    expect(result.flags).toEqual(["older_adult"]);
  });

  it("tanpa defisit saat hamil atau menyusui", () => {
    const result = evaluateScreening({
      ...clear,
      pregnantOrBreastfeeding: true,
    });

    expect(result.status).toBe("no-deficit");
    expect(result.flags).toEqual(["pregnant_or_breastfeeding"]);
  });

  it("tanpa defisit saat ada kondisi medis", () => {
    const result = evaluateScreening({ ...clear, medicalCondition: true });

    expect(result.status).toBe("no-deficit");
    expect(result.flags).toEqual(["medical_condition"]);
  });

  it("tanpa defisit saat IMT di bawah 18,5", () => {
    const result = evaluateScreening({ ...clear, bmi: 18.49 });

    expect(result.status).toBe("no-deficit");
    expect(result.flags).toEqual(["underweight"]);
  });

  it("lolos saat IMT tepat 18,5", () => {
    expect(evaluateScreening({ ...clear, bmi: 18.5 }).status).toBe("eligible");
  });

  it("menyembunyikan angka saat skrining makan positif", () => {
    const result = evaluateScreening({
      ...clear,
      scoffAnswers: withAnswers(0, 3),
    });

    expect(result.status).toBe("hide-numbers");
    expect(result.flags).toEqual(["eating_disorder_risk"]);
    expect(result.scoffScore).toBe(2);
  });

  it("satu jawaban ya belum positif", () => {
    const result = evaluateScreening({
      ...clear,
      scoffAnswers: withAnswers(1),
    });

    expect(result.status).toBe("eligible");
    expect(result.flags).toEqual([]);
  });

  it("menggabungkan semua kondisi tanpa defisit", () => {
    const result = evaluateScreening({
      ...clear,
      age: 60,
      bmi: 17,
      pregnantOrBreastfeeding: true,
      medicalCondition: true,
    });

    expect(result.status).toBe("no-deficit");
    expect(result.flags).toEqual([
      "older_adult",
      "pregnant_or_breastfeeding",
      "underweight",
      "medical_condition",
    ]);
  });

  it("skrining positif lebih ketat daripada tanpa defisit", () => {
    const result = evaluateScreening({
      ...clear,
      pregnantOrBreastfeeding: true,
      scoffAnswers: withAnswers(0, 1),
    });

    expect(result.status).toBe("hide-numbers");
    expect(result.flags).toContain("pregnant_or_breastfeeding");
    expect(result.flags).toContain("eating_disorder_risk");
  });

  it("usia di bawah 18 tetap diblokir meski skrining positif", () => {
    const result = evaluateScreening({
      ...clear,
      age: 16,
      pregnantOrBreastfeeding: true,
      scoffAnswers: withAnswers(0, 1),
    });

    expect(result.status).toBe("blocked");
    expect(result.flags).toEqual([
      "underage",
      "pregnant_or_breastfeeding",
      "eating_disorder_risk",
    ]);
  });
});
