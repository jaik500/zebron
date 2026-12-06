import { ZEBRON_ENVIRONMENT } from '../../core/environment/environments';

/**
 * Where Zebron POS runs: its own website in this environment's Firebase
 * project (repository zebron-pos; Firestore database "zebron-pos").
 *
 *   staging     https://zebron-pos-staging.web.app
 *   production  https://zebron-pos-app.web.app
 */
const POS_URLS: Record<string, string | null> = {
  staging: 'https://zebron-pos-staging.web.app',
  production: 'https://zebron-pos-app.web.app',
};

export const POS_URL: string | null = POS_URLS[ZEBRON_ENVIRONMENT.name] ?? null;

/** The POS address opened for one organization (?org= picks it there), or null. */
export function posAddress(organizationId: string, base: string | null = POS_URL): string | null {
  if (!base) return null;
  const url = new URL(base);
  if (organizationId) url.searchParams.set('org', organizationId);
  return url.toString();
}
