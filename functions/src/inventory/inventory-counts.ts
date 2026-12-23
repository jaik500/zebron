/* eslint-disable max-len */
/**
 * Stock counts and verification by scan (ZEB-INV-ARC-001, sections 8.6 and
 * 11.4). Phones write what they counted straight to counts/{id}/pages (so it
 * works without a connection); everything else happens here.
 *
 * What was expected is worked out from the ledger, for the moment each
 * product was counted: the stock now, without what happened since. The shop
 * can therefore sell during a count, and tills that were offline only have
 * to be online again before the count is approved.
 */
import {DocumentSnapshot, FieldValue, Timestamp, Transaction} from "firebase-admin/firestore";
import {Context, ID, audit, id, need, notFound, settingsOf, storeOf} from "./inventory-context";
import {Data, InventoryError, RANK, cleanNote, cleanTag, cleanText, validTag} from "./inventory-core";
import {addMonths} from "./care-core";
import {fire} from "./inventory-automation";
import {Home, Writes, millis, today} from "./inventory-store";
import {StockBook, movementRef, productRef} from "./inventory-stock";
import {COUNT_TYPES, CountDifference, CountPage, ExpectedAsset, Happened, countDifferences, happenedAt, mergeCount, round3, verifyResult} from "./stock-core";

const countRef = (home: Home, countId: string) => home.tenant.collection("counts").doc(countId);
/** Equipment that should be at its location; an item in repair is away. */
const EXPECTED_STATUSES = ["in_stock", "assigned", "returned"];
const MAX_EXPECTED = 2000;
/** Lines kept in the result a manager reads; the approval always works on all of them. */
const MAX_RESULT_LINES = 1000;
const MAX_UNCOUNTED = 300;
const OPEN = ["open", "recount"];

const closed = () => new InventoryError("ZINV-CNT-001", "This count is closed. Reload the page.");

async function readCount(home: Home, countId: string, transaction?: Transaction): Promise<DocumentSnapshot> {
  const count = await (transaction ? transaction.get(countRef(home, countId)) : countRef(home, countId).get());
  if (!count.exists) throw notFound();
  return count;
}

async function createCount(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const type = COUNT_TYPES.find((entry) => entry === data.type);
  if (!type) throw new InventoryError("ZINV-CNT-003", "Choose what to count.", "invalid-argument");
  const category = type === "cycle" ? cleanText(data.category, 60) : "";
  const productIds = type === "cycle" && !category ? [...new Set((Array.isArray(data.productIds) ? data.productIds : []).map(id))].slice(0, 500) : [];
  if (type === "cycle" && !category && !productIds.length) throw new InventoryError("ZINV-CNT-003", "Choose what to count.", "invalid-argument");
  const [store] = await Promise.all([storeOf(home, data.storeId), settingsOf(home)]);
  const countId = id(data.requestId);
  const number = await home.db.runTransaction(async (transaction) => {
    const counterRef = home.tenant.collection("counters").doc("counts");
    const [existing, counter] = await transaction.getAll(countRef(home, countId), counterRef);
    if (existing.exists) return String(existing.get("number"));
    const next = Number(counter.get("next") ?? 1);
    const name = `CN-${String(next).padStart(4, "0")}`;
    transaction.set(counterRef, {next: next + 1}, {merge: true});
    transaction.set(countRef(home, countId), {
      number: name, type, status: "open", storeId: store.id, storeName: store.name, category, productIds, blind: type !== "verify" && data.blind === true,
      note: cleanNote(data.note, 300), recount: {}, summary: null, createdBy: caller.uid, createdByName: caller.name, createdAt: FieldValue.serverTimestamp(),
      submittedByName: "", submittedAt: null, approvedByName: "", approvedAt: null, updatedAt: FieldValue.serverTimestamp(),
    });
    return name;
  });
  return {countId, number};
}

async function expectedAssets(home: Home, storeId: string): Promise<ExpectedAsset[]> {
  const found = await home.tenant.collection("cis").where("storeId", "==", storeId).where("class", "==", "equipment").where("status", "in", EXPECTED_STATUSES)
    .select("tag", "name").limit(MAX_EXPECTED).get();
  return found.docs.filter((item) => item.get("tag")).map((item) => ({ciId: item.id, tag: String(item.get("tag")), name: String(item.get("name"))}));
}

/** What a phone keeps to verify a location without a connection: tags and names, never who has an item. */
async function verifyPack(context: Context, data: Data): Promise<Data> {
  need(context, RANK.staff);
  const count = await readCount(context.home, id(data.countId));
  if (count.get("type") !== "verify") throw notFound();
  return {assets: (await expectedAssets(context.home, String(count.get("storeId")))).map(({tag, name}) => ({tag, name}))};
}

/** The phone's clock against the server's, so counted lines carry the right time. */
async function clock(context: Context): Promise<Data> {
  need(context, RANK.staff);
  return {now: Date.now()};
}

async function pagesOf(count: DocumentSnapshot, transaction?: Transaction): Promise<CountPage[]> {
  const pages = count.ref.collection("pages");
  const found = await (transaction ? transaction.get(pages) : pages.get());
  return found.docs.map((page) => ({device: String(page.get("device") ?? page.id), byName: String(page.get("byName") ?? ""), lines: (page.get("lines") ?? []) as Data[]}));
}

interface Reckoned { lines: CountDifference[]; uncounted: {productId: string; name: string; stock: number}[]; total: number; products: Map<string, Data>; at: number }

/** Works out every difference from the ledger, all read at one moment. */
function reckon(home: Home, countId: string): Promise<Reckoned> {
  return home.db.runTransaction(async (transaction) => {
    const count = await readCount(home, countId, transaction);
    const store = home.tenant.collection("stores").doc(String(count.get("storeId")));
    const pages = await pagesOf(count, transaction);
    const now = Date.now();
    const merged = mergeCount(pages, (count.get("recount") ?? {}) as Record<string, number>, now);
    const all = store.collection("products").select("name", "unit", "stock", "active", "cost", "lastCountAt", "category");
    const listed = (count.get("productIds") ?? []) as string[];
    const wanted = [...new Set([...listed, ...merged.map((line) => line.productId)])].filter((productId) => ID.test(productId));
    const products = new Map<string, Data>();
    if (listed.length) {
      for (const product of await transaction.getAll(...wanted.map((productId) => store.collection("products").doc(productId)))) {
        if (product.exists) products.set(product.id, product.data() ?? {});
      }
    } else {
      const category = String(count.get("category") ?? "");
      for (const product of (await transaction.get(category ? all.where("category", "==", category) : all)).docs) products.set(product.id, product.data());
      const others = wanted.filter((productId) => !products.has(productId));
      if (others.length) {
        for (const product of await transaction.getAll(...others.map((productId) => store.collection("products").doc(productId)))) {
          if (product.exists) products.set(product.id, product.data() ?? {});
        }
      }
    }
    let movements: Happened[] = [];
    if (merged.length) {
      // Late sales of offline tills reach the server after they happened, never before: this finds them all.
      const since = Timestamp.fromMillis(Math.min(...merged.map((line) => line.at)));
      const found = await transaction.get(store.collection("stockMovements").where("at", ">", since).select("productId", "change", "at", "soldAt", "countedAt"));
      movements = found.docs.map((item) => ({
        productId: String(item.get("productId")), change: Number(item.get("change")),
        at: happenedAt({at: millis(item.get("at")) ?? now, soldAt: millis(item.get("soldAt")), countedAt: millis(item.get("countedAt"))}),
      }));
    }
    const byProduct = new Map<string, Happened[]>();
    for (const movement of movements) byProduct.set(movement.productId, [...byProduct.get(movement.productId) ?? [], movement]);
    const stock = new Map([...products].map(([productId, product]) => [productId, Number(product.stock ?? 0)]));
    const lastCount = new Map([...products].map(([productId, product]) => [productId, millis(product.lastCountAt) ?? 0]));
    const lines = merged.flatMap((line) => countDifferences([line], stock, byProduct.get(line.productId) ?? [], lastCount));
    const counted = new Set(merged.map((line) => line.productId));
    const uncounted = [...products].filter(([productId, product]) => !counted.has(productId) && (product.active === true || Number(product.stock) !== 0))
      .map(([productId, product]) => ({productId, name: String(product.name), stock: round3(Number(product.stock ?? 0))}));
    return {lines, uncounted, total: merged.length, products, at: now};
  }, {readOnly: true});
}

/** Writes the result a manager reads; returns its summary. */
async function saveResult(home: Home, countId: string, result: Reckoned): Promise<Data> {
  const valueOf = (line: CountDifference) => line.diff * Number(result.products.get(line.productId)?.cost ?? 0);
  const shown = result.lines.filter((line) => line.diff !== 0 || line.people.length > 1)
    .sort((a, b) => Math.abs(valueOf(b)) - Math.abs(valueOf(a)) || Math.abs(b.diff) - Math.abs(a.diff));
  const summary = {
    counted: result.total, differences: result.lines.filter((line) => line.diff !== 0).length, uncounted: result.uncounted.length,
    value: Math.round(result.lines.reduce((sum, line) => sum + valueOf(line), 0)),
  };
  await countRef(home, countId).collection("results").doc("latest").set({
    at: Timestamp.fromMillis(result.at), summary,
    lines: shown.slice(0, MAX_RESULT_LINES).map((line) => ({
      productId: line.productId, name: String(result.products.get(line.productId)?.name ?? ""), unit: String(result.products.get(line.productId)?.unit ?? "unit"),
      counted: line.counted, expected: line.expected, diff: line.diff, value: Math.round(valueOf(line)), people: line.people, countedAt: line.at,
    })),
    uncounted: result.uncounted.sort((a, b) => a.name.localeCompare(b.name)).slice(0, MAX_UNCOUNTED),
  });
  return summary;
}

/** Compares what was scanned at a location with what should be there. */
async function finishVerification(context: Context, count: DocumentSnapshot): Promise<Data> {
  const {home, caller} = context;
  const storeId = String(count.get("storeId"));
  const storeName = String(count.get("storeName"));
  const tags = [...new Set((await pagesOf(count)).flatMap((page) => page.lines.map((line) => cleanTag(line.tag))))].filter(validTag).slice(0, MAX_EXPECTED);
  const result = verifyResult(await expectedAssets(home, storeId), tags);
  const elsewhere: Data[] = [];
  const unknown: string[] = [];
  for (let start = 0; start < result.others.length; start += 100) {
    const found = await home.db.getAll(...result.others.slice(start, start + 100).map((tag) => home.tenant.collection("tags").doc(tag)));
    const known = found.filter((tag) => ID.test(String(tag.get("ciId") ?? "")));
    unknown.push(...found.filter((tag) => !known.includes(tag)).map((tag) => tag.id));
    const assets = known.length ? await home.db.getAll(...known.map((tag) => home.tenant.collection("cis").doc(String(tag.get("ciId"))))) : [];
    for (const asset of assets) {
      if (asset.exists) elsewhere.push({ciId: asset.id, tag: asset.get("tag"), name: asset.get("name"), status: asset.get("status"), storeName: asset.get("storeName") ?? ""});
    }
  }
  const seen = {at: FieldValue.serverTimestamp(), by: caller.uid, byName: caller.name, storeId, storeName, action: "verified"};
  for (let start = 0; start < result.found.length; start += 200) {
    const batch = home.db.batch();
    for (const item of result.found.slice(start, start + 200)) {
      const ref = home.tenant.collection("cis").doc(item.ciId);
      batch.update(ref, {lastSeen: seen});
      // One line in the history per verification, also when it is sent twice.
      batch.set(ref.collection("events").doc(`v_${count.id}`), {
        type: "verified", from: "", to: storeName, note: String(count.get("number")), photoPath: "", cost: null, personal: false,
        by: caller.uid, byName: caller.name, at: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
  }
  const summary = {found: result.found.length, missing: result.missing.length, elsewhere: elsewhere.length, unknown: unknown.length};
  // The next one, when the location is verified every few months.
  const place = home.tenant.collection("stores").doc(storeId);
  const every = (await place.get()).get("verifyEveryMonths");
  await place.update({lastVerifiedAt: today(), ...(typeof every === "number" ? {nextVerifyAt: addMonths(today(), every)} : {})});
  await count.ref.collection("results").doc("latest").set({
    at: FieldValue.serverTimestamp(), summary, missing: result.missing, elsewhere, unknownTags: unknown,
  });
  return summary;
}

/**
 * Finish: refused while the phone still has lines that did not reach the
 * server (`device` and `lines`: what the phone says it counted).
 */
async function submitCount(context: Context, data: Data): Promise<Data> {
  need(context, RANK.staff);
  const {home, caller} = context;
  const countId = id(data.countId);
  const count = await readCount(home, countId);
  const status = String(count.get("status"));
  if (status !== "submitted" && !OPEN.includes(status)) throw closed();
  const pages = await pagesOf(count);
  const device = cleanText(data.device, 200);
  const arrived = pages.filter((page) => page.device === device).reduce((sum, page) => sum + page.lines.length, 0);
  if (arrived < Number(data.lines ?? 0)) throw new InventoryError("ZINV-CNT-002", "Some counted lines are still on this phone. Connect to the internet and try again.");
  if (!pages.some((page) => page.lines.length)) throw new InventoryError("ZINV-CNT-004", "Nothing was counted yet.");
  // Closed first, so no line arrives between the reckoning and the result.
  await home.db.runTransaction(async (transaction) => {
    const fresh = await readCount(home, countId, transaction);
    if (!OPEN.includes(String(fresh.get("status")))) return;
    transaction.update(fresh.ref, {
      status: "submitted", submittedBy: caller.uid, submittedByName: caller.name, submittedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
  });
  const summary = count.get("type") === "verify" ? await finishVerification(context, count) : await saveResult(home, countId, await reckon(home, countId));
  await count.ref.update({summary, updatedAt: FieldValue.serverTimestamp()});
  await fire(context, {when: "count_submitted", id: countId, key: `${countId}_${Date.now()}`, name: String(count.get("number")), detail: String(count.get("storeName") ?? ""), path: `counts/${countId}`, fields: {storeId: String(count.get("storeId") ?? "")}});
  return {summary: context.rank >= RANK.manager ? summary : null};
}

/** Reckons again (a till came back online), or sends some products back to be counted again. */
async function reviewCount(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home} = context;
  const countId = id(data.countId);
  const again = [...new Set((Array.isArray(data.productIds) ? data.productIds : []).map(id))].slice(0, 500);
  const count = await readCount(home, countId);
  if (count.get("status") !== "submitted" || count.get("type") === "verify") throw closed();
  if (again.length || data.reopen === true) {
    const now = Date.now();
    await count.ref.update({
      status: "recount", updatedAt: FieldValue.serverTimestamp(),
      recount: {...(count.get("recount") ?? {}) as Data, ...Object.fromEntries(again.map((productId) => [productId, now]))},
    });
    return {status: "recount"};
  }
  const summary = await saveResult(home, countId, await reckon(home, countId));
  await count.ref.update({summary, updatedAt: FieldValue.serverTimestamp()});
  return {status: "submitted", summary};
}

/**
 * Corrects the stock by each difference (never sets it), so sales made since
 * stay right. Every correction has an ID made from the count and the product:
 * an approval that stopped half-way is finished by approving again.
 */
async function approveCount(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const countId = id(data.countId);
  const count = await home.db.runTransaction(async (transaction) => {
    const fresh = await readCount(home, countId, transaction);
    if (!["submitted", "approving"].includes(String(fresh.get("status")))) throw closed();
    if (fresh.get("type") !== "verify") transaction.update(fresh.ref, {status: "approving", updatedAt: FieldValue.serverTimestamp()});
    return fresh;
  });
  const storeId = String(count.get("storeId"));
  const storeName = String(count.get("storeName"));
  let summary = count.get("summary") as Data;
  if (count.get("type") !== "verify") {
    const skip = new Set((Array.isArray(data.skip) ? data.skip : []).map(String));
    const result = await reckon(home, countId);
    summary = {...await saveResult(home, countId, result), skipped: skip.size};
    const changes = result.lines.filter((line) => line.diff !== 0 && !skip.has(line.productId));
    for (let start = 0; start < changes.length; start += 100) {
      const part = changes.slice(start, start + 100);
      await home.db.runTransaction(async (transaction) => {
        const products = await transaction.getAll(...part.map((line) => productRef(home, storeId, line.productId)));
        const done = await transaction.getAll(...part.map((line) => movementRef(home, storeId, `n_${countId}-${line.productId}`)));
        const writes = new Writes(home, caller);
        const book = new StockBook(context, writes);
        part.forEach((line, index) => {
          if (!products[index].exists || done[index].exists) return;
          const shelf = book.open(storeId, products[index].ref, products[index].data() ?? {});
          const countedAt = Timestamp.fromMillis(line.at);
          shelf.extra.lastCountAt = countedAt;
          book.move(shelf, `n_${countId}-${line.productId}`, line.diff, "counted", {countedAt, source: count.get("number"), note: line.people.map((person) => person.name).join(", ").slice(0, 200)});
        });
        book.finish();
        writes.flush(transaction);
      });
    }
  }
  await count.ref.update({
    status: "approved", summary, approvedBy: caller.uid, approvedByName: caller.name, approvedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
  await audit(context, "approved", "count", countId, String(count.get("number")), `Count ${count.get("number")} of ${storeName} approved`);
  return {summary};
}

async function cancelCount(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  await home.db.runTransaction(async (transaction) => {
    const count = await readCount(home, id(data.countId), transaction);
    if (![...OPEN, "submitted"].includes(String(count.get("status")))) throw closed();
    transaction.update(count.ref, {status: "cancelled", cancelledBy: caller.uid, cancelledByName: caller.name, updatedAt: FieldValue.serverTimestamp()});
  });
  return {ok: true};
}

export const COUNT_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {
  createCount, verifyPack, clock, submitCount, reviewCount, approveCount, cancelCount,
};
