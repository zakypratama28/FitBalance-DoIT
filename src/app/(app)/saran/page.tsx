import Link from "next/link";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { SafetyNotice } from "@/components/safety-notice";
import { formatDateInTimeZone, isValidIsoDate } from "@/lib/date";
import { MEAL_TYPES } from "@/lib/diary/types";
import { mealForTime } from "@/lib/diary/meal-time";
import { formatKcal } from "@/lib/format";
import { MEAL_LABELS } from "@/lib/labels";
import { getProfileContext } from "@/lib/profile/context";
import { buildRecommendations } from "@/lib/recommend/service";
import type { Recommendation } from "@/lib/recommend/types";
import { getSessionUser } from "@/lib/session";

type SaranPageProps = {
  searchParams: Promise<{ meal?: string; date?: string; filter?: string }>;
};

type Filter = "all" | "protein" | "light";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "protein", label: "Protein" },
  { id: "light", label: "Ringan" },
];

function applyFilter(recommendations: Recommendation[], filter: Filter) {
  if (filter === "protein") {
    return [...recommendations].sort((a, b) => b.proteinG - a.proteinG);
  }
  if (filter === "light") {
    const light = recommendations.filter((item) => item.kcal <= 350);
    return (light.length > 0 ? light : recommendations.slice(0, 3)).sort(
      (a, b) => a.kcal - b.kcal,
    );
  }
  return recommendations;
}

export default async function SaranPage({ searchParams }: SaranPageProps) {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const context = await getProfileContext(user.id);
  if (!context.profile) redirect("/tujuan");

  const params = await searchParams;
  const date =
    params.date && isValidIsoDate(params.date)
      ? params.date
      : formatDateInTimeZone(new Date(), context.profile.timezone);
  const meal =
    MEAL_TYPES.find((value) => value === params.meal) ??
    mealForTime(new Date(), context.profile.timezone);
  const filter: Filter =
    params.filter === "protein" || params.filter === "light"
      ? params.filter
      : "all";

  const data =
    context.consent && context.plan
      ? await buildRecommendations({
          userId: user.id,
          date,
          filters: { meal, excludeTags: [], diet: null },
        })
      : null;

  const recommendations = data
    ? applyFilter(data.result.recommendations, filter)
    : [];
  const top = recommendations[0];
  const others = recommendations.slice(1);

  function filterHref(next: Filter) {
    return `/saran?meal=${meal}&date=${date}&filter=${next}`;
  }

  return (
    <>
      <main className="flex flex-1 flex-col gap-4 px-5 pt-5 pb-28">
        <div className="flex items-center gap-3">
          <Link
            href="/beranda"
            aria-label="Kembali"
            className="flex size-[46px] items-center justify-center rounded-[16px] bg-card text-lg"
          >
            ←
          </Link>
          <div className="text-[13px] font-semibold text-muted-foreground">
            Untuk {MEAL_LABELS[meal].toLowerCase()}
          </div>
        </div>

        {data ? (
          <>
            <h1 className="text-[28px] leading-tight font-extrabold tracking-[-0.5px]">
              {data.remainingKcal >= 100
                ? `Masih ${formatKcal(data.remainingKcal)} kkal. Enaknya ini.`
                : data.result.message}
            </h1>

            <div className="flex gap-2 text-[13px] font-bold">
              {FILTERS.map((item) => (
                <Link
                  key={item.id}
                  href={filterHref(item.id)}
                  aria-current={filter === item.id ? "page" : undefined}
                  className={
                    filter === item.id
                      ? "flex h-11 items-center rounded-[14px] bg-accent px-4 text-accent-foreground"
                      : "flex h-11 items-center rounded-[14px] bg-card px-4"
                  }
                >
                  {item.label}
                </Link>
              ))}
            </div>

            {top ? (
              <article className="flex flex-col gap-2.5 rounded-[28px] bg-hero p-5 text-white">
                <div className="self-start rounded-[10px] bg-accent px-2.5 py-1 text-xs font-extrabold text-accent-foreground">
                  Paling pas
                </div>
                <h2 className="text-[22px] leading-snug font-extrabold">
                  {top.name}
                </h2>
                <p className="text-[13px] leading-5 text-[#b8cfc2]">
                  {top.reason}
                </p>
                <p className="text-xs text-[#b8cfc2]">{top.portionLabel}</p>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[32px] font-extrabold text-accent">
                      {formatKcal(top.kcal)}
                    </span>{" "}
                    <span className="text-[13px] text-[#b8cfc2]">kkal</span>
                  </div>
                  <Link
                    href={`/porsi/${top.foodId}?meal=${meal}&date=${date}`}
                    className="flex h-12 items-center rounded-[16px] bg-white px-5 text-sm font-extrabold text-[#10241b]"
                  >
                    Atur porsi
                  </Link>
                </div>
              </article>
            ) : (
              <SafetyNotice>{data.result.message}</SafetyNotice>
            )}

            {others.map((item) => (
              <article
                key={`${item.foodId}-${item.portionLabel}`}
                className="flex items-center justify-between gap-3 rounded-[22px] bg-card p-4"
              >
                <div className="min-w-0">
                  <h2 className="text-[15px] font-bold">{item.name}</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.reason}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.portionLabel}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-xl font-extrabold">
                    {formatKcal(item.kcal)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">kkal</div>
                  <Link
                    href={`/porsi/${item.foodId}?meal=${meal}&date=${date}`}
                    className="mt-1 inline-block text-xs font-bold underline underline-offset-4"
                  >
                    Atur
                  </Link>
                </div>
              </article>
            ))}

            <p className="text-xs leading-5 text-muted-foreground">
              Pilihan dihitung dari sisa kalori, protein, serat, dan variasi
              makanan. Bukan saran medis.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-[28px] leading-tight font-extrabold tracking-[-0.5px]">
              Saran makan
            </h1>
            <SafetyNotice>
              {context.consent
                ? "Angka target sedang disembunyikan. Saran berbasis angka belum bisa ditampilkan."
                : "Izin data kesehatan dicabut. Nyalakan lagi di Profil untuk melihat saran."}
            </SafetyNotice>
            <Link href="/beranda" className="text-sm font-bold underline">
              Kembali ke beranda
            </Link>
          </>
        )}
      </main>
      <BottomNav active="saran" />
    </>
  );
}
