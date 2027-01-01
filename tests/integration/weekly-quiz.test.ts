/**
 * The weekly quiz (ZEB-PLT-STR-002) from the draft to the payment, with the
 * real functions and the Firestore emulator. Invented people only.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/weekly-quiz.test.ts"
 */
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { deleteApp, getApps } from '../../functions/node_modules/firebase-admin/lib/app';
import { getFirestore } from '../../functions/node_modules/firebase-admin/lib/firestore';
import { checkQuizPointsSettled, forgetCache, forgetQuizPlayer, weeklyQuizAction } from '../../functions/src/weekly-quiz';
import { weeklyQuizAdminAction } from '../../functions/src/weekly-quiz-admin';
import { DAY_MS, HOUR_MS, listFingerprint, orderFor, seedFingerprint, winningNumbers } from '../../functions/src/weekly-quiz-core';
import { runDue } from '../../functions/src/weekly-quiz-job';

type Result = Record<string, any>;
const RIGHT = [2, 0, 3, 1, 2];
const SECRET = 'SECRET-EXPLANATION';
const REASON = 'A reason for the test';
const day = (n: number, hours = 0) => n * DAY_MS + hours * HOUR_MS;

/** Only the quiz's code sees the moved clock: the Firestore client stalls when its own time jumps. */
const realNow = Date.now.bind(Date);
let shift = 0;
function moveClock() {
  vi.spyOn(Date, 'now').mockImplementation(() => {
    const caller = new Error().stack?.split('\n').slice(1).find((line) => !/weekly-quiz\.test|vitest|tinyspy/.test(line)) ?? '';
    return realNow() + (/functions[\\/]src[\\/]weekly-quiz/.test(caller) ? shift : 0);
  });
}

const db = () => getFirestore();
const member = async (uid: string, action: string, data: Result = {}) => {
  forgetCache();
  return (weeklyQuizAction as any).run({ auth: { uid, token: {} }, data: { action, ...data }, rawRequest: {} }) as Promise<Result>;
};
const admin = (action: string, data: Result = {}, uid = 'boss') =>
  (weeklyQuizAdminAction as any).run({ auth: { uid, token: { name: uid } }, data: { action, ...data }, rawRequest: {} }) as Promise<Result>;
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: any) {
    return String(error?.details?.id ?? error?.code ?? error).replace('ZPLT-QUZ-', '');
  }
  throw new Error('Expected a refusal');
}

const questions = RIGHT.map((answer, i) => ({
  text: { en: `Question ${i}`, fr: `Question ${i} fr` },
  choices: [0, 1, 2, 3].map((c) => ({ en: `Q${i} choice ${c}`, fr: `Q${i} choix ${c}` })),
  answer, explanation: { en: SECRET, fr: SECRET },
}));

/** What a person sends for these stored answers. */
const screen = (weekId: string, uid: string, answers: number[], sizes = [4, 4, 4, 4, 4]) => {
  const order = orderFor(weekId, uid, sizes);
  return order.questions.map((question) => order.choices[question].indexOf(answers[question]));
};
const answer = (weekId: string, uid: string, answers = RIGHT, more: Result = {}) =>
  member(uid, 'submit', { weekId, answers: screen(weekId, uid, answers), ageOk: true, inCameroon: true, language: 'fr', ...more });
const phone = (n: number) => `6771234${String(n).padStart(2, '0')}`;
const details = (n: number, nickname = '', birthDate = '2000-01-02') => ({ payoutNumber: phone(n), operator: 'mtn', birthDate, acceptRules: true, nickname });

async function newQuiz(settings: Result = {}): Promise<string> {
  await admin('saveSettings', { settings: { openHours: 24, checkHours: 24, pickDays: 3, winners: 5, prizePoints: 500, minRedeem: 500, unpicked: 'draw', prizesOn: true, ...settings }, rulesChecked: true });
  const { weekId } = await admin('createQuiz');
  await admin('saveDraft', { weekId, questions, checkedBy: 'A teacher' });
  await admin('schedule', { weekId, opensAt: realNow() + shift });
  return weekId;
}

const LOGO = 'data:image/png;base64,iVBORw0KGgo=';
const sponsor = { name: 'Invented Clinic', url: 'https://www.example.com', logo: LOGO, agreement: 'AGR-SECRET-7', allowed: true };
/** A quiz that is not the Quiz of the Week, opening in `inDays` days. */
async function otherQuiz(more: Result = {}, inDays = 0): Promise<string> {
  const { weekId } = await admin('createQuiz', { kind: 'other' });
  await admin('saveAbout', { weekId, kind: 'other', title: { en: 'Healthy teeth', fr: 'Des dents saines' }, openHours: 72, sponsor, ...more });
  await admin('saveDraft', { weekId, questions, checkedBy: 'A teacher' });
  await admin('schedule', { weekId, opensAt: realNow() + shift + day(inDays) });
  return weekId;
}

describe('the weekly quiz', () => {
  beforeEach(async () => {
    shift = 0;
    moveClock();
    await Promise.all((await db().listCollections()).map((collection) => db().recursiveDelete(collection)));
    await Promise.all(['boss', 'second'].map((uid) => db().doc(`users/${uid}`).set({ platformRole: 'platform-admin' })));
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  it('never sends a right answer or a total before closing, to members or other administrators', async () => {
    const weekId = await newQuiz();
    await answer(weekId, 'early');
    const seen: string[] = [];
    for (const uid of ['ada', 'early']) {
      seen.push(JSON.stringify(await member(uid, 'state')), JSON.stringify(await member(uid, 'points')), JSON.stringify(await member(uid, 'history')));
    }
    seen.push(JSON.stringify(await admin('quiz', { weekId }, 'second')), JSON.stringify(await admin('overview', {}, 'second')), JSON.stringify(await admin('people', { weekId }, 'second')));
    const { seed } = (await db().doc(`pickWeekly/${weekId}/private/content`).get()).data() as Result;
    for (const text of seen) {
      expect(text).not.toContain(SECRET);
      expect(text).not.toContain(seed);
      expect(text).not.toMatch(/"(answer|perfect|score|counts|winning)":\s*[\d["]/);
    }
    // The record itself holds no answer, so a mistake in a reply could not send one.
    expect(JSON.stringify((await db().doc(`pickWeekly/${weekId}`).get()).data())).not.toContain(SECRET);
    expect(await refusal(member('ada', 'past', { weekId }))).toBe('001');

    // With a reason the second administrator sees them, everyone sees who did, and they can no longer play.
    await admin('reveal', { weekId, reason: REASON }, 'second');
    expect((await admin('quiz', { weekId }, 'second')).questions[0].answer).toBe(2);
    expect((await admin('quiz', { weekId })).revealed).toMatchObject([{ uid: 'second', reason: REASON }]);
    expect(await refusal(answer(weekId, 'second'))).toBe('007');
  });

  it('takes one answer per person, and none after closing', async () => {
    const weekId = await newQuiz();
    const results = await Promise.allSettled([answer(weekId, 'ada'), answer(weekId, 'ada', [0, 0, 0, 0, 0])]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(await refusal(answer(weekId, 'ada'))).toBe('005');
    expect(await refusal(member('bob', 'submit', { weekId, answers: [0, 1], ageOk: true, inCameroon: true }))).toBe('004');
    expect(await refusal(member('bob', 'submit', { weekId, answers: [0, 1, 1, 1, 1] }))).toBe('008');
    shift = day(1);
    expect(await refusal(answer(weekId, 'bob'))).toBe('006');
  });

  it('runs a whole quiz with prizes: badges, details, picks, the draw, redeeming and payment', async () => {
    const weekId = await newQuiz({ winners: 2 });
    const people = ['ada', 'bob', 'cam', 'dan'];
    for (const uid of people) await answer(weekId, uid);
    await answer(weekId, 'wrong', [2, 0, 3, 1, 0]);
    await answer(weekId, 'young', RIGHT, { ageOk: false });
    await db().doc('users/abroad').set({ currentCountry: 'France' });
    await answer(weekId, 'abroad', RIGHT, { inCameroon: true });
    await db().doc('users/helper').set({ platformRole: 'support' });
    await answer(weekId, 'helper');

    shift = day(1, 1);
    expect(await runDue()).toEqual([`${weekId}:marked`]);
    const closed = await member('ada', 'state');
    expect(closed.quiz).toMatchObject({ phase: 'checking', took: 8, perfect: 7, score: 5 });
    expect(closed.quiz.review[0]).toMatchObject({ answer: 2, mine: 2 });
    expect(closed.me).toMatchObject({ badges: 1, streak: 1 });
    expect((await member('abroad', 'state')).quiz.noPick).toBe('abroad');
    expect((await member('wrong', 'state')).quiz.score).toBe(4);
    expect(await refusal(member('ada', 'pick', { weekId, number: 1 }))).toBe('016');

    shift = day(2);
    expect(await runDue()).toEqual([`${weekId}:opened`]);
    const board = (await member('ada', 'state')).quiz.pick;
    // Only the people who may win a prize have a number.
    expect(board).toMatchObject({ numbers: 4, winning: 2, taken: [], number: 0 });
    expect(await refusal(member('wrong', 'pick', { weekId, number: 1 }))).toBe('017');
    expect(await refusal(member('young', 'pick', { weekId, number: 1 }))).toBe('017');
    expect(await refusal(member('abroad', 'pick', { weekId, number: 1 }))).toBe('017');
    expect(await refusal(member('helper', 'pick', { weekId, number: 1 }))).toBe('017');
    expect(await refusal(member('ada', 'pick', { weekId, number: 1 }))).toBe('019');

    await member('ada', 'saveDetails', details(1, 'Etoile237'));
    await member('bob', 'saveDetails', details(2));
    await member('cam', 'saveDetails', details(3, 'Kamer_Pro'));
    expect(await refusal(member('dan', 'saveDetails', details(1)))).toBe('011');
    expect(await refusal(member('dan', 'saveDetails', details(4, 'etoile-237')))).toBe('015');
    expect(await refusal(member('ada', 'pick', { weekId, number: 5 }))).toBe('020');

    const { winning, seed } = (await db().doc(`pickWeekly/${weekId}/private/content`).get()).data() as Result;
    const losing = [1, 2, 3, 4].filter((n) => !winning.includes(n));
    // Two people tap the same number at once: one gets it.
    const same = await Promise.allSettled([member('ada', 'pick', { weekId, number: winning[0] }), member('bob', 'pick', { weekId, number: winning[0] })]);
    expect(same.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    const [winner, loser] = same[0].status === 'fulfilled' ? ['ada', 'bob'] : ['bob', 'ada'];
    expect(await refusal(member(loser, 'pick', { weekId, number: winning[0] }))).toBe('021');
    expect(await member(loser, 'pick', { weekId, number: losing[0] })).toMatchObject({ won: false });
    // Sending again, or trying another number, returns the same result.
    expect(await member(loser, 'pick', { weekId, number: winning[1] })).toMatchObject({ number: losing[0], won: false, already: true });
    expect((await member(winner, 'points')).me.balance).toBe(500);

    // While the picking is open nobody learns how many prizes are left.
    const page = await admin('quiz', { weekId });
    expect(page.steps).toMatchObject({ took: 8, perfect: 7, mayPick: 4, picked: 2, won: null });
    expect(page.outcome).toBeNull();
    const rows = (await admin('people', { weekId })).rows as Result[];
    expect(rows.every((row) => row.won === '')).toBe(true);
    expect(Object.fromEntries(rows.map((row) => [row.uid, row.state]))).toEqual({ ada: 'picked', bob: 'picked', cam: 'waiting', dan: 'details', young: 'young', abroad: 'abroad', helper: 'staff' });
    expect(JSON.stringify(rows)).not.toMatch(/677|2000-01/);
    expect((await admin('overview')).money).toMatchObject({ won: 0, setAside: 1000 });

    shift = day(4, 1);
    expect(await runDue()).toEqual([`${weekId}:reminded`]);
    expect(await runDue()).toEqual([]);
    const reminder = (await db().collection('users/dan/notifications').get()).docs.map((doc) => doc.data());
    expect(reminder.some((item) => item.kind === 'quiz' && /numéro MTN ou Orange/.test(item.body))).toBe(true);
    expect((await db().collection(`users/${winner}/notifications`).get()).docs.some((doc) => /reminder/.test(doc.id))).toBe(false);

    shift = day(5, 1);
    expect(await refusal(member('cam', 'pick', { weekId, number: losing[1] }))).toBe('016');
    expect(await runDue()).toEqual([`${weekId}:closed`]);
    const done = (await member(loser, 'state')).quiz.outcome as Result;
    // The second winning number was not picked: the only person who picked and lost receives it.
    expect(done.winners).toHaveLength(2);
    expect(done.wonDraw).toBe(true);
    expect(JSON.stringify(done.winners)).not.toContain('uid');
    expect((await member(loser, 'points')).me.balance).toBe(500);
    // Anyone can repeat the calculation.
    expect(done.seed).toBe(seed);
    expect(seedFingerprint(done.seed)).toBe((await member(loser, 'state')).quiz.fingerprint);
    expect(done.list).toBe(listFingerprint(weekId, people));
    expect(winningNumbers(done.seed, weekId, done.list, 4, 2)).toEqual(done.winningNumbers);
    expect((await admin('overview')).money).toMatchObject({ won: 1000, owed: 1000, setAside: 0 });

    // Redeeming: from 500 points, once, paid by hand.
    const requestId = 'request-1';
    expect(await refusal(member(winner, 'redeem', { points: 100, requestId }))).toBe('022');
    await Promise.all([member(winner, 'redeem', { points: 500, requestId }), member(winner, 'redeem', { points: 500, requestId })]);
    expect((await member(winner, 'points')).me).toMatchObject({ balance: 0, asked: 500 });
    const { asked } = await admin('requests');
    expect(asked).toHaveLength(1);
    expect(await refusal(admin('answerRequest', { id: asked[0].id, paid: true, method: 'Airtime' }))).toBe('047');
    await admin('answerRequest', { id: asked[0].id, paid: false, reason: REASON });
    expect((await member(winner, 'points')).me).toMatchObject({ balance: 500, asked: 0 });
    await member(winner, 'redeem', { points: 500, requestId: 'request-2' });
    const second = (await admin('requests')).asked[0];
    await admin('answerRequest', { id: second.id, paid: true, method: 'Airtime', reference: 'REF1' });
    expect(await refusal(admin('answerRequest', { id: second.id, paid: true, method: 'Airtime', reference: 'REF1' }))).toBe('046');
    expect((await admin('overview')).money).toMatchObject({ won: 1000, paid: 500, owed: 500 });

    // An account with points is not deleted; afterwards the list says "former player".
    await expect(checkQuizPointsSettled(loser)).rejects.toThrow(/500 prize points/);
    await checkQuizPointsSettled(winner);
    await forgetQuizPlayer(winner);
    const list = (await member('cam', 'history')).quizzes[0].winners as Result[];
    expect(list.find((item) => item.number === winning[0])).toMatchObject({ former: true, nickname: '' });
    expect((await db().doc(`pickPrizePoints/${second.id}`).get()).get('state')).toBe('paid');

    // A win by cheating: the points go back and the prize goes to the next quiz.
    await admin('cancelWin', { weekId, number: losing[0], reason: REASON });
    expect((await member(loser, 'points')).me.balance).toBe(0);
    expect((await member('cam', 'history')).quizzes[0].winners.find((item: Result) => item.number === losing[0])).toEqual({ number: losing[0], how: 'draw', cancelled: true });
    expect((await admin('overview')).carried).toBe(1);
  }, 60000);

  it('gives every step once, also when it is repeated', async () => {
    const weekId = await newQuiz();
    await answer(weekId, 'ada');
    shift = day(1, 1);
    await Promise.all([runDue(), runDue()]);
    expect((await db().doc('pickSettings/current').get()).get('lastSeq')).toBe(1);
    expect((await member('ada', 'state')).me).toMatchObject({ badges: 1, streak: 1 });
    shift = day(5, 2);
    await runDue();
    await runDue();
    const settings = (await db().doc('pickSettings/current').get()).data() as Result;
    // One person, who did not pick: all five prizes go to the next quiz.
    expect(settings).toMatchObject({ schedule: [], lastDoneId: weekId, carried: 5 });
  });

  it('counts a withdrawn question as right for everyone', async () => {
    const weekId = await newQuiz();
    await answer(weekId, 'ada', [2, 0, 3, 1, 0]);
    await answer(weekId, 'bob', [0, 0, 3, 1, 0]);
    shift = day(1, 1);
    await runDue();
    expect((await member('ada', 'state')).me.badges).toBe(0);
    await member('bob', 'report', { weekId, what: 'question', question: 4, text: 'Two answers are right' });
    expect((await admin('reports')).reports).toMatchObject([{ what: 'question', question: 4 }]);
    await admin('withdraw', { weekId, question: 4, reason: REASON });
    const after = await member('ada', 'state');
    expect(after.quiz).toMatchObject({ phase: 'checking', perfect: 1, score: 5 });
    expect(after.me.badges).toBe(1);
    shift = day(2);
    await runDue();
    expect(await refusal(admin('withdraw', { weekId, question: 0, reason: REASON }))).toBe('044');
  });

  it('without prizes ends after the check and gives badges only', async () => {
    const weekId = await newQuiz({ prizesOn: false });
    await answer(weekId, 'ada');
    shift = day(2, 1);
    expect(await runDue()).toEqual([`${weekId}:marked`, `${weekId}:finished`]);
    const seen = await member('ada', 'state');
    expect(seen.quiz).toMatchObject({ phase: 'done', prizes: null, score: 5 });
    expect(seen.quiz.outcome).toBeUndefined();
    expect((await admin('overview')).carried).toBe(0);
  });

  it('keeps an age given under 15, and pays minors in airtime only', async () => {
    const weekId = await newQuiz();
    await answer(weekId, 'kid');
    await answer(weekId, 'teen');
    shift = day(2, 1);
    await runDue();
    const year = new Date().getUTCFullYear();
    expect(await refusal(member('kid', 'saveDetails', details(7, '', `${year - 12}-01-01`)))).toBe('012');
    expect(await refusal(member('kid', 'saveDetails', details(7)))).toBe('012');
    expect(await refusal(member('kid', 'pick', { weekId, number: 1 }))).toBe('012');
    await member('teen', 'saveDetails', details(8, '', `${year - 16}-01-01`));
    expect(await member('teen', 'pick', { weekId, number: 1 })).toMatchObject({ won: true });
    await member('teen', 'redeem', { points: 500, requestId: 'request-1' });
    const [asked] = (await admin('requests')).asked;
    expect(asked.minor).toBe(true);
    expect(await refusal(admin('answerRequest', { id: asked.id, paid: true, method: 'MTN Mobile Money', reference: 'R1' }))).toBe('049');
  });

  /** Three questions: true or false, six choices, three choices. */
  const mixed = [2, 6, 3].map((size, i) => ({
    text: { en: `Mixed ${i}`, fr: `Mélange ${i}` }, choices: Array.from({ length: size }, (_, c) => ({ en: `M${i} ${c}`, fr: `M${i} ${c} fr` })),
    answer: size - 1, explanation: { en: SECRET, fr: SECRET },
  }));
  const settings = { openHours: 24, checkHours: 24, pickDays: 3, winners: 5, prizePoints: 500, minRedeem: 500, unpicked: 'draw' };

  it('plays a quiz with other numbers of questions and choices, and a badge for two of three', async () => {
    await admin('saveSettings', { settings: { ...settings, prizesOn: false } });
    const { weekId } = await admin('createQuiz');
    expect(await admin('saveDraft', { weekId, questions: mixed, checkedBy: 'A teacher', pass: 2 })).toMatchObject({ problems: [], usedAt: [0, 0, 0] });
    await admin('schedule', { weekId, opensAt: realNow() });
    const seen = (await member('ada', 'state')).quiz;
    expect(seen).toMatchObject({ total: 3, pass: 2, version: 0 });
    expect(seen.questions.map((question: Result) => question.choices.length).sort()).toEqual([2, 3, 6]);
    const send = (uid: string, answers: number[]) => member(uid, 'submit', { weekId, version: 0, answers: screen(weekId, uid, answers, [2, 6, 3]), ageOk: true, inCameroon: true });
    await send('ada', [1, 5, 0]);
    await send('bob', [1, 0, 0]);
    expect(await refusal(member('cam', 'submit', { weekId, answers: [0, 0, 0, 0, 0], ageOk: true, inCameroon: true }))).toBe('004');
    shift = day(1, 1);
    await runDue();
    expect((await member('ada', 'state')).quiz).toMatchObject({ score: 2, perfect: 1, took: 2 });
    expect((await member('ada', 'state')).me.badges).toBe(1);
    expect((await member('bob', 'state')).me.badges).toBe(0);
    expect((await admin('quiz', { weekId })).questions[1].counts).toEqual([1, 0, 0, 0, 0, 1]);
  });

  it('can be corrected until somebody has played, and keeps its times', async () => {
    const weekId = await newQuiz({ prizesOn: false });
    const before = await admin('quiz', { weekId });
    expect(before).toMatchObject({ phase: 'open', editable: true });
    const edited = questions.map((question, i) => (i ? question : { ...question, text: { en: 'Corrected', fr: 'Corrigé' }, answer: 1 }));
    const edit = (data: Result = {}, uid = 'boss') => admin('editQuiz', { weekId, questions: edited, checkedBy: 'A teacher', ...data }, uid);
    expect(await refusal(edit({}, 'second'))).toBe('035');
    expect(await refusal(edit({ checkedBy: '' }))).toBe('037');
    expect(await refusal(edit({ questions: [] }))).toBe('037');
    // ada has the page open with the first questions.
    const old = (await member('ada', 'state')).quiz;
    await admin('withdraw', { weekId, question: 0, reason: REASON });
    await edit();
    const after = await admin('quiz', { weekId });
    expect(after).toMatchObject({ opensAt: before.opensAt, closesAt: before.closesAt, fingerprint: before.fingerprint, withdrawn: [], editable: true });
    expect(await refusal(answer(weekId, 'ada', RIGHT, { version: old.version }))).toBe('053');
    const fresh = (await member('ada', 'state', { fresh: true })).quiz;
    expect(fresh.version).toBe(1);
    expect(JSON.stringify(fresh)).toContain('Corrected');
    expect(JSON.stringify(fresh)).not.toContain(SECRET);
    await answer(weekId, 'ada', [1, 0, 3, 1, 2], { version: 1 });
    expect(await refusal(edit())).toBe('056');
    expect((await admin('quiz', { weekId })).editable).toBe(false);
    // Whoever opened the answers with a reason could have corrected it too.
    await admin('reveal', { weekId, reason: REASON }, 'second');
    expect(await refusal(edit({}, 'second'))).toBe('056');
    shift = day(1, 1);
    await runDue();
    expect((await member('ada', 'state')).quiz.score).toBe(5);
    expect(await refusal(edit())).toBe('055');
    const audit = (await db().collection('pickAudit').where('action', '==', 'editQuiz').get()).docs.map((doc) => doc.data());
    expect(audit).toMatchObject([{ changed: [1], by: 'boss' }]);
  });

  it('never compares answers with questions the person did not see, when both arrive together', async () => {
    const weekId = await newQuiz({ prizesOn: false });
    const edited = questions.map((question) => ({ ...question, answer: 0 }));
    const [sent, changed] = await Promise.allSettled([answer(weekId, 'ada', RIGHT, { version: 0 }), admin('editQuiz', { weekId, questions: edited, checkedBy: 'A teacher' })]);
    // One of the two wins, never both.
    expect([sent.status, changed.status].sort()).toEqual(['fulfilled', 'rejected']);
  });

  it('uses past quizzes again, but not their questions when there are prizes', async () => {
    const first = await newQuiz({ prizesOn: false });
    expect(await refusal(admin('createQuiz', { from: first }))).toBe('054');
    expect((await admin('pastQuestions')).questions).toEqual([]);
    await answer(first, 'ada');
    shift = day(2, 1);
    await runDue();
    const past = (await admin('pastQuestions')).questions as Result[];
    expect(past).toHaveLength(5);
    expect(past[0]).toMatchObject({ text: questions[0].text, answer: 2, took: 1, right: 1, withdrawn: false });

    const { weekId } = await admin('createQuiz', { from: first });
    const draft = await admin('quiz', { weekId });
    expect(draft).toMatchObject({ phase: 'draft', checkedBy: '', pass: 5 });
    expect(draft.questions[0]).toMatchObject({ text: questions[0].text, answer: 2 });
    expect(draft.usedAt.every((at: number) => at > 0)).toBe(true);
    await admin('saveDraft', { weekId, questions, checkedBy: 'A teacher' });
    await admin('saveSettings', { settings: { ...settings, prizesOn: true }, rulesChecked: true });
    expect(await refusal(admin('schedule', { weekId, opensAt: realNow() + shift }))).toBe('037');
    await admin('saveSettings', { settings: { ...settings, prizesOn: false } });
    await admin('schedule', { weekId, opensAt: realNow() + shift });
    // The old quiz and its badge stay as they were.
    expect((await member('ada', 'past', { weekId: first })).quiz.score).toBe(5);
    expect((await member('ada', 'state')).me.badges).toBe(1);
  });

  it('runs the Quiz of the Week and a quiz with a sponsor at the same time without mixing anything', async () => {
    const weekly = await newQuiz({ winners: 2 });
    // One quiz to play: the button opens it.
    expect((await member('ada', 'home')).quiz.weekId).toBe(weekly);
    const other = await otherQuiz();
    const coming = await otherQuiz({ sponsor: null, title: { en: 'Rivers', fr: 'Fleuves' } }, 1);

    // Two to play: the button opens the list, the Quiz of the Week first.
    const before = (await member('ada', 'home')).quizzes;
    expect(before.open.map((quiz: Result) => [quiz.weekId, quiz.answered])).toEqual([[weekly, false], [other, false]]);
    expect(before.soon.map((quiz: Result) => quiz.weekId)).toEqual([coming]);
    expect(before.open[1]).toMatchObject({ title: { en: 'Healthy teeth' }, sponsor: { name: 'Invented Clinic', url: 'https://www.example.com', logo: LOGO } });
    // Pages opened before this release still find the Quiz of the Week.
    expect((await member('ada', 'state')).quiz.weekId).toBe(weekly);

    // By its own address; a coming one shows its date and no question, a draft does not exist.
    const open = await member('ada', 'one', { weekId: other });
    expect(open.quiz).toMatchObject({ phase: 'open', kind: 'other', prizes: null });
    expect(open.quiz.questions).toHaveLength(5);
    const soon = await member('ada', 'one', { weekId: coming });
    expect(soon.quiz.phase).toBe('soon');
    expect(JSON.stringify(soon)).not.toContain('Question 0');
    const draft = (await admin('createQuiz', { kind: 'other' })).weekId;
    expect(await refusal(member('ada', 'one', { weekId: draft }))).toBe('001');
    await member('bob', 'one', { weekId: other });
    await member('ada', 'one', { weekId: other });

    await answer(weekly, 'ada');
    await answer(other, 'ada');
    await answer(other, 'cam', [0, 0, 0, 0, 0]);
    const seen = JSON.stringify([await member('ada', 'home'), await member('ada', 'list'), await member('ada', 'one', { weekId: other }), before, open]);
    expect(seen).not.toContain('AGR-SECRET');
    expect(seen).not.toContain(SECRET);

    shift = day(1, 1);
    expect(await runDue()).toEqual([`${weekly}:marked`]);
    expect((await member('ada', 'list')).finished.find((quiz: Result) => quiz.weekId === weekly)).toMatchObject({ score: 5, answered: true });
    shift = day(2);
    await runDue();
    await member('ada', 'saveDetails', details(1, 'Etoile237'));
    // The Quiz of the Week first, then the one that closes first.
    expect((await member('ada', 'list')).open.map((quiz: Result) => [quiz.weekId, quiz.mayPick])).toEqual([[weekly, true], [other, false], [coming, false]]);

    shift = day(3, 1);
    expect(await runDue()).toEqual([`${other}:marked`]);
    shift = day(4, 1);
    await runDue();
    const end = await member('ada', 'one', { weekId: other });
    expect(end.quiz).toMatchObject({ phase: 'done', took: 2, perfect: 1, score: 5 });
    expect(end.quiz.outcome).toBeUndefined();
    // Two badges, and a streak of the Quiz of the Week only.
    expect(end.me).toMatchObject({ badges: 2, streak: 1, bestStreak: 1, balance: 0 });
    expect((await db().doc('pickSettings/current').get()).data()).toMatchObject({ lastSeq: 1, carried: 1 });
    // Earlier weeks are Quizzes of the Week only.
    expect((await member('ada', 'history')).quizzes.map((quiz: Result) => quiz.weekId)).not.toContain(other);

    // Totals for the sponsor: ada and bob opened it, and cam answered without the page.
    expect((await admin('quiz', { weekId: other })).steps).toMatchObject({ opened: 2, took: 2, perfect: 1, mayPick: null });
    // A new quiz from an old one keeps the sponsor but needs its own agreement.
    const again = (await admin('createQuiz', { from: other })).weekId;
    expect((await admin('quiz', { weekId: again })).sponsor).toMatchObject({ name: 'Invented Clinic', agreement: '', allowed: false });
    expect(await refusal(admin('schedule', { weekId: again, opensAt: realNow() + shift }))).toBe('037');

    // Who opened it is deleted with the answers.
    shift = day(100);
    await runDue();
    await runDue();
    expect((await db().collection(`pickWeekly/${other}/opens`).get()).size).toBe(0);
    expect((await db().collection(`pickWeekly/${other}/entries`).get()).size).toBe(0);
  }, 30000);

  it('asks for a title, an agreement and an allowed sponsor, and limits how many quizzes are open', async () => {
    for (const wrong of [{ title: { en: 'Only English', fr: '' } }, { sponsor: { ...sponsor, agreement: '' } }, { sponsor: { ...sponsor, allowed: false } }, { sponsor: { ...sponsor, name: '' } }]) {
      expect(await refusal(otherQuiz(wrong))).toBe('037');
    }
    expect(await refusal(otherQuiz({ sponsor: { ...sponsor, url: 'javascript:alert(1)' } }))).toBe('058');
    expect(await refusal(otherQuiz({ sponsor: { ...sponsor, logo: 'data:image/svg+xml;base64,AAAA' } }))).toBe('058');
    expect(await refusal(otherQuiz({ openHours: 500 }))).toBe('058');

    await newQuiz();
    const first = await otherQuiz();
    await otherQuiz();
    expect(await refusal(otherQuiz())).toBe('057');
    // Other quizzes may overlap; a second Quiz of the Week may not.
    const week = (await admin('createQuiz')).weekId;
    await admin('saveDraft', { weekId: week, questions: questions.map((item, i) => ({ ...item, text: { en: `New ${i}`, fr: `Nouveau ${i}` } })), checkedBy: 'x' });
    expect(await refusal(admin('schedule', { weekId: week, opensAt: realNow() + DAY_MS }))).toBe('038');
    await otherQuiz({}, 4);

    // The name can be corrected while it is open; the kind and the hours stay, and the agreement cannot be removed.
    const before = await admin('quiz', { weekId: first });
    await admin('saveAbout', { weekId: first, kind: 'other', title: { en: 'Healthy teeth!', fr: 'Des dents saines !' }, openHours: 5, sponsor });
    expect(await admin('quiz', { weekId: first })).toMatchObject({ kind: 'other', closesAt: before.closesAt, openHours: 72 });
    expect(await refusal(admin('saveAbout', { weekId: first, kind: 'other', title: { en: 'A', fr: 'B' }, openHours: 72, sponsor: { ...sponsor, agreement: '' } }))).toBe('037');
    expect(await refusal(admin('saveAbout', { weekId: first, kind: 'other', title: { en: 'A', fr: 'B' }, openHours: 72, sponsor }, 'second'))).toBe('035');
  }, 30000);

  it('deletes who opened a quiz and their answers with the account', async () => {
    const other = await otherQuiz();
    await member('ada', 'one', { weekId: other });
    await answer(other, 'ada');
    await forgetQuizPlayer('ada');
    expect((await db().doc(`pickWeekly/${other}/opens/ada`).get()).exists).toBe(false);
    expect((await db().doc(`pickWeekly/${other}/entries/ada`).get()).exists).toBe(false);
  });

  it('protects the settings, the drafts and the calendar', async () => {
    const { weekId } = await admin('createQuiz');
    expect(await refusal(admin('schedule', { weekId, opensAt: realNow() }))).toBe('037');
    expect(await refusal(admin('saveDraft', { weekId, questions, checkedBy: 'x' }, 'second'))).toBe('035');
    expect(JSON.stringify(await admin('quiz', { weekId }, 'second'))).not.toContain('"questions":[');
    expect(await refusal(admin('saveSettings', { settings: { openHours: 24, checkHours: 24, pickDays: 3, winners: 5, prizePoints: 500, minRedeem: 500, unpicked: 'draw', prizesOn: true } }))).toBe('033');
    await admin('saveDraft', { weekId, questions, checkedBy: 'A teacher' });
    await admin('schedule', { weekId, opensAt: realNow() });
    const other = (await admin('createQuiz')).weekId;
    await admin('saveDraft', { weekId: other, questions, checkedBy: 'A teacher' });
    expect(await refusal(admin('schedule', { weekId: other, opensAt: realNow() + DAY_MS }))).toBe('038');
    await admin('schedule', { weekId: other, opensAt: realNow() + day(3) });
    expect(await refusal(admin('extend', { weekId, hours: 48, reason: REASON }))).toBe('038');
    expect((await admin('extend', { weekId, hours: 2, reason: REASON })).closesAt).toBeGreaterThan(realNow() + DAY_MS);
    await db().doc('users/ada').set({ role: 'user' });
    expect(await refusal(admin('overview', {}, 'ada'))).toBe('permission-denied');
    expect(await refusal((weeklyQuizAction as any).run({ data: { action: 'state' }, rawRequest: {} }))).toBe('002');
  });
});
