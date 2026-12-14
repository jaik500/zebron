import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Market (plan 6a): active and sold items are public, paused, expired and
 * hidden ones only for their seller (and platform administrators); reports
 * only for platform administrators; no browser writes (marketItemAction,
 * functions/src/market-items.ts). Saved items: users/{uid}/preferences/market.
 */
describe('Zebron Firestore Security Rules - Market', () => {
  let testEnv: RulesTestEnvironment;
  const SELLER = 'seller-uid';
  const OTHER = 'other-uid';
  const ADMIN = 'admin-uid';

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
  });
  afterEach(async () => {
    await testEnv.clearFirestore();
  });
  afterAll(async () => {
    await testEnv.cleanup();
  });

  const db = (uid: string) => testEnv.authenticatedContext(uid).firestore();
  const admin = () => testEnv.authenticatedContext(ADMIN, { zv: 1, zpa: true }).firestore();
  const anon = () => testEnv.unauthenticatedContext().firestore();
  const item = { sellerId: SELLER, title: 'Sofa', status: 'active', listedAt: new Date(), updatedAt: new Date() };
  const seed = () =>
    testEnv.withSecurityRulesDisabled(async (ctx) => {
      const fs = ctx.firestore();
      await setDoc(doc(fs, 'marketItems', 'live'), item);
      await setDoc(doc(fs, 'marketItems', 'sold'), { ...item, status: 'sold' });
      await setDoc(doc(fs, 'marketItems', 'paused'), { ...item, status: 'paused' });
      await setDoc(doc(fs, 'marketItems', 'hidden'), { ...item, status: 'hidden' });
      await setDoc(doc(fs, 'marketItems', 'expired'), { ...item, status: 'expired' });
      await setDoc(doc(fs, 'marketReports', 'live_other-uid'), { itemId: 'live', reporterId: OTHER, status: 'open' });
    });

  it('shows active and sold items to everyone, the others to their seller and admins', async () => {
    await seed();
    for (const id of ['live', 'sold']) {
      await assertSucceeds(getDoc(doc(anon(), 'marketItems', id)));
    }
    for (const id of ['paused', 'hidden', 'expired']) {
      await assertFails(getDoc(doc(anon(), 'marketItems', id)));
      await assertFails(getDoc(doc(db(OTHER), 'marketItems', id)));
      await assertSucceeds(getDoc(doc(db(SELLER), 'marketItems', id)));
      await assertSucceeds(getDoc(doc(admin(), 'marketItems', id)));
    }
  });

  it('allows the list, My items and admin queries, not a list of everything', async () => {
    await seed();
    await assertSucceeds(getDocs(query(collection(anon(), 'marketItems'), where('status', '==', 'active'), orderBy('listedAt', 'desc'), limit(24))));
    await assertSucceeds(getDocs(query(collection(db(SELLER), 'marketItems'), where('sellerId', '==', SELLER), orderBy('updatedAt', 'desc'))));
    await assertFails(getDocs(query(collection(db(OTHER), 'marketItems'), where('sellerId', '==', SELLER))));
    await assertFails(getDocs(collection(anon(), 'marketItems')));
    await assertSucceeds(getDocs(query(collection(admin(), 'marketItems'), where('status', '==', 'hidden'))));
  });

  it('allows Items for sale on profiles and company pages (MarketService.forSale)', async () => {
    await seed();
    await assertSucceeds(getDocs(query(collection(anon(), 'marketItems'), where('sellerId', '==', SELLER), where('status', '==', 'active'), limit(18))));
    await assertSucceeds(getDocs(query(collection(db(OTHER), 'marketItems'), where('company.slug', '==', 'shop-sarl'), where('status', '==', 'active'), limit(7))));
  });

  it('lets nobody write items from the browser', async () => {
    await seed();
    await assertFails(setDoc(doc(db(SELLER), 'marketItems', 'new'), item));
    await assertFails(updateDoc(doc(db(SELLER), 'marketItems', 'live'), { status: 'active', price: 1 }));
    await assertFails(updateDoc(doc(db(SELLER), 'marketItems', 'hidden'), { status: 'active' }));
    await assertFails(deleteDoc(doc(db(SELLER), 'marketItems', 'live')));
    await assertFails(setDoc(doc(admin(), 'marketItems', 'new'), item));
  });

  it('shows reports only to platform administrators', async () => {
    await seed();
    await assertFails(getDoc(doc(db(OTHER), 'marketReports', 'live_other-uid')));
    await assertFails(getDoc(doc(db(SELLER), 'marketReports', 'live_other-uid')));
    await assertSucceeds(getDoc(doc(admin(), 'marketReports', 'live_other-uid')));
    await assertFails(setDoc(doc(db(OTHER), 'marketReports', 'x_other-uid'), { itemId: 'x' }));
  });

  it('keeps saved items private, ids only, at most 100', async () => {
    const saved = (uid: string) => doc(db(uid), 'users', SELLER, 'preferences', 'market');
    await assertSucceeds(setDoc(saved(SELLER), { saved: ['live', 'sold'], updatedAt: serverTimestamp() }));
    await assertSucceeds(getDoc(saved(SELLER)));
    await assertFails(getDoc(saved(OTHER)));
    await assertFails(setDoc(saved(OTHER), { saved: [], updatedAt: serverTimestamp() }));
    await assertFails(setDoc(saved(SELLER), { saved: Array.from({ length: 101 }, (_, i) => `i${i}`), updatedAt: serverTimestamp() }));
    await assertFails(setDoc(saved(SELLER), { saved: [], other: true, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(saved(SELLER), { saved: 'live', updatedAt: serverTimestamp() }));
  });
});
