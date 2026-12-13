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
 * Written recommendations (communityProfiles/{userId}/recommendations/
 * {authorId}): shown ones are read by members; pending and hidden ones only
 * by the member and the author; no browser writes (recommendationAction).
 */
describe('Zebron Firestore Security Rules - Recommendations', () => {
  let testEnv: RulesTestEnvironment;
  const OWNER = 'owner-uid';
  const AUTHOR = 'author-uid';
  const OTHER = 'other-uid';
  const SECOND = 'second-uid';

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
  const path = (author: string) => ['communityProfiles', OWNER, 'recommendations', author] as const;
  const rec = (authorId: string, status: string) => ({ authorId, authorName: 'A', relationship: 'colleague', text: 'Great colleague to work with.', status });
  const seed = () => testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), ...path(AUTHOR)), rec(AUTHOR, 'pending'));
    await setDoc(doc(ctx.firestore(), ...path(SECOND)), rec(SECOND, 'shown'));
  });

  it('shows a pending recommendation only to the member and the author', async () => {
    await seed();
    await assertSucceeds(getDoc(doc(db(OWNER), ...path(AUTHOR))));
    await assertSucceeds(getDoc(doc(db(AUTHOR), ...path(AUTHOR))));
    await assertFails(getDoc(doc(db(OTHER), ...path(AUTHOR))));
  });

  it('shows accepted ones to signed-in members, not to visitors', async () => {
    await seed();
    await assertSucceeds(getDoc(doc(db(OTHER), ...path(SECOND))));
    await assertSucceeds(getDocs(query(collection(db(OTHER), 'communityProfiles', OWNER, 'recommendations'), where('status', '==', 'shown'))));
    await assertFails(getDocs(collection(db(OTHER), 'communityProfiles', OWNER, 'recommendations')));
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), ...path(SECOND))));
  });

  it('lets the member list all of theirs, and an author check one not written yet', async () => {
    await seed();
    await assertSucceeds(getDocs(collection(db(OWNER), 'communityProfiles', OWNER, 'recommendations')));
    await assertSucceeds(getDoc(doc(db(OTHER), ...path(OTHER))));
  });

  it('refuses every browser write', async () => {
    await assertFails(setDoc(doc(db(AUTHOR), ...path(AUTHOR)), rec(AUTHOR, 'shown')));
    await seed();
    await assertFails(updateDoc(doc(db(OWNER), ...path(AUTHOR)), { status: 'shown' }));
    await assertFails(deleteDoc(doc(db(OWNER), ...path(AUTHOR))));
    await assertFails(deleteDoc(doc(db(AUTHOR), ...path(AUTHOR))));
  });
});
