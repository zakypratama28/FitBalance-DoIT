import { redirect } from "next/navigation";
import { hasActiveConsent } from "@/lib/consent";
import { getProfile } from "@/lib/profile/store";
import { getSessionUser } from "@/lib/session";
import { DataForm } from "./data-form";

type DataPageProps = {
  searchParams: Promise<{ goal?: string; edit?: string }>;
};

export default async function DataPage({ searchParams }: DataPageProps) {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const params = await searchParams;
  const edit = params.edit === "1";
  const goal = params.goal === "maintain" ? "maintain" : "lose";
  const profile = await getProfile(user.id);

  if (edit) {
    if (!profile) redirect("/tujuan");
  } else {
    if (profile) redirect("/beranda");
    if (!(await hasActiveConsent(user.id))) {
      redirect(`/skrining?goal=${goal}`);
    }
  }

  return (
    <DataForm
      goal={profile?.goal ?? goal}
      edit={edit}
      initial={
        edit && profile
          ? {
              birthDate: profile.birthDate,
              sex: profile.sex,
              heightCm: String(profile.heightCm),
              weightKg: String(profile.weightKg),
              activityLevel: profile.activityLevel,
              targetWeightKg:
                profile.targetWeightKg == null
                  ? ""
                  : String(profile.targetWeightKg),
              timezone: profile.timezone,
            }
          : null
      }
    />
  );
}
