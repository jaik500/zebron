/* eslint-disable max-len */
/**
 * Purchasing (ZEB-INV-ARC-001, phase 3), operations of inventoryAction:
 *
 *   saveRequest, withdrawRequest                    everyone, for their own requests
 *   decideRequest (approve, change, reject)         whoever the approval rules name, never the requester
 *   createOrders, saveOrder, issueOrder, cancelOrder, closeOrder,
 *   receiveOrder, saveSupplier, savePrice           managers
 *   approvers, saveApprovals                        administrators
 *
 * The rules themselves are in purchase-core.ts. Nothing is sent to a
 * supplier: people download the order (made in the browser) and send it.
 */
import {DocumentReference, DocumentSnapshot, FieldValue, Transaction, getFirestore} from "firebase-admin/firestore";
import {Context, audit, id, need, newId, notFound, settingsOf, storeOf} from "./inventory-context";
import {CURRENCIES, Data, InventoryError, RANK, cleanDate, cleanNote, cleanNumber, cleanText, sortName} from "./inventory-core";
import {NewCi, newCi, planItems, typeOf} from "./inventory-items";
import {notifyPeople, organizationLanguage} from "./inventory-notify";
import {fire} from "./inventory-automation";
import {checkTolerance} from "./invoice-core";
import {managersOf, namedManagers} from "./inventory-people";
import {keepPhoto, withPhoto} from "./inventory-photos";
import {StockBook, itemRef, requestOf, shelvesFor} from "./inventory-stock";
import {Home, Writes, today} from "./inventory-store";
import {
  Approvals, Approver, Asked, Decision, MAX_EQUIPMENT, OrderLine, RequestLine, Step, applyReceipt, changeOrder, checkApprovals, checkLine, checkPrice, checkReceipt,
  checkSupplier, chooseRule, defaultApprovals, deliveryStats, groupBySupplier, lineItem, moneyText, readLines, refusalOf, refuseUnapprovable, stepDone, sumMoney, toBase, toStock,
} from "./purchase-core";
import {addBatch, averageCost} from "./stock-core";

export const requestRef = (home: Home, requestId: string) => home.tenant.collection("requests").doc(requestId);
const orderRef = (home: Home, poId: string) => home.tenant.collection("purchaseOrders").doc(poId);
const supplierRef = (home: Home, supplierId: string) => home.tenant.collection("suppliers").doc(supplierId);
const approvalsRef = (home: Home) => home.tenant.collection("settings").doc("approvals");

const changed = () => new InventoryError("ZINV-REQ-010", "This request has changed since you opened it. Reload the page.");
const orderChanged = () => new InventoryError("ZINV-PO-001", "This order has changed. Reload the page.");

/** The next number of a yearly series (REQ-2027-0012): read in the transaction, written with the document that takes it. */
export async function nextNumber(transaction: Transaction, home: Home, series: "REQ" | "PO" | "RC" | "PB" | "CH"): Promise<{number: string; take: (writes: Writes) => void}> {
  const year = today().slice(0, 4);
  const ref = home.tenant.collection("counters").doc(`${series}_${year}`);
  const next = Number((await transaction.get(ref)).get("next") ?? 1);
  return {number: `${series}-${year}-${String(next).padStart(4, "0")}`, take: (writes) => writes.set(ref, {next: next + 1}, true)};
}

/** Documents by ID, once each. */
async function byId(ids: string[], ref: (id: string) => DocumentReference): Promise<Map<string, DocumentSnapshot>> {
  const unique = [...new Set(ids.filter(Boolean))].map(id);
  if (!unique.length) return new Map();
  const refs = unique.map(ref);
  return new Map((await refs[0].firestore.getAll(...refs)).map((document) => [document.id, document]));
}

// ------------------------------------------------------------ who approves

/** The approval rules, or the standard ones while nobody has changed them. */
export async function approvalsOf(home: Home, currency: string): Promise<Approvals> {
  const saved = (await approvalsRef(home).get()).data() as Approvals | undefined;
  if (!saved) return defaultApprovals(currency);
  if (saved.currency !== currency) {
    throw new InventoryError("ZINV-REQ-011", "The organization's currency changed after the approval rules were set. An administrator checks and saves them again under Rules, Approvals.");
  }
  return saved;
}

/** For the Rules page: the people who may approve, with their names. */
async function approvers(context: Context): Promise<Data> {
  need(context, RANK.admin);
  return {people: await namedManagers(context.home.organizationId, context.access)};
}

async function saveApprovals(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  const {home, caller} = context;
  const [settings, people] = await Promise.all([settingsOf(home), namedManagers(home.organizationId, context.access)]);
  const approvals = {...checkApprovals(data.approvals, String(settings.currency ?? "XAF"), people), tolerance: checkTolerance((data.approvals as Data | undefined)?.tolerance)};
  await approvalsRef(home).set({...approvals, updatedBy: caller.uid, updatedByName: caller.name, updatedAt: FieldValue.serverTimestamp()});
  await audit(context, "updated", "settings", "approvals", "Approval rules", "Approval rules, personal limits or exchange rates changed", true);
  return {approvals};
}

export const askedOf = (request: Data): Asked => ({requesterUid: String(request.requesterUid), totalBase: Number(request.totalBase), storeId: String(request.storeId ?? "")});
const stepsOf = (request: Data): Step[] => ((request.rule as Data | null)?.steps ?? []) as Step[];
const approvedIn = (request: Data): {uid: string; step: number}[] =>
  (request.approvals as Decision[] ?? []).filter((item) => item.round === request.round && item.decision === "approve").map((item) => ({uid: item.byUid, step: item.step}));

/** Everyone who can take the present step: "Waiting for me" finds the request with it. */
export const waitingFor = (request: Data, people: Approver[], approvals: Approvals): string[] => {
  const step = stepsOf(request)[Number(request.step)];
  return people.filter((person) => !refusalOf(askedOf(request), step, person, approvals.people, approvedIn(request), Number(request.step))).map((person) => person.uid).slice(0, 50);
};

const linkTo = (home: Home, requestId: string) => `/partner/org/${home.organizationId}/inventory/requests/${requestId}`;

export async function tellApprovers(home: Home, requestId: string, request: Data, uids: string[]): Promise<void> {
  if (!uids.length) return;
  const french = (await organizationLanguage(home.organizationId)) === "fr";
  const service = request.type === "service";
  const total = service ? String((request.lines as RequestLine[])[0].name) : moneyText(Number(request.total), String(request.currency), french);
  await notifyPeople(uids, `inventory_request_${requestId}_${request.round}_${request.step}`, {
    title: french ? `Une demande ${service ? "de service" : "d’achat"} attend votre accord` : `A ${service ? "service" : "purchase"} request waits for your approval`,
    body: french ? `${request.number}, ${request.requesterName} : ${total}` : `${request.number}, ${request.requesterName}: ${total}`,
    link: linkTo(home, requestId),
  });
}

/** Tells whoever does the service that a request is ready for them; the managers when nobody is named. */
export async function tellDoer(context: Context, requestId: string, request: Data): Promise<void> {
  const {home, access} = context;
  const doer = (request.doer as Data | null)?.uid;
  const uids = doer ? [String(doer)] : (await managersOf(home.organizationId, access)).map((person) => person.uid);
  const french = (await organizationLanguage(home.organizationId)) === "fr";
  await notifyPeople(uids.filter((uid) => uid !== request.requesterUid || uid === doer), `inventory_service_${requestId}_${request.round}`, {
    title: french ? "Un service à rendre" : "A service to provide", body: `${request.number}, ${request.requesterName}: ${(request.lines as RequestLine[])[0].name}`.slice(0, 300), link: linkTo(home, requestId),
  });
}

// ------------------------------------------------------------ requests

/** Adds or changes a request (a draft, or one sent back), and with `submit` sends it for approval. */
async function saveRequest(context: Context, data: Data): Promise<Data> {
  need(context, RANK.member);
  const {home, caller, rank} = context;
  const ref = requestRef(home, id(data.requestId));
  const input = (data.request ?? {}) as Data;
  const submit = data.submit === true;
  const editable = (document: DocumentSnapshot): boolean => {
    if (!document.exists) return true;
    // A service is asked for with its own form (inventory-service-desk.ts).
    if (document.get("requesterUid") !== caller.uid || document.get("type") === "service") throw notFound();
    // The same press sent twice: the first one counts.
    if (submit && document.get("status") === "submitted") return false;
    if (!["draft", "changes_requested"].includes(String(document.get("status")))) throw changed();
    return true;
  };
  const before = await ref.get();
  if (!editable(before)) return {requestId: ref.id, number: before.get("number"), status: before.get("status")};

  const settings = await settingsOf(home);
  const base = String(settings.currency ?? "XAF");
  const currency = rank >= RANK.staff && CURRENCIES.includes(input.currency as never) ? String(input.currency) : base;
  // Members do not see the catalogue, and only managers see suppliers.
  const rows = readLines(input.lines).map((row) => ({...row, itemId: rank >= RANK.staff ? row.itemId : "", supplierId: rank >= RANK.manager ? row.supplierId : ""}));
  const store = input.storeId && rank >= RANK.staff ? await storeOf(home, input.storeId) : null;
  const [items, suppliers] = await Promise.all([byId(rows.map((row) => row.itemId), (itemId) => itemRef(home, itemId)), byId(rows.map((row) => row.supplierId), (supplierId) => supplierRef(home, supplierId))]);
  const lines = rows.map((row) => {
    const item = row.itemId ? items.get(row.itemId)?.data() : undefined;
    if (row.itemId && !item) throw notFound();
    return checkLine(row, lineItem(row, item), currency, String(suppliers.get(row.supplierId)?.get("name") ?? ""));
  });
  const total = sumMoney(lines.map((line) => line.total), currency);
  const request: Data = {
    requesterUid: caller.uid, requesterName: caller.name, storeId: store?.id ?? "", storeName: store?.name ?? "",
    reason: cleanNote(input.reason, 500), neededBy: cleanDate(input.neededBy, "Needed by"), lines, total, currency, baseCurrency: base,
    totalBase: null, rate: null, rule: null, step: 0, waitingFor: [], status: "draft", poIds: [], updatedAt: FieldValue.serverTimestamp(),
  };
  if (submit) {
    const [approvals, people] = await Promise.all([approvalsOf(home, base), managersOf(home.organizationId, context.access)]);
    Object.assign(request, toBase(total, currency, base, approvals.rates), {status: "submitted"});
    const rule = chooseRule(approvals.rules, Number(request.totalBase));
    refuseUnapprovable(askedOf(request), rule.steps, people, approvals.people);
    Object.assign(request, {rule, round: Number(before.get("round") ?? 0) + 1, submittedAt: FieldValue.serverTimestamp()});
    request.waitingFor = waitingFor(request, people, approvals);
  } else if (before.exists) request.status = before.get("status");

  const number = await home.db.runTransaction(async (transaction) => {
    const now = await transaction.get(ref);
    if (!editable(now)) return String(now.get("number"));
    const own = String(now.get("number") ?? "");
    // A draft has no number, so the series has no gaps.
    const next = submit && !own ? await nextNumber(transaction, home, "REQ") : null;
    const writes = new Writes(home, caller);
    next?.take(writes);
    writes.set(ref, {...request, number: next?.number ?? own, ...(now.exists ? {} : {round: request.round ?? 0, approvals: [], createdAt: FieldValue.serverTimestamp()})}, true);
    writes.flush(transaction);
    return next?.number ?? own;
  });
  if (submit) {
    await tellApprovers(home, ref.id, {...request, number}, request.waitingFor as string[]);
    await fire(context, requestEvent("request_submitted", ref.id, {...request, number}));
  }
  return {requestId: ref.id, number, status: request.status};
}

const requestEvent = (when: string, requestId: string, request: Data) => ({
  when, id: requestId, key: `${requestId}_${when}_${request.round}`, name: String(request.number), detail: String(request.requesterName ?? ""), path: `requests/${requestId}`,
  fields: {storeId: String(request.storeId ?? ""), value: Number(request.totalBase ?? 0)},
});

/** The requester takes a request back; a draft is deleted. A manager can also close an approved one: what is not ordered yet will not be. */
async function withdrawRequest(context: Context, data: Data): Promise<Data> {
  need(context, RANK.member);
  const {home, caller, rank} = context;
  const ref = requestRef(home, id(data.requestId));
  await home.db.runTransaction(async (transaction) => {
    const request = await transaction.get(ref);
    const status = String(request.get("status"));
    const own = request.get("requesterUid") === caller.uid;
    if (!request.exists || (!own && rank < RANK.manager)) throw notFound();
    if (status === "draft" && own) return transaction.delete(ref);
    const open = own && ["submitted", "changes_requested"].includes(status);
    if (!open && status !== "approved") throw changed();
    // Some lines were ordered: the request ends as ordered, without the others.
    const ordered = (request.get("lines") as RequestLine[]).some((line) => line.poId);
    return transaction.update(ref, {status: ordered ? "ordered" : "withdrawn", waitingFor: [], closedByName: caller.name, updatedAt: FieldValue.serverTimestamp()});
  });
  return {ok: true};
}

/** Draft orders for the lines not ordered yet, one per supplier. The reads were done before. */
function placeOrders(context: Context, writes: Writes, ref: DocumentReference, request: Data, chosen: unknown, suppliers: Map<string, DocumentSnapshot>, store: {id: string; name: string} | null): string[] {
  const {home, caller} = context;
  if (!store) throw new InventoryError("ZINV-PO-003", "Choose where the goods are delivered.", "invalid-argument");
  const picks = Array.isArray(chosen) ? chosen : [];
  const lines = (request.lines as RequestLine[]).map((line, index) => {
    const supplierId = line.poId ? line.supplierId : String(picks[index] || line.supplierId || "");
    const supplier = suppliers.get(supplierId);
    return line.poId ? line : {...line, supplierId: supplier?.exists ? supplierId : "", supplierName: String(supplier?.get("name") ?? "")};
  });
  const groups = groupBySupplier(lines, String(request.currency));
  if (!groups.length) throw changed();
  const poIds = groups.map((group) => {
    const po = orderRef(home, newId());
    const supplier = suppliers.get(group.supplierId) as DocumentSnapshot;
    writes.set(po, {
      number: "", status: "draft", supplierId: group.supplierId, supplier: supplierCopy(supplier), storeId: store.id, storeName: store.name, storeAddress: "",
      lines: group.lines, total: group.total, approvedTotal: group.total, currency: request.currency, rate: request.rate, requestId: ref.id, requestNumber: request.number,
      expectedAt: "", note: "", issuedOn: "", issuedByName: "", buyer: null, createdBy: caller.uid, createdByName: caller.name,
      createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    for (const line of group.lines) lines[line.requestLine] = {...lines[line.requestLine], poId: po.id};
    return po.id;
  });
  writes.patch(ref, {lines, poIds: [...(request.poIds as string[] ?? []), ...poIds], status: "ordered", updatedAt: FieldValue.serverTimestamp()});
  return poIds;
}

/** What an order says about its supplier: a copy, so it still reads the same years later. */
const supplierCopy = (supplier: DocumentSnapshot): Data =>
  Object.fromEntries(["name", "contact", "phone", "email", "address", "niu", "paymentTerms"].map((key) => [key, String(supplier.get(key) ?? "")]));

const pickedSuppliers = (home: Home, request: Data, chosen: unknown) =>
  byId([...(Array.isArray(chosen) ? chosen.filter((item): item is string => typeof item === "string") : []), ...(request.lines as RequestLine[]).map((line) => line.supplierId)], (supplierId) => supplierRef(home, supplierId));

/** An approver's answer. The last approval can make the orders at once (Approve and create PO). */
async function decideRequest(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller, rank} = context;
  const ref = requestRef(home, id(data.requestId));
  const decision = (["approve", "change", "reject"] as const).find((item) => item === data.decision);
  if (!decision) throw changed();
  const note = cleanNote(data.note, 500);
  if (decision !== "approve" && !note) throw new InventoryError("ZINV-REQ-005", "Write why, so the requester knows what to do.", "invalid-argument");
  const first = (await ref.get()).data();
  if (!first) throw notFound();
  const order = decision === "approve" && data.createOrders === true;
  const [approvals, people, suppliers, store] = await Promise.all([
    approvalsOf(home, String(first.baseCurrency)),
    decision === "approve" ? managersOf(home.organizationId, context.access) : [],
    order ? pickedSuppliers(home, first, data.suppliers) : new Map<string, DocumentSnapshot>(),
    order && (data.storeId || first.storeId) ? storeOf(home, data.storeId || first.storeId) : null,
  ]);
  const result = await home.db.runTransaction(async (transaction) => {
    const request = (await transaction.get(ref)).data();
    // The step and round the person was looking at: nobody approves something they did not see.
    if (!request || request.status !== "submitted" || Number(data.step) !== request.step || Number(data.round) !== request.round) throw changed();
    const stepIndex = Number(request.step);
    const steps = stepsOf(request);
    const refusal = refusalOf(askedOf(request), steps[stepIndex], {uid: caller.uid, name: caller.name, rank}, approvals.people, approvedIn(request), stepIndex);
    if (refusal) throw refusal;
    const line: Decision = {step: stepIndex, round: Number(request.round), byUid: caller.uid, byName: caller.name, decision, note, at: Date.now()};
    const next: Data = {...request, approvals: [...(request.approvals as Decision[] ?? []), line].slice(-60)};
    if (decision !== "approve") next.status = decision === "change" ? "changes_requested" : "rejected";
    else if (stepDone(steps[stepIndex], approvedIn(next).filter((item) => item.step === stepIndex).map((item) => item.uid))) {
      if (stepIndex + 1 < steps.length) next.step = stepIndex + 1;
      else next.status = "approved";
    }
    next.waitingFor = next.status === "submitted" ? waitingFor(next, people, approvals) : [];
    const writes = new Writes(home, caller);
    writes.patch(ref, {approvals: next.approvals, status: next.status, step: next.step, waitingFor: next.waitingFor, updatedAt: FieldValue.serverTimestamp()});
    const poIds = order && next.status === "approved" ? placeOrders(context, writes, ref, next, data.suppliers, suppliers, store) : [];
    writes.flush(transaction);
    return {request: next, poIds};
  });

  const {request, poIds} = result;
  const words = {approve: "approved", change: "sent back", reject: "rejected"};
  await audit(context, decision, "request", ref.id, String(request.number), `${request.number} (${moneyText(Number(request.total), String(request.currency), false)}, ${request.requesterName}) ${words[decision]}${note ? `: ${note}` : ""}`, true);
  if (request.status === "approved" || request.status === "rejected" || poIds.length) {
    await fire(context, requestEvent(decision === "reject" ? "request_rejected" : "request_approved", ref.id, request));
  }
  if (request.status === "submitted") {
    if (request.step !== first.step) await tellApprovers(home, ref.id, request, request.waitingFor as string[]);
  } else {
    const french = (await organizationLanguage(home.organizationId)) === "fr";
    const service = request.type === "service";
    const what = french ? `Votre demande ${service ? "de service" : "d’achat"}` : `Your ${service ? "service" : "purchase"} request`;
    const titles = {
      approve: french ? `${what} est approuvée` : `${what} is approved`,
      change: french ? `${what} est à modifier` : `${what} needs a change`,
      reject: french ? `${what} est refusée` : `${what} was rejected`,
    };
    await notifyPeople([String(request.requesterUid)], `inventory_request_${ref.id}_${request.round}_done`, {title: titles[decision], body: `${request.number}${note ? `. ${note}` : ""}`.slice(0, 300), link: linkTo(home, ref.id)});
    if (request.type === "service" && request.status === "approved") await tellDoer(context, ref.id, request);
  }
  return {status: poIds.length ? "ordered" : request.status, poIds};
}

/** The orders of a request that is approved: made later, or again after one was cancelled. */
async function createOrders(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const ref = requestRef(home, id(data.requestId));
  const first = (await ref.get()).data();
  if (!first) throw notFound();
  const [suppliers, store] = await Promise.all([pickedSuppliers(home, first, data.suppliers), data.storeId || first.storeId ? storeOf(home, data.storeId || first.storeId) : null]);
  const poIds = await home.db.runTransaction(async (transaction) => {
    const request = (await transaction.get(ref)).data();
    if (request?.status !== "approved") throw changed();
    const writes = new Writes(home, caller);
    const made = placeOrders(context, writes, ref, request, data.suppliers, suppliers, store);
    writes.flush(transaction);
    return made;
  });
  return {poIds};
}

// ------------------------------------------------------------ purchase orders

/** Changes a draft: quantities, prices, delivery date and place, conditions; and which catalogue item a described line is. */
async function saveOrder(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home} = context;
  const ref = orderRef(home, id(data.poId));
  const rows = Array.isArray(data.lines) ? data.lines as Data[] : [];
  const [items, store] = await Promise.all([
    byId(rows.map((row) => (typeof row?.itemId === "string" ? row.itemId : "")), (itemId) => itemRef(home, itemId)),
    storeOf(home, data.storeId),
  ]);
  const result = await home.db.runTransaction(async (transaction) => {
    const order = (await transaction.get(ref)).data();
    if (order?.status !== "draft") throw orderChanged();
    const {lines, total} = changeOrder(order.lines as OrderLine[], rows, String(order.currency), Number(order.approvedTotal));
    const linked = lines.map((line, index): OrderLine => {
      const item = line.kind === "other" ? items.get(String(rows[index].itemId ?? ""))?.data() : undefined;
      // Counted one by one, as it was asked for: no cartons.
      return item ? {...line, ...lineItem({itemId: String(rows[index].itemId), name: "", qty: 0, unitPrice: 0, supplierId: ""}, item), per: null, perName: ""} : line;
    });
    transaction.update(ref, {
      lines: linked, total, storeId: store.id, storeName: store.name, expectedAt: cleanDate(data.expectedAt, "Expected on"), note: cleanNote(data.note, 1000), updatedAt: FieldValue.serverTimestamp(),
    });
    return total;
  });
  return {total: result};
}

/**
 * Issues an order: it gets its number and can no longer change. The supplier,
 * the place and the organization are copied on it, so its PDF stays the same;
 * the prices become the supplier's prices.
 */
async function issueOrder(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const ref = orderRef(home, id(data.poId));
  const organization = (await getFirestore().doc(`organizations/${home.organizationId}`).get()).data() ?? {};
  const taxIds = (organization.taxIds ?? {}) as Data;
  const buyer = {
    name: cleanText(organization.name, 160) || home.organizationName, address: [organization.address, organization.city].map((part) => cleanText(part, 200)).filter(Boolean).join(", "),
    niu: cleanText(taxIds.niu, 40), rccm: cleanText(taxIds.rccm, 60),
  };
  const day = today();
  const number = await home.db.runTransaction(async (transaction) => {
    const order = (await transaction.get(ref)).data();
    // Pressed twice: the first one counts.
    if (order?.status === "issued") return String(order.number);
    if (order?.status !== "draft") throw orderChanged();
    const [supplier, store] = await transaction.getAll(supplierRef(home, String(order.supplierId)), home.tenant.collection("stores").doc(String(order.storeId)));
    const lead = supplier.get("leadTimeDays");
    const expectedAt = String(order.expectedAt || (typeof lead === "number" ? new Date(Date.parse(`${day}T00:00:00Z`) + lead * 86_400_000).toISOString().slice(0, 10) : ""));
    if (expectedAt && expectedAt < day) throw new InventoryError("ZINV-PO-005", "The delivery date is in the past. Change it first.", "invalid-argument");
    const next = await nextNumber(transaction, home, "PO");
    const writes = new Writes(home, caller);
    next.take(writes);
    writes.patch(ref, {
      number: next.number, status: "issued", supplier: supplierCopy(supplier), storeAddress: String(store.get("address") ?? ""), buyer, expectedAt, issuedOn: day, issuedBy: caller.uid, issuedByName: caller.name,
      issuedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    const known = new Set<string>();
    for (const line of order.lines as OrderLine[]) {
      if (!line.itemId || known.has(line.itemId)) continue;
      known.add(line.itemId);
      writes.set(supplier.ref.collection("prices").doc(line.itemId), {...priceOf(line), unitPrice: line.unitPrice, currency: order.currency, source: next.number, updatedAt: FieldValue.serverTimestamp()}, true);
      writes.patch(itemRef(home, line.itemId), {usualSupplierId: supplier.id});
    }
    writes.flush(transaction);
    return next.number;
  });
  await audit(context, "issued", "order", ref.id, number, `Purchase order ${number} issued`);
  return {number};
}

const priceOf = (line: Pick<OrderLine, "itemId" | "kind" | "name" | "unit" | "per" | "perName">): Data =>
  ({itemId: line.itemId, kind: line.kind, name: line.name, sortName: sortName(line.name), unit: line.unit, per: line.per, perName: line.perName});

/** Cancels an order nothing has arrived for (a draft is deleted); its lines can be ordered again. */
async function cancelOrder(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const ref = orderRef(home, id(data.poId));
  const reason = cleanNote(data.reason, 300);
  const number = await home.db.runTransaction(async (transaction) => {
    const order = (await transaction.get(ref)).data();
    if (!order || !["draft", "issued"].includes(String(order.status))) throw orderChanged();
    if (order.status === "issued" && !reason) throw new InventoryError("ZINV-PO-005", "Write the reason.", "invalid-argument");
    const parent = await transaction.get(requestRef(home, String(order.requestId)));
    if (order.status === "draft") transaction.delete(ref);
    else transaction.update(ref, {status: "cancelled", closedReason: reason, closedByName: caller.name, updatedAt: FieldValue.serverTimestamp()});
    if (parent.exists) {
      transaction.update(parent.ref, {
        lines: (parent.get("lines") as RequestLine[]).map((line) => (line.poId === ref.id ? {...line, poId: ""} : line)),
        poIds: (parent.get("poIds") as string[]).filter((poId) => poId !== ref.id), status: parent.get("status") === "done" ? "done" : "approved", updatedAt: FieldValue.serverTimestamp(),
      });
    }
    return String(order.number);
  });
  if (number) await audit(context, "cancelled", "order", ref.id, number, `Purchase order ${number} cancelled: ${reason}`, true);
  return {ok: true};
}

/** The rest of a partly received order will not come. */
async function closeOrder(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const ref = orderRef(home, id(data.poId));
  const reason = cleanNote(data.reason, 300);
  if (!reason) throw new InventoryError("ZINV-PO-005", "Write the reason.", "invalid-argument");
  const number = await home.db.runTransaction(async (transaction) => {
    const order = (await transaction.get(ref)).data();
    if (order?.status !== "partly_received") throw orderChanged();
    const writes = new Writes(home, caller);
    writes.patch(ref, {status: "closed", closedReason: reason, closedByName: caller.name, updatedAt: FieldValue.serverTimestamp()});
    addStats(home, writes, String(order.supplierId), {orders: 1, short: 1});
    writes.flush(transaction);
    return String(order.number);
  });
  await audit(context, "closed", "order", ref.id, number, `Purchase order ${number} closed before everything arrived: ${reason}`, true);
  return {ok: true};
}

function addStats(home: Home, writes: Writes, supplierId: string, stats: Record<string, number>): void {
  for (const [key, by] of Object.entries(stats)) writes.increment(supplierRef(home, supplierId), `stats.${key}`, by);
}

// ------------------------------------------------------------ deliveries

const received = (receipt: DocumentSnapshot, status: unknown, already: boolean): Data => ({
  already, receiptId: receipt.id, number: receipt.get("number"), status, items: (receipt.get("lines") as Data[]).flatMap((line) => line.items as Data[]),
});

/**
 * Records a delivery, whole or in part: stock rises (with its batches and
 * average cost), equipment is registered with its tag, and the order says
 * what is still to come. All in one transaction with IDs made from the
 * request, so sending it again changes nothing.
 */
async function receiveOrder(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const receiptRef = home.tenant.collection("receipts").doc(requestOf(data.requestId));
  const ref = orderRef(home, id(data.poId));
  const [earlier, first] = await home.db.getAll(receiptRef, ref);
  if (earlier.exists) return received(earlier, first.get("status"), true);
  const open = (order: Data | undefined): Data => {
    if (!order || !["issued", "partly_received"].includes(String(order.status))) throw orderChanged();
    return order;
  };
  const order = open(first.data());
  const lines = order.lines as OrderLine[];
  const more = data.confirmMore === true;
  const rows = checkReceipt(lines, data.lines, more);
  const day = today();
  const arrivedOn = cleanDate(data.arrivedOn, "Arrived on") || day;
  if (arrivedOn > day || arrivedOn < String(order.issuedOn)) throw new InventoryError("ZINV-RCV-004", "The day of arrival must be between the day of the order and today.", "invalid-argument");
  const store = await storeOf(home, order.storeId);

  // Equipment and other registered items: what each row becomes.
  const models = await byId(rows.filter((row) => lines[row.index].kind === "ci").map((row) => lines[row.index].itemId), (itemId) => itemRef(home, itemId));
  const typeIdOf = (row: (typeof rows)[number]): string => (lines[row.index].kind === "ci" ? String(models.get(lines[row.index].itemId)?.get("typeId") ?? "") : row.typeId);
  const typeIds = [...new Set(rows.map(typeIdOf).filter(Boolean))];
  const types = new Map((await Promise.all(typeIds.map((typeId) => typeOf(home, typeId)))).map((type) => [type.id, type]));
  const supplierName = String((order.supplier as Data).name ?? "");
  const items = rows.map((row, rowIndex): NewCi[] => {
    const type = types.get(typeIdOf(row));
    const line = lines[row.index];
    if (!type) {
      // A model without a type cannot be registered; a described line without one is only noted.
      if (line.kind === "ci") throw notFound();
      return [];
    }
    // The type's extra fields can be filled in later; the delivery does not wait for them.
    const relaxed = {...type, fields: type.fields.map((field) => ({...field, required: false}))};
    const pieces = type.class === "equipment" ? row.qty : 1;
    if (pieces > MAX_EQUIPMENT) throw tooMany();
    return Array.from({length: pieces}, (_, piece) => ({
      ...newCi(`${receiptRef.id}-${rowIndex + 1}-${piece + 1}`, relaxed, {
        name: line.name, itemId: line.itemId, serial: row.serials[piece] ?? "", cost: type.class === "equipment" ? line.unitPrice : line.unitPrice * row.qty, currency: order.currency,
        supplier: supplierName, purchasedAt: arrivedOn, ...(type.class === "licence" ? {seats: row.qty} : {}),
      }, String(order.currency), store),
      order: {poId: ref.id, poNumber: String(order.number), supplierId: String(order.supplierId)},
    }));
  });
  if (items.flat().length > MAX_EQUIPMENT) throw tooMany();
  const prefix = items.flat().length ? String((await settingsOf(home)).tagPrefix) : "";
  const photoPath = await keepPhoto(context, receiptRef.id, null, newId(), data.photo);

  const result = await withPhoto(photoPath, () => home.db.runTransaction(async (transaction) => {
    const [receipt, now] = await transaction.getAll(receiptRef, ref);
    if (receipt.exists) return {already: receipt, order: now.data() as Data};
    const fresh = open(now.data());
    const freshLines = fresh.lines as OrderLine[];
    // Another delivery may have been saved meanwhile.
    checkReceipt(freshLines, data.lines, more);
    const stocked = rows.filter((row) => lines[row.index].kind === "stock");
    const shelfOf = await shelvesFor(transaction, home, store.id, stocked.map((row) => lines[row.index].itemId));
    const plan = await planItems(transaction, context, prefix, items.flat(), "received");
    const next = await nextNumber(transaction, home, "RC");

    const writes = new Writes(home, caller);
    const book = new StockBook(context, writes);
    next.take(writes);
    rows.forEach((row, rowIndex) => {
      const line = lines[row.index];
      if (line.kind !== "stock") return;
      const shelf = shelfOf(book, writes, line.itemId);
      const {qty, unitCost} = toStock(line, row.qty, Number(fresh.rate ?? 1));
      shelf.cost = averageCost(shelf.stock, shelf.cost, qty, unitCost);
      writes.patch(itemRef(home, line.itemId), {costPrice: unitCost});
      book.move(shelf, `po_${receiptRef.id}-${rowIndex}`, qty, "received", {source: String(fresh.number), note: supplierName, batchNo: row.batchNo, expiry: row.expiry, unitCost, refType: "receipt", refId: receiptRef.id});
      if (row.batchNo || row.expiry) shelf.batches = addBatch(shelf.batches, {no: row.batchNo, expiry: row.expiry, qty}, shelf.name);
    });
    book.finish();
    plan.write(writes);

    const tags = new Map(plan.added.map((item) => [item.ciId, item.tag]));
    const document = {
      number: next.number, poId: ref.id, poNumber: fresh.number, supplierId: fresh.supplierId, supplierName, storeId: store.id, storeName: store.name, arrivedOn, note: cleanNote(data.note, 500), photoPath,
      lines: rows.map((row, rowIndex) => {
        const {name, kind, unit, per, perName} = lines[row.index];
        return {
          index: row.index, name, kind, unit, per, perName, qty: row.qty, batchNo: row.batchNo, expiry: row.expiry,
          items: items[rowIndex].map((item) => ({ciId: item.ciId, tag: tags.get(item.ciId) ?? "", name, serial: String(item.fields.serial ?? "")})),
        };
      }),
      by: caller.uid, byName: caller.name,
    };
    writes.set(receiptRef, {...document, at: FieldValue.serverTimestamp()});
    const after = applyReceipt(freshLines, rows);
    writes.patch(ref, {lines: after.lines, status: after.status, ...(after.status === "received" ? {completedOn: arrivedOn} : {}), updatedAt: FieldValue.serverTimestamp()});
    if (after.status === "received") addStats(home, writes, String(fresh.supplierId), deliveryStats(String(fresh.issuedOn), String(fresh.expectedAt ?? ""), arrivedOn));
    writes.flush(transaction);
    return {document, status: after.status};
  }));
  if (result.already) return received(result.already, result.order.status, true);
  const {document, status} = result;
  if (more) await audit(context, "received_more", "order", ref.id, String(document.poNumber), `${document.number}: more than ordered may have arrived for ${document.poNumber}, confirmed by the person who received it`, true);
  if (status !== "received") {
    await fire(context, {when: "delivery_short", id: ref.id, key: receiptRef.id, name: String(document.poNumber), detail: supplierName, path: `orders/${ref.id}`, fields: {storeId: store.id, value: Number(order.total ?? 0)}});
  }
  return {already: false, receiptId: receiptRef.id, number: document.number, status, items: document.lines.flatMap((line) => line.items)};
}

const tooMany = () => new InventoryError("ZINV-RCV-005", "At most {max} pieces of equipment in one delivery. Save it in parts.", "invalid-argument", {max: MAX_EQUIPMENT});

// ------------------------------------------------------------ suppliers

async function saveSupplier(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const fields = checkSupplier(data.supplier, "XAF");
  const ref = supplierRef(home, id(data.supplierId));
  const name = sortName(fields.name);
  const [before, same] = await Promise.all([ref.get(), home.tenant.collection("suppliers").where("sortName", "==", name).limit(2).get()]);
  if (same.docs.some((item) => item.id !== ref.id)) throw new InventoryError("ZINV-SUP-002", "There is already a supplier called “{name}”.", "already-exists", {name: fields.name});
  await ref.set({
    ...fields, sortName: name, updatedAt: FieldValue.serverTimestamp(),
    ...(before.exists ? {} : {stats: {orders: 0, onTime: 0, late: 0, lateDays: 0, leadDays: 0, short: 0}, createdBy: caller.uid, createdAt: FieldValue.serverTimestamp()}),
  }, {merge: true});
  return {supplierId: ref.id};
}

/** A supplier's price for a catalogue item, typed by hand; without a price it is removed. Issued orders update it by themselves. */
async function savePrice(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home} = context;
  const itemId = id(data.itemId);
  const [supplier, item] = await home.db.getAll(supplierRef(home, id(data.supplierId)), itemRef(home, itemId));
  if (!supplier.exists || !item.exists) throw notFound();
  const ref = supplier.ref.collection("prices").doc(itemId);
  if (data.unitPrice === null || data.unitPrice === "") {
    await ref.delete();
    return {ok: true};
  }
  const line = lineItem({itemId, name: "", qty: 0, unitPrice: 0, supplierId: ""}, item.data());
  await ref.set({
    ...priceOf(line), unitPrice: checkPrice(data.unitPrice, line.name), currency: CURRENCIES.includes(data.currency as never) ? data.currency : supplier.get("currency"),
    leadTimeDays: cleanNumber(data.leadTimeDays, "Days to deliver", 0, 365), source: "", updatedAt: FieldValue.serverTimestamp(),
  });
  if (!item.get("usualSupplierId")) await item.ref.update({usualSupplierId: supplier.id});
  return {ok: true};
}

export const PURCHASE_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {
  approvers, saveApprovals, saveRequest, withdrawRequest, decideRequest, createOrders, saveOrder, issueOrder, cancelOrder, closeOrder, receiveOrder, saveSupplier, savePrice,
};
