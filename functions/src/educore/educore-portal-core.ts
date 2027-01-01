/* eslint-disable max-len */
/**
 * Zebron EduCore: what parents and pupils may read (ZEB-EDU-ARC-002 phases C
 * and E), as pure functions. Everything a portal shows passes through here.
 */
import {createHash, randomInt} from "crypto";
import {cleanNote, cleanText} from "../inventory/inventory-core";
import type {ReportCard} from "./educore-cards";
import {Data, EducoreError, FeeLine, isDate} from "./educore-core";
import {owedBy} from "./educore-home-core";
import {DayOff, SchoolEvent, Week, schoolDayOn} from "./educore-life-core";

export const PORTAL_LIMITS = {parents: 4, codeDays: 14, tries: 5, leaverDays: 90, pupilAge: 16, averageFrom: 10, text: 600, confirm: 100, children: 12} as const;
export const RELATIONS = ["mother", "father", "guardian", "family", "other"] as const;
export type LinkKind = "parent" | "pupil";
export type LinkState = "invited" | "waiting" | "active" | "stopped";

const wrong = (message: string) => new EducoreError("ZEDU-POR-001", message);
type Pair = {en: string; fr: string};
const pair = (value: unknown, max: number): Pair => {
  const data = (value ?? {}) as Data;
  const [en, fr] = [cleanNote(data.en, max), cleanNote(data.fr, max)];
  return {en: en || fr, fr: fr || en};
};

/** What the school decides for its portals. Everything is off until it chooses. */
export interface PortalSettings {parents: boolean; pupils: boolean; rank: boolean; extremes: boolean; pay: Pair; contact: Pair; care: Pair}
export function portalSettings(value: unknown): PortalSettings {
  const data = (value ?? {}) as Data;
  return {
    parents: data.parents === true, pupils: data.pupils === true, rank: data.rank === true, extremes: data.extremes === true,
    pay: pair(data.pay, PORTAL_LIMITS.text), contact: pair(data.contact, PORTAL_LIMITS.text), care: pair(data.care, PORTAL_LIMITS.text),
  };
}
export function checkPortals(value: unknown): PortalSettings {
  const settings = portalSettings(value);
  if ((settings.parents || settings.pupils) && !settings.contact.en) throw wrong("Write how families reach the school before you switch a portal on.");
  return settings;
}

export interface GuardianFields {kind: LinkKind; name: string; relation: string; phone: string}
export function checkGuardian(value: unknown): GuardianFields {
  const data = (value ?? {}) as Data;
  const kind = data.kind === "pupil" ? "pupil" : "parent";
  const name = cleanText(data.name, 120);
  if (kind === "parent" && !name) throw wrong("Give the name of the parent or guardian.");
  return {kind, name: kind === "pupil" ? "" : name, relation: kind === "pupil" ? "" : RELATIONS.find((item) => item === data.relation) ?? "guardian", phone: kind === "pupil" ? "" : cleanText(data.phone, 24)};
}

// ------------------------------------------------------------ invitations

/** Without 0, O, 1, I, L and U: they are mistaken for one another on paper. */
const LETTERS = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
export const newCode = (): string => Array.from({length: 12}, (_, index) => `${index && index % 4 === 0 ? "-" : ""}${LETTERS[randomInt(LETTERS.length)]}`).join("");
const plainCode = (code: unknown): string => String(code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
/** What is kept of a code: nobody can read the code back from it. '' when it cannot be one. */
export const codeHash = (code: unknown): string => (plainCode(code).length === 12 ? createHash("sha256").update(`zebron-school:${plainCode(code)}`).digest("hex") : "");

// ------------------------------------------------------------ who may open it

export const addDays = (day: string, days: number): string => new Date(Date.parse(`${day}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
export function ageOn(birthDate: unknown, day: string): number | null {
  if (!isDate(birthDate) || birthDate > day) return null;
  return Number(day.slice(0, 4)) - Number(birthDate.slice(0, 4)) - (day.slice(5) < birthDate.slice(5) ? 1 : 0);
}

export interface LinkFacts {
  kind: LinkKind; state: LinkState; settings: PortalSettings; today: string;
  pupil: {status: string; leftOn: string; birthDate: string}; agreed: boolean;
}
/** Why a link opens nothing today, or null when it does. Asked at every call. */
export function refusalOf({kind, state, settings, today, pupil, agreed}: LinkFacts): EducoreError | null {
  const no = (id: string, message: string) => new EducoreError(id, message, "permission-denied");
  if (state === "waiting") return no("ZEDU-POR-005", "The school has not confirmed this link yet. Ask its office.");
  if (state !== "active") return no("ZEDU-POR-004", "This link was stopped by the school. Ask its office.");
  if (!(kind === "pupil" ? settings.pupils : settings.parents)) return no("ZEDU-POR-006", "The school has not opened this portal.");
  if (pupil.status !== "active" && (!pupil.leftOn || addDays(pupil.leftOn, PORTAL_LIMITS.leaverDays) < today)) return no("ZEDU-POR-004", "This link was stopped by the school. Ask its office.");
  if (kind === "pupil") {
    if ((ageOn(pupil.birthDate, today) ?? 0) < PORTAL_LIMITS.pupilAge) return no("ZEDU-POR-007", "A pupil can open the student portal from 16 years.");
    if (!agreed) return no("ZEDU-POR-008", "A parent or guardian must agree first.");
  }
  return null;
}

// ------------------------------------------------------------ what they read

/** A report card as a family reads it: never the names of others, and the figures the school allows. */
export function familyCard(card: ReportCard, settings: Pick<PortalSettings, "rank" | "extremes">): Omit<ReportCard, "key" | "pupilId"> {
  const {key: _key, pupilId: _pupilId, ...rest} = card;
  const average = card.ranked >= PORTAL_LIMITS.averageFrom;
  return {
    ...rest,
    rank: settings.rank ? card.rank : 0, ranked: settings.rank ? card.ranked : 0,
    classAverage: average ? card.classAverage : null,
    highest: settings.extremes && average ? card.highest : null, lowest: settings.extremes && average ? card.lowest : null,
    subjects: card.subjects.map((item) => ({...item, rank: settings.rank ? item.rank : 0, classAverage: average ? item.classAverage : null})),
  };
}

export interface FamilyFees {due: number; discount: number; paid: number; left: number; late: number; lateSince: string; lines: {en: string; fr: string; amount: number; dueOn: string; left: number}[]}
/** What is owed on a day, line by line, the oldest first: as the bursar reads it. */
export function familyFees(lines: readonly FeeLine[], account: {paid: number; discount: number}, today: string): FamilyFees {
  const sum = owedBy(lines, account, today);
  let [owed, money] = [Math.max(0, lines.reduce((total, line) => total + line.amount, 0) - account.discount), account.paid];
  const rows = [...lines].sort((a, b) => a.dueOn.localeCompare(b.dueOn)).map((line) => {
    const amount = Math.min(line.amount, owed);
    owed -= amount;
    const covered = Math.min(amount, money);
    money -= covered;
    return {en: line.en, fr: line.fr, amount, dueOn: line.dueOn, left: amount - covered};
  });
  return {due: sum.due, discount: account.discount, paid: account.paid, left: Math.max(0, sum.left), late: sum.late, lateSince: rows.find((row) => row.left > 0 && row.dueOn < today)?.dueOn ?? "", lines: rows};
}

export interface FamilyDate extends Pair {from: string; to: string; kind: string; start: string; end: string; place: string}
type Terms = readonly {en: string; fr: string; startsOn: string; endsOn: string}[];
interface Calendar {week?: Week | null; daysOff?: DayOff[]; events?: SchoolEvent[]}
/** The dates a family sees from a day on: terms, days off, and the events the school shows to families. */
export function familyDates(terms: Terms, calendar: Calendar | null, today: string): FamilyDate[] {
  const plain = {start: "", end: "", place: ""};
  return [
    ...terms.flatMap((term) => [
      {...plain, en: `${term.en} begins`, fr: `Début\u00a0: ${term.fr}`, from: term.startsOn, to: term.startsOn, kind: "term"},
      {...plain, en: `${term.en} ends`, fr: `Fin\u00a0: ${term.fr}`, from: term.endsOn, to: term.endsOn, kind: "term"},
    ]),
    ...(calendar?.daysOff ?? []).map(({en, fr, from, to}) => ({...plain, en, fr, from, to, kind: "off"})),
    ...(calendar?.events ?? []).filter((event) => event.families).map(({en, fr, from, to, kind, start, end, place}) => ({en, fr, from, to, kind, start, end, place})),
  ].filter((item) => item.to >= today).sort((a, b) => a.from.localeCompare(b.from) || a.start.localeCompare(b.start));
}

/** Whether there is school today, its hours, and the next day with school. */
export function familyToday(terms: Terms, calendar: Calendar | null, today: string): {open: boolean; hours: {open: string; close: string} | null; next: string} {
  const hoursOn = (day: string) => calendar?.week?.[(new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7] ?? null;
  const open = schoolDayOn(terms, calendar, today);
  let next = "";
  for (let days = 1; days <= 200 && !next; days++) if (schoolDayOn(terms, calendar, addDays(today, days))) next = addDays(today, days);
  return {open, hours: open ? hoursOn(today) : null, next};
}
