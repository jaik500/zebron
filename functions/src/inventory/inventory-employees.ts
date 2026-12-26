/* eslint-disable max-len */
/**
 * What employee records do in Assets & Inventory (ZEB-INV-ARC-001, 10.5),
 * called inside the employee functions, so there is no extra function run.
 * Each starts with one read (is the application on?) and never throws: an
 * employment must be able to end even when the inventory cannot be reached.
 */
import {FieldValue} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {organizationManagerUids} from "../push-notifications";
import {Data} from "./inventory-core";
import {dataHome, inventoryHome, keyOf} from "./inventory-store";
import {notifyPeople, organizationLanguage} from "./inventory-notify";

/**
 * Employment ends: lists what the person has to return (and the licence seats
 * to free) in returns/{employeeId}, and tells the managers.
 *
 * @return {Promise<number>} How many items to return (0 when the application is off).
 */
export async function listAssetsToReturn(organizationId: string, employeeId: string, employeeName: string, endDate: number): Promise<number> {
  try {
    const home = await inventoryHome(organizationId);
    if (!home) return 0;
    const [assets, links] = await Promise.all([
      home.tenant.collection("cis").where("assignee.key", "==", keyOf.person(employeeId)).get(),
      home.tenant.collection("relationships").where("toKey", "==", keyOf.person(employeeId)).where("type", "==", "licensed_to").where("active", "==", true).get(),
    ]);
    if (assets.empty && links.empty) return 0;
    const lines = assets.docs.map((item) => ({ciId: item.id, tag: String(item.get("tag") ?? ""), name: String(item.get("name") ?? ""), returnedAt: null, outcome: ""}));
    const count = lines.length + links.size;
    await home.tenant.collection("returns").doc(employeeId).set({
      employeeName, endDate, assets: lines, status: "open",
      licences: links.docs.map((item) => ({relId: item.id, name: String((item.get("from") as Data)?.name ?? ""), freedAt: null})),
      createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    const [managers, language] = await Promise.all([organizationManagerUids(organizationId), organizationLanguage(organizationId)]);
    await notifyPeople(managers, `inventory_returns_${employeeId}`, {
      title: language === "fr" ? `Équipements à rendre : ${employeeName}` : `Equipment to return: ${employeeName}`,
      body: language === "fr" ? `Fin de contrat : ${count} élément(s) à récupérer.` : `Employment ended: ${count} item(s) to take back.`,
      link: `/partner/org/${organizationId}/inventory/returns`,
    });
    return count;
  } catch (error) {
    logger.error("Assets to return could not be listed", {organizationId, employeeId, error});
    return 0;
  }
}

/** Employment restored: the list is no longer needed. */
export async function cancelReturns(organizationId: string, employeeId: string): Promise<void> {
  try {
    const home = await inventoryHome(organizationId);
    if (!home) return;
    const ref = home.tenant.collection("returns").doc(employeeId);
    if ((await ref.get()).get("status") === "open") await ref.update({status: "cancelled", updatedAt: FieldValue.serverTimestamp()});
  } catch (error) {
    logger.error("The return list could not be cancelled", {organizationId, employeeId, error});
  }
}

/** The record was just linked to the person's account: their equipment too, so it shows in My equipment. */
export async function linkEquipmentAccount(organizationId: string, employeeId: string, uid: string): Promise<void> {
  try {
    const home = await inventoryHome(organizationId);
    if (!home) return;
    const assets = await home.tenant.collection("cis").where("assignee.key", "==", keyOf.person(employeeId)).get();
    await Promise.all(assets.docs.filter((item) => !item.get("assignee.userId")).map((item) => item.ref.update({"assignee.userId": uid})));
  } catch (error) {
    logger.error("Equipment could not be linked to the account", {organizationId, employeeId, error});
  }
}

/** The employee record is deleted (5 years after the end): the name and account leave the inventory too (13.2). */
export async function forgetEmployee(organizationId: string, employeeId: string): Promise<void> {
  // Also while the application is off (suspended, or its deletion pending): it may come back.
  const {home} = await dataHome(organizationId);
  const key = keyOf.person(employeeId);
  const former = "Former employee";
  const [assets, links, log, owned] = await Promise.all([
    home.tenant.collection("cis").where("assignee.key", "==", key).get(),
    home.tenant.collection("relationships").where("toKey", "==", key).get(),
    home.tenant.collection("relationshipLog").where("keys", "array-contains", key).get(),
    home.tenant.collection("cis").where("owner.employeeId", "==", employeeId).get(),
  ]);
  const writer = home.db.bulkWriter();
  for (const item of assets.docs) void writer.update(item.ref, {"assignee.name": former, "assignee.userId": null});
  for (const item of owned.docs) void writer.update(item.ref, {owner: null});
  for (const item of links.docs) void writer.update(item.ref, {"to.name": former});
  for (const item of log.docs) void writer.update(item.ref, {toName: former});
  // The history lines of the items this person had name them as well.
  const ciIds = new Set([...assets.docs.map((item) => item.id), ...links.docs.map((item) => String((item.get("from") as Data)?.id ?? ""))].filter(Boolean));
  const names = new Set(links.docs.map((item) => String((item.get("to") as Data)?.name ?? "")).filter(Boolean));
  for (const ciId of ciIds) {
    const events = await home.tenant.collection("cis").doc(ciId).collection("events").where("personal", "==", true).get();
    for (const event of events.docs) {
      const patch: Data = {};
      if (names.has(event.get("from"))) patch.from = former;
      if (names.has(event.get("to"))) patch.to = former;
      if (Object.keys(patch).length) void writer.update(event.ref, patch);
    }
  }
  void writer.delete(home.tenant.collection("returns").doc(employeeId));
  await writer.close();
}
