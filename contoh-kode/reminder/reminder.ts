// Reference code for the reminder feature. Pure functions, no I/O.
// Indonesian time zones have no daylight saving time, which keeps the .ics output simple.

export const TIME_ZONES = {
  'Asia/Jakarta': '+0700',
  'Asia/Makassar': '+0800',
  'Asia/Jayapura': '+0900',
} as const;

export type TimeZone = keyof typeof TIME_ZONES;
export type ReminderKind = 'breakfast' | 'lunch' | 'dinner' | 'weigh_in';

export interface Reminder {
  kind: ReminderKind;
  time: string; // "HH:mm" in the user's time zone
  timeZone: TimeZone;
  startDate: string; // "YYYY-MM-DD", first possible day
}

// Titles stay neutral on purpose: calendars are often visible to other people.
// Never put calories, weight or goals into an event.
const TITLES: Record<ReminderKind, string> = {
  breakfast: 'Waktunya sarapan',
  lunch: 'Waktunya makan siang',
  dinner: 'Waktunya makan malam',
  weigh_in: 'Cek rutin mingguan',
};

const DESCRIPTION = 'Buka SeimbangKu untuk mencatat.';
const DURATION_MINUTES = 15;

function assertValid(r: Reminder): void {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)) throw new Error(`Invalid time: ${r.time}`);
  const d = new Date(`${r.startDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== r.startDate) {
    throw new Error(`Invalid date: ${r.startDate}`);
  }
  if (!(r.timeZone in TIME_ZONES)) throw new Error(`Unsupported time zone: ${r.timeZone}`);
}

export function recurrenceRule(kind: ReminderKind): string {
  return kind === 'weigh_in' ? 'RRULE:FREQ=WEEKLY;BYDAY=MO' : 'RRULE:FREQ=DAILY';
}

// The weekly reminder must start on a Monday so that the start matches BYDAY.
function firstDate(r: Reminder): string {
  const d = new Date(`${r.startDate}T00:00:00Z`);
  if (r.kind === 'weigh_in') d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7));
  return d.toISOString().slice(0, 10);
}

/** Local date-times without offset, e.g. "2026-12-14T07:00:00". */
export function localRange(r: Reminder): { start: string; end: string } {
  assertValid(r);
  const start = new Date(`${firstDate(r)}T${r.time}:00Z`);
  const end = new Date(start.getTime() + DURATION_MINUTES * 60_000);
  const format = (d: Date) => d.toISOString().slice(0, 19);
  return { start: format(start), end: format(end) };
}

const compact = (value: string) => value.replace(/[-:]/g, '');

/**
 * Link that opens Google Calendar with the event pre-filled. No OAuth needed.
 * This URL format is widely used but not an official Google API, so test it on real phones.
 */
export function googleCalendarLink(r: Reminder): string {
  const { start, end } = localRange(r);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: TITLES[r.kind],
    details: DESCRIPTION,
    dates: `${compact(start)}/${compact(end)}`,
    ctz: r.timeZone,
    recur: recurrenceRule(r.kind),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Content of a .ics file with all reminders (RFC 5545). */
export function buildIcs(reminders: Reminder[], now: Date = new Date()): string {
  const stamp = `${compact(now.toISOString().slice(0, 19))}Z`;
  const zones = [...new Set(reminders.map((r) => r.timeZone))];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SeimbangKu//Reminder//ID', 'CALSCALE:GREGORIAN'];
  for (const zone of zones) {
    lines.push(
      'BEGIN:VTIMEZONE',
      `TZID:${zone}`,
      'BEGIN:STANDARD',
      'DTSTART:19700101T000000',
      `TZOFFSETFROM:${TIME_ZONES[zone]}`,
      `TZOFFSETTO:${TIME_ZONES[zone]}`,
      'END:STANDARD',
      'END:VTIMEZONE',
    );
  }
  for (const r of reminders) {
    const { start } = localRange(r);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${r.kind}@seimbangku`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${r.timeZone}:${compact(start)}`,
      `DURATION:PT${DURATION_MINUTES}M`,
      recurrenceRule(r.kind),
      `SUMMARY:${TITLES[r.kind]}`,
      `DESCRIPTION:${DESCRIPTION}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${TITLES[r.kind]}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

/** Body for events.insert and events.patch of the Google Calendar API. */
export function googleEventResource(r: Reminder) {
  const { start, end } = localRange(r);
  return {
    summary: TITLES[r.kind],
    description: DESCRIPTION,
    start: { dateTime: start, timeZone: r.timeZone },
    end: { dateTime: end, timeZone: r.timeZone },
    recurrence: [recurrenceRule(r.kind)],
    reminders: { useDefault: false, overrides: [{ method: 'popup' as const, minutes: 0 }] },
  };
}
