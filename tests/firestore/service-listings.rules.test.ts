import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc, where } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Services marketplace (plan 3a): published listings are public, paused ones
 * only for their seller; serviceSellers/{uid} only for that member; no
 * browser writes (serviceListingAction, functions/src/service-listings.ts).
 */
describe('Zebron Firestore Security Rules - Service listings', () => {
  let testEnv: RulesTestEnvironment;
  const SELLER = 'seller-uid';
  const OTHER = 'other-uid';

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
  const anon = () => testEnv.unauthenticatedContext().firestore();
  const listing = { sellerId: SELLER, title: 'Logo design', status: 'published', createdAt: new Date(), updatedAt: new Date() };
  const seed = () => testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'serviceListings', 'live'), listing);
    await setDoc(doc(ctx.firestore(), 'serviceListings', 'paused'), { ...listing, status: 'paused' });
    await setDoc(doc(ctx.firestore(), 'serviceSellers', SELLER), { birthDate: new Date(2008, 0, 1), country: 'CM' });
  });

  it('shows published listings to everyone, paused ones to their seller only', async () => {
    await seed();
    await assertSucceeds(getDoc(doc(anon(), 'serviceListings', 'live')));
    await assertSucceeds(getDoc(doc(db(OTHER), 'serviceListings', 'live')));
    await assertFails(getDoc(doc(anon(), 'serviceListings', 'paused')));
    await assertFails(getDoc(doc(db(OTHER), 'serviceListings', 'paused')));
    await assertSucceeds(getDoc(doc(db(SELLER), 'serviceListings', 'paused')));
  });

  it('allows the directory and My services queries, not a list of everything', async () => {
    await seed();
    await assertSucceeds(getDocs(query(collection(anon(), 'serviceListings'), where('status', '==', 'published'), orderBy('createdAt', 'desc'), limit(60))));
    await assertSucceeds(getDocs(query(collection(db(SELLER), 'serviceListings'), where('sellerId', '==', SELLER), orderBy('updatedAt', 'desc'))));
    await assertFails(getDocs(query(collection(db(OTHER), 'serviceListings'), where('sellerId', '==', SELLER))));
    await assertFails(getDocs(collection(anon(), 'serviceListings')));
  });

  it('keeps the date of birth private to the seller', async () => {
    await seed();
    await assertSucceeds(getDoc(doc(db(SELLER), 'serviceSellers', SELLER)));
    await assertFails(getDoc(doc(db(OTHER), 'serviceSellers', SELLER)));
    await assertFails(getDoc(doc(anon(), 'serviceSellers', SELLER)));
  });

  it('lets platform administrators read hidden listings and reports; no one else reads reports', async () => {
    const admin = testEnv.authenticatedContext('admin-uid', { zv: 1, zpa: true }).firestore();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'serviceListings', 'hidden'), { ...listing, status: 'hidden' });
      await setDoc(doc(ctx.firestore(), 'serviceReports', 'hidden_other-uid'), { listingId: 'hidden', reporterId: OTHER, status: 'open' });
    });
    await assertFails(getDoc(doc(db(OTHER), 'serviceListings', 'hidden')));
    await assertSucceeds(getDoc(doc(db(SELLER), 'serviceListings', 'hidden')));
    await assertFails(getDoc(doc(db(OTHER), 'serviceReports', 'hidden_other-uid')));
    await assertFails(getDoc(doc(db(SELLER), 'serviceReports', 'hidden_other-uid')));
    await assertFails(setDoc(doc(db(OTHER), 'serviceReports', 'x_other-uid'), { listingId: 'x', status: 'open' }));
    await assertSucceeds(getDoc(doc(admin, 'serviceListings', 'hidden')));
    await assertSucceeds(getDoc(doc(admin, 'serviceReports', 'hidden_other-uid')));
  });

  it('refuses every browser write, even by the seller', async () => {
    await assertFails(setDoc(doc(db(SELLER), 'serviceListings', 'new'), listing));
    await assertFails(setDoc(doc(db(SELLER), 'serviceSellers', SELLER), { birthDate: new Date(2000, 0, 1), country: 'CM' }));
    await seed();
    await assertFails(updateDoc(doc(db(SELLER), 'serviceListings', 'live'), { status: 'paused' }));
    await assertFails(updateDoc(doc(db(SELLER), 'serviceListings', 'live'), { sellerUnder18: false }));
    await assertFails(deleteDoc(doc(db(SELLER), 'serviceListings', 'live')));
  });
});
