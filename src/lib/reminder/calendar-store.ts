import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { account, calendarLinks } from "@/db/schema";
import type { EventIds } from "./google-sync";

export async function getCalendarLink(userId: string) {
  const [row] = await getDb()
    .select()
    .from(calendarLinks)
    .where(eq(calendarLinks.userId, userId));
  return row ?? null;
}

export async function saveCalendarLink(userId: string, calendarId: string) {
  await getDb()
    .insert(calendarLinks)
    .values({ userId, calendarId })
    .onConflictDoUpdate({
      target: calendarLinks.userId,
      set: {
        calendarId,
        eventIds: {},
        connectedAt: new Date(),
        lastSyncedAt: null,
        lastError: null,
      },
    });
}

export async function resetCalendarLink(userId: string, calendarId: string) {
  await getDb()
    .update(calendarLinks)
    .set({ calendarId, eventIds: {}, lastError: null })
    .where(eq(calendarLinks.userId, userId));
}

export async function updateCalendarEventIds(userId: string, eventIds: EventIds) {
  await getDb()
    .update(calendarLinks)
    .set({ eventIds })
    .where(eq(calendarLinks.userId, userId));
}

export async function markCalendarSynced(userId: string, at: Date = new Date()) {
  await getDb()
    .update(calendarLinks)
    .set({ lastSyncedAt: at, lastError: null })
    .where(eq(calendarLinks.userId, userId));
}

export async function markCalendarError(userId: string, code: string) {
  await getDb()
    .update(calendarLinks)
    .set({ lastError: code })
    .where(eq(calendarLinks.userId, userId));
}

export async function deleteCalendarLink(userId: string) {
  await getDb()
    .delete(calendarLinks)
    .where(eq(calendarLinks.userId, userId));
}

export async function deleteGoogleAccount(userId: string) {
  await getDb()
    .delete(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, "google")));
}
