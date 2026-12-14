import { describe, expect, it } from 'vitest';

import { checkItem, checkVehicle, itemWords } from '../../functions/src/market-items-policy';
import {
  MarketItem,
  NO_FILTERS,
  browseItems,
  makeOptions,
  readMarketItem,
  readVehicle,
  vehicleSummary,
} from '../../src/app/features/market/market.model';
import {
  alternatives,
  distanceWithin,
  rememberSearch,
  searchItems,
  suggestions,
  wordMatch,
} from '../../src/app/features/market/market-search';

const NOW = Date.UTC(2026, 11, 14, 12);

describe('Market search', () => {
  const item = (id: string, title: string, words: string[], over: Record<string, unknown> = {}): MarketItem =>
    readMarketItem(id, { title, category: 'phones', price: 1000, currency: 'XAF', country: 'CM', city: 'Douala', status: 'active', words, listedAt: 1, ...over });

  it('forgives small typos, not short words', () => {
    expect(distanceWithin('samsumg', 'samsung', 1)).toBe(1);
    expect(distanceWithin('smasung', 'samsung', 1)).toBe(1);
    expect(distanceWithin('abc', 'xyz', 1)).toBe(2);
    expect(wordMatch('samsumg', ['samsung', 'galaxy'])).toBe(1);
    expect(wordMatch('iphon', ['iphone'])).toBe(3);
    expect(wordMatch('ipd', ['ipad'])).toBe(0);
  });

  it('finds words that mean the same', () => {
    expect(alternatives('frigo')).toContain('refrigerateur');
    expect(wordMatch('frigo', ['refrigerateur', 'lg'])).toBe(2);
    expect(wordMatch('portable', ['telephone', 'tecno'])).toBe(2);
    expect(wordMatch('voiture', ['toyota', 'car'])).toBe(2);
  });

  it('keeps items with every word, else the closest', () => {
    const items = [
      item('a', 'Samsung Galaxy A14', ['samsung', 'galaxy', 'a14', 'phones']),
      item('b', 'iPhone 12 Pro', ['iphone', '12', 'pro', 'phones']),
    ];
    expect(searchItems(items, 'samsung a14').items.map((i) => i.item.id)).toEqual(['a']);
    const close = searchItems(items, 'samsung a52');
    expect(close.exact).toBe(false);
    expect(close.items.map((i) => i.item.id)).toEqual(['a']);
    expect(searchItems(items, '').items.length).toBe(2);
  });

  it('suggests recent searches, categories and title phrases', () => {
    const items = [
      item('a', 'iPhone 12 Pro Max 256GB', ['iphone', '12', 'pro', 'max']),
      item('b', 'iPhone 12 Pro', ['iphone', '12', 'pro']),
      item('c', 'iPhone 11', ['iphone', '11']),
    ];
    const categories = [{ key: 'phones', label: 'Phones', words: 'phones telephone' }];
    const list = suggestions(items, 'iph', ['iphone 13'], categories);
    expect(list[0]).toEqual({ text: 'iphone 13', kind: 'recent' });
    expect(list.find((s) => s.kind === 'search')).toEqual({ text: 'iPhone 12 Pro', kind: 'search', count: 2 });
    expect(suggestions(items, 'tele', [], categories)[0]).toMatchObject({ kind: 'category', category: 'phones' });
    expect(suggestions(items, '', ['a', 'b'], categories).map((s) => s.text)).toEqual(['a', 'b']);
  });

  it('remembers searches, newest first, no repeats', () => {
    expect(rememberSearch(['Frigo'], ' frigo ')).toEqual(['frigo']);
    expect(rememberSearch(['a1', 'b2'], 'x')).toEqual(['a1', 'b2']);
    expect(rememberSearch(['1a', '2a', '3a', '4a', '5a', '6a'], 'new')).toHaveLength(6);
  });

  it('sorts by best match and by price', () => {
    const items = [
      item('a', 'Phone case Samsung', ['phone', 'case', 'samsung'], { price: 2000, listedAt: 9 }),
      item('b', 'Samsung A14', ['samsung', 'a14'], { price: 60000, listedAt: 1 }),
      item('c', 'Chair', ['chair'], { price: 0, negotiable: true, listedAt: 5 }),
    ];
    expect(browseItems(items, { ...NO_FILTERS, text: 'samsung a14' }).items.map((i) => i.id)).toEqual(['b']);
    expect(browseItems(items, { ...NO_FILTERS, sort: 'price-asc' }).items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(browseItems(items, { ...NO_FILTERS, sort: 'price-desc' }).items.map((i) => i.id)).toEqual(['b', 'a', 'c']);
    expect(browseItems(items, { ...NO_FILTERS, sort: 'newest' }).items.map((i) => i.id)).toEqual(['a', 'c', 'b']);
  });
});

describe('Market vehicles', () => {
  const vehicle = { type: 'car', make: ' Toyota ', model: 'Corolla', year: 2012, mileage: '145000', fuel: 'diesel', transmission: 'automatic', origin: 'imported', customsCleared: true, papersInName: 'x' };

  it('checks vehicle details', () => {
    const checked = checkVehicle(vehicle, NOW);
    expect(checked).toEqual({
      ok: true,
      value: { type: 'car', make: 'Toyota', model: 'Corolla', year: 2012, mileage: 145000, fuel: 'diesel', transmission: 'automatic', origin: 'imported', customsCleared: true, papersInName: null },
    });
    expect(checkVehicle({ ...vehicle, type: 'boat' }, NOW).ok).toBe(false);
    expect(checkVehicle({ ...vehicle, make: '' }, NOW).ok).toBe(false);
    expect(checkVehicle({ ...vehicle, year: 2028 }, NOW).ok).toBe(false);
    expect(checkVehicle({ ...vehicle, mileage: -1 }, NOW).ok).toBe(false);
    expect(checkVehicle({ ...vehicle, mileage: '' }, NOW)).toMatchObject({ ok: true, value: { mileage: null } });
  });

  it('needs vehicle details only for Vehicles, and makes them searchable', () => {
    const base = { title: 'Toyota Corolla 2012', category: 'vehicles', price: 4500000, currency: 'XAF', condition: 'used', country: 'CM', city: 'Douala', description: 'Climatisation, jantes alliage' };
    expect(checkItem(base, NOW).ok).toBe(false);
    const checked = checkItem({ ...base, vehicle }, NOW);
    expect(checked.ok).toBe(true);
    if (!checked.ok) return;
    expect(checked.value.vehicle?.make).toBe('Toyota');
    expect(checked.value.words).toEqual(expect.arrayContaining(['corolla', '2012', 'voiture', 'diesel', 'automatique', 'climatisation', 'jantes']));
    const phone = checkItem({ ...base, category: 'phones', vehicle }, NOW);
    expect(phone.ok && phone.value.vehicle).toBe(null);
    expect(itemWords({ title: 'x', category: 'phones', city: 'Douala', neighbourhood: '', description: 'a '.repeat(500) })).not.toContain('a');
  });

  it('reads, summarises and filters vehicles', () => {
    const v = readVehicle({ type: 'car', make: 'Toyota', model: 'Corolla', year: 2012, mileage: 145000, fuel: 'diesel', transmission: 'automatic', customsCleared: true });
    expect(v).toMatchObject({ make: 'Toyota', origin: '', papersInName: null });
    expect(readVehicle({ type: 'car', make: '', year: 2012 })).toBeNull();
    expect(vehicleSummary(v, 'en').map((p) => p.text)).toEqual(['2012', '145,000 km', 'Diesel', 'Automatic']);

    const car = (id: string, vehicleData: Record<string, unknown>) =>
      readMarketItem(id, { title: id, category: 'vehicles', price: 1, currency: 'XAF', country: 'CM', city: 'Douala', status: 'active', words: [id], listedAt: 1, vehicle: vehicleData });
    const items = [
      car('old', { type: 'car', make: 'Toyota', year: 2005, mileage: 300000, fuel: 'petrol', customsCleared: false }),
      car('new', { type: 'suv', make: 'toyota', year: 2016, mileage: 90000, fuel: 'diesel', customsCleared: true }),
      car('kia', { type: 'car', make: 'Kia', year: 2015, mileage: null, fuel: 'petrol' }),
    ];
    expect(makeOptions(items)).toEqual(['Toyota', 'Kia']);
    const ids = (filters: Partial<typeof NO_FILTERS>) => browseItems(items, { ...NO_FILTERS, ...filters }).items.map((i) => i.id).sort();
    expect(ids({ make: 'TOYOTA' })).toEqual(['new', 'old']);
    expect(ids({ yearMin: 2010 })).toEqual(['kia', 'new']);
    expect(ids({ mileageMax: 100000 })).toEqual(['new']);
    expect(ids({ fuel: 'petrol', customsCleared: true })).toEqual([]);
    expect(ids({ customsCleared: true })).toEqual(['new']);
  });
});
