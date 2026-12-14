import Link from "next/link";
import { redirect } from "next/navigation";
import { ActivityQuickLog } from "@/components/activity-quick-log";
import { BottomNav } from "@/components/bottom-nav";
import { getActivities, getActivityLogs } from "@/lib/activity/store";
import {
  MODERATE_MINUTES_GOAL,
  STRENGTH_DAYS_GOAL,
  summarizeWeek,
} from "@/lib/activity/weekly";
import { hasActiveConsent } from "@/lib/consent";
import {
  addDaysIso,
  formatDateInTimeZone,
} from "@/lib/date";
import { formatKcal } from "@/lib/format";
import { getProfile } from "@/lib/profile/store";
import { getSessionUser } from "@/lib/session";

export default async function GerakPage() {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const profile = await getProfile(user.id);
  if (!profile) redirect("/tujuan");
  if (!(await hasActiveConsent(user.id))) redirect("/profil");

  const today = formatDateInTimeZone(new Date(), profile.timezone);
  const windowStart = addDaysIso(today, -6);
  const [activities, weekLogs] = await Promise.all([
    getActivities(),
    getActivityLogs(user.id, windowStart, today),
  ]);

  const summary = summarizeWeek(weekLogs);
  const todayLogs = weekLogs.filter((log) => log.date === today);
  const progress = Math.min(
    (summary.moderateMinutes / MODERATE_MINUTES_GOAL) * 100,
    100,
  );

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
          <h1 className="text-xl font-extrabold">Gerak 7 hari terakhir</h1>
        </div>

        <section className="flex flex-col gap-2.5 rounded-[28px] bg-hero p-5 text-white">
          <div>
            <span className="text-[48px] leading-none font-extrabold text-accent">
              {summary.moderateMinutes}
            </span>{" "}
            <span className="text-sm text-[#b8cfc2]">
              dari {MODERATE_MINUTES_GOAL} menit aktivitas sedang
            </span>
          </div>
          <div className="h-3 rounded-full bg-[#1f4d3c]">
            <div
              className="h-3 rounded-full bg-accent"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="text-[13px] text-[#b8cfc2]">
            Latihan otot: {summary.strengthDays} dari {STRENGTH_DAYS_GOAL} hari
            · sekitar {formatKcal(summary.kcal)} kkal
          </div>
        </section>

        <ActivityQuickLog
          activities={activities}
          weightKg={profile.weightKg}
          date={today}
        />

        <section className="rounded-[22px] bg-card px-4">
          <h2 className="py-3 text-[15px] font-extrabold">
            Tercatat hari ini
          </h2>
          {todayLogs.length === 0 ? (
            <p className="pb-4 text-sm text-muted-foreground">
              Belum ada gerak tercatat hari ini.
            </p>
          ) : (
            todayLogs.map((log) => (
              <div
                key={log.id}
                className="flex min-h-14 items-center justify-between gap-3 border-t border-border text-sm"
              >
                <div>
                  <div className="font-bold">{log.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {log.minutes} menit
                  </div>
                </div>
                <div className="font-bold">
                  {formatKcal(log.kcalEst)} kkal
                </div>
              </div>
            ))
          )}
        </section>

        <p className="text-xs leading-5 text-muted-foreground">
          Target mingguan WHO: 150–300 menit aktivitas sedang, atau 75–150
          menit berat, plus latihan otot 2 hari. Tidak perlu menebus makanan.
        </p>
      </main>
      <BottomNav active="gerak" />
    </>
  );
}

