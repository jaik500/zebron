/* eslint-disable max-len */
/**
 * Shared reviews and feedback (ZEB-PLT-ARC-006): what a review may hold, who
 * may write one, what is held for a person to read, and how the totals
 * change. Pure, so it is unit tested (tests/unit/reviews-policy.test.ts);
 * the callables in reviews.ts use it. Client copy of the tags, reasons and
 * limits: src/app/shared/reviews/review.model.ts.
 */

export const REVIEW_TYPES = ["course", "market-seller", "service"] as const;
export type ReviewType = typeof REVIEW_TYPES[number];

export const REVIEW_TAGS: Record<ReviewType, readonly string[]> = {
  "course": ["clear", "exercises", "pace", "too-fast", "too-hard", "too-easy"],
  "market-seller": ["as-described", "quick-replies", "fair-price", "friendly", "slow-replies", "not-as-described"],
  "service": ["good-work", "on-time", "quick-replies", "fair-price", "late", "not-as-agreed"],
};
export const MAX_TAGS = 3;
export const TEXT_MIN = 20;
export const TEXT_MAX = 800;
export const NOTE_MAX = 800;
export const REPLY_MAX = 500;
/** Percent of the lessons done before a public review. */
export const COURSE_REVIEW_PERCENT = 50;
/** Reviews one person may write or change in a day before the next ones are held, then refused. */
export const HOLD_AFTER_PER_DAY = 5;
export const REFUSE_AFTER_PER_DAY = 15;
/** New reviews on one item within an hour before the next ones are held. */
export const HOLD_AFTER_PER_ITEM_HOUR = 15;
export const NEW_ACCOUNT_DAYS = 7;

/** published: everyone who may see the item; held: waits for a person; hidden and rejected: only the author and Zebron. */
export type ReviewStatus = "published" | "held" | "hidden" | "rejected";
export type HeldReason = "contact" | "language" | "many" | "burst" | "new-account" | "hidden-before" | "reported" | "young-seller";

export const REPORT_REASONS = ["insult", "private", "young-person", "not-customer", "spam", "other"] as const;
/** Why a review is reported, hidden or rejected. A low rating is not one of them, on purpose. */
export type ReportReason = typeof REPORT_REASONS[number];

export type Checked<T> = {ok: true; value: T} | {ok: false; message: string};

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max) : "";

const EMAIL = /[A-Z0-9._%+-]+\s?@\s?[A-Z0-9-]+(?:\.[A-Z0-9-]+)+/gi;
const LINK = /\b(?:https?:\/\/|www\.)\S+|\b[A-Z0-9-]{2,}\.(?:com|org|net|cm|fr|io|me|co|info|biz|app|shop|link|ly)\b(?:\/\S*)?/gi;
/** Digits with spaces, dots, dashes or brackets between them; counted below, so prices and dates pass. */
const DIGITS = /\+?\(?\d(?:[ .\-()]{0,2}\d){7,14}/g;

function isPhone(match: string): boolean {
  const digits = match.replace(/\D/g, "");
  // 2026-12-04 and 04.12.2026 are dates.
  if (/^(?:\d{4}[-.]\d{2}[-.]\d{2}|\d{2}[-.]\d{2}[-.]\d{4})$/.test(match.trim())) return false;
  return digits.length >= 8 && digits.length <= 15;
}

/** Whether a text holds a phone number, an email address or a link. */
export function hasContact(value: string): boolean {
  return value.search(EMAIL) >= 0 || value.search(LINK) >= 0 || (value.match(DIGITS) ?? []).some(isPhone);
}

/** The text with contact details replaced: the only change an administrator may make to someone's words. */
export function withoutContact(value: string): string {
  const removed = "[removed by Zebron]";
  return value.replace(EMAIL, removed).replace(LINK, removed).replace(DIGITS, (match) => isPhone(match) ? removed : match);
}

/**
 * Plain insults and threats in English and French. Kept short: they only
 * send a review to a person, and anything subtler is for reports.
 */
const HARD_WORDS = new Set([
  "idiot", "idiots", "idiote", "stupid", "moron", "bastard", "bitch", "asshole", "fuck", "fucking", "shit",
  "imbecile", "connard", "connards", "connasse", "salaud", "salope", "encule", "pute", "merde", "batard",
]);
const THREATS = ["kill you", "i will find you", "te tuer", "vous tuer", "vais te retrouver"];

/** Whether a text holds a plain insult or threat. */
export function hasHardLanguage(value: string): boolean {
  const words = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z]+/);
  const plain = words.join(" ");
  return words.some((word) => HARD_WORDS.has(word)) || THREATS.some((threat) => plain.includes(threat));
}

export interface ReviewFields {
  rating: number;
  tags: string[];
  text: string;
  language: "en" | "fr";
}

/**
 * The public part of a review from the form.
 * @param {ReviewType} type What is reviewed.
 * @param {Record<string, unknown>} input From the form.
 * @return {Checked} The fields to store, or why not.
 */
export function checkReview(type: ReviewType, input: Record<string, unknown>): Checked<ReviewFields> {
  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return {ok: false, message: "Choose a rating from 1 to 5 stars."};
  const body = text(input.text, TEXT_MAX);
  if (body && body.length < TEXT_MIN) return {ok: false, message: "Write at least 20 characters, or leave the text empty."};
  const tags = (Array.isArray(input.tags) ? input.tags : [])
    .filter((tag, index, all): tag is string => typeof tag === "string" && REVIEW_TAGS[type].includes(tag) && all.indexOf(tag) === index)
    .slice(0, MAX_TAGS);
  return {ok: true, value: {rating, tags, text: body, language: input.language === "fr" ? "fr" : "en"}};
}

/** The private note ("" when there is none). */
export function checkNote(value: unknown): string {
  return text(value, NOTE_MAX);
}

/** A public reply ("" removes it). Replies hold no contact details or insults either. */
export function checkReply(value: unknown): Checked<string> {
  const reply = text(value, REPLY_MAX);
  if (hasContact(reply)) return {ok: false, message: "Leave out phone numbers, email addresses and links."};
  if (hasHardLanguage(reply)) return {ok: false, message: "Keep the reply polite: everyone can read it."};
  return {ok: true, value: reply};
}

export interface CourseEvidence {
  percent: number;
  completed: boolean;
}

/** The best progress of the course's copies (a learner may have taken the French one). */
export function bestProgress(records: readonly (Record<string, unknown> | undefined)[]): CourseEvidence | null {
  let best: CourseEvidence | null = null;
  for (const record of records) {
    if (!record) continue;
    const completed = record.status === "completed";
    const percent = completed ? 100 : Number.isFinite(Number(record.percent)) ? Number(record.percent) : 0;
    if (!best || percent > best.percent) best = {percent, completed};
  }
  return best;
}

/** How the author knows the item. purchase: the seller named them as the buyer; contacted: they wrote and got an answer. */
export type Evidence = "finished" | "halfway" | "purchase" | "contacted";

/** Who sells a Market item: the company page it is listed under (c-), or the member (m-). */
export function sellerKeyOf(item: Record<string, unknown>): string {
  const company = item.company as {id?: unknown} | null | undefined;
  return typeof company?.id === "string" && company.id ? `c-${company.id}` : `m-${String(item.sellerId ?? "")}`;
}

/** Whether the seller wrote anything after the buyer's first message about the item. */
export function answeredAfter(laterSenders: readonly string[], sellerId: string): boolean {
  return !!sellerId && laterSenders.includes(sellerId);
}

/** What the label on the review says, or null when only private feedback is open. */
export function courseEvidence(progress: CourseEvidence | null): Evidence | null {
  if (!progress) return null;
  if (progress.completed) return "finished";
  return progress.percent >= COURSE_REVIEW_PERCENT ? "halfway" : null;
}

/** Why a review waits for a person, or null when it is published at once. Never because of the stars. */
export function heldReason(facts: {
  text: string;
  before: ReviewStatus | null;
  writtenToday: number;
  itemThisHour: number;
  accountAgeDays: number;
}): HeldReason | null {
  if (hasContact(facts.text)) return "contact";
  if (hasHardLanguage(facts.text)) return "language";
  if (facts.before === "hidden" || facts.before === "rejected" || facts.before === "held") return "hidden-before";
  if (facts.accountAgeDays < NEW_ACCOUNT_DAYS) return "new-account";
  if (facts.writtenToday >= HOLD_AFTER_PER_DAY) return "many";
  if (facts.itemThisHour >= HOLD_AFTER_PER_ITEM_HOUR) return "burst";
  return null;
}

/**
 * Whether a report hides the review until a person reads it: private details
 * or a young person's safety, unless the report comes from the reviewed side
 * or an administrator has already cleared this version.
 */
export function reportHides(reason: ReportReason, fromReviewedSide: boolean, cleared: boolean): boolean {
  return (reason === "private" || reason === "young-person") && !fromReviewedSide && !cleared;
}

/** "Paul D.": first name and the initial of the last. */
export function publicName(user: Record<string, unknown> | undefined): string {
  const word = (value: unknown) => typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  const parts = word(user?.displayName).split(" ").filter(Boolean);
  const first = word(user?.preferredName) || word(user?.firstName) || parts[0] || "";
  const last = word(user?.lastName) || (parts.length > 1 ? parts[parts.length - 1] : "");
  // A sign-in name such as an email address is never shown.
  if (!first || first.includes("@")) return "Zebron member";
  return last && !last.includes("@") ? `${first.slice(0, 40)} ${last[0].toUpperCase()}.` : first.slice(0, 40);
}

/** What a review adds to the totals (null when it is not published). */
export interface Counted {
  rating: number;
  tags: string[];
}

export interface Totals {
  count: number;
  sum: number;
  stars: Record<string, number>;
  tags: Record<string, number>;
}

/** Stored totals, cleaned. */
export function readTotals(data: Record<string, unknown> | undefined): Totals {
  const whole = (value: unknown) => Number.isFinite(Number(value)) ? Math.max(0, Math.round(Number(value))) : 0;
  const map = (value: unknown) => Object.fromEntries(
    Object.entries(value && typeof value === "object" ? value as Record<string, unknown> : {}).map(([key, n]) => [key, whole(n)]));
  return {count: whole(data?.count), sum: whole(data?.sum), stars: map(data?.stars), tags: map(data?.tags)};
}

/**
 * The totals after one review changed.
 * @param {Totals} totals Before.
 * @param {Counted | null} before What the review counted before.
 * @param {Counted | null} after What it counts now.
 * @return {Totals} After.
 */
export function changeTotals(totals: Totals, before: Counted | null, after: Counted | null): Totals {
  const next: Totals = {count: totals.count, sum: totals.sum, stars: {...totals.stars}, tags: {...totals.tags}};
  const add = (counted: Counted | null, by: 1 | -1) => {
    if (!counted) return;
    next.count = Math.max(0, next.count + by);
    next.sum = Math.max(0, next.sum + by * counted.rating);
    next.stars[counted.rating] = Math.max(0, (next.stars[counted.rating] ?? 0) + by);
    for (const tag of counted.tags) next.tags[tag] = Math.max(0, (next.tags[tag] ?? 0) + by);
  };
  add(before, -1);
  add(after, 1);
  return next;
}

/** The copy kept on the item, so lists need no extra read. */
export function itemRating(totals: Totals): {average: number; count: number} {
  return {average: totals.count ? Math.round((totals.sum / totals.count) * 10) / 10 : 0, count: totals.count};
}

// ------------------------------------------------------------------
// Reviews of Zebron on the home page (siteReviews)
// ------------------------------------------------------------------

export interface SiteReviewFields {
  displayName: string;
  about: string;
  rating: number;
  text: string;
}

/** A home page review from the form. */
export function checkSiteReview(input: Record<string, unknown>): Checked<SiteReviewFields> {
  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return {ok: false, message: "Choose a rating from 1 to 5 stars."};
  const body = text(input.text, TEXT_MAX);
  if (body.length < TEXT_MIN) return {ok: false, message: "Write at least 20 characters."};
  const displayName = text(input.displayName, 60);
  if (!displayName) return {ok: false, message: "Enter the name to show with your review."};
  return {ok: true, value: {displayName, about: text(input.about, 80), rating, text: body}};
}
