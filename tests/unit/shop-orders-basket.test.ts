import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { FRENCH } from '../../src/app/core/i18n/fr';
import { emptyBasket, isOld, linesOf, readBasket, searchGoods, sumOf, withQuantity } from '../../src/app/features/shop-orders/shop-basket';
import { Good, REASON_LABEL, STATUS_LABEL, WEEKDAYS, money, newOrderId } from '../../src/app/features/shop-orders/shop-model';
import { registerShop } from '../../src/server/shop';

const good = (i: string, p: number, a: 0 | 1 = 1, more: Partial<Good> = {}): Good => ({ i, f: `Produit ${i}`, e: `Product ${i}`, p, a, ...more });

describe('the basket on the phone', () => {
  it('keeps its order ID while products change', () => {
    const basket = emptyBasket();
    expect(basket.orderId).toMatch(/^[A-Za-z0-9]{24}$/);
    const next = withQuantity(withQuantity(basket, 'rice', 2), 'oil', 1);
    expect(next).toMatchObject({ orderId: basket.orderId, lines: { rice: 2, oil: 1 } });
    expect(withQuantity(next, 'rice', 0).lines).toEqual({ oil: 1 });
    expect(newOrderId()).not.toBe(newOrderId());
  });

  it('stops at 50 of a product and 30 products', () => {
    let basket = withQuantity(emptyBasket(), 'rice', 80);
    expect(basket.lines['rice']).toBe(50);
    for (let count = 0; count < 40; count++) basket = withQuantity(basket, `p${count}`, 1);
    expect(Object.keys(basket.lines)).toHaveLength(30);
  });

  it('reads back what it saved, and starts again from anything else', () => {
    const basket = { ...withQuantity(emptyBasket(), 'rice', 2), sent: 'x' };
    expect(readBasket(JSON.stringify(basket))).toEqual(basket);
    for (const broken of [null, '', '{', '{"orderId":"1"}', '[]', 'null']) expect(readBasket(broken).lines, String(broken)).toEqual({});
    expect(readBasket(JSON.stringify({ ...basket, lines: { rice: -1, oil: 1.5, salt: 3 } })).lines).toEqual({ salt: 3 });
  });

  it('counts with the shop’s prices and leaves out what is gone', () => {
    const basket = { orderId: newOrderId(), lines: { rice: 2, oil: 1, old: 1 } };
    const parts = linesOf(basket, [good('rice', 3500), good('oil', 1200, 0)]);
    expect(parts.lines.map((line) => line.total)).toEqual([7000]);
    expect(parts.gone.map((line) => line.good.i)).toEqual(['oil']);
    expect(parts.missing).toEqual(['old']);
    expect(sumOf(parts.lines, { name: 'Akwa', fee: 500, minimum: 10_000 })).toEqual({ goods: 7000, fee: 500, total: 7500, short: 3000 });
    expect(sumOf(parts.lines, null)).toEqual({ goods: 7000, fee: 0, total: 7000, short: 0 });
  });

  it('finds products without accents, in both languages', () => {
    const goods = [good('a', 1, 1, { f: 'Pâtes', e: 'Pasta', c: 'Food' }), good('b', 1, 1, { f: 'Savon', e: 'Soap' })];
    expect(searchGoods(goods, 'pates').map((entry) => entry.i)).toEqual(['a']);
    expect(searchGoods(goods, 'SOAP').map((entry) => entry.i)).toEqual(['b']);
    expect(searchGoods(goods, '', 'Food').map((entry) => entry.i)).toEqual(['a']);
    expect(money(1_234_500, 'en')).toBe('1,234,500\u00a0FCFA');
    expect(money(7100, 'fr')).toBe('7\u00a0100\u00a0FCFA');
    expect(isOld({ copiedAt: 0 }, 301_000)).toBe(true);
  });
});

describe('French of shop orders', () => {
  it('has every refusal of the function, and every label chosen by code', () => {
    const folder = 'functions/src/shop-orders';
    const code = readdirSync(folder).map((file) => readFileSync(`${folder}/${file}`, 'utf8')).join('\n');
    const refusals = [...code.matchAll(/(?:new ShopError|wrong)\("ZORD-[A-Z]+-\d{3}",\s*"([^"]+)"/g)].map((match) => match[1]);
    expect(refusals.length).toBeGreaterThan(35);
    const more = ['The shop is closed now. Send your order when it is open.', 'The shop takes no orders at the moment. Try again later, or call it.'];
    for (const sentence of more) expect(code).toContain(sentence);
    const all = [...refusals, ...more, ...Object.values(REASON_LABEL), ...Object.values(STATUS_LABEL), ...WEEKDAYS];
    expect(all.filter((sentence) => !FRENCH[sentence])).toEqual([]);
  });

  it('gives every refusal its own ID in the error catalogue', () => {
    const folder = 'functions/src/shop-orders';
    const code = readdirSync(folder).map((file) => readFileSync(`${folder}/${file}`, 'utf8')).join('\n');
    const catalogue = readFileSync('docs/library/01-platform/ZEB-PLT-ERR-001-platform-error-catalogue.md', 'utf8');
    const ids = new Set([...code.matchAll(/"(ZORD-[A-Z]+-\d{3})"/g)].map((match) => match[1]));
    expect([...ids].filter((id) => !catalogue.includes(id))).toEqual([]);
  });
});

describe('/api/shop', () => {
  const PAGE = { receive: true, name: 'Kolaba Market', phone: '+237670000000', goods: JSON.stringify([good('rice', 3500)]), stocks: '{"rice":7}', products: ['rice'], savedBy: 'manager', copiedAt: 1 };
  const ask = async (open: boolean, documents: Record<string, Record<string, unknown>>, address = 'kolaba-market', times = 1) => {
    let reads = 0;
    const snapshot = (path: string) => (reads++, { data: () => documents[path], get: (field: string) => documents[path]?.[field] });
    const database = () => ({ doc: (path: string) => ({ path, get: async () => snapshot(path) }), getAll: async (...refs: { path: string }[]) => refs.map((ref) => snapshot(ref.path)) });
    let handler: (req: unknown, res: unknown) => Promise<void> = async () => undefined;
    registerShop({ get: (_path: string, run: typeof handler) => (handler = run) } as never, database as never, open);
    const answer = { status: 200, body: {} as Record<string, unknown> };
    const res = { setHeader: () => undefined, status: (status: number) => ((answer.status = status), res), json: (body: Record<string, unknown>) => (answer.body = body) };
    for (let count = 0; count < times; count++) await handler({ params: { address } }, res);
    return { ...answer, reads };
  };
  const documents = (tenant: Record<string, unknown> = {}, page: Record<string, unknown> = {}) => ({
    'shopPages/kolaba-market': { organizationId: 'org', storeId: 'store' },
    'tenants/org': { active: true, shopOrders: true, ...tenant },
    'tenants/org/stores/store/online/page': { ...PAGE, ...page },
  });

  it('shows the products and nothing of the stock or the staff', async () => {
    const { status, body, reads } = await ask(true, documents(), 'kolaba-market', 5);
    expect(status).toBe(200);
    expect(body['goods']).toEqual([good('rice', 3500)]);
    for (const secret of ['stocks', 'products', 'savedBy']) expect(body).not.toHaveProperty(secret);
    // Five visitors within a minute: one reading of three documents.
    expect(reads).toBe(3);
  });

  it('knows no shop that is off, and reads nothing on zebron.org', async () => {
    expect((await ask(true, documents({ shopOrders: false }))).status).toBe(404);
    expect((await ask(true, documents({ active: false }))).status).toBe(404);
    expect((await ask(true, documents({}, { receive: false }))).status).toBe(404);
    expect((await ask(true, {}, '../tenants')).status).toBe(404);
    expect(await ask(false, documents())).toMatchObject({ status: 404, reads: 0 });
  });
});

describe('dark mode', () => {
  it('no page style uses a color that stays the same in dark mode', () => {
    // Dark mode changes --text-color-*, --background-color-* and --border-color-*; the plain --color-* is only the value for light.
    const folder = 'src/app/features/shop-orders';
    const pages = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.component.ts'));
    expect(pages.length).toBeGreaterThan(5);
    for (const page of pages) {
      const source = readFileSync(`${folder}/${page}`, 'utf8');
      expect(source.match(/[:\w] var\(--color-(?:navy|white|slate-\d+)\)/g), page).toBeNull();
    }
  });
});
