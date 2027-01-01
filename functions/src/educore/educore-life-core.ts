/* eslint-disable max-len */
/**
 * Zebron EduCore: the calendar, announcements, clubs and library of a school
 * (ZEB-EDU-ARC-002 phases B and F) as pure functions. The web app keeps a copy
 * of the lists and of schoolDayOn in src/app/features/educore/life/life-model.ts;
 * tests/unit/educore-life.test.ts compares them.
 */
import {cleanNote, cleanText} from "../inventory/inventory-core";
import {Data, EducoreError, ROLES, Role, Term, isDate} from "./educore-core";

export const LIFE_LIMITS = {
  events: 200, daysOff: 80, announcements: 300, clubs: 60, library: 500, clubMembers: 300, name: 100, place: 100, body: 1500, about: 400, when: 100, author: 100, days: 120, fileBytes: 5 * 1024 * 1024,
} as const;
export const EVENT_KINDS = ["event", "exam", "meeting", "sport", "trip", "other"] as const;
export const NEWS_KINDS = ["news", "event", "registration", "fees", "other"] as const;
export const CLUB_KINDS = ["sport", "science", "coding", "debate", "music", "arts", "language", "nature", "other"] as const;
export const SHELVES = ["textbook", "past_paper", "guide", "video", "document"] as const;

export interface Pair {en: string; fr: string}
export interface Hours {open: string; close: string}
/** From Monday (0) to Sunday (6); null: closed on that day. Firestore keeps it as it is. */
export type Week = (Hours | null)[];
export interface DayOff extends Pair {id: string; from: string; to: string}
/** `families`: parents and pupils see it too. */
export interface SchoolEvent extends Pair {id: string; kind: (typeof EVENT_KINDS)[number]; from: string; to: string; start: string; end: string; place: string; families: boolean}

const wrong = (message: string) => new EducoreError("ZEDU-NEW-001", message);
const limit = (max: number) => new EducoreError("ZEDU-SET-003", "The limit is {max}.", "failed-precondition", {max});
const pick = <T extends string>(value: unknown, known: readonly T[], usual: T): T => known.find((item) => item === value) ?? usual;
/** In English and French: one is enough, and stands for both. */
function pair(value: unknown, max: number, message: string): Pair {
  const data = (value ?? {}) as Data;
  const en = cleanText(data.en, max);
  const fr = cleanText(data.fr, max);
  if (!en && !fr) throw wrong(message);
  return {en: en || fr, fr: fr || en};
}
function notes(value: unknown, max: number): Pair {
  const data = (value ?? {}) as Data;
  const en = cleanNote(data.en, max);
  const fr = cleanNote(data.fr, max);
  return {en: en || fr, fr: fr || en};
}
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const time = (value: unknown): string => {
  if (!value) return "";
  if (typeof value !== "string" || !TIME.test(value)) throw wrong("Write the time like 07:30.");
  return value;
};
/** One day, or several: an empty last day is the first one. */
function days(from: unknown, to: unknown): {from: string; to: string} {
  const last = to || from;
  if (!isDate(from) || !isDate(last)) throw wrong("Give the day.");
  if (last < from) throw wrong("The last day is before the first one.");
  if (Date.parse(last) - Date.parse(from) > LIFE_LIMITS.days * 86_400_000) throw limit(LIFE_LIMITS.days);
  return {from, to: last};
}
function classList(value: unknown, known: ReadonlySet<string>): string[] {
  const classIds = [...new Set(Array.isArray(value) ? value.map(String) : [])];
  if (classIds.some((id) => !known.has(id))) throw wrong("Choose the classes from the list.");
  return classIds;
}
/** A whole number that may be left empty. */
function count(value: unknown, min: number, max: number, message: string): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) throw new EducoreError("ZEDU-NEW-001", message, "invalid-argument", {min, max});
  return value as number;
}

// ------------------------------------------------------------ calendar

export function checkWeek(value: unknown): Week {
  const rows = Array.isArray(value) ? value : [];
  if (rows.length !== 7) throw wrong("Give the hours of the seven days.");
  const week = rows.map((row: Data | null) => {
    if (!row) return null;
    const [open, close] = [time(row.open), time(row.close)];
    if (!open || !close) throw wrong("Give the hour the school opens and the hour it closes.");
    if (open >= close) throw wrong("The school must close after it opens.");
    return {open, close};
  });
  if (week.every((day) => !day)) throw wrong("The school must be open on at least one day.");
  return week;
}

export function checkDayOff(value: unknown, id: string): DayOff {
  const data = (value ?? {}) as Data;
  return {id, ...pair(data, LIFE_LIMITS.name, "Give the day off a name."), ...days(data.from, data.to)};
}

export function checkEvent(value: unknown, id: string): SchoolEvent {
  const data = (value ?? {}) as Data;
  const names = pair(data, LIFE_LIMITS.name, "Give the event a name.");
  const when = days(data.from, data.to);
  const [start, end] = [time(data.start), time(data.end)];
  if (end && !start) throw wrong("Give the hour the event begins.");
  if (end && when.from === when.to && end <= start) throw wrong("The event must end after it begins.");
  return {id, ...names, ...when, kind: pick(data.kind, EVENT_KINDS, "event"), start, end, place: cleanText(data.place, LIFE_LIMITS.place), families: data.families === true};
}

/** A day with school: inside a term, a weekday with hours, and not a day off. Without hours: Monday to Friday. */
export function schoolDayOn(terms: readonly Pick<Term, "startsOn" | "endsOn">[], calendar: {week?: Week | null; daysOff?: readonly DayOff[]} | null, day: string): boolean {
  const weekday = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
  const open = calendar?.week ? !!calendar.week[weekday] : weekday < 5;
  return open && terms.some((term) => term.startsOn <= day && day <= term.endsOn) && !(calendar?.daysOff ?? []).some((off) => off.from <= day && day <= off.to);
}

// ------------------------------------------------------------ announcements

export interface Announcement {
  title: Pair; body: Pair; kind: (typeof NEWS_KINDS)[number]; important: boolean; from: string; until: string;
  /** What staff search by: role names, and class ids for the teachers of those classes only. Owner and head are always in it. */
  audience: string[]; roles: Role[]; classIds: string[];
  /** Shown to the parents, and to the pupils, of these classes (none chosen: of the whole school). */
  parents: boolean; pupils: boolean;
}

export function checkAnnouncement(value: unknown, classes: ReadonlySet<string>, today: string): Announcement {
  const data = (value ?? {}) as Data;
  const title = pair(data.title, LIFE_LIMITS.name, "Give the announcement a title.");
  const from = data.from || today;
  const until = data.until;
  if (!isDate(from) || !isDate(until)) throw wrong("Give the last day the announcement is shown.");
  if (until < from) throw wrong("The last day is before the first one.");
  const chosen = Array.isArray(data.roles) ? data.roles : [];
  const roles = ROLES.filter((role) => role === "owner" || role === "head" || chosen.includes(role));
  const classIds = classList(data.classIds, classes);
  return {
    title, body: notes(data.body, LIFE_LIMITS.body), kind: pick(data.kind, NEWS_KINDS, "news"), important: data.important === true, from, until, roles, classIds,
    parents: data.parents === true, pupils: data.pupils === true,
    audience: [...roles.filter((role) => role !== "teacher" || !classIds.length), ...(roles.includes("teacher") ? classIds : [])],
  };
}

/** Whether a family reads an announcement today. */
export const forFamily = (item: Pick<Announcement, "from" | "until" | "classIds" | "parents" | "pupils">, reader: "parent" | "pupil", classId: string, today: string): boolean =>
  (reader === "parent" ? item.parents : item.pupils) && item.from <= today && today <= item.until && (!item.classIds.length || item.classIds.includes(classId));

// ------------------------------------------------------------ clubs

export interface Club extends Pair {kind: (typeof CLUB_KINDS)[number]; about: Pair; when: string; place: string; places: number | null; active: boolean}
export function checkClub(value: unknown): Club {
  const data = (value ?? {}) as Data;
  return {
    ...pair(data, LIFE_LIMITS.name, "Give the club a name."), kind: pick(data.kind, CLUB_KINDS, "other"), about: notes(data.about, LIFE_LIMITS.about),
    when: cleanText(data.when, LIFE_LIMITS.when), place: cleanText(data.place, LIFE_LIMITS.place),
    places: count(data.places, 1, LIFE_LIMITS.clubMembers, "The places of a club are a whole number from {min} to {max}."), active: data.active !== false,
  };
}

// ------------------------------------------------------------ library

/** One title on the shelves of the school: on paper (`where`, `copies`), behind a link, or a PDF. */
export interface Book extends Pair {shelf: (typeof SHELVES)[number]; author: string; link: string; where: string; copies: number | null; classIds: string[]; families: boolean}
export function checkBook(value: unknown, classes: ReadonlySet<string>): Book {
  const data = (value ?? {}) as Data;
  const link = cleanText(data.link, 500);
  if (link) {
    let url: URL | null = null;
    try {
      url = new URL(link);
    } catch {
      // Refused below.
    }
    if (url?.protocol !== "https:" || url.username) throw wrong("The address must begin with https://.");
  }
  return {
    ...pair(data, LIFE_LIMITS.name, "Give a title."), shelf: pick(data.shelf, SHELVES, "document"), author: cleanText(data.author, LIFE_LIMITS.author), link,
    where: cleanText(data.where, LIFE_LIMITS.place), copies: count(data.copies, 0, 10_000, "The number of copies is a whole number."),
    classIds: classList(data.classIds, classes), families: data.families === true,
  };
}

/** A PDF sent by the browser, or null. Its first bytes decide, not its name. */
export function readPdf(value: unknown): Buffer | null {
  const match = typeof value === "string" ? /^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/.exec(value) : null;
  if (!match || match[1].length > LIFE_LIMITS.fileBytes * 1.4) return null;
  const bytes = Buffer.from(match[1], "base64");
  return bytes.length <= LIFE_LIMITS.fileBytes && bytes.subarray(0, 5).toString("latin1") === "%PDF-" ? bytes : null;
}
