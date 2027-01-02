import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  addressOf, afterStep, asideWith, closedWhy, goodOf, phoneOf, priceOrder, readOrder, readSettings, whyNotSold,
} from '../../functions/src/shop-orders/shop-core';
import { Hours, afterOpenMinutes, openState, readHours, shopClock } from '../../functions/src/shop-orders/shop-hours';

const DOUALA = 'Africa/Douala';
/** Douala is one hour ahead of UTC all year. 2 January 2027 is a Saturday. */
const at = (time: string, day = '2027-01-02') => Date.parse(`${day}T${time}:00+01:00`);
const week: Hours = [...Array.from({ length: 6 }, () => ({ from: '08:00', to: '20:00' })), null];

const id = (error: () => unknown): string => {
  try {
    error();
  } catch (caught) {
    return (caught as { id: string }).id;
  }
  return '';
};

describe('opening hours of a shop', () => {
  it('the page and the function use the same file', () => {
    const read = (path: string) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
    expect(read('src/app/features/shop-orders/shop-hours.ts')).toBe(read('functions/src/shop-orders/shop-hours.ts'));
  });

  it('are read on the shop’s clock', () => {
    expect(shopClock(at('08:05'), DOUALA)).toEqual({ day: 5, minute: 485 });
    expect(openState(week, DOUALA, at('08:00'))).toEqual({ open: true, closesAt: '20:00' });
    expect(openState(week, DOUALA, at('07:59'))).toMatchObject({ open: false, opensAt: '08:00', opensIn: 0 });
    expect(openState(week, DOUALA, at('20:00'))).toMatchObject({ open: false, opensIn: 2, opensDay: 0 });
    expect(openState(Array(7).fill(null), DOUALA, at('12:00'))).toEqual({ open: false });
  });

  it('give the shop 15 minutes of opening hours to answer', () => {
    expect(afterOpenMinutes(week, DOUALA, at('12:00'), 15)).toBe(at('12:15'));
    // Saturday 19:55: five minutes today, ten on Monday.
    expect(afterOpenMinutes(week, DOUALA, at('19:55'), 15)).toBe(at('08:10', '2027-01-04'));
    expect(afterOpenMinutes(week, DOUALA, at('19:45'), 15)).toBe(at('20:00'));
    expect(afterOpenMinutes(Array(7).fill(null), DOUALA, at('12:00'), 15)).toBe(at('12:15'));
  });

  it('are refused when a day ends before it starts', () => {
    expect(readHours(week)).toEqual(week);
    expect(readHours(week.slice(1))).toBeNull();
    expect(readHours([{ from: '20:00', to: '08:00' }, ...week.slice(1)])).toBeNull();
    expect(readHours([{ from: '8:00', to: '25:00' }, ...week.slice(1)])).toBeNull();
  });

  it('say why no order can be sent', () => {
    const shop = { receive: true, paused: false, hours: week };
    expect(closedWhy(shop, DOUALA, at('12:00'))).toBe('');
    expect(closedWhy({ ...shop, paused: true }, DOUALA, at('12:00'))).toBe('paused');
    expect(closedWhy(shop, DOUALA, at('21:00'))).toBe('closed');
    expect(closedWhy({ ...shop, receive: false }, DOUALA, at('12:00'))).toBe('off');
  });
});

describe('products shown to customers', () => {
  const rice = { name: 'Riz 5 kg', nameFr: 'Riz 5 kg', nameEn: 'Rice, 5 kg', price: 3500, unit: 'unit', stock: 2, active: true, photo: 'r1.webp' };

  it('say available or not, never how many', () => {
    const good = goodOf('rice', rice, 1);
    expect(good).toEqual({ i: 'rice', f: 'Riz 5 kg', e: 'Rice, 5 kg', p: 3500, a: 1, h: 'r1.webp' });
    expect(JSON.stringify(good)).not.toContain('stock');
    expect(goodOf('rice', rice, 2)?.a).toBe(0);
    expect(goodOf('rice', { ...rice, stock: -3 }, 0)?.a).toBe(0);
  });

  it('leave out what is not sold this way', () => {
    expect(whyNotSold({ ...rice, unit: 'kg' })).toBe('weight');
    expect(whyNotSold({ ...rice, active: false })).toBe('off');
    expect(whyNotSold({ ...rice, price: 0 })).toBe('price');
    for (const name of ['Bière 65 cl', 'Vin rouge', 'Cigarettes x20', 'Paracétamol 500 mg', 'WHISKY', 'Rhum blanc']) {
      expect(whyNotSold({ ...rice, name }), name).toBe('kind');
    }
    for (const name of ['Vinaigre de vin', 'Gingembre', 'Ginger beer', 'Devine', 'Verres à vin x6', 'Savon 400 g', 'Original', 'Aubergine']) {
      expect(whyNotSold({ ...rice, name, nameFr: '', nameEn: '' }), name).toBe('');
    }
  });
});

describe('the settings of a shop', () => {
  const settings = {
    receive: true, name: ' Kolaba  Market ', phone: '+237 6 00 00 00 00', city: 'Douala', district: 'Akwa', hours: week, pickup: true,
    areas: [{ name: 'Akwa', fee: 500, minimum: 2000 }], products: ['rice', 'rice', 'soap'], allowedGoods: true,
  };
  it('are cleaned', () => {
    expect(readSettings(settings)).toMatchObject({ name: 'Kolaba Market', phone: '+237600000000', products: ['rice', 'soap'], paused: false });
  });
  it.each([
    ['ZORD-SET-001', { name: ' ' }], ['ZORD-SET-002', { phone: '12' }], ['ZORD-SET-003', { city: '' }], ['ZORD-SET-004', { hours: Array(7).fill(null) }],
    ['ZORD-SET-005', { areas: [{ name: 'Akwa', fee: -1, minimum: 0 }] }], ['ZORD-SET-005', { areas: [{ name: 'Akwa', fee: 10.5, minimum: 0 }] }],
    ['ZORD-SET-006', { areas: [{ name: 'Akwa', fee: 1, minimum: 0 }, { name: 'akwa', fee: 2, minimum: 0 }] }], ['ZORD-SET-007', { pickup: false, areas: [] }],
    ['ZORD-SET-008', { products: Array.from({ length: 301 }, (_, index) => `p${index}`) }], ['ZORD-SET-009', { products: [] }], ['ZORD-SET-010', { allowedGoods: false }],
  ])('%s', (error, change) => {
    expect(id(() => readSettings({ ...settings, ...change }))).toBe(error);
  });
  it('give a plain address', () => {
    expect(addressOf('Kolaba Market')).toBe('kolaba-market');
    expect(addressOf('Épicerie Chez Tantine & Fils')).toBe('epicerie-chez-tantine-fils');
    expect(addressOf('**')).toBe('shop-online');
  });
});

describe('an order', () => {
  const shop = { pickup: true, areas: [{ name: 'Bonapriso', fee: 1000, minimum: 3000 }], products: ['rice', 'oil'] };
  const products = new Map<string, Record<string, unknown>>([
    ['rice', { name: 'Riz', price: 3500, stock: 3, unit: 'unit' }], ['oil', { name: 'Huile', price: 1300, stock: 10, unit: 'unit' }], ['hidden', { name: 'Clou', price: 10, stock: 9, unit: 'unit' }],
  ]);
  const typed = {
    lines: [{ productId: 'rice', qty: 1 }, { productId: 'oil', qty: 2 }], way: 'delivery', pay: 'cash', area: 'Bonapriso', landmark: 'Portail bleu', phone: '600000000', total: 7100, language: 'fr',
  };
  const price = (change: object = {}, aside = {}, catalogue = products) => priceOrder(readOrder({ ...typed, ...change }), shop, catalogue, aside);

  it('costs what the till says', () => {
    expect(price()).toMatchObject({ goods: 6100, fee: 1000, total: 7100 });
    expect(price({ way: 'pickup', total: 6100 })).toMatchObject({ fee: 0, total: 6100 });
  });
  it('is refused when a price changed, whatever the phone says', () => {
    expect(id(() => price({ total: 10 }))).toBe('ZORD-ORD-003');
    expect(id(() => price({}, {}, new Map([...products, ['rice', { name: 'Riz', price: 3600, stock: 3, unit: 'unit' }]])))).toBe('ZORD-ORD-003');
  });
  it('counts what other open orders set aside', () => {
    expect(id(() => price({}, { rice: 3 }))).toBe('ZORD-ORD-002');
    expect(price({}, { rice: 2 }).total).toBe(7100);
  });
  it('has only products the shop shows', () => {
    expect(id(() => price({ lines: [{ productId: 'hidden', qty: 1 }], way: 'pickup', total: 10 }))).toBe('ZORD-ORD-002');
  });
  it('needs a served district, its smallest order, a landmark and a number', () => {
    expect(id(() => price({ area: 'Deïdo' }))).toBe('ZORD-ORD-008');
    expect(id(() => price({ lines: [{ productId: 'oil', qty: 1 }], total: 2300 }))).toBe('ZORD-ORD-012');
    expect(id(() => price({ landmark: '' }))).toBe('ZORD-ORD-011');
    expect(id(() => price({ phone: 'abc' }))).toBe('ZORD-ORD-006');
    expect(id(() => price({ lines: [] }))).toBe('ZORD-ORD-009');
    expect(id(() => price({ lines: [{ productId: 'oil', qty: -1 }] }))).toBe('ZORD-ORD-009');
    expect(id(() => price({ lines: [{ productId: 'oil', qty: 51 }] }))).toBe('ZORD-ORD-010');
    expect(phoneOf('6 99 00 00 00')).toBe('699000000');
  });
  it('sets aside and gives back', () => {
    const lines = [{ productId: 'rice', qty: 2 }];
    expect(asideWith({ rice: 1 }, lines, 1)).toEqual({ rice: 3 });
    expect(asideWith({ rice: 2, oil: 1 }, lines, -1)).toEqual({ oil: 1 });
    expect(asideWith({}, lines, -1)).toEqual({});
  });
  it('moves only the way of the plan', () => {
    expect(afterStep('sent', 'delivery', 'accept')).toBe('accepted');
    expect(afterStep('accepted', 'delivery', 'accept')).toBeNull();
    expect(afterStep('ready', 'delivery', 'leave')).toBe('on_the_way');
    expect(afterStep('ready', 'pickup', 'leave')).toBeNull();
    expect(afterStep('ready', 'pickup', 'done')).toBe('picked_up');
    expect(afterStep('ready', 'delivery', 'done')).toBeNull();
    expect(afterStep('on_the_way', 'delivery', 'done')).toBe('delivered');
    expect(afterStep('sent', 'delivery', 'cancel')).toBeNull();
    expect(afterStep('on_the_way', 'delivery', 'cancel')).toBe('cancelled');
    for (const status of ['delivered', 'picked_up', 'refused', 'cancelled'] as const) expect(afterStep(status, 'delivery', 'cancel')).toBeNull();
  });
});
