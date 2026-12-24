import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { PriceItem, PricingContent, emptyPriceSets, emptyPricing } from '../../functions/src/pricing-core';

/**
 * pricingAction (functions/src/pricing.ts) against the Firestore emulator:
 *
 *   npx firebase emulators:exec --only firestore --project zebron-test \
 *     "npx vitest run tests/integration/pricing-action.test.ts"
 */
interface Callable {
  run(request: unknown): Promise<unknown>;
}
interface State {
  draft: PricingContent;
  version: number;
  updatedAt: number | null;
  published: PricingContent | null;
  publishedAt: number | null;
}

/** Test amounts only. */
function item(id: string, change: Partial<PriceItem> = {}): PriceItem {
  const prices = emptyPriceSets();
  prices.XAF.monthly = 111;
  return {
    id, kind: 'application', applications: ['pos'], name: { en: '', fr: '' }, description: { en: 'TEST', fr: 'TEST' }, unit: { en: '', fr: '' },
    included: { en: [], fr: [] }, limits: { en: [], fr: [] }, free: { en: [], fr: [] }, prices, hidden: false, notYet: false, ...change,
  };
}
const content = (...items: PriceItem[]): PricingContent => ({ ...emptyPricing(), items });

describe('pricingAction', () => {
  let db: import('../../functions/node_modules/firebase-admin/lib/firestore').Firestore;
  let pricingAction: Callable;

  const call = (uid: string | null, data: unknown) => pricingAction.run({ data, auth: uid ? { uid, token: { email: `${uid}@example.test` } } : undefined }) as Promise<State>;
  const refusal = async (promise: Promise<unknown>) => {
    try {
      await promise;
    } catch (error) {
      return error as { code: string; message: string };
    }
    throw new Error('Expected a refusal');
  };

  beforeAll(async () => {
    ({ pricingAction } = (await import('../../functions/src/pricing')) as unknown as { pricingAction: Callable });
    db = (await import('../../functions/node_modules/firebase-admin/lib/firestore')).getFirestore();
  });

  beforeEach(async () => {
    await Promise.all(['pricing', 'auditLogs', 'users'].map((name) => db.recursiveDelete(db.collection(name))));
    await db.doc('users/admin').set({ platformRole: 'platform-admin' });
    await db.doc('users/member').set({ platformRole: 'standard', role: 'admin' });
  });

  it('is for platform administrators only', async () => {
    for (const action of ['load', 'save', 'publish', 'unpublish']) {
      expect((await refusal(call(null, { action }))).code).toBe('unauthenticated');
      expect((await refusal(call('member', { action }))).code).toBe('permission-denied');
    }
    expect((await db.collection('pricing').get()).size).toBe(0);
  });

  it('starts with no price at all', async () => {
    expect(await call('admin', { action: 'load' })).toEqual({ draft: emptyPricing(), version: 0, updatedAt: null, published: null, publishedAt: null });
  });

  it('keeps a draft away from visitors, and refuses wrong values', async () => {
    const state = await call('admin', { action: 'save', version: 0, content: content(item('a', { description: { en: '', fr: '' } })) });
    expect(state).toMatchObject({ version: 1, published: null });
    expect((await db.doc('pricing/published').get()).exists).toBe(false);

    const wrong = await refusal(call('admin', { action: 'save', version: 1, content: { items: [{ ...item('a'), prices: { XAF: { monthly: 1.5 } } }] } }));
    expect(wrong).toMatchObject({ code: 'invalid-argument', message: expect.stringContaining('whole francs') });
    expect((await call('admin', { action: 'load' })).version).toBe(1);
  });

  it('refuses to publish an incomplete or empty draft', async () => {
    expect((await refusal(call('admin', { action: 'publish', version: 0 }))).code).toBe('aborted');
    await call('admin', { action: 'save', version: 0, content: content(item('a', { prices: emptyPriceSets() })) });
    const refused = await refusal(call('admin', { action: 'publish', version: 1 }));
    expect(refused).toMatchObject({ code: 'failed-precondition', message: expect.stringContaining('monthly or a yearly price') });
    expect((await db.doc('pricing/published').get()).exists).toBe(false);
  });

  it('publishes without the hidden prices, records it, and takes them off again', async () => {
    await call('admin', { action: 'save', version: 0, content: content(item('a'), item('secret', { applications: ['blog'], hidden: true })) });
    const state = await call('admin', { action: 'publish', version: 1 });
    expect(state.published?.items.map((price) => price.id)).toEqual(['a']);
    expect(state.publishedAt).toBeGreaterThan(0);
    expect(JSON.stringify((await db.doc('pricing/published').get()).data())).not.toContain('secret');

    const off = await call('admin', { action: 'unpublish' });
    expect(off).toMatchObject({ published: null, publishedAt: null, version: 1 });
    expect(off.draft.items).toHaveLength(2);
    expect((await db.doc('pricing/published').get()).get('content')).toBeUndefined();

    const logs = (await db.collection('auditLogs').get()).docs.map((log) => log.data());
    expect(logs.map((log) => log['action']).sort()).toEqual(['PRICING_PUBLISHED', 'PRICING_UNPUBLISHED']);
    expect(logs.every((log) => log['actorId'] === 'admin')).toBe(true);
  });

  it('never overwrites or publishes what another administrator changed meanwhile', async () => {
    await call('admin', { action: 'save', version: 0, content: content(item('a')) });
    expect((await refusal(call('admin', { action: 'save', version: 0, content: content(item('b')) }))).code).toBe('aborted');
    expect((await refusal(call('admin', { action: 'publish', version: 0 }))).code).toBe('aborted');
    expect((await call('admin', { action: 'load' })).draft.items[0].id).toBe('a');
  });
});
