/**
 * What is switched off for visitors (Admin → Control Center): platform
 * maintenance mode and the applications set to Off or Maintenance. Pure
 * functions shared by the server (/api/site-status) and the browser.
 */
export type OffState = 'disabled' | 'maintenance';

export interface SiteStatus {
  /** Platform maintenance mode: visitors see the message instead of any page. */
  maintenance: boolean;
  message: string;
  /** Applications not switched on, by application key. */
  off: Record<string, OffState>;
  /** Prices are published (Admin → Prices), so links to /pricing may show. */
  pricing: boolean;
}

export const SITE_OPEN: SiteStatus = { maintenance: false, message: '', off: {}, pricing: false };

/** Cleans what was saved or received; anything unexpected counts as open. */
export function cleanSiteStatus(value: unknown): SiteStatus {
  const data = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const off: Record<string, OffState> = {};
  if (data['off'] && typeof data['off'] === 'object') {
    for (const [key, state] of Object.entries(data['off'] as Record<string, unknown>)) {
      if (state === 'disabled' || state === 'maintenance') off[key] = state;
    }
  }
  return {
    maintenance: data['maintenance'] === true,
    message: typeof data['message'] === 'string' ? data['message'].trim().slice(0, 500) : '',
    off,
    pricing: data['pricing'] === true,
  };
}

/**
 * Pages of applications whose routes carry no `featureKey`. Pages under
 * /admin and /partner are never matched here.
 */
const PATHS: readonly [RegExp, string][] = [
  [/^\/(jobs|bootcamps|find)(\/|$)/, 'jobs-training'],
  [/^\/companies\/[^/]+\/jobs(\/|$)/, 'jobs-training'],
  [/^\/tax-calculator(\/|$)/, 'tax-pay'],
  [/^\/knowledge(\/|$)/, 'knowledge'],
  [/^\/blog(\/|$)/, 'blog'],
  [/^\/book(\/|$)/, 'appointments'],
  [/^\/partner\/org\/[^/]+\/mailbox(\/|$)/, 'mailbox'],
  [/^\/partner\/org\/[^/]+\/knowledge(\/|$)/, 'knowledge'],
  [/^\/partner\/org\/[^/]+\/inventory(\/|$)/, 'assets-inventory'],
  [/^\/partner\/org\/[^/]+\/educore(\/|$)/, 'educore'],
  [/^\/my-school(\/|$)/, 'educore'],
];

const pathOf = (url: string) => url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';

export function applicationOfUrl(url: string): string | null {
  const path = pathOf(url);
  return PATHS.find(([pattern]) => pattern.test(path))?.[1] ?? null;
}

/** Always reachable: signing in, the admin area (it has its own check), the legal pages and getting help. */
const ALWAYS_OPEN = /^\/(login|admin|privacy|terms|policies|accessibility|support|contact)(\/|$)/;

export interface Blocked {
  reason: 'platform' | OffState;
  application: string | null;
}

/**
 * Why this page is closed to this person, or null. Platform administrators
 * keep using everything in maintenance; an application that is Off is
 * closed to them too (outside /admin), so they see what visitors see.
 */
export function blockedPage(status: SiteStatus, url: string, featureKey: string | null, platformAdmin: boolean): Blocked | null {
  if (ALWAYS_OPEN.test(pathOf(url))) return null;
  if (status.maintenance && !platformAdmin) return { reason: 'platform', application: null };
  const application = featureKey ?? applicationOfUrl(url);
  const state = application ? status.off[application] : undefined;
  if (!application || !state || (state === 'maintenance' && platformAdmin)) return null;
  return { reason: state, application };
}
