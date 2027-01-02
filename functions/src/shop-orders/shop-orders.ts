/* eslint-disable max-len */
/**
 * Orders (ZEB-PLT-ARC-012, part B): sending, following, answering, and what
 * happens by itself. Every change is one transaction on the order, the shop's
 * state (number, quantities set aside), the customer's list and the timer.
 */
import {randomInt} from "node:crypto";
import {FieldValue, Transaction, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {CallableRequest, HttpsError} from "firebase-functions/v2/https";
import {
  DAY_MS, DETAILS_DAYS, Data, KEPT_ORDERS, MAX_OPEN_ORDERS, STEPS, ShopError, UNFINISHED_DAYS, afterStep, asideWith, cleanText, closedWhy, priceOrder, readOrder, readReason, readyIn,
} from "./shop-core";
import {ANSWER_MINUTES, OrderStatus, afterOpenMinutes, isEnded, openState} from "./shop-hours";
import {tellCustomer, tellShop} from "./shop-notices";
import {
  ShopCustomer, ShopOrder, ShopPage, ShopState, ShopTimer, ShortOrder, customerRef, forCustomer, forShop, idOf, managerOf, notHere, orderIdOf, orderRef, ordersField, pageRef, shopDb, stateRef,
  storeRef, takesOrders, tenantRef, timerRef,
} from "./shop-store";

/** Orders one person may send in 24 hours, also cancelled ones: each rings at the shop. */
const MAX_A_DAY = 10;
const ADULT_MS = 18 * 365.25 * DAY_MS;

const uidOf = (request: CallableRequest<unknown>): string => {
  if (!request.auth?.uid) throw new HttpsError("unauthenticated", "You must be signed in.");
  return request.auth.uid;
};
const notFound = (): ShopError => new ShopError("ZORD-ORD-016", "This order was not found.");

const short = (order: ShopOrder): ShortOrder => ({
  organizationId: order.organizationId, storeId: order.storeId, shop: order.shop.name, no: order.no, way: order.way, status: order.status, total: order.total, at: order.sentAt, answerBy: order.answerBy,
});

/** The newest orders of a customer's list; open ones always stay. */
function keepOrders(orders: Record<string, ShortOrder>): Record<string, ShortOrder> {
  const sorted = Object.entries(orders).sort(([, a], [, b]) => Number(isEnded(a.status)) - Number(isEnded(b.status)) || b.at - a.at);
  return Object.fromEntries(sorted.slice(0, KEPT_ORDERS));
}

// ------------------------------------------------------------ sending

/**
 * send {organizationId, storeId, orderId, lines, way, pay, area, landmark,
 * phone, note, total, language, adult}. The same orderId again returns the
 * order that exists, so a phone may send until it hears an answer.
 */
export async function send(request: CallableRequest<unknown>, data: Data, now = Date.now()): Promise<Data> {
  const uid = uidOf(request);
  const [organizationId, storeId, orderId] = [idOf(data.organizationId), idOf(data.storeId), orderIdOf(data.orderId)];
  const input = readOrder(data);
  const products = storeRef(organizationId, storeId).collection("products");
  const [[tenant, pageNow, ...shelf], person, seller] = await Promise.all([
    shopDb().getAll(tenantRef(organizationId), pageRef(organizationId, storeId), ...input.lines.map((line) => products.doc(line.productId))),
    getFirestore().doc(`users/${uid}`).get(),
    getFirestore().doc(`serviceSellers/${uid}`).get(),
  ]);
  const page = pageNow.data() as ShopPage | undefined;
  if (!page || !takesOrders(organizationId, tenant.data())) throw notHere();
  const profile = person.data() ?? {};
  const name = cleanText(profile.displayName, 80) || cleanText([profile.firstName, profile.lastName].filter(Boolean).join(" "), 80) || cleanText(request.auth?.token.name, 80);
  const born = seller.get("birthDate")?.toMillis?.() as number | undefined;

  const ref = orderRef(organizationId, storeId, orderId);
  const made = await shopDb().runTransaction(async (transaction) => {
    const [existing, state, mine] = await transaction.getAll(ref, stateRef(organizationId, storeId), customerRef(uid));
    if (existing.exists) {
      const order = existing.data() as ShopOrder;
      if (order.customerUid !== uid) throw notFound();
      return {order, isNew: false};
    }
    const why = closedWhy(page, page.timeZone, now);
    if (why) {
      const {opensAt = "", opensIn = 0, opensDay = 0} = openState(page.hours, page.timeZone, now);
      throw new ShopError("ZORD-ORD-001", why === "closed" ? "The shop is closed now. Send your order when it is open." : "The shop takes no orders at the moment. Try again later, or call it.", {}, {why, opensAt, opensIn, opensDay});
    }
    const customer = (mine.data() ?? {}) as ShopCustomer;
    if (born !== undefined && now - born < ADULT_MS) throw new ShopError("ZORD-ACC-006", "You must be 18 or older to order.");
    if (!customer.adultAt && data.adult !== true) throw new ShopError("ZORD-ACC-005", "Confirm that you are 18 or older.");
    const shopState = (state.data() ?? {}) as ShopState;
    if (shopState.blocked?.[uid]) throw new ShopError("ZORD-ORD-005", "This shop does not take orders from you on Zebron. Call it if you think this is a mistake.");
    const orders = customer.orders ?? {};
    const recent = Object.values(orders);
    if (recent.filter((order) => !isEnded(order.status) && !(order.status === "sent" && order.answerBy <= now)).length >= MAX_OPEN_ORDERS) {
      throw new ShopError("ZORD-ORD-004", "You already have 3 open orders. Wait until one is finished.");
    }
    if (recent.filter((order) => order.at > now - DAY_MS).length >= MAX_A_DAY) {
      throw new ShopError("ZORD-ORD-017", "You sent 10 orders in the last 24 hours. Call the shop instead.");
    }
    const aside = shopState.aside ?? {};
    const priced = priceOrder(input, page, new Map(shelf.flatMap((product) => (product.exists ? [[product.id, product.data() as Data]] : []))), aside);
    const lastNo = (shopState.lastNo ?? 0) + 1;
    const order: ShopOrder = {
      no: String(lastNo).padStart(4, "0"), organizationId, storeId, address: page.address, shop: {name: page.name, phone: page.phone},
      customerUid: uid, customer: {name, phone: input.phone, area: input.area, landmark: input.landmark, note: input.note}, language: input.language,
      way: input.way, pay: input.pay, area: input.area, ...priced, status: "sent", open: true, history: [{status: "sent", at: now, who: "customer", by: ""}],
      answerBy: afterOpenMinutes(page.hours, page.timeZone, now, ANSWER_MINUTES), readyAt: null, courier: "", reason: "", words: "", code: String(randomInt(10_000)).padStart(4, "0"), sentAt: now, endedAt: null,
    };
    transaction.create(ref, order);
    // Only the fields an order changes: `blocked` may be written at the same moment.
    const nextState = {lastNo, aside: asideWith(aside, order.lines, 1)};
    if (state.exists) transaction.update(state.ref, nextState);
    else transaction.set(state.ref, nextState);
    transaction.set(mine.ref, {...customer, adultAt: customer.adultAt ?? now, orders: keepOrders({...orders, [orderId]: short(order)})});
    transaction.set(timerRef(orderId), {what: "answer", at: order.answerBy, organizationId, storeId, uid} satisfies ShopTimer);
    return {order, isNew: true};
  });
  if (made.isNew) await tellShop(orderId, made.order);
  return {order: forCustomer(orderId, made.order), again: !made.isNew};
}

// ------------------------------------------------------------ one change of an order

type Change = (order: ShopOrder) => {status: OrderStatus; who: "customer" | "shop" | "system"; by?: string; set?: Partial<ShopOrder>} | null;

/**
 * Reads the order again and changes it, with everything that follows from its
 * new status. An order whose time to answer is over is cancelled first:
 * nobody may accept it a minute before the timer does.
 */
async function change(organizationId: string, storeId: string, orderId: string, now: number, wanted: Change): Promise<{order: ShopOrder; changed: boolean; expired: boolean}> {
  const ref = orderRef(organizationId, storeId, orderId);
  return shopDb().runTransaction(async (transaction) => {
    const [found, state] = await transaction.getAll(ref, stateRef(organizationId, storeId));
    const order = found.data() as ShopOrder | undefined;
    if (!order) throw notFound();
    const mine = order.customerUid ? await transaction.get(customerRef(order.customerUid)) : null;
    const expired = order.status === "sent" && order.answerBy <= now;
    const next = expired ? {status: "cancelled" as const, who: "system" as const, set: {reason: "no_answer"}} : wanted(order);
    if (!next) return {order, changed: false, expired};
    const ended = isEnded(next.status);
    const after: ShopOrder = {
      ...order, ...next.set, status: next.status, open: !ended, endedAt: ended ? now : null,
      history: [...order.history, {status: next.status, at: now, who: next.who, by: "by" in next ? next.by ?? "" : ""}],
    };
    transaction.set(ref, after);
    if (ended) transaction.update(state.ref, {aside: asideWith(state.get("aside") ?? {}, order.lines, -1)});
    if (mine?.exists && mine.get(ordersField(orderId))) transaction.update(mine.ref, ordersField(orderId), short(after));
    // Accepted: a week to end it. Ended: the details leave after 90 days.
    if (ended || next.status === "accepted") {
      transaction.set(timerRef(orderId), {
        what: ended ? "forget" : "finish", at: now + (ended ? DETAILS_DAYS : UNFINISHED_DAYS) * DAY_MS, organizationId, storeId, uid: order.customerUid,
      } satisfies ShopTimer);
    }
    return {order: after, changed: true, expired};
  });
}

async function tellAfter(orderId: string, result: {order: ShopOrder; changed: boolean}): Promise<void> {
  if (!result.changed) return;
  const byShop = result.order.history[result.order.history.length - 1].who === "shop";
  await Promise.all([tellCustomer(orderId, result.order), byShop ? null : tellShop(orderId, result.order)]);
}

// ------------------------------------------------------------ the customer

/** Where a customer's order is: from their own list, never from what the phone says. */
async function placeOf(uid: string, orderId: string): Promise<ShortOrder> {
  const place = (await customerRef(uid).get()).get(ordersField(orderId)) as ShortOrder | undefined;
  if (!place) throw notFound();
  return place;
}

/** order {orderId}: one order of the person who asks. */
export async function readOne(request: CallableRequest<unknown>, data: Data, now = Date.now()): Promise<Data> {
  const [uid, orderId] = [uidOf(request), orderIdOf(data.orderId)];
  const {organizationId, storeId} = await placeOf(uid, orderId);
  const order = (await orderRef(organizationId, storeId, orderId).get()).data() as ShopOrder | undefined;
  if (!order || order.customerUid !== uid) throw notFound();
  if (order.status !== "sent" || order.answerBy > now) return {order: forCustomer(orderId, order)};
  const result = await change(organizationId, storeId, orderId, now, () => null);
  await tellAfter(orderId, result);
  return {order: forCustomer(orderId, result.order)};
}

/** mine: the person's orders, newest first. */
export async function listMine(request: CallableRequest<unknown>): Promise<Data> {
  const customer = ((await customerRef(uidOf(request)).get()).data() ?? {}) as ShopCustomer;
  const orders = Object.entries(customer.orders ?? {}).map(([id, {organizationId: _o, storeId: _s, answerBy: _a, ...order}]) => ({id, ...order})).sort((a, b) => b.at - a.at);
  return {orders, adult: !!customer.adultAt};
}

/** cancel {orderId}: the customer, until the shop accepts. */
export async function cancelMine(request: CallableRequest<unknown>, data: Data, now = Date.now()): Promise<Data> {
  const [uid, orderId] = [uidOf(request), orderIdOf(data.orderId)];
  const {organizationId, storeId} = await placeOf(uid, orderId);
  const result = await change(organizationId, storeId, orderId, now, (order) => {
    if (order.customerUid !== uid) throw notFound();
    if (order.status === "cancelled") return null;
    if (order.status !== "sent") throw new ShopError("ZORD-ORD-015", "The shop has already answered: call it to cancel your order.");
    return {status: "cancelled", who: "customer"};
  });
  await tellAfter(orderId, result);
  return {order: forCustomer(orderId, result.order)};
}

// ------------------------------------------------------------ the shop

/** orders {storeId, ended?}: the open orders, or the 30 that ended last with the blocked customers. */
export async function listForShop(request: CallableRequest<unknown>, data: Data): Promise<Data> {
  const [organizationId, storeId] = [idOf(data.organizationId), idOf(data.storeId)];
  await managerOf(request, organizationId);
  const orders = storeRef(organizationId, storeId).collection("shopOrders");
  const view = (found: FirebaseFirestore.QuerySnapshot) => found.docs.map((order) => forShop(order.id, order.data() as ShopOrder));
  if (data.ended !== true) {
    return {orders: view(await orders.where("open", "==", true).limit(200).get()).sort((a, b) => Number(a.sentAt) - Number(b.sentAt))};
  }
  const [ended, state] = await Promise.all([orders.where("endedAt", ">", 0).orderBy("endedAt", "desc").limit(30).get(), stateRef(organizationId, storeId).get()]);
  const blocked = Object.entries((state.get("blocked") ?? {}) as NonNullable<ShopState["blocked"]>).map(([uid, entry]) => ({uid, ...entry}));
  return {orders: view(ended), blocked};
}

/**
 * answer {storeId, orderId, step, minutes?, reason?, words?, courier?, code?}:
 * every step of the shop. The till (part C) and My deliveries (part D) will
 * call it too. The same step twice changes nothing.
 */
export async function answer(request: CallableRequest<unknown>, data: Data, now = Date.now()): Promise<Data> {
  const [organizationId, storeId, orderId] = [idOf(data.organizationId), idOf(data.storeId), orderIdOf(data.orderId)];
  const {caller} = await managerOf(request, organizationId);
  const step = STEPS.find((entry) => entry === data.step);
  if (!step) throw new HttpsError("invalid-argument", "Unknown step.");
  const result = await change(organizationId, storeId, orderId, now, (order) => {
    const status = afterStep(order.status, order.way, step);
    if (!status) {
      const done = {accept: "accepted", refuse: "refused", ready: "ready", leave: "on_the_way", done: order.way === "pickup" ? "picked_up" : "delivered", cancel: "cancelled"}[step];
      if (order.status === done) return null;
      throw new ShopError("ZORD-ORD-014", "This order has changed meanwhile. Look at it again.");
    }
    const set: Partial<ShopOrder> = {};
    if (step === "accept") {
      const minutes = readyIn(data.minutes);
      if (minutes === null) throw new ShopError("ZORD-ORD-018", "Say in how many minutes the order is ready (5 or more).");
      set.readyAt = now + minutes * 60_000;
    }
    if (step === "refuse" || step === "cancel") Object.assign(set, readReason(data));
    if (step === "leave") {
      set.courier = cleanText(data.courier, 40);
      if (!set.courier) throw new ShopError("ZORD-ORD-019", "Write the first name of the person who delivers.");
    }
    if (step === "done" && String(data.code ?? "").trim() !== order.code) throw new ShopError("ZORD-ORD-020", "This is not the customer's code. They find it in My orders.");
    return {status, who: "shop", by: caller.name, set};
  });
  await tellAfter(orderId, result);
  if (result.expired) throw new ShopError("ZORD-ORD-021", "Nobody answered this order within 15 minutes of opening hours, so it was cancelled. The customer knows.");
  return {order: forShop(orderId, result.order)};
}

/** block {storeId, orderId} or {storeId, uid, on: false}: a customer who never opens the door. */
export async function block(request: CallableRequest<unknown>, data: Data, now = Date.now()): Promise<Data> {
  const [organizationId, storeId] = [idOf(data.organizationId), idOf(data.storeId)];
  await managerOf(request, organizationId);
  const state = stateRef(organizationId, storeId);
  if (data.on === false) {
    await state.update({[`blocked.${idOf(data.uid)}`]: FieldValue.delete()});
    return {};
  }
  const order = (await orderRef(organizationId, storeId, orderIdOf(data.orderId)).get()).data() as ShopOrder | undefined;
  if (!order?.customerUid) throw notFound();
  await state.update({[`blocked.${order.customerUid}`]: {name: order.customer?.name.split(" ")[0] ?? "", no: order.no, at: now}});
  return {};
}

// ------------------------------------------------------------ by itself

/** Removes the customer from an order that ended. The products and figures stay. */
function forget(transaction: Transaction, orderId: string, timer: Pick<ShopTimer, "organizationId" | "storeId" | "uid">, order: ShopOrder | undefined, listed: boolean): void {
  if (order) transaction.update(orderRef(timer.organizationId, timer.storeId, orderId), {customerUid: "", customer: null, code: "", words: ""});
  if (listed) transaction.update(customerRef(timer.uid), ordersField(orderId), FieldValue.delete());
  transaction.delete(timerRef(orderId));
}

async function forgetOrder(orderId: string, timer: Pick<ShopTimer, "organizationId" | "storeId" | "uid">): Promise<void> {
  await shopDb().runTransaction(async (transaction) => {
    const order = await transaction.get(orderRef(timer.organizationId, timer.storeId, orderId));
    const mine = timer.uid ? await transaction.get(customerRef(timer.uid)) : null;
    forget(transaction, orderId, timer, order.data() as ShopOrder | undefined, !!mine?.get(ordersField(orderId)));
  });
}

/** Every order whose moment has come. One that fails waits for the next run; the others go on. */
export async function runTimers(now = Date.now()): Promise<number> {
  const due = await shopDb().collection("shopTimers").where("at", "<=", now).orderBy("at").limit(200).get();
  for (const entry of due.docs) {
    const timer = entry.data() as ShopTimer;
    try {
      if (timer.what === "forget") {
        await forgetOrder(entry.id, timer);
        continue;
      }
      const result = await change(timer.organizationId, timer.storeId, entry.id, now, (order) =>
        (timer.what === "finish" && !isEnded(order.status) && order.status !== "sent" ? {status: "cancelled", who: "system", set: {reason: "unfinished"}} : null));
      await tellAfter(entry.id, result);
    } catch (error) {
      // The shop's data was deleted: nothing is left to do for it.
      if (error instanceof ShopError && error.id === "ZORD-ORD-016") await forgetOrder(entry.id, timer);
      else logger.error("A shop order could not be moved by its timer", {orderId: entry.id, what: timer.what, error: error instanceof Error ? error.message : String(error)});
    }
  }
  return due.size;
}

/** The account is deleted: open orders are cancelled, and the details leave every order now. */
export async function forgetShopCustomer(uid: string, now = Date.now()): Promise<void> {
  const mine = await customerRef(uid).get();
  if (!mine.exists) return;
  const stores = new Map<string, ShortOrder>();
  for (const [orderId, place] of Object.entries((mine.data() as ShopCustomer).orders ?? {})) {
    stores.set(`${place.organizationId}/${place.storeId}`, place);
    try {
      const result = await change(place.organizationId, place.storeId, orderId, now, (order) => (isEnded(order.status) ? null : {status: "cancelled", who: "customer", set: {reason: "account"}}));
      if (result.changed) await tellShop(orderId, result.order);
    } catch (error) {
      if (!(error instanceof ShopError)) throw error;
    }
    await forgetOrder(orderId, {...place, uid});
  }
  for (const place of stores.values()) {
    const state = stateRef(place.organizationId, place.storeId);
    if ((await state.get()).get(`blocked.${uid}`)) await state.update({[`blocked.${uid}`]: FieldValue.delete()});
  }
  await mine.ref.delete();
}
