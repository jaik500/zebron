import { afterAll, afterEach, beforeAll, beforeEach, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Member-made Groups (functions/src/member-groups.ts). A private group's
 * posts carry organizationId "group:<id>"; only its members (and platform
 * administrators) read them, their comments and the group's member list.
 * Anyone signed in finds the group itself. Group settings, invites,
 * limits and reports are server-only.
 */
describe('Zebron Firestore Security Rules - Member groups', () => {
  let testEnv: RulesTestEnvironment;

  const PRIVATE = 'douala-alumni';
  const PUBLIC = 'yaounde-runners';
  const SCOPE = `group:${PRIVATE}`;
  const MEMBER = 'member-uid';
  const PENDING = 'pending-uid';
  const OUTSIDER = 'outsider-uid';
  const ADMIN = 'admin-uid';

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
  });

  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      const group = { kind: 'group', moderatorIds: [MEMBER], memberCount: 1, pendingCount: 1, active: true, hidden: false };
      await setDoc(doc(db, 'communities', PRIVATE), { ...group, name: 'Douala Alumni', visibility: 'private' });
      await setDoc(doc(db, 'communities', PUBLIC), { ...group, name: 'Yaounde Runners', visibility: 'public' });
      for (const id of [PRIVATE, PUBLIC]) {
        await setDoc(doc(db, 'communityMembers', `${id}_${MEMBER}`), { communityId: id, userId: MEMBER, status: 'member', role: 'moderator' });
        await setDoc(doc(db, 'communityMembers', `${id}_${PENDING}`), { communityId: id, userId: PENDING, status: 'pending', role: 'member' });
      }
      await setDoc(doc(db, 'users', ADMIN), { platformRole: 'platform-admin' });
      await setDoc(doc(db, 'communityPosts', 'private-post'), post(MEMBER, { organizationId: SCOPE, createdAt: new Date() }));
      await setDoc(doc(db, 'communityPosts', 'private-post', 'comments', 'c1'), {
        postId: 'private-post', parentCommentId: null, authorId: MEMBER, author: { id: MEMBER }, content: 'Hi',
        reactionCounts: {}, status: 'published', createdAt: new Date(), updatedAt: new Date(),
      });
      await setDoc(doc(db, 'communityPosts', 'public-post'), post(MEMBER, {
        organizationId: null, country: 'CM', communityId: PUBLIC, communityName: 'Yaounde Runners', createdAt: new Date(),
      }));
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
      content: 'A post in a group',
      mediaUrls: [],
      tags: [],
      status: 'published',
      moderationStatus: 'approved',
      reactionCounts: { like: 0, love: 0, laugh: 0, celebrate: 0, support: 0, helpful: 0 },
      commentCount: 0,
      viewCount: 0,
      trendingScore: 0,
      organizationId: SCOPE,
      communityId: PRIVATE,
      communityName: 'Douala Alumni',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...overrides,
    };
  }

  /** The group page's feed query. */
  function groupFeed(uid: string, scope: string | null, groupId: string) {
    return getDocs(query(
      collection(db(uid), 'communityPosts'),
      where('organizationId', '==', scope),
      where('communityId', '==', groupId),
      where('status', '==', 'published'),
      where('moderationStatus', '==', 'approved'),
      orderBy('createdAt', 'desc'),
      limit(20),
    ));
  }

  it('anyone signed in finds a private group', async () => {
    await assertSucceeds(getDoc(doc(db(OUTSIDER), 'communities', PRIVATE)));
    await assertSucceeds(getDocs(query(collection(db(OUTSIDER), 'communities'), where('kind', '==', 'group'))));
  });

  it('only members read a private group\'s posts', async () => {
    await assertSucceeds(getDoc(doc(db(MEMBER), 'communityPosts', 'private-post')));
    await assertSucceeds(groupFeed(MEMBER, SCOPE, PRIVATE));
    await assertFails(getDoc(doc(db(OUTSIDER), 'communityPosts', 'private-post')));
    await assertFails(getDoc(doc(db(PENDING), 'communityPosts', 'private-post')));
    await assertFails(groupFeed(OUTSIDER, SCOPE, PRIVATE));
    await assertFails(groupFeed(PENDING, SCOPE, PRIVATE));
  });

  it('platform administrators read a private group\'s posts', async () => {
    await assertSucceeds(getDoc(doc(db(ADMIN), 'communityPosts', 'private-post')));
    await assertSucceeds(groupFeed(ADMIN, SCOPE, PRIVATE));
  });

  it('a public group\'s posts are public', async () => {
    await assertSucceeds(getDoc(doc(db(OUTSIDER), 'communityPosts', 'public-post')));
    await assertSucceeds(groupFeed(OUTSIDER, null, PUBLIC));
  });

  it('the public feed never returns private group posts', async () => {
    const snapshot = await getDocs(query(
      collection(db(MEMBER), 'communityPosts'),
      where('organizationId', '==', null),
      where('status', '==', 'published'),
      where('moderationStatus', '==', 'approved'),
    ));
    const ids = snapshot.docs.map((d) => d.id);
    if (ids.includes('private-post') || !ids.includes('public-post')) throw new Error(`Unexpected feed: ${ids.join(', ')}`);
  });

  it('only members read the comments of a private group\'s post', async () => {
    await assertSucceeds(getDocs(collection(db(MEMBER), 'communityPosts', 'private-post', 'comments')));
    await assertFails(getDocs(collection(db(OUTSIDER), 'communityPosts', 'private-post', 'comments')));
    await assertFails(getDoc(doc(db(PENDING), 'communityPosts', 'private-post', 'comments', 'c1')));
  });

  it('only members comment on a private group\'s post', async () => {
    async function comment(uid: string, id: string) {
      const store = db(uid);
      const batch = writeBatch(store);
      batch.set(doc(store, 'communityPosts', 'private-post', 'comments', id), {
        postId: 'private-post', parentCommentId: null, authorId: uid, author: { id: uid }, content: 'Hello',
        reactionCounts: {}, status: 'published', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      batch.update(doc(store, 'communityPosts', 'private-post'),{ commentCount: 1, lastCommentId: id, updatedAt: serverTimestamp() });
      return batch.commit();
    }
    await assertFails(comment(OUTSIDER, 'c-outsider'));
    await assertSucceeds(comment(MEMBER, 'c-member'));
  });

  it('only members read a private group\'s member list', async () => {
    const members = (uid: string) => getDocs(query(collection(db(uid), 'communityMembers'), where('communityId', '==', PRIVATE)));
    await assertSucceeds(members(MEMBER));
    await assertSucceeds(members(ADMIN));
    await assertFails(members(OUTSIDER));
    await assertFails(members(PENDING));
    await assertFails(getDoc(doc(db(OUTSIDER), 'communityMembers', `${PRIVATE}_${MEMBER}`)));
  });

  it('people read their own memberships and requests anywhere', async () => {
    await assertSucceeds(getDoc(doc(db(PENDING), 'communityMembers', `${PRIVATE}_${PENDING}`)));
    await assertSucceeds(getDocs(query(collection(db(PENDING), 'communityMembers'), where('userId', '==', PENDING))));
  });

  it('anyone signed in reads a public group\'s member list', async () => {
    await assertSucceeds(getDocs(query(collection(db(OUTSIDER), 'communityMembers'), where('communityId', '==', PUBLIC))));
  });

  it('members post in a private group with its scope; others cannot', async () => {
    await assertSucceeds(setDoc(doc(db(MEMBER), 'communityPosts', 'p1'), post(MEMBER)));
    await assertFails(setDoc(doc(db(OUTSIDER), 'communityPosts', 'p2'), post(OUTSIDER)));
    await assertFails(setDoc(doc(db(PENDING), 'communityPosts', 'p3'), post(PENDING)));
  });

  it('a group post cannot borrow another group\'s scope or carry a country', async () => {
    await assertFails(setDoc(doc(db(MEMBER), 'communityPosts', 'p4'), post(MEMBER, { organizationId: 'group:other-group' })));
    await assertFails(setDoc(doc(db(MEMBER), 'communityPosts', 'p5'), post(MEMBER, { country: 'CM' })));
  });

  it('group settings, invites, limits and reports are server-only', async () => {
    await assertFails(setDoc(doc(db(MEMBER), 'communities', 'new-group'), { kind: 'group', name: 'New' }));
    await assertFails(getDoc(doc(db(MEMBER), 'groupInvites', PRIVATE)));
    await assertFails(setDoc(doc(db(MEMBER), 'groupInvites', `${PRIVATE}_${OUTSIDER}`), { invitedBy: MEMBER }));
    await assertFails(getDoc(doc(db(MEMBER), 'groupLimits', MEMBER)));
    await assertFails(setDoc(doc(db(MEMBER), 'groupLimits', MEMBER), { limit: 100 }));
    await assertFails(setDoc(doc(db(OUTSIDER), 'groupReports', `${PRIVATE}_${OUTSIDER}`), { reason: 'spam' }));
  });
});
