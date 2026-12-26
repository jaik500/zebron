import { describe, expect, it } from 'vitest';

import * as core from '../../functions/src/inventory/stock-core';
import * as model from '../../src/app/features/inventory/stock/stock-model';

/** The stock pages: pure parts, and that their copies agree with the server's (ZEB-INV-ARC-001, phase 2). */
const product = (patch: Partial<model.StockProduct>): model.StockProduct => ({
  id: 'p1', storeId: 's1', itemId: '', name: 'Rice 5 kg', category: '', barcode: '', codes: [], unit: 'unit', stock: 0, min: 0, max: null, price: 0, cost: null, active: true, batches: [], ...patch,
});
const item = (patch: Partial<model.StockItem>): model.StockItem => ({
  id: 'i1', name: 'Rice 5 kg', sku: '', category: '', barcodes: [], internalCode: '', unit: 'unit', purchaseUnit: '', perPurchaseUnit: null, costPrice: null, tracksBatches: false, active: true, stocked: {}, ...patch,
});

describe('stock pages', () => {
  it('agree with the server on limits, reasons, batches and what is low', () => {
    expect(model.ADJUST_REASONS).toEqual(core.ADJUST_REASONS);
    expect(model.MAX_MOVE_LINES).toBe(core.MAX_MOVE_LINES);
    expect(model.MAX_LINK_LINES).toBe(core.MAX_LINK_LINES);
    expect(model.COUNT_PAGE_LINES).toBe(core.COUNT_PAGE_LINES);
    expect(model.EXPIRY_DAYS).toBe(core.EXPIRY_DAYS);
    const batches = [{ no: 'B', expiry: '2027-05-01', qty: 10 }, { no: 'A', expiry: '2027-01-01', qty: 10 }, { no: 'C', expiry: '', qty: 5 }];
    for (const stock of [0, 3, 12, 25, 40, -2]) expect(model.allocate(batches, stock)).toEqual(core.allocate(batches, stock));
    for (const [stock, min] of [[5, 5], [6, 5], [1, 0]]) expect(model.stockState({ stock, min }) === 'low').toBe(core.isLow(stock, min));
  });

  it('names: the person’s language, else the other; a name changed by an older till counts alone', () => {
    const both = item({ name: 'Riz', nameFr: 'Riz', nameEn: 'Rice' });
    expect([model.nameIn(both, 'fr'), model.nameIn(both, 'en'), model.otherName(both, 'fr')]).toEqual(['Riz', 'Rice', 'Rice']);
    for (const names of [{ name: 'Riz' }, { name: 'Riz', nameFr: 'Riz', nameEn: '' }, { name: 'Riz long', nameFr: 'Riz', nameEn: 'Rice' }, both]) {
      expect({ name: names.name, ...model.namesOf(names) }).toEqual(core.readNames(names));
      expect(model.nameIn(names, 'en')).not.toBe('');
    }
    expect(model.nameIn({ name: 'Riz long', nameFr: 'Riz', nameEn: 'Rice' }, 'en')).toBe('Riz long');
    // A product is proposed for the item with either of its names.
    expect(model.proposeLinks([product({ name: 'Rice' })], [both], 's1')[0]).toMatchObject({ itemId: 'i1', by: 'name' });
  });

  it('reads quantities typed with a comma or a point', () => {
    expect(model.readQuantity('1,5', 'kg')).toBe(1.5);
    expect(model.readQuantity('1 200', 'unit')).toBe(1200);
    expect(model.readQuantity('1.5', 'unit')).toBeNull();
    expect(model.readQuantity('0', 'unit')).toBeNull();
    expect(model.readQuantity('0', 'unit', true)).toBe(0);
    for (const text of ['', 'abc', '-3']) expect(model.readQuantity(text, 'kg', true)).toBeNull();
  });

  it('proposes links by barcode, then by name, each item once and in the same unit', () => {
    const items = [item({ id: 'i1', barcodes: ['617'] }), item({ id: 'i2', name: 'Sugar' }), item({ id: 'i3', name: 'Beans', unit: 'kg' }), item({ id: 'i4', name: 'Salt', stocked: { s1: 'x' } })];
    const products = [product({ id: 'a', name: 'Riz', barcode: '617' }), product({ id: 'b', name: 'SUGAR' }), product({ id: 'c', name: 'sugar ' }), product({ id: 'd', name: 'Beans' }), product({ id: 'e', name: 'Salt' }), product({ id: 'f', itemId: 'i9' })];
    expect(model.proposeLinks(products, items, 's1').map((row) => [row.product.id, row.itemId, row.by])).toEqual([['a', 'i1', 'barcode'], ['b', 'i2', 'name'], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  });
});

describe('counting on a phone', () => {
  const empty: model.CountDraft = { countId: 'c1', device: 'u1_abc', lines: [], unsent: [] };

  it('replaces an answer in place and marks its page to send', () => {
    let draft = model.answer(empty, { productId: 'a', counted: 3, at: 1 });
    draft = model.answer(draft, { productId: 'b', counted: 1, at: 2 });
    draft = model.answer(draft, { productId: 'a', counted: 5, at: 3 });
    expect(draft.lines).toEqual([{ productId: 'a', counted: 5, at: 3 }, { productId: 'b', counted: 1, at: 2 }]);
    expect(draft.unsent).toEqual([0]);
    expect(model.unsentLines(draft)).toBe(2);
  });

  it('starts a new page after 200 answers and sends only what changed', () => {
    let draft = empty;
    for (let index = 0; index < 201; index++) draft = model.answer(draft, { productId: `p${index}`, counted: 1, at: index });
    expect(draft.unsent).toEqual([0, 1]);
    expect(model.pageLines(draft, 1)).toHaveLength(1);
    draft = model.confirmPage(draft, 0, model.pageLines(draft, 0));
    expect(model.unsentLines(draft)).toBe(1);
  });

  it('keeps a page to send when it changed while it was being sent', () => {
    const before = model.answer(empty, { tag: 'DS-LAP-0001', at: 1 });
    const sent = model.pageLines(before, 0);
    const after = model.answer(before, { tag: 'DS-LAP-0002', at: 2 });
    expect(model.confirmPage(after, 0, sent).unsent).toEqual([0]);
    expect(model.confirmPage(before, 0, sent).unsent).toEqual([]);
  });

  it('survives being stored and read back, as when the browser is closed', () => {
    const draft = model.answer(empty, { productId: 'a', counted: 2.5, at: 9 });
    expect(JSON.parse(JSON.stringify(draft))).toEqual(draft);
  });
});
