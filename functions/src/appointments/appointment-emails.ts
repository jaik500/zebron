/* eslint-disable max-len */
import { Firestore, Transaction, getFirestore } from "firebase-admin/firestore";

import { EMAIL_FREE_DAILY_LIMIT } from "../email-usage";
import { getUsageSettings, organizationEmailsToday } from "../usage-meter";

/**
 * Appointment emails (English or French, in the language the guest booked in).
 *
 * They go through the platform email outbox (organizationEmailOutbox, sent by
 * processOrganizationInvitationEmails through Resend within a minute).
 *
 * Resend's free plan allows 100 emails a day for the whole platform, so:
 * - confirmations, changes and cancellations always go out (the guest needs them);
 * - reminders and the business's "new booking" notice go out only while
 *   there is room left today (REMINDER_RESERVE stays free for everything else).
 */

export type AppointmentEmailKind = "confirmed" | "pending" | "approved" | "declined" | "rescheduled" | "cancelled" | "cancelled_by_business" | "reminder" | "business_new";

export interface AppointmentEmailInput {
  kind: AppointmentEmailKind;
  language: "en" | "fr";
  to: string;
  businessName: string;
  businessPhone: string;
  businessAddress: string;
  serviceName: string;
  staffName: string;
  start: number;
  durationMinutes: number;
  timeZone: string;
  customerName: string;
  /** The guest's private link to cancel or reschedule (not for business emails). */
  manageUrl?: string;
  cancellationCutoffHours?: number;
  /** For business emails: the customer's contact details and notes. */
  customerEmail?: string;
  customerPhone?: string;
  notes?: string;
  /** Where it happens (default: at the business). */
  location?: "in_person" | "phone" | "video";
  meetingUrl?: string;
  /** The service's booking question and the customer's answer. */
  question?: string;
  answer?: string;
  /** A message from the business (declined or cancelled by the business). */
  reason?: string;
}

/** Emails kept free each day for the rest of the platform. */
export const APPOINTMENT_EMAIL_RESERVE = 30;

const DEFAULT_APP_BASE_URL = "https://zebron.org";

export function appBaseUrl(): string {
  return (process.env["APP_BASE_URL"]?.trim() || DEFAULT_APP_BASE_URL).replace(/\/+$/, "");
}

export function manageUrl(slug: string, appointmentId: string, token: string): string {
  return `${appBaseUrl()}/book/${encodeURIComponent(slug)}/manage/${encodeURIComponent(appointmentId)}?t=${encodeURIComponent(token)}`;
}

/** "Tuesday, December 1, 2026 at 9:00 AM" in the business's time zone. */
export function formatWhen(start: number, timeZone: string, language: "en" | "fr"): string {
  const locale = language === "fr" ? "fr-CA" : "en-US";
  const date = new Intl.DateTimeFormat(locale, { timeZone, weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(start);
  const time = new Intl.DateTimeFormat(locale, { timeZone, hour: "numeric", minute: "2-digit" }).format(start);
  return language === "fr" ? `${date} à ${time}` : `${date} at ${time}`;
}

const TEXT = {
  en: {
    confirmed: ["Your appointment is confirmed", "Your appointment with {business} is confirmed."],
    pending: ["We received your booking request", "{business} received your request. You'll get another email once they confirm it."],
    approved: ["Your appointment is confirmed", "{business} confirmed your appointment."],
    rescheduled: ["Your appointment was moved", "Your appointment with {business} now takes place at the time below."],
    cancelled: ["Your appointment was cancelled", "Your appointment with {business} was cancelled."],
    cancelled_by_business: ["Your appointment was cancelled", "{business} had to cancel your appointment. Please contact them or book another time."],
    declined: ["Your booking request wasn't accepted", "{business} couldn't accept your booking request. Please choose another time or contact them."],
    reminder: ["Reminder: your appointment tomorrow", "This is a reminder of your appointment with {business}."],
    business_new: ["New booking: {customer}", "{customer} booked online."],
    hello: "Hello {name},",
    service: "Service",
    with: "With",
    when: "When",
    duration: "{0} min",
    where: "Where",
    phone: "Phone",
    manage: "Cancel or change your appointment",
    cutoff: "Changes online are possible up to {0} hours before the appointment. After that, please call the business.",
    customer: "Customer",
    email: "Email",
    notes: "Notes",
    footer: "Sent by Zebron on behalf of {business}. You received this because this email address was used to book.",
    footerZebron: "Sent by Zebron. You received this because this email address was used to book.",
    bookAgain: "Book again",
    byPhone: "By phone: {business} will call you at {phone}.",
    byPhoneBusiness: "By phone: call the customer.",
    online: "Online",
    join: "Join the meeting",
    onlineLater: "Online: the meeting link will be sent before the appointment.",
    message: "Message from {business}",
  },
  fr: {
    confirmed: ["Votre rendez-vous est confirmé", "Votre rendez-vous chez {business} est confirmé."],
    pending: ["Nous avons reçu votre demande", "{business} a reçu votre demande. Vous recevrez un autre courriel dès qu'elle sera confirmée."],
    approved: ["Votre rendez-vous est confirmé", "{business} a confirmé votre rendez-vous."],
    rescheduled: ["Votre rendez-vous a été déplacé", "Votre rendez-vous chez {business} a lieu maintenant à l'heure ci-dessous."],
    cancelled: ["Votre rendez-vous a été annulé", "Votre rendez-vous chez {business} a été annulé."],
    cancelled_by_business: ["Votre rendez-vous a été annulé", "{business} a dû annuler votre rendez-vous. Veuillez les contacter ou réserver un autre moment."],
    declined: ["Votre demande de réservation n'a pas été acceptée", "{business} n'a pas pu accepter votre demande. Veuillez choisir un autre moment ou les contacter."],
    reminder: ["Rappel : votre rendez-vous demain", "Petit rappel de votre rendez-vous chez {business}."],
    business_new: ["Nouvelle réservation : {customer}", "{customer} a réservé en ligne."],
    hello: "Bonjour {name},",
    service: "Service",
    with: "Avec",
    when: "Quand",
    duration: "{0} min",
    where: "Où",
    phone: "Téléphone",
    manage: "Annuler ou modifier votre rendez-vous",
    cutoff: "Les modifications en ligne sont possibles jusqu'à {0} heures avant le rendez-vous. Ensuite, veuillez appeler l'entreprise.",
    customer: "Client",
    email: "Courriel",
    notes: "Notes",
    footer: "Envoyé par Zebron au nom de {business}. Vous recevez ce courriel parce que cette adresse a servi à réserver.",
    footerZebron: "Envoyé par Zebron. Vous recevez ce courriel parce que cette adresse a servi à réserver.",
    bookAgain: "Réserver de nouveau",
    byPhone: "Par téléphone : {business} vous appellera au {phone}.",
    byPhoneBusiness: "Par téléphone : appelez le client.",
    online: "En ligne",
    join: "Rejoindre la réunion",
    onlineLater: "En ligne : le lien de la réunion sera envoyé avant le rendez-vous.",
    message: "Message de {business}",
  },
} as const;

function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[character] ?? character);
}

export function buildAppointmentEmail(input: AppointmentEmailInput): { subject: string; text: string; html: string } {
  // Business notices are in the business's language; the rest in the guest's.
  const words = TEXT[input.language];
  const values = { business: input.businessName, customer: input.customerName, name: input.customerName, phone: input.customerPhone ?? "" };
  const [subjectTemplate, introTemplate] = words[input.kind];
  const subject = `${fill(subjectTemplate, values)} · ${input.businessName}`.slice(0, 200);
  const intro = fill(introTemplate, values);
  const when = formatWhen(input.start, input.timeZone, input.language);
  const forBusiness = input.kind === "business_new";
  const cancelled = input.kind === "cancelled" || input.kind === "cancelled_by_business" || input.kind === "declined";

  const rows: [string, string][] = [
    [words.service, `${input.serviceName} (${words.duration.replace("{0}", String(input.durationMinutes))})`],
    ...(input.staffName ? [[words.with, input.staffName] as [string, string]] : []),
    [words.when, when],
    ...whereRows(input, words, values, forBusiness, cancelled),
    ...(!forBusiness && cancelled && input.reason ? [[fill(words.message, values), input.reason] as [string, string]] : []),
    ...(!forBusiness && input.businessPhone ? [[words.phone, input.businessPhone] as [string, string]] : []),
    ...(forBusiness ? [
      [words.customer, input.customerName] as [string, string],
      ...(input.customerEmail ? [[words.email, input.customerEmail] as [string, string]] : []),
      ...(input.customerPhone ? [[words.phone, input.customerPhone] as [string, string]] : []),
      ...(input.notes ? [[words.notes, input.notes] as [string, string]] : []),
      ...(input.question && input.answer ? [[input.question, input.answer] as [string, string]] : []),
    ] : []),
  ];
  const joinUrl = !cancelled && input.location === "video" && input.meetingUrl ? input.meetingUrl : "";
  const showManage = !forBusiness && !cancelled && !!input.manageUrl;
  const cutoff = showManage && input.cancellationCutoffHours ? words.cutoff.replace("{0}", String(input.cancellationCutoffHours)) : "";
  // Zebron's own bookings: no "on behalf of Zebron".
  const footer = forBusiness ? "" : /^zebron\b/i.test(input.businessName.trim()) ? words.footerZebron : fill(words.footer, values);

  const text = [
    forBusiness ? "" : fill(words.hello, values),
    intro,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    joinUrl ? `${words.join}: ${joinUrl}` : "",
    showManage ? `${words.manage}: ${input.manageUrl}` : "",
    cutoff,
    "",
    footer,
  ].filter((line, index, all) => line !== "" || (all[index - 1] ?? "") !== "").join("\n").trim();

  const html = `<!doctype html><html><body style="margin:0;background:#f4f7f7;font-family:Arial,Helvetica,sans-serif;color:#1f2933">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<div style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #dde7e7">
<div style="background:#0f766e;color:#ffffff;padding:18px 24px;font-size:18px;font-weight:bold">${escapeHtml(input.businessName)}</div>
<div style="padding:24px">
${forBusiness ? "" : `<p style="margin:0 0 12px">${escapeHtml(fill(words.hello, values))}</p>`}
<p style="margin:0 0 20px;font-size:16px">${escapeHtml(intro)}</p>
<table role="presentation" style="width:100%;border-collapse:collapse;font-size:14px">
${rows.map(([label, value]) => `<tr><td style="padding:6px 12px 6px 0;color:#52606d;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td><td style="padding:6px 0;font-weight:bold${cancelled ? ";text-decoration:line-through" : ""}">${escapeHtml(value)}</td></tr>`).join("\n")}
</table>
${joinUrl ? `<p style="margin:24px 0 0"><a href="${escapeHtml(joinUrl)}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold">${escapeHtml(words.join)}</a></p>` : ""}
${showManage ? `<p style="margin:24px 0 8px"><a href="${escapeHtml(input.manageUrl ?? "")}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold">${escapeHtml(words.manage)}</a></p>` : ""}
${cutoff ? `<p style="margin:8px 0 0;font-size:12px;color:#52606d">${escapeHtml(cutoff)}</p>` : ""}
</div></div>
${footer ? `<p style="font-size:11px;color:#7b8794;margin:16px 4px 0">${escapeHtml(footer)}</p>` : ""}
</div></body></html>`;

  return { subject, text, html };
}

type Words = (typeof TEXT)["en"] | (typeof TEXT)["fr"];

/**
 * The same message as plain text for WhatsApp (sent by staff from their
 * own WhatsApp through a wa.me link). *bold* is WhatsApp formatting.
 */
export function buildWhatsAppText(input: AppointmentEmailInput): string {
  const words = TEXT[input.language];
  const values = { business: input.businessName, customer: input.customerName, name: input.customerName, phone: input.customerPhone ?? "" };
  const [titleTemplate, introTemplate] = words[input.kind];
  const cancelled = input.kind === "cancelled" || input.kind === "cancelled_by_business" || input.kind === "declined";
  const lines = [
    `*${fill(titleTemplate, values)}*`,
    fill(words.hello, values),
    fill(introTemplate, values),
    "",
    `${words.service}: ${input.serviceName} (${words.duration.replace("{0}", String(input.durationMinutes))})`,
    ...(input.staffName ? [`${words.with}: ${input.staffName}`] : []),
    `${words.when}: ${formatWhen(input.start, input.timeZone, input.language)}`,
    ...whereRows(input, words, values, false, cancelled).map(([label, value]) => `${label}: ${value}`),
    ...(cancelled && input.reason ? [`${fill(words.message, values)}: ${input.reason}`] : []),
    ...(!cancelled && input.location === "video" && input.meetingUrl ? ["", `${words.join}: ${input.meetingUrl}`] : []),
    ...(!cancelled && input.manageUrl ? ["", `${words.manage}: ${input.manageUrl}`] : []),
    "",
    `— ${input.businessName}`,
  ];
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** The "Where" row: the business's address, a phone call, or online. */
function whereRows(input: AppointmentEmailInput, words: Words, values: Record<string, string>, forBusiness: boolean, cancelled: boolean): [string, string][] {
  if (input.location === "phone") {
    return [[words.where, forBusiness ? words.byPhoneBusiness : fill(words.byPhone, values)]];
  }
  if (input.location === "video") {
    if (forBusiness || cancelled) return [[words.where, words.online]];
    return [[words.where, input.meetingUrl ? `${words.online}: ${input.meetingUrl}` : words.onlineLater]];
  }
  return !forBusiness && input.businessAddress ? [[words.where, input.businessAddress]] : [];
}

/** The outbox record for one email (the outbox worker sends it). */
function outboxRecord(input: AppointmentEmailInput, organizationId: string, appointmentId: string) {
  const message = buildAppointmentEmail(input);
  const at = new Date();
  return {
    type: `appointment_${input.kind}`,
    organizationId,
    appointmentId,
    recipientEmail: input.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
    status: "pending",
    attemptCount: 0,
    createdAt: at,
    updatedAt: at,
    sentAt: null,
    lastAttemptAt: null,
    nextAttemptAt: at,
    leaseExpiresAt: null,
    lastError: null,
  };
}

/** Adds the email to the outbox inside a transaction (sent only if the transaction succeeds). */
export function queueAppointmentEmail(db: Firestore, transaction: Transaction, input: AppointmentEmailInput, organizationId: string, appointmentId: string): void {
  if (!input.to.includes("@")) return;
  transaction.set(db.collection("organizationEmailOutbox").doc(), outboxRecord(input, organizationId, appointmentId));
}

/** Adds the email to the outbox outside a transaction. */
export async function sendAppointmentEmail(input: AppointmentEmailInput, organizationId: string, appointmentId: string): Promise<void> {
  if (!input.to.includes("@")) return;
  await getFirestore().collection("organizationEmailOutbox").add(outboxRecord(input, organizationId, appointmentId));
}

/** Emails one organization may still send today under the per-organization share (Admin → Usage); Infinity = no share set. */
export async function organizationShareRoom(organizationId: string): Promise<number> {
  const { emailDailySharePerOrganization: share } = await getUsageSettings();
  if (!share) return Number.POSITIVE_INFINITY;
  const [sent, queued] = await Promise.all([
    organizationEmailsToday(organizationId),
    getFirestore().collection("organizationEmailOutbox").where("organizationId", "==", organizationId).where("status", "==", "pending").count().get(),
  ]);
  return Math.max(0, share - sent - queued.data().count);
}

/**
 * Emails still free today for optional appointment emails (reminders,
 * business notices): the platform's room, and the organization's share when given.
 */
export async function optionalEmailRoom(organizationId?: string): Promise<number> {
  if (organizationId) {
    const [platform, share] = await Promise.all([optionalEmailRoom(), organizationShareRoom(organizationId)]);
    return Math.min(platform, share);
  }
  const day = new Date().toISOString().slice(0, 10);
  const [usage, queued] = await Promise.all([
    getFirestore().doc(`platformEmailUsage/day-${day}`).get(),
    getFirestore().collection("organizationEmailOutbox").where("status", "==", "pending").count().get(),
  ]);
  const used = Number(usage.get("sent") ?? 0) + queued.data().count;
  return Math.max(0, EMAIL_FREE_DAILY_LIMIT - APPOINTMENT_EMAIL_RESERVE - used);
}
