import { isDemoOrganization } from '../../core/demo/demo-page';
import { ZEBRON_ENVIRONMENT } from '../../core/environment/environments';

/**
 * Where Zebron POS runs: its own website in this environment's Firebase
 * project (repository zebron-pos; Firestore database "zebron-pos").
 *
 *   staging     https://zebron-pos-staging.web.app
 *   production  https://zebron-pos-app.web.app
 *
 * The till of a demo (ZEB-PLT-ARC-011) has an address of its own, so the
 * browser keeps demo sales and real sales apart:
 *
 *   staging     https://zebron-pos-demo-staging.web.app
 *   production  https://zebron-pos-demo.web.app
 */
const POS_URLS: Record<string, string | null> = {
  staging: 'https://zebron-pos-staging.web.app',
  production: 'https://zebron-pos-app.web.app',
};

const DEMO_POS_URLS: Record<string, string | null> = {
  staging: 'https://zebron-pos-demo-staging.web.app',
  production: 'https://zebron-pos-demo.web.app',
};

export const POS_URL: string | null = POS_URLS[ZEBRON_ENVIRONMENT.name] ?? null;
export const DEMO_POS_URL: string | null = DEMO_POS_URLS[ZEBRON_ENVIRONMENT.name] ?? null;

/** The POS address opened for one organization (?org= picks it there), or null. */
export function posAddress(organizationId: string, base: string | null = isDemoOrganization(organizationId) ? DEMO_POS_URL : POS_URL): string | null {
  if (!base) return null;
  const url = new URL(base);
  if (organizationId) url.searchParams.set('org', organizationId);
  return url.toString();
}
