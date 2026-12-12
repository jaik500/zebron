import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Skill endorsements (network plan 1e):
 * communityProfiles/{userId}/endorsements/{endorserId}, written by the
 * endorser only and never on their own profile; read by signed-in members.
 */
describe('Zebron Firestore Security Rules - Skill endorsements', () => {
  let testEnv: RulesTestEnvironment;
  const OWNER = 'owner-uid';
  const FAN = 'fan-uid';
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
  const endorsement = (extra: Record<string, unknown> = {}) => ({
    skills: ['Angular', 'SQL'], displayName: 'Fan', photoUrl: '', updatedAt: serverTimestamp(), ...extra,
  });

  it('a member endorses, changes and takes back their own endorsement', async () => {
    const ref = doc(db(FAN), 'communityProfiles', OWNER, 'endorsements', FAN);
    await assertSucceeds(setDoc(ref, endorsement()));
    await assertSucceeds(setDoc(ref, endorsement({ skills: ['SQL'] })));
    await assertSucceeds(deleteDoc(ref));
  });

  it('signed-in members read endorsements; visitors do not', async () => {
    await assertSucceeds(getDoc(doc(db(OTHER), 'communityProfiles', OWNER, 'endorsements', FAN)));
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'communityProfiles', OWNER, 'endorsements', FAN)));
  });

  it('nobody endorses for someone else or themselves', async () => {
    await assertFails(setDoc(doc(db(OTHER), 'communityProfiles', OWNER, 'endorsements', FAN), endorsement()));
    await assertFails(setDoc(doc(db(OWNER), 'communityProfiles', OWNER, 'endorsements', OWNER), endorsement()));
  });

  it('only the expected fields, within limits', async () => {
    const ref = doc(db(FAN), 'communityProfiles', OWNER, 'endorsements', FAN);
    await assertFails(setDoc(ref, endorsement({ extra: true })));
    await assertFails(setDoc(ref, endorsement({ skills: Array.from({ length: 51 }, (_, i) => `s${i}`) })));
    await assertFails(setDoc(ref, endorsement({ displayName: '' })));
    await assertFails(setDoc(ref, endorsement({ skills: 'Angular' })));
  });

  it('another member cannot delete an endorsement', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'communityProfiles', OWNER, 'endorsements', FAN), { skills: ['SQL'], displayName: 'Fan' });
    });
    await assertFails(deleteDoc(doc(db(OWNER), 'communityProfiles', OWNER, 'endorsements', FAN)));
  });
});
