import { describe, expect, it } from 'vitest';

import { InventoryError } from '../../functions/src/inventory/inventory-core';
import * as core from '../../functions/src/inventory/stock-core';

const refusal = (work: () => unknown): string => {
  try {
    work();
  } catch (error) {
    return (error as InventoryError).id;
  }
  return 'allowed';
};
const batch = (no: string, expiry: string, qty: number) => ({ no, expiry, qty });

describe('quantities', () => {
  it('are whole for units and to the gram for kilograms', () => {
    expect(core.checkQty(3, 'unit', 'Riz')).toBe(3);
    expect(core.checkQty('1.2504', 'kg', 'Tomates')).toBe(1.25);
    for (const [value, unit] of [[1.5, 'unit'], [0, 'unit'], [-1, 'kg'], ['', 'kg'], ['abc', 'unit'], [0.0001, 'kg'], [Infinity, 'kg'], [null, 'unit']] as const) {
      expect(refusal(() => core.checkQty(value, unit, 'Riz'))).toBe('ZINV-STK-004');
    }
    expect(core.round3(0.1 + 0.2)).toBe(0.3);
  });
  it('adjusted lines carry their sign, damaged ones take away', () => {
    expect(core.moveChange('adjusted', -2, 'unit', 'Riz')).toBe(-2);
    expect(core.moveChange('adjusted', '4', 'unit', 'Riz')).toBe(4);
    expect(core.moveChange('damaged', 2, 'unit', 'Riz')).toBe(-2);
    expect(refusal(() => core.moveChange('damaged', -2, 'unit', 'Riz'))).toBe('ZINV-STK-004');
    expect(refusal(() => core.moveChange('adjusted', 0, 'unit', 'Riz'))).toBe('ZINV-STK-004');
  });
  it('only a till takes stock below zero', () => {
    expect(refusal(() => core.refuseBelowZero(3, -4, 'Riz'))).toBe('ZINV-STK-003');
    expect(refusal(() => core.refuseBelowZero(3, -3, 'Riz'))).toBe('allowed');
    // Stock already below zero can be corrected upwards.
    expect(refusal(() => core.refuseBelowZero(-3, 2, 'Riz'))).toBe('allowed');
  });
});

describe('low stock', () => {
  it('signals only when the minimum is crossed', () => {
    const at = (stock: number, min = 5) => ({ stock, min });
    expect(core.signalChange(at(6), at(5))).toBe('open');
    expect(core.signalChange(at(5), at(3))).toBe('');
    expect(core.signalChange(at(3), at(20))).toBe('close');
    expect(core.signalChange(at(8, 5), at(8, 10))).toBe('open');
  });
});

describe('average cost', () => {
  it('moves with each delivery and ignores stock below zero', () => {
    expect(core.averageCost(10, 100, 10, 200)).toBe(150);
    expect(core.averageCost(0, 100, 10, 200)).toBe(200);
    expect(core.averageCost(-5, 100, 10, 200)).toBe(200);
    expect(core.averageCost(10, null, 5, 120)).toBe(120);
    expect(core.averageCost(10, 100, 5, null)).toBe(100);
  });
});

describe('first expiry, first out', () => {
  const batches = [batch('A', '2027-01-10', 10), batch('B', '2027-03-01', 20), batch('C', '', 5)];

  it('the stock left belongs to the batches that expire last', () => {
    expect(core.allocate(batches, 35)).toEqual(batches);
    expect(core.allocate(batches, 27)).toEqual([batch('A', '2027-01-10', 2), batch('B', '2027-03-01', 20), batch('C', '', 5)]);
    expect(core.allocate(batches, 12)).toEqual([batch('B', '2027-03-01', 7), batch('C', '', 5)]);
    expect(core.allocate(batches, 0)).toEqual([]);
    expect(core.allocate(batches, -4)).toEqual([]);
  });
  it('stock without a batch leaves first, then the first to expire', () => {
    expect(core.takeFirst(batches, 40, 5)).toEqual([]);
    expect(core.takeFirst(batches, 40, 17)).toEqual([batch('A', '2027-01-10', 10), batch('B', '2027-03-01', 2)]);
    // After sales: 8 of A were sold.
    expect(core.takeFirst(batches, 27, 3)).toEqual([batch('A', '2027-01-10', 2), batch('B', '2027-03-01', 1)]);
  });
  it('joins the same batch, takes from a named one, and has a limit', () => {
    expect(core.addBatch([batch('A', '2027-01-10', 2)], batch('A', '2027-01-10', 3), 'Lait')).toEqual([batch('A', '2027-01-10', 5)]);
    expect(core.takeFromBatch(batches, { no: 'A', expiry: '2027-01-10' }, 10, 'Lait')).toEqual(batches.slice(1));
    expect(refusal(() => core.takeFromBatch(batches, { no: 'A', expiry: '2027-01-10' }, 11, 'Lait'))).toBe('ZINV-STK-005');
    expect(refusal(() => core.takeFromBatch(batches, { no: 'Z', expiry: '' }, 1, 'Lait'))).toBe('ZINV-STK-005');
    const full = Array.from({ length: core.MAX_BATCHES }, (_, index) => batch(`B${index}`, '', 1));
    expect(refusal(() => core.addBatch(full, batch('X', '', 1), 'Lait'))).toBe('ZINV-STK-006');
  });
  it('a transfer that arrives short loses the batch that expires last', () => {
    expect(core.arrivedBatches([batch('A', '2027-01-10', 2), batch('B', '2027-03-01', 4)], 3)).toEqual([batch('A', '2027-01-10', 2), batch('B', '2027-03-01', 1)]);
  });
  it('lists what expires within 30 days or has expired, only while it is in stock', () => {
    expect(core.expiring(batches, 35, '2026-12-23').map((item) => item.no)).toEqual(['A']);
    expect(core.expiring(batches, 35, '2027-02-15').map((item) => item.no)).toEqual(['A', 'B']);
    expect(core.expiring(batches, 25, '2026-12-23')).toEqual([]);
    expect(core.addDays('2026-12-23', 30)).toBe('2027-01-22');
  });
});

describe('counts', () => {
  const page = (device: string, lines: object[], byName = device) => ({ device, byName, lines: lines as Record<string, unknown>[] });

  it('keeps the last answer of a phone and adds up several phones', () => {
    const merged = core.mergeCount([
      page('ama', [{ productId: 'rice', counted: 5, at: 100 }, { productId: 'rice', counted: 7, at: 200 }]),
      page('ben', [{ productId: 'rice', counted: 10, at: 300 }, { productId: 'oil', counted: 2, at: 250 }]),
    ], {}, 1000);
    expect(merged).toEqual([
      { productId: 'rice', counted: 17, at: 300, people: [{ name: 'ama', counted: 7 }, { name: 'ben', counted: 10 }] },
      { productId: 'oil', counted: 2, at: 250, people: [{ name: 'ben', counted: 2 }] },
    ]);
  });
  it('leaves out answers from before a recount, and broken lines', () => {
    const lines = [{ productId: 'rice', counted: 5, at: 100 }, { productId: 'oil', counted: 5, at: 100 }, { productId: 'x', counted: -1, at: 1 }, { productId: 'y', counted: 'z', at: 1 }, { counted: 1, at: 1 }, null as never];
    expect(core.mergeCount([page('ama', lines)], { rice: 150 }, 1000).map((line) => line.productId)).toEqual(['oil']);
  });
  it('a phone whose clock is ahead does not count in the future', () => {
    expect(core.mergeCount([page('ama', [{ productId: 'rice', counted: 5, at: 5000 }])], {}, 1000)[0].at).toBe(1000);
  });

  /** 20 in the books at 9:00; the shelf really holds 18 (2 stolen). */
  const at = { opened: 900, counted: 1000, now: 2000 };
  const count = (movements: core.Happened[], counted: number) => {
    const stockNow = 20 + movements.reduce((sum, item) => sum + item.change, 0);
    const lines = [{ productId: 'rice', counted, at: at.counted, people: [] }];
    return core.countDifferences(lines, new Map([['rice', stockNow]]), movements, new Map())[0].diff;
  };
  it('is not disturbed by sales before, during and after the counting', () => {
    const sale = (change: number, when: number) => ({ productId: 'rice', change, at: when });
    expect(count([], 18)).toBe(-2);
    // 3 sold before the shelf was counted (15 on it), 4 after.
    expect(count([sale(-3, 950), sale(-4, 1100)], 15)).toBe(-2);
    expect(count([sale(-3, 950), sale(-4, 1100), sale(50, 1500)], 15)).toBe(-2);
  });
  it('an offline till: the sale counts from when it was made, not when it arrived', () => {
    const late = { productId: 'rice', change: -3, at: core.happenedAt({ at: 1800, soldAt: 950 }) };
    expect(late.at).toBe(950);
    expect(count([late], 15)).toBe(-2);
    // A till's clock that is ahead cannot put a sale after its arrival.
    expect(core.happenedAt({ at: 1800, soldAt: 9000 })).toBe(1800);
    expect(core.happenedAt({ at: 1800, soldAt: null, countedAt: 1000 })).toBe(1000);
  });
  it('a product corrected by a later count is left out', () => {
    const lines = [{ productId: 'rice', counted: 18, at: 1000, people: [] }];
    expect(core.countDifferences(lines, new Map([['rice', 20]]), [], new Map([['rice', 1500]]))).toEqual([]);
    expect(core.countDifferences(lines, new Map(), [], new Map())).toEqual([]);
  });
});

describe('verification by scan', () => {
  it('finds what is there, what is missing and what belongs elsewhere', () => {
    const expected = ['A', 'B', 'C'].map((tag) => ({ ciId: tag.toLowerCase(), tag, name: tag }));
    const result = core.verifyResult(expected, ['A', 'C', 'C', 'X']);
    expect(result.found.map((item) => item.tag)).toEqual(['A', 'C']);
    expect(result.missing.map((item) => item.tag)).toEqual(['B']);
    expect(result.others).toEqual(['X']);
  });
});

describe('refunds', () => {
  const sale = {
    totals: { vatRate: 19.25 },
    lines: [
      { productId: 'oil', name: 'Huile', unit: 'unit', qty: 3, unitPrice: 1000, total: 3000, taxable: true },
      { productId: 'tom', name: 'Tomates', unit: 'kg', qty: 1.255, unitPrice: 800, total: 1004, taxable: false },
    ],
  };
  it('gives back part of a line, with the tax in it', () => {
    const plan = core.planRefund(sale, [], [{ index: 0, qty: 2 }]);
    expect(plan).toMatchObject({ total: 2000, taxable: 2000, vat: 323 });
    expect(plan.lines[0]).toMatchObject({ productId: 'oil', qty: 2, restock: true });
  });
  it('never more than was sold, over all refunds, and the last part takes the francs left', () => {
    const first = core.planRefund(sale, [], [{ index: 1, qty: 1, restock: false }]);
    expect(first.lines[0]).toMatchObject({ total: 800, restock: false });
    expect(core.planRefund(sale, [first as never], [{ index: 1, qty: 0.255 }]).total).toBe(204);
    expect(refusal(() => core.planRefund(sale, [first as never], [{ index: 1, qty: 0.3 }]))).toBe('ZINV-RFD-001');
    expect(refusal(() => core.planRefund(sale, [], [{ index: 0, qty: 4 }]))).toBe('ZINV-RFD-001');
  });
  it('refuses lines that are not on the receipt, twice the same, or none', () => {
    for (const lines of [[{ index: 5, qty: 1 }], [{ index: 0, qty: 1 }, { index: 0, qty: 1 }], [], null]) {
      expect(refusal(() => core.planRefund(sale, [], lines))).toBe('ZINV-RFD-002');
    }
  });
});
