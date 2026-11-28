import { describe, expect, it } from 'vitest';

import {
  ZEBRON_APP_ICONS,
  accentThemeColor,
  appManifestUrl,
  buildAppManifest,
  installableApp,
  isSafeOrganizationId,
  shortAppName,
} from '../../src/app/shared/app-install/installable-apps';

/** Installable organization apps: the manifest each organization's app installs from. */
describe('Installable organization apps', () => {
  const partner = installableApp('partner')!;

  it('knows the Partner Dashboard and refuses unknown apps', () => {
    expect(partner.label).toBe('Partner Dashboard');
    expect(installableApp('nope')).toBeNull();
  });

  it('builds a manifest per organization: name, start page, scope, color, own id', () => {
    const manifest = buildAppManifest(partner, {
      organizationId: 'org123',
      organizationName: 'Acme Training Center',
      accent: 'purple',
      appIconUrl: null,
    });
    expect(manifest['id']).toBe('/apps/org123/partner');
    expect(manifest['name']).toBe('Acme Training Center Partner Dashboard');
    expect(manifest['short_name']).toBe('Acme Training…');
    expect(manifest['start_url']).toBe('/partner/org/org123/dashboard?source=app');
    expect(manifest['scope']).toBe('/partner/org/org123/');
    expect(manifest['theme_color']).toBe('#7e22ce');
    expect(manifest['display']).toBe('standalone');
    expect(manifest['icons']).toEqual(ZEBRON_APP_ICONS);
  });

  it('uses the organization app icon when there is one', () => {
    const manifest = buildAppManifest(partner, {
      organizationId: 'org123',
      organizationName: 'Acme',
      accent: null,
      appIconUrl: 'https://firebasestorage.googleapis.com/icon.png',
    });
    const icons = manifest['icons'] as { src: string; purpose: string }[];
    expect(icons.map((icon) => icon.purpose)).toEqual(['any', 'maskable']);
    expect(icons.every((icon) => icon.src === 'https://firebasestorage.googleapis.com/icon.png')).toBe(true);
    expect(manifest['theme_color']).toBe('#007979');
  });

  it('accepts only Firestore-style organization ids', () => {
    expect(isSafeOrganizationId('aB3_x-9')).toBe(true);
    expect(isSafeOrganizationId('../secrets')).toBe(false);
    expect(isSafeOrganizationId('')).toBe(false);
  });

  it('builds the manifest address, colors and short names', () => {
    expect(appManifestUrl('org123', 'partner')).toBe('/apps/org123/partner/manifest.webmanifest');
    expect(accentThemeColor('indigo')).toBe('#0e7490');
    expect(accentThemeColor('unknown')).toBe('#007979');
    expect(shortAppName('  Acme  ')).toBe('Acme');
  });
});
