import { createRequire } from 'node:module';

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { addDays, dayStartMs, doualaDay } from '../../functions/src/rewards-policy';
import { payoutRows, readMember, readProgram, type RewardMember } from '../../src/app/features/rewards/rewards.model';

/**
 * A whole RondConnect rewards campaign against the real functions and the
 * Firestore and Auth emulators: joining, invitations, the nightly points,
 * caps, tiers, fraud and payouts. Made-up members only.
 *
 * Run it with:
 *   npx firebase emulators:exec --only firestore,auth --project zebron-test
 *     "npx vitest run tests/integration/rewards-campaign.e2e.test.ts"
 *
 * Skipped without the Auth emulator, so it can never reach real accounts.
 */
const emulated = !!process.env['FIREBASE_AUTH_EMULATOR_HOST'] && !!process.env['FIRESTORE_EMULATOR_HOST'];

// The same firebase-admin copy the functions use.
const requireFromFunctions = createRequire(new URL('../../functions/package.json', import.meta.url));

type Callable = { run: (request: unknown) => Promise<Record<string, unknown>> };

describe.skipIf(!emulated)('rewards campaign, start to finish', () => {
  let rewards: Record<'rewardsAction' | 'rewardsAdminAction' | 'computeRewardPoints', Callable> & {
    recordCompanyPageListed: (id: string, owner: unknown, country: string) => Promise<void>;
  };
  let recordView: Callable;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let db: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let Timestamp: any;

  const realNow = Date.now.bind(Date);
  const TODAY = doualaDay(realNow());
  const day = (offset: number) => addDays(TODAY, offset);
  /** A moment on a day: 10:00 in Douala. */
  const at = (offset: number, hour = 10) => dayStartMs(day(offset)) + hour * 3600000;

  /**
   * Runs something as if it were that day. Only the rewards code sees the
   * moved clock: the Firestore client stalls when its own time jumps.
   */
  let shift = 0;
  async function on<T>(offset: number, work: () => Promise<T>, hour = 10): Promise<T> {
    shift = at(offset, hour) - realNow();
    vi.spyOn(Date, 'now').mockImplementation(() => {
      const caller = new Error().stack?.split('\n').slice(1).find((line) => !/rewards-campaign|vitest|tinyspy|@vitest/.test(line)) ?? '';
      return realNow() + (/functions[\\/]src[\\/]rewards/.test(caller) ? shift : 0);
    });
    try {
      return await work();
    } finally {
      shift = 0;
    }
  }
  const as = (uid: string, data: Record<string, unknown>) => ({ auth: { uid, token: {} }, data });
  const member = (uid: string, data: Record<string, unknown>) => rewards.rewardsAction.run(as(uid, data));
  const admin = (data: Record<string, unknown>) => rewards.rewardsAdminAction.run(as('boss', data));
  const night = (offset: number) => on(offset, () => rewards.computeRewardPoints.run({}), 1.5);
  /** The nightly job and an administrator's "Work out points now" at the same moment. */
  const bothRuns = (offset: number) =>
    on(offset, () => Promise.all([rewards.computeRewardPoints.run({}), admin({ action: 'runNow' })]), 1.5);
  const stored = async (uid: string): Promise<RewardMember> =>
    readMember(uid, (await db.doc(`rewardMembers/${uid}`).get()).data())!;
  const program = async () => readProgram((await db.doc('rewardProgram/current').get()).data());
  const joinForm = (payoutNumber: string, more: Record<string, unknown> = {}) => ({
    action: 'join', payoutNumber, operator: 'mtn', birthDate: '1995-04-12', acceptRules: true, ...more,
  });
  const settings = (active: boolean) => ({
    ...readProgram(undefined), active, startDate: day(-6), endDate: day(7),
  });
  const post = (id: string, authorId: string, offset: number, more: Record<string, unknown> = {}) =>
    db.doc(`communityPosts/${id}`).set({
      authorId, organizationId: null, title: id, content: 'Text', status: 'published', moderationStatus: 'approved',
      createdAt: Timestamp.fromMillis(at(offset)), ...more,
    });
  const react = (postId: string, uid: string) =>
    db.doc(`communityPosts/${postId}/reactions/${uid}`).set({ type: 'like', userId: uid });

  beforeAll(async () => {
    rewards = (await import('../../functions/src/rewards')) as unknown as typeof rewards;
    recordView = (await import('../../functions/src/community-post-view')).recordCommunityPostView as unknown as Callable;
    const firestore = requireFromFunctions('firebase-admin/firestore');
    const { getAuth } = requireFromFunctions('firebase-admin/auth');
    db = firestore.getFirestore();
    Timestamp = firestore.Timestamp;

    const host = process.env['FIRESTORE_EMULATOR_HOST'];
    await fetch(`http://${host}/emulator/v1/projects/${process.env['GCLOUD_PROJECT']}/databases/(default)/documents`, { method: 'DELETE' });

    const account = (uid: string, offset: number) => ({
      uid, displayName: uid, metadata: { creationTime: new Date(at(offset, 8)).toUTCString() },
    });
    const result = await getAuth().importUsers([
      ...['boss', 'ama', 'joel', 'kofi', 'eve', 'teen', 'child', 'fan1', 'fan2', 'fan3'].map((uid) => account(uid, -40)),
      ...['ben', 'dina'].map((uid) => account(uid, -6)),
      account('newbie', -1),
    ]);
    expect(result.errors).toEqual([]);
    await db.doc('users/boss').set({ platformRole: 'platform-admin' });
  });

  afterEach(() => vi.restoreAllMocks());

  it('lets nobody join while the campaign is off', async () => {
    await expect(member('ama', joinForm('670000001'))).rejects.toThrow('not open');
    await admin({ action: 'saveProgram', program: settings(false) });
    await expect(member('ama', joinForm('670000001'))).rejects.toThrow('not open');
    expect(await night(1)).toBeUndefined();
    expect((await program()).lastProcessedDay).toBe('');
  });

  it('lets only platform administrators change the campaign', async () => {
    await expect(rewards.rewardsAdminAction.run(as('ama', { action: 'saveProgram', program: settings(true) }))).rejects.toThrow();
    expect((await program()).active).toBe(false);
    await admin({ action: 'saveProgram', program: settings(true) });
    expect((await program()).active).toBe(true);
  });

  it('joins once per person and per number, from 15, never staff', async () => {
    await on(-6, async () => {
      await member('ama', joinForm('670 00 00 01'));
      await member('joel', joinForm('670000002'));
      await member('kofi', joinForm('690000003', { operator: 'orange' }));
      await member('teen', joinForm('670000004', { birthDate: `${Number(TODAY.slice(0, 4)) - 16}-01-01` }));

      await expect(member('ama', joinForm('670000009'))).rejects.toThrow('already joined');
      await expect(member('eve', joinForm('+237 670-000-001'))).rejects.toThrow('already used by another account');
      await expect(member('eve', joinForm('0612345678'))).rejects.toThrow('9 digits');
      await expect(member('eve', joinForm('670000005', { acceptRules: false }))).rejects.toThrow('Accept the rules');
      await expect(member('child', joinForm('670000006', { birthDate: `${Number(TODAY.slice(0, 4)) - 10}-01-01` }))).rejects.toThrow('at least 15');
      await expect(member('boss', joinForm('670000007'))).rejects.toThrow('staff');
    });
    expect((await stored('ama')).payoutNumber).toBe('+237670000001');
    expect((await stored('teen')).minor).toBe(true);
    expect((await db.doc('rewardMembers/eve').get()).exists).toBe(false);
  });

  it('two people joining with one number at the same moment: one wins', async () => {
    const tries = await on(-6, () => Promise.allSettled([
      member('fan1', joinForm('670000050')),
      member('fan2', joinForm('670000050')),
    ]));
    expect(tries.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    // The fans only react in this story: take the winner out again.
    for (const uid of ['fan1', 'fan2']) await db.doc(`rewardMembers/${uid}`).delete();
  });

  it('attaches an invitation to new accounts only, never to yourself', async () => {
    const ama = (await stored('ama')).inviteCode;
    const joel = (await stored('joel')).inviteCode;
    expect(await on(-6, () => member('ben', { action: 'attachInvite', code: ama }))).toEqual({ attached: true });
    expect(await on(-6, () => member('ben', { action: 'attachInvite', code: joel }))).toEqual({ attached: false });
    expect(await on(-6, () => member('dina', { action: 'attachInvite', code: joel }))).toEqual({ attached: true });
    expect(await on(-6, () => member('eve', { action: 'attachInvite', code: ama }))).toEqual({ attached: false });
    expect(await on(-6, () => member('ama', { action: 'attachInvite', code: ama }))).toEqual({ attached: false });
    await on(-6, () => member('ben', joinForm('670000010')));
    await on(-6, () => member('dina', joinForm('670000011')));
    for (const offset of [-5, -4]) {
      for (const uid of ['ama', 'ben', 'dina']) await on(offset, () => member(uid, { action: 'activeDay' }));
    }
    expect((await stored('ben')).activeDays).toEqual([day(-6), day(-5), day(-4)]);
    expect((await stored('ben')).invitedBy).toBe('ama');
  });

  it('works out a week of points with every rule and cap', async () => {
    // Helpful: three older accounts engaged. The same three on a second post
    // the same day, and a post with a one-day-old account, do not count.
    await post('p-good', 'ama', -3);
    await post('p-same-friends', 'ama', -3);
    await post('p-new-account', 'ama', -2);
    await post('p-group', 'ama', -3, { organizationId: 'group:x' });
    for (const id of ['p-good', 'p-same-friends', 'p-group']) {
      await react(id, 'fan1');
      await react(id, 'fan2');
      await react(id, 'ama');
      await db.doc(`communityPosts/${id}/comments/c1`).set({ authorId: 'fan3', status: 'published' });
    }
    await react('p-new-account', 'fan1');
    await react('p-new-account', 'fan2');
    await react('p-new-account', 'newbie');

    // Reach, through the real function, today.
    for (const uid of ['fan1', 'fan1', 'fan2', 'newbie', 'ama']) await recordView.run(as(uid, { postId: 'p-good' }));

    const done = (offset: number) => Timestamp.fromMillis(at(offset));
    await db.doc('users/ama/courseProgress/c1').set({ userId: 'ama', courseId: 'c1', status: 'completed', completedAt: done(-2) });
    await db.doc('users/ama/courseProgress/c1b').set({ userId: 'ama', courseId: 'c1', status: 'completed', completedAt: done(-1) });
    await db.doc('users/kofi/courseProgress/c1').set({ userId: 'kofi', courseId: 'c1', status: 'completed', completedAt: done(-2) });
    const exam = (id: string, quizId: string, scorePercentage: number, mode: string, offset: number) =>
      db.doc(`quizResults/${id}`).set({ userId: 'ama', quizId, scorePercentage, mode, completedAt: done(offset) });
    await exam('r1', 'q1', 80, 'exam', -2);
    await exam('r2', 'q1', 95, 'exam', -1);
    await exam('r3', 'q2', 69, 'exam', -2);
    await exam('r4', 'q3', 100, 'practice', -2);

    await rewards.recordCompanyPageListed('org1', 'ama', 'CM');
    await rewards.recordCompanyPageListed('org1', 'ama', 'CM');
    await rewards.recordCompanyPageListed('org2', 'joel', 'US');

    // Fraud found before the points are worked out.
    await admin({ action: 'setStatus', uid: 'kofi', status: 'void', note: 'test' });

    await night(1);

    const ama = await stored('ama');
    expect((await program()).lastProcessedDay).toBe(day(0));
    expect(ama.byAction).toEqual({ helpful: 20, reach: 2, course: 40, exam: 60, companyPage: 150, activeWeek: 30 });
    expect(ama.points).toBe(302);
    expect(ama.qualified).toBe(true);
    expect((await stored('kofi')).points).toBe(0);
    expect((await stored('joel')).qualified).toBe(false);

    const ledger = await db.collection('rewardMembers/ama/ledger').get();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(ledger.docs.reduce((sum: number, doc: any) => sum + doc.get('points'), 0)).toBe(302);
  });

  it('never counts a day twice, even when two runs overlap', async () => {
    await night(1);
    await bothRuns(1);
    expect((await stored('ama')).points).toBe(302);
  });

  it('pays for an invited member once they qualify, and keeps it for an inviter who qualifies later', async () => {
    // Ben and Dina each do something real; they are 7 days old tomorrow.
    await post('p-ben', 'ben', -5);
    await post('p-dina', 'dina', -5);
    await bothRuns(2);
    expect((await stored('ben')).qualified).toBe(true);
    expect((await stored('ama')).byAction.invite).toBe(100);
    expect((await stored('ama')).points).toBe(402);

    // Joel invited Dina but has done nothing yet: no points so far.
    expect((await stored('joel')).points).toBe(0);
    await post('p-joel', 'joel', 2);
    await night(3);
    expect((await stored('joel')).qualified).toBe(true);
    expect((await stored('joel')).byAction.invite).toBe(100);

    await night(4);
    expect((await stored('ama')).byAction.invite).toBe(100);
    expect((await stored('joel')).byAction.invite).toBe(100);
  });

  it('catches up after missed nights and stops on the last day', async () => {
    await night(30);
    expect((await program()).lastProcessedDay).toBe(day(7));
    await night(31);
    expect((await program()).lastProcessedDay).toBe(day(7));
    await expect(on(8, () => member('eve', joinForm('670000020')))).rejects.toThrow('not open');
  });

  it('lists what is due, and pays each member once', async () => {
    const list = async () => {
      const snap = await db.collection('rewardMembers').where('enrolled', '==', true).orderBy('points', 'desc').get();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return payoutRows(snap.docs.map((doc: any) => readMember(doc.id, doc.data())!), await program());
    };
    const due = async (uid: string) => (await list()).find((row) => row.member.uid === uid)!.due;

    // Top prize for Ama (Bronze reached); nothing for Joel (100 points) or Kofi (void).
    expect(await due('ama')).toBe(50000);
    expect(await due('joel')).toBe(0);
    expect(await due('kofi')).toBe(0);

    const pay = (uid: string, more: Record<string, unknown> = {}) =>
      admin({ action: 'markPaid', uid, amountFcfa: 50000, method: 'MTN Mobile Money', reference: 'T1', ...more });
    await expect(rewards.rewardsAdminAction.run(as('ama', { action: 'markPaid', uid: 'ama', amountFcfa: 1, method: 'x' }))).rejects.toThrow();
    await expect(pay('ama', { amountFcfa: 0 })).rejects.toThrow('amount');
    await expect(pay('kofi')).rejects.toThrow('cannot be paid');
    await expect(pay('nobody')).rejects.toThrow('not in the rewards');

    await pay('ama');
    expect(await due('ama')).toBe(0);
    await expect(pay('ama', { reference: 'T2' })).rejects.toThrow('already marked as paid');
    expect((await stored('ama')).payout?.reference).toBe('T1');
    // A typing mistake can still be corrected, on purpose.
    await pay('ama', { amountFcfa: 5000, replace: true });
    expect((await stored('ama')).payout?.amountFcfa).toBe(5000);
  });
});
