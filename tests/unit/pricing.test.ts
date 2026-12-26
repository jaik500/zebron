import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

import { APPLICATION_PROVISIONING_POLICIES, isRequestableApplication } from '../../functions/src/application-provisioning-policy';
import { FRENCH } from '../../src/app/core/i18n/fr';
import {
  NO_PRICES,
  PRICED_APPLICATIONS,
  PRICING_LIMITS,
  PriceItem,
  PricingContent,
  emptyPriceSets,
  emptyPricing,
  isOffered,
  parsePricing,
  priceItemTitle,
  publicPricing,
  publishProblems,
  readPublishedPricing,
} from '../../src/app/core/pricing/pricing-core';
import { APPLICATION_DEFINITIONS } from '../../src/app/core/registries/application.registry';
import { PUBLIC_APPS, isListed } from '../../src/app/features/apps/pages/public-apps';
import { pricingText } from '../../src/app/features/pricing/pricing.i18n';
import { registerPricing } from '../../src/server/pricing';

/** Test amounts only: Zebron's prices are typed in Admin → Prices. */
function item(change: Partial<PriceItem> = {}): PriceItem {
  const prices = emptyPriceSets();
  prices.XAF.monthly = 111;
  return {
    id: 'test-1', kind: 'application', applications: ['pos'], name: { en: '', fr: '' },
    description: { en: 'TEST', fr: 'TEST' }, unit: { en: '', fr: '' },
    included: { en: [], fr: [] }, limits: { en: [], fr: [] }, free: { en: [], fr: [] }, prices, hidden: false, notYet: false, ...change,
  };
}
const content = (...items: PriceItem[]): PricingContent => ({ ...emptyPricing(), items });

describe('the applications that can have a price', () => {
  it('are exactly those an organization can request', () => {
    const requestable = APPLICATION_DEFINITIONS.filter((app) => app.enabled && app.requiresOrganization && app.id !== 'core').map((app) => app.id);
    expect(PRICED_APPLICATIONS.map((app) => app.id).sort()).toEqual([...requestable].sort());
    for (const app of PRICED_APPLICATIONS) expect(isRequestableApplication(app.id), app.id).toBe(true);
    expect(APPLICATION_PROVISIONING_POLICIES.pos.enabled).toBe(true);
  });

  it('have the names used everywhere else, in English and French', () => {
    for (const app of PRICED_APPLICATIONS) {
      const registered = APPLICATION_DEFINITIONS.find((definition) => definition.id === app.id)!;
      expect(app.en).toBe(registered.name);
      expect(app.icon).toBe(registered.icon);
      expect(app.fr).toBe(FRENCH[app.en] ?? app.en);
    }
  });
});

describe('price rules', () => {
  it('are the same file on the website and in Cloud Functions', () => {
    const read = (path: string) => readFileSync(path, 'utf8').replace(/\r/g, '');
    expect(read('functions/src/pricing-core.ts')).toBe(read('src/app/core/pricing/pricing-core.ts'));
  });

  it('accept an incomplete draft but not a wrong value', () => {
    expect(parsePricing(content(item({ applications: [], description: { en: '', fr: '' } }))).errors).toEqual([]);
    expect(parsePricing(undefined)).toEqual({ content: emptyPricing(), errors: [] });

    const wrong = (change: object) => parsePricing({ items: [{ ...item(), ...change }] }).errors.join(' ');
    expect(wrong({ prices: { XAF: { monthly: 10.5 } } })).toContain('whole francs');
    expect(wrong({ prices: { USD: { monthly: 1.999 } } })).toContain('two decimals');
    expect(wrong({ prices: { USD: { monthly: 19.99 } } })).toBe('');
    expect(wrong({ prices: { XAF: { yearly: -1 } } })).toContain('0 or more');
    expect(wrong({ prices: { XAF: { setup: '500' } } })).toContain('use a number');
    expect(wrong({ prices: { XAF: { monthly: PRICING_LIMITS.amount.XAF + 1 } } })).toContain('too large');
    expect(wrong({ applications: ['not-an-app'] })).toContain('unknown');
    expect(wrong({ applications: ['pos', 'pos'] })).toContain('twice');
    expect(wrong({ applications: ['pos', 'blog'] })).toContain('make it a package');
    expect(wrong({ kind: 'gift' })).toContain('a package or an add-on');
    expect(wrong({ id: 'Bad Id' })).toContain('identifier');
    expect(wrong({ description: { en: 'x'.repeat(PRICING_LIMITS.description + 1), fr: '' } })).toContain('at most');
    expect(wrong({ included: { en: 'one line', fr: [] } })).toContain('list of lines');
    expect(parsePricing(content(item(), item())).errors.join(' ')).toContain('used twice');
    expect(parsePricing({ items: Array.from({ length: PRICING_LIMITS.items + 1 }, (_, i) => item({ id: `t${i}` })) }).errors.join(' ')).toContain('At most');
  });

  it('never fill in, convert or change an amount', () => {
    const { prices } = parsePricing(content(item())).content.items[0];
    expect(prices).toEqual({ XAF: { monthly: 111, yearly: null, setup: null, single: null, onRequest: false }, USD: { monthly: null, yearly: null, setup: null, single: null, onRequest: false } });
  });

  it('drop fields they do not know, so nothing private reaches the site', () => {
    const parsed = parsePricing({ items: [{ ...item(), cost: 5 }], margin: 3 }).content;
    expect(JSON.stringify(parsed)).not.toMatch(/cost|margin/);
  });

  it('say what is missing before publishing', () => {
    expect(publishProblems(content(item()))).toEqual([]);
    expect(publishProblems(emptyPricing())).toEqual(['Add at least one price that is not hidden.']);
    const problems = (change: Partial<PriceItem>) => publishProblems(content(item(change))).join(' ');
    expect(problems({ description: { en: 'TEST', fr: '' } })).toContain('description in French');
    expect(problems({ prices: emptyPriceSets() })).toContain('monthly or a yearly price');
    expect(problems({ kind: 'package', name: { en: 'TEST', fr: 'TEST' } })).toBe('');
    expect(problems({ kind: 'package', name: { en: 'TEST', fr: 'TEST' }, applications: [] })).toContain('choose the applications');
    expect(problems({ kind: 'package', applications: ['pos', 'blog'] })).toContain('name in English');
    expect(problems({ included: { en: ['a', 'b'], fr: ['a'] } })).toContain('same lines');
    expect(problems({ unit: { en: 'per till', fr: '' } })).toContain('leave both empty');
    const setupOnly = item();
    setupOnly.prices.USD.setup = 5;
    expect(publishProblems(content(setupOnly)).join(' ')).toContain('setup fee in US dollars');
    expect(publishProblems(content(item(), item({ id: 'test-2' }))).join(' ')).toContain('there twice');
    expect(publishProblems(content(item(), item({ id: 'test-2', name: { en: 'Large', fr: 'Grand' } })))).toEqual([]);
  });

  it('keep what every package contains, the same lines in both languages', () => {
    const draft = { ...content(item()), basics: { en: ['TEST a', 'TEST b'], fr: ['TEST a'] } };
    expect(parsePricing(draft).content.basics).toEqual(draft.basics);
    expect(publishProblems(draft).join(' ')).toContain('The Zebron basics: English has 2 lines');
    expect(readPublishedPricing({ published: true, content: { items: [item()] } }).content?.basics).toEqual({ en: [], fr: [] });
  });

  it('allow "on request" instead of an amount, and an item offered in one country only', () => {
    const request = item({ prices: emptyPriceSets() });
    request.prices.XAF.onRequest = true;
    expect(parsePricing(content(request)).content.items[0].prices.XAF.onRequest).toBe(true);
    expect(publishProblems(content(request))).toEqual([]);
    expect([isOffered(request, 'XAF'), isOffered(request, 'USD')]).toEqual([true, false]);
    expect([isOffered(item(), 'XAF'), isOffered(item(), 'USD')]).toEqual([true, false]);
    request.prices.XAF.monthly = 111;
    expect(publishProblems(content(request)).join(' ')).toContain('not both');
  });

  it('allow add-ons: in no application, with a single price that says what it is for', () => {
    const addon = item({ kind: 'addon', applications: [], name: { en: 'TEST add-on', fr: 'Supplément TEST' }, unit: { en: 'per TEST', fr: 'par TEST' }, prices: emptyPriceSets(), notYet: true });
    addon.prices.XAF.single = 11;
    const { content: parsed, errors } = parsePricing(content(addon));
    expect(errors).toEqual([]);
    expect(parsed.items[0]).toEqual(addon);
    expect(publishProblems(parsed)).toEqual([]);
    expect(priceItemTitle(addon, 'fr')).toBe('Supplément TEST');
    expect(isOffered(addon, 'XAF')).toBe(true);
    const problems = (change: Partial<PriceItem>) => publishProblems(content({ ...addon, ...change })).join(' ');
    expect(problems({ unit: { en: '', fr: '' } })).toContain('what the single price is for');
    expect(problems({ kind: 'application', applications: ['pos'] })).toContain('only an add-on');
    expect(problems({ prices: { ...addon.prices, XAF: { ...addon.prices.XAF, monthly: 5 } } })).toContain('not both');
    expect(parsePricing(content({ ...addon, applications: ['pos'] })).errors.join(' ')).toContain('no applications');
  });

  it('keep a tax note per country, in both languages or none', () => {
    const draft = { ...content(item()), tax: { XAF: { en: 'TEST tax', fr: '' }, USD: { en: '', fr: '' } } };
    expect(parsePricing(draft).content.tax).toEqual(draft.tax);
    expect(publishProblems(draft).join(' ')).toContain('Tax note, FCFA');
    draft.tax.XAF.fr = 'Taxe TEST';
    expect(publishProblems(draft)).toEqual([]);
    expect(parsePricing({ tax: { XAF: { en: 'x'.repeat(PRICING_LIMITS.tax + 1) } } }).errors.join(' ')).toContain('at most');
  });

  it('ignore hidden prices when publishing, and leave them out', () => {
    const draft = content(item(), item({ id: 'test-2', hidden: true, description: { en: '', fr: '' } }));
    expect(publishProblems(draft)).toEqual([]);
    expect(publicPricing(draft).items.map((price) => price.id)).toEqual(['test-1']);
  });

  it('name an application, a plan and a package', () => {
    expect(priceItemTitle(item({ applications: ['appointments'] }), 'fr')).toBe('Rendez-vous');
    expect(priceItemTitle(item({ name: { en: 'Large', fr: 'Grand' } }), 'fr')).toBe('Zebron POS\u00a0: Grand');
    expect(priceItemTitle(item({ kind: 'package', name: { en: 'TEST pack', fr: 'TEST lot' } }), 'en')).toBe('TEST pack');
  });
});

describe('what visitors get', () => {
  it('is nothing until prices are published', () => {
    expect(readPublishedPricing(undefined)).toEqual(NO_PRICES);
    expect(readPublishedPricing({ content: content(item()) })).toEqual(NO_PRICES);
    expect(readPublishedPricing({ published: false, content: content(item()) })).toEqual(NO_PRICES);
    expect(readPublishedPricing({ published: true, content: content(item({ hidden: true })) })).toEqual(NO_PRICES);
    expect(readPublishedPricing({ published: true, publishedAt: 5, content: content(item()) })).toMatchObject({ published: true, publishedAt: 5 });
  });

  it('has every text in both languages, and promises no online payment', () => {
    const en = pricingText('en');
    const fr = pricingText('fr');
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(en[key].trim(), key).not.toBe('');
      expect(fr[key].trim(), key).not.toBe('');
    }
    expect(JSON.stringify([en, fr])).not.toMatch(/stripe|mobile money|momo|card|carte|discount|remise|trial|essai/i);
  });
});

describe('GET /api/pricing', () => {
  function server(read: () => Promise<unknown>) {
    let handler: (req: unknown, res: unknown) => Promise<void> = async () => undefined;
    const get = vi.fn(async () => ({ data: await read().then((value) => () => value) }));
    const app = { get: (_path: string, fn: typeof handler) => (handler = fn) };
    const source = registerPricing(app as never, { doc: () => ({ get }) } as never);
    const request = async () => {
      const res = { code: 200, body: null as unknown, headers: {} as Record<string, string>, setHeader(k: string, v: string) { this.headers[k] = v; }, status(code: number) { this.code = code; return this; }, json(body: unknown) { this.body = body; } };
      await handler({}, res);
      return res;
    };
    return { source, request, get };
  }

  it('reads the document once for many visitors', async () => {
    const { source, request, get } = server(async () => ({ published: true, publishedAt: { toMillis: () => 7 }, publishedBy: 'uid', content: content(item()) }));
    const [first] = await Promise.all([request(), request(), source.published()]);
    await request();
    expect(get).toHaveBeenCalledTimes(1);
    expect(first.body).toMatchObject({ published: true, publishedAt: 7 });
    expect(JSON.stringify(first.body)).not.toContain('uid');
    expect(await source.published()).toBe(true);
  });

  it('says "not published" when there is no document', async () => {
    const { source, request } = server(async () => undefined);
    expect((await request()).body).toEqual(NO_PRICES);
    expect(await source.published()).toBe(false);
  });

  it('answers with an error, not "being prepared", when the prices cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { source, request } = server(async () => Promise.reject(new Error('down')));
    const response = await request();
    expect(response.code).toBe(503);
    expect(response.headers['Cache-Control']).toBe('no-store');
    expect(await source.published()).toBe(false);
  });

  it('keeps the last prices when a later read fails', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let fail = false;
    const { source } = server(async () => (fail ? Promise.reject(new Error('down')) : { published: true, content: content(item()) }));
    expect(await source.published()).toBe(true);
    fail = true;
    vi.advanceTimersByTime(61_000);
    expect(await source.published()).toBe(true);
    vi.useRealTimers();
  });
});

describe('links to the prices', () => {
  it('All apps and the site search list a searchable card, only once prices are published', () => {
    const cards = PUBLIC_APPS.filter((app) => app.route === '/pricing');
    expect(cards).toHaveLength(1);
    const [card] = cards;
    expect(card.group).toBe('organizations');
    expect(isListed(card, () => true, false)).toBe(false);
    expect(isListed(card, () => true, true)).toBe(true);
    for (const word of ['price', 'pricing', 'cost', 'tarif', 'prix']) expect(card.keywords).toContain(word);
    for (const text of [card.title, card.description, card.audience, card.action]) expect(FRENCH[text], text).toBeTruthy();
    // The other apps never depend on published prices, only on their switch.
    const others = PUBLIC_APPS.filter((app) => app !== card);
    expect(others.every((app) => isListed(app, () => true, false))).toBe(true);
    expect(others.filter((app) => app.featureKey).some((app) => isListed(app, () => false, true))).toBe(false);
    for (const file of ['src/app/features/apps/pages/apps-directory.component.ts', 'src/app/features/search/site-search.service.ts']) {
      expect(readFileSync(file, 'utf8'), file).toContain('siteStatus.pricesPublished()');
    }
  });

  it('show only once prices are published', () => {
    for (const file of [
      'src/app/core/components/footer/footer.components.ts',
      'src/app/features/cameroon/cameroon-home.component.ts',
      'src/app/features/partner/contract/organization-contract.component.ts',
    ]) {
      const source = readFileSync(file, 'utf8');
      const links = [...source.matchAll(/routerLink="\/pricing"/g)];
      expect(links.length, file).toBeGreaterThan(0);
      for (const link of links) expect(source.slice(Math.max(0, link.index - 160), link.index), file).toContain('siteStatus.pricesPublished()');
    }
    expect(readFileSync('src/server.ts', 'utf8')).toMatch(/pricesPublished\s*\?\s*`\s*<url>\s*<loc>https:\/\/zebron\.org\/pricing/);
  });
});
