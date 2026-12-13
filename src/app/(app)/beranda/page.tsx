import Link from "next/link";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { SafetyNotice } from "@/components/safety-notice";
import { formatDateInTimeZone } from "@/lib/date";
import { getDiary, getOrCreateDailyTarget } from "@/lib/diary/store";
import { sumMeals } from "@/lib/diary/totals";
import { formatKcal } from "@/lib/format";
import { MEAL_LABELS } from "@/lib/labels";
import { getProfileContext } from "@/lib/profile/context";
import { getSessionUser } from "@/lib/session";

export default async function BerandaPage() {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const context = await getProfileContext(user.id);
  if (!context.profile) redirect("/tujuan");

  const date = formatDateInTimeZone(new Date(), context.profile.timezone);
  const [target, meals] = context.consent
    ? await Promise.all([
        getOrCreateDailyTarget(user.id, date),
        getDiary(user.id, date),
      ])
    : [null, []];

  const totals = sumMeals(meals);
  const remaining = target ? target.kcal - totals.kcal : null;
  const initial = user.name.trim().charAt(0).toUpperCase() || "?";
  const firstName = user.name.trim().split(/\s+/)[0];
  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: context.profile.timezone,
  }).format(new Date());

  return (
    <>
      <main className="flex flex-1 flex-col gap-4 px-5 pt-6 pb-28">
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

        {target ? (
          <section className="flex flex-col gap-3.5 rounded-[28px] bg-hero p-5 text-white">
            <div>
              <p className="text-[13px] font-semibold text-[#b8cfc2]">
                Sisa hari ini
              </p>
              <p className="mt-1 text-[54px] leading-none font-extrabold tracking-[-1.5px] text-accent">
                {formatKcal(remaining ?? 0)}
              </p>
              <p className="mt-1 text-[13px] text-[#b8cfc2]">
                {remaining !== null && remaining < 0
                  ? "kkal, lewat sedikit. Lanjut besok, ya."
                  : "kkal, masih ada ruang"}
              </p>
            </div>
            <div className="flex items-center justify-between rounded-[16px] bg-[#1f4d3c] px-3.5 py-2.5 text-xs text-[#b8cfc2]">
              <div>
                Target
                <div className="text-base font-bold text-white">
                  {formatKcal(target.kcal)}
                </div>
              </div>
              <div aria-hidden>−</div>
              <div>
                Masuk
                <div className="text-base font-bold text-white">
                  {formatKcal(totals.kcal)}
                </div>
              </div>
              <div aria-hidden>=</div>
              <div>
                Sisa
                <div className="text-base font-bold text-accent">
                  {formatKcal(remaining ?? 0)}
                </div>
              </div>
            </div>
          </section>
        ) : (
          <SafetyNotice>
            {context.consent
              ? "Angka target sedang disembunyikan. Fokus ke pola makan dulu, ya."
              : "Izin data kesehatan dicabut. Nyalakan lagi di Profil untuk mencatat makanan dan melihat angka."}
          </SafetyNotice>
        )}

        <div className="rounded-[22px] bg-card px-4">
          {meals.map((meal) => {
            const summary =
              meal.items.length > 0
                ? meal.items.map((item) => item.nameSnapshot).join(", ")
                : "Belum dicatat";

            return (
              <div
                key={meal.mealType}
                className="flex min-h-14 items-center justify-between gap-3 border-b border-border last:border-b-0"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold">
                    {MEAL_LABELS[meal.mealType]}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {summary}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {target ? (
                    <span className="text-sm font-bold">
                      {formatKcal(meal.totals.kcal)}
                    </span>
                  ) : null}
                  {context.consent ? (
                    <Link
                      href={`/tambah?meal=${meal.mealType}&date=${date}`}
                      aria-label={`Tambah ${MEAL_LABELS[meal.mealType]}`}
                      className="flex size-11 items-center justify-center rounded-[14px] bg-muted text-[22px] font-semibold"
                    >
                      +
                    </Link>
                  ) : null}
                </div>
              </div>
            );
          })}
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
          Aplikasi ini alat bantu edukasi, bukan pengganti dokter atau ahli
          gizi.
        </p>
      </main>
      <BottomNav active="beranda" />
    </>
  );
}
