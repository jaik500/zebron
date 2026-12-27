/* eslint-disable max-len */
/**
 * Approved tills (ZEB-POS-ARC-001, phase 1): the parts without Firestore,
 * tested in tests/unit/till-core.test.ts.
 */
import {Data, InventoryError} from "./inventory-core";

export const DEVICE_ID = /^[A-Za-z0-9_-]{16,64}$/;
/** As the till has always named them: capital letters and digits, part of every receipt number. */
export const TILL_NAME = /^[A-Z0-9]{1,8}$/;

/** A device approved as a till: stores/{store}/tillDevices/{deviceId}. */
export type DeviceState = "active" | "replaced" | "blocked";

/** The letters after the till's name for its n-th series: none, B, C, … Z, AA, AB, … */
export function seriesLetters(index: number): string {
  if (index <= 0) return "";
  let letters = "";
  for (let rest = index + 1; rest > 0; rest = Math.floor((rest - 1) / 26)) letters = String.fromCharCode(65 + (rest - 1) % 26) + letters;
  return letters;
}

/** Series names to try for a till, in order, after its own name. */
export const seriesNames = (till: string, from: number, count: number): string[] =>
  Array.from({length: count}, (_, index) => till + seriesLetters(from + index));

/**
 * The series a device already has a right to on a till, or null: it needs a new one.
 *
 * - A series is given to one device only, ever. A device that comes back to
 *   its till goes on with its own numbers.
 * - A till that sold before devices were approved has numbers but no owner.
 *   They go on only on the device that made them (`usedBefore`): another one
 *   could repeat numbers this one has not sent yet.
 *
 * @param {string} till The till.
 * @param {Data | undefined} register registers/{till}.
 * @param {Data | undefined} device tillDevices/{deviceId}.
 * @param {boolean} usedBefore The device itself numbered receipts of this till.
 * @return {string | null} The series.
 */
export function ownSeries(till: string, register: Data | undefined, device: Data | undefined, usedBefore: boolean): string | null {
  const earlier = (device?.allSeries as Record<string, string> | undefined)?.[till];
  if (earlier) return earlier;
  if (!register) return till;
  return !register.series && usedBefore ? till : null;
}

/** Whether the devices of a store are checked. Missing altogether: no store of the organization is yet. */
export const devicesChecked = (tillCheckOff: unknown, storeId: string): boolean => Array.isArray(tillCheckOff) && !tillCheckOff.includes(storeId);

export const tillErrors = {
  name: () => new InventoryError("ZPOS-DEV-010", "Give the till a name of 1 to 8 letters and numbers, such as C1.", "invalid-argument"),
  deviceName: () => new InventoryError("ZPOS-DEV-011", "Give this device a name, such as Front counter.", "invalid-argument"),
  taken: (name: string) => new InventoryError("ZPOS-DEV-012", "This till is on another device: {name}. Choose Move this till to use it here.", "already-exists", {name}),
  series: (name: string, till: string) => new InventoryError("ZPOS-DEV-013", "The name {name} is already used on receipts of till {till}. Choose another name.", "already-exists", {name, till}),
  unknown: () => new InventoryError("ZPOS-DEV-014", "This device is no longer in the list. Refresh the page.", "not-found"),
  none: () => new InventoryError("ZPOS-DEV-015", "Approve at least one device first.", "failed-precondition"),
  reviewed: () => new InventoryError("ZPOS-DEV-016", "This sale does not wait for a review. Refresh the page.", "failed-precondition"),
  notTill: () => new InventoryError("ZPOS-DEV-017", "This device is not the approved device of this till. Make the refund on the till itself.", "permission-denied"),
};
