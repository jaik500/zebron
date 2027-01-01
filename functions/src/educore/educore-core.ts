/* eslint-disable max-len */
/**
 * Zebron EduCore (ZEB-EDU-ARC-001): the rules of the school application as
 * pure functions (no Firebase), tested in tests/unit/educore.test.ts. The web
 * app keeps a copy of the lists it shows in
 * src/app/features/educore/educore-model.ts (the same test compares them).
 */
import {cleanText, searchTerms, sortName} from "../inventory/inventory-core";
import {ABSENT, Mark, MarkPart} from "./educore-results";

export type Data = Record<string, unknown>;

/** A refusal: its ID is shown in the message, and its parts travel so the web app can translate it. */
export class EducoreError extends Error {
  constructor(
    readonly id: string,
    readonly template: string,
    readonly code: "invalid-argument" | "failed-precondition" | "already-exists" | "not-found" | "permission-denied" = "invalid-argument",
    readonly params: Record<string, string | number> = {},
  ) {
    super(template.replace(/\{(\w+)\}/g, (whole, key) => String(params[key] ?? whole)));
  }
}

export const LIMITS = {
  schools: 10, staff: 200, classes: 100, subjects: 80, classSubjects: 30, teaching: 40, classPupils: 200, importRows: 1000, importBatch: 200, terms: 6, bands: 12, years: 30, feeLines: 12, amount: 10_000_000, markParts: 6, remark: 60, comment: 200,
} as const;

// ------------------------------------------------------------ roles

export const ROLES = ["owner", "head", "bursar", "registrar", "teacher"] as const;
export type Role = (typeof ROLES)[number];

/** Who may do what (ZEB-EDU-ARC-001 section 2.2). */
export const MAY = {
  settings: ["owner", "head"],
  people: ["owner", "head"],
  pupils: ["owner", "head", "registrar"],
  fees: ["owner", "bursar"],
  seeFees: ["owner", "head", "bursar"],
  /** A teacher: only the subjects they teach. */
  marks: ["owner", "head", "teacher"],
  results: ["owner", "head"],
  /** The calendar, announcements, clubs and library. */
  news: ["owner", "head", "registrar"],
} as const satisfies Record<string, readonly Role[]>;
export type Right = keyof typeof MAY;

/** The roles a head may give; the others are the owner's. */
export const HEAD_GIVES: readonly Role[] = ["registrar", "teacher"];

export const may = (roles: readonly Role[], right: Right): boolean => roles.some((role) => (MAY[right] as readonly Role[]).includes(role));

export const refuseRole = () => new EducoreError("ZEDU-ACC-002", "Your role in this school does not allow this.", "permission-denied");

/** The roles chosen for a person, each once, in the usual order. */
export function checkRoles(value: unknown): Role[] {
  const chosen = Array.isArray(value) ? value : [];
  const roles = ROLES.filter((role) => chosen.includes(role));
  if (!roles.length) throw new EducoreError("ZEDU-SET-001", "Choose at least one role.");
  return roles;
}

/**
 * Whether somebody may change a person's roles from `before` to `after`: an
 * owner always; a head only when no owner, head or bursar role comes or goes.
 */
export function mayGive(mine: readonly Role[], before: readonly Role[], after: readonly Role[]): boolean {
  if (mine.includes("owner")) return true;
  const changed = ROLES.filter((role) => before.includes(role) !== after.includes(role));
  return mine.includes("head") && changed.every((role) => HEAD_GIVES.includes(role));
}

// ------------------------------------------------------------ small checks

const required = (value: unknown, max: number, message: string): string => {
  const text = cleanText(value, max);
  if (!text) throw new EducoreError("ZEDU-SET-001", message);
  return text;
};
const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Whether text is a real day written YYYY-MM-DD. */
export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
const period = (from: unknown, to: unknown): {startsOn: string; endsOn: string} => {
  if (!isDate(from) || !isDate(to)) throw new EducoreError("ZEDU-SET-001", "Give the first and the last day.");
  if (from >= to) throw new EducoreError("ZEDU-SET-001", "The last day must be after the first day.");
  return {startsOn: from, endsOn: to};
};
const numberIn = (value: unknown, min: number, max: number): number | null =>
  (typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? Math.round(value * 100) / 100 : null);
const tooMany = (max: number) => new EducoreError("ZEDU-SET-003", "The limit is {max}.", "failed-precondition", {max});
/** A name in English and French: one is enough, and stands for both. */
const twoNames = (value: Data, max: number, message: string): {en: string; fr: string} => {
  const en = cleanText(value.en, max);
  const fr = cleanText(value.fr, max);
  if (!en && !fr) throw new EducoreError("ZEDU-SET-001", message);
  return {en: en || fr, fr: fr || en};
};
const list = (value: unknown): Data[] => (Array.isArray(value) ? value.filter((item): item is Data => !!item && typeof item === "object") : []);

// ------------------------------------------------------------ a school and its settings

export function checkSchool(value: unknown): {name: string; town: string; language: string; numberPrefix: string} {
  const data = (value ?? {}) as Data;
  const name = required(data.name, 120, "Give the school a name.");
  const numberPrefix = cleanText(data.numberPrefix, 10).toUpperCase();
  if (!/^[A-Z0-9]{1,6}$/.test(numberPrefix)) throw new EducoreError("ZEDU-SET-001", "The start of the pupil numbers is 1 to 6 letters or figures.");
  return {name, town: cleanText(data.town, 80), language: data.language === "en" ? "en" : "fr", numberPrefix};
}

export interface Band {from: number; letter: string; en: string; fr: string}
export interface Scale {kind: "numbers" | "letters"; max: number; pass: number; bands: Band[]}

/** What a new school starts with; it changes it under Settings. */
export const STARTING_SCALE: Scale = {
  kind: "numbers", max: 20, pass: 10,
  bands: [
    {from: 16, letter: "A", en: "Very good", fr: "Très bien"},
    {from: 14, letter: "B", en: "Good", fr: "Bien"},
    {from: 12, letter: "C", en: "Fairly good", fr: "Assez bien"},
    {from: 10, letter: "D", en: "Satisfactory", fr: "Passable"},
    {from: 0, letter: "E", en: "Needs more work", fr: "Doit progresser"},
  ],
};

export function checkScale(value: unknown): Scale {
  const data = (value ?? {}) as Data;
  const max = numberIn(data.max, 1, 1000);
  if (max === null) throw new EducoreError("ZEDU-SET-001", "The highest mark is a number from 1 to 1000.");
  const pass = numberIn(data.pass, 0, max);
  if (pass === null) throw new EducoreError("ZEDU-SET-001", "The pass mark is a number from 0 to the highest mark.");
  const kind = data.kind === "letters" ? "letters" : "numbers";
  const rows = list(data.bands);
  if (rows.length > LIMITS.bands) throw tooMany(LIMITS.bands);
  const bands = rows.map((row) => {
    const from = numberIn(row.from, 0, max);
    if (from === null) throw new EducoreError("ZEDU-SET-001", "Each line of the scale starts at a number from 0 to the highest mark.");
    const letter = cleanText(row.letter, 4);
    if (kind === "letters" && !letter) throw new EducoreError("ZEDU-SET-001", "Give each line of the scale a letter.");
    return {from, letter, ...twoNames(row, 60, "Give each line of the scale a word.")};
  }).sort((a, b) => b.from - a.from);
  if (new Set(bands.map((band) => band.from)).size !== bands.length) throw new EducoreError("ZEDU-SET-001", "Two lines of the scale start at the same mark.");
  if (bands.length && bands[bands.length - 1].from !== 0) throw new EducoreError("ZEDU-SET-001", "The last line of the scale must start at 0.");
  if (kind === "letters" && !bands.length) throw new EducoreError("ZEDU-SET-001", "Give each line of the scale a letter.");
  return {kind, max, pass, bands};
}

export interface Term {id: string; en: string; fr: string; startsOn: string; endsOn: string}

/** A school year and its terms: inside the year, one after the other. */
export function checkYear(value: unknown, newId: () => string): {name: string; startsOn: string; endsOn: string; terms: Term[]} {
  const data = (value ?? {}) as Data;
  const name = required(data.name, 40, "Give the school year a name, for example 2026–2027.");
  const year = period(data.startsOn, data.endsOn);
  const rows = list(data.terms);
  if (!rows.length) throw new EducoreError("ZEDU-SET-001", "Add at least one term.");
  if (rows.length > LIMITS.terms) throw tooMany(LIMITS.terms);
  const used = new Set<string>();
  const terms = rows.map((row) => {
    const names = twoNames(row, 60, "Give each term a name.");
    let id = typeof row.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(row.id) ? row.id : newId();
    if (used.has(id)) id = newId();
    used.add(id);
    return {id, ...names, ...period(row.startsOn, row.endsOn)};
  }).sort((a, b) => a.startsOn.localeCompare(b.startsOn));
  terms.forEach((term, index) => {
    if (term.startsOn < year.startsOn || term.endsOn > year.endsOn) throw new EducoreError("ZEDU-SET-001", "The terms must be inside the school year.");
    if (index && term.startsOn <= terms[index - 1].endsOn) throw new EducoreError("ZEDU-SET-001", "Two terms overlap.");
  });
  return {name, ...year, terms};
}

const coefficientOf = (value: unknown): number => {
  const coefficient = numberIn(value, 0.25, 50);
  if (coefficient === null) throw new EducoreError("ZEDU-SET-001", "A coefficient is a number from 0.25 to 50.");
  return coefficient;
};

export function checkSubject(value: unknown): {en: string; fr: string; coefficient: number; active: boolean} {
  const data = (value ?? {}) as Data;
  return {...twoNames(data, 80, "Give the subject a name."), coefficient: coefficientOf(data.coefficient), active: data.active !== false};
}

/** Subjects a new school starts with, with a usual coefficient; it changes them under Settings. */
export const STARTING_SUBJECTS: readonly {en: string; fr: string; coefficient: number}[] = [
  {en: "Mathematics", fr: "Mathématiques", coefficient: 4},
  {en: "French", fr: "Français", coefficient: 4},
  {en: "English", fr: "Anglais", coefficient: 3},
  {en: "Life sciences", fr: "SVT", coefficient: 2},
  {en: "History and geography", fr: "Histoire-géographie", coefficient: 2},
  {en: "Sport", fr: "EPS", coefficient: 1},
];

export interface ClassSubject {subjectId: string; coefficient: number}

/** A class: its subjects must exist in the school. */
export function checkClass(value: unknown, subjectIds: ReadonlySet<string>): {name: string; sortName: string; subjects: ClassSubject[]} {
  const data = (value ?? {}) as Data;
  const name = required(data.name, 60, "Give the class a name.");
  const rows = list(data.subjects);
  if (rows.length > LIMITS.classSubjects) throw tooMany(LIMITS.classSubjects);
  const seen = new Set<string>();
  const subjects = rows.map((row) => {
    const subjectId = String(row.subjectId ?? "");
    if (!subjectIds.has(subjectId) || seen.has(subjectId)) throw new EducoreError("ZEDU-SET-001", "Choose each subject once, from the subjects of the school.");
    seen.add(subjectId);
    return {subjectId, coefficient: coefficientOf(row.coefficient)};
  });
  return {name, sortName: sortName(name), subjects};
}

export interface Teaching {classId: string; subjectIds: string[]}

/**
 * What a teacher teaches: classes that exist, with subjects of those classes.
 * No subject means the whole class (primary school).
 */
export function checkTeaching(value: unknown, classes: ReadonlyMap<string, readonly string[]>): Teaching[] {
  const rows = list(value);
  if (rows.length > LIMITS.teaching) throw tooMany(LIMITS.teaching);
  const seen = new Set<string>();
  return rows.map((row) => {
    const classId = String(row.classId ?? "");
    const offered = classes.get(classId);
    if (!offered || seen.has(classId)) throw new EducoreError("ZEDU-SET-001", "Choose each class once, from the classes of the school.");
    seen.add(classId);
    const chosen = Array.isArray(row.subjectIds) ? row.subjectIds : [];
    if (chosen.some((id) => !offered.includes(id))) throw new EducoreError("ZEDU-SET-001", "This subject is not taught in this class.");
    return {classId, subjectIds: offered.filter((id) => chosen.includes(id))};
  });
}

/** What a teacher may read the marks of: class_subject, for the access rules. */
export const markKeys = (teaching: readonly Teaching[], classes: ReadonlyMap<string, readonly string[]>): string[] =>
  teaching.flatMap((item) => (item.subjectIds.length ? item.subjectIds : classes.get(item.classId) ?? []).map((subjectId) => `${item.classId}_${subjectId}`));

// ------------------------------------------------------------ marks

/** What a term is made of in a new school; it changes it under Settings. */
export const STARTING_PARTS: readonly MarkPart[] = [
  {id: "tests", en: "Tests", fr: "Contrôles", weight: 30},
  {id: "exam", en: "Exam", fr: "Examen", weight: 70},
];

export function checkParts(value: unknown, newId: () => string): MarkPart[] {
  const rows = list(value);
  if (!rows.length) throw new EducoreError("ZEDU-SET-001", "A term needs at least one kind of mark.");
  if (rows.length > LIMITS.markParts) throw tooMany(LIMITS.markParts);
  const seen = new Set<string>();
  return rows.map((row) => {
    const names = twoNames(row, 40, "Give each kind of mark a name.");
    const weight = numberIn(row.weight, 0.25, 100);
    if (weight === null) throw new EducoreError("ZEDU-SET-001", "How much a mark counts is a number from 0.25 to 100.");
    const known = typeof row.id === "string" && /^[A-Za-z0-9-]{1,40}$/.test(row.id) && !seen.has(row.id) ? row.id : newId();
    seen.add(known);
    return {id: known, ...names, weight};
  });
}

/** The marks that changed, by pupil and part. null takes a mark away. */
export function checkMarks(value: unknown, partIds: ReadonlySet<string>, max: number): Record<string, Record<string, Mark | null>> {
  const rows = Object.entries((value && typeof value === "object" && !Array.isArray(value) ? value : {}) as Record<string, unknown>);
  if (!rows.length || rows.length > LIMITS.classPupils) throw new EducoreError("ZEDU-MRK-001", "There is no mark to save.");
  return Object.fromEntries(rows.map(([pupilId, row]) => {
    const marks = Object.entries((row && typeof row === "object" ? row : {}) as Record<string, unknown>).map(([part, typed]): [string, Mark | null] => {
      if (!partIds.has(part)) throw new EducoreError("ZEDU-MRK-007", "The kinds of marks were changed under Settings. Reload the page.", "failed-precondition");
      const mark = typed === null || typed === ABSENT ? typed : numberIn(typed, 0, max);
      if (mark === null && typed !== null) throw new EducoreError("ZEDU-MRK-001", "A mark goes from 0 to {max}.", "invalid-argument", {max});
      return [part, mark];
    });
    return [pupilId, Object.fromEntries(marks)];
  }));
}

/** Short texts that changed, by pupil. An empty one is taken away (null). */
export function checkTexts(value: unknown, max: number): Record<string, string | null> {
  const rows = Object.entries((value && typeof value === "object" && !Array.isArray(value) ? value : {}) as Record<string, unknown>);
  if (rows.length > LIMITS.classPupils) throw tooMany(LIMITS.classPupils);
  return Object.fromEntries(rows.map(([pupilId, text]) => [pupilId, cleanText(text, max) || null]));
}

// ------------------------------------------------------------ pupils

export interface PupilFields {
  /** Empty: the school gives the next one. */
  number: string;
  lastName: string;
  firstName: string;
  birthDate: string;
  sex: "" | "F" | "M";
  guardianName: string;
  guardianPhone: string;
}

export const LEFT_REASONS = ["finished", "other_school", "stopped", "mistake", "other"] as const;

const wrong = (template: string) => new EducoreError("ZEDU-PUP-001", template);

/** The fields of a pupil, checked. `today` is YYYY-MM-DD. */
export function checkPupil(value: unknown, today: string): PupilFields {
  const data = (value ?? {}) as Data;
  const lastName = cleanText(data.lastName, 80);
  if (!lastName) throw wrong("Write the pupil's name.");
  const number = cleanText(data.number, 40).toUpperCase().replace(/\s+/g, "");
  if (number && !/^[A-Z0-9][A-Z0-9-]{0,23}$/.test(number)) throw wrong("A pupil number has up to 24 letters, figures and dashes.");
  const birthDate = data.birthDate ?? "";
  if (birthDate !== "" && (!isDate(birthDate) || birthDate >= today || birthDate < "1950-01-01")) throw wrong("The date of birth is not possible.");
  const sex = data.sex ?? "";
  if (sex !== "" && sex !== "F" && sex !== "M") throw wrong("Write F or M for the sex, or nothing.");
  const guardianPhone = cleanText(data.guardianPhone, 40);
  if (guardianPhone && !/^\+?[0-9 ().-]{6,24}$/.test(guardianPhone)) throw wrong("This telephone number is not possible.");
  return {number, lastName, firstName: cleanText(data.firstName, 80), birthDate: birthDate as string, sex, guardianName: cleanText(data.guardianName, 120), guardianPhone};
}

/** What the pupil's own document holds of the fields (teachers read it). */
export function pupilRecord(fields: PupilFields, number: string): Data {
  const name = `${fields.lastName} ${fields.firstName}`.trim();
  return {number, lastName: fields.lastName, firstName: fields.firstName, sortName: sortName(name), search: searchTerms(name, number)};
}
/** What only the office reads. */
export const pupilDetails = ({birthDate, sex, guardianName, guardianPhone}: PupilFields): Data => ({birthDate, sex, guardianName, guardianPhone});

/** "CDK" and 7 give CDK-0007. */
export const pupilNumber = (prefix: string, count: number): string => `${prefix}-${String(count).padStart(4, "0")}`;

export interface Enrolment {yearId: string; classId: string; className: string; from: string; to: string}

/** The classes a pupil was in: the open one ends today, and a new one starts. */
export function enrol(before: unknown, next: {yearId: string; classId: string; className: string} | null, day: string): Enrolment[] {
  const past = (Array.isArray(before) ? before as Enrolment[] : []).map((item) => (item.to ? item : {...item, to: day}));
  return (next ? [...past, {...next, from: day, to: ""}] : past).slice(-40);
}

// ------------------------------------------------------------ fees

/** One part of a class's fees and the day it must be paid by. Whole francs CFA. */
export interface FeeLine {id: string; en: string; fr: string; amount: number; dueOn: string}

export const PAY_METHODS = ["cash", "mtn", "orange", "bank", "cheque"] as const;

export function amountOf(value: unknown, min = 1): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > LIMITS.amount) throw new EducoreError("ZEDU-FEE-001", "An amount is a whole number of FCFA, up to {max}.", "invalid-argument", {max: LIMITS.amount});
  return value;
}

export function checkReason(value: unknown, message: string, errorId = "ZEDU-FEE-001"): string {
  const text = cleanText(value, 200);
  if (!text) throw new EducoreError(errorId, message);
  return text;
}

/** The lines of a fee list, in the order they must be paid. */
export function checkFees(value: unknown, newId: () => string): FeeLine[] {
  const rows = list(value);
  if (rows.length > LIMITS.feeLines) throw tooMany(LIMITS.feeLines);
  const seen = new Set<string>();
  return rows.map((row) => {
    const en = cleanText(row.en, 60);
    const fr = cleanText(row.fr, 60);
    if (!en && !fr) throw new EducoreError("ZEDU-FEE-001", "Give each line of the fee list a name.");
    if (!isDate(row.dueOn)) throw new EducoreError("ZEDU-FEE-001", "Give each line of the fee list the day it must be paid by.");
    const known = typeof row.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(row.id) && !seen.has(row.id) ? row.id : newId();
    seen.add(known);
    return {id: known, en: en || fr, fr: fr || en, amount: amountOf(row.amount), dueOn: row.dueOn};
  }).sort((a, b) => a.dueOn.localeCompare(b.dueOn));
}

export const feeTotal = (lines: readonly Pick<FeeLine, "amount">[]): number => lines.reduce((sum, line) => sum + line.amount, 0);

export function checkPayment(value: unknown): {amount: number; method: string; reference: string} {
  const data = (value ?? {}) as Data;
  const amount = amountOf(data.amount);
  const method = PAY_METHODS.find((item) => item === data.method);
  if (!method) throw new EducoreError("ZEDU-FEE-001", "Choose how the money was paid.");
  return {amount, method, reference: cleanText(data.reference, 60)};
}

/** "CDK" and 7 give CDK-R00007. */
export const receiptNumber = (prefix: string, count: number): string => `${prefix}-R${String(count).padStart(5, "0")}`;

// ------------------------------------------------------------ import

export interface ImportLine {line: number; classId: string; fields: PupilFields}
export interface ImportProblem {line: number; id: string; template: string; params: Record<string, string | number>; warning: boolean}

const problem = (line: number, error: EducoreError, warning = false): ImportProblem => ({line, id: error.id, template: error.template, params: error.params, warning});
export const nameKey = (fields: Pick<PupilFields, "lastName" | "firstName">): string => sortName(`${fields.lastName} ${fields.firstName}`.trim());
export const numberTaken = (number: string) => new EducoreError("ZEDU-PUP-002", "The number {number} is already used in this school.", "already-exists", {number});

/**
 * Checks the lines of a file on their own: the fields, the class, and numbers
 * or names that come twice. What the school already has is checked by the caller.
 */
export function checkLines(rows: unknown, classIds: ReadonlySet<string>, today: string): {lines: ImportLine[]; problems: ImportProblem[]} {
  const lines: ImportLine[] = [];
  const problems: ImportProblem[] = [];
  const numbers = new Set<string>();
  const names = new Set<string>();
  for (const [index, row] of list(rows).entries()) {
    const line = Number.isInteger(row.line) ? row.line as number : index + 2;
    try {
      const fields = checkPupil(row, today);
      const classId = String(row.classId ?? "");
      if (!classIds.has(classId)) throw wrong("This class does not exist in the current school year.");
      if (fields.number && numbers.has(fields.number)) throw new EducoreError("ZEDU-PUP-002", "The number {number} is twice in the file.", "already-exists", {number: fields.number});
      if (fields.number) numbers.add(fields.number);
      const key = `${classId} ${nameKey(fields)}`;
      if (names.has(key)) problems.push(problem(line, wrong("This name is twice in the same class."), true));
      names.add(key);
      lines.push({line, classId, fields});
    } catch (error) {
      if (!(error instanceof EducoreError)) throw error;
      problems.push(problem(line, error));
    }
  }
  return {lines, problems};
}
export const lineProblem = problem;
