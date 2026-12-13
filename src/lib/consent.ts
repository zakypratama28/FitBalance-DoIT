import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { consents } from "@/db/schema";

export const CONSENT_TYPE = "health_data";
export const HEALTH_CONSENT_VERSION = "health-data-v1";

export async function getActiveConsent(
  userId: string,
  version: string = HEALTH_CONSENT_VERSION,
) {
  const [row] = await getDb()
    .select()
    .from(consents)
    .where(
      and(
        eq(consents.userId, userId),
        eq(consents.type, CONSENT_TYPE),
        eq(consents.version, version),
        isNull(consents.revokedAt),
      ),
    )
    .orderBy(desc(consents.grantedAt))
    .limit(1);

  return row ?? null;
}

export async function hasActiveConsent(
  userId: string,
  version: string = HEALTH_CONSENT_VERSION,
) {
  return (await getActiveConsent(userId, version)) !== null;
}

export async function grantConsent(
  userId: string,
  version: string = HEALTH_CONSENT_VERSION,
) {
  const [row] = await getDb()
    .insert(consents)
    .values({ userId, type: CONSENT_TYPE, version })
    .returning();

  if (!row) {
    throw new Error("Gagal menyimpan persetujuan");
  }

  return row;
}

export async function revokeConsent(userId: string) {
  const rows = await getDb()
    .update(consents)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(consents.userId, userId),
        eq(consents.type, CONSENT_TYPE),
        isNull(consents.revokedAt),
      ),
    )
    .returning({ id: consents.id });

  return rows.length;
}
