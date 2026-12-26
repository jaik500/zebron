import type express from 'express';
import type { Firestore } from 'firebase-admin/firestore';

import { SITE_OPEN, SiteStatus, cleanSiteStatus } from '../app/core/site-status/site-status';

const CACHE_MS = 60_000;

/**
 * GET /api/site-status: maintenance mode, the applications that are Off or in
 * Maintenance, and whether prices are published, for every visitor. Read from Firestore at most once a
 * minute per server (three small reads); when the read fails, the last
 * answer, or "open", is sent.
 */
export function registerSiteStatus(app: express.Express, firestore: Firestore, pricesPublished: () => Promise<boolean>): void {
  let saved: { status: SiteStatus; at: number } | null = null;
  let loading: Promise<SiteStatus> | null = null;

  const read = async (): Promise<SiteStatus> => {
    const settings = firestore.collection('systemSettings');
    const [features, enabled, message, pricing] = await Promise.all([
      firestore.collection('featureConfigurations').where('availability', 'in', ['disabled', 'maintenance']).get(),
      settings.doc('system.maintenance.enabled').get(),
      settings.doc('system.maintenance.message').get(),
      pricesPublished(),
    ]);
    return cleanSiteStatus({
      maintenance: enabled.get('value'),
      message: message.get('value'),
      off: Object.fromEntries(features.docs.map((document) => [document.id, document.get('availability')])),
      pricing,
    });
  };

  const current = async (): Promise<SiteStatus> => {
    if (saved && Date.now() - saved.at < CACHE_MS) return saved.status;
    loading ??= read()
      .catch((error: unknown) => {
        console.error('Failed to read the site status:', error instanceof Error ? error.message : String(error));
        return saved?.status ?? SITE_OPEN;
      })
      .then((status) => {
        saved = { status, at: Date.now() };
        return status;
      })
      .finally(() => (loading = null));
    return loading;
  };

  app.get('/api/site-status', async (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=30');
    res.json(await current());
  });
}
