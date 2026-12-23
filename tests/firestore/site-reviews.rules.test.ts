import { afterAll, beforeAll, describe, it } from 'vitest';

import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';

import { collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc, where } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Reviews (firestore.rules; ZEB-PLT-ARC-006): browsers only read. The home
 * page's siteReviews, course reviews and their totals are written by the
 * functions reviewAction and moderateReview; private notes and reports are
 * never readable.
 */
describe('Zebron Firestore Security Rules - reviews', () => {
  let testEnv: RulesTestEnvironment;

  const AUTHOR = 'reviewAuthor';
  const OTHER = 'reviewOther';
  const MEMBER = 'reviewMember';
  const ADMIN = 'reviewAdmin';
  const ORG = 'reviewOrg';

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      const write = (path: string, data: Record<string, unknown>) => setDoc(doc(db, path), data);
      await write(`users/${ADMIN}`, { platformRole: 'platform-admin', displayName: 'Admin' });
      await write(`organizationMemberships/${MEMBER}_${ORG}`, { userId: MEMBER, organizationId: ORG, role: 'org_member', active: true });
      await write(`siteReviews/${AUTHOR}`, { userId: AUTHOR, status: 'pending', rating: 5 });
      await write('siteReviews/shown', { userId: 'shown', status: 'approved', rating: 5 });
      const review = { type: 'course', itemKey: 'python', visibleTo: null, status: 'published', authorId: AUTHOR, rating: 4, updatedAt: new Date() };
      await write(`reviews/course_python_${AUTHOR}`, review);
      await write(`reviews/course_held_${AUTHOR}`, { ...review, itemKey: 'held', status: 'held' });
      await write(`reviews/course_${ORG}__induction_${MEMBER}`, { ...review, itemKey: `${ORG}__induction`, visibleTo: ORG, authorId: MEMBER });
      await write('reviewStats/course_python', { count: 1, sum: 4, visibleTo: null });
      await write(`reviewStats/course_${ORG}__induction`, { count: 1, sum: 4, visibleTo: ORG });
      await write(`reviewPrivate/course_python_${AUTHOR}`, { note: 'Only for the team', authorId: AUTHOR });
      await write(`reviewReports/course_python_${AUTHOR}_${OTHER}`, { reason: 'spam', reporterId: OTHER });
    });
  });

  afterAll(async () => {
    await testEnv.clearFirestore();
    await testEnv.cleanup();
  });

  const as = (uid: string) => testEnv.authenticatedContext(uid).firestore();
  const anonymous = () => testEnv.unauthenticatedContext().firestore();
  type Db = ReturnType<typeof anonymous>;
  const published = (db: Db, itemKey: string, visibleTo: string | null) =>
    getDocs(
      query(
        collection(db, 'reviews'),
        where('itemKey', '==', itemKey),
        where('visibleTo', '==', visibleTo),
        where('status', '==', 'published'),
        orderBy('updatedAt', 'desc'),
        limit(3),
      ),
    );

  it('shows approved home page reviews to everyone, and the others to their author and admins', async () => {
    await assertSucceeds(getDoc(doc(anonymous(), 'siteReviews/shown')));
    await assertSucceeds(getDocs(query(collection(anonymous(), 'siteReviews'), where('status', '==', 'approved'))));
    await assertFails(getDoc(doc(anonymous(), `siteReviews/${AUTHOR}`)));
    await assertFails(getDoc(doc(as(OTHER), `siteReviews/${AUTHOR}`)));
    await assertSucceeds(getDoc(doc(as(AUTHOR), `siteReviews/${AUTHOR}`)));
    await assertSucceeds(getDoc(doc(as(OTHER), `siteReviews/${OTHER}`)));
    await assertFails(getDocs(collection(anonymous(), 'siteReviews')));
    await assertSucceeds(getDocs(collection(as(ADMIN), 'siteReviews')));
  });

  it('shows published reviews and totals of public courses to everyone', async () => {
    await assertSucceeds(getDoc(doc(anonymous(), 'reviewStats/course_python')));
    await assertSucceeds(published(anonymous(), 'python', null));
    await assertSucceeds(getDoc(doc(anonymous(), `reviews/course_python_${AUTHOR}`)));
    await assertFails(getDocs(collection(as(OTHER), 'reviews')));
  });

  it("keeps an organization's reviews to its members", async () => {
    const key = `${ORG}__induction`;
    await assertSucceeds(getDoc(doc(as(MEMBER), `reviewStats/course_${key}`)));
    await assertSucceeds(published(as(MEMBER), key, ORG));
    for (const db of [as(OTHER), anonymous()]) {
      await assertFails(getDoc(doc(db, `reviewStats/course_${key}`)));
      await assertFails(published(db, key, ORG));
      await assertFails(getDoc(doc(db, `reviews/course_${key}_${MEMBER}`)));
    }
  });

  it('shows a held review only to its author and admins, and lets a person ask for their own before there is one', async () => {
    await assertSucceeds(getDoc(doc(as(AUTHOR), `reviews/course_held_${AUTHOR}`)));
    await assertSucceeds(getDoc(doc(as(ADMIN), `reviews/course_held_${AUTHOR}`)));
    await assertFails(getDoc(doc(as(OTHER), `reviews/course_held_${AUTHOR}`)));
    await assertFails(getDoc(doc(anonymous(), `reviews/course_held_${AUTHOR}`)));
    await assertSucceeds(getDoc(doc(as(OTHER), `reviews/course_python_${OTHER}`)));
  });

  it('never shows private notes and reports, to the author or an admin either', async () => {
    for (const uid of [AUTHOR, OTHER, ADMIN]) {
      await assertFails(getDoc(doc(as(uid), `reviewPrivate/course_python_${AUTHOR}`)));
      await assertFails(getDoc(doc(as(uid), `reviewReports/course_python_${AUTHOR}_${OTHER}`)));
    }
  });

  it('refuses every write from a browser, admins included', async () => {
    for (const uid of [AUTHOR, ADMIN]) {
      const db = as(uid);
      await assertFails(setDoc(doc(db, `siteReviews/${uid}`), { userId: uid, status: 'pending', rating: 5 }));
      await assertFails(updateDoc(doc(db, `siteReviews/${AUTHOR}`), { status: 'approved' }));
      await assertFails(deleteDoc(doc(db, `siteReviews/${AUTHOR}`)));
      await assertFails(setDoc(doc(db, `reviews/course_new_${uid}`), { status: 'published', rating: 5 }));
      await assertFails(updateDoc(doc(db, `reviews/course_python_${AUTHOR}`), { rating: 1 }));
      await assertFails(deleteDoc(doc(db, `reviews/course_python_${AUTHOR}`)));
      await assertFails(updateDoc(doc(db, 'reviewStats/course_python'), { count: 500 }));
    }
  });
});
