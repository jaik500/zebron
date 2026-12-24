/**
 * The menu of Assets & Inventory: three groups in the top row, the pages of
 * the open group below, Rules behind a gear. Members have two pages and no
 * groups. Pure functions (tests/unit/inventory-menu.test.ts).
 */

export type MenuGroupKey = 'assets' | 'stock' | 'requests';

export interface MenuPage {
  /** The address after /inventory/; '' is the register. */
  path: string;
  label: string;
  icon: string;
  /** Lowest role: 1 member, 2 staff, 3 manager, 4 administrator, 5 owner. */
  from: number;
}

export interface MenuGroup {
  key: MenuGroupKey;
  label: string;
  /** Phones: three names must fit side by side. */
  short: string;
  icon: string;
  pages: readonly MenuPage[];
}

export const MENU_GROUPS: readonly MenuGroup[] = [
  {
    key: 'assets', label: 'Assets', short: 'Assets', icon: 'devices',
    pages: [
      { path: '', label: 'Assets', icon: 'devices', from: 2 },
      { path: 'mine', label: 'My equipment', icon: 'backpack', from: 1 },
      { path: 'returns', label: 'Returns', icon: 'assignment_return', from: 3 },
      { path: 'found', label: 'Found items', icon: 'volunteer_activism', from: 3 },
      { path: 'value', label: 'Book value', icon: 'savings', from: 3 },
    ],
  },
  {
    key: 'stock', label: 'Stock and purchasing', short: 'Stock', icon: 'inventory_2',
    pages: [
      { path: 'stock', label: 'Stock', icon: 'inventory_2', from: 2 },
      { path: 'counts', label: 'Counts', icon: 'fact_check', from: 2 },
      { path: 'transfers', label: 'Transfers', icon: 'local_shipping', from: 2 },
      { path: 'catalogue', label: 'Catalogue', icon: 'category', from: 3 },
      { path: 'suppliers', label: 'Suppliers', icon: 'store', from: 3 },
      { path: 'orders', label: 'Purchase orders', icon: 'receipt_long', from: 3 },
    ],
  },
  {
    key: 'requests', label: 'Requests and support', short: 'Requests', icon: 'support_agent',
    pages: [
      { path: 'requests', label: 'Requests', icon: 'shopping_cart', from: 1 },
      { path: 'approvals', label: 'My approvals', icon: 'task_alt', from: 3 },
      { path: 'desk', label: 'Help desk', icon: 'support_agent', from: 3 },
      { path: 'reminders', label: 'Reminders', icon: 'notifications_active', from: 3 },
    ],
  },
];

export const RULES_PAGE: MenuPage = { path: 'rules', label: 'Rules', icon: 'settings', from: 4 };

/** The groups a role sees, each with only the pages it may open. */
export function groupsFor(rank: number): MenuGroup[] {
  return MENU_GROUPS.map((group) => ({ ...group, pages: group.pages.filter((page) => rank >= page.from) })).filter((group) => group.pages.length);
}

/** The menu page an address belongs to. An item, a scan or the tags belong to the register; Rules to no group. */
export function openPage(url: string, base: string): { group: MenuGroupKey | null; path: string } {
  const address = url.split(/[?#]/)[0];
  const path = address.startsWith(`${base}/`) ? address.slice(base.length + 1).split('/')[0] : '';
  if (path === RULES_PAGE.path) return { group: null, path };
  const group = MENU_GROUPS.find((entry) => entry.pages.some((page) => page.path === path));
  return group ? { group: group.key, path } : { group: 'assets', path: '' };
}

/** Where a group opens: the page used last when the role still has it, else its first page. */
export function entryOf(group: MenuGroup, last: Partial<Record<MenuGroupKey, string>>): string {
  const used = last[group.key];
  return group.pages.some((page) => page.path === used) ? (used as string) : group.pages[0].path;
}

/** What the browser kept; anything unexpected counts as nothing. */
export function readLast(text: string | null): Partial<Record<MenuGroupKey, string>> {
  try {
    const value: unknown = JSON.parse(text ?? '');
    if (!value || typeof value !== 'object') return {};
    return Object.fromEntries(MENU_GROUPS.flatMap(({ key }) => {
      const path = (value as Record<string, unknown>)[key];
      return typeof path === 'string' ? [[key, path]] : [];
    }));
  } catch {
    return {};
  }
}
