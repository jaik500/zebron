import { describe, expect, it } from 'vitest';

import { MENU_GROUPS, entryOf, groupsFor, openPage, readLast } from '../../src/app/features/inventory/inventory-menu';

const base = '/partner/org/o1/inventory';
const seen = (rank: number) => Object.fromEntries(groupsFor(rank).map((group) => [group.key, group.pages.map((page) => page.path)]));

describe('the menu of Assets & Inventory', () => {
  it('shows each role only its pages', () => {
    expect(seen(1)).toEqual({ assets: ['mine'], requests: ['requests'] });
    expect(seen(2)).toEqual({ assets: ['', 'mine'], stock: ['stock', 'counts', 'transfers'], requests: ['requests'] });
    expect(seen(3)).toEqual({
      assets: ['', 'mine', 'returns', 'found', 'value'],
      stock: ['stock', 'counts', 'transfers', 'catalogue', 'suppliers', 'orders'],
      requests: ['requests', 'approvals', 'desk', 'reminders'],
    });
    expect(seen(5)).toEqual(seen(3));
  });

  it('has every page once', () => {
    const paths = MENU_GROUPS.flatMap((group) => group.pages.map((page) => page.path));
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toHaveLength(15);
  });

  it('knows the group of an address', () => {
    expect(openPage(base, base)).toEqual({ group: 'assets', path: '' });
    expect(openPage(`${base}?q=x`, base)).toEqual({ group: 'assets', path: '' });
    expect(openPage(`${base}/orders/p1/receive`, base)).toEqual({ group: 'stock', path: 'orders' });
    expect(openPage(`${base}/desk/changes/c1?x=1#y`, base)).toEqual({ group: 'requests', path: 'desk' });
    expect(openPage(`${base}/scan`, base)).toEqual({ group: 'assets', path: '' });
    expect(openPage(`${base}/rules`, base)).toEqual({ group: null, path: 'rules' });
  });

  it('opens a group on the page used last, if the role still has it', () => {
    const stock = (rank: number) => groupsFor(rank).find((group) => group.key === 'stock')!;
    expect(entryOf(stock(3), {})).toBe('stock');
    expect(entryOf(stock(3), { stock: 'orders' })).toBe('orders');
    expect(entryOf(stock(2), { stock: 'orders' })).toBe('stock');
    expect(entryOf(groupsFor(3)[0], { assets: '' })).toBe('');
  });

  it('ignores damaged saved choices', () => {
    for (const text of [null, '', 'x', 'null', '[]', '{"stock":5}']) expect(readLast(text)).toEqual({});
    expect(readLast('{"stock":"orders","other":"x"}')).toEqual({ stock: 'orders' });
  });
});
