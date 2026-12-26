/* eslint-disable max-len */
/**
 * The morning job: what is due (inventory-reminders.ts) and the summary of
 * stock (ZEB-INV-ARC-001, section 12.2): one document
 * per location, tenants/{organization}/summaries/{location}, so opening the
 * Stock page does not read every product. A location without movements since
 * its last summary, and with nothing coming up for expiry, costs two reads.
 */
import "../firebase-admin";

import {FieldValue, QueryDocumentSnapshot, Timestamp, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {ApplicationAccess, accessOf} from "../application-access-core";
import {isApplicationDatabase} from "../organization-data-home";
import {dueEvents, runRules} from "./inventory-automation";
import {Context, need, storeOf} from "./inventory-context";
import {Data, InventoryError, RANK} from "./inventory-core";
import {Known, REMINDER_ACTIONS, remindOrganization} from "./inventory-reminders";
import {morningSales} from "./inventory-sales";
import {Home, millis, today} from "./inventory-store";
import {signalData, signalRef} from "./inventory-stock";
import {VALUE_ACTIONS, writeFigures} from "./inventory-value";
import {EXPIRY_DAYS, addDays, allocate, expiring, isLow, readBatches, round3} from "./stock-core";

const MAX_LISTED = 100;
/** A manager can ask for fresh figures this often. */
const REFRESH_MS = 60_000;

/** Reads a location's products once, writes its summary and puts wrong low-stock signals right. */
export async function summarize(home: Home, storeId: string, storeName: string): Promise<Data> {
  const day = today();
  const [products, open] = await Promise.all([
    home.tenant.collection("stores").doc(storeId).collection("products").select("name", "unit", "stock", "lowStock", "cost", "batches", "active", "itemId", "category").get(),
    home.tenant.collection("signals").where("storeId", "==", storeId).where("open", "==", true).get(),
  ]);
  const signals = new Set(open.docs.map((item) => String(item.get("productId"))));
  const lines: {productId: string; name: string; unit: string; no: string; expiry: string; qty: number}[] = [];
  let [items, value, low, negative, unlinked, uncosted] = [0, 0, 0, 0, 0, 0];
  const categories = new Set<string>();
  let nextExpiry = "";
  const wrong: {product: QueryDocumentSnapshot; open: boolean}[] = [];
  for (const product of products.docs) {
    const stock = round3(Number(product.get("stock") ?? 0));
    const min = Number(product.get("lowStock") ?? 0);
    const used = product.get("active") === true || stock !== 0;
    if (!used) continue;
    items++;
    if (product.get("category")) categories.add(String(product.get("category")));
    if (typeof product.get("cost") === "number") value += Math.max(0, stock) * product.get("cost");
    else if (stock > 0) uncosted++;
    if (stock < 0) negative++;
    if (!product.get("itemId")) unlinked++;
    const isNowLow = isLow(stock, min);
    if (isNowLow) low++;
    if (isNowLow !== signals.has(product.id)) wrong.push({product, open: isNowLow});
    const batches = readBatches(product.get("batches"));
    for (const batch of expiring(batches, stock, day)) lines.push({productId: product.id, name: String(product.get("name")), unit: String(product.get("unit") ?? "unit"), ...batch});
    for (const batch of allocate(batches, stock)) {
      if (batch.expiry > addDays(day, EXPIRY_DAYS) && (!nextExpiry || batch.expiry < nextExpiry)) nextExpiry = batch.expiry;
    }
  }
  lines.sort((a, b) => a.expiry.localeCompare(b.expiry));
  for (let start = 0; start < wrong.length; start += 400) {
    const batch = home.db.batch();
    for (const {product, open: isOpen} of wrong.slice(start, start + 400)) {
      batch.set(signalRef(home, storeId, product.id), signalData({storeId, productId: product.id, name: String(product.get("name"))}, round3(Number(product.get("stock") ?? 0)), Number(product.get("lowStock") ?? 0), isOpen, "daily"));
    }
    await batch.commit();
  }
  const summary = {
    storeId, storeName, day, items, value: Math.round(value), low, negative, unlinked, uncosted, expiringCount: lines.length,
    categories: [...categories].sort().slice(0, 100),
    expired: lines.filter((line) => line.expiry < day).length, expiring: lines.slice(0, MAX_LISTED),
    // The next date that changes the expiring list without any movement.
    nextExpiry: nextExpiry ? addDays(nextExpiry, -EXPIRY_DAYS) : "",
  };
  await home.tenant.collection("summaries").doc(storeId).set({...summary, at: FieldValue.serverTimestamp()});
  return summary;
}

/** Whether a location needs a new summary: something moved, or a batch comes within the expiry window. */
async function isStale(home: Home, storeId: string, before: Data | undefined): Promise<boolean> {
  if (!before || !(before.at instanceof Timestamp)) return true;
  if (Number(before.expiringCount) > 0 || (before.nextExpiry && String(before.nextExpiry) <= today())) return true;
  const moved = await home.tenant.collection("stores").doc(storeId).collection("stockMovements").where("at", ">", before.at).limit(1).get();
  return !moved.empty;
}

/** Every location of one organization. Returns how many were summarized, and what was read, for the reminders. */
export async function refreshOrganization(home: Home): Promise<{done: number; known: Known}> {
  const [stores, summaries] = await Promise.all([home.tenant.collection("stores").select("name", "nextVerifyAt").get(), home.tenant.collection("summaries").get()]);
  const before = new Map(summaries.docs.map((item) => [item.id, item.data() as Data]));
  let done = 0;
  for (const store of stores.docs) {
    if (!await isStale(home, store.id, before.get(store.id))) continue;
    before.set(store.id, await summarize(home, store.id, String(store.get("name") ?? "")));
    done++;
  }
  return {done, known: {stores: stores.docs.map((item) => ({...item.data(), id: item.id})), summaries: [...before.values()]}};
}

/** "Refresh" on the Stock page: this location's figures now. */
async function refreshSummary(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const store = await storeOf(context.home, data.storeId);
  const before = await context.home.tenant.collection("summaries").doc(store.id).get();
  if (Date.now() - (millis(before.get("at")) ?? 0) < REFRESH_MS) {
    throw new InventoryError("ZINV-STK-015", "These figures were made less than a minute ago.");
  }
  return summarize(context.home, store.id, store.name);
}

export const DAILY_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {refreshSummary, ...REMINDER_ACTIONS, ...VALUE_ACTIONS};

/** One organization's morning: its stock summaries, then what is due. */
export async function morning(home: Home, access: ApplicationAccess): Promise<{locations: number; fresh: number}> {
  const {done, known} = await refreshOrganization(home);
  const {fresh, due} = await remindOrganization(home, access, known);
  await runRules(home, access, await dueEvents(home, fresh));
  await writeFigures(home, known.summaries, due);
  return {locations: done, fresh: fresh.length};
}

/** 06:00 in Cameroon: every organization with Assets & Inventory, then the sales figures of every one with Zebron POS. */
export const refreshInventorySummaries = onSchedule({region: "us-central1", schedule: "0 6 * * *", timeZone: "Africa/Douala", memory: "512MiB", timeoutSeconds: 540, maxInstances: 1}, async () => {
  const tenants = getFirestore("zebron-pos").collection("tenants");
  const homeOf = (tenant: QueryDocumentSnapshot): Home => {
    const databaseId = tenant.get("dataHome");
    const db = getFirestore(isApplicationDatabase("pos", databaseId) ? databaseId : "zebron-pos");
    return {organizationId: tenant.id, db, tenant: db.doc(`tenants/${tenant.id}`), organizationName: String(tenant.get("name") ?? "")};
  };
  for (const tenant of (await tenants.where("inventory", "==", true).get()).docs) {
    try {
      const done = await morning(homeOf(tenant), accessOf("assets-inventory", tenant.get("access")?.["assets-inventory"]));
      logger.info("Stock summaries refreshed", {organizationId: tenant.id, ...done});
    } catch (error) {
      logger.error("Stock summaries failed", {organizationId: tenant.id, error});
    }
  }
  for (const tenant of (await tenants.where("active", "==", true).get()).docs) {
    try {
      logger.info("Sales figures counted", {organizationId: tenant.id, ...await morningSales(homeOf(tenant), tenant.get("inventory") === true)});
    } catch (error) {
      logger.error("Sales figures failed", {organizationId: tenant.id, error});
    }
  }
});
