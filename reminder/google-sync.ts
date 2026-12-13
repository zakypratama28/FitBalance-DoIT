// Server side only. The access token comes from the auth layer and is never sent to the browser.
import { googleEventResource, type Reminder, type ReminderKind, type TimeZone } from './reminder';

const API = 'https://www.googleapis.com/calendar/v3';

export type EventIds = Partial<Record<ReminderKind, string>>;

export class GoogleCalendarError extends Error {
  status: number;
  constructor(status: number) {
    // The response body is left out so that nothing personal reaches the logs.
    super(`Google Calendar request failed with status ${status}`);
    this.status = status;
  }
}

async function call(
  fetchFn: typeof fetch,
  token: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<Response> {
  return fetchFn(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function readId(response: Response): Promise<string> {
  if (!response.ok) throw new GoogleCalendarError(response.status);
  return ((await response.json()) as { id: string }).id;
}

const isGone = (status: number) => status === 404 || status === 410;

export async function createCalendar(fetchFn: typeof fetch, token: string, timeZone: TimeZone) {
  return readId(await call(fetchFn, token, 'POST', '/calendars', { summary: 'SeimbangKu', timeZone }));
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
): Promise<EventIds> {
  const base = `/calendars/${encodeURIComponent(calendarId)}/events`;
  const ids: EventIds = { ...stored };

  for (const reminder of active) {
    const body = googleEventResource(reminder);
    const existing = ids[reminder.kind];
    if (existing) {
      const patched = await call(fetchFn, token, 'PATCH', `${base}/${encodeURIComponent(existing)}`, body);
      if (patched.ok) continue;
      if (!isGone(patched.status)) throw new GoogleCalendarError(patched.status);
    }
    ids[reminder.kind] = await readId(await call(fetchFn, token, 'POST', base, body));
    await onSaved({ ...ids });
  }

  const wanted = new Set(active.map((r) => r.kind));
  for (const kind of Object.keys(ids) as ReminderKind[]) {
    if (wanted.has(kind)) continue;
    const removed = await call(fetchFn, token, 'DELETE', `${base}/${encodeURIComponent(ids[kind]!)}`);
    if (!removed.ok && !isGone(removed.status)) throw new GoogleCalendarError(removed.status);
    delete ids[kind];
    await onSaved({ ...ids });
  }
  return ids;
}

/** Deletes the SeimbangKu calendar, then revokes the token. */
export async function disconnect(fetchFn: typeof fetch, token: string, calendarId: string): Promise<void> {
  const removed = await call(fetchFn, token, 'DELETE', `/calendars/${encodeURIComponent(calendarId)}`);
  if (!removed.ok && !isGone(removed.status)) throw new GoogleCalendarError(removed.status);
  const revoked = await fetchFn('https://oauth2.googleapis.com/revoke', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token }),
  });
  if (!revoked.ok) throw new GoogleCalendarError(revoked.status);
}
