import { describe, expect, it } from 'vitest';

import { listedUpdate } from '../../functions/src/notification-list-core';
import { clearanceAbove, hiddenOn, minutesLeft, nextChange, nextReminder } from '../../src/app/features/appointments/reminder/appointment-reminder';

const MINUTE = 60_000;
const NOW = Date.UTC(2026, 11, 31, 13, 0);
const update = (id: string, minutes: number | null, more: Record<string, unknown> = {}) =>
  ({ id, kind: 'bookings', read: false, ...(minutes === null ? {} : { startsAt: NOW + minutes * MINUTE }), ...more }) as never;

describe('the small notice before an appointment', () => {
  it('shows the soonest one that is not closed', () => {
    expect(nextReminder([update('b', 18), update('a', 7), update('closed', 3, { read: true })], NOW)?.id).toBe('a');
  });

  it('shows nothing for other updates, new bookings without a time, and old ones', () => {
    expect(nextReminder([update('new', null), update('x', 5, { kind: 'jobs' }), update('old', -5)], NOW)).toBeNull();
    expect(nextReminder([update('just started', -4)], NOW)?.id).toBe('just started');
  });

  it('counts whole minutes and wakes up only when the text changes', () => {
    expect(minutesLeft(NOW + 14.2 * MINUTE, NOW)).toBe(15);
    expect(minutesLeft(NOW - MINUTE, NOW)).toBe(0);
    for (const seconds of [899, 60, 30, 1]) {
      const start = NOW + seconds * 1000;
      const wait = nextChange(start, NOW);
      expect(wait).toBeLessThanOrEqual(MINUTE + 50);
      expect(minutesLeft(start, NOW + wait)).toBe(minutesLeft(start, NOW) - 1);
    }
    // After the start: once more, when it goes away.
    const start = NOW - MINUTE;
    expect(nextReminder([update('a', -1)], NOW + nextChange(start, NOW))).toBeNull();
  });

  it('stays off the pages customers and children see', () => {
    for (const url of ['/book/salon', '/kids', '/kids/puzzle?x=1', '/cm/jeux', '/stories/a', '/cm/histoires']) expect(hiddenOn(url)).toBe(true);
    for (const url of ['/', '/bookmarks', '/partner/org/o1/appointments', '/community/chat']) expect(hiddenOn(url)).toBe(false);
  });

  it('moves above a bar fixed at the bottom, and clear of the message box on full pages', () => {
    expect(clearanceAbove(null, 800)).toBe(0);
    expect(clearanceAbove(736, 800)).toBe(64);
    expect(clearanceAbove(56, 800)).toBe(96);
  });
});

describe('the update under the bell', () => {
  const message = { category: 'bookings', title: 'Appointment at 2:30 PM', body: 'Awa', url: '/partner/org/o1/appointments', tag: 'booking-a1' };

  it('carries the time only for a reminder, on the line of the same booking', () => {
    const reminder = listedUpdate({ ...message, startsAt: NOW, timeZone: 'Africa/Douala' });
    expect(reminder?.fields).toMatchObject({ startsAt: NOW, timeZone: 'Africa/Douala' });
    const cancelled = listedUpdate({ ...message, title: 'Booking cancelled by the customer' });
    expect(cancelled?.id).toBe(reminder?.id);
    expect(cancelled?.fields).not.toHaveProperty('startsAt');
  });
});
