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
