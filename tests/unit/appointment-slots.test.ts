import { describe, expect, it } from 'vitest';

import {
  addDays,
  availableSlots,
  cleanWeeklyHours,
  dateIn,
  periodsOn,
  weekdayOf,
  zonedMoment,
} from '../../functions/src/appointments/slots';

/** Appointments: the booking engine's time arithmetic. */
describe('Appointment slots', () => {
  const tz = 'America/New_York';
  const date = '2026-12-01'; // a Tuesday

  it('turns business wall-clock times into exact moments, across daylight saving', () => {
    expect(new Date(zonedMoment(date, '09:00', tz)).toISOString()).toBe('2026-12-01T14:00:00.000Z');
    expect(new Date(zonedMoment('2026-03-08', '09:00', tz)).toISOString()).toBe('2026-03-08T13:00:00.000Z');
    expect(new Date(zonedMoment('2026-11-01', '09:00', tz)).toISOString()).toBe('2026-11-01T14:00:00.000Z');
    expect(dateIn(zonedMoment(date, '23:30', tz), tz)).toBe(date);
    expect(weekdayOf(date)).toBe('tue');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('offers only times where a staff member is free for the service and its buffer', () => {
    const working = periodsOn(date, [{ start: '09:00', end: '12:00' }], tz);
    const busy = [{ start: zonedMoment(date, '10:00', tz), end: zonedMoment(date, '10:45', tz) }];
    const slots = availableSlots({
      date,
      timeZone: tz,
      durationMinutes: 45,
      bufferMinutes: 15,
      stepMinutes: 15,
      staff: [
        { id: 'ama', working, busy },
        { id: 'bea', working, busy: [] },
      ],
      now: Date.UTC(2026, 10, 30),
      leadMinutes: 120,
      maxAdvanceDays: 60,
    });
    const at = (time: string) => slots.find((slot) => slot.start === zonedMoment(date, time, tz))?.staffIds;
    expect(at('09:00')).toEqual(['ama', 'bea']); // ends 10:00 (with buffer)
    expect(at('09:15')).toEqual(['bea']); // would run into Ama's 10:00
    expect(at('10:45')).toEqual(['ama', 'bea']);
    expect(at('11:00')).toEqual(['ama', 'bea']); // ends exactly at closing
    expect(at('11:15')).toBeUndefined(); // would run past 12:00
  });

  it('respects the lead time and how far ahead people can book', () => {
    const working = periodsOn(date, [{ start: '09:00', end: '17:00' }], tz);
    const now = zonedMoment(date, '10:00', tz);
    const slots = availableSlots({
      date, timeZone: tz, durationMinutes: 30, bufferMinutes: 0, stepMinutes: 30,
      staff: [{ id: 'ama', working, busy: [] }], now, leadMinutes: 120, maxAdvanceDays: 30,
    });
    expect(slots[0].start).toBe(zonedMoment(date, '12:00', tz));
    const tooFar = availableSlots({
      date, timeZone: tz, durationMinutes: 30, bufferMinutes: 0, stepMinutes: 30,
      staff: [{ id: 'ama', working, busy: [] }], now: Date.UTC(2026, 0, 1), leadMinutes: 0, maxAdvanceDays: 30,
    });
    expect(tooFar).toEqual([]);
  });

  it('cleans weekly hours from a form', () => {
    expect(cleanWeeklyHours({
      mon: [{ start: '13:00', end: '17:00' }, { start: '09:00', end: '12:00' }, { start: '18:00', end: '17:00' }],
      someday: [{ start: '09:00', end: '10:00' }],
      tue: 'closed',
    })).toEqual({ mon: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }] });
  });
});
