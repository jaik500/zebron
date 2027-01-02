/**
 * What the pages of the school application work with (ZEB-EDU-ARC-001). The
 * lists are copies of functions/src/educore/educore-core.ts;
 * tests/unit/educore.test.ts checks that they match.
 */
import { ABSENT, Mark, MarkPart, TermResults } from './educore-results';
import type { HomeLayout } from './home/home-model';
import type { PortalSettings } from './portal/portal-model';

export const ROLES = ['owner', 'head', 'bursar', 'registrar', 'teacher'] as const;
export type Role = (typeof ROLES)[number];

export const MAY = {
  settings: ['owner', 'head'],
  people: ['owner', 'head'],
  pupils: ['owner', 'head', 'registrar'],
  fees: ['owner', 'bursar'],
  seeFees: ['owner', 'head', 'bursar'],
  marks: ['owner', 'head', 'teacher'],
  results: ['owner', 'head'],
  news: ['owner', 'head', 'registrar'],
} as const satisfies Record<string, readonly Role[]>;
export type Right = keyof typeof MAY;
/** Who sees every pupil, with the parents' contacts. */
export const OFFICE: readonly Role[] = ['owner', 'head', 'bursar', 'registrar'];
export const HEAD_GIVES: readonly Role[] = ['registrar', 'teacher'];

export const ROLE_LABELS: Record<Role, string> = { owner: 'School owner', head: 'Head', bursar: 'Bursar', registrar: 'Registrar', teacher: 'Teacher' };
export const ROLE_HINTS: Record<Role, string> = {
  owner: 'Everything, and gives every role',
  head: 'Settings, classes, teachers, pupils and marks; sees the fees',
  bursar: 'Sets the fees and records payments; sees the pupils and their parents’ contacts',
  registrar: 'Adds, imports, moves and changes pupils',
  teacher: 'Sees only their own classes, and enters the marks of their subjects',
};

export const LEFT_REASONS = ['finished', 'other_school', 'stopped', 'mistake', 'other'] as const;
export const LEFT_LABELS: Record<(typeof LEFT_REASONS)[number], string> = {
  finished: 'Finished their studies here', other_school: 'Went to another school', stopped: 'Stopped school', mistake: 'Added by mistake', other: 'Another reason',
};

export const LIMITS = { importRows: 1000, importBatch: 200, terms: 6, bands: 12, feeLines: 12, markParts: 6, amount: 10_000_000, remark: 60, comment: 200 } as const;

export interface TwoNames { en: string; fr: string }
export interface Band extends TwoNames { from: number | null; letter: string }
export interface Scale { kind: 'numbers' | 'letters'; max: number | null; pass: number | null; bands: Band[] }
export interface School { id: string; name: string; town: string; language: string; numberPrefix: string; currentYearId: string; pupilCount: number; scale: Scale; markParts: MarkPart[];
  /** Null: not counted yet (a school opened before the home page). */
  teacherCount: number | null;
  /** Null: the school never arranged its home. */
  home: HomeLayout | null;
  /** The file of the image the school uploaded, or ''. */
  image: string;
  /** What parents and pupils may open, and read. */
  portals: PortalSettings;
  /** Copied from the page About our school. */
  about: { motto: TwoNames; photo: string; rules: TwoNames; rulesSection: string };
}
export interface Term extends TwoNames { id: string; startsOn: string; endsOn: string }
export interface Year { id: string; name: string; startsOn: string; endsOn: string; terms: Term[] }
export interface Subject extends TwoNames { id: string; coefficient: number; active: boolean }
export interface ClassSubject { subjectId: string; coefficient: number }
export interface SchoolClass { id: string; yearId: string; name: string; sortName: string; subjects: ClassSubject[]; pupilCount: number }
export interface Teaching { classId: string; subjectIds: string[] }
export interface StaffPerson { uid: string; name: string; roles: Role[]; teaching: Teaching[] }
export interface Enrolment { yearId: string; classId: string; className: string; from: string; to: string }
export interface Pupil { id: string; number: string; lastName: string; firstName: string; status: 'active' | 'left'; classId: string; enrolments: Enrolment[]; leftOn: string; leftReason: string }
export interface PupilDetails { birthDate: string; sex: '' | 'F' | 'M'; guardianName: string; guardianPhone: string }
export type PupilForm = Pick<Pupil, 'number' | 'lastName' | 'firstName'> & PupilDetails;

// ------------------------------------------------------------ marks

/** What a term is made of until the school changes it under Settings. */
export const STARTING_PARTS: readonly MarkPart[] = [{ id: 'tests', en: 'Tests', fr: 'Contrôles', weight: 30 }, { id: 'exam', en: 'Exam', fr: 'Examen', weight: 70 }];
export const MARK_NAMES: readonly TwoNames[] = [
  { en: 'Tests', fr: 'Contrôles' }, { en: 'Exam', fr: 'Examen' }, { en: 'Homework', fr: 'Devoirs' }, { en: 'Composition', fr: 'Composition' }, { en: 'Practical work', fr: 'Travaux pratiques' }, { en: 'Oral', fr: 'Oral' },
  ...[1, 2, 3, 4, 5, 6].map((number) => ({ en: `Sequence ${number}`, fr: `Séquence ${number}` })),
];
/** A closed term: the results as they were that day, with the scale of that day. */
export interface ClosedResults extends TermResults { closedOn: string; closedByName: string; scale: Scale }

/** What was typed: a mark, null when empty, undefined when it cannot be a mark. A comma is as good as a point. */
export function readMark(typed: string, max: number): Mark | null | undefined {
  const text = typed.trim();
  if (!text) return null;
  if (text === ABSENT) return ABSENT;
  if (!/^\d{1,4}([.,]\d{0,2})?$/.test(text)) return undefined;
  const mark = Number(text.replace(',', '.'));
  return mark <= max ? mark : undefined;
}

/** The letter and word of an average: the highest band that starts at it or below. */
export const bandOf = (scale: Scale, average: number): Band | null =>
  scale.bands.filter((band) => band.from !== null && band.from <= average).sort((a, b) => (b.from ?? 0) - (a.from ?? 0))[0] ?? null;

/** The term asked for, else today's; in the holidays the one that ended last, before the year the first. */
export const currentTerm = (terms: readonly Term[], today: string, asked?: string | null): Term | undefined =>
  terms.find((term) => term.id === asked) ?? terms.filter((term) => term.startsOn <= today).at(-1) ?? terms[0];

// ------------------------------------------------------------ report cards

/** A class's report cards in a term: the version published last, and whether something changed since. */
/** `shown`: the version parents and pupils see, or 0. */
export interface CardState { closed: boolean; pending: boolean; version: number; shown: number; on: string; byName: string }
export interface CardSubject extends TwoNames { id: string; coefficient: number; marks: (Mark | null)[]; average: number | null; rank: number; classAverage: number | null; remark: string }
/** A report card holds all it prints; once published it never changes (functions/src/educore/educore-cards.ts). */
export interface ReportCard {
  key: string; version: number; replaces: { version: number; on: string } | null; yearId: string; classId: string; termId: string; pupilId: string;
  school: { name: string; town: string; language: string }; yearName: string; className: string; term: TwoNames;
  pupil: { number: string; name: string; birthDate: string; sex: string };
  scale: Scale; parts: MarkPart[]; subjects: CardSubject[];
  average: number | null; rank: number; ranked: number; classAverage: number | null; highest: number | null; lowest: number | null;
  comment: string; closedOn: string; publishedOn: string; publishedByName: string;
}
export type CardLanguage = 'en' | 'fr';

/** Average times coefficient, and their sums: the general average is points over coefficients. */
export function cardPoints(subjects: readonly Pick<CardSubject, 'average' | 'coefficient'>[]): { points: (number | null)[]; total: number; coefficients: number } {
  const hundredths = subjects.map((item) => (item.average === null ? null : Math.round(item.average * 100) * item.coefficient));
  return {
    points: hundredths.map((value) => (value === null ? null : Math.round(value) / 100)),
    total: Math.round(hundredths.reduce<number>((sum, value) => sum + (value ?? 0), 0)) / 100,
    coefficients: subjects.reduce((sum, item) => sum + (item.average === null ? 0 : item.coefficient), 0),
  };
}

/** The printed words, in both languages: the paper is in the language of the school, whoever prints it. */
export const CARD_WORDS = {
  title: { en: 'Report card', fr: 'Bulletin de notes' }, year: { en: 'School year', fr: 'Année scolaire' },
  name: { en: 'Name', fr: 'Nom et prénom' }, number: { en: 'Pupil number', fr: 'Matricule' }, className: { en: 'Class', fr: 'Classe' },
  born: { en: 'Date of birth', fr: 'Date de naissance' }, sex: { en: 'Sex', fr: 'Sexe' }, F: { en: 'Girl', fr: 'Fille' }, M: { en: 'Boy', fr: 'Garçon' },
  subject: { en: 'Subject', fr: 'Matière' }, average: { en: 'Average', fr: 'Moyenne' }, coefficient: { en: 'Coef.', fr: 'Coef.' }, points: { en: 'Points', fr: 'Points' },
  rank: { en: 'Rank', fr: 'Rang' }, classAverage: { en: 'Class average', fr: 'Moy. de la classe' }, remark: { en: 'Remark', fr: 'Appréciation' }, total: { en: 'Total', fr: 'Total' },
  general: { en: 'General average', fr: 'Moyenne générale' }, of: { en: 'of', fr: 'sur' }, highest: { en: 'Highest average', fr: 'Plus forte moyenne' }, lowest: { en: 'Lowest average', fr: 'Plus faible moyenne' },
  comment: { en: 'Comment of the head', fr: 'Appréciation du chef d’établissement' }, absent: { en: 'Abs.', fr: 'Abs.' },
  absentHint: { en: 'Abs.: absent with a good reason, does not count.', fr: 'Abs. : absence justifiée, ne compte pas.' }, missingHint: { en: '–: no mark, does not count.', fr: '– : pas de note, ne compte pas.' },
  parent: { en: 'Parent or guardian', fr: 'Parent ou tuteur' }, teacher: { en: 'Class teacher', fr: 'Professeur principal' }, head: { en: 'Head: signature and stamp', fr: 'Chef d’établissement : signature et cachet' },
  published: { en: 'Published on', fr: 'Publié le' }, version: { en: 'Version', fr: 'Version' }, replaces: { en: 'replaces version', fr: 'remplace la version' }, ofDay: { en: 'of', fr: 'du' },
  preview: { en: 'Preview, not published', fr: 'Aperçu, non publié' },
} as const satisfies Record<string, TwoNames>;

// ------------------------------------------------------------ fees

export const PAY_METHODS = ['cash', 'mtn', 'orange', 'bank', 'cheque'] as const;
export type PayMethod = (typeof PAY_METHODS)[number];
export const PAY_LABELS: Record<PayMethod, string> = { cash: 'Cash', mtn: 'MTN MoMo', orange: 'Orange Money', bank: 'Bank transfer or deposit', cheque: 'Cheque' };

export interface FeeLine extends TwoNames { id: string; amount: number; dueOn: string }
/** Usual names of the parts: typed in one language, the other fills itself. */
export const FEE_NAMES: readonly TwoNames[] = [
  { en: 'Registration', fr: 'Inscription' }, { en: 'First instalment', fr: 'Première tranche' }, { en: 'Second instalment', fr: 'Deuxième tranche' }, { en: 'Third instalment', fr: 'Troisième tranche' },
  { en: 'Parents’ association', fr: 'Association des parents (APEE)' }, { en: 'Exam fees', fr: 'Frais d’examen' }, { en: 'Uniform', fr: 'Tenue scolaire' }, { en: 'Books', fr: 'Livres' }, { en: 'Canteen', fr: 'Cantine' }, { en: 'Transport', fr: 'Transport' },
];

/** Both names of a part from the one typed: the usual pair, else the other name kept while this one did not change, else the same text. */
export const feeNames = (typed: string, language: 'en' | 'fr', before?: TwoNames): TwoNames => pairedNames(FEE_NAMES, typed, language, before);
export function pairedNames(usuals: readonly TwoNames[], typed: string, language: 'en' | 'fr', before?: TwoNames): TwoNames {
  const name = typed.trim();
  const usual = usuals.find((item) => plain(item[language]) === plain(name));
  if (usual) return { ...usual };
  return before && before[language] === name ? { en: before.en, fr: before.fr } : { en: name, fr: name };
}

/** What a pupil paid in a year, and their discount. What they owe is worked out from the fee list. */
export interface PupilAccount { pupilId: string; yearId: string; paid: number; discount: number; discountReason: string }
export interface Payment {
  id: string; receipt: string; pupilId: string; pupilNumber: string; pupilName: string; yearId: string; className: string;
  amount: number; method: PayMethod; reference: string; left: number; day: string; byName: string;
  cancelledOn: string; cancelReason: string; cancelledByName: string;
}
export interface FeePart extends FeeLine { left: number; late: boolean }
export interface FeeState { total: number; discount: number; paid: number; left: number; late: number; parts: FeePart[] }

/**
 * Where a pupil stands on a day. Payments fill the lines in the order of
 * their days; a discount comes off the last lines. A line is late the day
 * after it was due.
 */
export function feeState(lines: readonly FeeLine[], account: Pick<PupilAccount, 'paid' | 'discount'> | null | undefined, today: string): FeeState {
  const { paid = 0, discount = 0 } = account ?? {};
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  let owed = Math.max(0, total - discount);
  let money = paid;
  const parts = [...lines].sort((a, b) => a.dueOn.localeCompare(b.dueOn)).map((line) => {
    const amount = Math.min(line.amount, owed);
    owed -= amount;
    const covered = Math.min(amount, money);
    money -= covered;
    const left = amount - covered;
    return { ...line, amount, left, late: left > 0 && line.dueOn < today };
  });
  return { total, discount, paid, left: total - discount - paid, late: parts.reduce((sum, part) => sum + (part.late ? part.left : 0), 0), parts };
}

/**
 * The money of one day: what was received, less the receipts cancelled that
 * day. A receipt cancelled later does not change a day already counted.
 */
export function dayTotals(day: string, payments: readonly Payment[]): { received: Payment[]; cancelled: Payment[]; total: number; byMethod: { method: PayMethod; amount: number }[] } {
  const received = payments.filter((item) => item.day === day);
  const cancelled = payments.filter((item) => item.cancelledOn === day);
  const sum = (items: Payment[]) => items.reduce((total, item) => total + item.amount, 0);
  const of = (items: Payment[], method: PayMethod) => sum(items.filter((item) => item.method === method));
  return {
    received, cancelled, total: sum(received) - sum(cancelled),
    byMethod: PAY_METHODS.map((method) => ({ method, amount: of(received, method) - of(cancelled, method) })).filter((item) => received.concat(cancelled).some((payment) => payment.method === item.method)),
  };
}

/** Today in Cameroon, as the server counts days. */
export const schoolDay = (now = new Date()): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Douala' }).format(now);

export const emptyPupil = (): PupilForm => ({ number: '', lastName: '', firstName: '', birthDate: '', sex: '', guardianName: '', guardianPhone: '' });
export const fullName = (pupil: Pick<Pupil, 'lastName' | 'firstName'>): string => `${pupil.lastName} ${pupil.firstName}`.trim();

/** Classes as people read them: 6e before 10e. */
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
export const byName = <T extends { name: string }>(items: T[]): T[] => [...items].sort((a, b) => collator.compare(a.name, b.name));

const plain = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** The usual levels, French and English, from the youngest to the oldest pupils. */
const LEVELS: [RegExp, (number: number) => number][] = [
  [/^petite section|^ps\b/, () => 1], [/^moyenne section|^ms\b/, () => 2], [/^grande section|^gs\b/, () => 3],
  [/^(?:pre-?nursery|nursery|maternelle)\s*(\d)?/, (number) => number || 1],
  [/^sil\b/, () => 10], [/^cp\b/, () => 11], [/^ce\s*([12])\b/, (number) => 11 + number], [/^cm\s*([12])\b/, (number) => 13 + number],
  [/^(?:class|primary)\s*([1-6])(?!\d)/, (number) => 9 + number],
  [/^([3-6])\s*(?:e|eme)\b/, (number) => 26 - number], [/^(?:2\s*n?de|seconde)\b/, () => 24], [/^(?:1\s*e?re|premiere)\b/, () => 25], [/^(?:tle|terminale)\b/, () => 26],
  [/^form\s*([1-5])(?!\d)/, (number) => 19 + number], [/^(?:lower sixth|form 6 lower)\b/, () => 25], [/^(?:upper sixth|form 6 upper)\b/, () => 26],
];
const UNKNOWN_LEVEL = 99;
function levelRank(name: string): number {
  for (const [pattern, rank] of LEVELS) {
    const found = pattern.exec(plain(name).trim());
    if (found) return rank(Number(found[1] ?? 0));
  }
  return UNKNOWN_LEVEL;
}

/** "Form 5 A" is section A of the level Form 5; "Form 5" and "6e" are levels without a section. */
export function levelOf(name: string): { level: string; section: string } {
  const whole = { level: name.trim(), section: '' };
  if (/^\d+\s*(?:e|eme|er|re|ere|de|nde)$/.test(plain(whole.level))) return whole;
  const found = /^(.*[\d\s-])([a-z]\d{0,2})$/i.exec(whole.level) ?? /^(.*\s)(\d{1,2})$/.exec(whole.level);
  const level = found?.[1].replace(/[\s-]+$/, '') ?? '';
  // The number of Nursery 2 or Form 5 belongs to the level.
  if (!found || !level || /^(?:pre-?nursery|nursery|maternelle|form|class|primary)$/.test(plain(level)) || (levelRank(level) === UNKNOWN_LEVEL && (!/\d/.test(level) || /^\d+$/.test(found[2])))) return whole;
  return { level, section: found[2].toUpperCase() };
}

/** Classes in school order: 6e before 5e, Form 1 before Form 2. Others after, by name. */
export const inSchoolOrder = <T extends { name: string }>(items: T[]): T[] =>
  items.map((item) => ({ item, rank: levelRank(item.name), ...levelOf(item.name) }))
    .sort((a, b) => a.rank - b.rank || collator.compare(a.level, b.level) || collator.compare(a.section, b.section)).map(({ item }) => item);

export interface Level { name: string; pupilCount: number; classes: { item: SchoolClass; label: string }[] }
/** One line per level, with its classes: Form 5 holds 5A, 5B and 5C. */
export function levelsOf(classes: SchoolClass[]): Level[] {
  const levels = new Map<string, Level>();
  for (const item of inSchoolOrder(classes)) {
    const { level, section } = levelOf(item.name);
    const key = plain(level).replace(/\s+/g, ' ');
    const found = levels.get(key) ?? { name: level, pupilCount: 0, classes: [] };
    const form = /^form\s*(\d+)$/i.exec(level);
    found.classes.push({ item, label: form && section ? `${form[1]}${section}` : item.name });
    found.pupilCount += item.pupilCount;
    levels.set(key, found);
  }
  // A level with one class goes by the name of that class.
  return [...levels.values()].map((level) => (level.classes.length > 1 ? level : { ...level, name: level.classes[0].item.name }));
}
/** The word an indexed search uses: the longest one typed, up to 12 letters. */
export const searchTerm = (typed: string): string => plain(typed).split(/[^a-z0-9]+/).filter((word) => word.length > 1).sort((a, b) => b.length - a.length)[0]?.slice(0, 12) ?? '';
/** Every word typed starts a word of the name or number. */
export function matches(pupil: Pick<Pupil, 'lastName' | 'firstName' | 'number'>, typed: string): boolean {
  const words = `${plain(fullName(pupil))} ${plain(pupil.number)}`.split(/[^a-z0-9]+/);
  return plain(typed).split(/[^a-z0-9]+/).filter(Boolean).every((part) => words.some((word) => word.startsWith(part)));
}

/** The first of the three usual terms, spread over a school year that starts in September. */
export function startingYear(today: Date): Omit<Year, 'id'> {
  const start = today.getMonth() >= 6 ? today.getFullYear() : today.getFullYear() - 1;
  return {
    name: `${start}–${start + 1}`, startsOn: `${start}-09-07`, endsOn: `${start + 1}-06-11`,
    terms: [
      { id: '', en: 'First term', fr: '1er trimestre', startsOn: `${start}-09-07`, endsOn: `${start}-12-18` },
      { id: '', en: 'Second term', fr: '2e trimestre', startsOn: `${start + 1}-01-04`, endsOn: `${start + 1}-03-26` },
      { id: '', en: 'Third term', fr: '3e trimestre', startsOn: `${start + 1}-04-05`, endsOn: `${start + 1}-06-11` },
    ],
  };
}
