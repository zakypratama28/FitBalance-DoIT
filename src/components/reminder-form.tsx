"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  REMINDER_LABELS,
  REMINDER_REPEAT,
  type ReminderKind,
} from "@/lib/reminder/reminder";

type ReminderSetting = {
  kind: ReminderKind;
  time: string;
  enabled: boolean;
  timeZone: string;
};

type ReminderFormProps = {
  initial: ReminderSetting[];
};

export function ReminderForm({ initial }: ReminderFormProps) {
  const router = useRouter();
  const [reminders, setReminders] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function patch(
    kind: ReminderKind,
    change: Partial<Pick<ReminderSetting, "time" | "enabled">>,
  ) {
    setSaved(false);
    setReminders((current) =>
      current.map((reminder) =>
        reminder.kind === kind ? { ...reminder, ...change } : reminder,
      ),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/reminders", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reminders: reminders.map(({ kind, time, enabled }) => ({
            kind,
            time,
            enabled,
          })),
        }),
      });

      if (!response.ok) {
        setError("Jadwal belum bisa disimpan. Coba lagi.");
        return;
      }

      setSaved(true);
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="rounded-[22px] bg-card px-4">
        {reminders.map((reminder) => (
          <div
            key={reminder.kind}
            className="flex min-h-[72px] items-center gap-3 border-b border-border last:border-b-0"
          >
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold">
                {REMINDER_LABELS[reminder.kind]}
              </div>
              <div className="text-xs text-muted-foreground">
                {REMINDER_REPEAT[reminder.kind]}
              </div>
            </div>
            <input
              type="time"
              value={reminder.time}
              aria-label={`Jam ${REMINDER_LABELS[reminder.kind]}`}
              onChange={(event) =>
                patch(reminder.kind, { time: event.target.value })
              }
              className="h-11 w-[112px] rounded-[14px] border-2 border-input bg-card px-2 text-sm font-bold outline-none focus-visible:border-primary"
            />
            <input
              type="checkbox"
              checked={reminder.enabled}
              aria-label={`Aktifkan ${REMINDER_LABELS[reminder.kind]}`}
              onChange={(event) =>
                patch(reminder.kind, { enabled: event.target.checked })
              }
              className="size-6 accent-primary"
            />
          </div>
        ))}
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-[16px] bg-warning-soft px-4 py-3 text-sm"
        >
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="text-xs text-muted-foreground">Tersimpan.</p>
      ) : null}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Menyimpan..." : "Simpan jadwal"}
      </Button>
    </form>
  );
}
