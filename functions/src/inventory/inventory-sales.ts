/* eslint-disable max-len */
/**
 * Sales performance (ZEB-POS-ARC-003): the stored totals of each store and
 * the figures the till's Performance page shows.
 *
 *   stores/{store}/salesFigures/state     how far the counting has come
 *   stores/{store}/salesMonths/{yyyy-mm}  each day's figures by till and person
 *   stores/{store}/salesDays/{yyyy-mm-dd} the day by hour, and its products
 *
 * Every sale, refund, till event and day close is read once, in the order it
 * reached the server, and added to the day it was made: sales an offline till
 * sends late correct their own day. The totals are one JSON text a document,
 * so Firestore does not index each number. Browsers cannot read them (no rule
 * allows it); they get them from the action salesFigures.
 */
import {DocumentReference, FieldPath, FieldValue, QueryDocumentSnapshot, Timestamp, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {Context, audit, need} from "./inventory-context";
import {Data, InventoryError, RANK} from "./inventory-core";
import {Home, millis} from "./inventory-store";
import {
  Bucket, Entry, Kind, PERIODS, Range, StoredHours, StoredMonth, addEntry, bucketsOf, countedUpTo, emptyHours, emptyMonth, entryOf, isDay, localTime,
  monthsOf, plusDays, rangesOf, stepOf,
} from "./sales-core";

/** The field holding the time a record reached the server. */
const ARRIVED: Record<Kind, string> = {sales: "createdAt", refunds: "at", tillEvents: "at", dayCloses: "closedAt"};
const KINDS = Object.keys(ARRIVED) as Kind[];
/** Records read at a time, of each kind. */
const GROUP = 400;
/** What arrived in the last two minutes waits: its server time may still be overtaken by an earlier one. */
const SETTLE_MS = 2 * 60_000;
/** Sales of the last full hour have this long to arrive (countedUpTo waits five minutes, less what settles). */
const ARRIVE_MS = 3 * 60_000;
/** One call counts for this long at most; the page then asks again. */
const BUDGET_MS = 35_000;
const HOME_TIME_ZONE = "Africa/Douala";
/** A record made longer than this before it arrived comes from a wrong clock: it does not move the first day. */
const CLOCK_DAYS = 90;
/** Half of what a Firestore document can hold. */
const LARGE = 500_000;
/** Looked up, and the product has no cost. */
const NO_COST = -1;

interface Cursor {at: Timestamp; id: string}
export interface State {
  /** Goes up with each write: two runs at once never count the same records. */
  version: number;
  timeZone: string;
  cursors: Partial<Record<Kind, Cursor>>;
  /** Everything that arrived before this moment is counted. */
  countedTo: Timestamp | null;
  /** The first day with sales: of the store, and of each till and person. */
  first: {day: string; tills: Record<string, string>; people: Record<string, string>};
}
interface Counting {state: State; more: boolean}
interface CountOptions {
  /** Products have costs (Assets & Inventory is on). */
  costs: boolean;
  /** For a store never counted. */
  timeZone: () => Promise<string>;
}

const stateRef = (store: DocumentReference) => store.collection("salesFigures").doc("state");
const monthRef = (store: DocumentReference, month: string) => store.collection("salesMonths").doc(month);
const dayRef = (store: DocumentReference, day: string) => store.collection("salesDays").doc(day);
const parse = <T>(value: unknown, empty: () => T): T => (typeof value === "string" ? JSON.parse(value) as T : empty());

/** The stored state, or a new one. */
function stateOf(data: Data | undefined, timeZone: string): State {
  const first = (data?.first ?? {}) as Partial<State["first"]>;
  return {
    version: Number(data?.version ?? 0), timeZone: String(data?.timeZone ?? timeZone), cursors: (data?.cursors ?? {}) as State["cursors"],
    countedTo: data?.countedTo instanceof Timestamp ? data.countedTo : null,
    first: {day: first.day ?? "", tills: first.tills ?? {}, people: first.people ?? {}},
  };
}

/** The organization's time zone, saved with its country; read once, when it is first needed. */
export function timeZoneOf(organizationId: string): () => Promise<string> {
  let zone: Promise<string> | null = null;
  const read = async () => {
    const saved = (await getFirestore().doc(`organizations/${organizationId}`).get()).get("timeZone");
    try {
      if (typeof saved === "string" && saved) return new Intl.DateTimeFormat("en", {timeZone: saved}).resolvedOptions().timeZone;
    } catch {
      // An unknown name: the application's home market.
    }
    return HOME_TIME_ZONE;
  };
  return () => zone ??= read();
}

/** Moves the first days back when an earlier sale arrives. */
function firstDays(first: State["first"], entry: Entry, arrivedMs: number): void {
  if (!entry.change.sales || entry.day < localTime(arrivedMs - CLOCK_DAYS * 86_400_000, "UTC").day) return;
  const earlier = (known: string | undefined) => (!known || entry.day < known ? entry.day : known);
  first.day = earlier(first.day);
  first.tills[entry.till] = earlier(first.tills[entry.till]);
  if (entry.person) first.people[entry.person] = earlier(first.people[entry.person]);
}

/** Counts the next group of records of a store. Null: another run was faster, read the state again. */
async function countGroup(home: Home, store: DocumentReference, state: State, until: Timestamp, costs: boolean): Promise<Counting | null> {
  const groups = await Promise.all(KINDS.map(async (kind) => {
    const field = ARRIVED[kind];
    let query = store.collection(kind).where(field, "<=", until).orderBy(field).orderBy(FieldPath.documentId());
    const cursor = state.cursors[kind];
    if (cursor) query = query.startAfter(cursor.at, cursor.id);
    return {kind, docs: (await query.limit(GROUP).get()).docs};
  }));
  const more = groups.some(({docs}) => docs.length === GROUP);
  const next: State = {
    version: state.version + 1, timeZone: state.timeZone, cursors: {...state.cursors}, countedTo: more ? state.countedTo : until, first: structuredClone(state.first),
  };
  const entries: Entry[] = [];
  for (const {kind, docs} of groups) {
    for (const document of docs) {
      const arrivedMs = millis(document.get(ARRIVED[kind])) ?? 0;
      const entry = entryOf(kind, document.data(), arrivedMs, state.timeZone);
      if (!entry) continue;
      entries.push(entry);
      firstDays(next.first, entry, arrivedMs);
    }
    const last = docs[docs.length - 1];
    if (last) next.cursors[kind] = {at: last.get(ARRIVED[kind]), id: last.id};
  }
  const months = [...new Set(entries.map(({day}) => day.slice(0, 7)))];
  const days = [...new Set(entries.filter(({close}) => !close).map(({day}) => day))];
  const recent = plusDays(localTime(until.toMillis(), state.timeZone).day, -1);

  const saved = await home.db.runTransaction(async (transaction) => {
    const [now, ...stored] = await transaction.getAll(stateRef(store), ...months.map((month) => monthRef(store, month)), ...days.map((day) => dayRef(store, day)));
    if (Number(now.get("version") ?? 0) !== state.version) return false;
    const month = new Map(months.map((name, index) => [name, parse<StoredMonth>(stored[index].get("data"), emptyMonth)]));
    const day = new Map(days.map((name, index) => [name, parse<StoredHours>(stored[months.length + index].get("data"), emptyHours)]));
    for (const entry of entries) addEntry(entry, month.get(entry.day.slice(0, 7)) as StoredMonth, day.get(entry.day) ?? emptyHours());

    // What a product cost: read once a day for each product sold, never for older days, because today's cost says nothing about them.
    const unknown = costs ? days.filter((name) => name >= recent).flatMap((name) =>
      Object.entries((day.get(name) as StoredHours).products).filter(([id, row]) => row[6] === null && !id.includes("/")).map(([id, row]) => ({id, row}))) : [];
    const ids = [...new Set(unknown.map(({id}) => id))];
    if (ids.length) {
      const products = await transaction.getAll(...ids.map((id) => store.collection("products").doc(id)), {fieldMask: ["cost"]});
      const cost = new Map(products.map((product) => [product.id, product.get("cost")]));
      for (const {id, row} of unknown) row[6] = typeof cost.get(id) === "number" ? cost.get(id) as number : NO_COST;
    }
    for (const [name, data] of month) {
      const text = JSON.stringify(data);
      if (text.length > LARGE) logger.warn("A month of sales figures is large", {organizationId: home.organizationId, storeId: store.id, month: name, bytes: text.length});
      transaction.set(monthRef(store, name), {data: text});
    }
    for (const [name, data] of day) transaction.set(dayRef(store, name), {data: JSON.stringify(data)});
    transaction.set(stateRef(store), {...next, updatedAt: FieldValue.serverTimestamp()});
    return true;
  });
  return saved ? {state: next, more} : null;
}

/**
 * Counts what arrived since last time, unless everything that
 * arrived before `neededMs` is counted already.
 *
 * @param {Home} home The organization's data home.
 * @param {DocumentReference} store The store.
 * @param {number} neededMs The arrivals the page needs.
 * @param {number} deadlineMs When to stop and leave the rest for the next call.
 * @param {CountOptions} options Costs, and the time zone.
 * @return {Promise<Counting>} The state, and whether records are left to count.
 */
export async function countStore(home: Home, store: DocumentReference, neededMs: number, deadlineMs: number, options: CountOptions): Promise<Counting> {
  const read = async () => {
    const snapshot = await stateRef(store).get();
    return stateOf(snapshot.data(), snapshot.exists ? HOME_TIME_ZONE : await options.timeZone());
  };
  const counted = (state: State, ms: number) => state.countedTo !== null && state.countedTo.toMillis() >= ms;
  let state = await read();
  if (counted(state, neededMs)) return {state, more: false};
  const until = Timestamp.fromMillis(Date.now() - SETTLE_MS);
  for (;;) {
    const done = await countGroup(home, store, state, until, options.costs);
    if (done && !done.more) return done;
    state = done ? done.state : await read();
    if (counted(state, until.toMillis())) return {state, more: false};
    if (Date.now() > deadlineMs) return {state, more: true};
  }
}

/** The stores where people sell: not offices, warehouses, sites or vehicles of Assets & Inventory. */
async function shopsOf(home: Home): Promise<QueryDocumentSnapshot[]> {
  const stores = await home.tenant.collection("stores").select("name", "kind").get();
  return stores.docs.filter((store) => (store.get("kind") ?? "store") === "store");
}

/** The stored totals the ranges need, each document once. */
async function storedOf(home: Home, store: DocumentReference, ranges: readonly Range[], byHour: boolean): Promise<{months: Map<string, StoredMonth>; days: Map<string, StoredHours>}> {
  const months = [...new Set(ranges.flatMap(monthsOf))].sort();
  const days = byHour ? [...new Set(ranges.map(({to}) => to))] : [];
  const refs = [...months.map((month) => monthRef(store, month)), ...days.map((day) => dayRef(store, day))];
  const found = refs.length ? await home.db.getAll(...refs) : [];
  return {
    months: new Map(months.map((month, index) => [month, parse<StoredMonth>(found[index].get("data"), emptyMonth)])),
    days: new Map(days.map((day, index) => [day, parse<StoredHours>(found[months.length + index].get("data"), emptyHours)])),
  };
}

const needTill = (context: Context) => {
  need(context, RANK.manager);
  if (!context.pos) throw new InventoryError("ZINV-RFD-003", "Zebron POS is not switched on for this organization.");
};

/** The Performance page: the figures of a period and of the two it is compared with, for every store. */
async function salesFigures(context: Context, data: Data): Promise<Data> {
  needTill(context);
  const {home} = context;
  const started = Date.now();
  const upTo = countedUpTo(started);
  const timeZone = timeZoneOf(home.organizationId);
  const shops = await shopsOf(home);
  const counted = await Promise.all(shops.map((shop) => countStore(home, shop.ref, upTo + ARRIVE_MS, started + BUDGET_MS, {costs: context.inventory, timeZone})));

  const place = counted[0]?.state.timeZone || await timeZone();
  const today = localTime(started, place).day;
  // Just after midnight the last full hour is yesterday's: today has none yet.
  const end = localTime(upTo, place);
  const period = PERIODS.find((entry) => entry === data.period);
  const ranges = period ? rangesOf(period, today, end.day === today ? end.hour : 0, {from: String(data.from ?? ""), to: String(data.to ?? "")}) : null;
  if (!ranges) throw new InventoryError("ZINV-SAL-001", "Choose a start date before the end date, not in the future and at most 366 days apart.", "invalid-argument");
  const step = stepOf(ranges.now);
  const answer = {today, ranges, step, preparing: counted.some(({more}) => more)};
  if (answer.preparing) return {...answer, stores: []};

  const wanted: [string, Range][] = [["now", ranges.now], ["year", ranges.year]];
  if (ranges.prev) wanted.push(["prev", ranges.prev]);
  const stores = await Promise.all(shops.map(async (shop, index) => {
    const {first} = counted[index].state;
    if (!first.day) return null;
    const {months, days} = await storedOf(home, shop.ref, wanted.map(([, range]) => range), ranges.hour !== null || step === "hour");
    const figures: Record<string, Bucket[]> = {};
    for (const [name, range] of wanted) figures[name] = bucketsOf(range, step, ranges.hour, today, months, days.get(range.to));
    const names: Record<string, string> = Object.assign({}, ...[...months.values()].map((month) => month.names));
    return {id: shop.id, name: String(shop.get("name") ?? ""), first, names, figures};
  }));
  return {...answer, stores: stores.filter((store) => store !== null)};
}

/** The page saved its figures in a file: they left Zebron, so the history says so. */
async function salesExported(context: Context, data: Data): Promise<Data> {
  needTill(context);
  const date = (value: unknown) => (isDay(value) ? value : "?");
  await audit(context, "exported", "sales", "figures", "Sales performance", `Sales figures saved in a file: ${date(data.from)} to ${date(data.to)}`, true);
  return {};
}

export const SALES_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {salesFigures, salesExported};

// ------------------------------------------------------------ the morning job

/** A day counted again from its own records, as far as they are counted. */
async function recount(home: Home, store: DocumentReference, state: State, day: string): Promise<void> {
  const month = emptyMonth();
  const hours = emptyHours();
  const [start, end] = [dayStart(day, state.timeZone), dayStart(plusDays(day, 1), state.timeZone)];
  for (const kind of ["sales", "refunds", "tillEvents"] as const) {
    const made = kind === "sales" ? "clientCreatedAt" : "clientAt";
    const cursor = state.cursors[kind];
    if (!cursor) continue;
    for (const document of (await store.collection(kind).where(made, ">=", start).where(made, "<", end).get()).docs) {
      const arrived = document.get(ARRIVED[kind]);
      if (!(arrived instanceof Timestamp) || arrived.valueOf() > cursor.at.valueOf() || (arrived.isEqual(cursor.at) && document.id > cursor.id)) continue;
      const entry = entryOf(kind, document.data(), arrived.toMillis(), state.timeZone);
      if (entry?.day === day) addEntry(entry, month, hours);
    }
  }
  await home.db.runTransaction(async (transaction) => {
    const [now, storedMonth, storedDay] = await transaction.getAll(stateRef(store), monthRef(store, day.slice(0, 7)), dayRef(store, day));
    if (Number(now.get("version") ?? 0) !== state.version) return;
    const kept = parse<StoredMonth>(storedMonth.get("data"), emptyMonth);
    const costs = parse<StoredHours>(storedDay.get("data"), emptyHours).products;
    for (const [id, row] of Object.entries(hours.products)) row[6] = costs[id]?.[6] ?? null;
    const date = day.slice(8);
    kept.days[date] = {rows: month.days[date]?.rows ?? [], closes: kept.days[date]?.closes ?? {}};
    Object.assign(kept.names, month.names);
    transaction.set(monthRef(store, day.slice(0, 7)), {data: JSON.stringify(kept)});
    transaction.set(dayRef(store, day), {data: JSON.stringify(hours)});
    transaction.update(stateRef(store), {version: state.version + 1});
  });
}

/**
 * Compares the number of sales of the last days with the totals (a count,
 * not a reading of sales), and counts a day again if they differ.
 *
 * @param {Home} home The organization's data home.
 * @param {DocumentReference} store The store.
 * @param {string} today The shop's day today.
 * @return {Promise<number>} The days counted again.
 */
export async function checkStore(home: Home, store: DocumentReference, today: string): Promise<number> {
  let corrected = 0;
  const {first, timeZone} = stateOf((await stateRef(store).get()).data(), HOME_TIME_ZONE);
  for (let back = 2; back < 10; back++) {
    const day = plusDays(today, -back);
    if (!first.day || day < first.day) break;
    const month = parse<StoredMonth>((await monthRef(store, day.slice(0, 7)).get()).get("data"), emptyMonth);
    const stored = (month.days[day.slice(8)]?.rows ?? []).reduce((sum, row) => sum + (row[2] as number), 0);
    const sales = store.collection("sales").where("clientCreatedAt", ">=", dayStart(day, timeZone)).where("clientCreatedAt", "<", dayStart(plusDays(day, 1), timeZone));
    const found = (await sales.count().get()).data().count;
    if (found === stored) continue;
    logger.warn("Sales figures counted again", {organizationId: home.organizationId, storeId: store.id, day, stored, found});
    await recount(home, store, stateOf((await stateRef(store).get()).data(), timeZone), day);
    corrected++;
  }
  return corrected;
}

/** The moment a day starts on the shop's clock (ISO). */
export function dayStart(day: string, timeZone: string): string {
  const midnight = Date.parse(`${day}T00:00:00Z`);
  for (let quarter = -14 * 4; quarter <= 14 * 4; quarter++) {
    const at = midnight + quarter * 900_000;
    if (localTime(at, timeZone).day === day) return new Date(at).toISOString();
  }
  return new Date(midnight).toISOString();
}

/** One organization's morning: what arrived since yesterday, and on Mondays the check. */
export async function morningSales(home: Home, costs: boolean): Promise<{stores: number; corrected: number}> {
  let corrected = 0;
  const timeZone = timeZoneOf(home.organizationId);
  const shops = await shopsOf(home);
  for (const shop of shops) {
    const {state, more} = await countStore(home, shop.ref, Date.now(), Date.now() + BUDGET_MS, {costs, timeZone});
    const today = localTime(Date.now(), state.timeZone).day;
    if (!more && new Date(`${today}T00:00:00Z`).getUTCDay() === 1) corrected += await checkStore(home, shop.ref, today);
  }
  return {stores: shops.length, corrected};
}
