import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

/**
 * Reviews of Market sellers and services (functions/src/reviews.ts,
 * review-items.ts) and "Who bought it?" (market-items.ts) against the
 * emulators, run with:
 *
 *   firebase emulators:exec --only firestore,auth --project zebron-rules-test \
 *     "npx vitest run tests/integration/seller-reviews-functions.test.ts"
 *
 * Skipped without the emulators, so it never touches a real project.
 */
const EMULATED = !!process.env['FIRESTORE_EMULATOR_HOST'] && !!process.env['FIREBASE_AUTH_EMULATOR_HOST'];

type Data = Record<string, unknown>;
interface Callable {
  run(request: unknown): Promise<unknown>;
}

describe.skipIf(!EMULATED)('reviews of sellers and services', () => {
  let db: import('../../functions/node_modules/firebase-admin/lib/firestore').Firestore;
  let at: (ms: number) => unknown;
  let reviewAction: Callable;
  let moderateReview: Callable;
  let marketItemAction: Callable;
  let deleteReviewsOf: (uid: string) => Promise<number>;

  const PEOPLE = ['sam', 'bea', 'bob', 'eve', 'owner', 'clerk', 'root'];
  const call = (fn: () => Callable) => (uid: string, data: Data) =>
    fn().run({ data, auth: { uid, token: { email_verified: true } } }) as Promise<Data>;
  const act = call(() => reviewAction);
  const moderate = call(() => moderateReview);
  const market = call(() => marketItemAction);
  const review = (uid: string, itemKey = 'm-sam', extra: Data = {}) =>
    act(uid, { action: 'save', type: 'market-seller', itemKey, rating: 5, tags: ['friendly'], text: '', language: 'en', ...extra });
  const get = async (path: string) => (await db.doc(path).get()).data() as Data | undefined;

  /** A conversation between two people; each message is [sender, item id or null, seller the message claims]. */
  async function chat(id: string, people: string[], messages: [string, string | null, string?, string?][], extra: Data = {}) {
    const item = messages.map(([, itemId]) => itemId).filter(Boolean).pop();
    await db.doc(`communityConversations/${id}`).set({
      type: 'direct', participantIds: [...people].sort(), participantInfo: people.map((userId) => ({ userId, displayName: `${userId} Name` })),
      lastMessageAt: at(messages.length), ...(item ? { item: { kind: 'market', id: item } } : {}), ...extra,
    });
    for (const [index, [senderId, itemId, sellerId = 'sam', kind = 'market']] of messages.entries()) {
      await db.doc(`communityConversations/${id}/messages/${index}`).set({
        senderId, content: 'Hello', createdAt: at(index), ...(itemId ? { item: { kind, id: itemId, title: 'x', sellerId } } : {}),
      });
    }
  }

  beforeAll(async () => {
    const reviews = await import('../../functions/src/reviews');
    ({ deleteReviewsOf } = reviews);
    reviewAction = reviews.reviewAction as unknown as Callable;
    moderateReview = reviews.moderateReview as unknown as Callable;
    marketItemAction = (await import('../../functions/src/market-items')).marketItemAction as unknown as Callable;
    const { getFirestore, Timestamp } = await import('../../functions/node_modules/firebase-admin/lib/firestore');
    db = getFirestore();
    at = (n) => Timestamp.fromMillis(Date.now() - 3_600_000 + n * 1000);
    const { getAuth } = await import('../../functions/node_modules/firebase-admin/lib/auth');
    const creationTime = new Date(Date.now() - 30 * 86_400_000).toUTCString();
    await getAuth().importUsers(PEOPLE.map((uid) => ({ uid, email: `${uid}@shop.example.com`, metadata: { creationTime } })));
  });

  beforeEach(async () => {
    for (const name of ['reviews', 'reviewStats', 'reviewPrivate', 'reviewReports', 'reviewSummaries', 'companyStats', 'marketSales', 'marketItems',
      'serviceListings', 'communityConversations', 'communityNotifications']) {
      await db.recursiveDelete(db.collection(name));
    }
    const batch = db.batch();
    for (const uid of PEOPLE) batch.set(db.doc(`users/${uid}`), { firstName: uid, lastName: 'Example', displayName: `${uid} Example` });
    batch.set(db.doc('users/root'), { platformRole: 'platform-admin' });
    for (const [uid, role] of [['owner', 'org_owner'], ['clerk', 'org_member']]) {
      batch.set(db.doc(`organizationMemberships/${uid}_shop`), { userId: uid, organizationId: 'shop', role, active: true });
    }
    batch.set(db.doc('organizations/shop'), { name: 'Akwa Shop' });
    batch.set(db.doc('companyPages/shop'), { name: 'Akwa Shop', slug: 'akwa-shop', listed: true });
    batch.set(db.doc('companyStats/akwa-shop'), { followers: 7 });
    batch.set(db.doc('marketItems/pot'), { title: 'Cooking pot', sellerId: 'sam', sellerName: 'Sam', status: 'active' });
    batch.set(db.doc('marketItems/fan'), { title: 'Fan', sellerId: 'owner', sellerName: 'Owner', status: 'active', company: { id: 'shop', name: 'Akwa Shop', slug: 'akwa-shop' } });
    batch.set(db.doc('serviceListings/logo'), { title: 'Logo design', sellerId: 'sam', status: 'published', sellerUnder18: false });
    batch.set(db.doc('serviceListings/homework'), { title: 'Homework help', sellerId: 'sam', status: 'published', sellerUnder18: true });
    await batch.commit();
  });

  it('needs a message about an item and an answer after it', async () => {
    await expect(review('bea')).rejects.toThrow('written to them about an item');
    await chat('c1', ['bea', 'sam'], [['sam', null], ['bea', 'pot']]);
    await expect(review('bea')).rejects.toThrow('they have answered');
    await expect(act('bea', { action: 'may', type: 'market-seller', itemKey: 'm-sam' })).rejects.toThrow('answered');
    await chat('c1', ['bea', 'sam'], [['sam', null], ['bea', 'pot'], ['sam', null]]);
    expect(await act('bea', { action: 'may', type: 'market-seller', itemKey: 'm-sam' })).toEqual({ evidence: 'contacted' });
    expect(await review('bea')).toEqual({ id: 'market-seller_m-sam_bea', status: 'published', held: null });
    expect(await get('reviews/market-seller_m-sam_bea')).toMatchObject({ evidence: 'contacted', visibleTo: null, organizationId: null, sellerId: 'sam', authorName: 'bea E.' });
    expect(await get('reviewSummaries/marketSellers')).toEqual({ sellers: { 'm-sam': { average: 5, count: 1 } } });
    const notices = await db.collection('communityNotifications').where('recipientId', '==', 'sam').get();
    expect(notices.docs.map((notice) => notice.get('route'))).toEqual(['/market/seller/sam']);
  });

  it("does not believe a message that claims someone else's item, or an organization's internal chat", async () => {
    await chat('c1', ['bea', 'sam'], [['bea', 'fan', 'sam'], ['sam', null]]);
    await expect(review('bea')).rejects.toThrow('answered');
    await chat('c2', ['bea', 'sam'], [['bea', 'pot'], ['sam', null]], { organizationId: 'shop' });
    await expect(review('bea')).rejects.toThrow('answered');
    await expect(review('sam')).rejects.toThrow("can't review yourself");
    await expect(review('bea', 'm-nobody')).rejects.toThrow('could not be found');
    await expect(review('bea', 'x-sam')).rejects.toThrow('could not be found');
  });

  it('lets the seller name a buyer once, among those who wrote, without showing it on the item', async () => {
    await chat('c1', ['bea', 'sam'], [['bea', 'pot'], ['sam', null]]);
    await chat('c2', ['bob', 'sam'], [['bob', 'pot']]);
    await expect(market('sam', { action: 'buyers', id: 'pot' })).rejects.toThrow('sold first');
    await review('bea', 'm-sam', { rating: 4 });
    await market('sam', { action: 'status', id: 'pot', status: 'sold' });
    const { buyers } = (await market('sam', { action: 'buyers', id: 'pot' })) as { buyers: Data[] };
    expect(buyers.map((buyer) => buyer['id']).sort()).toEqual(['bea', 'bob']);
    await expect(market('sam', { action: 'buyer', id: 'pot', buyerId: 'eve' })).rejects.toThrow('wrote to you');
    await expect(market('eve', { action: 'buyers', id: 'pot' })).rejects.toThrow('no longer exists');
    await market('sam', { action: 'buyer', id: 'pot', buyerId: 'bea' });
    await expect(market('sam', { action: 'buyer', id: 'pot', buyerId: 'bob' })).rejects.toThrow('already said');
    expect(JSON.stringify(await get('marketItems/pot'))).not.toContain('bea');
    // The review she had written carries the stronger label; the stars do not change.
    expect(await get('reviews/market-seller_m-sam_bea')).toMatchObject({ evidence: 'purchase', about: 'Cooking pot', rating: 4 });
    // For sale again: nobody bought it.
    await market('sam', { action: 'status', id: 'pot', status: 'active' });
    expect(await get('marketSales/pot')).toBeUndefined();
  });

  it('lets a named buyer review without an answer, and change it after the item is gone', async () => {
    await chat('c2', ['bob', 'sam'], [['bob', 'pot']]);
    await market('sam', { action: 'status', id: 'pot', status: 'sold' });
    await market('sam', { action: 'buyer', id: 'pot', buyerId: 'bob' });
    await review('bob');
    await db.doc('marketItems/pot').delete();
    await db.doc('marketSales/pot').delete();
    expect(await review('bob', 'm-sam', { rating: 2, tags: ['not-as-described'] })).toMatchObject({ status: 'published' });
    expect(await get('reviews/market-seller_m-sam_bob')).toMatchObject({ evidence: 'purchase', about: 'Cooking pot', edited: true });
    expect(await get('reviewStats/market-seller_m-sam')).toMatchObject({ type: 'market-seller', count: 1, sum: 2 });
  });

  it("keeps a company's stars beside its followers; its managers answer but cannot hide", async () => {
    await chat('c1', ['bea', 'owner'], [['bea', 'fan', 'owner'], ['owner', null]]);
    await expect(review('bea', 'm-owner')).rejects.toThrow('answered');
    await expect(review('clerk', 'c-shop')).rejects.toThrow('own organization');
    await review('bea', 'c-shop', { rating: 3 });
    expect(await get('companyStats/akwa-shop')).toMatchObject({ followers: 7, rating: { average: 3, count: 1 } });
    const id = 'market-seller_c-shop_bea';
    const inbox = (await act('owner', { action: 'inbox', organizationId: 'shop' })) as { reviews: Data[] };
    expect(inbox.reviews).toMatchObject([{ type: 'market-seller', slug: 'akwa-shop' }]);
    await expect(act('clerk', { action: 'reply', id, text: 'Thank you!' })).rejects.toThrow('Only the seller');
    expect(await act('owner', { action: 'reply', id, text: 'Thank you!' })).toEqual({ name: 'Akwa Shop' });
    await expect(moderate('owner', { action: 'hide', id, reason: 'spam' })).rejects.toThrow('platform administrators');
    // Anyone may report a public review; the seller's own report never hides it.
    expect(await act('owner', { action: 'report', id, reason: 'private' })).toEqual({ hidden: false });
    expect(await act('eve', { action: 'report', id, reason: 'private' })).toEqual({ hidden: true });
    expect(await get('companyStats/akwa-shop')).toMatchObject({ followers: 7, rating: { count: 0 } });
    expect(await get('reviewSummaries/marketSellers')).toEqual({ sellers: {} });
  });

  it('reviews a service from a message sent on its page, and lets only its provider answer', async () => {
    const service = (uid: string, itemKey: string, extra: Data = {}) => act(uid, { action: 'save', type: 'service', itemKey, rating: 4, tags: ['on-time'], text: '', language: 'fr', ...extra });
    await chat('c1', ['bea', 'sam'], [['bea', 'pot'], ['sam', null]]);
    await expect(service('bea', 'logo')).rejects.toThrow('from its page');
    await chat('c1', ['bea', 'sam'], [['bea', 'logo', 'sam', 'service'], ['sam', null]]);
    await service('bea', 'logo');
    expect(await get('serviceListings/logo')).toMatchObject({ rating: { average: 4, count: 1 } });
    await expect(act('eve', { action: 'reply', id: 'service_logo_bea', text: 'Merci' })).rejects.toThrow('Only the seller');
    expect(await act('sam', { action: 'reply', id: 'service_logo_bea', text: 'Merci' })).toEqual({ name: 'sam Example' });
  });

  it('counts the stars of a young provider at once and holds the text for a person', async () => {
    const save = (text: string, rating = 5) => act('bea', { action: 'save', type: 'service', itemKey: 'homework', rating, tags: [], text, language: 'en' });
    const text = 'Very patient and always on time for us.';
    await chat('c1', ['bea', 'sam'], [['bea', 'homework', 'sam', 'service'], ['sam', null]]);
    expect(await save(text)).toMatchObject({ status: 'published', held: 'young-seller' });
    const id = 'service_homework_bea';
    expect(await get(`reviews/${id}`)).toMatchObject({ text: '', textPending: true, status: 'published' });
    expect(await get('serviceListings/homework')).toMatchObject({ rating: { count: 1 } });
    expect(await act('bea', { action: 'mine', id })).toMatchObject({ text });
    const { queue } = (await moderate('root', { action: 'list' })) as { queue: Data[] };
    expect(queue).toMatchObject([{ id, text, held: 'young-seller' }]);
    await moderate('root', { action: 'publish', id });
    expect(await get(`reviews/${id}`)).toMatchObject({ text, textPending: false });
    expect(await get('serviceListings/homework')).toMatchObject({ rating: { count: 1 } });
    // The same words with other stars need no second reading; new words do.
    expect(await save(text, 4)).toMatchObject({ held: null });
    expect(await save('Different words this time, please read them.', 4)).toMatchObject({ held: 'young-seller' });
  });

  it('removes what was written about a deleted seller, their stars and their sales', async () => {
    await chat('c1', ['bea', 'sam'], [['bea', 'pot'], ['sam', null]]);
    await market('sam', { action: 'status', id: 'pot', status: 'sold' });
    await market('sam', { action: 'buyer', id: 'pot', buyerId: 'bea' });
    await review('bea');
    expect(await deleteReviewsOf('sam')).toBe(1);
    expect(await get('reviewSummaries/marketSellers')).toEqual({ sellers: {} });
    for (const path of ['reviews/market-seller_m-sam_bea', 'reviewPrivate/market-seller_m-sam_bea', 'reviewStats/market-seller_m-sam', 'marketSales/pot']) {
      expect(await get(path)).toBeUndefined();
    }
  });
});
