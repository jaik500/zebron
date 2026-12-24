/* eslint-disable max-len */
/**
 * Reminders and maintenance (ZEB-INV-ARC-001, phase 4), as pure functions (no
 * Firebase), tested in tests/unit/inventory-care.test.ts. The web app keeps a
 * copy of the few it shows (care/care-model.ts; the same test checks that they
 * agree).
 */
import {Data, InventoryError, cleanDate, cleanNote, cleanNumber} from "./inventory-core";
import {addDays} from "./stock-core";

/** What the morning looks for. */
export const REMINDER_KINDS = [
  "service", "warranty", "insurance", "licence", "contract", "return", "employment_return", "unconfirmed", "order", "verify", "batch", "low", "ticket", "change",
] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];

/** Days before the date a reminder starts; the others start when the date has passed. */
export const REMIND_BEFORE: Partial<Record<ReminderKind, number>> = {service: 14, warranty: 30, insurance: 30, licence: 30, contract: 30, verify: 7, batch: 30};
/** Ended warranties and the like are shown this long; what still has to be done stays until it is done. */
export const SHOWN_AFTER = 30;
/** Nothing older is looked for, so old records of items out of use are not read every day. */
export const OLDEST_DAYS = 365;
/** Equipment not confirmed after this many days. */
export const CONFIRM_DAYS = 3;
/** Equipment still not back this many days after the end of an employment. */
export const EMPLOYMENT_DAYS = 7;
export const MAX_DUE = 300;

export interface DueLine {
  kind: ReminderKind;
  /** The item, order, location, employee or product it is about. */
  id: string;
  name: string;
  /** Tag, supplier, person or place, to recognise it. */
  detail: string;
  /** The day it is due, or was. */
  date: string;
  storeId: string;
  /** Low stock and batches: how much is left. */
  qty?: number;
  unit?: string;
}

/** The dates to look for, both included. */
export function windowOf(kind: ReminderKind, day: string): {from: string; to: string} {
  const lasting = ["service", "verify", "return", "order"].includes(kind);
  return {from: addDays(day, -(lasting ? OLDEST_DAYS : SHOWN_AFTER)), to: addDays(day, REMIND_BEFORE[kind] ?? -1)};
}

/** Told once when it comes near, and once more on the day itself. */
export const stageOf = (line: DueLine, day: string): string => `${line.kind}_${line.id}_${line.date}_${REMIND_BEFORE[line.kind] !== undefined && line.date > day ? "soon" : "now"}`;

/**
 * Which lines people have not been told about, and what to remember for
 * tomorrow: only what is still due, so the list never grows without end.
 */
export function freshLines(lines: DueLine[], told: string[], day: string): {fresh: DueLine[]; told: string[]} {
  const before = new Set(told);
  return {fresh: lines.filter((line) => !before.has(stageOf(line, day))), told: lines.map((line) => stageOf(line, day))};
}

export const countKinds = (lines: DueLine[]): Partial<Record<ReminderKind, number>> => {
  const counts: Partial<Record<ReminderKind, number>> = {};
  for (const line of lines) counts[line.kind] = (counts[line.kind] ?? 0) + 1;
  return counts;
};

const WORDS: Record<ReminderKind, {en: [string, string]; fr: [string, string]}> = {
  service: {en: ["service due", "services due"], fr: ["entretien à faire", "entretiens à faire"]},
  warranty: {en: ["warranty ending", "warranties ending"], fr: ["garantie qui se termine", "garanties qui se terminent"]},
  insurance: {en: ["insurance ending", "insurances ending"], fr: ["assurance qui se termine", "assurances qui se terminent"]},
  licence: {en: ["licence ending", "licences ending"], fr: ["licence qui se termine", "licences qui se terminent"]},
  contract: {en: ["contract ending", "contracts ending"], fr: ["contrat qui se termine", "contrats qui se terminent"]},
  return: {en: ["item not given back in time", "items not given back in time"], fr: ["élément non rendu à temps", "éléments non rendus à temps"]},
  employment_return: {en: ["former employee with items to return", "former employees with items to return"], fr: ["ancien employé avec du matériel à rendre", "anciens employés avec du matériel à rendre"]},
  unconfirmed: {en: ["receipt not confirmed", "receipts not confirmed"], fr: ["réception non confirmée", "réceptions non confirmées"]},
  order: {en: ["late delivery", "late deliveries"], fr: ["livraison en retard", "livraisons en retard"]},
  verify: {en: ["location to verify", "locations to verify"], fr: ["lieu à vérifier", "lieux à vérifier"]},
  batch: {en: ["batch close to expiry", "batches close to expiry"], fr: ["lot proche de la péremption", "lots proches de la péremption"]},
  low: {en: ["item low in stock", "items low in stock"], fr: ["article bientôt épuisé", "articles bientôt épuisés"]},
  ticket: {en: ["late ticket", "late tickets"], fr: ["demande en retard", "demandes en retard"]},
  change: {en: ["planned change not finished", "planned changes not finished"], fr: ["changement prévu non terminé", "changements prévus non terminés"]},
};

/** "2 warranties ending, 1 service due": one sentence for the bell, however many there are. */
export function describeDue(lines: DueLine[], french: boolean): string {
  const counts = countKinds(lines);
  return REMINDER_KINDS.flatMap((kind) => {
    const count = counts[kind];
    return count ? [`${count} ${WORDS[kind][french ? "fr" : "en"][count === 1 ? 0 : 1]}`] : [];
  }).join(", ");
}

/** The reminders an administrator switched off: everything is on until then. */
export function checkReminders(input: unknown): Record<ReminderKind, boolean> {
  const data = (input ?? {}) as Data;
  return Object.fromEntries(REMINDER_KINDS.map((kind) => [kind, data[kind] !== false])) as Record<ReminderKind, boolean>;
}

// ------------------------------------------------------------ maintenance

/** The same day some months later, or the last day of that month. */
export function addMonths(date: string, months: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const last = new Date(Date.UTC(year, month - 1 + months + 1, 0));
  return new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), Math.min(day, last.getUTCDate()))).toISOString().slice(0, 10);
}

/** An item serviced every few months always has a next date: counted from its last service when none is given. */
export function planService(fields: Data, last: string, day: string): Data {
  if (!fields.serviceEveryMonths || fields.nextServiceAt) return fields;
  const next = addMonths(last, Number(fields.serviceEveryMonths));
  return {...fields, nextServiceAt: next < day ? day : next};
}

export interface ServiceDone { doneOn: string; nextServiceAt: string; note: string; cost: number | null }

/** A service that was done: today unless said otherwise, and when the next one is due. */
export function checkService(input: Data, everyMonths: number | null, day: string): ServiceDone {
  const doneOn = cleanDate(input.doneOn, "Done on") || day;
  if (doneOn > day) throw new InventoryError("ZINV-AST-010", "The day of the service cannot be in the future.", "invalid-argument");
  const next = cleanDate(input.nextServiceAt, "Next service") || (everyMonths ? addMonths(doneOn, everyMonths) : "");
  if (next && next <= doneOn) throw new InventoryError("ZINV-AST-010", "The next service must come after this one.", "invalid-argument");
  return {doneOn, nextServiceAt: next, note: cleanNote(input.note), cost: cleanNumber(input.cost, "Cost", 0, 1e12)};
}
