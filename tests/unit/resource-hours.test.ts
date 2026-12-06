import { describe, expect, it } from 'vitest';

import { clockLabel, openState } from '../../src/app/features/resources/resource-hours';
import { Availability } from '../../src/app/core/models/availability.model';

/** Opening hours on the resource card, in English and French (| t with {time}). */
describe('resource hours', () => {
  const weekdays = {
    alwaysAvailable: false,
    byAppointment: false,
    monday: { open: true, openTime: '08:00', closeTime: '17:30' },
  } as unknown as Availability;
  const monday = (h: number, m = 0) => new Date(2026, 11, 7, h, m); // Monday 7 December 2026

  it('writes times for the language', () => {
    expect(clockLabel(540)).toBe('9:00 AM');
    expect(clockLabel(1050)).toBe('5:30 PM');
    expect(clockLabel(540, 'fr')).toBe('9 h');
    expect(clockLabel(1050, 'fr')).toBe('17 h 30');
  });

  it('keeps the English label and gives text and time for translation', () => {
    expect(openState(weekdays, monday(10))).toMatchObject({ open: true, label: 'Open now · until 5:30 PM', text: 'Open now · until {time}', params: { time: '5:30 PM' } });
    expect(openState(weekdays, monday(7), 'fr')).toMatchObject({ open: false, label: 'Opens at 8:00 AM', text: 'Opens at {time}', params: { time: '8 h' } });
    expect(openState(weekdays, monday(18))).toMatchObject({ open: false, text: 'Closed now' });
    expect(openState(weekdays, new Date(2026, 11, 8, 10))).toMatchObject({ open: false, text: 'Closed today' });
    expect(openState(undefined)).toMatchObject({ open: null, text: '' });
  });
});
