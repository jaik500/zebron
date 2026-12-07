import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';

import {
  assertFails,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';

import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Business Operations → Partnerships: partnershipAgreements has no rules
 * (server only). Platform administrators read and write it through the
 * callables in functions/src/partnerships.ts, which check who is named on
 * a restricted agreement. Nobody reaches it from the browser, not even a
 * platform administrator. (Kept server-only also because the compiled
 * Firestore rules are at Firebase's 256,000-byte limit.)
 */
describe('Zebron Firestore Security Rules - Partnership agreements', () => {
  let testEnv: RulesTestEnvironment;

  const ADMIN = 'admin-uid';
  const MEMBER = 'member-uid';

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: {
        host: '127.0.0.1',
        port: 8080,
        rules: fs.readFileSync('firestore.rules', 'utf8'),
      },
    });
  });

  afterEach(async () => {
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  async function seed(): Promise<void> {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, `users/${ADMIN}`), { platformRole: 'platform-admin' });
      await setDoc(doc(db, `users/${MEMBER}`), { platformRole: 'user' });
      await setDoc(doc(db, 'partnershipAgreements/open'), { id: 'open', restricted: false, accessUids: [] });
    });
  }

  it('keeps every browser out, platform administrators included', async () => {
    await seed();

    for (const uid of [ADMIN, MEMBER]) {
      const db = testEnv.authenticatedContext(uid).firestore();
      await assertFails(getDoc(doc(db, 'partnershipAgreements/open')));
      await assertFails(getDocs(query(collection(db, 'partnershipAgreements'), where('restricted', '==', false))));
      await assertFails(setDoc(doc(db, 'partnershipAgreements/new'), { id: 'new', restricted: false, accessUids: [] }));
      await assertFails(deleteDoc(doc(db, 'partnershipAgreements/open')));
    }
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'partnershipAgreements/open')));
  });
});
