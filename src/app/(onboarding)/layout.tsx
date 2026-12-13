import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { getSessionUser } from "@/lib/session";

export default async function OnboardingLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  return (
    <AppShell>
      <div className="flex flex-1 flex-col px-5 pt-6 pb-8">{children}</div>
    </AppShell>
  );
}
