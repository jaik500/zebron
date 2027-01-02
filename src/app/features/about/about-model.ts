/** "About our school" / "About us" (ZEB-PLT-ARC-008), as aboutPageAction sends it (functions/src/about-page-core.ts). */
export interface Names {
  en: string;
  fr: string;
}
export type Language = keyof Names;
export type Kind = 'text' | 'list' | 'photos' | 'people' | 'poem';
export type Audience = 'staff' | 'editors';
export interface Photo {
  file: string;
  width: number;
  height: number;
  caption: Names;
}
export interface Person {
  id: string;
  name: string;
  department: Names;
  job: Names;
  duties: Names;
  subjects: Names;
  photo: Photo | null;
}
export interface Content {
  title: Names;
  text: Names;
  photos: Photo[];
  people: Person[];
}
export interface Tab {
  id: string;
  title: Names;
  hidden: boolean;
}
export interface Section {
  id: string;
  tab: string;
  order: number;
  kind: Kind;
  rules: boolean;
  audience: Audience;
  hidden: boolean;
  draft: Content;
  published: Content | null;
  publishedAt: number | null;
  version: number;
  revision: number;
  deletedAt: number | null;
}
export interface Setup {
  template: 'school' | 'organization';
  tabs: Tab[];
  editors: { uid: string; name: string }[];
  /** Switched off by the organization: staff do not see the page. */
  off: boolean;
}
export interface EditorPage {
  setup: Setup | null;
  sections: Section[];
  mayNameEditors: boolean;
}
export interface ViewSection {
  id: string;
  kind: Kind;
  rules: boolean;
  content: Content;
  publishedAt: number;
  version: number;
}
export interface ViewTab {
  id: string;
  title: Names;
  sections: ViewSection[];
}
export interface View {
  template: string;
  editors: string[];
  off: boolean;
  tabs: ViewTab[];
}
export interface Version {
  sectionId: string;
  version: number;
  content: Content;
  publishedAt: number;
  publishedByName: string;
}

export const LIMITS = { letters: 20000, title: 80, line: 160, duties: 1000, caption: 200, people: 200, photos: 20, tabs: 12, sections: 20, editors: 20 } as const;
export const RESTORE_DAYS = 30;

export const KIND_LABELS: Record<Kind, string> = {
  text: 'Text',
  list: 'List of points',
  photos: 'Photos',
  people: 'People',
  poem: 'Anthem or poem',
};

/** What to write in each ready-made section, with an example. */
export const HINTS: Record<string, string> = {
  mission: 'What do you do, for whom, and why? One to three sentences. Example: “We give every child in Kolaba a good education, in French and in English.”',
  vision: 'What do you want to become in five or ten years? Example: “To be the school parents of the district choose first.”',
  motto: 'A few words everyone can remember. Example: “Work, Discipline, Success.”',
  values: 'One value on each line. Example: “Respect: we listen to each other.”',
  goals: 'One goal on each line, with a figure or a date if you can.',
  history: 'When and by whom it was founded, and what happened since.',
  anthem: 'Write the anthem as it is sung, one line under the other. Leave an empty line between verses.',
  photos: 'Buildings, classrooms, events. No photo in which a pupil can be recognized.',
  team: 'Name, job and responsibilities of each person. Ask them before you add their photo.',
  conduct: 'How people behave towards each other here.',
  schoolrules: 'One rule on each line. They are numbered for you.',
  workrules: 'One rule on each line. They are numbered for you.',
  uniform: 'What pupils wear, on which days, and where to buy it.',
  attendance: 'Opening of the gate, lateness, and how to excuse an absence.',
  discipline: 'What happens when a rule is broken, and who decides.',
  phones: 'When a telephone is allowed, and what happens otherwise.',
  contacts: 'Telephone numbers, email address and where to find you.',
  hours: 'Days and hours, also during the holidays.',
  calendar: 'Start and end of the terms, holidays and exams.',
  admissions: 'Who can join, when, with which documents, and whom to ask.',
};
/** Offered to a school that has no rule yet. Nothing is saved or shown before the school publishes it. */
export const EXAMPLE_RULES: Names = {
  en: 'Respect and courtesy\nOn time and present every day\nResponsible behaviour\nCare for the property of the school',
  fr: 'Respect et politesse\nÀ l’heure et présent chaque jour\nUn comportement responsable\nLe soin des biens de l’école',
};
const KIND_HINTS: Record<Kind, string> = {
  text: 'Write the text. The buttons add headings, lists and tables.',
  list: 'Write one point on each line.',
  photos: 'Add photos. No photo in which a pupil can be recognized.',
  people: HINTS['team'],
  poem: 'Lines and verses stay as you write them.',
};
export const hintOf = (section: Pick<Section, 'id' | 'kind'>): string => HINTS[section.id] ?? KIND_HINTS[section.kind];

export const noNames = (): Names => ({ en: '', fr: '' });
export const other = (language: Language): Language => (language === 'fr' ? 'en' : 'fr');
/** The words in the reader's language; with only one language written, everybody sees that one. */
export const inLanguage = (names: Names, language: Language): string => names[language] || names[other(language)];
/** The language the words are shown in, for screen readers. */
export const languageOf = (names: Names, language: Language): Language => (names[language] ? language : names[other(language)] ? other(language) : language);

export const hasContent = (content: Content): boolean => !!(content.text.en || content.text.fr || content.photos.length || content.people.length);
/** Firestore gives fields back in its own order: the order of the keys does not count. */
const sorted = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(sorted)
    : value && typeof value === 'object'
      ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted((value as Record<string, unknown>)[key])]))
      : value;
export const same = (a: unknown, b: unknown): boolean => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

export type State = 'empty' | 'draft' | 'changed' | 'published';
/** Where a section stands, as the editor shows it. */
export function stateOf(section: Section): State {
  if (!section.published) return hasContent(section.draft) ? 'draft' : 'empty';
  return same(section.draft, section.published) ? 'published' : 'changed';
}
export const waits = (section: Section): boolean => !section.deletedAt && ['draft', 'changed'].includes(stateOf(section));

export const inOrder = (sections: readonly Section[], tab: string): Section[] =>
  sections.filter((section) => section.tab === tab && !section.deletedAt).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

/** The page as staff would read it if everything were published now. */
export function previewOf(page: EditorPage): ViewTab[] {
  return (page.setup?.tabs ?? [])
    .filter((tab) => !tab.hidden)
    .map((tab) => ({
      id: tab.id,
      title: tab.title,
      sections: inOrder(page.sections, tab.id)
        .filter((section) => !section.hidden && section.audience === 'staff' && hasContent(section.draft))
        .map((section) => ({ id: section.id, kind: section.kind, rules: section.rules, content: section.draft, publishedAt: section.publishedAt ?? 0, version: section.version })),
    }))
    .filter((tab) => tab.sections.length > 0);
}

/** One point on each line, as a list the formatter understands; numbered when they are rules. */
export function pointsText(text: string, numbered: boolean): string {
  return text
    .split('\n')
    .map((line) => line.trim().replace(/^([-*•]|\d+[.)])\s+/, ''))
    .filter(Boolean)
    .map((line, index) => (numbered ? `${index + 1}. ${line}` : `- ${line}`))
    .join('\n');
}

export const initials = (name: string): string =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join('');

/** People by department, in the order the school gave them. */
export function byDepartment(people: readonly Person[], language: Language): { name: string; people: Person[] }[] {
  const groups = new Map<string, Person[]>();
  for (const person of people) {
    const name = inLanguage(person.department, language);
    groups.set(name, [...(groups.get(name) ?? []), person]);
  }
  return [...groups].map(([name, members]) => ({ name, people: members }));
}
