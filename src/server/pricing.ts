import type express from 'express';
import type { Firestore } from 'firebase-admin/firestore';

import { NO_PRICES, PublishedPricing, readPublishedPricing } from '../app/core/pricing/pricing-core';

const CACHE_MS = 60_000;

export interface PricingSource {
  current(): Promise<PublishedPricing>;
  /** For the menus and the sitemap: never fails; false until the prices can be read. */
  published(): Promise<boolean>;
}

/**
 * GET /api/pricing: the published prices, for /pricing. One small document
 * (pricing/published), read at most once a minute per server whatever the
 * number of visitors. When the read fails, the last answer is sent; with no
 * answer yet, an error, so the page never says "being prepared" by mistake.
 */
export function registerPricing(app: Pick<express.Express, 'get'>, firestore: Pick<Firestore, 'doc'>): PricingSource {
  let saved: { value: PublishedPricing; at: number } | null = null;
  let loading: Promise<PublishedPricing> | null = null;

  const read = async (): Promise<PublishedPricing> => {
    const data = (await firestore.doc('pricing/published').get()).data();
    const publishedAt = (data?.['publishedAt'] as { toMillis?: () => number } | undefined)?.toMillis?.() ?? null;
    return data ? readPublishedPricing({ ...data, publishedAt }) : NO_PRICES;
  };

  const current = async (): Promise<PublishedPricing> => {
    if (saved && Date.now() - saved.at < CACHE_MS) return saved.value;
    loading ??= read()
      .catch((error: unknown) => {
        console.error('Failed to read the prices:', error instanceof Error ? error.message : String(error));
        if (!saved) throw error;
        return saved.value;
      })
      .then((value) => {
        saved = { value, at: Date.now() };
        return value;
      })
      .finally(() => (loading = null));
    return loading;
  };

  app.get('/api/pricing', async (_req, res) => {
    try {
      const value = await current();
      res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=30');
      res.json(value);
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      res.status(503).json({ error: 'The prices are not available right now.' });
    }
  });

  return {
    current,
    published: () => current().then((value) => value.published, () => false),
  };
}
