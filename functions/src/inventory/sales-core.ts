/* eslint-disable max-len */
/**
 * Sales performance of a shop (ZEB-POS-ARC-003): what is added up, and which
 * periods are compared. Pure functions, no Firestore
 * (tests/unit/inventory-sales.test.ts); reading and storing is in
 * inventory-sales.ts.
 *
 * Each figure means the same as on the till's Z report
 * (zebron-pos/src/app/core/day-close.ts).
 */
import {Data} from "./inventory-core";

// ------------------------------------------------------------ days and hours

const DAY_MS = 86_400_000;
export const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A period is at most a year. */
export const MAX_DAYS = 366;

const formats = new Map<string, Intl.DateTimeFormat>();

/**
 * The day and hour of a moment, on the shop's clock.
 *
 * @param {number} ms The moment.
 * @param {string} timeZone The shop's time zone.
 * @return {object} yyyy-mm-dd, and the hour from 0 to 23.
 */
export function localTime(ms: number, timeZone: string): {day: string; hour: number} {
  let format = formats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-CA", {timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23"});
    formats.set(timeZone, format);
  }
  const part = Object.fromEntries(format.formatToParts(ms).map(({type, value}) => [type, value]));
  return {day: `${part.year}-${part.month}-${part.day}`, hour: Number(part.hour)};
}

const number = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;
const text = (value: number) => new Date(value * DAY_MS).toISOString().slice(0, 10);
export const plusDays = (day: string, days: number) => text(number(day) + days);
export const daysOf = ({from, to}: Range) => number(to) - number(from) + 1;
/** A real date, not 2026-02-31. */
export const isDay = (value: unknown): value is string => typeof value === "string" && DAY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && text(number(value)) === value;

/** The same date a year earlier; 29 February becomes 28 February. */
export function yearBefore(day: string): string {
  const [year, month, date] = day.split("-");
  return `${String(Number(year) - 1).padStart(4, "0")}-${month}-${month === "02" && date === "29" ? "28" : date}`;
}

// ------------------------------------------------------------ periods

export interface Range {from: string; to: string}
export const PERIODS = ["today", "7", "30", "month", "last", "year", "custom"] as const;
export type Period = (typeof PERIODS)[number];

export interface Ranges {
  now: Range;
  /** The period just before; null for a year, where it is last year. */
  prev: Range | null;
  year: Range;
  /** The last day of each range counts only the hours before this one, because today is not over; null: whole days. */
  hour: number | null;
}

/**
 * The period asked for and the two it is compared with (section 4.3).
 *
 * @param {Period} period The choice.
 * @param {string} today The shop's day today.
 * @param {number} hour The hour today is counted up to.
 * @param {Range} custom The dates, for "custom".
 * @return {Ranges | null} The ranges, or null when the dates cannot be used.
 */
export function rangesOf(period: Period, today: string, hour: number, custom?: Range): Ranges | null {
  const first = `${today.slice(0, 7)}-01`;
  let now: Range = {from: today, to: today};
  let prev: Range | null = null;
  if (period === "month") {
    now = {from: first, to: today};
    const from = `${plusDays(first, -1).slice(0, 7)}-01`;
    // On the 31st, a month before with 30 days is compared whole.
    const to = [plusDays(from, daysOf(now) - 1), plusDays(first, -1)].sort()[0];
    prev = {from, to};
  } else if (period === "last") {
    const to = plusDays(first, -1);
    now = {from: `${to.slice(0, 7)}-01`, to};
    const before = plusDays(now.from, -1);
    prev = {from: `${before.slice(0, 7)}-01`, to: before};
  } else if (period === "year") {
    now = {from: `${today.slice(0, 4)}-01-01`, to: today};
  } else {
    if (period === "custom") {
      if (!custom || !isDay(custom.from) || !isDay(custom.to) || custom.from > custom.to || custom.to > today || daysOf(custom) > MAX_DAYS) return null;
      now = {from: custom.from, to: custom.to};
    } else if (period !== "today") now = {from: plusDays(today, 1 - Number(period)), to: today};
    prev = {from: plusDays(now.from, -daysOf(now)), to: plusDays(now.from, -1)};
  }
  return {now, prev, year: {from: yearBefore(now.from), to: yearBefore(now.to)}, hour: now.to === today ? hour : null};
}

/**
 * Up to when today is counted: the last full hour, five minutes after it, so
 * that its last sales have arrived.
 *
 * @param {number} nowMs The time.
 * @return {number} The end of that hour (milliseconds).
 */
export function countedUpTo(nowMs: number): number {
  const hour = 3_600_000;
  return Math.floor((nowMs - 5 * 60_000) / hour) * hour;
}

// ------------------------------------------------------------ adding up

/** The figures of one till and cashier: positions in a row, after the till and the person. */
export const FIGURES = ["sales", "total", "cash", "mtn", "orange", "refunds", "refunded", "cancelled", "cancelledValue", "removed", "removedValue"] as const;
export type Figure = (typeof FIGURES)[number];
/** [till, user id, then one number for each of FIGURES]. */
export type Row = [string, string, ...number[]];
/** A day's close: what is missing or extra in the drawer, and the sales total it was closed with. */
export type Close = [difference: number, total: number];
export interface StoredDay {rows: Row[]; closes: Record<string, Close>}
/** salesMonths/{yyyy-mm}: its days ("01" to "31") and the names of the people. */
export interface StoredMonth {days: Record<string, StoredDay>; names: Record<string, string>}
/** [name, unit, quantity, amount, quantity given back, amount given back, cost of one that day or null]. */
export type ProductRow = [string, string, number, number, number, number, number | null];
/** salesDays/{yyyy-mm-dd}: the day by hour, and its products. */
export interface StoredHours {hours: Record<string, Row[]>; products: Record<string, ProductRow>}

export const emptyMonth = (): StoredMonth => ({days: {}, names: {}});
export const emptyHours = (): StoredHours => ({hours: {}, products: {}});

const whole = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? Math.round(value) : 0);
const round3 = (value: number) => Math.round(value * 1000) / 1000;

/**
 * Adds figures to the row of a till and person, made when missing.
 *
 * @param {Row[]} rows The rows.
 * @param {string} till The till.
 * @param {string} person The person's user id.
 * @param {object} change The figures to add.
 */
export function addTo(rows: Row[], till: string, person: string, change: Partial<Record<Figure, number>>): void {
  let row = rows.find((entry) => entry[0] === till && entry[1] === person);
  if (!row) rows.push(row = [till, person, ...FIGURES.map(() => 0)]);
  FIGURES.forEach((figure, index) => {
    row[index + 2] = (row[index + 2] as number) + (change[figure] ?? 0);
  });
}

export type Kind = "sales" | "refunds" | "tillEvents" | "dayCloses";

/** One record of the till, ready to be added to its day. */
export interface Entry {
  day: string;
  hour: number;
  till: string;
  person: string;
  name: string;
  change: Partial<Record<Figure, number>>;
  close?: Close;
  products?: {id: string; name: string; unit: string; qty: number; amount: number; back: boolean}[];
}

/**
 * What a record of the till adds, on the day it was made.
 *
 * @param {Kind} kind Its collection.
 * @param {Data} data The record.
 * @param {number} arrivedMs When it reached the server, for a record without its own time.
 * @param {string} timeZone The shop's time zone.
 * @return {Entry | null} Null when it adds nothing (a reprint).
 */
export function entryOf(kind: Kind, data: Data, arrivedMs: number, timeZone: string): Entry | null {
  const till = String(data.register ?? "");
  if (kind === "dayCloses") {
    if (!isDay(data.day)) return null;
    return {day: data.day, hour: 0, till, person: "", name: "", change: {}, close: [whole(data.difference), whole(data.total)]};
  }
  const made = Date.parse(String((kind === "sales" ? data.clientCreatedAt : data.clientAt) ?? ""));
  const when = localTime(Number.isNaN(made) ? arrivedMs : made, timeZone);
  const lines = (Array.isArray(data.lines) ? data.lines : []) as Data[];
  const products = (back: boolean) => lines.map((line) => ({
    id: String(line?.productId ?? ""), name: String(line?.name ?? ""), unit: line?.unit === "kg" ? "kg" : "unit", qty: Number(line?.qty) || 0, amount: whole(line?.total), back,
  })).filter((line) => line.id);
  if (kind === "sales") {
    const change: Partial<Record<Figure, number>> = {sales: 1, total: whole((data.totals as Data | undefined)?.total)};
    for (const payment of (Array.isArray(data.payments) ? data.payments : []) as Data[]) {
      const method = payment?.method;
      if (method === "cash" || method === "mtn" || method === "orange") change[method] = (change[method] ?? 0) + whole(payment.amount);
    }
    return {...when, till, person: String(data.cashierId ?? ""), name: String(data.cashierName ?? ""), change, products: products(false)};
  }
  const by = {person: String(data.by ?? ""), name: String(data.byName ?? "")};
  if (kind === "refunds") return {...when, till, ...by, change: {refunds: 1, refunded: whole(data.total)}, products: products(true)};
  if (data.type === "sale_cancelled") return {...when, till, ...by, change: {cancelled: 1, cancelledValue: whole(data.value)}};
  if (data.type === "line_removed" || data.type === "qty_lowered") return {...when, till, ...by, change: {removed: 1, removedValue: whole(data.value)}};
  return null;
}

/**
 * Adds a record to its month and its day.
 *
 * @param {Entry} entry The record.
 * @param {StoredMonth} month The month of its day.
 * @param {StoredHours} hours Its day.
 */
export function addEntry(entry: Entry, month: StoredMonth, hours: StoredHours): void {
  const day = month.days[entry.day.slice(8)] ??= {rows: [], closes: {}};
  if (entry.close) {
    day.closes[entry.till] = entry.close;
    return;
  }
  if (entry.person && entry.name) month.names[entry.person] = entry.name;
  addTo(day.rows, entry.till, entry.person, entry.change);
  addTo(hours.hours[String(entry.hour)] ??= [], entry.till, entry.person, entry.change);
  for (const line of entry.products ?? []) {
    const row = hours.products[line.id] ??= [line.name, line.unit, 0, 0, 0, 0, null];
    const at = line.back ? 4 : 2;
    row[at] = round3((row[at] as number) + line.qty);
    row[at + 1] = (row[at + 1] as number) + line.amount;
  }
}

// ------------------------------------------------------------ reading

/** The parts of the chart and the list: hours of one day, days, or months of a long period. */
export type Step = "hour" | "day" | "month";
export const stepOf = (range: Range): Step => (range.from === range.to ? "hour" : daysOf(range) > 62 ? "month" : "day");

/** Figures of one part of a period: hour ("14"), day or month ("2026-12"). */
export interface Bucket {
  key: string;
  rows: Row[];
  /** By till: cash missing, cash extra, days with sales not closed, sales that arrived after the close (their value). */
  closes: Record<string, [missing: number, extra: number, open: number, late: number]>;
}

/** The months a range touches. */
export function monthsOf({from, to}: Range): string[] {
  const out: string[] = [];
  for (let month = from.slice(0, 7); month <= to.slice(0, 7); month = plusDays(`${month}-01`, 31).slice(0, 7)) out.push(month);
  return out;
}

/** Adds rows to others, till by till and person by person. */
function addRows(into: Row[], rows: readonly Row[]): void {
  for (const [till, person, ...values] of rows) addTo(into, till, person, Object.fromEntries(FIGURES.map((figure, index) => [figure, values[index]])));
}

/**
 * The figures of a range, part by part, from the stored totals.
 *
 * @param {Range} range The range.
 * @param {Step} step The size of its parts, the same for the ranges it is compared with.
 * @param {number | null} hour Count the last day only before this hour.
 * @param {string} today The shop's day today, which is not closed yet.
 * @param {Map<string, StoredMonth>} months The stored months, by yyyy-mm.
 * @param {StoredHours | undefined} last The range's last day by hour (needed for one day, or with `hour`).
 * @return {Bucket[]} The parts that have figures, in order.
 */
export function bucketsOf(range: Range, step: Step, hour: number | null, today: string, months: ReadonlyMap<string, StoredMonth>, last: StoredHours | undefined): Bucket[] {
  const buckets = new Map<string, Bucket>();
  const at = (key: string) => {
    let bucket = buckets.get(key);
    if (!bucket) buckets.set(key, bucket = {key, rows: [], closes: {}});
    return bucket;
  };
  for (let day = range.from; day <= range.to; day = plusDays(day, 1)) {
    const stored = months.get(day.slice(0, 7))?.days[day.slice(8)];
    const byHour = day === range.to && (hour !== null || step === "hour");
    if (byHour) {
      for (const [name, rows] of Object.entries(last?.hours ?? {})) {
        if (hour === null || Number(name) < hour) addRows(at(step === "hour" ? name.padStart(2, "0") : step === "day" ? day : day.slice(0, 7)).rows, rows);
      }
    } else if (stored) addRows(at(step === "day" ? day : day.slice(0, 7)).rows, stored.rows);
    // A day counted only in part has no close to compare, on either side.
    if (!stored || hour !== null && day === range.to || day === today) continue;
    const totals = new Map<string, number>();
    for (const row of stored.rows) totals.set(row[0], (totals.get(row[0]) ?? 0) + (row[3] as number));
    const sold = stored.rows.filter((row) => row[2] as number > 0).map((row) => row[0]);
    const closes = at(step === "hour" ? "close" : step === "day" ? day : day.slice(0, 7)).closes;
    for (const till of new Set([...sold, ...Object.keys(stored.closes)])) {
      const sum = closes[till] ??= [0, 0, 0, 0];
      const close = stored.closes[till];
      if (!close) sum[2]++;
      else {
        sum[close[0] < 0 ? 0 : 1] += Math.abs(close[0]);
        sum[3] += Math.max(0, (totals.get(till) ?? 0) - close[1]);
      }
    }
  }
  return [...buckets.values()].sort((a, b) => a.key.localeCompare(b.key));
}
