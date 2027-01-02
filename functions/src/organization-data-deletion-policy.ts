/* eslint-disable max-len */
/**
 * Rules for deleting an organization's application data (phase 4 of
 * docs/DATA-TENANCY-PLAN.md). Pure functions, tested in
 * tests/unit/organization-data-deletion.test.ts; the callable and the daily
 * job are in organization-data-deletion.ts.
 *
 * organizations/{id}/dataDeletions/{application} (application: "pos" or
 * "assets-inventory"):
 *   scheduled  an owner asked; the application is switched off at once and
 *              the data is kept DELETION_WAIT_DAYS (export it, or cancel)
 *   running    the daily job is deleting it
 *   deleted    done (the record stays as proof)
 *   cancelled  an owner cancelled before the date
 *   failed     the job stopped part way; it tries again the next day
 */

export const DELETION_WAIT_DAYS = 30;

/** The applications whose data can be exported and deleted, with their names in messages and the audit log. */
export const DATA_APPLICATIONS = {
  "pos": {name: "Zebron POS", off: "the POS is switched off"},
  "assets-inventory": {name: "Zebron Assets & Inventory", off: "the application is switched off"},
} as const;

export type DataApplicationId = keyof typeof DATA_APPLICATIONS;

/** Whether a value names one of these applications. */
export const isDataApplication = (value: unknown): value is DataApplicationId =>
  typeof value === "string" && Object.prototype.hasOwnProperty.call(DATA_APPLICATIONS, value);

/** What the till keeps under each store (the zebron-pos repository). */
const POS_STORE_COLLECTIONS = ["products", "sales", "stockMovements", "registers", "tillDevices", "tillEvents", "dayCloses", "refunds", "settings", "salesFigures", "salesMonths", "salesDays",
  // Online orders (shop-orders/shop-store.ts).
  "online", "shopOrders"];
/** The ones Zebron Assets & Inventory works with too: its stock and the stock's history. */
export const SHARED_WITH_INVENTORY = ["products", "stockMovements"];
/** The till's own records, online orders included: a store that has any of them is in use by the till. */
export const TILL_COLLECTIONS = ["sales", "registers", "tillDevices", "tillEvents", "dayCloses", "refunds", "settings", "shopOrders"];

/** Assets & Inventory's collections inside documents: tenants/{id}/{collection}/{document}/{these}. */
export const INVENTORY_NESTED: Readonly<Record<string, readonly string[]>> = {
  cis: ["events"],
  counts: ["pages", "results"],
  suppliers: ["prices"],
};

/** The most photos an export holds together: the zip is made in memory. */
export const PHOTOS_MAX_BYTES = 200 * 1024 * 1024;

/**
 * What Zebron EduCore keeps in the same place: everything of its schools
 * (ZEB-EDU-ARC-001 section 3.1). Deleting the data of the other two
 * applications never touches it.
 */
export const SCHOOLS_COLLECTION = "schools";

/**
 * Whether a collection of tenants/{id} belongs to Assets & Inventory:
 * everything but the stores, which the till works with too, and the schools
 * of Zebron EduCore.
 *
 * @param {string} name The collection.
 * @return {boolean} True when it is Assets & Inventory's.
 */
export function isInventoryCollection(name: string): boolean {
  return name !== "stores" && name !== SCHOOLS_COLLECTION;
}

/**
 * The collections of each store that go when an organization has its POS
 * data deleted and keeps its Assets & Inventory data: everything of the
 * till except the products and the stock history, which are the stock
 * Assets & Inventory shows.
 *
 * @return {string[]} The names of the collections to delete.
 */
export function posCollectionsToDelete(): string[] {
  return POS_STORE_COLLECTIONS.filter((name) => !SHARED_WITH_INVENTORY.includes(name));
}

export type DeletionStatus =
  "scheduled" | "running" | "deleted" | "cancelled" | "failed";

/** The part of a deletion record these rules read. */
export interface DeletionRecord {
  status?: unknown;
  /** When the data may be deleted (milliseconds since 1970). */
  deleteAfterMs?: number;
  /** When the daily job last started deleting (milliseconds since 1970). */
  startedAtMs?: number;
}

/**
 * Whether the application stays switched off because of a deletion: from
 * the request until the data is gone (also while a failed deletion waits to
 * be retried). Cancelled and finished deletions do not block it.
 *
 * @param {DeletionRecord | undefined} record The deletion record.
 * @return {boolean} True to keep the application off.
 */
export function deletionBlocksApplication(
  record: DeletionRecord | undefined,
): boolean {
  const status = record?.status;
  return status === "scheduled" || status === "running" || status === "failed";
}

/** A run lasts 9 minutes at most: one that started longer ago was cut off. */
const RUN_CUT_OFF_MS = 60 * 60 * 1000;

/**
 * Whether the daily job should delete now: scheduled (or failed earlier, or
 * cut off while running) and the waiting period is over.
 *
 * @param {DeletionRecord | undefined} record The deletion record.
 * @param {number} nowMs The current time.
 * @return {boolean} True when due.
 */
export function deletionDue(
  record: DeletionRecord | undefined,
  nowMs: number,
): boolean {
  if (!record) return false;
  const cutOff = record.status === "running" && nowMs - (record.startedAtMs ?? 0) > RUN_CUT_OFF_MS;
  if (record.status !== "scheduled" && record.status !== "failed" && !cutOff) return false;
  return typeof record.deleteAfterMs === "number" && record.deleteAfterMs <= nowMs;
}

/**
 * When data asked to be deleted now may be deleted.
 *
 * @param {number} nowMs The time of the request.
 * @return {number} The time, DELETION_WAIT_DAYS later.
 */
export function deleteAfterFrom(nowMs: number): number {
  return nowMs + DELETION_WAIT_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * Whether the name typed to confirm matches the organization's name
 * (case, accents' composition and extra spaces ignored).
 *
 * @param {unknown} typed What the owner typed.
 * @param {unknown} name The organization's name.
 * @return {boolean} True when they match.
 */
export function confirmsOrganizationName(typed: unknown, name: unknown): boolean {
  const clean = (value: unknown) => typeof value === "string" ?
    value.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("fr") : "";
  const expected = clean(name);
  return expected.length > 0 && clean(typed) === expected;
}
