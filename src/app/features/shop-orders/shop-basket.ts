import type { Area, Good, Shop } from './shop-model';
import { newOrderId } from './shop-model';

/**
 * A customer's basket, kept on their phone for each shop: the products, and
 * the ID the order will have. The ID changes only when an order is known to
 * have arrived, so sending again after a lost connection never orders twice.
 * Pure functions (tests/unit/shop-orders-basket.test.ts).
 */
export interface Basket {
  orderId: string;
  lines: Record<string, number>;
  /** What was in the order the first time it was sent, while nobody knows whether it arrived. */
  sent?: string;
}

/** The same limits as the function (shop-core.ts). */
export const MAX_LINES = 30;
export const MAX_QUANTITY = 50;

export const basketKey = (address: string): string => `zebron.basket.${address}`;
export const emptyBasket = (): Basket => ({ orderId: newOrderId(), lines: {} });

/** A saved basket made safe. */
export function readBasket(saved: string | null): Basket {
  try {
    const value = JSON.parse(saved ?? '') as Partial<Basket>;
    if (typeof value.orderId !== 'string' || !/^[A-Za-z0-9]{20,40}$/.test(value.orderId)) return emptyBasket();
    const lines = Object.fromEntries(Object.entries(value.lines ?? {}).filter(([, qty]) => Number.isInteger(qty) && qty > 0 && qty <= MAX_QUANTITY).slice(0, MAX_LINES));
    return { orderId: value.orderId, lines, ...(typeof value.sent === 'string' ? { sent: value.sent } : {}) };
  } catch {
    return emptyBasket();
  }
}

export function withQuantity(basket: Basket, productId: string, qty: number): Basket {
  const lines = { ...basket.lines };
  if (qty <= 0) delete lines[productId];
  else if (productId in lines || Object.keys(lines).length < MAX_LINES) lines[productId] = Math.min(qty, MAX_QUANTITY);
  return { ...basket, lines };
}

export interface BasketLine {
  good: Good;
  qty: number;
  total: number;
}

/** The lines as the page shows them: with today's price, and apart those that cannot be ordered now. */
export function linesOf(basket: Basket, goods: readonly Good[]): { lines: BasketLine[]; gone: BasketLine[]; missing: string[] } {
  const byId = new Map(goods.map((good) => [good.i, good]));
  const all = Object.entries(basket.lines).map(([id, qty]) => ({ id, good: byId.get(id), qty }));
  const known = all.flatMap(({ good, qty }) => (good ? [{ good, qty, total: good.p * qty }] : []));
  return { lines: known.filter(({ good }) => good.a), gone: known.filter(({ good }) => !good.a), missing: all.filter(({ good }) => !good).map(({ id }) => id) };
}

export interface Sum {
  goods: number;
  fee: number;
  total: number;
  /** What is missing to reach the smallest order of the district. */
  short: number;
}

export function sumOf(lines: readonly BasketLine[], area: Area | null): Sum {
  const goods = lines.reduce((sum, line) => sum + line.total, 0);
  return { goods, fee: area?.fee ?? 0, total: goods + (area?.fee ?? 0), short: Math.max(0, (area?.minimum ?? 0) - goods) };
}

/** Words typed in the search box, without accents, in either language. */
export function searchGoods(goods: readonly Good[], typed: string, category = ''): Good[] {
  const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const words = plain(typed).split(/\s+/).filter(Boolean);
  return goods.filter((good) => (!category || good.c === category) && words.every((word) => plain(`${good.f} ${good.e}`).includes(word)));
}

export const categoriesOf = (goods: readonly Good[]): string[] => [...new Set(goods.flatMap((good) => (good.c ? [good.c] : [])))].sort((a, b) => a.localeCompare(b));

/** The copy is old enough to ask for today's prices. */
export const isOld = (shop: Pick<Shop, 'copiedAt'>, now = Date.now()): boolean => now - shop.copiedAt > 5 * 60_000;
