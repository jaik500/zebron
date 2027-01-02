import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  GRACE_MS, Game, LadderPlayer, LadderQuestion, QUESTION_MS, ROUNDS, answered, bankFrom, bankProblems, beginGame, chooseQuestion, dayOf, daysOf, gameView, gamesLeft, keepPoints,
  ladderPlayerFrom, places, pointsAfter, riskPoints, settle, shuffledOrder, weekEnds, weekOf, weekPoints,
} from '../../functions/src/ladder-core';
import { SUBJECTS } from '../../functions/src/ladder-core';
import { BankQuestion, SUBJECT_NAMES, bankFile, readBank } from '../../src/app/features/admin/pages/ladder/ladder-file';

const t = (text: string) => ({ en: text, fr: `${text} fr` });
const bank: LadderQuestion[] = Array.from({ length: ROUNDS }, (_, r) => Array.from({ length: 3 }, (_q, q) => ({
  id: `${r + 1}-${q}`, round: r + 1, subject: 'science' as const, text: t(`Question ${r + 1}-${q}`), choices: ['RIGHT', 'b', 'c', 'd'].map(t), why: t('WHY'),
}))).flat();
const find = (id: string) => bank.find((item) => item.id === id);
const first = () => 0;
/** Monday 4 January 2027, 12:00 in Cameroon. */
const noon = Date.UTC(2027, 0, 4, 11);
const DAY = 86400000;
const fresh = () => ladderPlayerFrom(undefined);
const gameOf = (player: LadderPlayer) => player.game as Game;
const begin = (player: LadderPlayer, at: number, ranked = true) => beginGame(player, chooseQuestion(bank, 1, player, [], dayOf(at), first)!, at, ranked, first);
/** Answers right until this many rounds are done, then stands at the choice. */
function climb(player: LadderPlayer, rounds: number, at: number, ranked = true): LadderPlayer {
  let now = begin(player, at, ranked);
  for (let round = 1; round <= rounds; round++) {
    const next = round < ROUNDS ? chooseQuestion(bank, round + 1, now, [], dayOf(at), first) : null;
    now = answered(now, gameOf(now), gameOf(now).order.indexOf(0), next);
    if (round < rounds) now = riskPoints(now, gameOf(now), find(gameOf(now).question)!, at, first);
  }
  return now;
}

describe('Risk It or Keep It: days and weeks', () => {
  it('follows the clock of Cameroon', () => {
    expect(dayOf(Date.UTC(2027, 0, 3, 22, 59))).toBe('2027-01-03');
    expect(dayOf(Date.UTC(2027, 0, 3, 23, 0))).toBe('2027-01-04');
  });
  it('begins a week on Monday', () => {
    expect(weekOf('2027-01-04')).toBe('2027-01-04');
    expect(weekOf('2027-01-10')).toBe('2027-01-04');
    expect(weekOf('2027-01-03')).toBe('2026-12-28');
    expect(weekEnds('2027-01-04')).toBe(Date.UTC(2027, 0, 10, 23));
  });
});

describe('Risk It or Keep It: one game', () => {
  it('doubles the points with each right answer, up to 25,600', () => {
    expect(Array.from({ length: 8 }, (_, i) => pointsAfter(i + 1))).toEqual([200, 400, 800, 1600, 3200, 6400, 12800, 25600]);
  });

  it('keeps the points when the player stops', () => {
    const player = climb(fresh(), 4, noon);
    expect(gameOf(player)).toMatchObject({ state: 'choice', points: 1600, round: 4 });
    const kept = keepPoints(player, gameOf(player));
    expect(gameOf(kept)).toMatchObject({ state: 'over', end: 'kept', points: 1600 });
    expect(weekPoints(kept, '2027-01-04')).toBe(1600);
  });

  it('loses the points of the game with a wrong answer', () => {
    let player = climb(fresh(), 3, noon);
    player = riskPoints(player, gameOf(player), find(gameOf(player).question)!, noon, first);
    player = answered(player, gameOf(player), (gameOf(player).order.indexOf(0) + 1) % 4, null);
    expect(gameOf(player)).toMatchObject({ state: 'over', end: 'lost', points: 0 });
    expect(weekPoints(player, '2027-01-04')).toBe(0);
  });

  it('ends at the top after eight right answers', () => {
    expect(gameOf(climb(fresh(), 8, noon))).toMatchObject({ state: 'over', end: 'top', points: 25600 });
  });

  it('keeps the points when no question is left for the next round', () => {
    const player = begin(fresh(), noon);
    expect(gameOf(answered(player, gameOf(player), gameOf(player).order.indexOf(0), null))).toMatchObject({ state: 'over', end: 'kept', points: 200 });
  });

  it('loses a question whose time is over, on the server’s clock, with a few seconds for the network', () => {
    const player = begin(fresh(), noon);
    expect(settle(player, noon + QUESTION_MS + GRACE_MS)).toBe(player);
    expect(gameOf(settle(player, noon + QUESTION_MS + GRACE_MS + 1))).toMatchObject({ state: 'over', end: 'lost', last: { mine: -1, right: false } });
  });

  it('keeps the points of someone who left during the choice', () => {
    const player = climb(fresh(), 2, noon);
    expect(weekPoints(player, '2027-01-04')).toBe(400);
    expect(settle(player, noon + 3600000)).toBe(player);
    expect(gameOf(settle(player, noon + DAY))).toMatchObject({ state: 'over', end: 'kept', points: 400 });
  });

  it('takes the points away again when the player risks them', () => {
    const player = climb(fresh(), 2, noon);
    expect(weekPoints(riskPoints(player, gameOf(player), find('3-0')!, noon, first), '2027-01-04')).toBe(0);
  });
});

describe('Risk It or Keep It: what leaves the server', () => {
  it('never shows the right answer, the explanation or the next question too early', () => {
    const asked = begin(fresh(), noon);
    const shown = gameView(asked.game, find)!;
    expect(shown.question?.choices).toHaveLength(4);
    expect(JSON.stringify(shown)).not.toMatch(/WHY|"answer"|"order"|"mine"/);
    expect(shown.last).toBeNull();

    const choosing = climb(fresh(), 1, noon);
    const view = gameView(choosing.game, find)!;
    expect(view.next).toEqual({ subject: SUBJECTS.science, points: 400 });
    expect(JSON.stringify(view)).not.toContain('Question 2');
    expect(view.last).toMatchObject({ right: true, why: t('WHY') });
    expect(view.last!.choices[view.last!.answer]).toEqual(t('RIGHT'));

    // While the second question is open, nothing of the first one is needed.
    const second = riskPoints(choosing, gameOf(choosing), find('2-0')!, noon, first);
    expect(gameView(second.game, find)!.last).toBeNull();
  });

  it('puts the choices in every order', () => {
    const seen = new Set(Array.from({ length: 400 }, () => shuffledOrder(4, (below) => Math.floor(Math.random() * below)).join('')));
    expect(seen.size).toBe(24);
  });
});

describe('Risk It or Keep It: questions, days and places', () => {
  it('does not repeat a question while others are left, then takes the oldest', () => {
    const player = { ...fresh(), seen: { '1-0': 20000, '1-1': 20005 } };
    const day = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
    expect(chooseQuestion(bank, 1, player, [], day(20010), first)?.id).toBe('1-2');
    expect(chooseQuestion(bank, 1, player, ['1-2'], day(20010), first)?.id).toBe('1-0');
    expect(chooseQuestion(bank, 1, player, ['1-2'], day(20094), first)?.id).toBe('1-0');
    expect(chooseQuestion(bank, 1, player, ['1-0', '1-1', '1-2'], day(20010), first)).toBeNull();
  });

  it('allows three games a day', () => {
    let player = fresh();
    for (let i = 3; i > 0; i--) {
      expect(gamesLeft(player, '2027-01-04')).toBe(i);
      player = climb(player, 1, noon);
      player = keepPoints(player, gameOf(player));
    }
    expect(gamesLeft(player, '2027-01-04')).toBe(0);
    expect(gamesLeft(player, '2027-01-05')).toBe(3);
  });

  it('adds the best game of the four best days of the week', () => {
    let player = fresh();
    [1, 3, 2, 5, 4].forEach((rounds, day) => {
      player = climb(player, rounds, noon + day * DAY);
      player = keepPoints(player, gameOf(player));
    });
    // A lower second game on the last day changes nothing.
    player = climb(player, 1, noon + 4 * DAY);
    player = keepPoints(player, gameOf(player));
    expect(daysOf(player, '2027-01-04').map((item) => item.points)).toEqual([200, 800, 400, 3200, 1600]);
    expect(weekPoints(player, '2027-01-04')).toBe(800 + 400 + 3200 + 1600);
    expect(weekPoints(player, '2027-01-11')).toBe(0);
  });

  it('gives no place to someone who has seen the questions', () => {
    const player = climb(fresh(), 3, noon, false);
    expect(weekPoints(player, '2027-01-04')).toBe(0);
    expect(weekPoints(keepPoints(player, gameOf(player)), '2027-01-04')).toBe(0);
  });

  it('gives equal points the same place', () => {
    expect(places([900, 500, 500, 100])).toEqual([1, 2, 2, 4]);
  });
});

describe('Risk It or Keep It: the list of questions', () => {
  it('uses the same subjects in Admin and on the server', () => {
    expect(SUBJECT_NAMES).toEqual(Object.fromEntries(Object.entries(SUBJECTS).map(([key, name]) => [key, name.en])));
  });

  it('comes back unchanged from the spreadsheet', () => {
    const list = bank.map((item) => ({ ...item, text: { en: 'A "b", c; d', fr: `É ${item.id}` } })) as BankQuestion[];
    expect(readBank(bankFile(list))).toEqual({ questions: list, error: '' });
    expect(readBank('Number,Round\n1,1').error).toContain('Subject');
  });

  it('says what is wrong', () => {
    expect(bankProblems(bankFrom(bank))).toEqual([]);
    const broken = [{ ...bank[0], choices: [t('a'), t('a')] }, { ...bank[0], round: 9, subject: 'constructor', why: { en: 'x', fr: '' } }];
    const text = bankProblems(bankFrom(broken)).join('\n');
    for (const part of ['two or three wrong', 'same (en)', 'twice', 'from 1 to 8', 'unknown subject', 'missing (fr)']) expect(text).toContain(part);
  });

  // The questions are not in this public repository: checked only where the file is.
  it.runIf(existsSync('private/risk-it-questions.csv'))('has 30 good questions for each round', () => {
    const { questions, error } = readBank(readFileSync('private/risk-it-questions.csv', 'utf8').replace(/^\ufeff/, ''));
    expect(error).toBe('');
    const list = bankFrom(questions);
    expect(bankProblems(list)).toEqual([]);
    for (let round = 1; round <= ROUNDS; round++) expect(list.filter((item) => item.round === round)).toHaveLength(30);
  });
});
