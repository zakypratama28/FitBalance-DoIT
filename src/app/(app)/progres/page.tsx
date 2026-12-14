import Link from "next/link";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { WeightChart } from "@/components/weight-chart";
import { WeightQuickLog } from "@/components/weight-quick-log";
import { hasActiveConsent } from "@/lib/consent";
import { formatDateInTimeZone, addDaysIso } from "@/lib/date";
import { formatGrams, formatKcal } from "@/lib/format";
import { getProfile } from "@/lib/profile/store";
import { getSessionUser } from "@/lib/session";
import { average7Day, weightChange } from "@/lib/weight/summary";
import {
  getWeeklyIntakeSummary,
  getWeightLogs,
} from "@/lib/weight/store";

export default async function ProgresPage() {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const profile = await getProfile(user.id);
  if (!profile) redirect("/tujuan");
  if (!(await hasActiveConsent(user.id))) redirect("/profil");

  const today = formatDateInTimeZone(new Date(), profile.timezone);
  const windowStart = addDaysIso(today, -6);
  const [logs, intake] = await Promise.all([
    getWeightLogs(user.id),
    getWeeklyIntakeSummary(user.id, windowStart, today),
  ]);

  const average = average7Day(logs, today);
  const change = weightChange(logs);
  const latest = logs[logs.length - 1];
  const weekDays = logs.filter(
    (log) => log.date >= windowStart && log.date <= today,
  ).length;
  const initialWeight = latest?.weightKg ?? profile.weightKg;
  const trendLabel =
    change === null
      ? "Catat beberapa hari untuk melihat tren"
      : Math.abs(change) < 0.05
        ? "Stabil sejak catatan pertama"
        : `${change < 0 ? "Turun" : "Naik"} ${formatGrams(Math.abs(change))} kg sejak catatan pertama`;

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
          <h1 className="text-xl font-extrabold">Progresmu</h1>
        </div>

        <section className="rounded-[28px] bg-card p-5">
          <div className="text-[13px] font-semibold text-muted-foreground">
            Berat, rata-rata 7 hari
          </div>
          <div className="text-[46px] leading-none font-extrabold tracking-[-1px]">
            {average === null ? "—" : formatGrams(average)}
            <span className="ml-1 text-base font-medium text-muted-foreground">
              kg
            </span>
          </div>
          <div className="mt-2 inline-block rounded-[10px] bg-accent px-2.5 py-1 text-xs font-extrabold text-accent-foreground">
            {trendLabel}
          </div>
          <WeightChart logs={logs} />
          {profile.targetWeightKg !== null ? (
            <div className="mt-2 text-right text-xs text-muted-foreground">
              Tujuan {formatGrams(profile.targetWeightKg)} kg
            </div>
          ) : null}
        </section>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-[22px] bg-hero p-4 text-white">
            <div className="text-[30px] font-extrabold text-accent">
              {weekDays}/7
            </div>
            <div className="text-xs text-[#b8cfc2]">
              hari berat tercatat, 7 hari terakhir
            </div>
          </div>
          <div className="rounded-[22px] bg-card p-4">
            <div className="text-[30px] font-extrabold">
              {intake.daysLogged > 0 ? formatKcal(intake.averageKcal) : "—"}
            </div>
            <div className="text-xs text-muted-foreground">
              kkal rata-rata harian
              {intake.daysLogged > 0
                ? ` dari ${intake.daysLogged} hari`
                : ""}
            </div>
          </div>
        </div>

        <p className="text-[13px] leading-5 text-muted-foreground">
          Berat harian naik turun itu wajar. Yang dilihat adalah tren beberapa
          minggu, bukan satu angka.
        </p>

        <WeightQuickLog initialWeight={initialWeight} />
      </main>
      <BottomNav active="progres" />
    </>
  );
}
