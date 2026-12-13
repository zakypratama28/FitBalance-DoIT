import { hasActiveConsent } from "@/lib/consent";
import { buildPlan } from "@/lib/profile/plan";
import { getLatestScreening, getProfile } from "@/lib/profile/store";

export async function getProfileContext(userId: string) {
  const [profile, screening, consent] = await Promise.all([
    getProfile(userId),
    getLatestScreening(userId),
    hasActiveConsent(userId),
  ]);

  return {
    profile,
    screening,
    consent,
    plan:
      profile && consent && screening
        ? buildPlan(profile, screening.status)
        : null,
  };
}
