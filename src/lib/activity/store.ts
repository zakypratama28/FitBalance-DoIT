import { and, asc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { activities, activityLogs } from "@/db/schema";
import { estimateActivityKcal } from "@/lib/engine/activity";

export async function getActivities() {
  return getDb().select().from(activities).orderBy(asc(activities.name));
}

export async function getActivityLogs(
  userId: string,
  startDate: string,
  endDate: string,
) {
  return getDb()
    .select({
      id: activityLogs.id,
      activityCode: activityLogs.activityCode,
      date: activityLogs.date,
      minutes: activityLogs.minutes,
      kcalEst: activityLogs.kcalEst,
      name: activities.name,
      met: activities.met,
    })
    .from(activityLogs)
    .innerJoin(activities, eq(activityLogs.activityCode, activities.code))
    .where(
      and(
        eq(activityLogs.userId, userId),
        gte(activityLogs.date, startDate),
        lte(activityLogs.date, endDate),
      ),
    )
    .orderBy(asc(activityLogs.date), asc(activityLogs.createdAt));
}

type LogActivityInput = {
  userId: string;
  activityCode: string;
  date: string;
  minutes: number;
  weightKg: number;
};

export async function logActivity({
  userId,
  activityCode,
  date,
  minutes,
  weightKg,
}: LogActivityInput) {
  const [activity] = await getDb()
    .select()
    .from(activities)
    .where(eq(activities.code, activityCode))
    .limit(1);

  if (!activity) return null;

  const kcalEst = estimateActivityKcal({
    met: activity.met,
    weightKg,
    minutes,
  });

  const [row] = await getDb()
    .insert(activityLogs)
    .values({
      userId,
      activityCode,
      date,
      minutes,
      kcalEst,
    })
    .returning();

  if (!row) {
    throw new Error("Gagal menyimpan aktivitas");
  }

  return { ...row, name: activity.name, met: activity.met };
}
