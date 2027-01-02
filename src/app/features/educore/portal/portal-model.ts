/**
 * What the parent and student portals show (ZEB-EDU-ARC-002 phases C and E).
 * Everything comes from the function educorePortal, which decides what a family
 * may see (functions/src/educore/educore-portal-core.ts).
 */
import type { PayMethod, ReportCard, TwoNames } from '../educore-model';
import type { CalendarDate, ClubKind, Hours, NewsKind, Shelf, Week } from '../life/life-model';

export const RELATIONS = ['mother', 'father', 'guardian', 'family', 'other'] as const;
export type Relation = (typeof RELATIONS)[number];
export const RELATION_LABELS: Record<Relation, string> = { mother: 'Mother', father: 'Father', guardian: 'Guardian', family: 'Family member', other: 'Another person' };
export const PORTAL_LIMITS = { parents: 4, codeDays: 14, pupilAge: 16, text: 600 } as const;

export interface PortalSettings { parents: boolean; pupils: boolean; rank: boolean; extremes: boolean; pay: TwoNames; contact: TwoNames; care: TwoNames }
export function portalSettings(value: unknown): PortalSettings {
  const data = (value ?? {}) as Partial<PortalSettings>;
  const pair = (item?: TwoNames): TwoNames => ({ en: item?.en ?? '', fr: item?.fr ?? '' });
  return { parents: data.parents === true, pupils: data.pupils === true, rank: data.rank === true, extremes: data.extremes === true, pay: pair(data.pay), contact: pair(data.contact), care: pair(data.care) };
}

export type LinkState = 'invited' | 'waiting' | 'active' | 'stopped';
export const LINK_LABELS: Record<LinkState, string> = { invited: 'Invitation not used yet', waiting: 'Waits for your confirmation', active: 'Now open', stopped: 'Stopped' };
/** A link as the office sees it. */
export interface FamilyLink {
  id: string; pupilId: string; pupilNumber: string; pupilName?: string; kind: 'parent' | 'pupil'; name: string; relation: Relation | ''; phone: string; state: LinkState;
  accountName: string; accountEmail: string; accountVerified: boolean; codeUntil: string; rights: { cards: boolean; fees: boolean }; documentOn: string; lastVisit: string; agreedOn: string;
}

// ------------------------------------------------------------ the portal itself

/** One child (or oneself) in the list. `problem`: why it does not open now. */
export interface PortalPerson { key: string; school: string; kind: 'parent' | 'pupil'; name: string; className: string; problem: { id: string; template: string } | null }
export type FamilyDate = Omit<CalendarDate, 'id' | 'families'>;
export interface FamilyNews { id: string; title: TwoNames; body: TwoNames; kind: NewsKind; important: boolean; from: string }
export interface CardInShort { term: TwoNames; yearName: string; average: number | null; rank: number; ranked: number; classAverage: number | null; max: number; shownOn: string }
export interface PortalHome {
  kind: 'parent' | 'pupil'; name: string; number: string; className: string; left: boolean; school: { name: string; town: string }; year: string; rights: { cards: boolean; fees: boolean }; day: string;
  today: { open: boolean; hours: Hours | null; next: string }; dates: FamilyDate[]; card: CardInShort | null;
  fees: { left: number; late: number; lateSince: string; due: number; paid: number } | null;
  news: FamilyNews[]; newsCount: number; contact: TwoNames; care: TwoNames; pupilAccount: { agreed: boolean } | null;
}
export type FamilyCard = ReportCard & { shownOn: string };
export interface PortalFees {
  fees: { due: number; discount: number; paid: number; left: number; late: number; lateSince: string; year: string; lines: (TwoNames & { amount: number; dueOn: string; left: number })[] } | null;
  pay: TwoNames; receipts: { receipt: string; day: string; amount: number; method: PayMethod; cancelled: boolean }[];
}
export interface FamilyClub extends TwoNames { id: string; kind: ClubKind; about: TwoNames; when: string; place: string; leaderName: string; mine: boolean; free: number | null }
export interface FamilyBook extends TwoNames { id: string; shelf: Shelf; author: string; link: string; where: string; copies: number | null; file: boolean }
export interface PortalPages {
  home: PortalHome; cards: { cards: FamilyCard[] }; fees: PortalFees; news: { news: FamilyNews[] }; dates: { year: string; dates: FamilyDate[]; week: Week | null }; clubs: { clubs: FamilyClub[] }; library: { books: FamilyBook[] };
  file: { pdf: string }; agree: { ok: boolean };
}
/** Where the pages come from: the function for a family, a preview for the school. */
export type PortalSource = <P extends keyof PortalPages>(page: P, data?: Record<string, unknown>) => Promise<PortalPages[P]>;

// ------------------------------------------------------------ an invented child

/** What "See as a parent" shows: no pupil of the school is read. Dates lie around the day it is opened. */
export function inventedPortal(kind: 'parent' | 'pupil', settings: PortalSettings, school: { name: string; town: string; language: string }, today: string, year: string): PortalSource {
  const day = (days: number) => new Date(Date.parse(`${today}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
  const plain = { start: '', end: '', place: '' };
  const dates: FamilyDate[] = [
    { ...plain, en: 'Meeting of parents and teachers', fr: 'Réunion des parents et des enseignants', kind: 'meeting', from: day(6), to: day(6), start: '15:00', end: '17:00', place: '' },
    { ...plain, en: 'The examinations begin', fr: 'Début des examens', kind: 'exam', from: day(20), to: day(25) },
  ];
  const news: FamilyNews[] = [
    { id: '1', kind: 'event', important: true, from: today, title: { en: 'Meeting of parents', fr: 'Réunion des parents' }, body: { en: 'The teachers wait for you in the classrooms.', fr: 'Les enseignants vous attendent dans les classes.' } },
    { id: '2', kind: 'registration', important: false, from: day(-3), title: { en: 'Registration for the next year is open', fr: 'Les inscriptions pour l’année prochaine sont ouvertes' }, body: { en: 'See the office with the report card of this year.', fr: 'Passez au secrétariat avec le bulletin de cette année.' } },
  ];
  const term = { en: 'First term', fr: '1er trimestre' };
  const subject = (en: string, fr: string, coefficient: number, marks: number[], average: number, rank: number) => ({ id: en, en, fr, coefficient, marks, average, rank: settings.rank ? rank : 0, classAverage: 11.2, remark: '' });
  const card: FamilyCard = {
    key: '', version: 1, replaces: null, yearId: '', classId: '', termId: '', pupilId: '', school, yearName: year, className: '4e A', term, pupil: { number: 'EX0001', name: 'EXEMPLE Aline', birthDate: '', sex: 'F' },
    scale: { kind: 'numbers', max: 20, pass: 10, bands: [{ from: 14, letter: 'B', en: 'Good', fr: 'Bien' }, { from: 12, letter: 'C', en: 'Fairly good', fr: 'Assez bien' }, { from: 0, letter: 'D', en: 'Satisfactory', fr: 'Passable' }] },
    parts: [{ id: 'tests', en: 'Tests', fr: 'Contrôles', weight: 30 }, { id: 'exam', en: 'Exam', fr: 'Examen', weight: 70 }],
    subjects: [subject('Mathematics', 'Mathématiques', 4, [13, 12], 12.3, 9), subject('French', 'Français', 4, [14, 15], 14.7, 4), subject('English', 'Anglais', 3, [12, 14], 13.4, 7)],
    average: 13.47, rank: settings.rank ? 6 : 0, ranked: settings.rank ? 34 : 0, classAverage: 11.35, highest: settings.extremes ? 16.2 : null, lowest: settings.extremes ? 6.4 : null,
    comment: school.language === 'en' ? 'Good work. Keep it up.' : 'Bon travail. Continuez ainsi.', closedOn: day(-12), publishedOn: day(-10), publishedByName: '', shownOn: day(-9),
  };
  const fees = { due: 150_000, discount: 0, paid: 90_000, left: 60_000, late: 10_000, lateSince: day(-15), year, lines: [{ en: 'First instalment', fr: 'Première tranche', amount: 100_000, dueOn: day(-15), left: 10_000 }, { en: 'Second instalment', fr: 'Deuxième tranche', amount: 50_000, dueOn: day(40), left: 50_000 }] };
  const pages: PortalPages = {
    home: {
      kind, name: 'EXEMPLE Aline', number: 'EX0001', className: '4e A', left: false, school, year, rights: { cards: true, fees: kind === 'parent' }, day: today, today: { open: true, hours: { open: '07:30', close: '15:30' }, next: [1, 2, 3].map(day).find((date) => new Date(`${date}T12:00:00Z`).getUTCDay() % 6 !== 0)! }, dates,
      card: { term, yearName: year, average: card.average, rank: card.rank, ranked: card.ranked, classAverage: card.classAverage, max: 20, shownOn: card.shownOn }, fees: kind === 'parent' ? fees : null,
      news, newsCount: news.length, contact: settings.contact, care: settings.care, pupilAccount: null,
    },
    cards: { cards: [card] }, fees: { fees, pay: settings.pay, receipts: [{ receipt: 'EX-00012', day: day(-40), amount: 90_000, method: 'cash', cancelled: false }] },
    news: { news }, dates: { year, dates, week: null },
    clubs: { clubs: [{ id: '1', en: 'Science club', fr: 'Club de sciences', kind: 'science', about: { en: 'Experiments every week.', fr: 'Des expériences chaque semaine.' }, when: '14:00', place: '', leaderName: '', mine: true, free: 4 }] },
    library: { books: [{ id: '1', en: 'Mathematics, past papers', fr: 'Mathématiques, anciennes épreuves', shelf: 'past_paper', author: '', link: '', where: '', copies: null, file: false }] },
    file: { pdf: '' }, agree: { ok: true },
  };
  return async (page) => pages[page];
}
