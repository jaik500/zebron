import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Connections (connections/{pairId}): the two members read it; nobody
 * writes it from a browser (connectionAction, functions/src/connections.ts).
 */
describe('Zebron Firestore Security Rules - Connections', () => {
  let testEnv: RulesTestEnvironment;
  const A = 'alice-uid';
  const B = 'bob-uid';
  const C = 'carol-uid';
  const ID = `${A}_${B}`;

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
  const connection = { userIds: [A, B], requesterId: A, recipientId: B, status: 'pending', people: {} };
  const seed = () => testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'connections', ID), connection);
    await setDoc(doc(ctx.firestore(), 'connections', `${B}_${C}`), { ...connection, userIds: [B, C], requesterId: B, recipientId: C });
  });

  it('lets both members read it, and no one else', async () => {
    await seed();
    await assertSucceeds(getDoc(doc(db(A), 'connections', ID)));
    await assertSucceeds(getDoc(doc(db(B), 'connections', ID)));
    await assertFails(getDoc(doc(db(C), 'connections', ID)));
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'connections', ID)));
  });

  it('lets a member list their own connections only', async () => {
    await seed();
    await assertSucceeds(getDocs(query(collection(db(B), 'connections'), where('userIds', 'array-contains', B), where('status', '==', 'pending'))));
    await assertFails(getDocs(query(collection(db(A), 'connections'), where('userIds', 'array-contains', C))));
    await assertFails(getDocs(query(collection(db(A), 'connections'), where('recipientId', '==', A))));
  });

  it('refuses every browser write, even by the members', async () => {
    await assertFails(setDoc(doc(db(A), 'connections', ID), connection));
    await seed();
    await assertFails(updateDoc(doc(db(B), 'connections', ID), { status: 'accepted' }));
    await assertFails(deleteDoc(doc(db(A), 'connections', ID)));
  });
});
