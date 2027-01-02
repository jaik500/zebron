/**
 * Company pages (docs/PROFESSIONAL-NETWORK-PLAN.md, phase 2a): the public
 * copy of an organization, companyPages/{organizationId}. Organizations and
 * their branding are private to their members, so company-pages.ts copies
 * only what may be public. Never phone, email, tax numbers, owner or
 * contract. Pure functions, tested in tests/unit/company-page-policy.test.ts.
 */

export interface CompanyPage {
  name: string;
  slug: string;
  description: string;
  website: string;
  logoUrl: string;
  /** Country code Zebron serves ("CM", "US"), or "". */
  country: string;
  verified: boolean;
  /** Shown to everyone: the organization is active. */
  listed: boolean;
}

const text = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

/**
 * A web address safe to link to: http(s) only, "https://" added when the
 * scheme is missing, "" when it is not an address.
 * @param {unknown} value The organization's website.
 * @return {string} The address or "".
 */
export function safeWebsite(value: unknown): string {
  let site = text(value, 300);
  if (!site) return "";
  if (!/^[a-z][a-z0-9+.-]*:/i.test(site)) site = `https://${site}`;
  try {
    const url = new URL(site);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    if (!url.hostname.includes(".")) return "";
    return url.toString();
  } catch {
    return "";
  }
}

/**
 * Whether an organization is shown publicly: active, never suspended,
 * archived or still being reviewed. Old organizations without `status`
 * use `active`.
 * @param {Record<string, unknown>} organization The organization document.
 * @return {boolean} True when listed.
 */
export function isListed(organization: Record<string, unknown>): boolean {
  const status = organization.status;
  if (typeof status === "string") return status === "active";
  return organization.active === true;
}

/**
 * The public page for an organization, or null when it has none (deleted,
 * or no name or slug).
 * @param {Record<string, unknown> | undefined} organization organizations/{id}.
 * @param {Record<string, unknown> | undefined} branding Its settings/branding.
 * @return {CompanyPage | null} The page.
 */
export function companyPageFrom(
  organization: Record<string, unknown> | undefined,
  branding: Record<string, unknown> | undefined,
): CompanyPage | null {
  // A demo space never has a public page (ZEB-PLT-ARC-011).
  if (!organization || organization.demo === true) return null;
  const name = text(organization.name, 160);
  const slug = text(organization.slug, 120).toLowerCase();
  if (!name || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) return null;
  const logo = text(branding?.logoUrl, 2048) ||
    text(organization.logoUrl, 2048);
  const country = text(organization.country, 2).toUpperCase();
  return {
    name,
    slug,
    description: text(organization.description, 3000),
    website: safeWebsite(organization.website),
    logoUrl: /^https:\/\//.test(logo) ? logo : "",
    country: /^[A-Z]{2}$/.test(country) ? country : "",
    verified: organization.verified === true,
    listed: isListed(organization),
  };
}

/**
 * Whether a stored page already matches, so the trigger writes only on a
 * change.
 * @param {Record<string, unknown> | undefined} stored companyPages/{id}.
 * @param {CompanyPage} page The new page.
 * @return {boolean} True when nothing changed.
 */
export function samePage(
  stored: Record<string, unknown> | undefined,
  page: CompanyPage,
): boolean {
  if (!stored) return false;
  const keys = Object.keys(page) as (keyof CompanyPage)[];
  return keys.every((key) => stored[key] === page[key]);
}
