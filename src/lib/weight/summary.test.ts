import { describe, expect, it } from "vitest";
import { average7Day, weightChange } from "./summary";

const log = (date: string, weightKg: number) => ({ date, weightKg });

describe("average7Day", () => {
  it("memakai tujuh hari kalender terakhir", () => {
    const logs = [
      log("2026-12-07", 72),
      log("2026-12-08", 71),
      log("2026-12-14", 70),
    ];

    expect(average7Day(logs, "2026-12-14")).toBe(70.5);
  });

  it("mengembalikan null tanpa catatan", () => {
    expect(average7Day([], "2026-12-14")).toBeNull();
    expect(average7Day([log("2026-11-01", 70)], "2026-12-14")).toBeNull();
  });
});

describe("weightChange", () => {
  it("menghitung selisih catatan pertama dan terakhir", () => {
    expect(
      weightChange([
        log("2026-12-14", 70),
        log("2026-10-01", 72.2),
      ]),
    ).toBeCloseTo(-2.2, 4);
  });

  it("mengembalikan null bila catatan kurang dari dua", () => {
    expect(weightChange([log("2026-12-14", 70)])).toBeNull();
  });
});
