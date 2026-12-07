import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Policies and acceptances (ZEB-GOV-POL-001): anyone reads policies and
 * versions; people read only their own acceptances. Only
 * the server writes (functions/src/policies.ts).
 */
describe('Zebron Firestore Security Rules - Policies', () => {
  let testEnv: RulesTestEnvironment;
  const ADMIN = 'policy-admin';
  const MEMBER = 'policy-member';
  const OTHER = 'policy-other';

  const as = (uid: string) => testEnv.authenticatedContext(uid).firestore();
  const anonymous = () => testEnv.unauthenticatedContext().firestore();

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-policies-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, `users/${ADMIN}`), { platformRole: 'platform-admin', displayName: 'Admin' });
      await setDoc(doc(db, `users/${MEMBER}`), { platformRole: 'user', displayName: 'Member' });
      await setDoc(doc(db, 'policies/terms/versions/1.0'), {
        version: '1.0',
        material: true,
        summary: 'First',
        url: '/terms',
        publishedAt: Timestamp.now(),
        publishedBy: ADMIN,
      });
      await setDoc(doc(db, 'policies/terms'), { currentVersion: '1.0', requiredVersion: '1.0', updatedAt: Timestamp.now(), updatedBy: ADMIN });
      await setDoc(doc(db, `policyAcceptances/${OTHER}_terms_1.0`), {
        uid: OTHER,
        policyId: 'terms',
        version: '1.0',
        acceptedAt: Timestamp.now(),
        context: 'sign-up',
        language: 'en',
      });
    });
  });

  const acceptance = (uid: string, extra: Record<string, unknown> = {}) => ({
    uid,
    policyId: 'terms',
    version: '1.0',
    acceptedAt: serverTimestamp(),
    context: 'first-use',
    language: 'en',
    ...extra,
  });

  const publish = (uid: string, version: string, required: string | null, extra: Record<string, unknown> = {}) => {
    const db = as(uid);
    const batch = writeBatch(db);
    batch.set(doc(db, `policies/terms/versions/${version}`), {
      version,
      material: required === version,
      summary: 'Changes',
      url: '/terms',
      publishedAt: serverTimestamp(),
      publishedBy: uid,
      ...extra,
    });
    batch.set(doc(db, 'policies/terms'), { currentVersion: version, requiredVersion: required, updatedAt: serverTimestamp(), updatedBy: uid });
    return batch.commit();
  };

  it('lets anyone read policies and their versions', async () => {
    await assertSucceeds(getDoc(doc(anonymous(), 'policies/terms')));
    await assertSucceeds(getDocs(collection(anonymous(), 'policies/terms/versions')));
  });

  it('lets nobody write policies or versions directly, administrators included (the functions do)', async () => {
    await assertFails(publish(ADMIN, '2.0', '2.0'));
    await assertFails(updateDoc(doc(as(ADMIN), 'policies/terms'), { requiredVersion: null, updatedAt: serverTimestamp(), updatedBy: ADMIN }));
    await assertFails(updateDoc(doc(as(ADMIN), 'policies/terms/versions/1.0'), { summary: 'Edited' }));
    await assertFails(deleteDoc(doc(as(ADMIN), 'policies/terms/versions/1.0')));
  });

  it('lets nobody record, change or delete an acceptance directly', async () => {
    await assertFails(setDoc(doc(as(MEMBER), `policyAcceptances/${MEMBER}_terms_1.0`), acceptance(MEMBER, { ageConfirmed: true })));
    await assertFails(updateDoc(doc(as(OTHER), `policyAcceptances/${OTHER}_terms_1.0`), { version: '2.0' }));
    await assertFails(deleteDoc(doc(as(OTHER), `policyAcceptances/${OTHER}_terms_1.0`)));
  });

  it('lets people read only their own acceptances', async () => {
    await assertSucceeds(getDocs(query(collection(as(OTHER), 'policyAcceptances'), where('uid', '==', OTHER))));
    await assertFails(getDocs(query(collection(as(MEMBER), 'policyAcceptances'), where('uid', '==', OTHER))));
    await assertFails(getDocs(query(collection(anonymous(), 'policyAcceptances'), where('uid', '==', OTHER))));
    await assertFails(getDocs(collection(as(ADMIN), 'policyAcceptances')));
  });
});
