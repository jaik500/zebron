/* eslint-disable max-len */
/**
 * Subscriptions paid by hand (ZEB-PLT-ARC-010): the rules, without Firestore.
 *
 * Days are written YYYY-MM-DD and compared as text. "Today" is the day in
 * Douala for subscriptions in FCFA and in New York for those in US dollars.
 */
import {PriceCurrency} from "./pricing-core";

/** The reminder goes out this many days before the last paid day. */
export const REMINDER_DAYS = 7;
/** After the payment day, the applications stay on for this many days. */
export const EXTRA_DAYS = 7;

export type BillingPeriod = "monthly" | "yearly";
export const PAYMENT_METHODS = ["mtn-momo", "orange-money", "bank", "cash", "other"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** What was last said about an unpaid invoice: sent, reminded before the day, reminded on the day. */
export type InvoiceStage = "issued" | "reminded" | "due";
export type SubscriptionStatus = "active" | "paused" | "ended";

export interface OpenInvoice {
  number: string;
  dueOn: string;
  stage: InvoiceStage;
}

/** The part of subscriptions/{organizationId} the rules work on. */
export interface SubscriptionClock {
  status: SubscriptionStatus;
  period: BillingPeriod;
  /** First day of the first period. Later periods are counted from it, so the 31st stays the 31st. */
  startDate: string;
  /** Periods paid since startDate. */
  periods: number;
  /** Last paid day; null before the first payment. */
  paidUntil: string | null;
  open: OpenInvoice | null;
}

const DAY_MS = 86_400_000;
const pad = (value: number, size = 2): string => String(value).padStart(size, "0");
const dayText = (date: Date): string => `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
const dayTime = (day: string): number => Date.parse(`${day}T00:00:00Z`);

/** A real calendar day, or "". */
export function readDay(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const time = dayTime(value);
  return Number.isFinite(time) && dayText(new Date(time)) === value ? value : "";
}

export function addDays(day: string, days: number): string {
  return dayText(new Date(dayTime(day) + days * DAY_MS));
}

/** The same day some months later; the last day of the month when it has no such day. */
export function addMonths(day: string, months: number): string {
  const [year, month, date] = day.split("-").map(Number);
  const last = new Date(Date.UTC(year, month - 1 + months + 1, 0));
  return dayText(new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), Math.min(date, last.getUTCDate()))));
}

export function todayFor(currency: PriceCurrency, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {timeZone: currency === "XAF" ? "Africa/Douala" : "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"}).format(now);
}

const later = (a: string, b: string): string => a > b ? a : b;
const monthsOf = (period: BillingPeriod): number => period === "yearly" ? 12 : 1;

/** First and last day of a period; the first one is number 1. */
export function periodDays(startDate: string, period: BillingPeriod, number: number): { from: string; to: string } {
  const months = monthsOf(period);
  return {from: addMonths(startDate, (number - 1) * months), to: addDays(addMonths(startDate, number * months), -1)};
}

/** The stage of an invoice sent today: sending it is the reminder when its day is near. */
export function stageWhenSent(today: string, dueOn: string): InvoiceStage {
  if (today >= dueOn) return "due";
  return today >= addDays(dueOn, -REMINDER_DAYS) ? "reminded" : "issued";
}

/** The day a renewal or a reopened invoice must be paid: never a day already gone. */
export const dueDay = (wanted: string, today: string): string => later(wanted, today);

/** The last day the applications stay on without payment. */
export const lastDayOn = (dueOn: string): string => addDays(dueOn, EXTRA_DAYS);

export type StepKind = "invoice" | "remind" | "due" | "pause";

/** What happens next on its own, and on which day; null when nothing does. */
export function nextStep(subscription: SubscriptionClock): { kind: StepKind; on: string } | null {
  if (subscription.status !== "active") return null;
  const {open, paidUntil} = subscription;
  if (!open) return paidUntil ? {kind: "invoice", on: addDays(paidUntil, -REMINDER_DAYS)} : null;
  if (open.stage === "issued") return {kind: "remind", on: addDays(open.dueOn, -REMINDER_DAYS)};
  if (open.stage === "reminded") return {kind: "due", on: open.dueOn};
  return {kind: "pause", on: addDays(lastDayOn(open.dueOn), 1)};
}

/**
 * The subscription after its open invoice is paid. Money that arrived after
 * the applications were paused starts a new period on the day it arrived:
 * nobody pays for days they could not use.
 */
export function afterPayment(subscription: SubscriptionClock, receivedOn: string): { clock: SubscriptionClock; from: string; to: string } {
  const open = subscription.open;
  const restart = subscription.status === "paused" && open !== null && receivedOn > lastDayOn(open.dueOn);
  const startDate = restart ? receivedOn : subscription.startDate;
  const periods = restart ? 1 : subscription.periods + 1;
  const {from, to} = periodDays(startDate, subscription.period, periods);
  return {clock: {...subscription, status: "active", startDate, periods, paidUntil: to, open: null}, from, to};
}

export type ShownStatus = "waiting" | "active" | "late" | "paused" | "ended";

/** What people see: waiting for the first payment, active, late, paused or ended. */
export function shownStatus(subscription: SubscriptionClock, today: string): ShownStatus {
  if (subscription.status !== "active") return subscription.status;
  if (subscription.open && today > subscription.open.dueOn) return "late";
  return subscription.paidUntil ? "active" : "waiting";
}

/** The tax inside an amount that includes it. Francs have no cents. */
export function includedTax(total: number, rate: number | null, currency: PriceCurrency): { net: number; tax: number } {
  if (!rate) return {net: total, tax: 0};
  const unit = currency === "XAF" ? 1 : 100;
  const net = Math.round(total / (1 + rate / 100) * unit) / unit;
  return {net, tax: Math.round((total - net) * unit) / unit};
}

export function money(amount: number, currency: PriceCurrency, language: "en" | "fr"): string {
  const [whole, cents] = amount.toFixed(currency === "XAF" ? 0 : 2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, language === "fr" ? " " : ",");
  if (currency === "XAF") return `${grouped} FCFA`;
  return language === "fr" ? `${grouped},${cents} $ US` : `$${grouped}.${cents}`;
}

/** "ZB-INV-2027-0001" and "ZB-REC-2027-0001": one series a year, without gaps. */
export const documentNumber = (series: "INV" | "REC", year: string, count: number): string => `ZB-${series}-${year}-${pad(count, 4)}`;

/** The same reference typed with other spaces or capitals is the same payment. */
export const referenceKey = (method: PaymentMethod, reference: string): string => `${method}:${reference.toUpperCase().replace(/[^\p{L}\p{N}]/gu, "")}`;

/**
 * The applications a package pays for, as kept under
 * organizations/{id}/applications. Learning is sold as one application and
 * kept as several.
 */
export function paidApplications(applications: readonly string[]): string[] {
  const parts = applications.flatMap((id) => id === "learning" ? ["courses", "test-center"] : [id]);
  return [...new Set(parts)].filter((id) => id !== "core" && id !== "configuration");
}

/** Those to switch off now. Test Center stays on while Courses, paid otherwise, needs it for its exams. */
export function applicationsToPause(applications: readonly string[], statusOf: (id: string) => string): string[] {
  const paid = paidApplications(applications);
  return paid.filter((id) => statusOf(id) === "active" && !(id === "test-center" && !paid.includes("courses") && statusOf("courses") === "active"));
}
