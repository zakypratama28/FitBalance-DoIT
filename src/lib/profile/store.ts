import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles, safetyScreenings } from "@/db/schema";
import type { SafetyResult } from "@/lib/safety";
import type { ProfileInput } from "@/lib/validation/profile";

export type ProfileRow = typeof profiles.$inferSelect;
export type ScreeningRow = typeof safetyScreenings.$inferSelect;

export async function getProfile(userId: string) {
  const [row] = await getDb()
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  return row ?? null;
}

export async function saveProfile(userId: string, input: ProfileInput) {
  const values = {
    birthDate: input.birthDate,
    sex: input.sex,
    heightCm: input.heightCm,
    weightKg: input.weightKg,
    activityLevel: input.activityLevel,
    goal: input.goal,
    targetWeightKg: input.targetWeightKg ?? null,
    timezone: input.timezone,
  };

  const [row] = await getDb()
    .insert(profiles)
    .values({ userId, ...values })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: { ...values, updatedAt: new Date() },
    })
    .returning();

  if (!row) {
    throw new Error("Gagal menyimpan profil");
  }

  return row;
}

export async function getLatestScreening(userId: string) {
  const [row] = await getDb()
    .select()
    .from(safetyScreenings)
    .where(eq(safetyScreenings.userId, userId))
    .orderBy(desc(safetyScreenings.createdAt))
    .limit(1);

  return row ?? null;
}

export async function saveScreening(userId: string, result: SafetyResult) {
  const [row] = await getDb()
    .insert(safetyScreenings)
    .values({
      userId,
      status: result.status,
      resultFlags: result.flags,
      scoffScore: result.scoffScore,
    })
    .returning();

  if (!row) {
    throw new Error("Gagal menyimpan hasil skrining");
  }

  return row;
}
