import { redirect } from "next/navigation";
import { getProfile } from "@/lib/profile/store";
import { getSessionUser } from "@/lib/session";
import { TujuanForm } from "./tujuan-form";

export default async function TujuanPage() {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const profile = await getProfile(user.id);
  if (profile) redirect("/beranda");

  return <TujuanForm />;
}
