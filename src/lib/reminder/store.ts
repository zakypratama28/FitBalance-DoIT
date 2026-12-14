import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { reminders } from "@/db/schema";
import {
  REMINDER_KINDS,
  type ReminderKind,
  type TimeZone,
} from "./reminder";

export type ReminderSetting = {
  kind: ReminderKind;
  time: string;
  enabled: boolean;
};

export const DEFAULT_REMINDERS: Record<ReminderKind, string> = {
  breakfast: "07:00",
  lunch: "12:00",
  dinner: "18:30",
  weigh_in: "06:30",
};

export async function getReminders(userId: string, timeZone: TimeZone) {
  const rows = await getDb()
    .select()
    .from(reminders)
    .where(eq(reminders.userId, userId));

  return REMINDER_KINDS.map((kind) => {
    const row = rows.find((entry) => entry.kind === kind);
    return {
      kind,
      time: row?.time ?? DEFAULT_REMINDERS[kind],
      enabled: row?.enabled ?? false,
      timeZone: (row?.timeZone as TimeZone | undefined) ?? timeZone,
    };
  });
}

export async function saveReminders(
  userId: string,
  timeZone: TimeZone,
  settings: ReminderSetting[],
) {
  const db = getDb();

  await db.transaction(async (tx) => {
    for (const setting of settings) {
      await tx
        .insert(reminders)
        .values({
          userId,
          kind: setting.kind,
          time: setting.time,
          timeZone,
          enabled: setting.enabled,
        })
        .onConflictDoUpdate({
          target: [reminders.userId, reminders.kind],
          set: {
            time: setting.time,
            timeZone,
            enabled: setting.enabled,
          },
        });
    }
  });
}

export async function getEnabledReminders(userId: string) {
  const rows = await getDb()
    .select()
    .from(reminders)
    .where(and(eq(reminders.userId, userId), eq(reminders.enabled, true)))
    .orderBy(asc(reminders.kind));

  return rows.map((row) => ({
    kind: row.kind,
    time: row.time,
    timeZone: row.timeZone as TimeZone,
  }));
}
