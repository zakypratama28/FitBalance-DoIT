export const GOOGLE_CALENDAR_SCOPE =
  "https://www.googleapis.com/auth/calendar.app.created";

export const TIME_ZONES = {
  "Asia/Jakarta": "+0700",
  "Asia/Makassar": "+0800",
  "Asia/Jayapura": "+0900",
} as const;

export type TimeZone = keyof typeof TIME_ZONES;

export const TIME_ZONE_LABELS: Record<TimeZone, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

export type ReminderKind =
  | "breakfast"
  | "lunch"
  | "dinner"
  | "weigh_in";

export type Reminder = {
  kind: ReminderKind;
  time: string;
  timeZone: TimeZone;
  startDate: string;
};

export const REMINDER_KINDS: ReminderKind[] = [
  "breakfast",
  "lunch",
  "dinner",
  "weigh_in",
];

export const REMINDER_LABELS: Record<ReminderKind, string> = {
  breakfast: "Sarapan",
  lunch: "Makan siang",
  dinner: "Makan malam",
  weigh_in: "Timbang berat",
};

export const REMINDER_REPEAT: Record<ReminderKind, string> = {
  breakfast: "Setiap hari",
  lunch: "Setiap hari",
  dinner: "Setiap hari",
  weigh_in: "Tiap Senin",
};

// Judul netral: kalender bisa terlihat orang lain.
const TITLES: Record<ReminderKind, string> = {
  breakfast: "Waktunya sarapan",
  lunch: "Waktunya makan siang",
  dinner: "Waktunya makan malam",
  weigh_in: "Cek rutin mingguan",
};

const DESCRIPTION = "Buka SeimbangKu untuk mencatat.";
const DURATION_MINUTES = 15;

export function resolveTimeZone(value: string): TimeZone {
  return value in TIME_ZONES ? (value as TimeZone) : "Asia/Jakarta";
}

function assertValid(reminder: Reminder) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.time)) {
    throw new Error(`Invalid time: ${reminder.time}`);
  }

  const date = new Date(`${reminder.startDate}T00:00:00Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== reminder.startDate
  ) {
    throw new Error(`Invalid date: ${reminder.startDate}`);
  }

  if (!(reminder.timeZone in TIME_ZONES)) {
    throw new Error(`Unsupported time zone: ${reminder.timeZone}`);
  }
}

export function recurrenceRule(kind: ReminderKind) {
  return kind === "weigh_in"
    ? "RRULE:FREQ=WEEKLY;BYDAY=MO"
    : "RRULE:FREQ=DAILY";
}

function firstDate(reminder: Reminder) {
  const date = new Date(`${reminder.startDate}T00:00:00Z`);
  if (reminder.kind === "weigh_in") {
    date.setUTCDate(
      date.getUTCDate() + ((8 - date.getUTCDay()) % 7),
    );
  }
  return date.toISOString().slice(0, 10);
}

export function localRange(reminder: Reminder) {
  assertValid(reminder);
  const start = new Date(`${firstDate(reminder)}T${reminder.time}:00Z`);
  const end = new Date(start.getTime() + DURATION_MINUTES * 60_000);
  const format = (date: Date) => date.toISOString().slice(0, 19);
  return { start: format(start), end: format(end) };
}

const compact = (value: string) => value.replace(/[-:]/g, "");

export function googleCalendarLink(reminder: Reminder) {
  const { start, end } = localRange(reminder);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: TITLES[reminder.kind],
    details: DESCRIPTION,
    dates: `${compact(start)}/${compact(end)}`,
    ctz: reminder.timeZone,
    recur: recurrenceRule(reminder.kind),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildIcs(
  reminders: Reminder[],
  now: Date = new Date(),
) {
  const stamp = `${compact(now.toISOString().slice(0, 19))}Z`;
  const zones = [...new Set(reminders.map((reminder) => reminder.timeZone))];
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SeimbangKu//Reminder//ID",
    "CALSCALE:GREGORIAN",
  ];

  for (const zone of zones) {
    lines.push(
      "BEGIN:VTIMEZONE",
      `TZID:${zone}`,
      "BEGIN:STANDARD",
      "DTSTART:19700101T000000",
      `TZOFFSETFROM:${TIME_ZONES[zone]}`,
      `TZOFFSETTO:${TIME_ZONES[zone]}`,
      "END:STANDARD",
      "END:VTIMEZONE",
    );
  }

  for (const reminder of reminders) {
    const { start } = localRange(reminder);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${reminder.kind}@seimbangku`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${reminder.timeZone}:${compact(start)}`,
      `DURATION:PT${DURATION_MINUTES}M`,
      recurrenceRule(reminder.kind),
      `SUMMARY:${TITLES[reminder.kind]}`,
      `DESCRIPTION:${DESCRIPTION}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${TITLES[reminder.kind]}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

/** Body untuk events.insert dan events.patch Google Calendar API. */
export function googleEventResource(reminder: Reminder) {
  const { start, end } = localRange(reminder);
  return {
    summary: TITLES[reminder.kind],
    description: DESCRIPTION,
    start: { dateTime: start, timeZone: reminder.timeZone },
    end: { dateTime: end, timeZone: reminder.timeZone },
    recurrence: [recurrenceRule(reminder.kind)],
    reminders: {
      useDefault: false,
      overrides: [{ method: "popup" as const, minutes: 0 }],
    },
  };
}
