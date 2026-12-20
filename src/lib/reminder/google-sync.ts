// Server side only. The access token comes from the auth layer and is never sent to the browser.
import { googleEventResource, type Reminder, type ReminderKind, type TimeZone } from "./reminder";

const API = "https://www.googleapis.com/calendar/v3";
// 403/429 dari Google bisa berarti kuota; jeda bertambah sebelum menyerah.
const RETRY_DELAYS_MS = [500, 1000];

export type Sleep = (ms: number) => Promise<void>;

const defaultSleep: Sleep = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

export type EventIds = Partial<Record<ReminderKind, string>>;

export class GoogleCalendarError extends Error {
  status: number;
  constructor(status: number) {
    // Isi respons sengaja tidak disimpan agar tidak ada data pribadi yang masuk log.
    super(`Google Calendar request failed with status ${status}`);
    this.status = status;
  }
}

async function send(
  fetchFn: typeof fetch,
  url: string,
  init: RequestInit,
  sleep: Sleep,
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetchFn(url, init);
    const retryable = response.status === 403 || response.status === 429;
    if (!retryable || attempt >= RETRY_DELAYS_MS.length) {
      return response;
    }
    await sleep(RETRY_DELAYS_MS[attempt]);
  }
}

async function call(
  fetchFn: typeof fetch,
  token: string,
  method: string,
  path: string,
  body?: unknown,
  sleep: Sleep = defaultSleep,
): Promise<Response> {
  return send(
    fetchFn,
    `${API}${path}`,
    {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    sleep,
  );
}

async function readId(response: Response): Promise<string> {
  if (!response.ok) throw new GoogleCalendarError(response.status);
  return ((await response.json()) as { id: string }).id;
}

const isGone = (status: number) => status === 404 || status === 410;

export async function createCalendar(
  fetchFn: typeof fetch,
  token: string,
  timeZone: TimeZone,
  sleep: Sleep = defaultSleep,
) {
  return readId(
    await call(fetchFn, token, "POST", "/calendars", { summary: "SeimbangKu", timeZone }, sleep),
  );
}

/**
 * Makes the calendar match the list of active reminders.
 * Returns the event ids to store. Safe to call again with the same input.
 * If it throws, events created before the failure are reported through `onSaved`.
 */
export async function syncReminders(
  fetchFn: typeof fetch,
  token: string,
  calendarId: string,
  active: Reminder[],
  stored: EventIds,
  onSaved: (ids: EventIds) => Promise<void> = async () => {},
  sleep: Sleep = defaultSleep,
): Promise<EventIds> {
  const base = `/calendars/${encodeURIComponent(calendarId)}/events`;
  const ids: EventIds = { ...stored };

  for (const reminder of active) {
    const body = googleEventResource(reminder);
    const existing = ids[reminder.kind];
    if (existing) {
      const patched = await call(
        fetchFn,
        token,
        "PATCH",
        `${base}/${encodeURIComponent(existing)}`,
        body,
        sleep,
      );
      if (patched.ok) continue;
      if (!isGone(patched.status)) throw new GoogleCalendarError(patched.status);
    }
    ids[reminder.kind] = await readId(await call(fetchFn, token, "POST", base, body, sleep));
    await onSaved({ ...ids });
  }

  const wanted = new Set(active.map((r) => r.kind));
  for (const kind of Object.keys(ids) as ReminderKind[]) {
    if (wanted.has(kind)) continue;
    const removed = await call(
      fetchFn,
      token,
      "DELETE",
      `${base}/${encodeURIComponent(ids[kind]!)}`,
      undefined,
      sleep,
    );
    if (!removed.ok && !isGone(removed.status)) throw new GoogleCalendarError(removed.status);
    delete ids[kind];
    await onSaved({ ...ids });
  }
  return ids;
}

/** Deletes the SeimbangKu calendar, then revokes the token. */
export async function disconnect(
  fetchFn: typeof fetch,
  token: string,
  calendarId: string,
  sleep: Sleep = defaultSleep,
): Promise<void> {
  const removed = await call(
    fetchFn,
    token,
    "DELETE",
    `/calendars/${encodeURIComponent(calendarId)}`,
    undefined,
    sleep,
  );
  if (!removed.ok && !isGone(removed.status)) throw new GoogleCalendarError(removed.status);
  const revoked = await send(
    fetchFn,
    "https://oauth2.googleapis.com/revoke",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token }),
    },
    sleep,
  );
  if (!revoked.ok) throw new GoogleCalendarError(revoked.status);
}
