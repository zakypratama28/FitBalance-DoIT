import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarConnect } from "@/components/calendar-connect";
import { ReminderForm } from "@/components/reminder-form";
import { buttonVariants } from "@/components/ui/button";
import { isGoogleCalendarConfigured } from "@/lib/auth";
import { hasActiveConsent } from "@/lib/consent";
import { formatDateInTimeZone } from "@/lib/date";
import { getProfile } from "@/lib/profile/store";
import { getCalendarLink } from "@/lib/reminder/calendar-store";
import {
  googleCalendarLink,
  REMINDER_LABELS,
  resolveTimeZone,
  TIME_ZONE_LABELS,
  type Reminder,
} from "@/lib/reminder/reminder";
import { getReminders } from "@/lib/reminder/store";
import { getSessionUser } from "@/lib/session";

export default async function PengingatPage() {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const profile = await getProfile(user.id);
  if (!profile) redirect("/tujuan");
  if (!(await hasActiveConsent(user.id))) redirect("/profil");

  const timeZone = resolveTimeZone(profile.timezone);
  const startDate = formatDateInTimeZone(new Date(), profile.timezone);
  const reminders = await getReminders(user.id, timeZone);
  const calendarLink = await getCalendarLink(user.id);
  const enabled = reminders.filter((reminder) => reminder.enabled);
  const googleLinks = enabled.map((reminder) => ({
    label: REMINDER_LABELS[reminder.kind],
    href: googleCalendarLink({
      kind: reminder.kind,
      time: reminder.time,
      timeZone: reminder.timeZone,
      startDate,
    } satisfies Reminder),
  }));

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
        <h1 className="text-xl font-extrabold">Pengingat</h1>
      </div>

      <p className="text-[13px] leading-5 text-muted-foreground">
        Pilih jamnya. Waktu mengikuti {TIME_ZONE_LABELS[timeZone]} (
        {timeZone}). Semua pengingat mati sampai kamu aktifkan.
      </p>

      <ReminderForm initial={reminders} />

      <div className="rounded-[28px] bg-hero p-5 text-white">
        <h2 className="text-[17px] font-extrabold">Google Kalender</h2>
        <p className="mt-1 text-[13px] leading-5 text-[#b8cfc2]">
          Hubungkan agar jadwal pengingat aktif tersinkron otomatis. Aplikasi
          hanya membuat kalender sendiri, tidak membaca agenda lain.
        </p>
        <CalendarConnect
          configured={isGoogleCalendarConfigured()}
          linked={calendarLink !== null}
          calendarId={calendarLink?.calendarId ?? null}
          lastSyncedAt={calendarLink?.lastSyncedAt?.toISOString() ?? null}
          lastError={calendarLink?.lastError ?? null}
        />
        <h3 className="mt-5 text-sm font-extrabold">Tambah satu per satu</h3>
        <p className="mt-1 text-[13px] leading-5 text-[#b8cfc2]">
          Tanpa memberi akses kalender ke aplikasi.
        </p>
        <div className="mt-3 flex flex-col gap-2">
          {googleLinks.length === 0 ? (
            <p className="text-[13px] text-[#b8cfc2]">
              Aktifkan dan simpan pengingat dulu.
            </p>
          ) : (
            googleLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center justify-center rounded-[14px] bg-accent px-4 text-sm font-extrabold text-accent-foreground"
              >
                Tambah {link.label.toLowerCase()} ke Google Kalender
              </a>
            ))
          )}
        </div>
      </div>

      <Link
        href="/api/reminders.ics"
        className={buttonVariants({
          variant: "outline",
          className: "w-full",
        })}
      >
        Unduh file kalender (.ics)
      </Link>

      <p className="text-xs leading-5 text-muted-foreground">
        File .ics tidak perlu menghubungkan akun, tapi perubahan jam harus
        diunduh ulang. Judul acara sengaja netral.
      </p>
    </main>
  );
}
