import { describe, expect, it } from 'vitest';

import * as core from '../../functions/src/inventory/purchase-core';
import { orderPdf } from '../../src/app/features/inventory/purchasing/order-pdf';
import * as model from '../../src/app/features/inventory/purchasing/purchase-model';

describe('the web app and the functions agree', () => {
  it('on lists, limits and the standard rules', () => {
    for (const key of ['MAX_LINES', 'MAX_RULES', 'MAX_STEPS', 'MAX_EQUIPMENT', 'REQUEST_STATUSES', 'ORDER_STATUSES'] as const) expect(model[key], key).toEqual(core[key]);
    for (const currency of ['XAF', 'USD', 'EUR']) expect(model.defaultApprovals(currency)).toEqual(core.defaultApprovals(currency));
  });
  it('on sums', () => {
    for (const currency of ['XAF', 'USD']) {
      for (const [qty, price] of [[1.255, 1000], [3, 0.333], [2.5, 1999.99], [7, 45_000]]) expect(model.lineTotal(qty, price, currency)).toBe(core.lineTotal(qty, price, currency));
      expect(model.sumMoney([0.1, 0.2, 10.555], currency)).toBe(core.sumMoney([0.1, 0.2, 10.555], currency));
    }
  });
});

describe('what the pages work out', () => {
  it('reads prices typed in both languages', () => {
    expect(['45 000', '45\u202f000', '45,5', '45.5', 1200].map(model.readPrice)).toEqual([45_000, 45_000, 45.5, 45.5, 1200]);
    expect(['', '0', '-5', 'abc', null].map(model.readPrice)).toEqual([null, null, null, null, null]);
  });
  it('proposes the quantity that fills a low product up', () => {
    expect(model.quantityToOrder({ stock: 3, min: 5, max: 50 }, 24, 'unit')).toBe(2);
    expect(model.quantityToOrder({ stock: 3, min: 5, max: null }, null, 'unit')).toBe(7);
    expect(model.quantityToOrder({ stock: -2.5, min: 5, max: 10 }, null, 'kg')).toBe(12.5);
    expect(model.quantityToOrder({ stock: 0, min: 0, max: null }, null, 'unit')).toBe(1);
  });
  it('shows how a supplier delivers', () => {
    const stats = { orders: 5, onTime: 3, late: 1, lateDays: 4, leadDays: 20, short: 1 };
    expect(model.onTimePercent(stats)).toBe(75);
    expect(model.averageLead(stats)).toBe(5);
    expect(model.onTimePercent({ ...stats, onTime: 0, late: 0 })).toBeNull();
    expect(model.averageLead({ ...stats, orders: 1 })).toBeNull();
  });
});

describe('the PDF of an order', () => {
  const line = (over: Partial<model.OrderLine> = {}): model.OrderLine => ({ itemId: 'a', kind: 'stock', name: 'Riz parfumé', unit: 'unit', per: 24, perName: 'Sac', qty: 10, unitPrice: 45_000, total: 450_000, requestLine: 0, received: 0, ...over });
  const order = (over: Partial<model.PurchaseOrder> = {}): model.PurchaseOrder => ({
    id: 'po', number: 'PO-2027-0012', status: 'issued', supplierId: 's', supplier: { name: 'Grossiste SA', contact: 'Awa', phone: '+237 600', email: 'a@example.com', address: 'Bonabéri', niu: 'M01', paymentTerms: '30 jours' },
    storeId: 'shop', storeName: 'Akwa', storeAddress: 'Rue Joss', buyer: { name: 'Zebron Douala', address: 'Rue 1, Douala', niu: 'M99', rccm: 'RC1' }, lines: [line()], total: 1_450_000, approvedTotal: 1_450_000, currency: 'XAF',
    requestId: 'r', requestNumber: 'REQ-2027-0003', expectedAt: '2027-02-10', note: 'Prix TTC – livrer l’après-midi', issuedOn: '2027-01-05', issuedByName: 'M. Manager', completedOn: '', closedReason: '', closedByName: '', createdByName: 'M', createdAt: null, ...over,
  });
  /** The words of the PDF, as a reader shows them. */
  const words = async (value: model.PurchaseOrder, language: 'en' | 'fr') => {
    const raw = Buffer.from((await orderPdf(value, language, { color: '#007979', logo: null }, false)).output('arraybuffer')).toString('latin1');
    return [...raw.matchAll(/\(((?:[^()\\]|\\.)*)\) Tj/g)].map(([, text]) => text.replace(/\\(.)/g, '$1')).join('\n');
  };

  it('is complete in French', async () => {
    const text = await words(order(), 'fr');
    for (const part of ['BON DE COMMANDE', 'PO-2027-0012', '5 janvier 2027', 'Fournisseur', 'Grossiste SA', 'Livrer à', 'Attendu le: 10 février 2027', 'Riz parfumé', 'Sac x 24', '450 000 FCFA', '1 450 000 FCFA', '30 jours', "Prix TTC - livrer l'après-midi", 'Page 1 sur 1', 'NIU: M99', 'REQ-2027-0003']) expect(text).toContain(part);
    expect(text).not.toContain('ANNULÉ');
  });
  it('is complete in English', async () => {
    const text = await words(order({ status: 'cancelled' }), 'en');
    for (const part of ['PURCHASE ORDER', '5 January 2027', 'Deliver to', '450,000 FCFA', 'Unit price', 'Issued by M. Manager', 'CANCELLED', 'Page 1 of 1']) expect(text).toContain(part);
  });
  it('continues on more pages with the heading repeated', async () => {
    const text = await words(order({ lines: Array.from({ length: 50 }, (_, index) => line({ name: `Article ${index + 1}` })) }), 'en');
    expect(text).toContain('Article 50');
    expect(text).toMatch(/Page 2 of [23]/);
    expect(text.match(/Unit price/g)!.length).toBeGreaterThan(1);
  });
});
