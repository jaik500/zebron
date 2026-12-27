import { describe, expect, it } from 'vitest';

import {
  CHOICES, DAY_MS, DEFAULT_SETTINGS, HOUR_MS, QUESTIONS, addBadge, answersFromScreen, checkNickname, checkRedeem, checkSettings, closePicks,
  extraWinners, listFingerprint, noPickReason, orderFor, overlaps, phaseOf, questionProblems, questionsFrom, scoreOf, seedFingerprint, settingsFrom,
  streakNow, timesFor, winningNumbers,
} from '../../functions/src/weekly-quiz-core';

const SEED = 'a'.repeat(64);

describe('settings of the weekly quiz', () => {
  it('starts with prizes off and the values of the plan', () => {
    expect(settingsFrom(undefined)).toEqual({ openHours: 24, checkHours: 24, pickDays: 3, winners: 5, prizePoints: 500, minRedeem: 500, unpicked: 'draw', prizesOn: false });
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
    expect(orderFor('w1', 'ada')).toEqual(orderFor('w1', 'ada'));
    const orders = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(orderFor('w1', `person${i}`))));
    expect(orders.size).toBe(30);
  });

  it('turns positions on the screen back into the stored answers', () => {
    const order = orderFor('w1', 'ada');
    const right = [0, 1, 2, 3, 0];
    const sent = order.questions.map((question) => order.choices[question].indexOf(right[question]));
    expect(answersFromScreen(sent, order)).toEqual(right);
    expect(scoreOf(right, right, [])).toBe(QUESTIONS);
  });

  it('refuses incomplete or invented answers', () => {
    const order = orderFor('w1', 'ada');
    for (const sent of [null, [0, 1, 2, 3], [0, 1, 2, 3, CHOICES], [0, 1, 2, 3, -1], [0, 1, 2, 3, '1']]) expect(answersFromScreen(sent, order)).toBeNull();
  });

  it('counts a withdrawn question as right for everyone', () => {
    expect(scoreOf([0, 0, 0, 0, 1], [0, 0, 0, 0, 0], [])).toBe(4);
    expect(scoreOf([0, 0, 0, 0, 1], [0, 0, 0, 0, 0], [4])).toBe(5);
  });

  it('names what is missing in a draft', () => {
    expect(questionProblems(questionsFrom([])).length).toBeGreaterThan(5);
    const full = Array.from({ length: QUESTIONS }, (_, i) => ({
      text: { en: `Q${i}`, fr: `Q${i}` }, choices: ['a', 'b', 'c', 'd'].map((x) => ({ en: x, fr: x })), answer: 1, explanation: { en: 'e', fr: 'e' },
    }));
    expect(questionProblems(questionsFrom(full))).toEqual([]);
    full[2].choices[3] = { en: 'A', fr: 'z' };
    expect(questionProblems(questionsFrom(full))).toEqual(['Question 3: two choices are the same (English).']);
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
