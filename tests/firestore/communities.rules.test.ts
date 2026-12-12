import { afterAll, afterEach, beforeAll, beforeEach, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Joinable communities (network plan 1d):
 * - communities and communityMembers: signed-in members read; only Zebron's
 *   server writes (functions/src/communities.ts).
 * - A post can name a community only when its author is a member of it.
 */
describe('Zebron Firestore Security Rules - Joinable communities', () => {
  let testEnv: RulesTestEnvironment;

  const GROUP = 'cameroon-entrepreneurs';
  const MEMBER = 'member-uid';
  const PENDING = 'pending-uid';
  const OUTSIDER = 'outsider-uid';
  const ORG = 'org-community';

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
  });

  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, 'communities', GROUP), {
        name: 'Cameroon Entrepreneurs', visibility: 'public', moderatorIds: [MEMBER], memberCount: 1, pendingCount: 1, active: true,
      });
      await setDoc(doc(db, 'communityMembers', `${GROUP}_${MEMBER}`), { communityId: GROUP, userId: MEMBER, status: 'member', role: 'moderator' });
      await setDoc(doc(db, 'communityMembers', `${GROUP}_${PENDING}`), { communityId: GROUP, userId: PENDING, status: 'pending', role: 'member' });
      await setDoc(doc(db, 'organizations', ORG), { status: 'active' });
      await setDoc(doc(db, 'organizationMemberships', `${MEMBER}_${ORG}`), { role: 'member', active: true });
    });
  });

  afterEach(async () => {
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  function db(uid: string) {
    return testEnv.authenticatedContext(uid).firestore();
  }

  function post(author: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      authorId: author,
      author: { id: author, displayName: 'Someone' },
      topicId: 'general',
      topicName: 'General',
      title: 'Hello',
      content: 'A post in a community',
      mediaUrls: [],
      tags: [],
      status: 'published',
      moderationStatus: 'approved',
      reactionCounts: { like: 0, love: 0, laugh: 0, celebrate: 0, support: 0, helpful: 0 },
      commentCount: 0,
      viewCount: 0,
      trendingScore: 0,
      organizationId: null,
      country: 'CM',
      communityId: GROUP,
      communityName: 'Cameroon Entrepreneurs',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...overrides,
    };
  }

  it('signed-in members read communities and memberships; visitors do not', async () => {
    await assertSucceeds(getDoc(doc(db(OUTSIDER), 'communities', GROUP)));
    await assertSucceeds(getDoc(doc(db(OUTSIDER), 'communityMembers', `${GROUP}_${MEMBER}`)));
    const visitor = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(visitor, 'communities', GROUP)));
  });

  it('nobody writes communities or memberships from the browser', async () => {
    await assertFails(setDoc(doc(db(OUTSIDER), 'communities', 'mine'), { name: 'Mine' }));
    await assertFails(updateDoc(doc(db(MEMBER), 'communities', GROUP), { memberCount: 99 }));
    await assertFails(setDoc(doc(db(OUTSIDER), 'communityMembers', `${GROUP}_${OUTSIDER}`), { communityId: GROUP, userId: OUTSIDER, status: 'member' }));
    await assertFails(updateDoc(doc(db(PENDING), 'communityMembers', `${GROUP}_${PENDING}`), { status: 'member' }));
    await assertFails(deleteDoc(doc(db(MEMBER), 'communityMembers', `${GROUP}_${MEMBER}`)));
  });

  it('a member posts in the community', async () => {
    await assertSucceeds(setDoc(doc(db(MEMBER), 'communityPosts', 'p1'), post(MEMBER)));
  });

  it('a pending member or an outsider cannot post in it', async () => {
    await assertFails(setDoc(doc(db(PENDING), 'communityPosts', 'p2'), post(PENDING)));
    await assertFails(setDoc(doc(db(OUTSIDER), 'communityPosts', 'p3'), post(OUTSIDER)));
  });

  it('a community post needs the community name, and is never an organization post', async () => {
    const noName = post(MEMBER);
    delete noName['communityName'];
    await assertFails(setDoc(doc(db(MEMBER), 'communityPosts', 'p4'), noName));
    const inOrganization = post(MEMBER, { organizationId: ORG });
    delete inOrganization['country'];
    await assertFails(setDoc(doc(db(MEMBER), 'communityPosts', 'p5'), inOrganization));
  });

  it('ordinary public posts still work', async () => {
    const plain = post(OUTSIDER);
    delete plain['communityId'];
    delete plain['communityName'];
    await assertSucceeds(setDoc(doc(db(OUTSIDER), 'communityPosts', 'p6'), plain));
  });
});
