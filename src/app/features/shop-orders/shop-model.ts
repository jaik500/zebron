import { ZEBRON_ENVIRONMENT } from '../../core/environment/environments';
import type { Hours, OrderStatus, OrderWay } from './shop-hours';

/** Shop orders (ZEB-PLT-ARC-012): what the pages get from /api/shop and shopAction. */

/** One product: id, French and English name, price, available (1) or not (0), picture, category. */
export interface Good {
  i: string;
  f: string;
  e: string;
  p: number;
  a: 0 | 1;
  h?: string;
  c?: string;
}

export interface Area {
  name: string;
  fee: number;
  minimum: number;
}

export interface Shop {
  address: string;
  organizationId: string;
  storeId: string;
  name: string;
  phone: string;
  district: string;
  city: string;
  timeZone: string;
  receive: boolean;
  paused: boolean;
  hours: Hours;
  pickup: boolean;
  areas: Area[];
  goods: Good[];
  copiedAt: number;
}

export type ShopSettings = Omit<Shop, 'goods'> & { products: string[] };

export interface TillProduct {
  id: string;
  fr: string;
  en: string;
  price: number;
  available: boolean;
  why: '' | 'weight' | 'off' | 'price' | 'kind';
}

export interface OrderLine {
  productId: string;
  fr: string;
  en: string;
  qty: number;
  price: number;
  total: number;
}

export interface Order {
  id: string;
  no: string;
  address: string;
  shop: { name: string; phone: string };
  customer: { name: string; phone: string; area: string; landmark: string; note: string } | null;
  way: OrderWay;
  pay: 'cash' | 'mobile';
  area: string;
  lines: OrderLine[];
  goods: number;
  fee: number;
  total: number;
  status: OrderStatus;
  history: { status: OrderStatus; at: number; who: 'customer' | 'shop' | 'system'; by?: string }[];
  answerBy: number;
  readyAt: number | null;
  courier: string;
  reason: string;
  words: string;
  /** Only for the customer, from Accepted until the end. */
  code?: string;
  sentAt: number;
  endedAt: number | null;
}

export interface ShortOrder {
  id: string;
  shop: string;
  no: string;
  way: OrderWay;
  status: OrderStatus;
  total: number;
  at: number;
}

/** "##order": French says "envoyée", not "envoyé". */
export const STATUS_LABEL: Record<OrderStatus, string> = {
  sent: 'Sent##order',
  accepted: 'Accepted##order',
  ready: 'Ready##order',
  on_the_way: 'On the way##order',
  delivered: 'Delivered##order',
  picked_up: 'Picked up##order',
  refused: 'Refused##order',
  cancelled: 'Cancelled##order',
};

export const STATUS_CLASS: Record<OrderStatus, string> = {
  sent: 'bg-amber-50 text-amber-900',
  accepted: 'bg-sky-50 text-sky-800',
  ready: 'bg-emerald-50 text-emerald-800',
  on_the_way: 'bg-sky-50 text-sky-800',
  delivered: 'bg-slate-100 text-slate-700',
  picked_up: 'bg-slate-100 text-slate-700',
  refused: 'bg-red-50 text-red-800',
  cancelled: 'bg-red-50 text-red-800',
};

/** Why the shop refuses or cancels, as it chooses and as the customer reads it. */
export const REASON_LABEL: Record<string, string> = {
  missing: 'A product is missing',
  busy: 'The shop has too many orders',
  far: 'It is too far',
  no_answer_phone: 'The shop could not reach you',
  not_accepted: 'The order was not accepted at the door',
  no_answer: 'The shop did not answer in time',
  unfinished: 'The shop did not finish this order',
  account: 'The customer’s account was deleted',
};

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** 7100 → "7 100 FCFA" in French, "7,100 FCFA" in English. */
export const money = (amount: number, language: string): string =>
  `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, language === 'fr' ? '\u00a0' : ',')}\u00a0FCFA`;

export const nameOf = (item: { f: string; e: string } | { fr: string; en: string }, language: string): string =>
  'f' in item ? (language === 'fr' ? item.f : item.e) : language === 'fr' ? item.fr : item.en;

/** The public copy of a product's picture. A new picture has a new file name. */
export const pictureUrl = (organizationId: string, file: string): string =>
  `https://firebasestorage.googleapis.com/v0/b/${ZEBRON_ENVIRONMENT.firebase.storageBucket}/o/${encodeURIComponent(`shopPictures/${organizationId}/${file}`)}?alt=media`;

export const shopLink = (address: string): string => `${typeof location === 'undefined' ? 'https://zebron.org' : location.origin}/shop/${address}`;

/** A time on the shop's clock, with the day when it is not today. */
export function timeText(ms: number, language: string, timeZone?: string, now = Date.now()): string {
  const locale = language === 'fr' ? 'fr-FR' : 'en-GB';
  const day = (value: number) => new Date(value).toLocaleDateString(locale, { day: 'numeric', month: 'short', timeZone });
  const time = new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', timeZone });
  return day(ms) === day(now) ? time : `${day(ms)}, ${time}`;
}

/** 24 letters and digits nobody guesses: the same one until the order is known to have arrived. */
export function newOrderId(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return [...crypto.getRandomValues(new Uint8Array(24))].map((value) => letters[value % letters.length]).join('');
}
