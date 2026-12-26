/**
 * What the pages of the school application work with (ZEB-EDU-ARC-001). The
 * lists are copies of functions/src/educore/educore-core.ts;
 * tests/unit/educore.test.ts checks that they match.
 */
export const ROLES = ['owner', 'head', 'bursar', 'registrar', 'teacher'] as const;
export type Role = (typeof ROLES)[number];

export const MAY = {
  settings: ['owner', 'head'],
  people: ['owner', 'head'],
  pupils: ['owner', 'head', 'registrar'],
} as const satisfies Record<string, readonly Role[]>;
export type Right = keyof typeof MAY;
/** Who sees every pupil, with the parents' contacts. */
export const OFFICE: readonly Role[] = ['owner', 'head', 'bursar', 'registrar'];
export const HEAD_GIVES: readonly Role[] = ['registrar', 'teacher'];

export const ROLE_LABELS: Record<Role, string> = { owner: 'School owner', head: 'Head', bursar: 'Bursar', registrar: 'Registrar', teacher: 'Teacher' };
export const ROLE_HINTS: Record<Role, string> = {
  owner: 'Everything, and gives every role',
  head: 'Settings, classes, teachers and pupils',
  bursar: 'Sees the pupils and their parents’ contacts; fees come later',
  registrar: 'Adds, imports, moves and changes pupils',
  teacher: 'Sees only their own classes',
};

export const LEFT_REASONS = ['finished', 'other_school', 'stopped', 'mistake', 'other'] as const;
export const LEFT_LABELS: Record<(typeof LEFT_REASONS)[number], string> = {
  finished: 'Finished their studies here', other_school: 'Went to another school', stopped: 'Stopped school', mistake: 'Added by mistake', other: 'Another reason',
};

export const LIMITS = { importRows: 1000, importBatch: 200, terms: 6, bands: 12 } as const;

export interface TwoNames { en: string; fr: string }
export interface Band extends TwoNames { from: number | null; letter: string }
export interface Scale { kind: 'numbers' | 'letters'; max: number | null; pass: number | null; bands: Band[] }
export interface School { id: string; name: string; town: string; language: string; numberPrefix: string; currentYearId: string; pupilCount: number; scale: Scale }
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

export const emptyPupil = (): PupilForm => ({ number: '', lastName: '', firstName: '', birthDate: '', sex: '', guardianName: '', guardianPhone: '' });
export const fullName = (pupil: Pick<Pupil, 'lastName' | 'firstName'>): string => `${pupil.lastName} ${pupil.firstName}`.trim();

/** Classes as people read them: 6e before 10e. */
const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
export const byName = <T extends { name: string }>(items: T[]): T[] => [...items].sort((a, b) => collator.compare(a.name, b.name));

const plain = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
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
