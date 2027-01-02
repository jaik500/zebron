import { afterAll, beforeAll, describe, it } from 'vitest';

import { assertFails, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Subscriptions, invoices, receipts and the seller's details (ZEB-PLT-ARC-010):
 * no browser reads or writes them, not even an owner's or a platform
 * administrator's. subscriptionAction and the daily check do.
 */
describe('Zebron Firestore Security Rules - subscriptions', () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it('are closed to every browser', async () => {
    const people = [
      testEnv.unauthenticatedContext(),
      testEnv.authenticatedContext('owner', { zv: 1, zorg: { 'org-a': 'org_owner' } }),
      testEnv.authenticatedContext('admin', { zv: 1, zpa: true }),
    ];
    for (const person of people) {
      for (const name of ['subscriptions', 'subscriptionInvoices', 'subscriptionPayments', 'subscriptionReferences', 'platformBilling']) {
        await assertFails(getDoc(doc(person.firestore(), name, 'org-a')));
        await assertFails(setDoc(doc(person.firestore(), name, 'org-a'), { status: 'active' }));
      }
    }
  });
});
