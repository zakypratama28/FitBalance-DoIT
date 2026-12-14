import { describe, expect, it } from "vitest";
import { estimateActivityKcal } from "./activity";

describe("estimateActivityKcal", () => {
  it("memakai contoh README 5.10", () => {
    expect(
      estimateActivityKcal({ met: 4.8, weightKg: 70, minutes: 30 }),
    ).toBeCloseTo(139.65, 2);
  });

  it("mengurangi 1 MET untuk energi istirahat", () => {
    expect(
      estimateActivityKcal({ met: 3, weightKg: 70, minutes: 60 }),
    ).toBeCloseTo(147, 2);
  });
});
