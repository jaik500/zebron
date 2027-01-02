/* eslint-disable max-len */
/**
 * Where shop orders are kept (ZEB-PLT-ARC-012 section 2), who may work with
 * them, and what is written on an order. Everything is in the till's shared
 * database, where no rule lets a browser read or write these documents.
 */
import {DocumentReference, FieldPath, Firestore, getFirestore} from "firebase-admin/firestore";
import {CallableRequest, HttpsError} from "firebase-functions/v2/https";
import {accessOf, effectiveRank} from "../application-access-core";
import {isDemoOrganization} from "../demo/demo-core";
import {isProduction} from "../environment";
import {ORGANIZATION_ROLE_RANK, OrganizationCaller, loadOrganizationCaller} from "../organization-caller";
import {Good, OrderLine, ShopError, ShopSettings} from "./shop-core";
import type {OrderStatus, OrderWay} from "./shop-hours";

export const SHOP_DATABASE = "zebron-pos";
const MANAGER = 3;
const ID = /^[\w-]{1,128}$/;
/** An order's ID is made on the phone: long enough that nobody guesses one. */
const ORDER_ID = /^[A-Za-z0-9]{20,40}$/;

export const shopDb = (): Firestore => getFirestore(SHOP_DATABASE);
export const tenantRef = (organizationId: string): DocumentReference => shopDb().doc(`tenants/${organizationId}`);
export const storeRef = (organizationId: string, storeId: string): DocumentReference => tenantRef(organizationId).collection("stores").doc(storeId);
export const pageRef = (organizationId: string, storeId: string): DocumentReference => storeRef(organizationId, storeId).collection("online").doc("page");
export const stateRef = (organizationId: string, storeId: string): DocumentReference => storeRef(organizationId, storeId).collection("online").doc("state");
export const orderRef = (organizationId: string, storeId: string, orderId: string): DocumentReference => storeRef(organizationId, storeId).collection("shopOrders").doc(orderId);
export const addressRef = (address: string): DocumentReference => shopDb().doc(`shopPages/${address}`);
export const customerRef = (uid: string): DocumentReference => shopDb().doc(`shopCustomers/${uid}`);
export const timerRef = (orderId: string): DocumentReference => shopDb().doc(`shopTimers/${orderId}`);

/** online/page: the settings, and the public copy of the products. */
export interface ShopPage extends ShopSettings {
  address: string;
  timeZone: string;
  /** Good[] as text: one field, so nothing of it is indexed. */
  goods: string;
  /** { product: stock } as text, to say again what is available after an order. Never sent to anyone. */
  stocks: string;
  /** When the copy was made, and when everything was last read (milliseconds). */
  copiedAt: number;
  fullAt: number;
  savedAt: number;
  savedBy: string;
}

/** online/state: changed by every order, so that two orders are taken one after the other. */
export interface ShopState {
  lastNo?: number;
  aside?: Record<string, number>;
  blocked?: Record<string, {name: string; no: string; at: number}>;
}

export interface OrderCustomer { name: string; phone: string; area: string; landmark: string; note: string }

export interface ShopOrder {
  no: string;
  organizationId: string;
  storeId: string;
  address: string;
  shop: {name: string; phone: string};
  /** "" and null once the details are removed. */
  customerUid: string;
  customer: OrderCustomer | null;
  language: "fr" | "en";
  way: OrderWay;
  pay: "cash" | "mobile";
  /** The district also without the customer: for the shop's figures. */
  area: string;
  lines: OrderLine[];
  goods: number;
  fee: number;
  total: number;
  status: OrderStatus;
  open: boolean;
  /** What happened, when and who: "customer", "shop" or "system". */
  history: {status: OrderStatus; at: number; who: "customer" | "shop" | "system"; by: string}[];
  /** Cancelled by itself at this moment when nobody answers. */
  answerBy: number;
  readyAt: number | null;
  /** The first name of who brings it. */
  courier: string;
  reason: string;
  words: string;
  code: string;
  sentAt: number;
  endedAt: number | null;
}

/** A customer's own list: shopCustomers/{uid}.orders. */
export interface ShortOrder {
  organizationId: string;
  storeId: string;
  shop: string;
  no: string;
  way: OrderWay;
  status: OrderStatus;
  total: number;
  at: number;
  answerBy: number;
}
export interface ShopCustomer { adultAt?: number; orders?: Record<string, ShortOrder> }

/** What to do with an order by itself: cancel it without an answer, cancel it unfinished, or remove the customer's details. */
export interface ShopTimer { what: "answer" | "finish" | "forget"; at: number; organizationId: string; storeId: string; uid: string }

// ------------------------------------------------------------ who and where

/** Shop orders exist outside zebron.org only, until the owner opens them. */
export const shopOrdersOpen = (): boolean => !isProduction();

export const notHere = (): ShopError => new ShopError("ZORD-ACC-001", "This shop does not take orders on Zebron.");

export const idOf = (value: unknown): string => {
  if (typeof value !== "string" || !ID.test(value)) throw new HttpsError("invalid-argument", "Unknown shop.");
  return value;
};
export const orderIdOf = (value: unknown): string => {
  if (typeof value !== "string" || !ORDER_ID.test(value)) throw new HttpsError("invalid-argument", "Unknown order.");
  return value;
};

/** Whether an organization takes orders: the till is on, a Zebron administrator allowed it, its data is in the shared database. */
export const takesOrders = (organizationId: string, tenant: FirebaseFirestore.DocumentData | undefined): boolean =>
  tenant?.active === true && tenant.shopOrders === true && (tenant.dataHome ?? SHOP_DATABASE) === SHOP_DATABASE && !isDemoOrganization(organizationId);

/** The organization's manager who calls, or a refusal. The organization's own limits for Zebron POS count. */
export async function managerOf(request: CallableRequest<unknown>, organizationId: string): Promise<{caller: OrganizationCaller; tenant: FirebaseFirestore.DocumentData}> {
  const [caller, tenant] = await Promise.all([
    loadOrganizationCaller(request, organizationId, MANAGER, "Only managers, administrators and owners of the shop can do this (ZORD-ACC-002)."),
    tenantRef(organizationId).get(),
  ]);
  const levels = (tenant.get("access") ?? {}) as Record<string, unknown>;
  // Zebron's own administrators do not see an organization's orders.
  if (effectiveRank(ORGANIZATION_ROLE_RANK[caller.role] ?? 0, accessOf("pos", levels["pos"])) < MANAGER) {
    throw new ShopError("ZORD-ACC-002", "Only managers, administrators and owners of the shop can do this.");
  }
  if (!takesOrders(organizationId, tenant.data())) throw new ShopError("ZORD-ACC-003", "Online orders are not switched on for this organization. Ask Zebron Support.");
  return {caller, tenant: tenant.data() ?? {}};
}

// ------------------------------------------------------------ what leaves the function

export const goodsOf = (page: Pick<ShopPage, "goods">): Good[] => {
  try {
    return JSON.parse(page.goods || "[]") as Good[];
  } catch {
    return [];
  }
};

/** An order as its customer sees it. The code only once the shop accepted. */
export function forCustomer(id: string, order: ShopOrder): Record<string, unknown> {
  const {customerUid: _uid, code, history, ...rest} = order;
  return {
    id, ...rest, code: order.status === "sent" || order.endedAt ? "" : code,
    history: history.map(({status, at, who}) => ({status, at, who})),
  };
}

/** An order as the shop's managers see it. The code is the customer's: the shop types it. */
export function forShop(id: string, order: ShopOrder): Record<string, unknown> {
  const {code: _code, ...rest} = order;
  return {id, ...rest};
}

export const ordersField = (orderId: string): FieldPath => new FieldPath("orders", orderId);
