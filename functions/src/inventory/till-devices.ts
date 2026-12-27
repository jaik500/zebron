/* eslint-disable max-len */
/**
 * Approved tills (ZEB-POS-ARC-001, phase 1). A till sells on the one device a
 * manager approved for it:
 *
 *   stores/{store}/tillDevices/{deviceId}  till, series, allSeries, name,
 *                                          state, approvedBy/ByName/At,
 *                                          lastSeenAt and unsent (the till's)
 *   stores/{store}/registers/{till}        also till, deviceId, deviceName,
 *                                          series: who has the till now
 *   stores/{store}/registers/{series}      till, lastSeq: a name is used once
 *   tenants/{org}.tillCheckOff             stores not checked yet
 *
 *   approveTill, blockTill, acceptSale     managers, administrators, owners
 *   checkTills (on or off for a store)     administrators, owners
 *
 * The rules of the zebron-pos database refuse a sale from any other device.
 */
import {DocumentReference, FieldValue, getFirestore} from "firebase-admin/firestore";
import {Context, audit, id, need, notFound, storeOf} from "./inventory-context";
import {Data, InventoryError, RANK, cleanNote, cleanText} from "./inventory-core";
import {DEVICE_ID, TILL_NAME, devicesChecked, ownSeries, seriesNames, tillErrors} from "./till-core";

/** Series names looked at together. */
const GROUP = 5;
const DIRECTORY_DATABASE = "zebron-pos";

const needTill = (context: Context, rank: number): void => {
  need(context, rank);
  if (!context.pos) throw new InventoryError("ZINV-RFD-003", "Zebron POS is not switched on for this organization.");
};

const deviceIdOf = (value: unknown): string => {
  if (typeof value !== "string" || !DEVICE_ID.test(value)) throw tillErrors.unknown();
  return value;
};

/** Makes a device the one device of a till, for the first time or in place of another. */
async function approveTill(context: Context, data: Data): Promise<Data> {
  needTill(context, RANK.manager);
  const {home, caller} = context;
  const store = await storeOf(home, data.storeId);
  const deviceId = deviceIdOf(data.deviceId);
  const till = cleanText(data.till, 20).toUpperCase();
  if (!TILL_NAME.test(till)) throw tillErrors.name();
  const name = cleanText(data.name, 40);
  if (!name) throw tillErrors.deviceName();
  const usedBefore = data.usedBefore === true;

  const base = home.tenant.collection("stores").doc(store.id);
  const devices = base.collection("tillDevices");
  const registers = base.collection("registers");
  const result = await home.db.runTransaction(async (transaction) => {
    const [device, register] = await transaction.getAll(devices.doc(deviceId), registers.doc(till));
    const now = register.data();
    if (now?.till && now.till !== till) throw tillErrors.series(till, String(now.till));
    const otherId = now?.deviceId && now.deviceId !== deviceId ? String(now.deviceId) : "";
    const other = otherId ? await transaction.get(devices.doc(otherId)) : null;
    const replaces = other?.get("state") === "active" && other.get("till") === till;
    if (replaces && data.move !== true) throw tillErrors.taken(String(other?.get("name") ?? ""));

    let series = ownSeries(till, now, device.data(), usedBefore);
    const isNew = !series;
    for (let from = 1; !series; from += GROUP) {
      const names = seriesNames(till, from, GROUP);
      const used = await transaction.getAll(...names.map((entry) => registers.doc(entry)));
      series = names.find((_, index) => !used[index].exists) ?? null;
    }
    const oldTill = device.get("state") === "active" && device.get("till") !== till ? String(device.get("till")) : "";

    const time = FieldValue.serverTimestamp();
    if (replaces && other) transaction.update(other.ref, {state: "replaced", stoppedBy: caller.uid, stoppedByName: caller.name, stoppedAt: time});
    // The till this device had before is free again.
    if (oldTill) transaction.update(registers.doc(oldTill), {deviceId: "", deviceName: ""});
    transaction.set(devices.doc(deviceId), {
      till, series, allSeries: {...(device.get("allSeries") as Data | undefined), [till]: series}, name, state: "active",
      approvedBy: caller.uid, approvedByName: caller.name, approvedAt: time, lastSeenAt: time,
      unsent: Number.isInteger(data.unsent) && Number(data.unsent) >= 0 ? data.unsent : 0,
    });
    if (isNew) transaction.set(registers.doc(series), {till, lastSeq: 0});
    transaction.set(registers.doc(till), {till, series, deviceId, deviceName: name, ...(typeof now?.lastSeq === "number" ? {} : {lastSeq: 0})}, {merge: true});
    return {series, replaced: replaces ? String(other?.get("name") ?? "") : ""};
  });
  await audit(context, result.replaced ? "moved" : "approved", "till", `${store.id}_${till}`, `${store.name}, ${till}`,
    result.replaced ? `Till ${till} (${store.name}) moved from “${result.replaced}” to “${name}”, receipts ${result.series}` :
      `Device “${name}” approved as till ${till} (${store.name}), receipts ${result.series}`, true);
  return {till, series: result.series};
}

/** A lost or stolen device: it stops selling the next time it has internet. Its till can be given to another. */
async function blockTill(context: Context, data: Data): Promise<Data> {
  needTill(context, RANK.manager);
  const {home, caller} = context;
  const store = await storeOf(home, data.storeId);
  const ref = home.tenant.collection("stores").doc(store.id).collection("tillDevices").doc(deviceIdOf(data.deviceId));
  const device = await home.db.runTransaction(async (transaction) => {
    const found = (await transaction.get(ref)).data();
    if (!found) throw tillErrors.unknown();
    if (found.state !== "blocked") {
      transaction.update(ref, {state: "blocked", stoppedBy: caller.uid, stoppedByName: caller.name, stoppedAt: FieldValue.serverTimestamp()});
    }
    return found;
  });
  if (device.state !== "blocked") {
    await audit(context, "blocked", "till", `${store.id}_${device.till}`, `${store.name}, ${device.till}`, `Device “${device.name}” of till ${device.till} (${store.name}) blocked`, true);
  }
  return {};
}

/** A manager looked at a late sale. The sale itself does not change. */
async function acceptSale(context: Context, data: Data): Promise<Data> {
  needTill(context, RANK.manager);
  const {home, caller} = context;
  const store = await storeOf(home, data.storeId);
  const ref = home.tenant.collection("stores").doc(store.id).collection("sales").doc(id(data.saleId));
  const note = cleanNote(data.note, 200);
  const sale = await home.db.runTransaction(async (transaction) => {
    const found = (await transaction.get(ref)).data();
    if (!found) throw notFound();
    if (found.review !== true) throw tillErrors.reviewed();
    transaction.update(ref, {review: false, reviewed: {by: caller.uid, byName: caller.name, at: FieldValue.serverTimestamp(), note}});
    return found;
  });
  await audit(context, "accepted", "sale", ref.id, String(sale.receiptNo), `Late sale ${sale.receiptNo} accepted${note ? `: ${note}` : ""}`, true);
  return {};
}

/** Starts or stops checking the devices of one store. Stopped, it sells as before devices were approved. */
async function checkTills(context: Context, data: Data): Promise<Data> {
  needTill(context, RANK.admin);
  const {home} = context;
  const store = await storeOf(home, data.storeId);
  const on = data.on === true;
  if (on) {
    const approved = await home.tenant.collection("stores").doc(store.id).collection("tillDevices").where("state", "==", "active").limit(1).get();
    if (approved.empty) throw tillErrors.none();
  }
  if (devicesChecked(context.tillCheckOff, store.id) === on) return {on};
  const tenants = [home.tenant];
  const directory = getFirestore(DIRECTORY_DATABASE).doc(home.tenant.path);
  if (home.db !== directory.firestore) tenants.push(directory as DocumentReference);
  // The first store checked: the others stay as they are, each until its own turn.
  const others = Array.isArray(context.tillCheckOff) ? null :
    (await home.tenant.collection("stores").select().get()).docs.map((entry) => entry.id).filter((entry) => entry !== store.id);
  for (const tenant of tenants) {
    await tenant.update({tillCheckOff: others ?? (on ? FieldValue.arrayRemove(store.id) : FieldValue.arrayUnion(store.id))});
  }
  await audit(context, on ? "check_on" : "check_off", "till", store.id, store.name, `Checking the devices of the tills switched ${on ? "on" : "off"} (${store.name})`, true);
  return {on};
}

/**
 * Refuses money given back anywhere but on the till whose drawer it leaves.
 *
 * @param {Context} context Who acts.
 * @param {string} storeId The store.
 * @param {Data} data deviceId and register, as the till sent them.
 */
export async function needApprovedDevice(context: Context, storeId: string, data: Data): Promise<void> {
  if (!devicesChecked(context.tillCheckOff, storeId)) return;
  const deviceId = typeof data.deviceId === "string" && DEVICE_ID.test(data.deviceId) ? data.deviceId : "";
  const device = deviceId ? await context.home.tenant.collection("stores").doc(storeId).collection("tillDevices").doc(deviceId).get() : null;
  if (device?.get("state") !== "active" || device.get("till") !== data.register) throw tillErrors.notTill();
}

export const DEVICE_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {approveTill, blockTill, acceptSale, checkTills};
