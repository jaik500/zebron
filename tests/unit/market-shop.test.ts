import { describe, expect, it } from 'vitest';

import { followedItems, readMarketItem, shopItems, shopRoute } from '../../src/app/features/market/market.model';

describe('Market seller shops and follows', () => {
  const item = (id: string, over: Record<string, unknown> = {}) =>
    readMarketItem(id, { title: id, category: 'phones', price: 1, currency: 'XAF', country: 'CM', city: 'Douala', status: 'active', sellerId: 'u1', listedAt: 1, ...over });
  const company = { id: 'org1', name: 'Shop SARL', slug: 'shop-sarl', logoUrl: '', verified: true };
  const items = [
    item('a', { listedAt: 3 }),
    item('b', { listedAt: 5 }),
    item('c', { company, listedAt: 4 }),
    item('d', { status: 'sold', listedAt: 9 }),
    item('e', { sellerId: 'u2', listedAt: 8 }),
    item('f', { sellerId: 'u2', country: 'FR', listedAt: 7 }),
  ];

  it("lists a member's own items and a company page's items, newest first", () => {
    expect(shopItems(items, 'member', 'u1').map((i) => i.id)).toEqual(['b', 'a']);
    expect(shopItems(items, 'company', 'shop-sarl').map((i) => i.id)).toEqual(['c']);
    expect(shopItems(items, 'member', 'nobody')).toEqual([]);
  });

  it('shows the newest items of followed sellers in the chosen country', () => {
    const followed = { members: new Set(['u2']), companies: new Set(['shop-sarl']) };
    expect(followedItems(items, followed, 'CM').map((i) => i.id)).toEqual(['e', 'c']);
    expect(followedItems(items, followed, '').map((i) => i.id)).toEqual(['e', 'f', 'c']);
    expect(followedItems(items, followed, '', 1).map((i) => i.id)).toEqual(['e']);
    expect(followedItems(items, { members: new Set(), companies: new Set() }, 'CM')).toEqual([]);
  });

  it("links to the company's shop or the member's", () => {
    expect(shopRoute(items[2])).toEqual(['/market/company', 'shop-sarl']);
    expect(shopRoute(items[0])).toEqual(['/market/seller', 'u1']);
  });
});
