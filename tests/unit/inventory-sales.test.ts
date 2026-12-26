import { describe, expect, it } from 'vitest';

import {
  Bucket, StoredHours, StoredMonth, addEntry, bucketsOf, countedUpTo, daysOf, emptyHours, emptyMonth, entryOf, isDay, localTime, monthsOf, rangesOf, stepOf, yearBefore,
} from '../../functions/src/inventory/sales-core';

const ZONE = 'Africa/Douala';
const at = (day: string, hour: number, minute = 0) => new Date(Date.parse(`${day}T00:00:00+01:00`) + (hour * 60 + minute) * 60_000).toISOString();
const sale = (made: string, total: number, extra: Record<string, unknown> = {}) => ({
  register: 'C1', cashierId: 'u1', cashierName: 'Amina', clientCreatedAt: made, totals: { total }, payments: [{ method: 'cash', amount: total }],
  lines: [{ productId: 'rice', name: 'Riz', unit: 'unit', qty: 2, total }], ...extra,
});

/** Adds records as the server does, and answers what the page asks. */
function shop() {
  const months = new Map<string, StoredMonth>();
  const days = new Map<string, StoredHours>();
  const get = <T,>(map: Map<string, T>, key: string, empty: () => T) => map.get(key) ?? map.set(key, empty()).get(key)!;
  return {
    months, days,
    add(kind: Parameters<typeof entryOf>[0], data: Record<string, unknown>) {
      const entry = entryOf(kind, data, 0, ZONE);
      if (entry) addEntry(entry, get(months, entry.day.slice(0, 7), emptyMonth), entry.close ? emptyHours() : get(days, entry.day, emptyHours));
    },
    read: (from: string, to: string, hour: number | null = null, today = '2026-12-26') => bucketsOf({ from, to }, stepOf({ from, to }), hour, today, months, days.get(to)),
  };
}
const total = (buckets: Bucket[], figure = 3) => buckets.flatMap((bucket) => bucket.rows).reduce((sum, row) => sum + (row[figure] as number), 0);

describe('sales performance: periods', () => {
  const ranges = (period: Parameters<typeof rangesOf>[0], today: string, custom?: { from: string; to: string }) => rangesOf(period, today, 14, custom);

  it('compares today and the last days with the same number of days before', () => {
    expect(ranges('today', '2026-12-26')).toEqual({
      now: { from: '2026-12-26', to: '2026-12-26' }, prev: { from: '2026-12-25', to: '2026-12-25' }, year: { from: '2025-12-26', to: '2025-12-26' }, hour: 14,
    });
    expect(ranges('30', '2026-12-26')).toMatchObject({ now: { from: '2026-11-27' }, prev: { from: '2026-10-28', to: '2026-11-26' }, year: { from: '2025-11-27', to: '2025-12-26' } });
  });

  it('compares a month in progress with the same number of elapsed days', () => {
    expect(ranges('month', '2026-12-26')).toMatchObject({ now: { from: '2026-12-01' }, prev: { from: '2026-11-01', to: '2026-11-26' } });
    // 31 March has no 31st day to face it in February.
    expect(ranges('month', '2026-03-31')!.prev).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  });

  it('compares whole months, also of different lengths, without an hour', () => {
    const last = ranges('last', '2026-12-26')!;
    expect(last).toMatchObject({ now: { from: '2026-11-01', to: '2026-11-30' }, prev: { from: '2026-10-01', to: '2026-10-31' }, hour: null });
    expect([daysOf(last.now), daysOf(last.prev!)]).toEqual([30, 31]);
    expect(ranges('last', '2027-01-05')).toMatchObject({ now: { from: '2026-12-01', to: '2026-12-31' }, prev: { from: '2026-11-01', to: '2026-11-30' } });
  });

  it('compares a year with last year only', () => {
    expect(ranges('year', '2026-12-26')).toMatchObject({ prev: null, year: { from: '2025-01-01', to: '2025-12-26' } });
  });

  it('puts 29 February beside 28 February', () => {
    expect(yearBefore('2028-02-29')).toBe('2027-02-28');
    expect(yearBefore('2028-03-01')).toBe('2027-03-01');
  });

  it('refuses dates that cannot be used', () => {
    const ask = (from: string, to: string) => ranges('custom', '2026-12-26', { from, to });
    expect(ask('2026-12-01', '2026-12-24')).toMatchObject({ prev: { from: '2026-11-07', to: '2026-11-30' }, hour: null });
    expect(ask('2026-12-01', '2026-12-26')!.hour).toBe(14);
    for (const [from, to] of [['2026-12-24', '2026-12-01'], ['2026-12-01', '2026-12-27'], ['2025-12-01', '2026-12-26'], ['2026-02-31', '2026-03-02'], ['', '']]) expect(ask(from, to)).toBeNull();
    expect(isDay('2026-02-29')).toBe(false);
  });

  it('counts today up to the last full hour, five minutes after it', () => {
    const up = (time: string) => new Date(countedUpTo(Date.parse(time))).toISOString();
    expect(up('2026-12-26T14:04:59Z')).toBe('2026-12-26T13:00:00.000Z');
    expect(up('2026-12-26T14:05:00Z')).toBe('2026-12-26T14:00:00.000Z');
  });

  it('uses the shop\'s clock, also through a change of the clocks', () => {
    expect(localTime(Date.parse('2026-12-25T23:30:00Z'), ZONE)).toEqual({ day: '2026-12-26', hour: 0 });
    expect(localTime(Date.parse('2026-03-08T07:30:00Z'), 'America/New_York')).toEqual({ day: '2026-03-08', hour: 3 });
  });

  it('lists the months of a range', () => {
    expect(monthsOf({ from: '2026-01-31', to: '2026-03-01' })).toEqual(['2026-01', '2026-02', '2026-03']);
    expect(monthsOf({ from: '2025-12-30', to: '2026-01-02' })).toEqual(['2025-12', '2026-01']);
  });
});

describe('sales performance: figures', () => {
  it('adds a sale to the day it was made, by payment, whenever it arrives', () => {
    const test = shop();
    test.add('sales', sale(at('2026-12-26', 9), 1000));
    test.add('sales', sale(at('2026-12-20', 18), 3000, { payments: [{ method: 'cash', amount: 1000 }, { method: 'mtn', amount: 2000 }] }));
    expect(test.read('2026-12-20', '2026-12-25')).toEqual([{ key: '2026-12-20', rows: [['C1', 'u1', 1, 3000, 1000, 2000, 0, 0, 0, 0, 0, 0, 0]], closes: { C1: [0, 0, 1, 0] } }]);
    expect(test.months.get('2026-12')!.names).toEqual({ u1: 'Amina' });
  });

  it('stops both sides at the same hour while the day is not over', () => {
    const test = shop();
    for (const day of ['2026-12-25', '2026-12-26']) for (const hour of [9, 13, 14, 20]) test.add('sales', sale(at(day, hour, 59), 100));
    expect(total(test.read('2026-12-26', '2026-12-26', 14))).toBe(200);
    expect(total(test.read('2026-12-25', '2026-12-25', 14))).toBe(200);
    expect(test.read('2026-12-26', '2026-12-26', 14).map(({ key }) => key)).toEqual(['09', '13']);
    // Two days ending today: yesterday whole, today up to 14:00.
    expect(total(test.read('2026-12-25', '2026-12-26', 14))).toBe(600);
    // Just after midnight nothing of today is counted yet.
    expect(total(test.read('2026-12-26', '2026-12-26', 0))).toBe(0);
  });

  it('counts a refund on the day it was made and leaves the sale alone', () => {
    const test = shop();
    test.add('sales', sale(at('2026-12-20', 9), 1000));
    test.add('refunds', { register: 'C2', by: 'boss', byName: 'Paul', clientAt: at('2026-12-22', 10), total: 500, lines: [{ productId: 'rice', name: 'Riz', unit: 'unit', qty: 1, total: 500 }] });
    const [first, second] = test.read('2026-12-20', '2026-12-22');
    expect(first.rows[0].slice(0, 4)).toEqual(['C1', 'u1', 1, 1000]);
    expect(second.rows).toEqual([['C2', 'boss', 0, 0, 0, 0, 0, 1, 500, 0, 0, 0, 0]]);
    expect(second.closes).toEqual({});
    expect(test.days.get('2026-12-22')!.products['rice']).toEqual(['Riz', 'unit', 0, 0, 1, 500, null]);
  });

  it('counts cancelled sales and removed lines, not reprints', () => {
    const test = shop();
    for (const [type, value] of [['sale_cancelled', 700], ['line_removed', 200.4], ['qty_lowered', 100], ['reprint', undefined]] as const) {
      test.add('tillEvents', { type, register: 'C1', by: 'u1', byName: 'Amina', clientAt: at('2026-12-21', 11), value });
    }
    expect(test.read('2026-12-21', '2026-12-22')[0].rows).toEqual([['C1', 'u1', 0, 0, 0, 0, 0, 0, 0, 1, 700, 2, 300]]);
  });

  it('keeps missing and extra cash apart, and shows days not closed and sales after the close', () => {
    const test = shop();
    for (const day of ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-26']) test.add('sales', sale(at(day, 9), 1000));
    test.add('dayCloses', { day: '2026-12-20', register: 'C1', difference: -300, total: 1000 });
    test.add('dayCloses', { day: '2026-12-21', register: 'C1', difference: 200, total: 1000 });
    test.add('sales', sale(at('2026-12-21', 20), 450));
    // Today is not over: it is neither closed nor "not closed".
    const closes = test.read('2026-12-20', '2026-12-26', 14).map((bucket) => [bucket.key, bucket.closes['C1']]);
    expect(closes).toEqual([['2026-12-20', [300, 0, 0, 0]], ['2026-12-21', [0, 200, 0, 450]], ['2026-12-22', [0, 0, 1, 0]], ['2026-12-26', undefined]]);
    // A closed day looked at alone keeps its close beside its hours.
    expect(test.read('2026-12-21', '2026-12-21').map(({ key }) => key)).toEqual(['09', '20', 'close']);
  });

  it('puts long periods together by month', () => {
    const test = shop();
    for (const day of ['2026-10-01', '2026-10-31', '2026-12-26']) test.add('sales', sale(at(day, 9), 100));
    expect(test.read('2026-01-01', '2026-12-26', 14).map((bucket) => [bucket.key, total([bucket])])).toEqual([['2026-10', 200], ['2026-12', 100]]);
  });

  it('uses the time of arrival for a record without a readable time', () => {
    expect(entryOf('refunds', { clientAt: '', total: 5 }, Date.parse('2026-12-26T10:00:00Z'), ZONE)).toMatchObject({ day: '2026-12-26', hour: 11 });
    expect(entryOf('dayCloses', { day: 'x' }, 0, ZONE)).toBeNull();
  });
});
