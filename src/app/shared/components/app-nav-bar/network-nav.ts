/**
 * RondConnect navigation on phones and tablets (network plan 1f,
 * docs/PROFESSIONAL-NETWORK-PLAN.md): on the network's own pages the bottom
 * bar (app-nav-bar) swaps Forward, Home and Refresh for four network
 * destinations (Home, Network, Jobs, Market), keeping Back first and ⋯ last;
 * Me (the member's profile) and Messages are the first items of the ⋯ menu. Pure functions, so they are
 * unit tested (tests/unit/network-nav.test.ts).
 */

export type NetworkDestination = 'home' | 'network' | 'jobs' | 'market' | 'messages' | 'me';

export interface NetworkNavItem {
  key: NetworkDestination;
  label: string;
  icon: string;
  url: string;
}

/** The address without query, fragment or trailing slash. */
function pathOf(url: string): string {
  return url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
}

/**
 * Pages that show the network bar: the public RondConnect (/community and
 * everything under it, organization communities live under /partner and
 * keep the usual bar), the job board and company pages. The Community
 * Standards page is public reading and keeps the usual bar. Market
 * (/market) is in the bar, so its pages show it too.
 */
export function isNetworkRoute(url: string): boolean {
  const path = pathOf(url);
  if (path === '/community/standards') return false;
  return /^\/(community|jobs|companies|market)(\/|$)/.test(path);
}

/** The four destinations in the bar. */
export function networkNavItems(): NetworkNavItem[] {
  return [
    { key: 'home', label: 'Home', icon: 'home', url: '/community' },
    { key: 'network', label: 'Network', icon: 'group', url: '/community/network' },
    { key: 'jobs', label: 'Jobs', icon: 'work', url: '/jobs' },
    { key: 'market', label: 'Market', icon: 'sell', url: '/market' },
  ];
}

/** Messages, in the ⋯ menu on network pages (with its unread badge). */
export function networkMessagesItem(): NetworkNavItem {
  return { key: 'messages', label: 'Messages', icon: 'forum', url: '/community/chat' };
}

/** Me, the first item of the ⋯ menu on network pages: the signed-in member's profile. */
export function networkMeItem(userId: string): NetworkNavItem {
  return { key: 'me', label: 'Me', icon: 'account_circle', url: `/community/users/${encodeURIComponent(userId)}` };
}

/** Which destination the page belongs to (null: none of them, e.g. a community page). */
export function activeNetworkDestination(url: string, userId: string): NetworkDestination | null {
  const path = pathOf(url);
  if (path === '/community' || path.startsWith('/community/post/')) return 'home';
  if (path === '/community/network' || path === '/community/people') return 'network';
  if (/^\/(jobs|companies)(\/|$)/.test(path)) return 'jobs';
  if (/^\/market(\/|$)/.test(path)) return 'market';
  if (path === '/community/chat') return 'messages';
  if (path === '/community/profile/edit') return 'me';
  if (userId && path === `/community/users/${encodeURIComponent(userId)}`) return 'me';
  return null;
}

/** A badge's text: nothing for 0, "9+" above 9. */
export function badgeText(count: number): string {
  if (!count || count < 0) return '';
  return count > 9 ? '9+' : String(count);
}
