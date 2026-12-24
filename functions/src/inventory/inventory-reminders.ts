/* eslint-disable max-len */
/**
 * The morning reminders of Assets & Inventory (ZEB-INV-ARC-001 section 12.2),
 * part of the one daily job (inventory-daily.ts). Each kind is one query for
 * what is due now, so a morning with nothing due costs about ten reads per
 * organization. The result is one document, daily/reminders, which the
 * Reminders page shows; managers get one notification for everything new.
 */
import {FieldValue, Query, QueryDocumentSnapshot, Timestamp} from "firebase-admin/firestore";
import {ApplicationAccess} from "../application-access-core";
import {Context, audit, id, need, notFound} from "./inventory-context";
import {Data, FINAL_STATUSES, InventoryError, RANK} from "./inventory-core";
import {ciRef} from "./inventory-items";
import {notifyPeople, organizationLanguage} from "./inventory-notify";
import {managersOf} from "./inventory-people";
import {Home, Writes, millis, today} from "./inventory-store";
import {CONFIRM_DAYS, DueLine, EMPLOYMENT_DAYS, MAX_DUE, ReminderKind, checkReminders, checkService, countKinds, describeDue, freshLines, windowOf} from "./care-core";

const DAY_MS = 86_400_000;
const LIMIT = 200;
/** "Work it out again" on the page: at most this often. */
const AGAIN_MS = 60_000;

export const remindersRef = (home: Home) => home.tenant.collection("daily").doc("reminders");
export const automationRef = (home: Home) => home.tenant.collection("settings").doc("automation");

/** What the job has read already: locations and their summaries. */
export interface Known { stores: Data[]; summaries: Data[] }

/** A line, and who has the item (told about their own items). */
interface Found extends DueLine { holder?: string }

const lineOf = (item: QueryDocumentSnapshot, kind: ReminderKind, date: string, detail = ""): Found => ({
  kind, id: item.id, name: String(item.get("name") ?? ""), detail: detail || String(item.get("tag") ?? ""), date, storeId: String(item.get("storeId") ?? ""),
});

/** Everything due today, each kind by its own index; a kind that is switched off is not read. */
async function collectDue(home: Home, known: Known, on: Record<ReminderKind, boolean>, day: string, since: Timestamp): Promise<Found[]> {
  const cis = home.tenant.collection("cis");
  const fields = ["name", "tag", "status", "class", "storeId", "assignee"];
  const between = (query: Query, field: string, kind: ReminderKind) => {
    const {from, to} = windowOf(kind, day);
    return query.where(field, ">=", from).where(field, "<=", to).orderBy(field).limit(LIMIT);
  };
  const read = async (wanted: boolean, query: () => Query, map: (item: QueryDocumentSnapshot) => Found[]): Promise<Found[]> => (wanted ? (await query().get()).docs.flatMap(map) : []);
  const open = (item: QueryDocumentSnapshot) => !FINAL_STATUSES.includes(String(item.get("status")));
  const dated = (field: string, kind: ReminderKind) =>
    read(on[kind], () => between(cis, field, kind).select(...fields, field), (item) => (open(item) ? [lineOf(item, kind, String(item.get(field)))] : []));

  const found = await Promise.all([
    dated("nextServiceAt", "service"),
    dated("warrantyEnd", "warranty"),
    dated("insuranceEnd", "insurance"),
    read(on.licence || on.contract, () => between(cis, "endDate", "licence").select(...fields, "endDate"), (item) => {
      const kind = item.get("class") === "contract" ? "contract" : "licence";
      return open(item) && on[kind] ? [lineOf(item, kind, String(item.get("endDate")), " ")] : [];
    }),
    read(on.return, () => between(cis, "returnDue", "return").select(...fields, "returnDue"), (item) => {
      const holder = item.get("assignee") as Data | null;
      return holder && open(item) ? [{...lineOf(item, "return", String(item.get("returnDue")), [item.get("tag"), holder.name].filter(Boolean).join(" · ")), holder: String(holder.userId ?? "")}] : [];
    }),
    read(on.unconfirmed, () => cis.where("personal", "==", true).where("assignee.confirmedAt", "==", null).limit(LIMIT).select(...fields), (item) => {
      const holder = (item.get("assignee") ?? {}) as Data;
      const given = millis(holder.since);
      if (given === null || Date.now() - given < CONFIRM_DAYS * DAY_MS) return [];
      return [{...lineOf(item, "unconfirmed", today(new Date(given)), [item.get("tag"), holder.name].filter(Boolean).join(" · ")), holder: String(holder.userId ?? "")}];
    }),
    read(on.employment_return, () => home.tenant.collection("returns").where("status", "==", "open").limit(LIMIT), (item) => {
      const end = typeof item.get("endDate") === "number" ? item.get("endDate") as number : millis(item.get("endDate"));
      return end !== null && Date.now() - end >= EMPLOYMENT_DAYS * DAY_MS ? [{kind: "employment_return", id: item.id, name: String(item.get("employeeName") ?? ""), detail: "", date: today(new Date(end)), storeId: ""}] : [];
    }),
    read(on.order, () => between(home.tenant.collection("purchaseOrders").where("status", "in", ["issued", "partly_received"]), "expectedAt", "order").select("number", "supplier", "storeId", "expectedAt"), (item) =>
      [{kind: "order", id: item.id, name: String(item.get("number")), detail: String((item.get("supplier") as Data | undefined)?.name ?? ""), date: String(item.get("expectedAt")), storeId: String(item.get("storeId") ?? "")}]),
    // Only what became low since the last morning: the Stock page has the whole list.
    read(on.low, () => home.tenant.collection("signals").where("at", ">", since).limit(LIMIT), (item) =>
      (item.get("open") === true ? [{kind: "low", id: item.id, name: String(item.get("name") ?? ""), detail: storeName(known, item.get("storeId")), date: day, storeId: String(item.get("storeId") ?? ""), qty: Number(item.get("stock") ?? 0)}] : [])),
    // The help desk (inventory-service-desk.ts): moments, not days, so what is late since an hour counts too.
    read(on.ticket, () => home.tenant.collection("ticketTimes").where("nextDue", "<=", Date.now()).orderBy("nextDue").limit(LIMIT), (item) =>
      [{kind: "ticket", id: item.id, name: String(item.get("subject") ?? ""), detail: String(item.get("number") ?? ""), date: today(new Date(Number(item.get("nextDue")))), storeId: ""}]),
    read(on.change, () => home.tenant.collection("changes").where("dueAt", "<=", Date.now()).orderBy("dueAt").limit(LIMIT), (item) =>
      [{kind: "change", id: item.id, name: String(item.get("title") ?? ""), detail: String(item.get("number") ?? ""), date: today(new Date(Number(item.get("dueAt")))), storeId: ""}]),
  ]);
  const verify = on.verify ? known.stores.flatMap((store): Found[] => {
    const date = String(store.nextVerifyAt ?? "");
    const {to} = windowOf("verify", day);
    return date && date <= to ? [{kind: "verify", id: String(store.id), name: String(store.name ?? ""), detail: "", date, storeId: String(store.id)}] : [];
  }) : [];
  const batches = on.batch ? known.summaries.flatMap((summary) => ((summary.expiring ?? []) as Data[]).map((batch): Found => ({
    kind: "batch", id: `${summary.storeId}_${batch.productId}_${batch.no}`, name: String(batch.name), detail: [batch.no, summary.storeName].filter(Boolean).join(" · "), date: String(batch.expiry),
    storeId: String(summary.storeId), qty: Number(batch.qty), unit: String(batch.unit ?? "unit"),
  }))) : [];
  return [...found.flat(), ...verify, ...batches].map((line) => ({...line, detail: line.detail.trim()})).sort((a, b) => a.date.localeCompare(b.date));
}

const storeName = (known: Known, storeId: unknown): string => String(known.stores.find((store) => store.id === storeId)?.name ?? "");

/**
 * Works out what is due, keeps it for the page and tells people what is new.
 * Returns the new lines, for the organization's own rules, and how many are due.
 */
export async function remindOrganization(home: Home, access: ApplicationAccess, known: Known, quiet = false): Promise<{fresh: DueLine[]; due: number}> {
  const day = today();
  const [before, settings] = await home.db.getAll(remindersRef(home), automationRef(home));
  const since = before.get("at") instanceof Timestamp ? before.get("at") as Timestamp : Timestamp.fromMillis(Date.now() - DAY_MS);
  const lines = await collectDue(home, known, checkReminders(settings.get("reminders")), day, since);
  // Low stock found earlier today stays on today's page.
  const kept = before.get("day") === day ? ((before.get("lines") ?? []) as DueLine[]).filter((line) => line.kind === "low" && !lines.some((item) => item.id === line.id && item.kind === "low")) : [];
  const all = [...lines, ...kept];
  const {fresh, told} = freshLines(all, (before.get("told") ?? []) as string[], day);
  if (!all.length && !(before.get("lines") as unknown[] | undefined)?.length && before.exists) {
    // Nothing yesterday, nothing today: only the time, so the next morning knows where to start.
    await before.ref.update({day, at: FieldValue.serverTimestamp()});
    return {fresh: [], due: 0};
  }
  await remindersRef(home).set({
    day, counts: countKinds(all), more: Math.max(0, all.length - MAX_DUE), told,
    lines: all.slice(0, MAX_DUE).map(({kind, id: lineId, name, detail, date, storeId, qty, unit}) => ({kind, id: lineId, name, detail, date, storeId, ...(qty === undefined ? {} : {qty}), ...(unit ? {unit} : {})})),
    at: FieldValue.serverTimestamp(),
  });
  if (fresh.length && !quiet) await tell(home, access, fresh, day);
  return {fresh, due: all.length};
}

async function tell(home: Home, access: ApplicationAccess, fresh: Found[], day: string): Promise<void> {
  const [people, language] = await Promise.all([managersOf(home.organizationId, access), organizationLanguage(home.organizationId)]);
  const french = language === "fr";
  const base = `/partner/org/${home.organizationId}/inventory`;
  await notifyPeople(people.map((person) => person.uid), `inventory_daily_${home.organizationId}_${day}`, {
    title: french ? "Matériel et stock : à faire" : "Assets and inventory: to do", body: describeDue(fresh, french).slice(0, 300), link: `${base}/reminders`,
  });
  // People are reminded of their own items, one notification each.
  const holders = new Map<string, Found[]>();
  for (const line of fresh) if (line.holder) holders.set(line.holder, [...holders.get(line.holder) ?? [], line]);
  for (const [uid, lines] of holders) {
    const names = lines.map((line) => line.name).join(", ").slice(0, 200);
    const late = lines.some((line) => line.kind === "return");
    await notifyPeople([uid], `inventory_mine_${home.organizationId}_${day}`, late ?
      {title: french ? "Du matériel est à rendre" : "Equipment to give back", body: names, link: `${base}/mine`} :
      {title: french ? "Confirmez que vous avez reçu votre matériel" : "Confirm that you received your equipment", body: names, link: `${base}/mine`});
  }
}

/** Reads the locations and their summaries, for a page that asks outside the morning job. */
export async function knownOf(home: Home): Promise<Known> {
  const [stores, summaries] = await Promise.all([home.tenant.collection("stores").select("name", "nextVerifyAt").get(), home.tenant.collection("summaries").get()]);
  return {stores: stores.docs.map((item) => ({id: item.id, ...item.data()})), summaries: summaries.docs.map((item) => item.data())};
}

/** "Work it out again" on the Reminders page. Nobody is notified: the person is looking at it. */
async function refreshReminders(context: Context): Promise<Data> {
  need(context, RANK.manager);
  const before = await remindersRef(context.home).get();
  if (Date.now() - (millis(before.get("at")) ?? 0) < AGAIN_MS) throw new InventoryError("ZINV-STK-015", "These figures were made less than a minute ago.");
  await remindOrganization(context.home, context.access, await knownOf(context.home), true);
  return {ok: true};
}

/** Which reminders the organization wants. */
async function saveReminders(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  await automationRef(context.home).set({reminders: checkReminders(data.reminders), updatedAt: FieldValue.serverTimestamp()}, {merge: true});
  await audit(context, "updated", "settings", "automation", "Reminders", "Assets & Inventory reminders changed");
  return {ok: true};
}

/** A service was done: one line in the history, and the date of the next one. */
async function recordService(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const ref = ciRef(home, id(data.ciId));
  return home.db.runTransaction(async (transaction) => {
    const ci = (await transaction.get(ref)).data();
    if (!ci || ci.class !== "equipment") throw notFound();
    if (FINAL_STATUSES.includes(String(ci.status))) throw new InventoryError("ZINV-AST-001", "This item is no longer in use. Nothing can be recorded on it.");
    const {doneOn, nextServiceAt, note, cost} = checkService(data, typeof ci.serviceEveryMonths === "number" ? ci.serviceEveryMonths : null, today());
    const writes = new Writes(home, caller);
    writes.patch(ref, {lastServiceAt: doneOn, nextServiceAt, updatedAt: FieldValue.serverTimestamp()});
    writes.event(ref.id, "serviced", {from: doneOn, to: nextServiceAt, note, cost});
    writes.flush(transaction);
    return {nextServiceAt};
  });
}

export const REMINDER_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {refreshReminders, saveReminders, recordService};
