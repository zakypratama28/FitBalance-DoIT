import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import { buttonVariants } from "@/components/ui/button";
import { isAdminEmail } from "@/lib/admin";
import {
  grantConsentFormAction,
  revokeConsentFormAction,
} from "@/lib/consent-actions";
import { calculateAge } from "@/lib/date";
import { getProfileContext } from "@/lib/profile/context";
import { getSessionUser } from "@/lib/session";
import { DeleteAccountForm } from "./delete-account-form";

export default async function ProfilPage() {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const context = await getProfileContext(user.id);
  if (!context.profile) redirect("/tujuan");

  const age = calculateAge(
    context.profile.birthDate,
    context.profile.timezone,
  );
  const initial = user.name.trim().charAt(0).toUpperCase() || "?";
  const consentAction = context.consent
    ? revokeConsentFormAction
    : grantConsentFormAction;

  return (
    <main className="flex flex-1 flex-col gap-4 px-5 pt-5 pb-8">
      <div className="flex items-center gap-3">
        <Link
          href="/beranda"
          aria-label="Kembali"
          className="flex size-[46px] items-center justify-center rounded-[16px] bg-card text-lg"
        >
          ←
        </Link>
        <h1 className="text-xl font-extrabold">Profil</h1>
      </div>

      <section className="flex items-center gap-3.5 rounded-[28px] bg-hero p-[18px] text-white">
        <div className="flex size-[60px] items-center justify-center rounded-[20px] bg-accent text-2xl font-extrabold text-accent-foreground">
          {initial}
        </div>
        <div>
          <div className="text-lg font-extrabold">{user.name}</div>
          <div className="text-[13px] text-[#b8cfc2]">
            {age} th · {Math.round(context.profile.heightCm)} cm ·{" "}
            {context.profile.weightKg} kg
          </div>
        </div>
      </section>

      <div className="rounded-[22px] bg-card px-4 text-sm font-semibold">
        {isAdminEmail(user.email) ? (
          <Link
            href="/admin"
            className="flex min-h-[58px] items-center justify-between border-b border-border"
          >
            Dashboard admin
            <span aria-hidden>→</span>
          </Link>
        ) : null}
        <Link
          href="/data?edit=1"
          className="flex min-h-[58px] items-center justify-between border-b border-border"
        >
          Ubah data tubuh
          <span aria-hidden>→</span>
        </Link>

        <Link
          href="/pengingat"
          className="flex min-h-[58px] items-center justify-between border-b border-border"
        >
          Pengingat
          <span aria-hidden>→</span>
        </Link>

        <form action={consentAction}>
          <button
            type="submit"
            className="flex min-h-[58px] w-full items-center justify-between text-left"
          >
            <span>
              Izin data kesehatan
              <span className="block text-[12px] font-normal text-muted-foreground">
                {context.consent ? "Ketuk untuk mencabut" : "Ketuk untuk menyetujui"}
              </span>
            </span>
            <span className="text-[13px] font-normal text-muted-foreground">
              {context.consent ? "Disetujui" : "Dicabut"}
            </span>
          </button>
        </form>
      </div>

      <div className="rounded-[22px] bg-card px-4 py-2">
        <LogoutButton className="w-full justify-between" />
      </div>

      <DeleteAccountForm />

      <Link
        href="/beranda"
        className={buttonVariants({ variant: "outline", className: "w-full" })}
      >
        Kembali ke beranda
      </Link>

      <p className="text-xs leading-5 text-muted-foreground">
        Aplikasi ini alat bantu edukasi, bukan pengganti dokter atau ahli gizi.
      </p>
    </main>
  );
}
