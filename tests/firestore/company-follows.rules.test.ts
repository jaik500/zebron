import { afterAll, afterEach, beforeAll, beforeEach, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Network plan 2b: company follows (companyFollows/{uid}_{slug}, written
 * by the member), follower counts (companyStats, read by all, written by
 * functions only) and posts made as a company by its administrators.
 */
describe('Zebron Firestore Security Rules - Company follows and posts', () => {
  let testEnv: RulesTestEnvironment;
  const MEMBER = 'member-uid';
  const OTHER = 'other-uid';
  const ADMIN = 'admin-uid';
  const STAFF = 'staff-uid';
  const ORG = 'org-1';
  const PAGE = { name: 'Douala Bakery', slug: 'douala-bakery', logoUrl: '', listed: true };
  const COMPANY = { id: ORG, name: PAGE.name, slug: PAGE.slug, logoUrl: '' };

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
  });
  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'companyPages', ORG), PAGE);
      await setDoc(doc(ctx.firestore(), 'companyStats', PAGE.slug), { followers: 3 });
    });
  });
  afterEach(async () => {
    await testEnv.clearFirestore();
  });
  afterAll(async () => {
    await testEnv.cleanup();
  });

  const db = (uid: string) => testEnv.authenticatedContext(uid).firestore();
  const withRole = (uid: string, role: string) =>
    testEnv.authenticatedContext(uid, { zv: 1, zorg: { [ORG]: role } }).firestore();
  const follow = (uid: string, slug = PAGE.slug) => ({ userId: uid, slug, createdAt: serverTimestamp() });
  const post = (author: string, overrides: Record<string, unknown> = {}) => ({
    authorId: author,
    author: { id: author, displayName: 'Someone' },
    topicId: 'general',
    title: 'We are hiring',
    content: 'Two bakers wanted in Douala.',
    mediaUrls: [],
    tags: [],
    status: 'published',
    moderationStatus: 'approved',
    reactionCounts: { like: 0, love: 0, laugh: 0, celebrate: 0, support: 0, helpful: 0 },
    commentCount: 0,
    viewCount: 0,
    trendingScore: 0,
    organizationId: null,
    company: COMPANY,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  });

  it('lets a member follow and unfollow under their own id only', async () => {
    const ref = doc(db(MEMBER), 'companyFollows', `${MEMBER}_${PAGE.slug}`);
    await assertSucceeds(setDoc(ref, follow(MEMBER)));
    await assertSucceeds(getDoc(ref));
    await assertFails(getDoc(doc(db(OTHER), 'companyFollows', `${MEMBER}_${PAGE.slug}`)));
    await assertFails(deleteDoc(doc(db(OTHER), 'companyFollows', `${MEMBER}_${PAGE.slug}`)));
    await assertSucceeds(deleteDoc(ref));
  });

  it('refuses follows for someone else, with a wrong id or extra fields', async () => {
    await assertFails(setDoc(doc(db(MEMBER), 'companyFollows', `${OTHER}_${PAGE.slug}`), follow(OTHER)));
    await assertFails(setDoc(doc(db(MEMBER), 'companyFollows', `${MEMBER}_other`), follow(MEMBER)));
    await assertFails(setDoc(doc(db(MEMBER), 'companyFollows', `${MEMBER}_${PAGE.slug}`), { ...follow(MEMBER), note: 'x' }));
    await assertFails(setDoc(doc(testEnv.unauthenticatedContext().firestore(), 'companyFollows', `x_${PAGE.slug}`), follow('x')));
  });

  it('shows follower counts to everyone and lets nobody write them', async () => {
    await assertSucceeds(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'companyStats', PAGE.slug)));
    await assertFails(setDoc(doc(db(MEMBER), 'companyStats', PAGE.slug), { followers: 100 }));
  });

  it('lets an organization administrator post as its company', async () => {
    await assertSucceeds(setDoc(doc(withRole(ADMIN, 'org_admin'), 'communityPosts', 'p1'), post(ADMIN)));
    await assertSucceeds(setDoc(doc(withRole(ADMIN, 'org_owner'), 'communityPosts', 'p2'), post(ADMIN)));
  });

  it('refuses company posts by others, with a changed name, or outside the public feed', async () => {
    await assertFails(setDoc(doc(withRole(STAFF, 'org_staff'), 'communityPosts', 'p3'), post(STAFF)));
    await assertFails(setDoc(doc(db(OTHER), 'communityPosts', 'p4'), post(OTHER)));
    const admin = withRole(ADMIN, 'org_admin');
    await assertFails(setDoc(doc(admin, 'communityPosts', 'p5'), post(ADMIN, { company: { ...COMPANY, name: 'Another' } })));
    await assertFails(setDoc(doc(admin, 'communityPosts', 'p6'), post(ADMIN, { company: { ...COMPANY, extra: 1 } })));
    await assertFails(setDoc(doc(admin, 'communityPosts', 'p7'), post(ADMIN, { company: { ...COMPANY, id: 'org-2' } })));
    await assertFails(setDoc(doc(admin, 'communityPosts', 'p8'), post(ADMIN, { organizationId: ORG })));
  });

  it('still accepts ordinary posts without a company', async () => {
    const { company: _company, ...plain } = post(MEMBER);
    await assertSucceeds(setDoc(doc(db(MEMBER), 'communityPosts', 'p9'), plain));
  });
});
