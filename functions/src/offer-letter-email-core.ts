/* eslint-disable max-len */
/**
 * Sending an offer letter by email (ZEB-PLT-ARC-004 §12): choices, wording
 * and limits, no Firebase. Used by offer-letter-email.ts and unit-tested in
 * tests/unit/offer-letter-email.test.ts.
 *
 * Owner decision (1 January 2027): Zebron emails a letter only when a person
 * presses "Send by email" and confirms. Nothing is sent by itself, and a
 * change of status still sends the candidate nothing.
 */
import { OfferLetterText, letterDate } from "./offer-letter-text";

/** New emails of one letter, and of all of an organization's letters, in a day (UTC). */
export const MAX_SENDS_PER_LETTER_PER_DAY = 3;
export const MAX_LETTERS_PER_ORGANIZATION_PER_DAY = 20;
/** Emails of the day's allowance kept for sign-in and security emails. */
export const OFFER_EMAIL_RESERVE = 10;
/** How many past emails the letter remembers (the exact copies are all kept). */
export const MAX_EMAILS_LISTED = 10;
/** A send still "sending" after this long was interrupted and may be tried again. */
export const SENDING_TIMEOUT_MS = 2 * 60 * 1000;

/** What resendFetch answers outside production when nobody may be emailed (environment.ts). */
export const NOT_SENT_ID = "not-sent-outside-production";

export type OfferEmailStatus = "sending" | "sent" | "test" | "failed" | "not_delivered";

/** One email of a letter, as kept on the letter and shown in the window. */
export interface OfferEmailEntry {
  id: string;
  revision: number;
  at: number;
  byUid: string;
  byName: string;
  to: string;
  senderName: string;
  replyTo: string;
  status: OfferEmailStatus;
}

export interface OfferEmailSender {
  /** "main", a departmental mailbox key, "self" (replies to the person) or "zebron". */
  id: string;
  /** The name the candidate sees. */
  name: string;
  replyTo: string;
}

/** Departmental mailboxes meant for hiring, in the order they are preferred. */
const HR_KEYS = ["hr", "rh", "human-resources", "ressources-humaines", "recruitment", "recrutement", "hiring", "jobs", "careers", "emplois"];

/** The sender chosen first: the HR mailbox when the person may use it, else the first one. */
export function defaultSenderId(senders: readonly OfferEmailSender[]): string {
  for (const key of HR_KEYS) {
    if (senders.some((sender) => sender.id === key)) return key;
  }
  return senders[0]?.id ?? "";
}

/** A name safe in an email's From line. */
export function displayName(name: string): string {
  return name.replace(/[\r\n"<>,;\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export function isEmailAddress(email: string): boolean {
  return email.length <= 254 && /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(email);
}

/** How many more offer letters may go today: the day's allowance less what was used and the reserve. */
export function allowanceLeft(dailyLimit: number, sent: number, received: number): number {
  return Math.max(0, dailyLimit - OFFER_EMAIL_RESERVE - sent - received);
}

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c] as string);
}

/** The short email around the letter, in the letter's language. It never mentions the pay: that is only in the PDF. */
export function offerEmail(letter: OfferLetterText): { subject: string; text: string; html: string } {
  const fr = letter.language === "fr";
  const reply = letterDate(letter.replyBy, letter.language);
  const paragraphs = fr ? [
    `Bonjour ${letter.candidateName},`,
    `Vous trouverez ci-joint notre lettre d’offre pour le poste de ${letter.jobTitle} au sein de ${letter.employerName}.`,
    `Merci de nous répondre au plus tard le ${reply}. Pour accepter, signez la lettre et renvoyez-en un exemplaire en répondant à cet e-mail.`,
  ] : [
    `Dear ${letter.candidateName},`,
    `Please find attached our offer letter for the position of ${letter.jobTitle} at ${letter.employerName}.`,
    `Please answer by ${reply}. To accept, sign the letter and send a copy back by replying to this email.`,
  ];
  const signature = [fr ? "Cordialement," : "Yours sincerely,", letter.signatoryName, letter.signatoryTitle, letter.employerName].filter(Boolean);
  return {
    subject: (fr ? `Offre d’emploi : ${letter.jobTitle}` : `Job offer: ${letter.jobTitle}`).replace(/\s+/g, " ").slice(0, 200),
    text: [...paragraphs, signature.join("\n")].join("\n\n"),
    html: [...paragraphs.map((p) => `<p>${escape(p)}</p>`), `<p>${signature.map(escape).join("<br>")}</p>`].join(""),
  };
}

/** The attachment's name, e.g. offer-letter-aicha-n-rev2.pdf (as offerLetterFileName in the browser). */
export function offerPdfName(letter: OfferLetterText, revision: number): string {
  const slug = letter.candidateName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return `${letter.language === "fr" ? "lettre-offre" : "offer-letter"}-${slug || "candidate"}-rev${revision}.pdf`;
}

/** Resend's delivery events that mean the candidate did not get the email. */
export const FAILED_DELIVERY_EVENTS = ["email.bounced", "email.failed", "email.suppressed"];
