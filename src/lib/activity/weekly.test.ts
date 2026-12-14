import { describe, expect, it } from "vitest";
import { summarizeWeek } from "./weekly";

const log = (
  activityCode: string,
  minutes: number,
  met: number,
  date = "2026-12-14",
  kcalEst = 0,
) => ({ activityCode, date, minutes, met, kcalEst });

describe("summarizeWeek", () => {
  it("menghitung menit sedang, kkal, dan hari latihan otot", () => {
    const summary = summarizeWeek([
      log("17200", 30, 4.8, "2026-12-14", 140),
      log("12020", 20, 7.5, "2026-12-15", 250),
      log("02150", 30, 2.3, "2026-12-15", 50),
      log("02054", 30, 3.5, "2026-12-16", 100),
      log("02054", 20, 3.5, "2026-12-16", 70),
    ]);

    expect(summary.moderateMinutes).toBe(120);
    expect(summary.strengthDays).toBe(1);
    expect(summary.kcal).toBe(610);
  });
});
