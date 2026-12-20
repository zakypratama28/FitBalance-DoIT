import { getAuth } from "@/lib/auth";
import { formatDateInTimeZone } from "@/lib/date";
import {
  deleteCalendarLink,
  deleteGoogleAccount,
  getCalendarLink,
  markCalendarError,
  markCalendarSynced,
  resetCalendarLink,
  saveCalendarLink,
  updateCalendarEventIds,
} from "./calendar-store";
import {
  createCalendar,
  disconnect,
  GoogleCalendarError,
  syncReminders,
  type EventIds,
} from "./google-sync";
import { resolveTimeZone, type Reminder, type TimeZone } from "./reminder";
import { getEnabledReminders } from "./store";

export class CalendarNotLinkedError extends Error {}

async function getGoogleToken(accountId: string, headers: Headers) {
  const { accessToken } = await getAuth().api.getAccessToken({
    body: { accountId },
    headers,
  });
  return accessToken;
}

async function findGoogleAccountId(headers: Headers) {
  const accounts = await getAuth().api.listUserAccounts({ headers });
  return accounts.find((entry) => entry.providerId === "google")?.id ?? null;
}

function activeReminders(
  rows: { kind: Reminder["kind"]; time: string; timeZone: TimeZone }[],
  timeZone: string,
): Reminder[] {
  const startDate = formatDateInTimeZone(new Date(), timeZone);
  return rows.map((row) => ({ ...row, startDate }));
}

// ponytail: kunci per pengguna di memori proses. Cukup untuk satu instance Docker;
// ganti ke advisory lock PostgreSQL bila aplikasi berjalan di beberapa instance.
const locks = new Map<string, Promise<unknown>>();

function withUserLock<T>(userId: string, task: () => Promise<T>): Promise<T> {
  const previous = locks.get(userId) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(task);
  locks.set(userId, next);
  return next.finally(() => {
    if (locks.get(userId) === next) locks.delete(userId);
  });
}

export type CalendarSyncResult =
  | { synced: true }
  | { synced: false; error: "sync_failed" };

export async function connectCalendar(userId: string, headers: Headers) {
  return withUserLock(userId, async () => {
    const accountId = await findGoogleAccountId(headers);
    if (!accountId) throw new CalendarNotLinkedError();

    const token = await getGoogleToken(accountId, headers);
    const current = await getCalendarLink(userId);
    if (current) {
      // Sudah terhubung: cukup sinkron ulang agar jam terbaru ikut terkirim.
      const result = await runSync(userId, token, current);
      if (!result.synced) throw new Error(result.error);
      return { connected: true, calendarId: current.calendarId };
    }

    const timeZone = await resolveUserTimeZone(userId);
    const calendarId = await createCalendar(fetch, token, timeZone);
    await saveCalendarLink(userId, calendarId);
    const result = await runSync(userId, token, { calendarId, eventIds: {} });
    if (!result.synced) throw new Error(result.error);

    return { connected: true, calendarId };
  });
}

export async function syncCalendar(
  userId: string,
  headers: Headers,
): Promise<CalendarSyncResult> {
  return withUserLock(userId, async () => {
    const link = await getCalendarLink(userId);
    if (!link) return { synced: true };

    try {
      const accountId = await findGoogleAccountId(headers);
      if (!accountId) {
        await markCalendarError(userId, "disconnected");
        return { synced: false, error: "sync_failed" };
      }
      const token = await getGoogleToken(accountId, headers);
      return await runSync(userId, token, link);
    } catch {
      await markCalendarError(userId, "disconnected");
      return { synced: false, error: "sync_failed" };
    }
  });
}

async function runSync(
  userId: string,
  token: string,
  link: { calendarId: string; eventIds: EventIds },
): Promise<CalendarSyncResult> {
  const active = activeReminders(
    await getEnabledReminders(userId),
    await resolveUserTimeZone(userId),
  );
  const save = (ids: EventIds) => updateCalendarEventIds(userId, ids);

  try {
    await syncReminders(fetch, token, link.calendarId, active, link.eventIds, save);
    await markCalendarSynced(userId);
    return { synced: true };
  } catch (error) {
    if (!(error instanceof GoogleCalendarError) || error.status !== 404) {
      await markCalendarError(userId, "sync_failed");
      return { synced: false, error: "sync_failed" };
    }
  }

  // Kalender SeimbangKu dihapus manual di Google: buat kalender baru lalu sinkron ulang.
  try {
    const timeZone = await resolveUserTimeZone(userId);
    const calendarId = await createCalendar(fetch, token, timeZone);
    await resetCalendarLink(userId, calendarId);
    await syncReminders(fetch, token, calendarId, active, {}, save);
    await markCalendarSynced(userId);
    return { synced: true };
  } catch {
    await markCalendarError(userId, "sync_failed");
    return { synced: false, error: "sync_failed" };
  }
}

export async function disconnectCalendar(userId: string, headers: Headers) {
  return withUserLock(userId, async () => {
    const link = await getCalendarLink(userId);
    if (!link) return { disconnected: true };

    const accountId = await findGoogleAccountId(headers);
    if (accountId) {
      try {
        const token = await getGoogleToken(accountId, headers);
        await disconnect(fetch, token, link.calendarId);
      } catch {
        // Token sudah dicabut atau kalender sudah hilang: tetap bersihkan data lokal.
      }
      await deleteGoogleAccount(userId);
    }
    await deleteCalendarLink(userId);
    return { disconnected: true };
  });
}

async function resolveUserTimeZone(userId: string): Promise<TimeZone> {
  const rows = await getEnabledReminders(userId);
  if (rows[0]) return rows[0].timeZone;
  const { getProfile } = await import("@/lib/profile/store");
  const profile = await getProfile(userId);
  return profile ? resolveTimeZone(profile.timezone) : "Asia/Jakarta";
}
