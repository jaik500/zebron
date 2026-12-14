import { describe, expect, it } from 'vitest';

import {
  DAY_MS,
  MAX_ITEMS_PER_SELLER,
  MAX_ITEMS_VERIFIED_COMPANY,
  canRenew as serverCanRenew,
  canSellForCompany,
  checkItem,
  checkMarketAge,
  checkPhotos,
  checkStatusChange,
  expiryFrom,
  hasBlockedWord,
  hidesItem,
  itemLimit,
  itemWords,
  sweepAction,
} from '../../functions/src/market-items-policy';
import {
  MarketItem,
  NO_FILTERS,
  availableMessage,
  browseItems,
  canRenew,
  cityOptions,
  countryOptions,
  isFree,
  matchesText,
  offerMessage,
  postedAgo,
  priceText,
  readMarketItem,
  readSaved,
  toggleSaved,
  whatsappShareUrl,
  MARKET_CATEGORIES,
  MARKET_DEFAULT_TITLES,
  titleForCategory,
} from '../../src/app/features/market/market.model';

const NOW = Date.UTC(2026, 11, 14, 12);
const birth = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);
const fill = (key: string, params: Record<string, string | number> = {}) =>
  key.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? ''));

describe('Market policy (server)', () => {
  it('lets members sell from their 18th birthday, everywhere', () => {
    expect(checkMarketAge(birth(2008, 12, 14), NOW).ok).toBe(true);
    expect(checkMarketAge(birth(2008, 12, 15), NOW)).toEqual({ ok: false, message: 'You must be 18 or older to sell on Market.' });
    expect(checkMarketAge(null, NOW).ok).toBe(false);
  });

  const valid = {
    title: '  Samsung Galaxy  A14 ',
    category: 'phones',
    description: 'Good condition.',
    price: 65000.4,
    currency: 'XAF',
    condition: 'used',
    country: 'cm',
    city: 'Douala',
    neighbourhood: 'Akwa',
    delivery: true,
  };

  it('checks and tidies an item', () => {
    const checked = checkItem(valid);
    expect(checked.ok).toBe(true);
    if (!checked.ok) return;
    expect(checked.value).toMatchObject({ title: 'Samsung Galaxy A14', price: 65000, country: 'CM', negotiable: false, delivery: true });
    expect(checked.value.words).toEqual(expect.arrayContaining(['samsung', 'a14', 'telephone', 'akwa', 'douala']));
  });

  it('needs a price unless the item is free or negotiable', () => {
    expect(checkItem({ ...valid, price: 0 })).toEqual({ ok: false, message: 'Enter a price, or choose Negotiable.' });
    expect(checkItem({ ...valid, price: 0, negotiable: true }).ok).toBe(true);
    const free = checkItem({ ...valid, category: 'free', price: 5000, negotiable: true });
    expect(free.ok && free.value.price === 0 && !free.value.negotiable).toBe(true);
    expect(checkItem({ ...valid, price: -1 }).ok).toBe(false);
  });

  it('refuses missing fields and plainly prohibited titles', () => {
    expect(checkItem({ ...valid, title: 'ab' }).ok).toBe(false);
    expect(checkItem({ ...valid, category: 'weapons' }).ok).toBe(false);
    expect(checkItem({ ...valid, condition: 'broken' }).ok).toBe(false);
    expect(checkItem({ ...valid, city: '' }).ok).toBe(false);
    expect(checkItem({ ...valid, title: 'Pistolet automatique' })).toEqual({ ok: false, message: "This item is on Market's prohibited list." });
    expect(hasBlockedWord('Robe ivoire taille M')).toBe(false);
    expect(hasBlockedWord('Tramadol 50 mg')).toBe(true);
  });

  it('keeps search words short and without one-letter words', () => {
    const words = itemWords({ title: 'A big sofa', category: 'home', city: 'Yaoundé', neighbourhood: '' });
    expect(words).toContain('yaounde');
    expect(words).toContain('meubles');
    expect(words).not.toContain('a');
  });

  it('accepts only photos from the seller’s own folder for this item', () => {
    const path = 'marketItems/u1/item1/photo-1.webp';
    const url = `https://firebasestorage.googleapis.com/v0/b/bucket/o/${encodeURIComponent(path)}?alt=media&token=x`;
    const photo = { url, path, width: 1080, height: 810 };
    expect(checkPhotos([photo], 'u1', 'item1')).toEqual({ ok: true, value: [photo] });
    expect(checkPhotos([], 'u1', 'item1').ok).toBe(false);
    expect(checkPhotos(Array(6).fill(photo), 'u1', 'item1').ok).toBe(false);
    expect(checkPhotos([{ ...photo, path: 'marketItems/u2/item1/photo-1.webp' }], 'u1', 'item1').ok).toBe(false);
    expect(checkPhotos([{ ...photo, url: 'https://evil.example/x.webp' }], 'u1', 'item1').ok).toBe(false);
    expect(checkPhotos([{ ...photo, width: 0 }], 'u1', 'item1').ok).toBe(false);
  });

  it('limits items: 30 for members, 200 under a verified company', () => {
    expect(itemLimit(false)).toBe(MAX_ITEMS_PER_SELLER);
    expect(itemLimit(true)).toBe(MAX_ITEMS_VERIFIED_COMPANY);
    expect(MAX_ITEMS_PER_SELLER).toBe(30);
  });

  it('lets owners and administrators sell for their company', () => {
    expect(canSellForCompany({ active: true, role: 'org_admin' })).toBe(true);
    expect(canSellForCompany({ active: true, role: 'org_owner' })).toBe(true);
    expect(canSellForCompany({ active: true, role: 'org_manager' })).toBe(false);
    expect(canSellForCompany({ active: false, role: 'org_owner' })).toBe(false);
    expect(canSellForCompany(undefined)).toBe(false);
  });

  it('opens Renew in the last 7 days and after expiry', () => {
    expect(expiryFrom(NOW)).toBe(NOW + 30 * DAY_MS);
    expect(serverCanRenew('active', NOW + 20 * DAY_MS, NOW)).toBe(false);
    expect(serverCanRenew('active', NOW + 7 * DAY_MS, NOW)).toBe(true);
    expect(serverCanRenew('expired', 0, NOW)).toBe(true);
    expect(serverCanRenew('hidden', NOW, NOW)).toBe(false);
    expect(serverCanRenew('sold', NOW, NOW)).toBe(false);
  });

  it('keeps hidden items with Zebron and expired ones for Renew', () => {
    expect(checkStatusChange('hidden', 'active').ok).toBe(false);
    expect(checkStatusChange('expired', 'active').ok).toBe(false);
    expect(checkStatusChange('expired', 'sold').ok).toBe(true);
    expect(checkStatusChange('active', 'paused').ok).toBe(true);
    expect(checkStatusChange('sold', 'active').ok).toBe(true);
  });

  it('expires items after 30 days and deletes ended ones 90 days later', () => {
    expect(sweepAction('active', NOW - 1, null, NOW)).toBe('expire');
    expect(sweepAction('active', NOW + 1, null, NOW)).toBe(null);
    expect(sweepAction('expired', NOW, NOW - 90 * DAY_MS, NOW)).toBe('delete');
    expect(sweepAction('sold', NOW, NOW - 89 * DAY_MS, NOW)).toBe(null);
    expect(sweepAction('hidden', NOW - 1, NOW - 200 * DAY_MS, NOW)).toBe(null);
  });

  it('hides an item on the third report or a young person’s safety report', () => {
    expect(hidesItem('scam', 2)).toBe(false);
    expect(hidesItem('scam', 3)).toBe(true);
    expect(hidesItem('minor-safety', 1)).toBe(true);
  });
});

describe('Market (app)', () => {
  const item = (over: Partial<MarketItem> = {}): MarketItem =>
    readMarketItem(over.id ?? 'i1', {
      title: 'Samsung Galaxy A14',
      category: 'phones',
      price: 65000,
      currency: 'XAF',
      condition: 'used',
      country: 'CM',
      city: 'Douala',
      status: 'active',
      words: ['samsung', 'galaxy', 'a14', 'phones', 'telephone', 'douala'],
      listedAt: 1000,
      ...over,
    } as Record<string, unknown>);

  it('reads a plain item safely', () => {
    const read = readMarketItem('x', { title: 3, status: 'weird', photos: [{ url: 'http://no' }, { url: 'https://yes', width: 10 }] });
    expect(read.title).toBe('');
    expect(read.status).toBe('paused');
    expect(read.photos).toEqual([{ url: 'https://yes', path: '', width: 10, height: 0 }]);
  });

  it('shows Free, Negotiable or the price', () => {
    expect(priceText(item({ category: 'free', price: 0 }), 'en')).toBe('Free');
    expect(priceText(item({ price: 0, negotiable: true }), 'en')).toBe('Negotiable');
    expect(priceText(item(), 'fr').replace(/\s/g, ' ')).toMatch(/65.000.FCFA/);
    expect(isFree(item({ price: 0 }))).toBe(true);
  });

  it('finds items by the beginnings of words, accents ignored', () => {
    expect(matchesText(item(), 'Téléph sams')).toBe(true);
    expect(matchesText(item(), 'iphone')).toBe(false);
    expect(matchesText(item(), '')).toBe(true);
  });

  it('puts the chosen city first, newest first, and filters', () => {
    const items = [
      item({ id: 'a', city: 'Yaoundé', listedAt: 5 }),
      item({ id: 'b', city: 'Douala', listedAt: 4 }),
      item({ id: 'c', city: 'yaounde', listedAt: 3, condition: 'new', delivery: true }),
      item({ id: 'd', city: 'Paris', country: 'FR', listedAt: 9 }),
      item({ id: 'e', status: 'sold', listedAt: 10 }),
      item({ id: 'f', category: 'free', price: 0, listedAt: 2 }),
    ];
    const cm = { ...NO_FILTERS, country: 'CM' };
    expect(browseItems(items, cm).items.map((i) => i.id)).toEqual(['a', 'b', 'c', 'f']);
    const city = browseItems(items, { ...cm, city: 'Yaounde' });
    expect(city.items.map((i) => i.id)).toEqual(['a', 'c', 'b', 'f']);
    expect(city.elsewhereFrom).toBe(2);
    expect(browseItems(items, NO_FILTERS).items[0].id).toBe('d');
    expect(browseItems(items, { ...cm, condition: 'new', delivery: true }).items.map((i) => i.id)).toEqual(['c']);
    expect(browseItems(items, { ...cm, category: 'free' }).items.map((i) => i.id)).toEqual(['f']);
    expect(browseItems(items, { ...cm, minPrice: 1, maxPrice: 70000 }).items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });

  it('lists cities and countries with their items', () => {
    const items = [item({ city: 'Yaoundé' }), item({ city: 'Yaoundé' }), item({ city: 'yaounde' }), item({ city: 'Douala' }), item({ country: 'FR', city: 'Paris' })];
    expect(cityOptions(items, 'CM')).toEqual([
      { city: 'Yaoundé', count: 3 },
      { city: 'Douala', count: 1 },
    ]);
    expect(countryOptions(items, 'US').map((c) => c.country)).toEqual(['US', 'CM', 'FR']);
  });

  it('writes the messages buyers send', () => {
    expect(availableMessage({ id: 'i1', title: 'Sofa' }, 'https://zebron.org', fill)).toBe(
      'Hello, is this still available? "Sofa" https://zebron.org/market/i1',
    );
    expect(offerMessage({ id: 'i1', title: 'Sofa', currency: 'XAF' }, 20000, 'en', 'https://zebron.org', fill).replace(/\s/g, ' ')).toMatch(
      /^Hello, would you take FCFA.20,000 for "Sofa"\? https:\/\/zebron\.org\/market\/i1$/,
    );
    expect(whatsappShareUrl('Sofa', '20 000 FCFA', 'https://zebron.org/market/i1')).toBe(
      'https://wa.me/?text=Sofa%20%C2%B7%2020%20000%20FCFA%0Ahttps%3A%2F%2Fzebron.org%2Fmarket%2Fi1',
    );
  });

  it('says how long ago and when Renew opens', () => {
    expect(postedAgo(NOW - 30 * 1000, NOW)).toEqual({ key: 'Just now', n: 0 });
    expect(postedAgo(NOW - 5 * 60000, NOW)).toEqual({ key: '{n} min ago', n: 5 });
    expect(postedAgo(NOW - 3 * 3600000, NOW)).toEqual({ key: '{n} h ago', n: 3 });
    expect(postedAgo(NOW - DAY_MS, NOW).key).toBe('Yesterday');
    expect(postedAgo(NOW - 4 * DAY_MS, NOW)).toEqual({ key: '{n} days ago', n: 4 });
    expect(canRenew({ status: 'active', expiresAt: NOW + 3 * DAY_MS }, NOW)).toBe(true);
    expect(canRenew({ status: 'active', expiresAt: NOW + 20 * DAY_MS }, NOW)).toBe(false);
  });

  it('keeps at most 100 saved items, newest first', () => {
    expect(readSaved(['a', 'a', 3, 'b/c', 'b'])).toEqual(['a', 'b']);
    expect(toggleSaved(['a'], 'b')).toEqual(['b', 'a']);
    expect(toggleSaved(['a', 'b'], 'a')).toEqual(['b']);
    expect(toggleSaved(Array.from({ length: 100 }, (_, i) => `x${i}`), 'new')).toHaveLength(100);
  });

  it('fills a generic title from the category, never over the seller\'s own', () => {
    for (const c of MARKET_CATEGORIES) expect(MARKET_DEFAULT_TITLES[c.key], c.key).toBeTruthy();
    expect(titleForCategory('', 'phones')).toBe('Phone for sale');
    expect(titleForCategory('Phone for sale', 'books')).toBe('Books for sale');
    expect(titleForCategory('Samsung A14', 'phones')).toBe('Samsung A14');
    const fr = (t: string) => (t === 'Phone for sale' ? 'Téléphone à vendre' : t === 'Books for sale' ? 'Livres à vendre' : t);
    expect(titleForCategory('', 'phones', fr)).toBe('Téléphone à vendre');
    expect(titleForCategory('Téléphone à vendre', 'books', fr)).toBe('Livres à vendre');
    expect(titleForCategory('Old title', 'unknown')).toBe('Old title');
  });
});
