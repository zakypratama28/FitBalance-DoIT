"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatKcal } from "@/lib/format";
import { estimateActivityKcal } from "@/lib/engine/activity";
import { cn } from "@/lib/utils";

type ActivityOption = {
  code: string;
  name: string;
  met: number;
};

type ActivityQuickLogProps = {
  activities: ActivityOption[];
  weightKg: number;
  date: string;
};

const DURATIONS = [15, 30, 45, 60];

export function ActivityQuickLog({
  activities,
  weightKg,
  date,
}: ActivityQuickLogProps) {
  const router = useRouter();
  const [minutes, setMinutes] = useState(30);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function log(activity: ActivityOption) {
    setPending(activity.code);
    setError(null);

    try {
      const response = await fetch("/api/activity-logs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          activityCode: activity.code,
          minutes,
          date,
        }),
      });

      if (!response.ok) {
        setError("Aktivitas belum bisa disimpan. Coba lagi.");
        return;
      }

      router.refresh();
    } catch {
      setError("Tidak bisa terhubung. Coba lagi.");
    } finally {
      setPending(null);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-extrabold">Catat {minutes} menit</h2>
        <div className="flex gap-1.5">
          {DURATIONS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={minutes === value}
              onClick={() => setMinutes(value)}
              className={cn(
                "h-9 rounded-[12px] px-2.5 text-xs font-bold",
                minutes === value
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-foreground",
              )}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-[22px] bg-card px-4">
        {activities.map((activity) => {
          const kcal = estimateActivityKcal({
            met: activity.met,
            weightKg,
            minutes,
          });

          return (
            <div
              key={activity.code}
              className="flex min-h-[64px] items-center justify-between gap-3 border-b border-border last:border-b-0"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-bold">
                  {activity.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  Sekitar {formatKcal(kcal)} kkal
                </div>
              </div>
              <button
                type="button"
                aria-label={`Catat ${activity.name} ${minutes} menit`}
                disabled={pending !== null}
                onClick={() => log(activity)}
                className="h-11 min-w-[76px] shrink-0 rounded-[14px] bg-muted px-3 text-[13px] font-extrabold disabled:opacity-50"
              >
                {pending === activity.code ? "..." : "Catat"}
              </button>
            </div>
          );
        })}
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-[16px] bg-warning-soft px-4 py-3 text-sm"
        >
          {error}
        </p>
      ) : null}

      <p className="text-xs leading-5 text-muted-foreground">
        Perkiraan untuk berat {weightKg} kg, di luar energi istirahat. Kalori
        gerak tidak otomatis menambah jatah makan.
      </p>
    </section>
  );
}
