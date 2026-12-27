/** Zebron EduCore: averages and ranks (ZEB-EDU-ARC-001 section 12), against sums done by hand. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import * as core from '../../functions/src/educore/educore-core';
import * as server from '../../functions/src/educore/educore-results';
import * as model from '../../src/app/features/educore/educore-model';
import * as web from '../../src/app/features/educore/educore-results';

const parts = [...model.STARTING_PARTS];
const people = (...ids: string[]) => ids.map((id) => ({ id, number: id, name: id }));
const subject = (id: string, coefficient: number) => ({ id, en: id, fr: id, coefficient });
type Input = Parameters<typeof web.termResults>[0];
/** Both copies, which must agree. */
const results = (input: Input) => {
  const found = web.termResults(input);
  expect(server.termResults(input)).toEqual(found);
  return found;
};
const line = (found: web.TermResults) => found.pupils.map((pupil) => [pupil.id, pupil.average, pupil.rank]);

describe('EduCore: the marks of the web and the server match', () => {
  it('has the same code, parts and way to pair names', () => {
    const body = (file: string) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n').replace(/"/g, "'").split('*/\n').slice(file.startsWith('functions') ? 2 : 1).join('*/\n').trim();
    expect(body('src/app/features/educore/educore-results.ts')).toBe(body('functions/src/educore/educore-results.ts'));
    expect(model.STARTING_PARTS).toEqual(core.STARTING_PARTS);
    expect(model.pairedNames(model.MARK_NAMES, 'sequence 2', 'en')).toEqual({ en: 'Sequence 2', fr: 'Séquence 2' });
    expect(model.pairedNames(model.MARK_NAMES, 'Projet', 'fr')).toEqual({ en: 'Projet', fr: 'Projet' });
  });
});

describe('EduCore: averages', () => {
  it('a Francophone class: marks out of 20, tests 30 and exam 70, coefficients', () => {
    const found = results({
      pupils: people('Awa', 'Bih', 'Chi'), parts, pass: 10,
      subjects: [subject('maths', 5), subject('french', 4), subject('sport', 1)],
      marks: {
        maths: { Awa: { tests: 12, exam: 15 }, Bih: { tests: 8.5, exam: 9 }, Chi: { tests: 15, exam: 11 } },
        french: { Awa: { tests: 11, exam: 9.5 }, Bih: { tests: 14, exam: 12 }, Chi: { tests: 10, exam: 13 } },
        sport: { Awa: { tests: 16, exam: 16 }, Bih: { tests: 13, exam: 15 }, Chi: { tests: 9, exam: 10 } },
      },
    });
    // Awa: 3.6 + 10.5 = 14.10; 3.3 + 6.65 = 9.95; 16. (70.5 + 39.8 + 16) / 10 = 12.63.
    // Bih: 2.55 + 6.3 = 8.85; 4.2 + 8.4 = 12.60; 3.9 + 10.5 = 14.40. (44.25 + 50.4 + 14.4) / 10 = 10.905, so 10.91.
    // Chi: 4.5 + 7.7 = 12.20; 3 + 9.1 = 12.10; 2.7 + 7 = 9.70. (61 + 48.4 + 9.7) / 10 = 11.91.
    expect(line(found)).toEqual([['Awa', 12.63, 1], ['Chi', 11.91, 2], ['Bih', 10.91, 3]]);
    expect(found.pupils[0].subjects.map((item) => [item.average, item.rank])).toEqual([[14.1, 1], [9.95, 3], [16, 1]]);
    // Class: (12.63 + 11.91 + 10.91) / 3 = 11.8166…; maths (14.10 + 8.85 + 12.20) / 3 = 11.7166…
    expect(found).toMatchObject({ average: 11.82, highest: 12.63, lowest: 10.91, ranked: 3, passed: 3, missing: 0 });
    expect(found.subjects[0].average).toBe(11.72);
  });

  it('an Anglophone class: marks out of 100, two sequences that count the same', () => {
    const sequences = [{ id: 's1', en: 'Sequence 1', fr: '', weight: 1 }, { id: 's2', en: 'Sequence 2', fr: '', weight: 1 }];
    const found = results({
      pupils: people('Ngu', 'Tah'), parts: sequences, pass: 50, subjects: [subject('english', 3), subject('biology', 2)],
      marks: { english: { Ngu: { s1: 61, s2: 70 }, Tah: { s1: 45, s2: 40 } }, biology: { Ngu: { s1: 38, s2: 55 }, Tah: { s1: 72, s2: 51 } } },
    });
    // Ngu: 65.5 and 46.5, (196.5 + 93) / 5 = 57.90. Tah: 42.5 and 61.5, (127.5 + 123) / 5 = 50.10.
    expect(line(found)).toEqual([['Ngu', 57.9, 1], ['Tah', 50.1, 2]]);
    expect(found.passed).toBe(2);
  });

  it('gives the same average the same rank, and skips the next', () => {
    const marks = Object.fromEntries([['a', 12], ['b', 15], ['c', 12], ['d', 9]].map(([id, mark]) => [id, { exam: mark as number, tests: mark as number }]));
    expect(line(results({ pupils: people('a', 'b', 'c', 'd'), parts, pass: 10, subjects: [subject('m', 2)], marks: { m: marks } }))).toEqual([['b', 15, 1], ['a', 12, 2], ['c', 12, 2], ['d', 9, 4]]);
  });

  it('rounds halves up, whatever the computer makes of the decimals', () => {
    const half = [{ id: 'a', en: '', fr: '', weight: 1 }, { id: 'b', en: '', fr: '', weight: 1 }];
    for (const [a, b, average] of [[10, 10.01, 10.01], [1.1, 1.15, 1.13], [0, 0.01, 0.01], [8.33, 8.34, 8.34]]) expect(web.subjectAverage(half, { a, b }).average, `${a} and ${b}`).toBe(average);
  });

  it('counts a zero, and leaves out a pupil absent with a good reason', () => {
    expect(web.subjectAverage(parts, { tests: 0, exam: 10 })).toEqual({ average: 7, missing: 0 });
    expect(web.subjectAverage(parts, { tests: 'abs', exam: 10 })).toEqual({ average: 10, missing: 0 });
    expect(web.subjectAverage(parts, { tests: 'abs', exam: 'abs' })).toEqual({ average: null, missing: 0 });
    // The whole subject is left out of the general average too.
    const found = results({ pupils: people('a'), parts, pass: 10, subjects: [subject('m', 5), subject('f', 1)], marks: { m: { a: { tests: 'abs', exam: 'abs' } }, f: { a: { tests: 14, exam: 14 } } } });
    expect(line(found)).toEqual([['a', 14, 1]]);
  });

  it('gives no average while a mark is missing, and counts what there is once closed', () => {
    const input: Input = { pupils: people('a', 'b'), parts, pass: 10, subjects: [subject('m', 1), subject('f', 1)], marks: { m: { a: { tests: 12, exam: 12 } }, f: { a: { exam: 8 } } } };
    const open = results(input);
    expect(open.pupils[0]).toMatchObject({ id: 'a', average: 12, missing: 1 });
    expect(open.pupils[0].subjects[1]).toMatchObject({ average: null, rank: 0, missing: 1 });
    expect(open.pupils[1]).toMatchObject({ id: 'b', average: null, rank: 0, missing: 4 });
    expect(open.missing).toBe(5);
    const final = results({ ...input, final: true });
    expect(line(final)).toEqual([['a', 10, 1], ['b', null, 0]]);
    expect(final.ranked).toBe(1);
  });
});

describe('EduCore: the report card', () => {
  it('adds up to the general average with the numbers on the paper', () => {
    const marks = { maths: { p: { tests: 10, exam: 15 } }, french: { p: { tests: 12, exam: 12 } }, art: { p: { tests: 'abs' as const, exam: 'abs' as const } } };
    const pupil = results({ pupils: people('p'), subjects: [subject('maths', 5), subject('french', 4), subject('art', 1.5)], parts, marks, pass: 10, final: true }).pupils[0];
    const sums = model.cardPoints(pupil.subjects.map((item, index) => ({ ...item, coefficient: [5, 4, 1.5][index] })));
    // 13.5 x 5 = 67.5 and 12 x 4 = 48: 115.5 over 9 is 12.83. Art does not count.
    expect(sums).toEqual({ points: [67.5, 48, null], total: 115.5, coefficients: 9 });
    expect(pupil.average).toBe(Math.round((sums.total / sums.coefficients) * 100) / 100);
    expect(model.cardPoints([])).toEqual({ points: [], total: 0, coefficients: 0 });
  });

  it('has every printed word in both languages', () => {
    for (const [word, names] of Object.entries(model.CARD_WORDS)) expect(Boolean(names.en && names.fr), word).toBe(true);
  });

  it('cuts a remark at its length, and an empty one takes it away', () => {
    expect(core.checkTexts({ a: ' x  y ', b: '   ', c: 5, d: 'z'.repeat(70) }, 60)).toEqual({ a: 'x y', b: null, c: null, d: 'z'.repeat(60) });
    for (const value of [undefined, null, 'x', ['x']]) expect(core.checkTexts(value, 60)).toEqual({});
  });
});

describe('EduCore: what a teacher types', () => {
  it('reads a comma or a point, empty, absent, and refuses the rest', () => {
    const read = (typed: string) => model.readMark(typed, 20);
    expect([' 12,5 ', '12.5', '0', '20', '', '  ', 'abs', '7,'].map(read)).toEqual([12.5, 12.5, 0, 20, null, null, 'abs', 7]);
    for (const typed of ['20.01', '21', '-1', '1e1', 'x', '12,345', '1 2', '.5']) expect(read(typed), typed).toBeUndefined();
  });

  it('finds the word of an average, and the term to open', () => {
    const band = (from: number, letter: string) => ({ from, letter, en: letter, fr: letter });
    const scale: model.Scale = { kind: 'letters', max: 20, pass: 10, bands: [band(0, 'F'), band(16, 'A'), band(10, 'C')] };
    expect([15.99, 16, 10, 9.99, 0].map((average) => model.bandOf(scale, average)?.letter)).toEqual(['C', 'A', 'C', 'F', 'F']);
    expect(model.bandOf({ ...scale, bands: [] }, 12)).toBeNull();
    const terms = model.startingYear(new Date('2026-12-26T12:00:00')).terms.map((term, index) => ({ ...term, id: `t${index}` }));
    expect(['2026-08-01', '2026-12-26', '2027-02-01', '2027-08-01'].map((day) => model.currentTerm(terms, day)?.id)).toEqual(['t0', 't0', 't1', 't2']);
    expect(model.currentTerm(terms, '2026-12-26', 't2')?.id).toBe('t2');
    expect(model.currentTerm([], '2026-12-26')).toBeUndefined();
  });
});
