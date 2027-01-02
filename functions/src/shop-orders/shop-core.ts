/* eslint-disable max-len */
/**
 * Rules of shop orders (ZEB-PLT-ARC-012, parts A and B): what a shop may set,
 * which products are shown, what an order costs and who may move it to which
 * status. Pure functions, tested in tests/unit/shop-orders-core.test.ts.
 * Money is whole CFA francs, as at the till.
 */
import {Hours, OrderStatus, OrderWay, isEnded, openState, readHours} from "./shop-hours";

export type Data = Record<string, unknown>;

export const MAX_PRODUCTS = 300;
export const MAX_AREAS = 30;
export const MAX_LINES = 30;
export const MAX_QUANTITY = 50;
/** Open orders of one person, in all shops together. */
export const MAX_OPEN_ORDERS = 3;
/** The public copy is made again when it is older. */
export const COPY_MINUTES = 5;
/** After this many hours everything is read again, not only what changed. */
export const FULL_COPY_HOURS = 24;
/** An accepted order that nobody ends is cancelled after this many days. */
export const UNFINISHED_DAYS = 7;
/** The customer's details leave the order this many days after it ends. */
export const DETAILS_DAYS = 90;
/** Orders kept in a customer's own list. */
export const KEPT_ORDERS = 30;

export const DAY_MS = 86_400_000;

/** A refusal people can read; its id is in ZEB-PLT-ERR-001. */
export class ShopError extends Error {
  constructor(
    readonly id: string,
    readonly template: string,
    readonly params: Record<string, string | number> = {},
    readonly details: Data = {},
  ) {
    super(template.replace(/\{(\w+)\}/g, (whole, key) => String(params[key] ?? whole)));
  }
}

const text = (value: unknown, max: number): string =>
  (typeof value === "string" ? value.normalize("NFC").replace(/\s+/g, " ").trim().slice(0, max) : "");
const whole = (value: unknown, max: number): number | null =>
  (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= max ? value : null);

/** Digits with an optional +, 8 to 15 of them; "" when it is not a telephone number. */
export function phoneOf(value: unknown): string {
  const typed = text(value, 30);
  const digits = typed.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 && /^\+?[\d\s().-]+$/.test(typed) ? (typed.startsWith("+") ? "+" : "") + digits : "";
}

// ------------------------------------------------------------ products

/** One product of the public copy: short names, because a phone downloads all of them. */
export interface Good {
  /** id, French name, English name, price. */
  i: string;
  f: string;
  e: string;
  p: number;
  /** 1 available, 0 not. Never how many. */
  a: 0 | 1;
  /** The picture's file, and the category: only when there is one. */
  h?: string;
  c?: string;
}

/** Known words of what is not sold this way at first (decision 6). The manager confirms the rest. */
const NOT_SOLD = new RegExp(`(^|[^\\p{L}])(${[
  "bi[eè]res?", "beers?", "vins?", "wines?", "whisk(?:y|ies|ey)", "rhums?", "rum", "vodka", "gin", "pastis", "liqueurs?", "champagnes?", "cognac", "brandy", "alcool(?:is[ée]e?s?)?",
  "cigarettes?", "cigares?", "cigars?", "tabacs?", "tobacco", "chicha", "shisha", "e-?cigarettes?", "vape",
  "parac[ée]tamol", "ibuprof[èe]ne?", "aspirine?", "antibiotiques?", "antibiotics?", "amoxicillin[e]?", "m[ée]dicaments?", "medicines?", "sirop contre la toux", "cough syrup",
].join("|")})(?=$|[^\\p{L}])`, "iu");

/** Words above inside things that are fine. */
const FINE = /vinaigres? (?:de|d.)\s?(?:vin|alcool)|wine vinegar|verres? [àa] vin|wine glass(?:es)?|ginger beer|sans alcool|alcohol[- ]free/giu;

/** Why a product of the till cannot be ordered online, or "" when it can. */
export function whyNotSold(product: Data): "" | "weight" | "off" | "price" | "kind" {
  if (product.active === false) return "off";
  if (product.unit === "kg") return "weight";
  if (!(typeof product.price === "number" && product.price > 0)) return "price";
  const names = [product.name, product.nameFr, product.nameEn, product.category].map((name) => text(name, 200));
  return names.some((name) => NOT_SOLD.test(name.replace(FINE, " "))) ? "kind" : "";
}

/** How many a customer may still order: what the till has, less what is set aside. */
export function freeStock(product: Data, aside: unknown): number {
  const stock = typeof product.stock === "number" ? product.stock : 0;
  return Math.max(0, Math.floor(stock - (typeof aside === "number" ? aside : 0)));
}

export function goodOf(id: string, product: Data, aside: unknown): Good | null {
  if (whyNotSold(product)) return null;
  const name = text(product.name, 120);
  const photo = text(product.photo, 200);
  const category = text(product.category, 40);
  return {
    i: id, f: text(product.nameFr, 120) || name, e: text(product.nameEn, 120) || name, p: Math.round(product.price as number),
    a: freeStock(product, aside) > 0 ? 1 : 0, ...(photo ? {h: photo} : {}), ...(category ? {c: category} : {}),
  };
}

// ------------------------------------------------------------ settings

export interface Area { name: string; fee: number; minimum: number }

export interface ShopSettings {
  /** The manager opened the shop for orders. */
  receive: boolean;
  /** Stopped for now, with one button. */
  paused: boolean;
  name: string;
  phone: string;
  district: string;
  city: string;
  hours: Hours;
  pickup: boolean;
  areas: Area[];
  products: string[];
}

/** What the manager typed, checked. Throws the first thing that is wrong. */
export function readSettings(input: Data): ShopSettings {
  const wrong = (id: string, message: string) => new ShopError(id, message);
  const name = text(input.name, 80);
  if (!name) throw wrong("ZORD-SET-001", "Write the name of the shop.");
  const phone = phoneOf(input.phone);
  if (!phone) throw wrong("ZORD-SET-002", "Write the shop's telephone number: customers call it about their order.");
  const city = text(input.city, 60);
  if (!city) throw wrong("ZORD-SET-003", "Write the town of the shop.");
  const hours = readHours(input.hours);
  if (!hours || !hours.some(Boolean)) throw wrong("ZORD-SET-004", "Check the opening hours: at least one day, and each closing time after its opening time.");
  const typed = Array.isArray(input.areas) ? input.areas as Data[] : [];
  const areas = typed.map((area): Area => {
    const [district, fee, minimum] = [text(area?.name, 60), whole(area?.fee, 100_000), whole(area?.minimum, 1_000_000)];
    if (!district || fee === null || minimum === null) throw wrong("ZORD-SET-005", "Each district needs a name, a fee and a smallest order, in whole francs (0 is allowed).");
    return {name: district, fee, minimum};
  });
  if (areas.length > MAX_AREAS || new Set(areas.map((area) => area.name.toLocaleLowerCase("fr"))).size !== areas.length) {
    throw wrong("ZORD-SET-006", "Write each district once, 30 at most.");
  }
  const pickup = input.pickup === true;
  if (!pickup && !areas.length) throw wrong("ZORD-SET-007", "Choose pickup at the shop, or add at least one district you deliver to.");
  const products = [...new Set((Array.isArray(input.products) ? input.products : []).filter((id): id is string => typeof id === "string" && /^[\w-]{1,128}$/.test(id)))];
  if (products.length > MAX_PRODUCTS) throw wrong("ZORD-SET-008", "Choose 300 products at most.");
  if (input.receive === true && !products.length) throw wrong("ZORD-SET-009", "Choose at least one product before you receive orders.");
  if (products.length && input.allowedGoods !== true) {
    throw wrong("ZORD-SET-010", "Confirm that none of the chosen products is alcohol, tobacco or a medicine.");
  }
  return {receive: input.receive === true, paused: input.paused === true, name, phone, district: text(input.district, 60), city, hours, pickup, areas, products};
}

/** "Kolaba Market" → "kolaba-market"; an address of the site, so without accents. */
export function addressOf(name: string): string {
  const plain = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50);
  return plain.length >= 3 ? plain : `shop-${plain || "online"}`;
}

/** Why no order can be sent now, or "". */
export function closedWhy(page: {receive?: unknown; paused?: unknown; hours: Hours}, timeZone: string, now: number): "" | "off" | "paused" | "closed" {
  if (page.receive !== true) return "off";
  if (page.paused === true) return "paused";
  return openState(page.hours, timeZone, now).open ? "" : "closed";
}

// ------------------------------------------------------------ an order

export interface OrderLine {
  productId: string;
  /** Both names, as on the day of the order. */
  fr: string;
  en: string;
  qty: number;
  price: number;
  total: number;
}

export interface OrderInput {
  lines: {productId: string; qty: number}[];
  way: OrderWay;
  pay: "cash" | "mobile";
  area: string;
  landmark: string;
  phone: string;
  note: string;
  /** The total on the customer's screen. */
  total: number;
  language: "fr" | "en";
}

/** What the phone sent, in a known form. Nothing of it is trusted for prices. */
export function readOrder(input: Data): OrderInput {
  const quantities = new Map<string, number>();
  for (const line of Array.isArray(input.lines) ? input.lines as Data[] : []) {
    const [id, qty] = [typeof line?.productId === "string" ? line.productId : "", line?.qty];
    if (!/^[\w-]{1,128}$/.test(id) || typeof qty !== "number" || !Number.isInteger(qty) || qty < 1) throw new ShopError("ZORD-ORD-009", "Your basket is empty or cannot be read. Choose the products again.");
    quantities.set(id, (quantities.get(id) ?? 0) + qty);
  }
  const lines = [...quantities].map(([productId, qty]) => ({productId, qty}));
  if (!lines.length) throw new ShopError("ZORD-ORD-009", "Your basket is empty or cannot be read. Choose the products again.");
  if (lines.length > MAX_LINES || lines.some((line) => line.qty > MAX_QUANTITY)) {
    throw new ShopError("ZORD-ORD-010", "An order has at most 30 products, and at most 50 of each. Call the shop for more.");
  }
  const phone = phoneOf(input.phone);
  if (!phone) throw new ShopError("ZORD-ORD-006", "Write your telephone number: the shop calls it about your order.");
  const way: OrderWay = input.way === "pickup" ? "pickup" : "delivery";
  const landmark = way === "delivery" ? text(input.landmark, 200) : "";
  if (way === "delivery" && !landmark) throw new ShopError("ZORD-ORD-011", "Write a landmark, so that the delivery person finds you.");
  return {
    lines, way, pay: input.pay === "mobile" ? "mobile" : "cash", area: way === "delivery" ? text(input.area, 60) : "", landmark, phone,
    note: text(input.note, 300), total: typeof input.total === "number" ? input.total : -1, language: input.language === "en" ? "en" : "fr",
  };
}

export interface PricedOrder { lines: OrderLine[]; goods: number; fee: number; total: number }

/**
 * Checks an order against the shop and the products at the till now, and
 * counts its total. `products` are the till's documents; `aside` the
 * quantities of other open orders.
 */
export function priceOrder(input: OrderInput, shop: Pick<ShopSettings, "pickup" | "areas" | "products">, products: ReadonlyMap<string, Data>, aside: Data): PricedOrder {
  if (input.way === "pickup" && !shop.pickup) throw new ShopError("ZORD-ORD-007", "This shop has no pickup now. Choose delivery.");
  const area = input.way === "delivery" ? shop.areas.find((entry) => entry.name === input.area) : null;
  if (input.way === "delivery" && !area) throw new ShopError("ZORD-ORD-008", "This shop does not deliver to this district. Choose another one, or pickup.");

  const short: {productId: string; free: number}[] = [];
  const lines = input.lines.map(({productId, qty}): OrderLine => {
    const product = products.get(productId);
    const good = product && shop.products.includes(productId) ? goodOf(productId, product, aside[productId]) : null;
    const free = product && good ? freeStock(product, aside[productId]) : 0;
    // Never how many are left: only that this many cannot be ordered.
    if (!good || free < qty) short.push({productId, free});
    return {productId, fr: good?.f ?? "", en: good?.e ?? "", qty, price: good?.p ?? 0, total: (good?.p ?? 0) * qty};
  });
  if (short.length) {
    throw new ShopError("ZORD-ORD-002", "Some products are no longer available in this quantity. Nothing was ordered: check your basket.", {},
      {missing: short.map(({productId, free}) => ({productId, none: free < 1}))});
  }
  const goods = lines.reduce((sum, line) => sum + line.total, 0);
  const fee = area?.fee ?? 0;
  if (area && goods < area.minimum) {
    throw new ShopError("ZORD-ORD-012", "The smallest order for {district} is {minimum} FCFA, without the delivery.", {district: area.name, minimum: area.minimum});
  }
  const total = goods + fee;
  if (total !== input.total) {
    throw new ShopError("ZORD-ORD-003", "A price changed while you were choosing. Nothing was ordered: look at the new total, then send again.", {},
      {total, prices: Object.fromEntries(lines.map((line) => [line.productId, line.price]))});
  }
  return {lines, goods, fee, total};
}

/** Adds (or with -1 takes back) what an order sets aside. Products at 0 leave the map. */
export function asideWith(aside: Data, lines: readonly {productId: string; qty: number}[], sign: 1 | -1): Record<string, number> {
  const next: Record<string, number> = {};
  for (const [id, qty] of Object.entries(aside)) if (typeof qty === "number" && qty > 0) next[id] = qty;
  for (const {productId, qty} of lines) {
    const left = (next[productId] ?? 0) + sign * qty;
    if (left > 0) next[productId] = left;
    else delete next[productId];
  }
  return next;
}

// ------------------------------------------------------------ statuses

/** What the shop can do with an order. */
export const STEPS = ["accept", "refuse", "ready", "leave", "done", "cancel"] as const;
export type Step = (typeof STEPS)[number];

/** The status after a step, or null when the order is not there (any more). */
export function afterStep(status: OrderStatus, way: OrderWay, step: Step): OrderStatus | null {
  switch (step) {
  case "accept": return status === "sent" ? "accepted" : null;
  case "refuse": return status === "sent" ? "refused" : null;
  case "ready": return status === "accepted" ? "ready" : null;
  case "leave": return status === "ready" && way === "delivery" ? "on_the_way" : null;
  case "done": return status === "ready" && way === "pickup" ? "picked_up" : status === "on_the_way" ? "delivered" : null;
  case "cancel": return status !== "sent" && !isEnded(status) ? "cancelled" : null;
  }
}

/** Minutes until an accepted order is ready: 5 to 24 hours. */
export const readyIn = (value: unknown): number | null =>
  (typeof value === "number" && Number.isInteger(value) && value >= 5 && value <= 1440 ? value : null);

/** Why the shop refuses or cancels; "other" needs words. */
export const REASONS = ["missing", "busy", "far", "no_answer_phone", "not_accepted", "other"] as const;

export function readReason(data: Data): {reason: string; words: string} {
  const reason = REASONS.find((entry) => entry === data.reason);
  const words = text(data.words, 200);
  if (!reason || (reason === "other" && !words)) throw new ShopError("ZORD-ORD-013", "Say why: the customer reads it.");
  return {reason, words};
}

export const cleanText = text;
