import "dotenv/config";
import { eq, like } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const authState = vi.hoisted(() => ({
  googleAccountId: "google-acc-1" as string | null,
  token: "google-token-1",
}));

vi.mock("@/lib/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth")>();
  const real = actual.getAuth();
  const originalList = real.api.listUserAccounts.bind(real.api);
  const originalToken = real.api.getAccessToken.bind(real.api);
  return {
    ...actual,
    isGoogleCalendarConfigured: () => true,
    getAuth: () => ({
      ...real,
      api: {
        ...real.api,
        listUserAccounts: vi.fn(async (input: Parameters<typeof originalList>[0]) => {
          const accounts = await originalList(input);
          // Tes menguji jalur tanpa akun Google lewat flag di DB; bila ada akun google asli pakai itu.
          return accounts.some((entry) => entry.providerId === "google")
            ? accounts
            : authState.googleAccountId
              ? [...accounts, { id: authState.googleAccountId, providerId: "google" }]
              : accounts;
        }),
        getAccessToken: vi.fn(async (input: Parameters<typeof originalToken>[0]) => {
          const id = (input?.body as { accountId?: string } | undefined)?.accountId;
          if (id === authState.googleAccountId) return { accessToken: authState.token };
          return originalToken(input);
        }),
      },
    }),
  };
});

import { DELETE as accountDelete } from "@/app/api/account/route";
import { POST as connectPost } from "@/app/api/calendar/connect/route";
import { DELETE as calendarDelete } from "@/app/api/calendar/route";
import { PUT as profilePut } from "@/app/api/profile/route";
import { GET as remindersGet, PUT as remindersPut } from "@/app/api/reminders/route";
import { POST as screeningPost } from "@/app/api/screening/route";
import { getDb } from "@/db";
import { calendarLinks, user } from "@/db/schema";
import { grantConsent, revokeConsent } from "@/lib/consent";
import { getCalendarLink } from "@/lib/reminder/calendar-store";
import { signUpTestUser, TEST_BASE_URL } from "../helpers/auth";
import { migrateTestDb } from "../helpers/db";

const profileBody = {
  birthDate: "2001-01-01",
  timezone: "Asia/Jakarta",
  sex: "male",
  heightCm: 170,
  weightKg: 70,
  activityLevel: "light",
  goal: "lose",
  targetWeightKg: 67,
};

const screeningBody = {
  birthDate: "2001-01-01",
  timezone: "Asia/Jakarta",
  heightCm: 170,
  weightKg: 70,
  pregnantOrBreastfeeding: false,
  medicalCondition: false,
  scoffAnswers: [false, false, false, false, false],
};

const settings = [
  { kind: "breakfast", time: "07:00", enabled: true },
  { kind: "lunch", time: "12:00", enabled: false },
  { kind: "dinner", time: "18:30", enabled: false },
  { kind: "weigh_in", time: "06:30", enabled: true },
];

type GoogleCall = { url: string; method: string; body: unknown };

function json(status: number, body: unknown = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function fakeGoogle(onRequest?: (call: GoogleCall) => Response | undefined) {
  const calls: GoogleCall[] = [];
  let created = 0;
  let eventSeq = 0;
  const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const rawBody = init?.body ? String(init.body) : undefined;
    let body: unknown;
    try {
      body = rawBody ? JSON.parse(rawBody) : undefined;
    } catch {
      body = rawBody;
    }
    const call = { url, method, body };
    calls.push(call);

    const custom = onRequest?.(call);
    if (custom) return custom;

    if (url.endsWith("/calendars") && method === "POST") {
      created += 1;
      return json(200, { id: `cal-${created}` });
    }
    if (url.includes("/events") && method === "POST") {
      eventSeq += 1;
      return json(200, { id: `evt-${eventSeq}` });
    }
    if (url.includes("/events") && method === "PATCH") {
      return json(200, { id: "evt-patched" });
    }
    if (url.includes("/revoke")) {
      return json(200);
    }
    if (method === "DELETE" || method === "PATCH") {
      return new Response(null, { status: 204 });
    }
    return json(200, { id: "ok" });
  });

  return { fetchFn, calls };
}

beforeAll(migrateTestDb, 60_000);

let fetchSpy: ReturnType<typeof vi.spyOn> | null = null;

beforeEach(() => {
  authState.googleAccountId = "google-acc-1";
  authState.token = "google-token-1";
});

afterEach(() => {
  fetchSpy?.mockRestore();
  fetchSpy = null;
});

afterAll(async () => {
  await getDb().delete(user).where(like(user.email, "uji-%@example.com"));
});

function request(path: string, method: string, body?: unknown, cookie?: string) {
  return new Request(`${TEST_BASE_URL}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function useGoogle(fake: ReturnType<typeof fakeGoogle>) {
  fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(fake.fetchFn as typeof fetch);
  return fake;
}

async function setupUser() {
  const created = await signUpTestUser();
  await grantConsent(created.userId);
  await profilePut(request("/api/profile", "PUT", profileBody, created.cookie));
  await screeningPost(request("/api/screening", "POST", screeningBody, created.cookie));
  return created;
}

async function saveSettings(cookie: string) {
  return remindersPut(request("/api/reminders", "PUT", { reminders: settings }, cookie));
}

async function connect(cookie: string) {
  return connectPost(request("/api/calendar/connect", "POST", undefined, cookie));
}

describe("sinkron Google Kalender", () => {
  it("mewajibkan sesi, consent, dan profil", async () => {
    const noSession = await connectPost(request("/api/calendar/connect", "POST"));
    expect(noSession.status).toBe(401);

    const noConsent = await connectPost(
      request("/api/calendar/connect", "POST", undefined, (await signUpTestUser()).cookie),
    );
    expect(noConsent.status).toBe(403);

    const noProfile = await signUpTestUser();
    await grantConsent(noProfile.userId);
    const missingProfile = await connectPost(
      request("/api/calendar/connect", "POST", undefined, noProfile.cookie),
    );
    expect(missingProfile.status).toBe(409);
  });

  it("menolak bila akun Google belum ditautkan", async () => {
    const owner = await setupUser();
    authState.googleAccountId = null;
    const fake = useGoogle(fakeGoogle());

    const response = await connect(owner.cookie);
    expect(response.status).toBe(409);
    expect(fake.calls).toHaveLength(0);
  });

  it("membuat kalender, menyimpan link, dan menyinkronkan pengingat aktif", async () => {
    const owner = await setupUser();
    await saveSettings(owner.cookie);
    const fake = useGoogle(fakeGoogle());

    const response = await connect(owner.cookie);
    expect(response.status).toBe(200);
    expect((await response.json()).calendarId).toBe("cal-1");

    const link = await getCalendarLink(owner.userId);
    expect(link?.calendarId).toBe("cal-1");
    expect(Object.keys(link?.eventIds ?? {}).sort()).toEqual(["breakfast", "weigh_in"]);
    expect(link?.lastSyncedAt).not.toBeNull();
    expect(link?.lastError).toBeNull();

    const createCalendarCall = fake.calls.find(
      (call) => call.url.endsWith("/calendars") && call.method === "POST",
    );
    expect(createCalendarCall?.body).toEqual({ summary: "SeimbangKu", timeZone: "Asia/Jakarta" });
    expect(fake.calls.every((call) => call.url.includes("googleapis.com"))).toBe(true);
  });

  it("klik ganda bersamaan hanya membuat satu kalender", async () => {
    const owner = await setupUser();
    const fake = useGoogle(fakeGoogle());

    const [first, second] = await Promise.all([connect(owner.cookie), connect(owner.cookie)]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(
      fake.calls.filter((call) => call.url.endsWith("/calendars") && call.method === "POST"),
    ).toHaveLength(1);
  });

  it("PUT pengingat menyinkronkan hanya bila terhubung", async () => {
    const owner = await setupUser();
    const fake = useGoogle(fakeGoogle());

    const before = await saveSettings(owner.cookie);
    expect((await before.json()).calendarSynced).toBe(true);
    expect(fake.calls).toHaveLength(0);

    await connect(owner.cookie);
    fake.calls.length = 0;

    const updated = await saveSettings(owner.cookie);
    const body = await updated.json();
    expect(updated.status).toBe(200);
    expect(body.calendarSynced).toBe(true);
    expect(
      body.reminders.find((item: { kind: string }) => item.kind === "breakfast"),
    ).toMatchObject({ enabled: true });
    expect(fake.calls.some((call) => call.url.includes("/events"))).toBe(true);
  });

  it("membuat ulang kalender bila kalender dihapus manual di Google", async () => {
    const owner = await setupUser();
    let deleted = false;
    const fake = useGoogle(
      fakeGoogle((call) => {
        if (!deleted && call.url.includes("/calendars/cal-1/events")) {
          deleted = true;
          return json(404);
        }
        return undefined;
      }),
    );

    await connect(owner.cookie);
    fake.calls.length = 0;
    const response = await saveSettings(owner.cookie);
    expect((await response.json()).calendarSynced).toBe(true);
    expect((await getCalendarLink(owner.userId))?.calendarId).toBe("cal-2");
    expect(
      fake.calls.some((call) => call.url.endsWith("/calendars") && call.method === "POST"),
    ).toBe(true);
  });

  it("menandai sambungan terputus bila token dicabut, dan pulih saat dihubungkan lagi", async () => {
    const owner = await setupUser();
    const fake = useGoogle(fakeGoogle());

    await connect(owner.cookie);
    expect((await getCalendarLink(owner.userId))?.lastError).toBeNull();

    authState.googleAccountId = null;
    const failed = await saveSettings(owner.cookie);
    const failedBody = await failed.json();
    expect(failed.status).toBe(200);
    expect(failedBody.calendarSynced).toBe(false);
    expect((await getCalendarLink(owner.userId))?.lastError).toBe("disconnected");

    authState.googleAccountId = "google-acc-1";
    fake.calls.length = 0;
    const retried = await saveSettings(owner.cookie);
    expect((await retried.json()).calendarSynced).toBe(true);
    expect((await getCalendarLink(owner.userId))?.lastError).toBeNull();
  });

  it("tidak membatalkan simpan pengingat saat Google error", async () => {
    const owner = await setupUser();
    useGoogle(fakeGoogle((call) => (call.url.includes("googleapis.com") ? json(500) : undefined)));

    const saved = await saveSettings(owner.cookie);
    expect(saved.status).toBe(200);
    const state = await (
      await remindersGet(request("/api/reminders", "GET", undefined, owner.cookie))
    ).json();
    expect(
      state.reminders.find((item: { kind: string }) => item.kind === "breakfast").enabled,
    ).toBe(true);
  });

  it("memutuskan sambungan: hapus kalender, cabut token, hapus baris", async () => {
    const owner = await setupUser();
    const fake = useGoogle(fakeGoogle());
    await connect(owner.cookie);
    fake.calls.length = 0;

    const response = await calendarDelete(
      request("/api/calendar", "DELETE", undefined, owner.cookie),
    );
    expect(response.status).toBe(200);
    expect(await getCalendarLink(owner.userId)).toBeNull();
    expect(
      fake.calls.find((call) => call.url.endsWith("/calendars/cal-1") && call.method === "DELETE"),
    ).toBeDefined();
    expect(fake.calls.find((call) => call.url.includes("/revoke"))?.method).toBe("POST");
  });

  it("pengguna lain tidak bisa memutuskan atau memengaruhi sambungan milik orang lain", async () => {
    const owner = await setupUser();
    const other = await setupUser();
    useGoogle(fakeGoogle());
    await connect(owner.cookie);

    const noSession = await calendarDelete(request("/api/calendar", "DELETE"));
    expect(noSession.status).toBe(401);

    const otherDisconnect = await calendarDelete(
      request("/api/calendar", "DELETE", undefined, other.cookie),
    );
    expect(otherDisconnect.status).toBe(200);
    expect(await getCalendarLink(owner.userId)).not.toBeNull();
    expect(await getCalendarLink(other.userId)).toBeNull();

    await revokeConsent(owner.userId);
    const noConsent = await calendarDelete(
      request("/api/calendar", "DELETE", undefined, owner.cookie),
    );
    expect(noConsent.status).toBe(403);
  });

  it("menghapus kalender dan mencabut token saat akun dihapus", async () => {
    const owner = await setupUser();
    const fake = useGoogle(fakeGoogle());
    await connect(owner.cookie);
    fake.calls.length = 0;

    const response = await accountDelete(
      request("/api/account", "DELETE", { password: owner.password }, owner.cookie),
    );
    expect(response.status).toBe(200);
    expect(
      fake.calls.some(
        (call) => call.url.includes("/calendars/cal-1") && call.method === "DELETE",
      ),
    ).toBe(true);
    expect(fake.calls.some((call) => call.url.includes("/revoke"))).toBe(true);
    expect(
      await getDb().select().from(calendarLinks).where(eq(calendarLinks.userId, owner.userId)),
    ).toHaveLength(0);
  });

  it("tetap menghapus akun walau Google gagal dihubungi", async () => {
    const owner = await setupUser();
    useGoogle(fakeGoogle((call) => (call.url.includes("googleapis.com") ? json(500) : undefined)));
    await connect(owner.cookie).catch(() => undefined);

    const response = await accountDelete(
      request("/api/account", "DELETE", { password: owner.password }, owner.cookie),
    );
    expect(response.status).toBe(200);
    expect(await getDb().select().from(user).where(eq(user.id, owner.userId))).toHaveLength(0);
  });
});
