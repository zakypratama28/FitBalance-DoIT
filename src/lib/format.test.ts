import { describe, expect, it } from "vitest";
import { formatGrams, formatKcal } from "./format";

describe("format angka id-ID", () => {
  it("memakai titik ribuan dan koma desimal", () => {
    expect(formatKcal(1758.4)).toBe("1.758");
    expect(formatKcal(560)).toBe("560");
    expect(formatGrams(12.5)).toBe("12,5");
    expect(formatGrams(12)).toBe("12");
  });
});
