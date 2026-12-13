import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';

import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Company pages (companyPages/{organizationId}, firestore.rules): everyone,
 * signed in or not, reads listed pages; nobody writes them (only
 * functions/src/company-pages.ts does).
 */
describe('Zebron Firestore Security Rules - company pages', () => {
  let testEnv: RulesTestEnvironment;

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
      await setDoc(doc(db, 'companyPages/listed-org'), { name: 'Acme', slug: 'acme', listed: true });
      await setDoc(doc(db, 'companyPages/hidden-org'), { name: 'Hidden', slug: 'hidden', listed: false });
    });
  }

  it('lets anyone read listed pages, by id or by slug', async () => {
    await seed();
    const visitor = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(visitor, 'companyPages/listed-org')));
    await assertSucceeds(
      getDocs(query(collection(visitor, 'companyPages'), where('slug', '==', 'acme'), where('listed', '==', true))),
    );
  });

  it('hides pages that are not listed', async () => {
    await seed();
    const member = testEnv.authenticatedContext('member').firestore();
    await assertFails(getDoc(doc(member, 'companyPages/hidden-org')));
    await assertFails(getDocs(collection(member, 'companyPages')));
  });

  it('lets nobody write', async () => {
    const member = testEnv.authenticatedContext('member').firestore();
    await assertFails(setDoc(doc(member, 'companyPages/new-org'), { name: 'Mine', slug: 'mine', listed: true }));
  });
});
