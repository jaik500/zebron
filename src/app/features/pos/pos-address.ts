/**
 * Where Zebron POS runs: its own website in the Zebron Firebase project
 * (hosting site, see docs/CAMEROON-PLATFORM-PLAN.md). It changes to
 * pos.<domain> when the Cameroon domain is chosen.
 */
export const POS_URL = 'https://zebron-caisse.web.app';

/** The POS address opened for one organization (?org= picks it there). */
export function posAddress(organizationId: string): string {
  const url = new URL(POS_URL);
  if (organizationId) url.searchParams.set('org', organizationId);
  return url.toString();
}
