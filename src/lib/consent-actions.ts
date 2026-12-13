"use server";

import { revalidatePath } from "next/cache";
import { grantConsent, revokeConsent } from "@/lib/consent";
import { getSessionUser } from "@/lib/session";

function revalidateProfileViews() {
  revalidatePath("/profil");
  revalidatePath("/target");
  revalidatePath("/beranda");
}

async function grantForCurrentUser() {
  const user = await getSessionUser();
  if (!user) return false;

  await grantConsent(user.id);
  revalidateProfileViews();
  return true;
}

async function revokeForCurrentUser() {
  const user = await getSessionUser();
  if (!user) return false;

  await revokeConsent(user.id);
  revalidateProfileViews();
  return true;
}

export async function grantConsentForOnboarding() {
  const ok = await grantForCurrentUser();
  return { ok };
}

export async function grantConsentFormAction() {
  await grantForCurrentUser();
}

export async function revokeConsentFormAction() {
  await revokeForCurrentUser();
}
