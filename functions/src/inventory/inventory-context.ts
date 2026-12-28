/* eslint-disable max-len */
/** What every action of inventoryAction shares: who calls, on which data home, and the usual refusals. */
import {randomUUID} from "crypto";
import {HttpsError} from "firebase-functions/v2/https";
import {ApplicationAccess} from "../application-access-core";
import {OrganizationCaller, recordOrganizationEvent} from "../organization-caller";
import {Data, InventoryError, refuseRank} from "./inventory-core";
import {Home} from "./inventory-store";

export const ID = /^[A-Za-z0-9_-]{1,128}$/;

export interface Context {
  home: Home;
  caller: OrganizationCaller;
  /** Their role's rank, lowered by the organization's own access levels. */
  rank: number;
  /** The same for retiring, disposing and losing. */
  deletingRank: number;
  /** The levels in force, to know who else may act. */
  access: ApplicationAccess;
  /** Zebron POS is switched on for the organization. */
  pos: boolean;
  /** Assets & Inventory is switched on (a till may use a few actions without it). */
  inventory: boolean;
  /** tenants/{id}.tillCheckOff: the stores whose tills are not checked; missing: none is (till-devices.ts). */
  tillCheckOff?: unknown;
}

export const notFound = () => new InventoryError("ZINV-AST-005", "This item no longer exists. Reload the page.", "not-found");
export const need = (context: Context, rank: number) => {
  if (context.rank < rank) throw refuseRank(rank);
};
export const id = (value: unknown): string => {
  if (typeof value !== "string" || !ID.test(value)) throw notFound();
  return value;
};
/** A refusal as the app receives it: the sentence with its error ID, and its parts to translate. */
export const asHttpsError = (error: unknown): unknown => (error instanceof InventoryError ?
  new HttpsError(error.code, `${error.message} (${error.id})`, {id: error.id, template: error.template, params: error.params}) : error);
export const newId = () => randomUUID().replace(/-/g, "").slice(0, 20);

export function audit(context: Context, action: string, entity: string, entityId: string, label: string, summary: string, notice = false): Promise<void> {
  return recordOrganizationEvent(context.home.organizationId, context.caller, {
    id: `inventory_${entity}_${entityId}_${action}_${Date.now()}`.slice(0, 400),
    action, entityType: `inventory_${entity}`, entityId, entityPath: `tenants/${context.home.organizationId}/${entity}/${entityId}`,
    entityLabel: label, summary, severity: notice ? "notice" : "info",
  }).catch(() => undefined);
}

export async function settingsOf(home: Home): Promise<Data> {
  const settings = await home.tenant.collection("settings").doc("inventory").get();
  if (!settings.exists) throw new InventoryError("ZINV-ACC-004", "Set up Assets & Inventory first: an administrator opens it and chooses Set up.");
  return settings.data() ?? {};
}

export async function storeOf(home: Home, storeId: unknown): Promise<{id: string; name: string; kind: string}> {
  const store = typeof storeId === "string" && ID.test(storeId) ? await home.tenant.collection("stores").doc(storeId).get() : null;
  if (!store?.exists) throw new InventoryError("ZINV-AST-006", "Choose a location.", "invalid-argument");
  return {id: store.id, name: String(store.get("name") ?? ""), kind: String(store.get("kind") ?? "store")};
}
