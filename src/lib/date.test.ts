import { describe, expect, it } from "vitest";
import {
  addDaysIso,
  calculateAge,
  formatDateInTimeZone,
  isValidIsoDate,
  isValidTimeZone,
  parseIsoDate,
  startOfWeekIso,
} from "./date";

describe("parseIsoDate", () => {
  it("menerima tanggal yang benar", () => {
    expect(parseIsoDate("2001-12-13")).toEqual({
      year: 2001,
      month: 12,
      day: 13,
    });
  });

  it("menolak tanggal tidak valid", () => {
    expect(isValidIsoDate("2026-02-30")).toBe(false);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("13-12-2026")).toBe(false);
    expect(isValidIsoDate("")).toBe(false);
  });
});

describe("calculateAge", () => {
  const now = new Date("2026-12-12T12:00:00Z");

  it("menghitung tepat pada hari ulang tahun", () => {
    expect(calculateAge("2001-12-12", "UTC", now)).toBe(25);
    expect(calculateAge("2001-12-13", "UTC", now)).toBe(24);
  });

  it("mengikuti tanggal setempat", () => {
    const lateUtc = new Date("2026-12-12T17:30:00Z");
    expect(calculateAge("2001-12-13", "Asia/Jakarta", lateUtc)).toBe(25);
    expect(calculateAge("2001-12-13", "UTC", lateUtc)).toBe(24);
  });

  it("menolak tanggal lahir tidak valid", () => {
    expect(() => calculateAge("2026-02-30")).toThrow(RangeError);
  });
});

describe("isValidTimeZone", () => {
  it("mengenali zona waktu IANA", () => {
    expect(isValidTimeZone("Asia/Jakarta")).toBe(true);
    expect(isValidTimeZone("Asia/Makassar")).toBe(true);
    expect(isValidTimeZone("Bukan/Zona")).toBe(false);
  });
});

describe("formatDateInTimeZone", () => {
  it("mengikuti pergantian hari setempat", () => {
    const lateUtc = new Date("2026-12-12T17:30:00Z");
    expect(formatDateInTimeZone(lateUtc, "Asia/Jakarta")).toBe("2026-12-13");
    expect(formatDateInTimeZone(lateUtc, "UTC")).toBe("2026-12-12");
  });
});

describe("date arithmetic", () => {
  it("menambah dan mengurangi hari melewati bulan", () => {
    expect(addDaysIso("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysIso("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("memulai minggu pada Senin", () => {
    expect(startOfWeekIso("2026-12-14")).toBe("2026-12-14");
    expect(startOfWeekIso("2026-12-20")).toBe("2026-12-14");
  });
});
