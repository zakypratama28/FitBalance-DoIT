import { describe, expect, it } from "vitest";
import { calcBmr } from "./bmr";

describe("calcBmr", () => {
  it("memakai Mifflin-St Jeor untuk pria", () => {
    expect(
      calcBmr({ sex: "male", weightKg: 70, heightCm: 170, age: 25 }),
    ).toBe(1642.5);
  });

  it("memakai Mifflin-St Jeor untuk wanita", () => {
    expect(
      calcBmr({ sex: "female", weightKg: 60, heightCm: 160, age: 25 }),
    ).toBe(1314);
  });
});
