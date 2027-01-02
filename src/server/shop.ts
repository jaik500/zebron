import type express from 'express';
import type { Firestore } from 'firebase-admin/firestore';

const CACHE_MS = 60_000;
const MISSING_MS = 30_000;
const KEPT = 200;
const DATABASE = 'zebron-pos';

type Data = Record<string, unknown>;

/**
 * GET /api/shop/<address> (ZEB-PLT-ARC-012): what everybody may see of a shop
 * that takes orders: its settings and the public copy of its products, made by
 * the function shopAction. Three small documents, read at most once a minute
 * per server whatever the number of visitors. The stock numbers and the list
 * of chosen products stay here.
 *
 * Not on zebron.org yet: `open` is false there and nothing is read.
 */
export function registerShop(app: Pick<express.Express, 'get'>, database: (id: string) => Pick<Firestore, 'doc' | 'getAll'>, open: boolean): void {
  const kept = new Map<string, { value: Data | null; at: number }>();
  const loading = new Map<string, Promise<Data | null>>();

  const read = async (address: string): Promise<Data | null> => {
    const db = database(DATABASE);
    const place = (await db.doc(`shopPages/${address}`).get()).data();
    if (!place) return null;
    const organizationId = String(place['organizationId']);
    const storeId = String(place['storeId']);
    const [tenant, saved] = await db.getAll(db.doc(`tenants/${organizationId}`), db.doc(`tenants/${organizationId}/stores/${storeId}/online/page`));
    const page = saved.data();
    if (!page || page['receive'] !== true || tenant.get('active') !== true || tenant.get('shopOrders') !== true) return null;
    const { name, phone, district, city, timeZone, receive, paused, hours, pickup, areas, copiedAt } = page;
    return { address, organizationId, storeId, name, phone, district, city, timeZone, receive, paused, hours, pickup, areas, copiedAt, goods: JSON.parse(String(page['goods'] || '[]')) };
  };

  const current = (address: string): Promise<Data | null> => {
    const saved = kept.get(address);
    if (saved && Date.now() - saved.at < (saved.value ? CACHE_MS : MISSING_MS)) return Promise.resolve(saved.value);
    let running = loading.get(address);
    if (!running) {
      running = read(address)
        .then((value) => {
          kept.delete(address);
          kept.set(address, { value, at: Date.now() });
          // The oldest goes: made-up addresses must not fill the memory.
          if (kept.size > KEPT) kept.delete(kept.keys().next().value as string);
          return value;
        })
        .finally(() => loading.delete(address));
      loading.set(address, running);
    }
    return running;
  };

  app.get('/api/shop/:address', async (req, res) => {
    const address = String(req.params['address'] ?? '');
    res.setHeader('Cache-Control', 'no-store');
    try {
      const value = open && /^[a-z0-9-]{3,70}$/.test(address) ? await current(address) : null;
      if (!value) {
        res.status(404).json({ error: 'No shop here.' });
        return;
      }
      res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=30');
      res.json(value);
    } catch (error: unknown) {
      console.error('Failed to read a shop:', error instanceof Error ? error.message : String(error));
      res.status(503).json({ error: 'The shop is not available right now.' });
    }
  });
}
