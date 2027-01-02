/**
 * Risk It or Keep It (ZEB-PLT-STR-003, section 5) with the real functions and
 * the Firestore emulator. Invented people and questions only.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/ladder.test.ts"
 */
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { deleteApp, getApps } from '../../functions/node_modules/firebase-admin/lib/app';
import { getFirestore } from '../../functions/node_modules/firebase-admin/lib/firestore';
import { forgetRankings, ladderAction } from '../../functions/src/ladder';
import { ladderAdminAction } from '../../functions/src/ladder-admin';
import { dayOf, weekOf } from '../../functions/src/ladder-core';
import { forgetLadderPlayer, forgetLadderSettings } from '../../functions/src/ladder-store';
import { forgetCache, weeklyQuizAction } from '../../functions/src/weekly-quiz';

type Result = Record<string, any>;
const DAY = 86400000;
const realNow = Date.now.bind(Date);
/** Wednesday 6 January 2027, 12:00 in Cameroon: days around it stay in one week. */
const START = Date.UTC(2027, 0, 6, 11);
const began = realNow();
let shift = 0;
/** Only the game's code sees the moved clock: the Firestore client stalls when its own time jumps. */
const moveClock = () => vi.spyOn(Date, 'now').mockImplementation(() => {
  const caller = new Error().stack?.split('\n').slice(1).find((line) => !/ladder\.test|vitest|tinyspy/.test(line)) ?? '';
  return /functions[\\/]src[\\/]/.test(caller) ? START + realNow() - began + shift : realNow();
});

const db = () => getFirestore();
const call = async (fn: unknown, uid: string, action: string, data: Result): Promise<Result> =>
  (fn as any).run({ auth: { uid, token: { name: uid } }, data: { action, ...data }, rawRequest: {} });
const play = (uid: string, action: string, data: Result = {}) => {
  forgetRankings();
  return call(ladderAction, uid, action, data);
};
const admin = (action: string, data: Result = {}) => call(ladderAdminAction, 'boss', action, data);
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: any) {
    return String(error?.details?.id ?? error?.code ?? error).replace('ZPLT-RSK-', '');
  }
  throw new Error('Expected a refusal');
}
const t = (text: string) => ({ en: text, fr: `${text} fr` });
const questions = Array.from({ length: 8 }, (_, r) => Array.from({ length: 10 }, (_q, q) => ({
  id: `R${r + 1}-${q}`, round: r + 1, subject: 'science', text: t(`Question ${r + 1}-${q}`), choices: ['RIGHT', 'b', 'c', 'd'].map(t), why: t('WHY'),
}))).flat();
const rightOf = (state: Result) => state.game.question.choices.findIndex((choice: Result) => choice.en === 'RIGHT');
const begin = (uid: string) => play(uid, 'start', { ageOk: true });
/** Answers right until this many rounds are done. */
async function climb(uid: string, rounds: number): Promise<Result> {
  let state = await begin(uid);
  for (let round = 1; round <= rounds; round++) {
    state = await play(uid, 'answer', { round, choice: rightOf(state) });
    if (round < rounds) state = await play(uid, 'risk', { round });
  }
  return state;
}

beforeEach(async () => {
  shift = 0;
  moveClock();
  for (const name of ['ladderSettings', 'ladderBank', 'ladderPlayers', 'ladderWeeks', 'ladderStats', 'ladderReports', 'pickPlayers', 'pickNames', 'pickAudit', 'pickSettings', 'users']) await db().recursiveDelete(db().collection(name));
  await db().doc('users/boss').set({ platformRole: 'platform-admin', role: 'admin', status: 'active' });
  forgetCache();
  forgetLadderSettings();
  await admin('importQuestions', { questions });
  await admin('setOpen', { open: true, checkedBy: 'A teacher' });
});
afterAll(async () => {
  await Promise.all(getApps().map(deleteApp));
});

describe('Risk It or Keep It', () => {
  it('opens only with questions and the name of who checked them, and closes with a new list', async () => {
    expect((await play('ana', 'home')).open).toBe(true);
    await admin('importQuestions', { questions: questions.slice(0, 79) });
    expect(await admin('overview')).toMatchObject({ open: false, checkedBy: '', perRound: [10, 10, 10, 10, 10, 10, 10, 9] });
    expect(await refusal(begin('ana'))).toBe('003');
    expect(await refusal(admin('setOpen', { open: true, checkedBy: '' }))).toBe('020');
    expect(await refusal(admin('setOpen', { open: true, checkedBy: 'A teacher' }))).toBe('023');
    expect(await refusal(admin('importQuestions', { questions: [{ id: 'x' }] }))).toBe('024');
    expect(await refusal(call(ladderAdminAction, 'ana', 'questions', {}))).not.toBe('');
  });

  it('asks the age once and is closed to people under 15', async () => {
    expect(await refusal(play('ana', 'start'))).toBe('005');
    expect(await refusal(play('ana', 'start', { ageOk: false }))).toBe('004');
    // Another answer afterwards changes nothing.
    expect(await refusal(begin('ana'))).toBe('004');
    expect((await begin('ben')).game).toMatchObject({ state: 'question', round: 1, points: 100 });
    await db().doc('pickPlayers/kid').set({ birthDate: '2014-01-01' });
    expect(await refusal(begin('kid'))).toBe('004');
  });

  it('plays, risks and keeps, and never sends an answer early', async () => {
    let state = await begin('ana');
    expect(JSON.stringify(state)).not.toMatch(/WHY|"answer"|"order"/);
    state = await play('ana', 'answer', { round: 1, choice: rightOf(state) });
    expect(state.game).toMatchObject({ state: 'choice', points: 200, next: { points: 400 }, last: { right: true } });
    expect(JSON.stringify(state)).not.toContain('Question 2');
    // The points count already: closing the page now keeps them.
    expect((await play('ana', 'ranking')).places).toMatchObject([{ place: 1, points: 200, me: true }]);
    state = await play('ana', 'risk', { round: 1 });
    expect((await play('ana', 'ranking')).places).toEqual([]);
    state = await play('ana', 'answer', { round: 2, choice: rightOf(state) });
    state = await play('ana', 'keep', { round: 2 });
    expect(state).toMatchObject({ gamesLeft: 2, week: { points: 400 }, game: { state: 'over', end: 'kept', points: 400 } });
    expect((await admin('overview')).weeks[0]).toMatchObject({ games: 1, people: 1, newPeople: 1, kept: [0, 1, 0, 0, 0, 0, 0, 0] });
  });

  it('gives the same result when something is sent twice', async () => {
    const asked = await begin('ana');
    // Start again, on another phone: the same game and the same clock.
    expect((await begin('ana')).game).toEqual(asked.game);
    const [a, b] = await Promise.all([1, 2].map(() => play('ana', 'answer', { round: 1, choice: rightOf(asked) })));
    expect(a.game).toEqual(b.game);
    const [c, d] = await Promise.all([1, 2].map(() => play('ana', 'risk', { round: 1 })));
    expect(c.game).toEqual(d.game);
    const wrong = (rightOf(c) + 1) % 4;
    expect((await play('ana', 'answer', { round: 2, choice: wrong })).game.end).toBe('lost');
    // The right answer is known now: too late.
    expect((await play('ana', 'answer', { round: 2, choice: rightOf(c) })).game.end).toBe('lost');
    expect(await refusal(play('ana', 'keep', { round: 1 }))).toBe('007');
    expect(await refusal(play('ana', 'risk', { round: 2 }))).toBe('007');
    expect((await admin('overview')).weeks[0]).toMatchObject({ games: 1, lost: [0, 1, 0, 0, 0, 0, 0, 0] });
  });

  it('keeps or risks when both are pressed at once, never both', async () => {
    await climb('ana', 2);
    const results = await Promise.allSettled([play('ana', 'keep', { round: 2 }), play('ana', 'risk', { round: 2 })]);
    const { game, week } = await play('ana', 'home');
    // Kept: both replies say so. Risked: keeping is refused.
    expect(game.end === 'kept' ? [week.points, game.points] : [week.points, results[0].status, game.round]).toEqual(game.end === 'kept' ? [400, 400] : [0, 'rejected', 3]);
  });

  it('counts the time on the server', async () => {
    const state = await begin('ana');
    shift = 36000;
    const late = await play('ana', 'answer', { round: 1, choice: rightOf(state) });
    expect(late.game).toMatchObject({ end: 'lost', last: { mine: -1 } });
    await begin('ana');
    shift += 40000;
    expect((await play('ana', 'home')).game).toMatchObject({ state: 'over', end: 'lost' });
    // A forgotten game is counted once, also when a new one begins at the same moment.
    await begin('ana');
    shift += DAY;
    await begin('ana');
    expect((await admin('overview')).weeks[0]).toMatchObject({ games: 3, people: 1, lost: [3, 0, 0, 0, 0, 0, 0, 0] });
  });

  it('allows three games a day and reaches the top', async () => {
    expect((await climb('ana', 8)).game).toMatchObject({ end: 'top', points: 25600 });
    for (let i = 0; i < 2; i++) {
      await climb('ana', 1);
      await play('ana', 'keep', { round: 1 });
    }
    expect(await refusal(begin('ana'))).toBe('006');
    shift = DAY;
    const state = await climb('ana', 3);
    expect(state.week.points).toBe(25600 + 800);
    expect((await play('ana', 'ranking')).places).toMatchObject([{ points: 26400 }]);
    shift = 7 * DAY;
    expect((await play('ana', 'home')).week.points).toBe(0);
    expect((await play('ana', 'ranking')).places).toEqual([]);
    expect((await play('ana', 'ranking', { earlier: true })).places).toMatchObject([{ points: 26400 }]);
  });

  it('ranks by nickname, follows a new one, and hides who it is', async () => {
    await climb('ana', 3);
    await climb('ben', 3);
    await climb('cy', 1);
    await call(weeklyQuizAction, 'ana', 'setNickname', { nickname: 'MangoStar' });
    const { places } = await play('ben', 'ranking');
    expect(places.map((item: Result) => item.place)).toEqual([1, 1, 3]);
    expect(places.map((item: Result) => item.nickname)).toContain('MangoStar');
    expect(JSON.stringify(places)).not.toMatch(/"ana"|"uid"/);
    const line = places.find((item: Result) => item.nickname === 'MangoStar').line;
    await play('ben', 'report', { what: 'name', line, text: 'This is rude' });
    expect((await admin('overview')).reports).toMatchObject([{ what: 'name', about: 'ana', nickname: 'MangoStar' }]);
  });

  it('takes reports about a question just answered, and withdraws it', async () => {
    const state = await climb('ana', 1);
    const id = state.game.last.id;
    expect(await refusal(play('ana', 'report', { what: 'question', question: 'R8-1', text: 'Is it wrong?' }))).toBe('009');
    expect(await refusal(play('ana', 'report', { what: 'question', question: id, text: 'no' }))).toBe('010');
    await play('ana', 'report', { what: 'question', question: id, text: 'Two right answers' });
    const { reports } = await admin('overview');
    expect(reports).toMatchObject([{ question: id, text: 'Two right answers' }]);
    await admin('withdraw', { question: id });
    await admin('resolveReport', { id: reports[0].id });
    expect(await admin('overview')).toMatchObject({ perRound: [9, 10, 10, 10, 10, 10, 10, 10], reports: [] });
    expect(await refusal(admin('withdraw', { question: 'nothing' }))).toBe('021');
    await admin('withdraw', { question: id, back: true });
    expect((await admin('overview')).perRound[0]).toBe(10);
  });

  it('gives no place to an administrator who loaded the questions', async () => {
    const state = await climb('boss', 2);
    expect(state.game.ranked).toBe(false);
    await play('boss', 'keep', { round: 2 });
    expect((await play('ana', 'ranking')).places).toEqual([]);
    expect((await admin('overview')).weeks[0].games).toBe(0);
  });

  it('shows the way from the quizzes only while it is open', async () => {
    expect((await call(weeklyQuizAction, 'ana', 'list', {})).ladder).toBe(true);
    await admin('setOpen', { open: false });
    expect((await call(weeklyQuizAction, 'ana', 'home', {})).ladder).toBe(false);
  });

  it('removes everything with the account', async () => {
    await climb('ana', 2);
    const week = weekOf(dayOf(START));
    const place = db().doc(`ladderWeeks/${week}/ladderPlaces/ana`);
    expect((await place.get()).get('expireAt').toMillis()).toBeGreaterThan(START + 80 * DAY);
    await forgetLadderPlayer('ana');
    expect((await place.get()).exists).toBe(false);
    expect((await db().doc('ladderPlayers/ana').get()).exists).toBe(false);
  });
});
