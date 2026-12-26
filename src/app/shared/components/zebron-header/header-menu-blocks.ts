/**
 * The blocks of the ☰ menu that open and close: the organization's pages,
 * Zebron's pages and the account. What the person opens or closes is kept
 * in this browser only (no reads, no writes).
 */
export type MenuBlock = 'organization' | 'zebron' | 'account';
export type MenuBlockChoices = Partial<Record<MenuBlock, boolean>>;

export const MENU_BLOCKS_KEY = 'zebron:menu-blocks';

const BLOCKS: readonly MenuBlock[] = ['organization', 'zebron', 'account'];

/** Reads the saved choices; anything unexpected is ignored. */
export function parseMenuBlocks(saved: string | null): MenuBlockChoices {
  try {
    const value: unknown = JSON.parse(saved ?? '{}');
    if (typeof value !== 'object' || value === null) return {};
    const choices: MenuBlockChoices = {};
    for (const block of BLOCKS) {
      const open = (value as Record<string, unknown>)[block];
      if (typeof open === 'boolean') choices[block] = open;
    }
    return choices;
  } catch {
    return {};
  }
}

/**
 * The block that holds the page being viewed. The home page belongs to none:
 * people pass through it all the time, and the menu would never be short there.
 */
export function blockOfPage(url: string, zebronRoutes: readonly string[]): MenuBlock | null {
  const path = url.split(/[?#]/)[0];
  const under = (route: string) => path === route || path.startsWith(`${route}/`);
  if (under('/partner/org')) return 'organization';
  if (under('/profile') || under('/rewards')) return 'account';
  return zebronRoutes.some((route) => route !== '/' && under(route)) ? 'zebron' : null;
}

/**
 * What is open when the menu opens: the person's choices; until they choose,
 * their organization (or Zebron's pages when they have none). The block of
 * the page being viewed is always open.
 */
export function openMenuBlocks(
  choices: MenuBlockChoices,
  hasOrganization: boolean,
  current: MenuBlock | null,
): Record<MenuBlock, boolean> {
  const open = {
    organization: choices.organization ?? true,
    zebron: choices.zebron ?? !hasOrganization,
    account: choices.account ?? false,
  };
  if (current) open[current] = true;
  return open;
}
