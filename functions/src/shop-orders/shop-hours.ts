/* eslint-disable max-len */
/**
 * Opening hours and statuses of shop orders (ZEB-PLT-ARC-012). Pure functions.
 *
 * The same file is in functions/src/shop-orders and in
 * src/app/features/shop-orders: change both
 * (tests/unit/shop-orders-core.test.ts compares them).
 */

/** One day of the week, "08:00" to "20:00"; null: closed all day. */
export type OpenDay = { from: string; to: string } | null;
/** Monday first. */
export type Hours = OpenDay[];

export type OrderStatus = "sent" | "accepted" | "ready" | "on_the_way" | "delivered" | "picked_up" | "refused" | "cancelled";
export type OrderWay = "delivery" | "pickup";

export const ENDED: readonly OrderStatus[] = ["delivered", "picked_up", "refused", "cancelled"];
export const isEnded = (status: OrderStatus): boolean => ENDED.includes(status);

/** An order nobody accepts is cancelled after this many minutes of opening hours. */
export const ANSWER_MINUTES = 15;

const MINUTE = 60_000;
const DAY_MINUTES = 1440;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Seven days, each closed or with an end after its start; null when they are not. */
export function readHours(value: unknown): Hours | null {
  if (!Array.isArray(value) || value.length !== 7) return null;
  const days: Hours = [];
  for (const entry of value) {
    if (entry === null) {
      days.push(null);
      continue;
    }
    const { from, to } = (entry ?? {}) as Record<string, unknown>;
    if (typeof from !== "string" || typeof to !== "string" || !TIME.test(from) || !TIME.test(to) || minutesOf(to) <= minutesOf(from)) return null;
    days.push({ from, to });
  }
  return days;
}

const formats = new Map<string, Intl.DateTimeFormat>();

/** The day of the week (Monday is 0) and the minute of the day on the shop's clock. */
export function shopClock(ms: number, timeZone: string): { day: number; minute: number } {
  let format = formats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    formats.set(timeZone, format);
  }
  const part = Object.fromEntries(format.formatToParts(ms).map(({ type, value }) => [type, value]));
  return { day: WEEKDAYS.indexOf(part["weekday"]), minute: Number(part["hour"]) * 60 + Number(part["minute"]) };
}

export interface OpenState {
  open: boolean;
  /** Open: when it closes today. */
  closesAt?: string;
  /** Closed: when it opens next, and in how many days (0: later today). */
  opensAt?: string;
  opensIn?: number;
  /** Closed: the day of the week it opens next. */
  opensDay?: number;
}

export function openState(hours: Hours, timeZone: string, now: number): OpenState {
  const { day, minute } = shopClock(now, timeZone);
  const today = hours[day];
  if (today && minute >= minutesOf(today.from) && minute < minutesOf(today.to)) return { open: true, closesAt: today.to };
  for (let days = 0; days <= 7; days++) {
    const next = hours[(day + days) % 7];
    if (next && (days > 0 || minute < minutesOf(next.from))) return { open: false, opensAt: next.from, opensIn: days, opensDay: (day + days) % 7 };
  }
  return { open: false };
}

/** The moment when the shop has been open this many minutes from now. Without opening hours: that many minutes from now. */
export function afterOpenMinutes(hours: Hours, timeZone: string, now: number, minutes: number): number {
  const { day, minute } = shopClock(now, timeZone);
  let left = minutes;
  for (let days = 0; days <= 8; days++) {
    const open = hours[(day + days) % 7];
    if (!open) continue;
    const from = Math.max(minutesOf(open.from), days === 0 ? minute : 0);
    const free = minutesOf(open.to) - from;
    if (free <= 0) continue;
    if (left <= free) return now + (days * DAY_MINUTES + from + left - minute) * MINUTE;
    left -= free;
  }
  return now + minutes * MINUTE;
}
