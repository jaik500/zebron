/**
 * The people directory (/community/people, step 1c of
 * docs/PROFESSIONAL-NETWORK-PLAN.md), app side.
 *
 * Zebron's server writes communityProfiles/{uid}.directory
 * (functions/src/people-directory-policy.ts); this file reads what people
 * type the same way. normaliseText and searchWords must give the same words
 * as the functions file (tests/unit/people-directory.test.ts checks both).
 */

/** The `directory` map on a community profile (written by the server). */
export interface PeopleDirectoryEntry {
  listed: boolean;
  country: string;
  city: string;
  words: string[];
  skills: string[];
  jobs: boolean;
  freelance: boolean;
  /** In the Restricted Network (set by platform administrators). */
  restricted: boolean;
}

export interface PeopleFilters {
  /** What the person typed: names, skills, a city or a country. */
  text: string;
  /** "CM", "US", or "" for every country. */
  country: string;
  freelance: boolean;
  jobs: boolean;
}

/** Lower case, accents removed, spaces tidied: "  Éric  N'Diaye " → "eric n'diaye". */
export function normaliseText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** The words of a text; keeps "c++", "c#" and "node.js" whole. */
export function searchWords(value: unknown): string[] {
  return normaliseText(value)
    .split(/[^a-z0-9+#.]+/)
    .map((word) => word.replace(/^\.+|\.+$/g, ''))
    .filter((word) => word.length > 0);
}

/**
 * The words of a search, at most 5. The query asks Firestore for the longest
 * (the most precise); the others are checked on the results (matchesWords).
 */
export function searchPlan(text: string): { queryWord: string | null; words: string[] } {
  const words = Array.from(new Set(searchWords(text))).slice(0, 5);
  if (!words.length) return { queryWord: null, words };
  const queryWord = [...words].sort((a, b) => b.length - a.length)[0];
  return { queryWord, words };
}

/** Whether every word of a search is among an entry's words. */
export function matchesWords(entry: Pick<PeopleDirectoryEntry, 'words'> | null | undefined, words: readonly string[]): boolean {
  const own = new Set(entry?.words ?? []);
  return words.every((word) => own.has(word));
}

/** The directory map read from a document, or null when the server hasn't written it yet. */
export function readDirectoryEntry(value: unknown): PeopleDirectoryEntry | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  const strings = (list: unknown) => (Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string') : []);
  return {
    listed: data['listed'] === true,
    country: typeof data['country'] === 'string' ? data['country'] : '',
    city: typeof data['city'] === 'string' ? data['city'] : '',
    words: strings(data['words']),
    skills: strings(data['skills']),
    jobs: data['jobs'] === true,
    freelance: data['freelance'] === true,
    restricted: data['restricted'] === true,
  };
}

/**
 * The Restricted Network: a restricted member does not find other
 * restricted members (they still find everyone else, and everyone else
 * finds them). Platform administrators set it (setNetworkRestriction).
 */
export function hiddenFromViewer(
  viewerRestricted: boolean,
  viewerId: string,
  person: { id: string; directory?: PeopleDirectoryEntry | null },
): boolean {
  return viewerRestricted && person.id !== viewerId && person.directory?.restricted === true;
}

/** Skills to look for in "people with your skills": normalised, at most 10 (array-contains-any). */
export function suggestionSkills(skills: readonly string[]): string[] {
  return Array.from(new Set(skills.map(normaliseText).filter(Boolean))).slice(0, 10);
}
