/* eslint-disable max-len */
/**
 * Offer letters (ZEB-PLT-ARC-004 phase 3): checks and shapes, no Firebase.
 * Used by offer-letters.ts (jobApplicationAction) and unit-tested in
 * tests/unit/offer-letters.test.ts.
 *
 * Owner decisions: Zebron generates the letter (23 December 2026) and emails
 * it only when a person presses "Send by email" and confirms (1 January 2027,
 * offer-letter-email.ts). Nothing is sent by itself.
 *
 * Access: owners and administrators (and Zebron platform administrators)
 * create and edit letters, because they hold the pay; managers open,
 * download and mark a finished letter as sent (they see the pay only in
 * the letter). Candidates never see it in the app.
 */
import { EMPLOYEE_TYPES, EmployeeType, PAY_CURRENCIES, PAY_PERIODS, PAY_RANK } from "./employees-core";

export const OFFER_LANGUAGES = ["en", "fr"] as const;
export type OfferLanguage = (typeof OFFER_LANGUAGES)[number];

/** Application statuses at which a letter can be made or changed. */
export const OFFER_LETTER_STATUSES = ["offer", "hired"] as const;

export interface OfferLetterPay {
  amount: number;
  currency: (typeof PAY_CURRENCIES)[number];
  period: (typeof PAY_PERIODS)[number];
}

export interface OfferLetterInput {
  language: OfferLanguage;
  candidateName: string;
  jobTitle: string;
  type: EmployeeType;
  /** Milliseconds. */
  startDate: number;
  pay: OfferLetterPay | null;
  placeOfWork: string;
  manager: string;
  /** Milliseconds: the candidate answers by this date. */
  replyBy: number;
  extraTerms: string;
  signatoryName: string;
  signatoryTitle: string;
  employerName: string;
  employerAddress: string;
  /** https only, or "". */
  employerLogoUrl: string;
}

const DAY = 86400000;
const text = (value: unknown, max: number): string => (typeof value === "string" ? value.trim().slice(0, max) : "");
const whole = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? Math.round(value) : NaN);

/** Owners and administrators (rank 4+) and platform administrators make and change letters. */
export function canEditOfferLetter(rank: number, isPlatformAdmin: boolean): boolean {
  return isPlatformAdmin || rank >= PAY_RANK;
}

export function offerLetterAllowed(status: unknown): boolean {
  return OFFER_LETTER_STATUSES.includes(String(status) as (typeof OFFER_LETTER_STATUSES)[number]);
}

/** Checks what the offer letter form sends. Error messages carry ZPLT-OFR-001. */
export function checkOfferLetterInput(data: unknown, now = Date.now()): { ok: true; value: OfferLetterInput } | { ok: false; error: string } {
  const input = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const fail = (error: string) => ({ ok: false as const, error: `${error} (ZPLT-OFR-001)` });
  const language = String(input["language"] ?? "") as OfferLanguage;
  if (!OFFER_LANGUAGES.includes(language)) return fail("Choose English or French for the letter.");
  const candidateName = text(input["candidateName"], 120);
  if (candidateName.length < 2) return fail("Give the candidate's name.");
  const jobTitle = text(input["jobTitle"], 120);
  if (jobTitle.length < 2) return fail("Give the job title.");
  const type = String(input["type"] ?? "") as EmployeeType;
  if (!EMPLOYEE_TYPES.includes(type)) return fail("Choose employee, contractor, intern or volunteer.");
  const startDate = whole(input["startDate"]);
  if (!Number.isFinite(startDate) || startDate < now - 31 * DAY || startDate > now + 366 * DAY) return fail("Choose a start date within the coming year.");
  const replyBy = whole(input["replyBy"]);
  if (!Number.isFinite(replyBy) || replyBy < now - DAY || replyBy > now + 366 * DAY) return fail("Choose a reply-by date from today on.");
  let pay: OfferLetterPay | null = null;
  const rawPay = input["pay"];
  if (rawPay && typeof rawPay === "object" && (rawPay as Record<string, unknown>)["amount"] !== null && (rawPay as Record<string, unknown>)["amount"] !== undefined) {
    const p = rawPay as Record<string, unknown>;
    const amount = typeof p["amount"] === "number" ? p["amount"] : NaN;
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e10) return fail("Check the pay amount.");
    const currency = String(p["currency"] ?? "") as OfferLetterPay["currency"];
    const period = String(p["period"] ?? "") as OfferLetterPay["period"];
    if (!PAY_CURRENCIES.includes(currency) || !PAY_PERIODS.includes(period)) return fail("Choose the pay currency and period.");
    pay = { amount: Math.round(amount * 100) / 100, currency, period };
  }
  const signatoryName = text(input["signatoryName"], 120);
  if (signatoryName.length < 2) return fail("Give the name of the person who signs the letter.");
  const employerName = text(input["employerName"], 160);
  if (employerName.length < 2) return fail("Give the employer's name.");
  const logo = text(input["employerLogoUrl"], 2048);
  return {
    ok: true,
    value: {
      language,
      candidateName,
      jobTitle,
      type,
      startDate,
      pay,
      placeOfWork: text(input["placeOfWork"], 200),
      manager: text(input["manager"], 120),
      replyBy,
      extraTerms: text(input["extraTerms"], 4000),
      signatoryName,
      signatoryTitle: text(input["signatoryTitle"], 120),
      employerName,
      employerAddress: text(input["employerAddress"], 300),
      employerLogoUrl: /^https:\/\//.test(logo) ? logo : "",
    },
  };
}

/** The job's type on Zebron's job board, as an employee type. */
export function employeeTypeFromJob(employmentType: unknown): EmployeeType {
  if (employmentType === "internship") return "intern";
  if (employmentType === "contract") return "contractor";
  return "employee";
}

/** Pay from the job's advertised pay (the top of the range), or null. */
export function payFromJob(compensation: unknown, country: unknown): OfferLetterPay | null {
  if (!compensation || typeof compensation !== "object") return null;
  const c = compensation as Record<string, unknown>;
  const amount = typeof c["max"] === "number" ? c["max"] : typeof c["min"] === "number" ? c["min"] : NaN;
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const period = PAY_PERIODS.includes(c["period"] as OfferLetterPay["period"]) ? (c["period"] as OfferLetterPay["period"]) : "month";
  const currency: OfferLetterPay["currency"] = c["currency"] === "USD" || (c["currency"] !== "XAF" && country !== "Cameroon" && country !== "CM") ? "USD" : "XAF";
  return { amount, currency, period };
}

/** What the review list shows about a letter (kept on jobApplicationReviews, never on the application). */
export function offerLetterSummary(letter: { revision: number; language: string; sentAt: number | null; sentByName: string; notDelivered?: boolean }): Record<string, unknown> {
  return { revision: letter.revision, language: letter.language, sentAt: letter.sentAt, sentByName: letter.sentByName, notDelivered: letter.notDelivered === true };
}
