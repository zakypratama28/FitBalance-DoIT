import Link from "next/link";
import { redirect } from "next/navigation";
import { SafetyNotice } from "@/components/safety-notice";
import { formatKcal } from "@/lib/format";
import { getProfileContext } from "@/lib/profile/context";
import { getSessionUser } from "@/lib/session";

export default async function BerandaPage() {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const context = await getProfileContext(user.id);
  if (!context.profile) redirect("/tujuan");

  const initial = user.name.trim().charAt(0).toUpperCase() || "?";
  const firstName = user.name.trim().split(/\s+/)[0];
  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: context.profile.timezone,
  }).format(new Date());

  return (
    <main className="flex flex-1 flex-col gap-4 px-5 pt-6 pb-8">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-muted-foreground">
            {dateLabel}
          </p>
          <h1 className="mt-0.5 text-[22px] font-extrabold tracking-tight">
            Halo, {firstName}
          </h1>
        </div>
        <Link
          href="/profil"
          aria-label="Buka profil"
          className="flex size-[46px] items-center justify-center rounded-[16px] bg-accent text-[17px] font-extrabold text-accent-foreground"
        >
          {initial}
        </Link>
      </header>

      {context.plan ? (
        <section className="rounded-[28px] bg-hero p-5 text-white">
          <p className="text-[13px] font-semibold text-[#b8cfc2]">
            Target harian
          </p>
          <p className="mt-1 text-[54px] leading-none font-extrabold tracking-[-1.5px] text-accent">
            {formatKcal(context.plan.targetKcal)}
          </p>
          <p className="mt-1 text-[13px] text-[#b8cfc2]">
            {context.plan.targetMode === "deficit"
              ? "kkal, defisit santai"
              : "kkal untuk jaga berat badan"}
          </p>
        </section>
      ) : (
        <SafetyNotice>
          {context.consent
            ? "Angka target sedang disembunyikan. Fokus ke pola makan dulu, ya."
            : "Izin data kesehatan dicabut. Nyalakan lagi di Profil untuk melihat angka."}
        </SafetyNotice>
      )}

      <div className="rounded-[22px] bg-card p-4">
        <h2 className="text-[15px] font-bold">Catat makanan segera hadir</h2>
        <p className="mt-1 text-sm leading-5 text-muted-foreground">
          Pencarian makanan dan diary akan masuk setelah layar ini selesai.
        </p>
      </div>

      <div className="rounded-[22px] bg-card px-4 text-sm font-semibold">
        <Link
          href="/profil"
          className="flex min-h-[58px] items-center justify-between border-b border-border"
        >
          Profil dan privasi
          <span aria-hidden>→</span>
        </Link>
        <Link
          href="/profil"
          className="flex min-h-[58px] items-center justify-between"
        >
          Izin data kesehatan
          <span className="text-[13px] text-muted-foreground">
            {context.consent ? "Disetujui" : "Dicabut"}
          </span>
        </Link>
      </div>

      <p className="text-xs leading-5 text-muted-foreground">
        Aplikasi ini alat bantu edukasi, bukan pengganti dokter atau ahli gizi.
      </p>
    </main>
  );
}
