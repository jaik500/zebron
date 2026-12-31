/**
 * The school home (ZEB-EDU-ARC-002 section 5): the blocks a school can show,
 * and the layouts it can start from. The lists are copies of
 * functions/src/educore/educore-home-core.ts; tests/unit/educore-home.test.ts
 * checks that they match.
 */
import { ROLES, Role, TwoNames, Year } from '../educore-model';

const EVERYONE: readonly Role[] = ROLES;
/** Who may see each block at most: a school can make this smaller, never larger. */
export const WIDGET_ROLES = {
  welcome: EVERYONE,
  today: EVERYONE,
  numbers: EVERYONE,
  portals: EVERYONE,
  myClasses: ['teacher'],
  feesYear: ['owner', 'head', 'bursar'],
  announcements: EVERYONE,
  results: ['owner', 'head'],
  events: EVERYONE,
  progress: ['owner', 'head'],
  moneyToday: ['owner', 'head', 'bursar'],
  levels: ['owner', 'head', 'bursar', 'registrar'],
  clubs: EVERYONE,
  rules: EVERYONE,
  library: EVERYONE,
  note: EVERYONE,
} as const satisfies Record<string, readonly Role[]>;
export type WidgetType = keyof typeof WIDGET_ROLES;
export const WIDGET_TYPES = Object.keys(WIDGET_ROLES) as WidgetType[];
export const OWN_WIDGETS: readonly WidgetType[] = ['note'];
/** Blocks with words of the school, and how long these may be. */
export const TEXT_LIMITS: Partial<Record<WidgetType, number>> = { welcome: 300, today: 60, rules: 400, note: 600 };
export const WIDGET_SIZES = ['s', 'm', 'l', 'f'] as const;
export type WidgetSize = (typeof WIDGET_SIZES)[number];
export const WIDGET_LINES = [5, 10, 20, 0] as const;
export const HOME_LIMITS = { widgets: 20, title: 60 } as const;

export interface HomeWidget { id: string; type: WidgetType; size: WidgetSize; roles: Role[]; lines: number; title: TwoNames; text: TwoNames }
/** `known`: the blocks that existed when the page was saved; any other is new to the school. */
export interface HomeLayout { widgets: HomeWidget[]; known: WidgetType[] }

export const SIZE_LABELS: Record<WidgetSize, string> = { s: 'Small', m: 'Medium', l: 'Large', f: 'Full width' };
/** `soon`: Zebron has not built it yet; the block shows labelled examples. */
export const WIDGET_INFO: Record<WidgetType, { label: string; text: string; icon: string; size: WidgetSize; lines?: true; soon?: true }> = {
  welcome: { label: 'Welcome to the school', text: 'The image, name and motto of the school, with your own words of welcome.', icon: 'waving_hand', size: 'l' },
  today: { label: 'Today at school', text: 'Whether there is school today, the hours and the next school day.', icon: 'event_available', size: 's' },
  numbers: { label: 'The school in numbers', text: 'Pupils, teachers, classes and levels.', icon: 'tag', size: 'l' },
  portals: { label: 'Parents and pupils', text: 'The way in for parents and for pupils.', icon: 'family_restroom', size: 's', soon: true },
  myClasses: { label: 'My classes', text: 'For teachers: their own classes, with a button to enter marks.', icon: 'meeting_room', size: 's' },
  feesYear: { label: 'Fees of the school year', text: 'What is received, left to pay and late, for the whole school.', icon: 'account_balance_wallet', size: 's' },
  announcements: { label: 'Announcements', text: 'News for the whole school.', icon: 'campaign', size: 's', soon: true },
  results: { label: 'Results of the term', text: 'Average of the school, pass rate and average of each class. Closed classes only.', icon: 'bar_chart', size: 's', lines: true },
  events: { label: 'Next dates', text: 'When the terms begin and end. Your own events come later.', icon: 'event', size: 's' },
  progress: { label: 'Progress of the term', text: 'Which classes have closed the term and published their report cards.', icon: 'checklist', size: 's', lines: true },
  moneyToday: { label: 'Money of today', text: 'What was received today, by way of paying.', icon: 'payments', size: 's' },
  levels: { label: 'Pupils by level', text: 'How many pupils there are in each level.', icon: 'stacked_bar_chart', size: 's', lines: true },
  clubs: { label: 'Clubs and activities', text: 'The clubs of the school.', icon: 'diversity_3', size: 's', soon: true },
  rules: { label: 'Discipline and conduct', text: 'The main rules in a few lines, with a link to all of them.', icon: 'verified_user', size: 's' },
  library: { label: 'School library', text: 'Textbooks, past papers and documents of the school.', icon: 'local_library', size: 's', soon: true },
  note: { label: 'Note of the school', text: 'Your own text, for example your steps at the end of a term.', icon: 'sticky_note_2', size: 's' },
};

export function newWidget(type: WidgetType, id: string = type): HomeWidget {
  return { id, type, size: WIDGET_INFO[type].size, roles: [...WIDGET_ROLES[type]], lines: 5, title: { en: '', fr: '' }, text: { en: '', fr: '' } };
}

/**
 * Nobody starts from an empty page. A school that never arranged its home has
 * the first one. Rows of twelve columns: 8 + 4, then three blocks of 4.
 */
export const STARTING_LAYOUTS: readonly { id: string; label: string; text: string; types: readonly WidgetType[] }[] = [
  { id: 'balanced', label: 'Balanced', text: 'A little of everything', types: ['welcome', 'today', 'numbers', 'portals', 'myClasses', 'feesYear', 'announcements', 'results', 'events', 'progress', 'moneyToday', 'clubs', 'rules', 'library'] },
  { id: 'fees', label: 'Fees first', text: 'The money at the top', types: ['welcome', 'today', 'feesYear', 'moneyToday', 'myClasses', 'levels', 'numbers', 'portals', 'announcements', 'events', 'progress'] },
  { id: 'results', label: 'Results first', text: 'Marks and report cards, without money', types: ['welcome', 'today', 'myClasses', 'results', 'progress', 'levels', 'numbers', 'portals', 'announcements', 'events', 'rules'] },
];
export const startingWidgets = (id = 'balanced'): HomeWidget[] => (STARTING_LAYOUTS.find((layout) => layout.id === id) ?? STARTING_LAYOUTS[0]).types.map((type) => newWidget(type));
/** What a school saved, without blocks Zebron no longer has (the shortcuts of December 2026). */
export const savedWidgets = (layout: HomeLayout | null): HomeWidget[] => layout?.widgets.filter((widget) => Object.hasOwn(WIDGET_ROLES, widget.type)) ?? startingWidgets();

/** The blocks these roles see. A layout never gives more than WIDGET_ROLES, whatever was saved. */
export const visibleWidgets = (widgets: readonly HomeWidget[], roles: readonly Role[]): HomeWidget[] =>
  widgets.filter((widget) => ((WIDGET_ROLES[widget.type] ?? []) as readonly Role[]).some((role) => roles.includes(role) && widget.roles.includes(role)));

/** Blocks made by Zebron since the school last saved its home. */
export const newTypes = (layout: HomeLayout | null): WidgetType[] => (layout ? WIDGET_TYPES.filter((type) => !layout.known.includes(type)) : []);

export type YearPlace = { state: 'term'; term: TwoNames; until: string } | { state: 'break'; term: TwoNames; from: string } | { state: 'over' };
/** Where a day falls: in a term, before the next one starts, or after the last. */
export function placeInYear(year: Pick<Year, 'terms'> | null, day: string): YearPlace | null {
  if (!year?.terms.length) return null;
  const now = year.terms.find((term) => term.startsOn <= day && day <= term.endsOn);
  if (now) return { state: 'term', term: now, until: now.endsOn };
  const next = year.terms.find((term) => term.startsOn > day);
  return next ? { state: 'break', term: next, from: next.startsOn } : { state: 'over' };
}

const later = (day: string, days: number): string => new Date(Date.parse(`${day}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
/** A day from Monday to Friday inside a term. Public holidays are not known yet. */
export function isSchoolDay(year: Pick<Year, 'terms'> | null, day: string): boolean {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return weekday > 0 && weekday < 6 && !!year?.terms.some((term) => term.startsOn <= day && day <= term.endsOn);
}
/** The next one after a day, or '' when the year has none left. */
export function nextSchoolDay(year: Pick<Year, 'terms'> | null, day: string): string {
  for (let days = 1; days <= 200; days++) if (isSchoolDay(year, later(day, days))) return later(day, days);
  return '';
}
/** The next beginnings and ends of terms, today included. */
export function nextDates(year: Pick<Year, 'terms'> | null, day: string): { day: string; term: TwoNames; begins: boolean }[] {
  return (year?.terms ?? []).flatMap((term) => [{ day: term.startsOn, term, begins: true }, { day: term.endsOn, term, begins: false }])
    .filter((item) => item.day >= day).sort((a, b) => a.day.localeCompare(b.day)).slice(0, 4);
}

export interface ClassSummary { average: number | null; highest: number | null; lowest: number | null; ranked: number; passed: number; points: number }
export interface SchoolResults { average: number | null; passRate: number | null; highest: number | null; lowest: number | null; pupils: number; closed: number }
/** The closed classes together: each pupil counts once, so a big class weighs more than a small one. */
export function schoolResults(classes: readonly ClassSummary[]): SchoolResults {
  const pupils = classes.reduce((sum, item) => sum + item.ranked, 0);
  const known = (values: (number | null)[]) => values.filter((value): value is number => value !== null);
  const [highest, lowest] = [known(classes.map((item) => item.highest)), known(classes.map((item) => item.lowest))];
  return {
    pupils, closed: classes.length,
    average: pupils ? Math.round(classes.reduce((sum, item) => sum + item.points, 0) / pupils) / 100 : null,
    passRate: pupils ? Math.round((classes.reduce((sum, item) => sum + item.passed, 0) / pupils) * 100) : null,
    highest: highest.length ? Math.max(...highest) : null, lowest: lowest.length ? Math.min(...lowest) : null,
  };
}

export interface FeesSummary { due: number; paid: number; left: number; late: number; pupils: number; owing: number; withoutList: number; at: Date }
