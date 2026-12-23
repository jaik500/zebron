import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

/**
 * reviewAction and moderateReview (functions/src/reviews.ts) against the
 * emulators, run with:
 *
 *   firebase emulators:exec --only firestore,auth --project zebron-rules-test \
 *     "npx vitest run tests/integration/reviews-functions.test.ts"
 *
 * Skipped without the emulators, so it never touches a real project.
 */
const EMULATED = !!process.env['FIRESTORE_EMULATOR_HOST'] && !!process.env['FIREBASE_AUTH_EMULATOR_HOST'];

type Data = Record<string, unknown>;
interface Callable {
  run(request: unknown): Promise<unknown>;
}

describe.skipIf(!EMULATED)('shared reviews functions', () => {
  let db: import('../../functions/node_modules/firebase-admin/lib/firestore').Firestore;
  let reviewAction: Callable;
  let moderateReview: Callable;
  let deleteReviewsOf: (uid: string) => Promise<number>;

  const ORG = 'org1';
  const PEOPLE = ['ada', 'ben', 'cleo', 'dan', 'admin', 'manager', 'member', 'fresh'];

  const request = (uid: string, data: Data) => ({ data, auth: { uid, token: { email_verified: true } } });
  const act = (uid: string, data: Data) => reviewAction.run(request(uid, data)) as Promise<Data>;
  const moderate = (uid: string, data: Data) => moderateReview.run(request(uid, data)) as Promise<Data>;
  const save = (uid: string, extra: Data = {}) => act(uid, { action: 'save', courseId: 'python', rating: 5, tags: ['clear'], text: '', note: '', language: 'en', ...extra });
  const get = async (path: string) => (await db.doc(path).get()).data() as Data | undefined;
  const rating = async (path: string) => (await get(path))?.['rating'];
  const id = (uid: string, key = 'python') => `course_${key}_${uid}`;

  beforeAll(async () => {
    const reviews = await import('../../functions/src/reviews');
    ({ deleteReviewsOf } = reviews);
    reviewAction = reviews.reviewAction as unknown as Callable;
    moderateReview = reviews.moderateReview as unknown as Callable;
    const { getFirestore } = await import('../../functions/node_modules/firebase-admin/lib/firestore');
    db = getFirestore();
    // Accounts made a month ago, except one.
    const { getAuth } = await import('../../functions/node_modules/firebase-admin/lib/auth');
    const made = (uid: string) => new Date(Date.now() - (uid === 'fresh' ? 1 : 30) * 86_400_000).toUTCString();
    const { errors } = await getAuth().importUsers(PEOPLE.map((uid) => ({ uid, email: `${uid}@example.com`, metadata: { creationTime: made(uid) } })));
    expect(errors).toEqual([]);
  });

  beforeEach(async () => {
    for (const name of ['reviews', 'reviewStats', 'reviewPrivate', 'reviewReports', 'siteReviews', 'communityNotifications']) {
      await db.recursiveDelete(db.collection(name));
    }
    await db.doc('users/ben/courseProgress/python-fr').delete();
    const batch = db.batch();
    const course = { status: 'published', title: 'Python', authorId: '' };
    batch.set(db.doc('courses/python'), { ...course, translations: { fr: 'python-fr' } });
    batch.set(db.doc('courses/python-fr'), { ...course, title: 'Python (fr)', translationOf: 'python', translations: { en: 'python' } });
    batch.set(db.doc(`organizations/${ORG}`), { name: 'Acme' });
    batch.set(db.doc(`organizations/${ORG}/courses/induction`), { ...course, title: 'Induction', authorId: 'manager' });
    batch.set(db.doc('users/admin'), { platformRole: 'platform-admin' });
    for (const uid of PEOPLE.filter((item) => item !== 'admin')) {
      batch.set(db.doc(`users/${uid}`), { firstName: uid, lastName: 'Example' });
      batch.set(db.doc(`users/${uid}/courseProgress/python`), { percent: 60, status: 'in_progress' });
      batch.set(db.doc(`users/${uid}/courseProgress/${ORG}__induction`), { percent: 100, status: 'completed' });
    }
    for (const [uid, role] of [['member', 'org_member'], ['manager', 'org_manager']]) {
      batch.set(db.doc(`organizationMemberships/${uid}_${ORG}`), { userId: uid, organizationId: ORG, role, active: true });
    }
    await batch.commit();
  });

  it('publishes a review and keeps one total for both languages', async () => {
    expect(await save('ada')).toMatchObject({ status: 'published', held: null });
    await db.doc('users/ben/courseProgress/python-fr').set({ percent: 100, status: 'completed' });
    await save('ben', { courseId: 'python-fr', rating: 2, tags: ['too-fast'], language: 'fr' });
    expect(await get(`reviews/${id('ada')}`)).toMatchObject({ status: 'published', authorName: 'ada E.', evidence: 'halfway', visibleTo: null, edited: false });
    expect(await get(`reviews/${id('ben')}`)).toMatchObject({ evidence: 'finished', openedId: 'python-fr' });
    expect(await get('reviewStats/course_python')).toMatchObject({ count: 2, sum: 7, stars: { 5: 1, 2: 1 }, tags: { clear: 1, 'too-fast': 1 } });
    expect(await rating('courses/python')).toEqual({ average: 3.5, count: 2 });
    expect(await rating('courses/python-fr')).toEqual({ average: 3.5, count: 2 });
  });

  it('counts an edit once, and a deletion back to nothing', async () => {
    await save('ada');
    await save('ada', { rating: 3, tags: [] });
    expect(await rating('courses/python')).toEqual({ average: 3, count: 1 });
    expect(await get(`reviews/${id('ada')}`)).toMatchObject({ edited: true });
    await act('ada', { action: 'delete', id: id('ada') });
    expect(await rating('courses/python')).toEqual({ average: 0, count: 0 });
    expect(await get(`reviews/${id('ada')}`)).toBeUndefined();
    await expect(act('ben', { action: 'delete', id: id('ada') })).rejects.toThrow('no longer exists');
  });

  it('keeps totals right when several people review at the same moment', async () => {
    await Promise.all(['ada', 'ben', 'cleo', 'dan'].map((uid, index) => save(uid, { rating: index + 2 })));
    expect(await rating('courses/python')).toEqual({ average: 3.5, count: 4 });
  });

  it('asks for half the lessons, and takes private feedback before that', async () => {
    await db.doc('users/ada/courseProgress/python').set({ percent: 20, status: 'in_progress' });
    await expect(save('ada')).rejects.toThrow('half of the lessons');
    expect(await save('ada', { rating: 0, note: 'Lesson two has no sound.' })).toMatchObject({ status: null });
    expect(await get(`reviews/${id('ada')}`)).toBeUndefined();
    expect(await act('ada', { action: 'mine', id: id('ada') })).toMatchObject({ note: 'Lesson two has no sound.' });
    const { notes } = (await moderate('admin', { action: 'list' })) as { notes: Data[] };
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ note: 'Lesson two has no sound.', percent: 20, done: false });
    expect(JSON.stringify(notes)).not.toContain('ada');
    await moderate('admin', { action: 'note', id: notes[0]['id'], at: notes[0]['at'], organizationId: null, done: true });
    expect(((await moderate('admin', { action: 'list' })) as { notes: Data[] }).notes[0]['done']).toBe(true);
    await db.doc('users/ben/courseProgress/python').delete();
    await expect(save('ben', { rating: 0, note: 'Hello there' })).rejects.toThrow('first lesson');
  });

  it("refuses the course's own side, outsiders and unverified addresses", async () => {
    await db.doc('users/admin/courseProgress/python').set({ percent: 100, status: 'completed' });
    await expect(save('admin')).rejects.toThrow('own team');
    await expect(save('manager', { courseId: 'induction', organizationId: ORG })).rejects.toThrow('own team');
    await expect(save('ada', { courseId: 'induction', organizationId: ORG })).rejects.toThrow('members of the organization');
    await expect(reviewAction.run({ data: { action: 'save', courseId: 'python', rating: 5 }, auth: { uid: 'ada', token: {} } })).rejects.toThrow('Verify your email');
    await expect(reviewAction.run({ data: { action: 'save', courseId: 'python', rating: 5 } })).rejects.toThrow('Sign in');
  });

  it('holds contact details and new accounts; publishing without them adds the stars', async () => {
    expect(await save('ada', { text: 'Great course, write to me at ada@example.com' })).toMatchObject({ status: 'held', held: 'contact' });
    expect(await save('fresh')).toMatchObject({ status: 'held', held: 'new-account' });
    expect(await rating('courses/python')).toBeUndefined();
    const { queue } = (await moderate('admin', { action: 'list' })) as { queue: Data[] };
    expect(queue).toHaveLength(2);
    await expect(moderate('ben', { action: 'publish', id: id('ada') })).rejects.toThrow('platform administrators');
    await expect(moderate('ben', { action: 'list' })).rejects.toThrow('platform administrators');
    await moderate('admin', { action: 'clean', id: id('ada') });
    expect(await get(`reviews/${id('ada')}`)).toMatchObject({ status: 'published', text: 'Great course, write to me at [removed by Zebron]' });
    expect(await rating('courses/python')).toEqual({ average: 5, count: 1 });
  });

  it('hides for a reason, tells the author why, and reads the changed review again', async () => {
    await save('ada');
    await expect(moderate('admin', { action: 'hide', id: id('ada') })).rejects.toThrow('reason');
    await moderate('admin', { action: 'hide', id: id('ada'), reason: 'spam', note: 'Not about the course.' });
    expect(await rating('courses/python')).toEqual({ average: 0, count: 0 });
    const mine = (await act('ada', { action: 'mine', id: id('ada') })) as { decision: Data };
    expect(mine.decision).toEqual({ action: 'hide', reason: 'spam', note: 'Not about the course.', side: 'zebron' });
    const notices = await db.collection('communityNotifications').where('recipientId', '==', 'ada').get();
    expect(notices.size).toBe(1);
    expect(await save('ada', { rating: 4 })).toMatchObject({ status: 'held', held: 'hidden-before' });
  });

  it('hides at once on a report about private details, once per person, and not again after a check', async () => {
    await save('ada');
    await expect(act('ada', { action: 'report', id: id('ada'), reason: 'spam' })).rejects.toThrow('your own review');
    expect(await act('ben', { action: 'report', id: id('ada'), reason: 'spam' })).toEqual({ hidden: false });
    await expect(act('ben', { action: 'report', id: id('ada'), reason: 'spam' })).rejects.toThrow('already reported');
    expect(await act('cleo', { action: 'report', id: id('ada'), reason: 'private' })).toEqual({ hidden: true });
    expect(await rating('courses/python')).toEqual({ average: 0, count: 0 });
    await moderate('admin', { action: 'publish', id: id('ada') });
    expect(await rating('courses/python')).toEqual({ average: 5, count: 1 });
    expect(await act('dan', { action: 'report', id: id('ada'), reason: 'private' })).toEqual({ hidden: false });
  });

  it("lets an organization's managers reply and hide on their own courses, and nobody else", async () => {
    const key = `${ORG}__induction`;
    await save('member', { courseId: 'induction', organizationId: ORG, rating: 2, note: 'The room was cold.' });
    expect(await get(`reviews/${id('member', key)}`)).toMatchObject({ visibleTo: ORG, status: 'published' });
    const inbox = (await act('manager', { action: 'inbox', organizationId: ORG })) as { reviews: Data[]; notes: Data[] };
    expect(inbox.reviews).toHaveLength(1);
    expect(inbox.reviews[0]).not.toHaveProperty('authorId');
    expect(inbox.notes[0]).toMatchObject({ note: 'The room was cold.', percent: null });
    await expect(act('member', { action: 'inbox', organizationId: ORG })).rejects.toThrow('managers');
    await expect(act('member', { action: 'reply', id: id('member', key), text: 'Thanks' })).rejects.toThrow('team can reply');
    expect(await act('manager', { action: 'reply', id: id('member', key), text: 'Thank you, we fixed it.' })).toEqual({ name: 'Acme' });
    expect(await get(`reviews/${id('member', key)}`)).toMatchObject({ reply: { text: 'Thank you, we fixed it.', beforeEdit: false } });
    await moderate('manager', { action: 'hide', id: id('member', key), reason: 'insult' });
    expect(await rating(`organizations/${ORG}/courses/induction`)).toEqual({ average: 0, count: 0 });
    await moderate('manager', { action: 'publish', id: id('member', key) });
    await moderate('admin', { action: 'hide', id: id('member', key), reason: 'insult' });
    await expect(moderate('manager', { action: 'publish', id: id('member', key) })).rejects.toThrow('Zebron is checking');
    await save('ada');
    await expect(moderate('manager', { action: 'hide', id: id('ada'), reason: 'spam' })).rejects.toThrow('platform administrators');
  });

  it('handles home page reviews: approved first, and every edit waits again', async () => {
    const review = { action: 'siteSave', displayName: 'Ada', about: '', rating: 5, text: 'Zebron helped me find my first job.' };
    await act('ada', review);
    expect(await get('siteReviews/ada')).toMatchObject({ status: 'pending', userId: 'ada' });
    await expect(moderate('ben', { action: 'siteDecide', id: 'ada', status: 'approved' })).rejects.toThrow('platform administrators');
    await moderate('admin', { action: 'siteDecide', id: 'ada', status: 'approved' });
    expect(await get('siteReviews/ada')).toMatchObject({ status: 'approved', reviewedBy: 'admin' });
    await act('ada', { ...review, rating: 4 });
    expect(await get('siteReviews/ada')).toMatchObject({ status: 'pending', rating: 4, reviewedBy: null });
  });

  it('removes everything a deleted user wrote, and their stars', async () => {
    await save('ada', { rating: 1, note: 'Too long.' });
    await save('ben', { rating: 5 });
    await act('ada', { action: 'report', id: id('ben'), reason: 'other' });
    await act('ada', { action: 'siteSave', displayName: 'Ada', rating: 5, text: 'Zebron helped me find my first job.' });
    expect(await deleteReviewsOf('ada')).toBe(1);
    for (const path of [`reviews/${id('ada')}`, `reviewPrivate/${id('ada')}`, `reviewReports/${id('ben')}_ada`, 'siteReviews/ada']) {
      expect(await get(path)).toBeUndefined();
    }
    expect(await rating('courses/python')).toEqual({ average: 5, count: 1 });
  });

  it('counts a course again after its stars were lost', async () => {
    await save('ada', { rating: 4 });
    await db.doc('reviewStats/course_python').delete();
    await db.doc('courses/python').set({ status: 'published', title: 'Python' });
    expect(await moderate('admin', { action: 'recount', id: id('ada') })).toEqual({ average: 4, count: 1 });
    expect(await rating('courses/python')).toEqual({ average: 4, count: 1 });
  });
});
