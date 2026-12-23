import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/app/core/services/firebase-config', () => ({ firebaseFunctions: {} }));

import { defaultSettings } from '../../src/app/features/appointments/setup/appointment-setup.service';

describe('a new booking page', () => {
  it("starts with the organization's country, not the computer's", () => {
    expect(defaultSettings({ name: 'Salon Ama', country: 'CM', timeZone: 'Africa/Douala', language: 'fr' })).toMatchObject({
      businessName: 'Salon Ama', slug: 'salon-ama', timeZone: 'Africa/Douala', language: 'fr', phoneCountryCode: '237',
    });
    expect(defaultSettings({ name: 'Shop', country: 'CM', timeZone: null, language: null })).toMatchObject({ timeZone: 'Africa/Douala', language: 'fr' });
    expect(defaultSettings({ name: 'Shop', country: 'CM', timeZone: 'Africa/Douala', language: 'en' }).language).toBe('en');
  });

  it("uses the computer's time zone only without a country", () => {
    const settings = defaultSettings({ name: '', country: null, timeZone: null, language: null });
    expect(settings.timeZone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
    expect(settings).toMatchObject({ language: 'en', phoneCountryCode: '1' });
  });
});
