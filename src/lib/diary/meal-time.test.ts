import { describe, expect, it } from "vitest";
import { mealForTime } from "./meal-time";

describe("mealForTime", () => {
  it("memilih waktu makan dari jam setempat", () => {
    expect(mealForTime(new Date("2026-12-14T23:00:00Z"), "Asia/Jakarta")).toBe(
      "breakfast",
    );
    expect(mealForTime(new Date("2026-12-14T05:00:00Z"), "Asia/Jakarta")).toBe(
      "lunch",
    );
    expect(mealForTime(new Date("2026-12-14T09:00:00Z"), "Asia/Jakarta")).toBe(
      "snack",
    );
    expect(mealForTime(new Date("2026-12-14T12:00:00Z"), "Asia/Jakarta")).toBe(
      "dinner",
    );
  });
});
