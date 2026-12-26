import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import {
  currencyOfCountry,
  packageChoices,
  readPackageWish,
  readWantedApplications,
  wantedOnlyApplications,
} from '../../src/app/core/pricing/package-wish';
import { NO_PRICES, PriceItem, PublishedPricing, emptyPriceSets, emptyPricing } from '../../src/app/core/pricing/pricing-core';

/** Test amounts only. */
function pack(id: string, change: Partial<PriceItem> = {}): PriceItem {
  const prices = emptyPriceSets();
  prices.XAF.monthly = 111;
  return {
    id, kind: 'package', applications: ['pos'], name: { en: `EN ${id}`, fr: `FR ${id}` },
    description: { en: 'TEST', fr: 'TEST' }, unit: { en: '', fr: '' },
    included: { en: [], fr: [] }, limits: { en: [], fr: [] }, free: { en: [], fr: [] }, prices, hidden: false, notYet: false, ...change,
  };
}
const published = (...items: PriceItem[]): PublishedPricing => ({ published: true, publishedAt: 1, content: { ...emptyPricing(), items } });

describe('packages offered in the organization application', () => {
  it('are the published packages of the country, without applications, add-ons, hidden or not yet available ones', () => {
    const usd = emptyPriceSets();
    usd.USD.onRequest = true;
    const pricing = published(
      pack('till'), pack('us-only', { prices: usd }), pack('single', { kind: 'application' }), pack('extra', { kind: 'addon', applications: [] }),
      pack('hidden', { hidden: true }), pack('later', { notYet: true }),
    );
    expect(packageChoices(pricing, 'XAF').map((item) => item.id)).toEqual(['till']);
    expect(packageChoices(pricing, 'USD').map((item) => item.id)).toEqual(['us-only']);
  });

  it('are none when no prices are published or they cannot be read', () => {
    expect(packageChoices(NO_PRICES, 'XAF')).toEqual([]);
    expect(packageChoices(null, 'XAF')).toEqual([]);
  });

  it('follow the currency of the country', () => {
    expect([currencyOfCountry('CM'), currencyOfCountry('US'), currencyOfCountry('other')]).toEqual(['XAF', 'USD', 'USD']);
  });

  it('decide whether Zebron POS can be chosen: only while an offered package contains it', () => {
    const choices = (...items: PriceItem[]) => packageChoices(published(...items), 'XAF');
    const organization = pack('organization', { applications: ['assets-inventory', 'courses'] });
    expect(wantedOnlyApplications(choices(pack('till'), organization))).toEqual(['pos', 'assets-inventory']);
    expect(wantedOnlyApplications(choices(pack('till', { hidden: true }), organization))).toEqual(['assets-inventory']);
    expect(wantedOnlyApplications(choices(pack('till', { notYet: true }), organization))).toEqual(['assets-inventory']);
    expect(wantedOnlyApplications(packageChoices(published(pack('till')), 'USD'))).toEqual(['assets-inventory']);
    expect(wantedOnlyApplications([])).toEqual(['assets-inventory']);
  });
});

describe('a saved wish', () => {
  it('is read back, keeping only applications Zebron has', () => {
    expect(readPackageWish({ id: 'shop', name: { en: 'Shop', fr: 'Boutique' }, applications: ['pos', 'made-up', 'assets-inventory'] }))
      .toEqual({ id: 'shop', name: { en: 'Shop', fr: 'Boutique' }, applications: ['pos', 'assets-inventory'] });
    expect(readWantedApplications(['pos', 7, 'made-up'])).toEqual(['pos']);
  });

  it('never breaks the page when missing or unreadable', () => {
    for (const value of [undefined, null, 'shop', 4, [], {}, { id: 'x' }, { id: 'x', name: 'Shop' }, { id: 'x', name: { en: {} } }]) expect(readPackageWish(value)).toBeNull();
    expect(readPackageWish({ id: 'x', name: { en: 'Shop' }, applications: 'pos' })).toEqual({ id: 'x', name: { en: 'Shop', fr: 'Shop' }, applications: [] });
    expect(readPackageWish({ id: 'x', name: { en: 'a'.repeat(500) } })!.name.en).toHaveLength(60);
    expect(readWantedApplications('pos')).toEqual([]);
  });

  it('switches nothing on: no Cloud Function reads it and the form keeps it out of requestedApplications', () => {
    for (const file of ['organization-provisioning', 'organization-lifecycle']) {
      expect(readFileSync(`functions/src/${file}.ts`, 'utf8')).not.toMatch(/wantedPackage|wantedApplications/);
    }
    const form = readFileSync('src/app/features/organizations/application/organization-application-form.component.ts', 'utf8');
    expect(form).toMatch(/requestedApplications:\s+Array\.from\(this\.selectedApplications\(\)\)/);
    expect(form).not.toMatch(/id: '(pos|assets-inventory)'/);
    // A failed check on saving must keep the form and what was typed.
    expect(form).not.toMatch(/@if \(!errorMessage\(\)\)/);
  });
});
