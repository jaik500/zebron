import { afterAll, beforeAll, describe, it } from 'vitest';

import { assertFails, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * The weekly quiz (ZEB-PLT-STR-002): no browser reads or writes its records,
 * not even a platform administrator's. Answers, winning numbers and phone
 * numbers are in them; the weekly quiz functions decide what is sent.
 */
const PATHS = [
  'pickSettings/current', 'pickTotals/current', 'pickWeekly/w1', 'pickWeekly/w1/private/content', 'pickWeekly/w1/private/board',
  'pickWeekly/w1/entries/member', 'pickWeekly/w1/numbers/1', 'pickPlayers/member', 'pickNames/etoile237', 'pickPrizePoints/w1_member',
  'pickReports/r1', 'pickAudit/a1', 'rewardPayoutNumbers/+237677123456',
];

describe('Zebron Firestore Security Rules - weekly quiz', () => {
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
      for (const path of PATHS) {
        await assertFails(getDoc(doc(person.firestore(), path)));
        await assertFails(setDoc(doc(person.firestore(), path), { uid: 'member' }));
      }
    }
  });
});
