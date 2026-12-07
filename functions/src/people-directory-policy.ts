/* eslint-disable max-len */

import {worldCountryCode} from "./world-countries";
/**
 * The people directory (step 1c of docs/PROFESSIONAL-NETWORK-PLAN.md).
 * Pure functions, tested in tests/unit/people-directory.test.ts; the
 * trigger and the rebuild are in people-directory.ts.
 *
 * Firestore has no text search, so each communityProfiles/{uid} gets a
 * `directory` map written only by Zebron's server (members cannot change
 * it: firestore.rules). The app queries it with equality filters and one
 * array-contains on `words`:
 *
 *   listed     shown in the directory (has a name, not hidden by the member)
 *   country    "CM", "US" or "" (from currentCountry)
 *   city       the city, lower case without accents ("same city")
 *   words      search words: names, city, country, skills and headline,
 *              with their beginnings ("mar" finds "Marie")
 *   skills     whole skills, normalised ("people with your skills")
 *   jobs       open to jobs
 *   freelance  open to freelance work
 *   restricted in the Restricted Network (networkRestrictions/{uid}, set
 *              by platform administrators): restricted members do not
 *              find each other
 *
 * The app normalises what people type the same way
 * (features/community/models/people-directory.ts, same tests).
 */

export interface DirectoryEntry {
  listed: boolean;
  country: string;
  city: string;
  words: string[];
  skills: string[];
  jobs: boolean;
  freelance: boolean;
  restricted: boolean;
}

/** At most this many search words per member (each is an index entry). */
export const MAX_DIRECTORY_WORDS = 400;

/** Country names and codes as people type them (as core/country/country.ts). */
const COUNTRY_CODES: Record<string, string> = {
  "cm": "CM",
  "cmr": "CM",
  "cameroon": "CM",
  "cameroun": "CM",
  "republic of cameroon": "CM",
  "republique du cameroun": "CM",
  "us": "US",
  "usa": "US",
  "united states": "US",
  "united states of america": "US",
  "etats-unis": "US",
};

/** Words added for a country, so "cameroun" finds people in Cameroon. */
const COUNTRY_WORDS: Record<string, string[]> = {
  CM: ["cameroon", "cameroun", "cm"],
  US: ["usa", "united", "states", "etats", "unis"],
};

/** Lower case, accents removed, spaces tidied: "  Éric  N'Diaye " → "eric n'diaye". */
export function normaliseText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** The words of a text; keeps "c++", "c#" and "node.js" whole. */
export function searchWords(value: unknown): string[] {
  return normaliseText(value)
    .split(/[^a-z0-9+#.]+/)
    .map((word) => word.replace(/^\.+|\.+$/g, ""))
    .filter((word) => word.length > 0);
}

/** A word and its beginnings from `shortest` letters: "marie" → ma, mar, mari, marie. */
export function wordStarts(word: string, shortest: number): string[] {
  if (word.length <= shortest) return [word];
  const starts: string[] = [];
  for (let size = shortest; size <= word.length; size++) {
    starts.push(word.slice(0, size));
  }
  return starts;
}

/**
 * The country code for a country typed or picked as text: Zebron's own
 * spellings first ("cmr", "usa"), then any country name in English or
 * French ("Canada", "Côte d'Ivoire"); "" when it is not a country.
 */
export function directoryCountry(value: unknown): string {
  const key = normaliseText(value).replace(/\.$/, "");
  return COUNTRY_CODES[key] ?? worldCountryCode(value);
}

/**
 * The strings in a list (anything else is dropped).
 * @param {unknown} value A Firestore field.
 * @return {string[]} Its strings.
 */
function stringList(value: unknown): string[] {
  return Array.isArray(value) ?
    value.filter((item): item is string => typeof item === "string") :
    [];
}

/** The directory entry for a communityProfiles document. */
export function directoryEntry(
  data: Record<string, unknown>,
  restricted = false,
): DirectoryEntry {
  const displayName = typeof data.displayName === "string" ?
    data.displayName.trim() :
    "";
  // A member who hides their place is not found by it either.
  const placeShown = data.hideLocation !== true;
  const country = placeShown ? directoryCountry(data.currentCountry) : "";
  const skills = Array.from(new Set(
    stringList(data.skills).map(normaliseText).filter(Boolean),
  )).slice(0, 50);
  const openTo = stringList(data.openTo);

  const words: string[] = [];
  const add = (list: string[]) => {
    for (const word of list) {
      if (words.length >= MAX_DIRECTORY_WORDS) return;
      if (!words.includes(word)) words.push(word);
    }
  };
  // Names first (beginnings from 2 letters), then the place, then skills
  // and the headline (beginnings from 3 letters).
  for (const field of ["displayName", "preferredName", "firstName", "lastName"]) {
    for (const word of searchWords(data[field])) add(wordStarts(word, 2));
  }
  for (const field of placeShown ? ["city", "state", "currentCountry"] : []) {
    for (const word of searchWords(data[field])) add(wordStarts(word, 3));
  }
  add(COUNTRY_WORDS[country] ?? []);
  for (const skill of skills) {
    add([skill]);
    for (const word of searchWords(skill)) add(wordStarts(word, 3));
  }
  for (const word of searchWords(data.headline)) add(wordStarts(word, 3));

  return {
    listed: displayName.length > 0 && data.hiddenFromPeople !== true,
    country,
    city: placeShown ? normaliseText(data.city) : "",
    words,
    skills,
    jobs: openTo.includes("jobs"),
    freelance: openTo.includes("freelance"),
    restricted,
  };
}

/** Whether a stored entry is already what directoryEntry gives (no write needed). */
export function sameEntry(stored: unknown, entry: DirectoryEntry): boolean {
  if (!stored || typeof stored !== "object") return false;
  const old = stored as Record<string, unknown>;
  return old.listed === entry.listed &&
    old.country === entry.country &&
    old.city === entry.city &&
    old.jobs === entry.jobs &&
    old.freelance === entry.freelance &&
    (old.restricted === true) === entry.restricted &&
    JSON.stringify(old.words) === JSON.stringify(entry.words) &&
    JSON.stringify(old.skills) === JSON.stringify(entry.skills);
}
