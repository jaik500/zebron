import { describe, expect, it } from 'vitest';

import * as app from '../../src/app/core/configuration/settings-register';
import * as server from '../../functions/src/settings-register';
import { ZEBRON_COUNTRIES } from '../../src/app/core/country/country';

describe('settings register (ZEB-PLT-ARC-003)', () => {
  it('the website and Cloud Functions copies agree', () => {
    expect(server.SETTING_DEFINITIONS).toEqual(app.SETTING_DEFINITIONS);
    expect(server.PLATFORM_DEFAULTS).toEqual(app.PLATFORM_DEFAULTS);
    expect(server.COUNTRY_DEFAULTS).toEqual(app.COUNTRY_DEFAULTS);
    expect(server.resolveSettings({ country: 'CM' })).toEqual(app.resolveSettings({ country: 'CM' }));
    expect(server.urgentHelpText(server.resolveSettings({ country: 'US' }), 'en')).toBe(
      app.urgentHelpText(app.resolveSettings({ country: 'US' }), 'en'),
    );
  });

  it('every country Zebron serves has a profile, and its defaults are valid', () => {
    for (const country of ZEBRON_COUNTRIES) {
      expect(app.COUNTRY_DEFAULTS[country.code]).toBeDefined();
      for (const [key, value] of Object.entries(app.COUNTRY_DEFAULTS[country.code])) {
        expect(app.validSettingValue(key, value), `${country.code} ${key}`).toBe(true);
      }
    }
  });

  it('uses the country defaults', () => {
    const cameroon = app.resolveSettings({ country: 'CM' });
    expect(cameroon['safety.emergencyNumbers'].map((item) => item.number)).toEqual(['117', '119', '118', '113']);
    expect(cameroon['safety.localHelpLine']).toBe('');
    expect(cameroon['assistant.serviceArea']).toContain('Cameroon');
    expect(app.resolveSettings({ country: 'US' })['safety.localHelpLine']).toBe('211');
  });

  it('saved country changes win over the defaults; bad values fall back', () => {
    const changed = app.resolveSettings({
      country: 'CM',
      countryChanges: { 'safety.localHelpLine': '1510', 'assistant.serviceArea': 42, 'safety.emergencyNumbers': [{ label: 'x' }] },
    });
    expect(changed['safety.localHelpLine']).toBe('1510');
    expect(changed['assistant.serviceArea']).toContain('Cameroon');
    expect(changed['safety.emergencyNumbers']).toHaveLength(4);
  });

  it('an organization cannot change a setting that is set per country', () => {
    const settings = app.resolveSettings({ country: 'US', organizationChanges: { 'safety.localHelpLine': '999' } });
    expect(settings['safety.localHelpLine']).toBe('211');
    expect(app.behaviorOf(app.settingDefinition('safety.localHelpLine')!)).toBe('inherited');
  });

  it('unknown countries get the platform defaults', () => {
    expect(app.resolveSettings({ country: 'ZZ' })).toEqual(app.PLATFORM_DEFAULTS);
  });

  it('writes the urgent help in the person\'s language', () => {
    const cameroon = app.resolveSettings({ country: 'CM' });
    expect(app.urgentHelpText(cameroon, 'fr')).toContain('Police 117 · SAMU 119');
    expect(app.urgentHelpText(cameroon, 'en')).toContain('Ambulance (SAMU) 119');
    expect(app.urgentHelpText(app.resolveSettings({ country: 'US' }), 'en')).toContain('Emergency 911');
  });
});
