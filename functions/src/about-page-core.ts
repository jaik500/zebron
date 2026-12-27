/* eslint-disable max-len, require-jsdoc */
/**
 * "About our school" / "About us" (ZEB-PLT-ARC-008): the template, the checks
 * and the page staff read, as pure functions. No Firebase imports; tests in
 * tests/unit/about-page-core.test.ts.
 */

export type Data = Record<string, unknown>;
/** The same words in both languages; one may be empty. */
export interface Names {en: string; fr: string}
export const KINDS = ["text", "list", "photos", "people", "poem"] as const;
export type Kind = typeof KINDS[number];
/** staff: staff and above of the organization; editors: only in the editor. "public" comes with phase 2. */
export const AUDIENCES = ["staff", "editors"] as const;
export type Audience = typeof AUDIENCES[number];

export interface Photo {file: string; width: number; height: number; caption: Names}
export interface Person {id: string; name: string; department: Names; job: Names; duties: Names; subjects: Names; photo: Photo | null}
export interface Content {title: Names; text: Names; photos: Photo[]; people: Person[]}
export interface Tab {id: string; title: Names; hidden: boolean}
export interface Section {
  id: string;
  tab: string;
  order: number;
  kind: Kind;
  /** Every publication keeps a version. */
  rules: boolean;
  audience: Audience;
  hidden: boolean;
  draft: Content;
  published: Content | null;
  publishedAt: number | null;
  /** Goes up with every publication of a rules section. */
  version: number;
  /** Goes up when the text changes or is published: two people never overwrite each other unseen. */
  revision: number;
  deletedAt: number | null;
}
export interface Editor {uid: string; name: string}
export interface Setup {template: "school" | "organization"; tabs: Tab[]; editors: Editor[];
  /** The organization switched the whole page off: only the editors open it. */
  off: boolean;
}
export interface ViewSection {id: string; kind: Kind; rules: boolean; content: Content; publishedAt: number; version: number}
export interface View {tabs: {id: string; title: Names; sections: ViewSection[]}[]; editors: string[]; template: string; off: boolean}

export const LIMITS = {tabs: 12, sections: 20, letters: 20000, title: 80, line: 160, duties: 1000, caption: 200, people: 200, sectionPhotos: 20, photos: 200, editors: 20} as const;
/** One Firestore document holds 1 MiB; publishing refuses well before. */
export const VIEW_MAX_BYTES = 900 * 1024;
export const PHOTO_MAX_BYTES = 1024 * 1024;
export const RESTORE_DAYS = 30;

type Code = "invalid-argument" | "failed-precondition" | "aborted" | "not-found" | "permission-denied";
/** A refusal with its ID in the platform error catalogue (ZEB-PLT-ERR-001). */
export class AboutError extends Error {
  constructor(readonly id: string, readonly template: string, readonly code: Code = "invalid-argument", readonly params: Record<string, string | number> = {}) {
    super(template.replace(/\{(\w+)\}/g, (whole, key) => String(params[key] ?? whole)));
  }
}

// ------------------------------------------------------------ template

type Ready = [id: string, kind: Kind, en: string, fr: string];
const WHO: Ready[] = [
  ["mission", "text", "Mission", "Mission"], ["vision", "text", "Vision", "Vision"], ["motto", "poem", "Motto", "Devise"],
  ["values", "list", "Values", "Valeurs"], ["goals", "list", "Goals", "Objectifs"], ["history", "text", "History", "Histoire"],
];
const TEMPLATES: Record<Setup["template"], {id: string; en: string; fr: string; rules?: boolean; sections: Ready[]}[]> = {
  school: [
    {id: "who", en: "Who we are", fr: "Qui nous sommes", sections: [...WHO, ["anthem", "poem", "Anthem", "Hymne"], ["photos", "photos", "Photos of the school", "Photos de l’école"]]},
    {id: "team", en: "Our team", fr: "Notre équipe", sections: [["team", "people", "Teachers and staff", "Enseignants et personnel"]]},
    {id: "rules", en: "Rules", fr: "Règlement", rules: true, sections: [
      ["conduct", "text", "Code of conduct", "Code de conduite"], ["schoolrules", "list", "School rules", "Règlement intérieur"], ["uniform", "text", "Uniform", "Tenue"],
      ["attendance", "text", "Attendance and lateness", "Présence et retards"], ["discipline", "text", "Discipline", "Discipline"], ["phones", "text", "Use of phones", "Usage du téléphone"],
    ]},
    {id: "practical", en: "Practical", fr: "Pratique", sections: [
      ["contacts", "text", "Contacts", "Contacts"], ["hours", "text", "Opening hours", "Horaires"], ["calendar", "text", "School calendar", "Calendrier scolaire"], ["admissions", "text", "Admissions", "Inscriptions"],
    ]},
  ],
  organization: [
    {id: "who", en: "Who we are", fr: "Qui nous sommes", sections: [...WHO, ["photos", "photos", "Photos", "Photos"]]},
    {id: "team", en: "Our team", fr: "Notre équipe", sections: [["team", "people", "Our people", "Nos collaborateurs"]]},
    {id: "rules", en: "Rules", fr: "Règlement", rules: true, sections: [["conduct", "text", "Code of conduct", "Code de conduite"], ["workrules", "list", "Work rules", "Règles de travail"]]},
    {id: "practical", en: "Practical", fr: "Pratique", sections: [["contacts", "text", "Contacts", "Contacts"], ["hours", "text", "Opening hours", "Horaires"]]},
  ],
};

export const emptyNames = (): Names => ({en: "", fr: ""});
export const emptyContent = (title: Names): Content => ({title, text: emptyNames(), photos: [], people: []});

export function newSection(id: string, tab: string, order: number, kind: Kind, title: Names, rules: boolean, audience: Audience = "staff"): Section {
  return {id, tab, order, kind, rules, audience, hidden: false, draft: emptyContent(title), published: null, publishedAt: null, version: 0, revision: 1, deletedAt: null};
}

/** The page as it starts: every ready-made section, empty. */
export function startPage(template: Setup["template"]): {setup: Setup; sections: Section[]} {
  const tabs = TEMPLATES[template];
  return {
    setup: {template, tabs: tabs.map(({id, en, fr}) => ({id, title: {en, fr}, hidden: false})), editors: [], off: false},
    sections: tabs.flatMap((tab) => tab.sections.map(([id, kind, en, fr], index) => newSection(id, tab.id, index, kind, {en, fr}, tab.rules === true))),
  };
}

// ------------------------------------------------------------ checks

const isData = (value: unknown): value is Data => typeof value === "object" && value !== null && !Array.isArray(value);
/** Control characters are dropped; line breaks and tabs stay in texts. */
// eslint-disable-next-line no-control-regex
const clean = (value: string): string => value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();

function words(value: unknown, max: number): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new AboutError("ZPLT-ABT-004", "Something in this form is not valid. Reload the page and try again.");
  const text = clean(value);
  if (text.length > max) throw new AboutError("ZPLT-ABT-005", "This text is too long: {letters} letters, and at most {max} are allowed.", "invalid-argument", {letters: text.length, max});
  return text;
}
export function readNames(value: unknown, max: number, oneLine = true): Names {
  const both = isData(value) ? value : {};
  const read = (part: unknown) => oneLine ? words(part, max).replace(/\s+/g, " ") : words(part, max);
  return {en: read(both.en), fr: read(both.fr)};
}
const isEmpty = (names: Names): boolean => !names.en && !names.fr;
export function readTitle(value: unknown): Names {
  const title = readNames(value, LIMITS.title);
  if (isEmpty(title)) throw new AboutError("ZPLT-ABT-006", "Write a name first.");
  return title;
}

/** A photo's file belongs to its section: nobody can point at another file. */
export const photoFile = (sectionId: string, name: string, type: string): string => `${sectionId}__${name}.${type}`;
const ownsFile = (sectionId: string, file: unknown): file is string =>
  typeof file === "string" && file.startsWith(`${sectionId}__`) && /^[a-f0-9]{20}\.(jpeg|png|webp)$/.test(file.slice(sectionId.length + 2));
const side = (value: unknown): number => typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 4000 ? value : 0;

function readPhoto(sectionId: string, value: unknown): Photo {
  if (!isData(value) || !ownsFile(sectionId, value.file)) throw new AboutError("ZPLT-ABT-007", "A photo is missing. Add it again.");
  return {file: value.file, width: side(value.width), height: side(value.height), caption: readNames(value.caption, LIMITS.caption)};
}

export function readContent(section: Pick<Section, "id" | "kind">, value: unknown): Content {
  const input = isData(value) ? value : {};
  const photos = Array.isArray(input.photos) ? input.photos : [];
  const people = section.kind === "people" && Array.isArray(input.people) ? input.people : [];
  if (photos.length > LIMITS.sectionPhotos) throw new AboutError("ZPLT-ABT-008", "A section holds at most {max} photos.", "invalid-argument", {max: LIMITS.sectionPhotos});
  if (people.length > LIMITS.people) throw new AboutError("ZPLT-ABT-009", "The team holds at most {max} people.", "invalid-argument", {max: LIMITS.people});
  const ids = new Set<string>();
  return {
    title: readTitle(input.title),
    text: readNames(input.text, LIMITS.letters, false),
    photos: photos.map((photo) => readPhoto(section.id, photo)),
    people: people.map((item) => {
      const person = isData(item) ? item : {};
      const name = words(person.name, LIMITS.title).replace(/\s+/g, " ");
      if (!name) throw new AboutError("ZPLT-ABT-010", "Every person needs a name.");
      const id = typeof person.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(person.id) && !ids.has(person.id) ? person.id : `p${ids.size}_${name.length}`;
      ids.add(id);
      return {
        id, name, department: readNames(person.department, LIMITS.title), job: readNames(person.job, LIMITS.line),
        duties: readNames(person.duties, LIMITS.duties, false), subjects: readNames(person.subjects, LIMITS.line),
        photo: person.photo ? readPhoto(section.id, person.photo) : null,
      };
    }),
  };
}

export const hasContent = (content: Content): boolean => !isEmpty(content.text) || content.photos.length > 0 || content.people.length > 0;
export const filesOf = (content: Content | null): string[] =>
  content ? [...content.photos, ...content.people.flatMap((person) => person.photo ? [person.photo] : [])].map((photo) => photo.file) : [];

/** Firestore gives a document's fields back in its own order, so the order of the keys does not count. */
const sorted = (value: unknown): unknown => Array.isArray(value) ? value.map(sorted) :
  isData(value) ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])])) : value;
export const same = (a: unknown, b: unknown): boolean => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
export const waiting = (section: Section): boolean => !section.deletedAt && (section.published ? !same(section.draft, section.published) : hasContent(section.draft));

export function checkLimits(setup: Setup, sections: readonly Section[]): void {
  const kept = sections.filter((section) => !section.deletedAt);
  if (setup.tabs.length > LIMITS.tabs) throw new AboutError("ZPLT-ABT-011", "The page holds at most {max} tabs.", "failed-precondition", {max: LIMITS.tabs});
  for (const tab of setup.tabs) {
    if (kept.filter((section) => section.tab === tab.id).length > LIMITS.sections) {
      throw new AboutError("ZPLT-ABT-012", "A tab holds at most {max} sections.", "failed-precondition", {max: LIMITS.sections});
    }
  }
  if (new Set(kept.flatMap((section) => [...filesOf(section.draft), ...filesOf(section.published)])).size > LIMITS.photos) {
    throw new AboutError("ZPLT-ABT-013", "The page holds at most {max} photos.", "failed-precondition", {max: LIMITS.photos});
  }
}

// ------------------------------------------------------------ the page staff read

export const inOrder = (sections: readonly Section[], tab: string): Section[] =>
  sections.filter((section) => section.tab === tab && !section.deletedAt).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

/** Only what is published, for staff, and not empty. A draft or an "editors only" section is never in it. */
export function staffView(setup: Setup, sections: readonly Section[]): View {
  return {
    template: setup.template,
    editors: setup.editors.map((editor) => editor.uid),
    off: setup.off,
    tabs: setup.off ? [] : setup.tabs.filter((tab) => !tab.hidden).map((tab) => ({
      id: tab.id,
      title: tab.title,
      sections: inOrder(sections, tab.id)
        .filter((section) => !section.hidden && section.audience === "staff" && section.published && hasContent(section.published))
        .map((section) => ({
          id: section.id, kind: section.kind, rules: section.rules, content: section.published as Content, publishedAt: section.publishedAt ?? 0, version: section.version,
        })),
    })).filter((tab) => tab.sections.length > 0),
  };
}

/** The page must fit in one document; the refusal names the largest sections. */
export function checkSize(view: View): void {
  const size = (value: unknown) => Buffer.byteLength(JSON.stringify(value), "utf8");
  if (size(view) <= VIEW_MAX_BYTES) return;
  const largest = view.tabs.flatMap((tab) => tab.sections).sort((a, b) => size(b) - size(a)).slice(0, 3)
    .map((section) => section.content.title.en || section.content.title.fr).join(", ");
  throw new AboutError("ZPLT-ABT-014", "The page is too large to publish. Shorten its largest sections: {sections}.", "failed-precondition", {sections: largest});
}

/** Moves an item one place up or down in a list; the same list when it cannot move. */
export function moved<T>(items: readonly T[], index: number, direction: unknown): T[] {
  const to = direction === "up" ? index - 1 : direction === "down" ? index + 1 : index;
  const result = [...items];
  if (index < 0 || to < 0 || to >= items.length) return result;
  [result[index], result[to]] = [result[to], result[index]];
  return result;
}
