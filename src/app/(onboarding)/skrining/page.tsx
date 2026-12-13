import { redirect } from "next/navigation";
import { hasActiveConsent } from "@/lib/consent";
import { getProfile } from "@/lib/profile/store";
import { getSessionUser } from "@/lib/session";
import { SkriningForm } from "./skrining-form";

export default async function SkriningPage({
  searchParams,
}: {
  searchParams: Promise<{ goal?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const profile = await getProfile(user.id);
  if (profile) redirect("/beranda");

  const params = await searchParams;
  const goal = params.goal === "maintain" ? "maintain" : "lose";
  const consented = await hasActiveConsent(user.id);

  return <SkriningForm goal={goal} alreadyConsented={consented} />;
}
