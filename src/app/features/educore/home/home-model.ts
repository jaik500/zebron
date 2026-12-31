/**
 * The school home (ZEB-EDU-ARC-002 section 5): the blocks a school can show,
 * and the layouts it can start from. The lists are copies of
 * functions/src/educore/educore-home-core.ts; tests/unit/educore-home.test.ts
 * checks that they match.
 */
import { ROLES, Right, Role, TwoNames, Year } from '../educore-model';

const EVERYONE: readonly Role[] = ROLES;
/** Who may see each block at most: a school can make this smaller, never larger. */
export const WIDGET_ROLES = {
  welcome: EVERYONE,
  numbers: EVERYONE,
  myClasses: ['teacher'],
  progress: ['owner', 'head'],
  results: ['owner', 'head'],
  moneyToday: ['owner', 'head', 'bursar'],
  feesYear: ['owner', 'head', 'bursar'],
  levels: ['owner', 'head', 'bursar', 'registrar'],
  rules: EVERYONE,
  note: EVERYONE,
  links: EVERYONE,
} as const satisfies Record<string, readonly Role[]>;
export type WidgetType = keyof typeof WIDGET_ROLES;
export const WIDGET_TYPES = Object.keys(WIDGET_ROLES) as WidgetType[];
export const OWN_WIDGETS: readonly WidgetType[] = ['note', 'links'];
export const WIDGET_SIZES = ['s', 'm', 'f'] as const;
export type WidgetSize = (typeof WIDGET_SIZES)[number];
export const WIDGET_LINES = [5, 10, 20, 0] as const;
export const LINK_PAGES = ['pupils', 'import', 'classes', 'marks', 'results', 'cards', 'fees', 'day', 'lists', 'settings'] as const;
export type LinkPage = (typeof LINK_PAGES)[number];
export const HOME_LIMITS = { widgets: 12, title: 60, note: 600 } as const;

export interface HomeWidget { id: string; type: WidgetType; size: WidgetSize; roles: Role[]; lines: number; title: TwoNames; text: TwoNames; pages: LinkPage[] }
/** `known`: the blocks that existed when the page was saved; any other is new to the school. */
export interface HomeLayout { widgets: HomeWidget[]; known: WidgetType[] }

export const SIZE_LABELS: Record<WidgetSize, string> = { s: 'Small', m: 'Medium', f: 'Full width' };
export const WIDGET_INFO: Record<WidgetType, { label: string; text: string; icon: string; size: WidgetSize; lines?: true }> = {
  welcome: { label: 'Welcome to the school', text: 'The name, motto and photo of the school, and where the school year stands.', icon: 'waving_hand', size: 'f' },
  numbers: { label: 'The school in numbers', text: 'Pupils, classes and teachers.', icon: 'tag', size: 'm' },
  myClasses: { label: 'My classes', text: 'For teachers: their own classes, with a button to enter marks.', icon: 'meeting_room', size: 'm' },
  progress: { label: 'Progress of the term', text: 'Which classes have closed the term and published their report cards.', icon: 'checklist', size: 'm', lines: true },
  results: { label: 'Results of the term', text: 'Average of the school, pass rate and average of each class. Closed classes only.', icon: 'bar_chart', size: 'm', lines: true },
  moneyToday: { label: 'Money of today', text: 'What was received today, by way of paying.', icon: 'payments', size: 'm' },
  feesYear: { label: 'Fees of the school year', text: 'What is to be received, received, left to pay and late, for the whole school.', icon: 'account_balance_wallet', size: 'm' },
  levels: { label: 'Pupils by level', text: 'How many pupils there are in each level.', icon: 'stacked_bar_chart', size: 'm', lines: true },
  rules: { label: 'Our rules', text: 'A link to the mission, team and rules of the school.', icon: 'gavel', size: 'm' },
  note: { label: 'Note of the school', text: 'Your own text, for example your steps at the end of a term.', icon: 'sticky_note_2', size: 'm' },
  links: { label: 'Shortcuts', text: 'Buttons to the pages your school uses most.', icon: 'bolt', size: 'm' },
};

/** The pages a shortcut opens. Somebody who may not open one does not see its button. */
export const LINK_INFO: Record<LinkPage, { label: string; icon: string; path: string[]; right?: Right }> = {
  pupils: { label: 'Pupils', icon: 'groups', path: ['pupils'] },
  import: { label: 'Import a list', icon: 'upload_file', path: ['import'], right: 'pupils' },
  classes: { label: 'Classes', icon: 'meeting_room', path: ['classes'] },
  marks: { label: 'Enter marks', icon: 'grading', path: ['marks'], right: 'marks' },
  results: { label: 'Averages and ranks', icon: 'leaderboard', path: ['marks', 'results'], right: 'results' },
  cards: { label: 'Report cards', icon: 'description', path: ['marks', 'cards'], right: 'results' },
  fees: { label: 'Who owes', icon: 'payments', path: ['fees'], right: 'seeFees' },
  day: { label: 'Payments of a day', icon: 'today', path: ['fees', 'day'], right: 'seeFees' },
  lists: { label: 'Fee lists', icon: 'receipt_long', path: ['fees', 'lists'], right: 'seeFees' },
  settings: { label: 'Settings', icon: 'settings', path: ['settings'], right: 'settings' },
};

export function newWidget(type: WidgetType, id: string = type): HomeWidget {
  return { id, type, size: WIDGET_INFO[type].size, roles: [...WIDGET_ROLES[type]], lines: 5, title: { en: '', fr: '' }, text: { en: '', fr: '' }, pages: type === 'links' ? ['pupils', 'marks', 'fees'] : [] };
}

/** Nobody starts from an empty page. A school that never arranged its home has the first one. */
export const STARTING_LAYOUTS: readonly { id: string; label: string; text: string; types: readonly WidgetType[] }[] = [
  { id: 'balanced', label: 'Balanced', text: 'A little of everything', types: ['welcome', 'numbers', 'myClasses', 'links', 'progress', 'results', 'feesYear', 'moneyToday', 'levels', 'rules'] },
  { id: 'fees', label: 'Fees first', text: 'The money at the top', types: ['welcome', 'moneyToday', 'feesYear', 'myClasses', 'links', 'numbers', 'levels', 'progress'] },
  { id: 'results', label: 'Results first', text: 'Marks and report cards, without money', types: ['welcome', 'myClasses', 'progress', 'results', 'links', 'numbers', 'levels'] },
];
export const startingWidgets = (id = 'balanced'): HomeWidget[] => (STARTING_LAYOUTS.find((layout) => layout.id === id) ?? STARTING_LAYOUTS[0]).types.map((type) => newWidget(type));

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
