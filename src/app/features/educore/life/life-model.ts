/**
 * The calendar, announcements, clubs and library of a school (ZEB-EDU-ARC-002
 * phases B and F). The lists and schoolDayOn are copies of
 * functions/src/educore/educore-life-core.ts; tests/unit/educore-life.test.ts
 * checks that they match.
 */
import type { Role, Term, TwoNames, Year } from '../educore-model';

export const LIFE_LIMITS = { name: 100, place: 100, body: 1500, about: 400, when: 100, author: 100, fileBytes: 5 * 1024 * 1024 } as const;
export const EVENT_KINDS = ['event', 'exam', 'meeting', 'sport', 'trip', 'other'] as const;
export const NEWS_KINDS = ['news', 'event', 'registration', 'fees', 'other'] as const;
export const CLUB_KINDS = ['sport', 'science', 'coding', 'debate', 'music', 'arts', 'language', 'nature', 'other'] as const;
export const SHELVES = ['textbook', 'past_paper', 'guide', 'video', 'document'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export type NewsKind = (typeof NEWS_KINDS)[number];
export type ClubKind = (typeof CLUB_KINDS)[number];
export type Shelf = (typeof SHELVES)[number];
interface Look { label: string; icon: string }

export const EVENT_LOOKS: Record<EventKind | 'term' | 'off', Look> = {
  event: { label: 'Event', icon: 'event' }, exam: { label: 'Examination', icon: 'edit_note' }, meeting: { label: 'Meeting', icon: 'groups' }, sport: { label: 'Sport', icon: 'fitness_center' },
  trip: { label: 'Trip', icon: 'directions_bus' }, other: { label: 'Other', icon: 'event_note' }, term: { label: 'School term', icon: 'school' }, off: { label: 'No school', icon: 'event_busy' },
};
export const NEWS_LOOKS: Record<NewsKind, Look> = {
  news: { label: 'News', icon: 'campaign' }, event: { label: 'Event', icon: 'event' }, registration: { label: 'Registration', icon: 'description' }, fees: { label: 'Fees', icon: 'payments' }, other: { label: 'Other', icon: 'info' },
};
export const CLUB_LOOKS: Record<ClubKind, Look> = {
  sport: { label: 'Sport', icon: 'fitness_center' }, science: { label: 'Science', icon: 'lightbulb' }, coding: { label: 'Coding', icon: 'code' }, debate: { label: 'Debate', icon: 'mic' }, music: { label: 'Music', icon: 'headphones' },
  arts: { label: 'Arts', icon: 'palette' }, language: { label: 'Languages', icon: 'translate' }, nature: { label: 'Nature', icon: 'forest' }, other: { label: 'Other', icon: 'diversity_3' },
};
export const SHELF_LOOKS: Record<Shelf, Look> = {
  textbook: { label: 'Textbooks', icon: 'menu_book' }, past_paper: { label: 'Past papers', icon: 'article' }, guide: { label: 'Study guides', icon: 'library_books' }, video: { label: 'Videos', icon: 'play_circle' }, document: { label: 'Documents', icon: 'folder_open' },
};
/** From Monday. */
export const WEEKDAYS: readonly string[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export interface Hours { open: string; close: string }
export type Week = (Hours | null)[];
export interface DayOff extends TwoNames { id: string; from: string; to: string }
export interface SchoolEvent extends TwoNames { id: string; kind: EventKind; from: string; to: string; start: string; end: string; place: string; families: boolean }
export interface SchoolCalendar { week: Week | null; daysOff: DayOff[]; events: SchoolEvent[] }
export const EMPTY_CALENDAR: SchoolCalendar = { week: null, daysOff: [], events: [] };
export const usualWeek = (): Week => WEEKDAYS.map((_, index) => (index < 5 ? { open: '07:30', close: '15:30' } : null));

export interface Announcement { id: string; title: TwoNames; body: TwoNames; kind: NewsKind; important: boolean; from: string; until: string; roles: Role[]; classIds: string[]; parents: boolean; pupils: boolean; byName: string }
export interface Club extends TwoNames { id: string; kind: ClubKind; about: TwoNames; when: string; place: string; places: number | null; active: boolean; leaderUid: string; leaderName: string; memberCount: number }
export interface ClubMember { id: string; number: string; name: string; className: string }
export interface Book extends TwoNames { id: string; shelf: Shelf; author: string; link: string; where: string; copies: number | null; classIds: string[]; families: boolean; file: string }

type Terms = readonly Pick<Term, 'startsOn' | 'endsOn'>[];
export const weekdayOf = (day: string): number => (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
export const addDays = (day: string, days: number): string => new Date(Date.parse(`${day}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const inside = (item: { from: string; to: string }, day: string) => item.from <= day && day <= item.to;

/** A day with school: inside a term, a weekday with hours, and not a day off. Without hours: Monday to Friday. */
export function schoolDayOn(terms: Terms, calendar: Partial<SchoolCalendar> | null, day: string): boolean {
  const weekday = weekdayOf(day);
  const open = calendar?.week ? !!calendar.week[weekday] : weekday < 5;
  return open && terms.some((term) => term.startsOn <= day && day <= term.endsOn) && !(calendar?.daysOff ?? []).some((off) => inside(off, day));
}
export interface SchoolToday { state: 'open' | 'soon' | 'ended' | 'closed'; hours: Hours | null; off: DayOff | null; next: string }
/** Today at school, by the clock of Cameroon (`time`, 07:30). */
export function todayAt(terms: Terms, calendar: SchoolCalendar | null, day: string, time: string): SchoolToday {
  const school = schoolDayOn(terms, calendar, day);
  const hours = school ? (calendar?.week?.[weekdayOf(day)] ?? null) : null;
  let next = '';
  for (let days = 1; days <= 200 && !next; days++) if (schoolDayOn(terms, calendar, addDays(day, days))) next = addDays(day, days);
  const state = !school ? 'closed' : hours && time < hours.open ? 'soon' : hours && time >= hours.close ? 'ended' : 'open';
  return { state, hours, off: calendar?.daysOff.find((off) => inside(off, day)) ?? null, next };
}
export const clockInCameroon = (now = new Date()): string => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Douala', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);

export interface CalendarDate extends TwoNames { id: string; kind: EventKind | 'term' | 'off'; from: string; to: string; start: string; end: string; place: string; families: boolean }
/** Terms, days off and events together, in order, from a day on. */
export function datesFrom(year: Pick<Year, 'terms'> | null, calendar: SchoolCalendar | null, day: string): CalendarDate[] {
  const plain = { start: '', end: '', place: '', families: true };
  return [
    ...(year?.terms ?? []).flatMap((term) => [
      { ...plain, id: `${term.id}-from`, kind: 'term' as const, en: `${term.en} begins`, fr: `Début\u00a0: ${term.fr}`, from: term.startsOn, to: term.startsOn },
      { ...plain, id: `${term.id}-to`, kind: 'term' as const, en: `${term.en} ends`, fr: `Fin\u00a0: ${term.fr}`, from: term.endsOn, to: term.endsOn },
    ]),
    ...(calendar?.daysOff ?? []).map((off) => ({ ...plain, ...off, kind: 'off' as const })),
    ...(calendar?.events ?? []),
  ].filter((item) => item.to >= day).sort((a, b) => a.from.localeCompare(b.from) || a.start.localeCompare(b.start));
}
/** Why an event looks wrong: examinations outside the terms, or a day without school. Only a warning. */
export function eventWarning(terms: Terms, calendar: SchoolCalendar | null, item: Pick<SchoolEvent, 'kind' | 'from'>): string {
  if (!item.from || schoolDayOn(terms, calendar, item.from)) return '';
  if (!terms.some((term) => term.startsOn <= item.from && item.from <= term.endsOn)) return 'This day is outside the terms of the school year.';
  return 'There is no school on this day.';
}

/** Easter Sunday (Gregorian calendar). */
export function easter(year: number): string {
  const [a, b, c] = [year % 19, Math.floor(year / 100), year % 100];
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return `${year}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String((n % 31) + 1).padStart(2, '0')}`;
}
/** The public holidays of Cameroon with a date known in advance, inside a school year. The Muslim feasts follow the moon: the school adds them. */
export function publicHolidays(year: Pick<Year, 'startsOn' | 'endsOn'>): Omit<DayOff, 'id'>[] {
  const first = Number(year.startsOn.slice(0, 4));
  const last = Number(year.endsOn.slice(0, 4));
  const found: Omit<DayOff, 'id'>[] = [];
  for (let at = first; at <= last; at++) {
    const sunday = easter(at);
    for (const [day, en, fr] of [
      [`${at}-01-01`, 'New Year’s Day', 'Jour de l’An'], [`${at}-02-11`, 'Youth Day', 'Fête de la Jeunesse'], [addDays(sunday, -2), 'Good Friday', 'Vendredi saint'], [`${at}-05-01`, 'Labour Day', 'Fête du Travail'],
      [addDays(sunday, 39), 'Ascension Day', 'Ascension'], [`${at}-05-20`, 'National Day', 'Fête nationale'], [`${at}-08-15`, 'Assumption Day', 'Assomption'], [`${at}-12-25`, 'Christmas Day', 'Noël'],
    ]) if (day >= year.startsOn && day <= year.endsOn) found.push({ en, fr, from: day, to: day });
  }
  return found;
}

/** How long a place is shown as filled: 12 of 20 places. */
export const freePlaces = (club: Pick<Club, 'places' | 'memberCount'>): number | null => (club.places === null ? null : Math.max(0, club.places - club.memberCount));
