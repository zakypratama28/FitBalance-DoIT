import { redirect } from "next/navigation";
import { getProfile } from "@/lib/profile/store";
import { getSessionUser } from "@/lib/session";

export default async function Home() {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const profile = await getProfile(user.id);
  redirect(profile ? "/beranda" : "/tujuan");
}
