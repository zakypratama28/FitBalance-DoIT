import Link from "next/link";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { CalorieBowlCard } from "@/components/calorie-bowl-card";
import { MacroTile } from "@/components/macro-tile";
import { MealRow } from "@/components/meal-row";
import { SafetyNotice } from "@/components/safety-notice";
import { formatDateInTimeZone } from "@/lib/date";
import { getDiary, getOrCreateDailyTarget } from "@/lib/diary/store";
import { sumMeals } from "@/lib/diary/totals";
import { formatKcal } from "@/lib/format";
import { getProfileContext } from "@/lib/profile/context";
import { getSessionUser } from "@/lib/session";

export default async function BerandaPage() {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const context = await getProfileContext(user.id);
  if (!context.profile) redirect("/tujuan");

  const date = formatDateInTimeZone(new Date(), context.profile.timezone);
  const target =
    context.consent && context.plan
      ? await getOrCreateDailyTarget(user.id, date)
      : null;
  const meals = context.consent ? await getDiary(user.id, date) : [];

  const totals = sumMeals(meals);
  const remaining = target ? target.kcal - totals.kcal : null;
  const empty = meals.every((meal) => meal.items.length === 0);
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
              {empty ? "Hari pertamamu" : dateLabel}
            </p>
            <h1 className="mt-0.5 text-[22px] font-extrabold tracking-tight">
              {empty ? `Selamat datang, ${firstName}` : `Halo, ${firstName}`}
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

        {target && remaining !== null ? (
          <CalorieBowlCard
            targetKcal={target.kcal}
            consumedKcal={totals.kcal}
            remainingKcal={remaining}
            empty={empty}
          />
        ) : (
          <SafetyNotice>
            {context.consent
              ? "Angka target sedang disembunyikan. Fokus ke pola makan dulu, ya."
              : "Izin data kesehatan dicabut. Nyalakan lagi di Profil untuk mencatat makanan dan melihat angka."}
          </SafetyNotice>
        )}

        {target ? (
          <div className="grid grid-cols-3 gap-2.5">
            <MacroTile
              label="Protein"
              usedG={totals.proteinG}
              targetG={target.proteinG}
              colorClass="bg-primary"
            />
            <MacroTile
              label="Karbo"
              usedG={totals.carbG}
              targetG={target.carbG}
              colorClass="bg-[#6e9f2b]"
            />
            <MacroTile
              label="Lemak"
              usedG={totals.fatG}
              targetG={target.fatG}
              colorClass="bg-warning"
            />
          </div>
        ) : null}

        {target && remaining !== null && remaining >= 100 ? (
          <Link
            href="/saran"
            className="flex min-h-[52px] items-center justify-between rounded-[18px] bg-accent px-4 text-sm font-bold text-accent-foreground"
          >
            <span>Sisa {formatKcal(remaining)} kkal, mau makan apa?</span>
            <span aria-hidden>→</span>
          </Link>
        ) : null}

        <div className="rounded-[22px] bg-card px-4">
          {meals.map((meal) => (
            <MealRow
              key={meal.mealType}
              mealType={meal.mealType}
              itemNames={meal.items.map((item) => item.nameSnapshot)}
              kcal={meal.totals.kcal}
              addHref={`/tambah?meal=${meal.mealType}&date=${date}`}
              showNumbers={Boolean(target)}
              canAdd={context.consent}
            />
          ))}
        </div>

        <Link
          href="/gerak"
          className="flex items-center justify-between gap-3 rounded-[18px] bg-card p-4"
        >
          <span>
            <span className="block text-sm font-bold">
              Mau gerak santai?
            </span>
            <span className="text-xs text-muted-foreground">
              Lihat pilihan, tanpa menebus makanan.
            </span>
          </span>
          <span aria-hidden>→</span>
        </Link>

        <div className="rounded-[22px] bg-card px-4 text-sm font-semibold">
          <Link
            href="/pengingat"
            className="flex min-h-[58px] items-center justify-between border-b border-border"
          >
            Pengingat
            <span aria-hidden>→</span>
          </Link>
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
