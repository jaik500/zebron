/**
 * Where Zebron POS runs: its own website in the Zebron Firebase project
 * (hosting site, see docs/CAMEROON-PLATFORM-PLAN.md), later pos.<domain>.
 *
 * null until that website exists (POS phase 2): the POS page then shows
 * "not available yet" instead of a link to a site that does not exist.
 */
export const POS_URL: string | null = null;

/** The POS address opened for one organization (?org= picks it there), or null. */
export function posAddress(organizationId: string, base: string | null = POS_URL): string | null {
  if (!base) return null;
  const url = new URL(base);
  if (organizationId) url.searchParams.set('org', organizationId);
  return url.toString();
}
