import { like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PUT as profilePut } from "@/app/api/profile/route";
import { GET as icsGet } from "@/app/api/reminders.ics/route";
import { GET as remindersGet, PUT as remindersPut } from "@/app/api/reminders/route";
import { POST as screeningPost } from "@/app/api/screening/route";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { grantConsent, revokeConsent } from "@/lib/consent";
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

beforeAll(migrateTestDb, 60_000);

afterAll(async () => {
  await getDb().delete(user).where(like(user.email, "uji-%@example.com"));
});

function request(
  path: string,
  method: string,
  body?: unknown,
  cookie?: string,
) {
  return new Request(`${TEST_BASE_URL}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function setupUser() {
  const account = await signUpTestUser();
  await grantConsent(account.userId);
  await profilePut(request("/api/profile", "PUT", profileBody, account.cookie));
  await screeningPost(
    request("/api/screening", "POST", screeningBody, account.cookie),
  );
  return account;
}

describe("pengingat", () => {
  it("memberi default mati lalu menyimpan pilihan", async () => {
    const account = await setupUser();

    const initial = await (
      await remindersGet(
        request("/api/reminders", "GET", undefined, account.cookie),
      )
    ).json();
    expect(initial.timeZone).toBe("Asia/Jakarta");
    expect(initial.reminders).toHaveLength(4);
    expect(initial.reminders.every((item: { enabled: boolean }) => !item.enabled)).toBe(true);

    const saved = await remindersPut(
      request(
        "/api/reminders",
        "PUT",
        { reminders: settings },
        account.cookie,
      ),
    );
    expect(saved.status).toBe(200);
    const body = await saved.json();
    expect(body.reminders.find((item: { kind: string }) => item.kind === "breakfast")).toMatchObject({
      enabled: true,
      time: "07:00",
    });
    expect(body.reminders.find((item: { kind: string }) => item.kind === "weigh_in")).toMatchObject({
      enabled: true,
    });
  });

  it("membuat .ics netral hanya dari pengingat aktif", async () => {
    const account = await setupUser();

    const empty = await icsGet(
      request("/api/reminders.ics", "GET", undefined, account.cookie),
    );
    expect(empty.status).toBe(200);
    expect(await empty.text()).not.toContain("BEGIN:VEVENT");

    await remindersPut(
      request(
        "/api/reminders",
        "PUT",
        { reminders: settings },
        account.cookie,
      ),
    );

    const response = await icsGet(
      request("/api/reminders.ics", "GET", undefined, account.cookie),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/calendar");
    expect(response.headers.get("content-disposition")).toContain(
      "seimbangku.ics",
    );

    const ics = await response.text();
    expect(ics.split("BEGIN:VEVENT")).toHaveLength(3);
    expect(ics).toContain("Waktunya sarapan");
    expect(ics).toContain("Cek rutin mingguan");
    expect(ics).not.toMatch(/kkal|kalori|berat|diet/i);
  });

  it("menolak jam atau jenis dobel", async () => {
    const account = await setupUser();

    const badTime = await remindersPut(
      request(
        "/api/reminders",
        "PUT",
        { reminders: [{ ...settings[0], time: "25:00" }] },
        account.cookie,
      ),
    );
    expect(badTime.status).toBe(400);

    const duplicate = await remindersPut(
      request(
        "/api/reminders",
        "PUT",
        { reminders: [settings[0], settings[0]] },
        account.cookie,
      ),
    );
    expect(duplicate.status).toBe(400);
  });

  it("mewajibkan sesi, consent, dan memisahkan pengguna", async () => {
    const noSession = await remindersGet(request("/api/reminders", "GET"));
    expect(noSession.status).toBe(401);

    const owner = await setupUser();
    const other = await setupUser();
    await remindersPut(
      request(
        "/api/reminders",
        "PUT",
        { reminders: settings },
        owner.cookie,
      ),
    );

    const otherState = await (
      await remindersGet(
        request("/api/reminders", "GET", undefined, other.cookie),
      )
    ).json();
    expect(otherState.reminders.every((item: { enabled: boolean }) => !item.enabled)).toBe(true);

    await revokeConsent(owner.userId);
    const noConsent = await remindersGet(
      request("/api/reminders", "GET", undefined, owner.cookie),
    );
    expect(noConsent.status).toBe(403);
  });
});
