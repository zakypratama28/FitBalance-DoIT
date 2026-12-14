const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseIsoDate(value: string) {
  const match = ISO_DATE.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function isValidIsoDate(value: string) {
  return parseIsoDate(value) !== null;
}

export function isValidTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format();
    return true;
  } catch {
    return false;
  }
}

function todayInTimeZone(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);

  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
  };
}

export function calculateAge(
  birthDate: string,
  timeZone = "Asia/Jakarta",
  now = new Date(),
) {
  const birth = parseIsoDate(birthDate);
  if (!birth) {
    throw new RangeError("Tanggal lahir tidak valid");
  }

  const today = todayInTimeZone(now, timeZone);
  let age = today.year - birth.year;

  if (
    today.month < birth.month ||
    (today.month === birth.month && today.day < birth.day)
  ) {
    age -= 1;
  }

  return age;
}

export function formatDateInTimeZone(
  now = new Date(),
  timeZone = "Asia/Jakarta",
) {
  const today = todayInTimeZone(now, timeZone);
  const month = String(today.month).padStart(2, "0");
  const day = String(today.day).padStart(2, "0");
  return `${today.year}-${month}-${day}`;
}

export function addDaysIso(value: string, days: number) {
  const parsed = parseIsoDate(value);
  if (!parsed) throw new RangeError("Tanggal tidak valid");

  const date = new Date(
    Date.UTC(parsed.year, parsed.month - 1, parsed.day + days),
  );
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${date.getUTCFullYear()}-${month}-${day}`;
}

export function startOfWeekIso(value: string) {
  const parsed = parseIsoDate(value);
  if (!parsed) throw new RangeError("Tanggal tidak valid");

  const date = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  const sinceMonday = (date.getUTCDay() + 6) % 7;
  return addDaysIso(value, -sinceMonday);
}
