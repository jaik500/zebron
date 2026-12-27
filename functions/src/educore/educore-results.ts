/* eslint-disable max-len */
/**
 * Zebron EduCore: averages and ranks (ZEB-EDU-ARC-001 section 12). Pure
 * functions. The web app keeps a copy in
 * src/app/features/educore/educore-results.ts; tests/unit/educore-marks.test.ts
 * checks that both give the same results, also against sums done by hand.
 */

/** The pupil was absent with a good reason: this part does not count. */
export const ABSENT = "abs";
export type Mark = number | typeof ABSENT;
/** One pupil's marks in a subject, by part. A part that is not there is missing. */
export type PupilMarks = Record<string, Mark>;

/** One part of a term (tests, exam) and how much it counts beside the others. */
export interface MarkPart {id: string; en: string; fr: string; weight: number}
export interface ResultSubject {id: string; en: string; fr: string; coefficient: number}
export interface ResultPupil {id: string; number: string; name: string}
export interface SubjectResult {id: string; average: number | null; rank: number; missing: number}
export interface PupilResult extends ResultPupil {average: number | null; rank: number; missing: number; subjects: SubjectResult[]}
export interface TermResults {
  /** By rank, then by name; pupils without an average last. */
  pupils: PupilResult[];
  subjects: (ResultSubject & {average: number | null; missing: number})[];
  average: number | null; highest: number | null; lowest: number | null; ranked: number; passed: number; missing: number;
}

/** Two decimals, halves up. Marks are counted in hundredths, so 10.005 never becomes 10.00. */
const weighted = (items: {mark: number; weight: number}[]): number | null => {
  const weight = items.reduce((sum, item) => sum + item.weight, 0);
  if (!weight) return null;
  const hundredths = items.reduce((sum, item) => sum + Math.round(item.mark * 100) * item.weight, 0) / weight;
  return Math.round(hundredths + 1e-9) / 100;
};
const known = (values: (number | null)[]): number[] => values.filter((value): value is number => value !== null);
const mean = (values: (number | null)[]): number | null => weighted(known(values).map((mark) => ({mark, weight: 1})));
/** 1, 2, 2, 4. No average, no rank (0). */
const rankOf = (value: number | null, all: number[]): number => (value === null ? 0 : 1 + all.filter((other) => other > value).length);

/** A pupil's average in one subject. While a mark is missing there is none; when a term is closed (`final`) it no longer counts. */
export function subjectAverage(parts: readonly MarkPart[], marks: PupilMarks | undefined, final = false): {average: number | null; missing: number} {
  const missing = parts.filter((part) => marks?.[part.id] === undefined).length;
  if (missing && !final) return {average: null, missing};
  const counted = parts.flatMap((part) => {
    const mark = marks?.[part.id];
    return typeof mark === "number" ? [{mark, weight: part.weight}] : [];
  });
  return {average: weighted(counted), missing};
}

/** The results of a class in a term. `marks` by subject, then by pupil. */
export function termResults(input: {
  pupils: readonly ResultPupil[]; subjects: readonly ResultSubject[]; parts: readonly MarkPart[];
  marks: Readonly<Record<string, Record<string, PupilMarks> | undefined>>; pass: number; final?: boolean;
}): TermResults {
  const rows = input.pupils.map((pupil) => {
    const subjects = input.subjects.map((subject) => ({id: subject.id, rank: 0, ...subjectAverage(input.parts, input.marks[subject.id]?.[pupil.id], input.final)}));
    const counted = subjects.flatMap((item, index) => (item.average === null ? [] : [{mark: item.average, weight: input.subjects[index].coefficient}]));
    return {id: pupil.id, number: pupil.number, name: pupil.name, average: weighted(counted), rank: 0, missing: subjects.reduce((sum, item) => sum + item.missing, 0), subjects};
  });
  const averages = known(rows.map((row) => row.average));
  const subjects = input.subjects.map((subject, index) => {
    const column = rows.map((row) => row.subjects[index]);
    const values = known(column.map((item) => item.average));
    for (const item of column) item.rank = rankOf(item.average, values);
    return {id: subject.id, en: subject.en, fr: subject.fr, coefficient: subject.coefficient, average: mean(values), missing: column.reduce((sum, item) => sum + item.missing, 0)};
  });
  for (const row of rows) row.rank = rankOf(row.average, averages);
  return {
    pupils: rows.sort((a, b) => (a.rank || Infinity) - (b.rank || Infinity) || a.name.localeCompare(b.name, "fr")),
    subjects, average: mean(averages), highest: averages.length ? Math.max(...averages) : null, lowest: averages.length ? Math.min(...averages) : null,
    ranked: averages.length, passed: averages.filter((value) => value >= input.pass).length, missing: rows.reduce((sum, row) => sum + row.missing, 0),
  };
}
