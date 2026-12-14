import { describe, expect, it, vi } from 'vitest';
import { disconnect, syncReminders } from './google-sync';
import { buildIcs, googleCalendarLink, googleEventResource, localRange, type Reminder } from './reminder';

// 2026-12-13 is a Sunday.
const breakfast: Reminder = { kind: 'breakfast', time: '07:00', timeZone: 'Asia/Jakarta', startDate: '2026-12-13' };
const weighIn: Reminder = { kind: 'weigh_in', time: '06:30', timeZone: 'Asia/Jakarta', startDate: '2026-12-13' };

const reply = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });

describe('reminder', () => {
  it('builds a 15 minute local range', () => {
    expect(localRange(breakfast)).toEqual({ start: '2026-12-13T07:00:00', end: '2026-12-13T07:15:00' });
  });

  it('moves the weekly reminder to the next Monday', () => {
    expect(localRange(weighIn).start).toBe('2026-12-14T06:30:00');
    expect(localRange({ ...weighIn, startDate: '2026-12-14' }).start).toBe('2026-12-14T06:30:00');
  });

  it('crosses midnight correctly', () => {
    expect(localRange({ ...breakfast, time: '23:50' }).end).toBe('2026-12-14T00:05:00');
  });

  it('rejects bad input', () => {
    expect(() => localRange({ ...breakfast, time: '25:00' })).toThrow();
    expect(() => localRange({ ...breakfast, startDate: '2026-02-30' })).toThrow();
  });

  it('builds a Google Calendar link', () => {
    const url = new URL(googleCalendarLink(breakfast));
    expect(url.searchParams.get('dates')).toBe('20261213T070000/20261213T071500');
    expect(url.searchParams.get('ctz')).toBe('Asia/Jakarta');
    expect(url.searchParams.get('recur')).toBe('RRULE:FREQ=DAILY');
  });

  it('builds an .ics file with CRLF line endings', () => {
    const ics = buildIcs([breakfast, weighIn], new Date('2026-12-13T03:00:00Z'));
    expect(ics).toContain('DTSTART;TZID=Asia/Jakarta:20261213T070000\r\n');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO\r\n');
    expect(ics.split('BEGIN:VEVENT')).toHaveLength(3);
    expect(ics.replace(/\r\n/g, '')).not.toContain('\n');
  });

  it('keeps calories and weight out of events', () => {
    const text = JSON.stringify([googleEventResource(breakfast), googleEventResource(weighIn)]);
    expect(text).not.toMatch(/kkal|kalori|berat|timbang|diet/i);
  });
});

describe('google sync', () => {
  it('creates missing events and returns their ids', async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(200, { id: 'evt1' }));
    await expect(syncReminders(fetchFn, 't', 'cal', [breakfast], {})).resolves.toEqual({ breakfast: 'evt1' });
    expect(fetchFn.mock.calls[0][1].method).toBe('POST');
  });

  it('updates an existing event instead of duplicating it', async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(200, { id: 'evt1' }));
    await syncReminders(fetchFn, 't', 'cal', [breakfast], { breakfast: 'evt1' });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(fetchFn.mock.calls[0][1].method).toBe('PATCH');
  });

  it('recreates an event the user deleted', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(reply(404)).mockResolvedValueOnce(reply(200, { id: 'evt2' }));
    await expect(syncReminders(fetchFn, 't', 'cal', [breakfast], { breakfast: 'evt1' })).resolves.toEqual({
      breakfast: 'evt2',
    });
  });

  it('removes events that were switched off', async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    await expect(syncReminders(fetchFn, 't', 'cal', [], { breakfast: 'evt1' })).resolves.toEqual({});
    expect(fetchFn.mock.calls[0][1].method).toBe('DELETE');
  });

  it('surfaces other errors', async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(403));
    await expect(syncReminders(fetchFn, 't', 'cal', [breakfast], {})).rejects.toThrow('403');
  });

  it('deletes the calendar before revoking the token', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(reply(200));
    await disconnect(fetchFn, 't', 'cal');
    expect(String(fetchFn.mock.calls[0][0])).toContain('/calendars/cal');
    expect(String(fetchFn.mock.calls[1][0])).toContain('/revoke');
  });
});
