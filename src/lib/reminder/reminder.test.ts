import { describe, expect, it } from "vitest";
import {
  buildIcs,
  googleCalendarLink,
  localRange,
  type Reminder,
} from "./reminder";

// 2026-12-13 adalah hari Minggu.
const breakfast: Reminder = {
  kind: "breakfast",
  time: "07:00",
  timeZone: "Asia/Jakarta",
  startDate: "2026-12-13",
};
const weighIn: Reminder = {
  kind: "weigh_in",
  time: "06:30",
  timeZone: "Asia/Jakarta",
  startDate: "2026-12-13",
};

describe("reminder", () => {
  it("membuat rentang 15 menit", () => {
    expect(localRange(breakfast)).toEqual({
      start: "2026-12-13T07:00:00",
      end: "2026-12-13T07:15:00",
    });
  });

  it("memindahkan pengingat timbang ke Senin berikutnya", () => {
    expect(localRange(weighIn).start).toBe("2026-12-14T06:30:00");
    expect(
      localRange({ ...weighIn, startDate: "2026-12-14" }).start,
    ).toBe("2026-12-14T06:30:00");
  });

  it("melewati tengah malam dengan benar", () => {
    expect(localRange({ ...breakfast, time: "23:50" }).end).toBe(
      "2026-12-14T00:05:00",
    );
  });

  it("menolak input tidak valid", () => {
    expect(() => localRange({ ...breakfast, time: "25:00" })).toThrow();
    expect(() =>
      localRange({ ...breakfast, startDate: "2026-02-30" }),
    ).toThrow();
  });

  it("membuat tautan Google Kalender", () => {
    const url = new URL(googleCalendarLink(breakfast));
    expect(url.searchParams.get("dates")).toBe(
      "20261213T070000/20261213T071500",
    );
    expect(url.searchParams.get("ctz")).toBe("Asia/Jakarta");
    expect(url.searchParams.get("recur")).toBe("RRULE:FREQ=DAILY");
  });

  it("membuat file .ics dengan CRLF", () => {
    const ics = buildIcs(
      [breakfast, weighIn],
      new Date("2026-12-13T03:00:00Z"),
    );
    expect(ics).toContain("DTSTART;TZID=Asia/Jakarta:20261213T070000\r\n");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO\r\n");
    expect(ics.split("BEGIN:VEVENT")).toHaveLength(3);
    expect(ics.replace(/\r\n/g, "")).not.toContain("\n");
  });

  it("tidak memuat kalori, berat, atau kata diet", () => {
    expect(buildIcs([breakfast, weighIn])).not.toMatch(
      /kkal|kalori|berat|timbang|diet/i,
    );
  });
});
