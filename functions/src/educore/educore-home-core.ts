/* eslint-disable max-len */
/**
 * Zebron EduCore: the school home as pure functions (ZEB-EDU-ARC-002 section
 * 5). Each school arranges its own page from these widgets. The web app keeps
 * a copy of the lists in src/app/features/educore/home/home-model.ts;
 * tests/unit/educore-home.test.ts compares them.
 */
import {cleanNote, cleanText} from "../inventory/inventory-core";
import {Data, EducoreError, FeeLine, ROLES, Role} from "./educore-core";

const EVERYONE: readonly Role[] = ROLES;

/**
 * Who may see each widget at most. A school can make this smaller, never
 * larger, and the access rules of the data stay as they are.
 */
export const WIDGET_ROLES = {
  welcome: EVERYONE,
  numbers: EVERYONE,
  myClasses: ["teacher"],
  progress: ["owner", "head"],
  results: ["owner", "head"],
  moneyToday: ["owner", "head", "bursar"],
  feesYear: ["owner", "head", "bursar"],
  levels: ["owner", "head", "bursar", "registrar"],
  rules: EVERYONE,
  note: EVERYONE,
  links: EVERYONE,
} as const satisfies Record<string, readonly Role[]>;
export type WidgetType = keyof typeof WIDGET_ROLES;
/** The school's own widgets: there may be several. */
export const OWN_WIDGETS: readonly WidgetType[] = ["note", "links"];

export const WIDGET_SIZES = ["s", "m", "f"] as const;
export type WidgetSize = (typeof WIDGET_SIZES)[number];
/** How many lines a list shows; 0: all. */
export const WIDGET_LINES = [5, 10, 20, 0] as const;
/** The pages a shortcut can open. */
export const LINK_PAGES = ["pupils", "import", "classes", "marks", "results", "cards", "fees", "day", "lists", "settings"] as const;
export type LinkPage = (typeof LINK_PAGES)[number];
export const HOME_LIMITS = {widgets: 12, title: 60, note: 600} as const;

export interface HomeWidget {
  id: string; type: WidgetType; size: WidgetSize; roles: Role[]; lines: number;
  /** Empty: the widget's own name. */
  title: {en: string; fr: string};
  /** Of a note. */
  text: {en: string; fr: string};
  /** Of the shortcuts. */
  pages: LinkPage[];
}
/** `known`: the widgets that existed when the page was saved; any other is new to the school. */
export interface HomeLayout {widgets: HomeWidget[]; known: WidgetType[]}

const wrong = (message: string) => new EducoreError("ZEDU-HOM-001", message);
const pair = (value: unknown, clean: (text: unknown) => string): {en: string; fr: string} => {
  const data = (value ?? {}) as Data;
  return {en: clean(data.en), fr: clean(data.fr)};
};

/** The page as it may be saved, whatever the browser sent. */
export function checkHome(value: unknown): HomeLayout {
  const rows = (value as Data | null)?.widgets;
  if (!Array.isArray(rows) || !rows.length) throw wrong("Choose at least one block.");
  if (rows.length > HOME_LIMITS.widgets) throw new EducoreError("ZEDU-SET-003", "The limit is {max}.", "failed-precondition", {max: HOME_LIMITS.widgets});
  const [ids, types] = [new Set<string>(), new Set<string>()];
  const widgets = rows.map((row: Data): HomeWidget => {
    const type = (Object.keys(WIDGET_ROLES) as WidgetType[]).find((item) => item === row?.type);
    const id = typeof row?.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(row.id) ? row.id : "";
    if (!type || !id || ids.has(id) || (types.has(type) && !OWN_WIDGETS.includes(type))) throw wrong("A block is not known or is there twice. Reload the page.");
    ids.add(id);
    types.add(type);
    const chosen = Array.isArray(row.roles) ? row.roles : [];
    const roles = (WIDGET_ROLES[type] as readonly Role[]).filter((role) => chosen.includes(role));
    if (!roles.length) throw wrong("Choose who sees each block.");
    const text = type === "note" ? pair(row.text, (item) => cleanNote(item, HOME_LIMITS.note)) : {en: "", fr: ""};
    if (type === "note" && !text.en && !text.fr) throw wrong("Write the text of the note.");
    const wanted = Array.isArray(row.pages) ? row.pages : [];
    const pages = type === "links" ? LINK_PAGES.filter((page) => wanted.includes(page)) : [];
    if (type === "links" && !pages.length) throw wrong("Choose at least one shortcut.");
    return {
      id, type, roles, text, pages,
      size: WIDGET_SIZES.find((size) => size === row.size) ?? "m",
      lines: WIDGET_LINES.find((lines) => lines === row.lines) ?? 5,
      title: pair(row.title, (item) => cleanText(item, HOME_LIMITS.title)),
    };
  });
  return {widgets, known: Object.keys(WIDGET_ROLES) as WidgetType[]};
}

// ------------------------------------------------------------ results

/** A closed class in a term. `points`: the averages of its pupils added up, in hundredths, so that the school's average is exact. */
export interface ClassSummary {average: number | null; highest: number | null; lowest: number | null; ranked: number; passed: number; points: number}

export function classSummary(results: {pupils: readonly {average: number | null}[]; average: number | null; highest: number | null; lowest: number | null; ranked: number; passed: number}): ClassSummary {
  const {average, highest, lowest, ranked, passed} = results;
  return {average, highest, lowest, ranked, passed, points: results.pupils.reduce((sum, pupil) => sum + Math.round((pupil.average ?? 0) * 100), 0)};
}

// ------------------------------------------------------------ fees

/** What one pupil still owes on a day: the same sums as feeState in the web app (educore-model.ts). */
export function owedBy(lines: readonly FeeLine[], account: {paid: number; discount: number}, today: string): {due: number; left: number; late: number} {
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  let owed = Math.max(0, total - account.discount);
  let money = account.paid;
  let late = 0;
  for (const line of [...lines].sort((a, b) => a.dueOn.localeCompare(b.dueOn))) {
    const amount = Math.min(line.amount, owed);
    owed -= amount;
    const covered = Math.min(amount, money);
    money -= covered;
    if (line.dueOn < today) late += amount - covered;
  }
  return {due: total - account.discount, left: total - account.discount - account.paid, late};
}

export interface FeesSummary {due: number; paid: number; left: number; late: number; pupils: number; owing: number; withoutList: number}

/** The fees of the pupils who are in the school now; as "Who owes", class by class. */
export function feesSummary(
  pupils: readonly {id: string; classId: string}[], lists: ReadonlyMap<string, readonly FeeLine[]>,
  accounts: ReadonlyMap<string, {paid: number; discount: number}>, today: string,
): FeesSummary {
  const sum: FeesSummary = {due: 0, paid: 0, left: 0, late: 0, pupils: 0, owing: 0, withoutList: 0};
  for (const pupil of pupils) {
    const lines = lists.get(pupil.classId) ?? [];
    if (!lines.length) {
      sum.withoutList++;
      continue;
    }
    const account = accounts.get(pupil.id) ?? {paid: 0, discount: 0};
    const state = owedBy(lines, account, today);
    sum.pupils++;
    sum.due += state.due;
    sum.paid += account.paid;
    sum.left += Math.max(0, state.left);
    sum.late += state.late;
    if (state.left > 0) sum.owing++;
  }
  return sum;
}

// ------------------------------------------------------------ the page About our school

/** The motto and the first photo of the school, from the page as staff read it. */
export function aboutCopy(view: Data | undefined): {motto: {en: string; fr: string}; photo: string} {
  const sections = ((view?.tabs ?? []) as {sections?: {id: string; content: {text?: Data; photos?: {file: string}[]}}[]}[]).flatMap((tab) => tab.sections ?? []);
  const motto = sections.find((section) => section.id === "motto")?.content.text;
  return {
    motto: pair(motto, (text) => cleanNote(text, 200)),
    photo: String(sections.find((section) => section.id === "photos")?.content.photos?.[0]?.file ?? ""),
  };
}
