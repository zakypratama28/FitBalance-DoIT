import { describe, expect, it, vi } from "vitest";
import {
  createCalendar,
  disconnect,
  GoogleCalendarError,
  syncReminders,
  type EventIds,
} from "./google-sync";
import { googleEventResource, type Reminder } from "./reminder";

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

const reply = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), { status });
const noSleep = async () => {};

describe("google sync", () => {
  it("membuat kalender dengan nama dan zona waktu netral", async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(200, { id: "cal1" }));

    await expect(createCalendar(fetchFn, "t", "Asia/Jakarta", noSleep)).resolves.toBe("cal1");
    const [url, init] = fetchFn.mock.calls[0];
    expect(String(url)).toBe("https://www.googleapis.com/calendar/v3/calendars");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ summary: "SeimbangKu", timeZone: "Asia/Jakarta" });
    expect(init.headers.Authorization).toBe("Bearer t");
  });

  it("membuat acara yang belum ada dan mengembalikan id-nya", async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(200, { id: "evt1" }));

    await expect(
      syncReminders(fetchFn, "t", "cal", [breakfast], {}, undefined, noSleep),
    ).resolves.toEqual({ breakfast: "evt1" });
    expect(fetchFn.mock.calls[0][1].method).toBe("POST");
  });

  it("memperbarui acara yang sudah ada tanpa duplikat", async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(200, { id: "evt1" }));

    await syncReminders(fetchFn, "t", "cal", [breakfast], { breakfast: "evt1" }, undefined, noSleep);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(fetchFn.mock.calls[0][1].method).toBe("PATCH");
  });

  it("membuat ulang acara yang dihapus manual di Google", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(reply(404))
      .mockResolvedValueOnce(reply(200, { id: "evt2" }));

    await expect(
      syncReminders(fetchFn, "t", "cal", [breakfast], { breakfast: "evt1" }, undefined, noSleep),
    ).resolves.toEqual({ breakfast: "evt2" });
  });

  it("menghapus acara yang pengingatnya dimatikan", async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));

    await expect(
      syncReminders(fetchFn, "t", "cal", [], { breakfast: "evt1" }, undefined, noSleep),
    ).resolves.toEqual({});
    expect(fetchFn.mock.calls[0][1].method).toBe("DELETE");
  });

  it("menyimpan id parsial lewat onSaved saat gagal di tengah", async () => {
    const saved: EventIds[] = [];
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(reply(200, { id: "evt1" }))
      .mockResolvedValueOnce(reply(500));

    await expect(
      syncReminders(
        fetchFn,
        "t",
        "cal",
        [breakfast, weighIn],
        {},
        async (ids) => {
          saved.push(ids);
        },
        noSleep,
      ),
    ).rejects.toThrow("500");
    expect(saved).toEqual([{ breakfast: "evt1" }]);
  });

  it("mencoba lagi dengan jeda saat kena 429", async () => {
    const sleep = vi.fn(async () => {});
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(reply(429))
      .mockResolvedValueOnce(reply(403))
      .mockResolvedValueOnce(reply(200, { id: "evt1" }));

    await expect(
      syncReminders(fetchFn, "t", "cal", [breakfast], {}, undefined, sleep),
    ).resolves.toEqual({ breakfast: "evt1" });
    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls).toEqual([[500], [1000]]);
  });

  it("menyerah setelah tiga percobaan dan tidak membocorkan isi respons", async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      reply(403, { error: { message: "rahasia pribadi" } }),
    );

    const error = await syncReminders(
      fetchFn,
      "t",
      "cal",
      [breakfast],
      {},
      undefined,
      noSleep,
    ).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(GoogleCalendarError);
    expect((error as GoogleCalendarError).status).toBe(403);
    expect((error as Error).message).not.toContain("rahasia");
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it("menghapus kalender lalu mencabut token saat diputuskan", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(reply(200));

    await disconnect(fetchFn, "t", "cal", noSleep);
    expect(String(fetchFn.mock.calls[0][0])).toContain("/calendars/cal");
    expect(String(fetchFn.mock.calls[1][0])).toContain("/revoke");
    expect(fetchFn.mock.calls[1][1].body).toEqual(new URLSearchParams({ token: "t" }));
  });

  it("tidak menganggap kalender yang sudah hilang sebagai error saat memutuskan", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(reply(404))
      .mockResolvedValueOnce(reply(200));

    await expect(disconnect(fetchFn, "t", "cal", noSleep)).resolves.toBeUndefined();
  });

  it("judul dan isi acara tetap netral", () => {
    const text = JSON.stringify([googleEventResource(breakfast), googleEventResource(weighIn)]);
    expect(text).not.toMatch(/kkal|kalori|berat|timbang|diet/i);
  });
});
