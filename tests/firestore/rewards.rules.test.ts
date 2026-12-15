import { afterAll, afterEach, beforeAll, beforeEach, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc, where } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * RondConnect rewards (functions/src/rewards.ts): the program is public,
 * a member's record and ledger are read by the member and platform admins
 * only, and nobody writes any of it from a browser: points come from the
 * server alone.
 */
describe('Zebron Firestore Security Rules - Rewards', () => {
  let testEnv: RulesTestEnvironment;
  const MEMBER = 'member-uid';
  const OTHER = 'other-uid';
  const ADMIN = 'admin-uid';

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
  });
  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'rewardProgram', 'current'), { active: true, name: 'Cameroon launch rewards' });
      await setDoc(doc(db, 'rewardMembers', MEMBER), { uid: MEMBER, enrolled: true, points: 120, payoutNumber: '+237670000000' });
      await setDoc(doc(db, 'rewardMembers', MEMBER, 'ledger', '2027-01-12'), { day: '2027-01-12', points: 40 });
      await setDoc(doc(db, 'rewardMembers', OTHER), { uid: OTHER, enrolled: true, points: 900 });
      await setDoc(doc(db, 'rewardPayoutNumbers', '+237670000000'), { uid: MEMBER });
      await setDoc(doc(db, 'rewardInviteCodes', 'ABCDEFGH'), { uid: MEMBER });
      await setDoc(doc(db, 'rewardEvents', 'companyPage_org-1'), { uid: MEMBER });
      await setDoc(doc(db, 'users', ADMIN), { platformRole: 'platform-admin' });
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
  const guest = () => testEnv.unauthenticatedContext().firestore();

  it('lets everyone, guests too, read the program but nobody write it', async () => {
    await assertSucceeds(getDoc(doc(guest(), 'rewardProgram', 'current')));
    await assertSucceeds(getDoc(doc(db(MEMBER), 'rewardProgram', 'current')));
    await assertFails(setDoc(doc(admin(), 'rewardProgram', 'current'), { active: false }));
    await assertFails(updateDoc(doc(db(MEMBER), 'rewardProgram', 'current'), { active: false }));
  });

  it('lets a member read their own record and ledger only', async () => {
    await assertSucceeds(getDoc(doc(db(MEMBER), 'rewardMembers', MEMBER)));
    await assertSucceeds(getDocs(query(collection(db(MEMBER), 'rewardMembers', MEMBER, 'ledger'), limit(14))));
    await assertFails(getDoc(doc(db(MEMBER), 'rewardMembers', OTHER)));
    await assertFails(getDoc(doc(db(OTHER), 'rewardMembers', MEMBER, 'ledger', '2027-01-12')));
    await assertFails(getDoc(doc(guest(), 'rewardMembers', MEMBER)));
  });

  it('never lets a member write points, their record or their ledger', async () => {
    await assertFails(updateDoc(doc(db(MEMBER), 'rewardMembers', MEMBER), { points: 5000 }));
    await assertFails(setDoc(doc(db(MEMBER), 'rewardMembers', MEMBER), { uid: MEMBER, points: 5000 }));
    await assertFails(setDoc(doc(db('new-uid'), 'rewardMembers', 'new-uid'), { uid: 'new-uid', enrolled: true }));
    await assertFails(setDoc(doc(db(MEMBER), 'rewardMembers', MEMBER, 'ledger', '2027-01-13'), { points: 500 }));
  });

  it('lets platform admins list members by points, but not write', async () => {
    await assertSucceeds(getDocs(query(collection(admin(), 'rewardMembers'), where('enrolled', '==', true), orderBy('points', 'desc'), limit(500))));
    await assertSucceeds(getDoc(doc(admin(), 'rewardMembers', MEMBER, 'ledger', '2027-01-12')));
    await assertFails(updateDoc(doc(admin(), 'rewardMembers', MEMBER), { points: 1 }));
    await assertFails(getDocs(query(collection(db(MEMBER), 'rewardMembers'), where('enrolled', '==', true))));
  });

  it('keeps payout numbers, invitation codes and events on the server', async () => {
    for (const ctx of [db(MEMBER), admin()]) {
      await assertFails(getDoc(doc(ctx, 'rewardPayoutNumbers', '+237670000000')));
      await assertFails(getDoc(doc(ctx, 'rewardInviteCodes', 'ABCDEFGH')));
      await assertFails(getDoc(doc(ctx, 'rewardEvents', 'companyPage_org-1')));
      await assertFails(setDoc(doc(ctx, 'rewardEvents', 'x'), { uid: MEMBER }));
    }
  });
});
