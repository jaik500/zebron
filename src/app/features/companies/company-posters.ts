/** Roles that may post as the organization's company (network plan 2b). */
export const COMPANY_POSTER_ROLES = ['org_admin', 'org_owner'];

/**
 * Organization ids the sign-in token says the person administers (the
 * `zorg` claim: organization id → role). No reads. At most 10. People with
 * too many organizations have no `zorg` claim, so they get none here.
 */
export function administeredOrganizations(claims: Record<string, unknown>): string[] {
  const roles = claims['zorg'];
  if (!roles || typeof roles !== 'object') return [];
  return Object.entries(roles as Record<string, unknown>)
    .filter(([, role]) => typeof role === 'string' && COMPANY_POSTER_ROLES.includes(role))
    .map(([id]) => id)
    .slice(0, 10);
}

/** Roles that may review an organization's job applications (owner decision, 22 December 2026). */
export const APPLICATION_REVIEWER_ROLES = ['org_manager', 'org_admin', 'org_owner'];

/**
 * The organization whose applications this person may review: the company
 * page's organization, or the key itself when it's an organization id
 * (notification links use the id), where their role is manager or above.
 */
export function reviewableOrganization(claims: Record<string, unknown>, key: string, companyOrganizationIds: string[]): string | null {
  const roles = claims['zorg'];
  if (!roles || typeof roles !== 'object') return null;
  const mine = Object.entries(roles as Record<string, unknown>)
    .filter(([, role]) => typeof role === 'string' && APPLICATION_REVIEWER_ROLES.includes(role))
    .map(([id]) => id);
  return companyOrganizationIds.find((id) => mine.includes(id)) ?? (mine.includes(key) ? key : null);
}
