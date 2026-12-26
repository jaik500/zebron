import { afterAll, beforeAll, describe, it } from 'vitest';

import { assertFails, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Prices (pricing/draft, pricing/published): no browser reads or writes them,
 * not even a platform administrator's. pricingAction and the web server do.
 */
describe('Zebron Firestore Security Rules - prices', () => {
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
      testEnv.authenticatedContext('member', { zv: 1 }),
      testEnv.authenticatedContext('admin', { zv: 1, zpa: true }),
    ];
    for (const person of people) {
      for (const id of ['draft', 'published']) {
        await assertFails(getDoc(doc(person.firestore(), 'pricing', id)));
        await assertFails(setDoc(doc(person.firestore(), 'pricing', id), { published: true }));
      }
    }
  });
});
