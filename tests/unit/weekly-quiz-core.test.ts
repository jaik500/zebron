import { describe, expect, it } from 'vitest';

import {
  CHOICES, DAY_MS, DEFAULT_SETTINGS, HOUR_MS, QUESTIONS, addBadge, answersFromScreen, checkNickname, checkRedeem, checkSettings, closePicks,
  extraWinners, listFingerprint, noPickReason, orderFor, overlaps, passFrom, phaseOf, prizeProblems, questionKey, questionProblems, questionsFrom, scoreOf, seedFingerprint, settingsFrom,
  streakNow, timesFor, winningNumbers,
} from '../../functions/src/weekly-quiz-core';
import { matchesSearch, passAfter, passChoices, postText } from '../../src/app/features/admin/pages/quiz/quiz-admin.model';

const SEED = 'a'.repeat(64);
/** Five questions with four choices, and one with three questions of 2, 6 and 3 choices. */
const FIVE = [4, 4, 4, 4, 4];
const MIXED = [2, 6, 3];
const written = (sizes: number[]) => sizes.map((size, i) => ({
  text: { en: `Q${i}`, fr: `Q${i}` }, choices: Array.from({ length: size }, (_, c) => ({ en: `c${c}`, fr: `c${c}` })), answer: 1, explanation: { en: 'e', fr: 'e' },
}));

describe('settings of the weekly quiz', () => {
  it('starts with prizes off and the values of the plan', () => {
    expect(settingsFrom(undefined)).toEqual({ openHours: 24, checkHours: 24, pickDays: 3, winners: 5, prizePoints: 500, minRedeem: 500, unpicked: 'draw', prizesOn: false, openAtOnce: 3 });
  });

  it('refuses a value outside its limits and says which are allowed', () => {
    expect(checkSettings({ ...DEFAULT_SETTINGS, openHours: 169 })).toEqual({ ok: false, message: 'Quiz stays open (hours): enter a whole number from 1 to 168.' });
    expect(checkSettings({ ...DEFAULT_SETTINGS, winners: 2.5 }).ok).toBe(false);
    // Never above 500, so that nobody's saved points get stuck.
    expect(checkSettings({ ...DEFAULT_SETTINGS, minRedeem: 501 }).ok).toBe(false);
    expect(checkSettings({ ...DEFAULT_SETTINGS, unpicked: 'other' }).ok).toBe(false);
    expect(checkSettings({ ...DEFAULT_SETTINGS }).ok).toBe(true);
  });

  it('keeps quiz, check and picking within one week when there are prizes', () => {
    expect(checkSettings({ ...DEFAULT_SETTINGS, prizesOn: true, openHours: 72, pickDays: 5 }).ok).toBe(false);
    expect(checkSettings({ ...DEFAULT_SETTINGS, prizesOn: false, openHours: 72, pickDays: 5 }).ok).toBe(true);
  });
});

describe('times', () => {
  const opens = Date.parse('2027-02-12T17:00:00Z');
  it('has no picking without prizes', () => {
    expect(timesFor(opens, DEFAULT_SETTINGS).endsAt).toBe(opens + 48 * HOUR_MS);
    expect(timesFor(opens, { ...DEFAULT_SETTINGS, prizesOn: true }).endsAt).toBe(opens + 5 * DAY_MS);
  });

  it('knows the phase from the state and the clock', () => {
    const times = timesFor(opens, { ...DEFAULT_SETTINGS, prizesOn: true });
    expect(phaseOf('scheduled', times, opens - 1)).toBe('soon');
    expect(phaseOf('scheduled', times, opens)).toBe('open');
    expect(phaseOf('scheduled', times, times.closesAt)).toBe('counting');
    expect(phaseOf('picking', times, times.endsAt - 1)).toBe('picking');
    expect(phaseOf('picking', times, times.endsAt)).toBe('counting');
  });

  it('finds two quizzes at the same time', () => {
    const a = timesFor(opens, DEFAULT_SETTINGS);
    expect(overlaps(a, timesFor(a.endsAt, DEFAULT_SETTINGS))).toBe(false);
    expect(overlaps(a, timesFor(a.endsAt - 1, DEFAULT_SETTINGS))).toBe(true);
  });
});

describe('answers', () => {
  it('gives each person their own order, always the same one', () => {
    expect(orderFor('w1', 'ada', FIVE)).toEqual(orderFor('w1', 'ada', FIVE));
    const orders = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(orderFor('w1', `person${i}`, FIVE))));
    expect(orders.size).toBe(30);
  });

  it('turns positions on the screen back into the stored answers', () => {
    const order = orderFor('w1', 'ada', FIVE);
    const right = [0, 1, 2, 3, 0];
    const sent = order.questions.map((question) => order.choices[question].indexOf(right[question]));
    expect(answersFromScreen(sent, order)).toEqual(right);
    expect(scoreOf(right, right, [])).toBe(5);
  });

  it('works with any number of questions and choices, and keeps True before False', () => {
    for (const uid of ['ada', 'bob', 'cam', 'dan']) {
      const order = orderFor('w1', uid, MIXED);
      expect(order.choices[0]).toEqual([0, 1]);
      expect(order.choices.map((list) => [...list].sort())).toEqual([[0, 1], [0, 1, 2, 3, 4, 5], [0, 1, 2]]);
      const right = [1, 5, 2];
      const sent = order.questions.map((question) => order.choices[question].indexOf(right[question]));
      expect(answersFromScreen(sent, order)).toEqual(right);
      // A third choice does not exist in a True or false question.
      const wrong = [...sent];
      wrong[order.questions.indexOf(0)] = 2;
      expect(answersFromScreen(wrong, order)).toBeNull();
      expect(answersFromScreen([...sent, 0], order)).toBeNull();
    }
  });

  it('did not change the order of quizzes with five questions and four choices', () => {
    // Fixed values: a quiz that is open during an update keeps its order.
    expect(orderFor('w1', 'ada', FIVE)).toEqual({ questions: [0, 3, 2, 4, 1], choices: [[1, 2, 3, 0], [1, 0, 2, 3], [3, 2, 1, 0], [0, 1, 3, 2], [2, 1, 3, 0]] });
  });

  it('refuses incomplete or invented answers', () => {
    const order = orderFor('w1', 'ada', FIVE);
    for (const sent of [null, [0, 1, 2, 3], [0, 1, 2, 3, 4], [0, 1, 2, 3, -1], [0, 1, 2, 3, '1']]) expect(answersFromScreen(sent, order)).toBeNull();
  });

  it('counts a withdrawn question as right for everyone', () => {
    expect(scoreOf([0, 0, 0, 0, 1], [0, 0, 0, 0, 0], [])).toBe(4);
    expect(scoreOf([0, 0, 0, 0, 1], [0, 0, 0, 0, 0], [4])).toBe(5);
  });

  it('names what is missing in a draft', () => {
    expect(questionProblems(questionsFrom([])).length).toBeGreaterThan(5);
    const full = written(FIVE);
    expect(questionProblems(questionsFrom(full))).toEqual([]);
    full[2].choices[3] = { en: 'C0', fr: 'z' };
    expect(questionProblems(questionsFrom(full))).toEqual(['Question 3: two choices are the same (English).']);
  });
});

describe('number of questions and choices', () => {
  it('starts with five questions of four choices', () => {
    const fresh = questionsFrom([]);
    expect(fresh).toHaveLength(QUESTIONS.start);
    expect(fresh.every((question) => question.choices.length === CHOICES.start)).toBe(true);
  });

  it('keeps 3 to 20 questions and 2 to 6 choices', () => {
    expect(questionsFrom(written(MIXED)).map((question) => question.choices.length)).toEqual(MIXED);
    expect(questionProblems(questionsFrom(written(MIXED)))).toEqual([]);
    expect(questionsFrom(written([4]))).toHaveLength(3);
    expect(questionsFrom(written(new Array(25).fill(4)))).toHaveLength(20);
    expect(questionsFrom(written([1, 9, 4])).map((question) => question.choices.length)).toEqual([2, 6, 4]);
    // The right answer must be one of the choices.
    expect(questionsFrom([{ ...written([2])[0], answer: 2 }])[0].answer).toBe(-1);
  });

  it('gives the badge for all answers right unless another number is chosen, never under half', () => {
    expect(passFrom(undefined, 5)).toBe(5);
    expect(passFrom(3, 5)).toBe(3);
    expect(passFrom(2, 5)).toBe(5);
    expect(passFrom(6, 5)).toBe(5);
    expect(passFrom(5, 10)).toBe(5);
  });

  it('with prizes refuses a quiz that is easy to guess, a lower badge and used questions', () => {
    const none = [0, 0, 0, 0, 0];
    expect(prizeProblems(written(FIVE), 5, none)).toEqual([]);
    expect(prizeProblems(written([2, 2, 2, 2, 2]), 5, none)).toEqual(['With prizes on, this quiz is too easy to guess. Add questions or choices.']);
    expect(prizeProblems(written(new Array(10).fill(2)), 10, [])).toEqual([]);
    expect(prizeProblems(written(new Array(9).fill(2)), 9, [])).toHaveLength(1);
    expect(prizeProblems(written(FIVE), 4, none)).toEqual(['With prizes on, the badge needs every answer right.']);
    expect(prizeProblems(written(FIVE), 5, [0, 1700000000000, 0, 0, 0])[0]).toMatch(/^Question 2: it was used in an earlier quiz/);
  });

  it('recognizes a question whatever its capitals, accents and signs', () => {
    expect(questionKey('  Où est  l’Éléphant ? ')).toBe(questionKey('ou est l elephant'));
    expect(questionKey('What is 5 + 3?')).not.toBe(questionKey('What is 5 + 4?'));
  });
});

describe('the form of a quiz', () => {
  it('keeps "all" when questions are added or removed', () => {
    expect(passChoices(5)).toEqual([3, 4, 5]);
    expect(passAfter(5, 5, 6)).toBe(6);
    expect(passAfter(3, 5, 6)).toBe(3);
    expect(passAfter(3, 5, 8)).toBe(4);
    expect(passAfter(4, 5, 3)).toBe(3);
  });

  it('finds past questions in both languages', () => {
    const item = { ...written([2])[0], text: { en: 'Which is the longest river?', fr: 'Quel est le plus long fleuve ?' }, usedAt: 1, took: 2, right: 1, withdrawn: false };
    expect(matchesSearch(item, '')).toBe(true);
    expect(matchesSearch(item, 'river LONGEST')).toBe(true);
    expect(matchesSearch(item, 'fléuve')).toBe(true);
    expect(matchesSearch(item, 'river lake')).toBe(false);
  });

  it('writes the numbers of the quiz in the post', () => {
    const text = postText({ opensAt: 0, closesAt: 0, prizes: false, winners: 5, points: 500, total: 8, pass: 6 }, 'https://example.test/community/quiz');
    expect(text).toContain('8 questions, one try');
    expect(text).toContain('6 right answers out of 8 earn a badge.');
    expect(text).toContain('6 bonnes réponses sur 8 donnent un badge.');
  });
});

describe('badges and streaks', () => {
  const none = { badges: [], streak: 0, bestStreak: 0, lastPerfectSeq: 0 };
  it('counts weeks in a row and keeps the best', () => {
    let state = addBadge(addBadge(none, 'w1', 1), 'w2', 2);
    expect(state.streak).toBe(2);
    state = addBadge(state, 'w4', 4);
    expect(state).toMatchObject({ streak: 1, bestStreak: 2 });
    expect(streakNow(state, 4)).toBe(1);
    expect(streakNow(state, 5)).toBe(0);
  });
  it('gives a badge once', () => {
    const state = addBadge(none, 'w1', 1);
    expect(addBadge(state, 'w1', 1)).toEqual(state);
  });
});

describe('hidden numbers', () => {
  it('fixes the winning numbers from the code and the list', () => {
    const list = listFingerprint('w1', ['b', 'a', 'c']);
    expect(list).toBe(listFingerprint('w1', ['c', 'b', 'a']));
    const first = winningNumbers(SEED, 'w1', list, 40, 5);
    expect(first).toEqual(winningNumbers(SEED, 'w1', list, 40, 5));
    expect(new Set(first).size).toBe(5);
    expect(first.every((n) => n >= 1 && n <= 40)).toBe(true);
    expect(seedFingerprint(SEED)).not.toContain(SEED);
  });

  it('lets every number win when there are as many prizes as people', () => {
    expect(winningNumbers(SEED, 'w1', 'x', 3, 5)).toEqual([1, 2, 3]);
  });

  it('gives every number about the same chance', () => {
    const wins = new Array(10).fill(0);
    for (let i = 0; i < 4000; i++) for (const n of winningNumbers(`${SEED}${i}`, 'w', 'l', 10, 2)) wins[n - 1]++;
    // 800 expected for each; 5 standard deviations is about 127.
    for (const count of wins) expect(Math.abs(count - 800)).toBeLessThan(127);
  });

  it('gives prizes nobody picked as the setting says', () => {
    const base = { seed: SEED, weekId: 'w', winning: [1, 2, 3], picked: [1, 7, 8, 9] };
    const draw = closePicks({ ...base, unpicked: 'draw' });
    expect(draw.extra).toHaveLength(2);
    expect(draw.extra.every((n) => [7, 8, 9].includes(n))).toBe(true);
    expect(draw.toNext).toBe(0);
    expect(closePicks({ ...base, unpicked: 'next' })).toEqual({ extra: [], toNext: 2 });
    expect(closePicks({ ...base, unpicked: 'none' })).toEqual({ extra: [], toNext: 0 });
    // Fewer people than prizes: each wins, the rest goes on.
    expect(closePicks({ ...base, picked: [7], unpicked: 'draw' })).toEqual({ extra: [7], toNext: 2 });
    expect(extraWinners(SEED, 'w', [9, 8, 7], 2)).toEqual(extraWinners(SEED, 'w', [7, 8, 9], 2));
  });
});

describe('people', () => {
  it('says why someone does not pick', () => {
    expect(noPickReason({ staff: false, ageOk: true, inCameroon: true })).toBe('');
    expect(noPickReason({ staff: true, ageOk: true, inCameroon: true })).toBe('staff');
    expect(noPickReason({ staff: false, ageOk: false, inCameroon: true })).toBe('young');
    expect(noPickReason({ staff: false, ageOk: true, inCameroon: false })).toBe('abroad');
  });

  it('accepts ordinary nicknames, also ones that contain a blocked word by chance', () => {
    for (const name of ['Etoile237', 'MathsQueen', 'Kamer_Pro', 'Monique', 'Violette', 'Grape', 'Ngué', 'Fatoumata']) expect(checkNickname(name).ok, name).toBe(true);
  });

  it('refuses numbers, addresses, insults and names of Zebron', () => {
    for (const name of ['677123456', 'a@b.cm', 'zebron_1', 'ZebronAdmin', 'Put41n', 'Player4821', 'ab', 'two words', 'www.site.cm', '', null]) expect(checkNickname(name).ok, String(name)).toBe(false);
  });

  it('checks an amount to redeem', () => {
    expect(checkRedeem(500, 1500, 500).ok).toBe(true);
    expect(checkRedeem(1500, 1500, 500).ok).toBe(true);
    expect(checkRedeem(499, 1500, 500).ok).toBe(false);
    expect(checkRedeem(2000, 1500, 500).ok).toBe(false);
    expect(checkRedeem(500.5, 1500, 500).ok).toBe(false);
    expect(checkRedeem(-500, 1500, 500).ok).toBe(false);
  });
});
