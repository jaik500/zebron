/* eslint-disable max-len */
import "./firebase-admin";

import {createHash} from "node:crypto";
import {DocumentData, FieldValue, Firestore, Timestamp, Transaction, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {FunctionsErrorCode, HttpsError, onCall} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";

import {ownerEmails} from "./organization-owners";
import {requirePlatformAdministrator} from "./platform-admin-authorization";
import {LocalText, PRICE_CURRENCIES, PriceCurrency, PriceItem, hasPrice, priceItemTitle, readPublishedPricing} from "./pricing-core";
import {pushToPlatformAdmins} from "./push-notifications";
import {SubscriptionEmail, buildSubscriptionEmail} from "./subscription-emails";
import {
  BillingPeriod, OpenInvoice, PAYMENT_METHODS, PaymentMethod, StepKind, SubscriptionClock,
  addDays, afterPayment, applicationsToPause, documentNumber, dueDay, includedTax, lastDayOn, nextStep, paidApplications, periodDays,
  readDay, referenceKey, shownStatus, stageWhenSent, todayFor,
} from "./subscriptions-core";
import {isDemoOrganization} from "./demo/demo-core";

/**
 * Subscriptions paid by hand (ZEB-PLT-ARC-010). A platform administrator
 * starts a subscription and records each payment with its reference; the
 * daily check sends the invoices and reminders and pauses what stays unpaid.
 *
 *   subscriptions/{organizationId}       what the organization pays for, until when
 *   subscriptionInvoices/{number}        one per period; never changed except its status
 *   subscriptionPayments/{number}        one per receipt; a mistake is cancelled, never erased
 *   subscriptionReferences/{hash}        which receipt used a payment reference
 *   platformBilling/settings, /counters  the seller's details; the last number of each series
 *
 * None has a Firestore rule, so no browser reads or writes them. An
 * organization without a subscription is never touched.
 */

const REGION = "us-central1";
const PAUSED_BY = "system:subscription";
/** More than sixteen years of monthly invoices. */
const HISTORY = 200;
const LIST = 500;
const START_BACK_DAYS = 27;
const START_AHEAD_DAYS = 366;

const db = (): Firestore => getFirestore();
const text = (value: unknown, max = 200): string => typeof value === "string" ? value.trim().slice(0, max) : "";
const record = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const millis = (value: unknown): number | null => value instanceof Timestamp ? value.toMillis() : null;
const both = (value: unknown, max: number): LocalText => ({en: text(record(value)["en"], max), fr: text(record(value)["fr"], max)});
const organizationLink = (organizationId: string): string =>
  `${(process.env["APP_BASE_URL"]?.trim() || "https://zebron.org").replace(/\/+$/, "")}/partner/org/${organizationId}/contract`;

function refuse(code: FunctionsErrorCode, id: string, message: string): never {
  throw new HttpsError(code, `${message} (ZPLT-BIL-${id})`);
}

// ------------------------------------------------------------ settings

interface BillingSettings {
  legalName: string;
  address: string;
  taxId: string;
  email: string;
  /** Percent included in the prices, for each currency; null: no tax is shown. */
  taxRate: Record<PriceCurrency, number | null>;
  /** Shown on invoices and in emails. */
  howToPay: LocalText;
}

function readSettings(value: unknown): BillingSettings {
  const data = record(value);
  const rates = record(data["taxRate"]);
  const rate = (raw: unknown): number | null => typeof raw === "number" && raw > 0 && raw < 100 ? raw : null;
  return {
    legalName: text(data["legalName"], 120),
    address: text(data["address"], 300),
    taxId: text(data["taxId"], 60),
    email: text(data["email"], 120).toLowerCase(),
    taxRate: {XAF: rate(rates["XAF"]), USD: rate(rates["USD"])},
    howToPay: both(data["howToPay"], 800),
  };
}

const settingsRef = () => db().collection("platformBilling").doc("settings");
const countersRef = () => db().collection("platformBilling").doc("counters");
const subscriptionRef = (organizationId: string) => db().collection("subscriptions").doc(organizationId);
const invoiceRef = (number: string) => db().collection("subscriptionInvoices").doc(number);
const paymentRef = (number: string) => db().collection("subscriptionPayments").doc(number);
const applicationRef = (organizationId: string, id: string) => db().collection("organizations").doc(organizationId).collection("applications").doc(id);

// ------------------------------------------------------------ reading

const clockOf = (data: DocumentData): SubscriptionClock => ({
  status: data.status, period: data.period, startDate: data.startDate, periods: data.periods, paidUntil: data.paidUntil ?? null, open: data.open ?? null,
});

const invoiceView = (data: DocumentData) => ({
  number: data.number, issuedOn: data.issuedOn, dueOn: data.dueOn, from: data.from, to: data.to, lines: data.lines, currency: data.currency,
  total: data.total, net: data.net, tax: data.tax, taxRate: data.taxRate ?? null, status: data.status, cancelReason: data.cancelReason ?? null,
  receiptNumber: data.receiptNumber ?? null, seller: data.seller, customer: data.customer, packageName: data.packageName,
});

const paymentView = (data: DocumentData, forAdministrator: boolean) => ({
  number: data.number, invoiceNumber: data.invoiceNumber, receivedOn: data.receivedOn, method: data.method, reference: data.reference,
  amount: data.amount, currency: data.currency, from: data.from, to: data.to, status: data.status, cancelReason: data.cancelReason ?? null,
  ...(forAdministrator ? {recordedByName: data.recordedByName ?? null, recordedAt: millis(data.recordedAt), note: data.note ?? ""} : {}),
});

/**
 * An organization's subscription with its invoices and receipts, or null
 * when it has none. The caller checks who is asking.
 */
export async function subscriptionOverview(organizationId: string, forAdministrator = false) {
  const snapshot = await subscriptionRef(organizationId).get();
  const data = snapshot.data();
  if (!data) return null;
  const mine = (name: string) => db().collection(name).where("organizationId", "==", organizationId).limit(HISTORY).get();
  const [invoices, payments, settings, applications] = await Promise.all([
    mine("subscriptionInvoices"), mine("subscriptionPayments"), settingsRef().get(),
    forAdministrator ? db().getAll(...paidApplications(data.applications).map((id) => applicationRef(organizationId, id))) : Promise.resolve([]),
  ]);
  const clock = clockOf(data);
  const today = todayFor(data.currency);
  const newest = <T extends { number: string }>(list: T[]): T[] => list.sort((a, b) => b.number.localeCompare(a.number, "en", {numeric: true}));
  return {
    packageName: data.packageName as LocalText,
    period: clock.period,
    currency: data.currency as PriceCurrency,
    price: data.price as number,
    status: shownStatus(clock, today),
    startDate: clock.startDate,
    paidUntil: clock.paidUntil,
    lastDayOn: clock.open && clock.status === "active" ? lastDayOn(clock.open.dueOn) : null,
    pausedApplications: clock.status === "paused" ? data.pausedApplications as string[] : [],
    howToPay: readSettings(settings.data()).howToPay,
    invoices: newest(invoices.docs.map((item) => invoiceView(item.data()))),
    payments: newest(payments.docs.map((item) => paymentView(item.data(), forAdministrator))),
    ...(forAdministrator ? {
      today,
      organizationName: data.organizationName,
      next: nextStep(clock),
      lastPayment: data.lastPayment ?? null,
      applications: applications.map((item) => ({id: item.id, status: text(item.get("status")) || "none"})),
    } : {}),
  };
}

// ------------------------------------------------------------ writing

interface Organization {
  id: string;
  name: string;
  language: "en" | "fr";
  data: DocumentData;
  recipients: string[];
}

async function loadOrganization(organizationId: string): Promise<Organization> {
  const reference = db().collection("organizations").doc(organizationId);
  const [snapshot, contract, owners] = await Promise.all([reference.get(), reference.collection("contract").doc("current").get(), ownerEmails(organizationId)]);
  if (!snapshot.exists) refuse("not-found", "001", "The organization could not be found.");
  const data = snapshot.data() ?? {};
  const billing = record(contract.get("billingContact"));
  const recipients = [text(billing["email"]).toLowerCase(), ...owners].filter((address) => address.includes("@"));
  return {
    id: organizationId,
    name: text(data.name) || text(data.organizationName) || "Organization",
    language: data.defaultLanguage === "fr" ? "fr" : "en",
    data: {...data, billing},
    recipients: [...new Set(recipients)],
  };
}

const isOpen = (data: DocumentData | undefined): boolean => Boolean(data) && (text(data?.status) || (data?.active === false ? "suspended" : "active")) === "active";

/** Kept with the change itself, so an email is sent only for what really happened. */
function queueEmail(transaction: Transaction, organization: Organization, email: Omit<SubscriptionEmail, "language" | "organizationName" | "link">): void {
  const {subject, text: body, html} = buildSubscriptionEmail({...email, language: organization.language, organizationName: organization.name, link: organizationLink(organization.id)});
  const at = new Date();
  for (const recipientEmail of organization.recipients) {
    transaction.set(db().collection("organizationEmailOutbox").doc(), {
      type: `subscription_${email.kind}`, organizationId: organization.id, organizationName: organization.name, recipientEmail, subject, text: body, html,
      status: "pending", attemptCount: 0, createdAt: at, updatedAt: at, sentAt: null, lastAttemptAt: null, nextAttemptAt: at, leaseExpiresAt: null, lastError: null,
    });
  }
}

interface Actor {
  uid: string;
  name: string;
  email: string;
}

function audit(transaction: Transaction, actor: Actor | null, organizationId: string, action: string, reason: string, details: Record<string, unknown>): void {
  transaction.set(db().collection("auditLogs").doc(), {
    action, entityType: "subscription", entityId: organizationId, organizationId,
    actorId: actor?.uid ?? "system", actorName: actor?.name || null, actorEmail: actor?.email || null, actorType: actor ? "user" : "system",
    outcome: "success", source: "backend", reason, before: null, after: details, createdAt: FieldValue.serverTimestamp(),
  });
}

const clockFields = (clock: SubscriptionClock) => ({...clock, nextActionOn: nextStep(clock)?.on ?? null, updatedAt: FieldValue.serverTimestamp()});

interface NewInvoice {
  subscription: DocumentData;
  from: string;
  to: string;
  dueOn: string;
  today: string;
  lines: { text: LocalText; amount: number }[];
  settings: BillingSettings;
  counters: DocumentData;
}

/** Writes the invoice and gives what the subscription keeps of it. */
function writeInvoice(transaction: Transaction, organization: Organization, input: NewInvoice): { open: OpenInvoice; total: number } {
  const {subscription, settings, today, dueOn} = input;
  const currency = subscription.currency as PriceCurrency;
  const year = today.slice(0, 4);
  const count = Number(input.counters[`INV-${year}`] ?? 0) + 1;
  const number = documentNumber("INV", year, count);
  const total = Math.round(input.lines.reduce((sum, line) => sum + line.amount, 0) * 100) / 100;
  const taxRate = settings.taxRate[currency];
  const ids = record(organization.data.taxIds);
  const billing = record(organization.data.billing);
  transaction.set(countersRef(), {[`INV-${year}`]: count}, {merge: true});
  transaction.create(invoiceRef(number), {
    number, organizationId: organization.id, packageName: subscription.packageName, currency, lines: input.lines, total, ...includedTax(total, taxRate, currency), taxRate,
    from: input.from, to: input.to, issuedOn: today, dueOn, status: "open", receiptNumber: null,
    seller: {name: settings.legalName, address: settings.address, taxId: settings.taxId, email: settings.email},
    customer: {name: organization.name, contact: text(billing["name"]), address: text(billing["address"], 300), niu: text(ids["niu"]), rccm: text(ids["rccm"])},
    createdAt: FieldValue.serverTimestamp(),
  });
  queueEmail(transaction, organization, {kind: "invoice", packageName: subscription.packageName, currency, total, invoiceNumber: number, dueOn, howToPay: settings.howToPay});
  return {open: {number, dueOn, stage: stageWhenSent(today, dueOn)}, total};
}

/** The published packages and applications that can be paid each month or year. */
async function soldItems(): Promise<PriceItem[]> {
  const published = readPublishedPricing((await db().collection("pricing").doc("published").get()).data());
  return (published.content?.items ?? []).filter((item) => item.kind !== "addon" && !item.notYet);
}

async function start(actor: Actor, data: Record<string, unknown>): Promise<string> {
  const organization = await loadOrganization(text(data.organizationId));
  if (!isOpen(organization.data)) refuse("failed-precondition", "002", "This organization is suspended or archived. Reactivate it first.");
  const currency = data.currency as PriceCurrency;
  const period = data.period as BillingPeriod;
  if (!PRICE_CURRENCIES.includes(currency) || (period !== "monthly" && period !== "yearly")) refuse("invalid-argument", "003", "Choose the currency, and monthly or yearly.");
  const item = (await soldItems()).find((entry) => entry.id === data.itemId);
  const price = item && hasPrice(item, currency) ? item.prices[currency][period] : null;
  if (!item || !price) refuse("failed-precondition", "004", "This package has no published price for that currency and period. Check Admin → Prices.");
  const today = todayFor(currency);
  const startDate = readDay(data.startDate);
  if (!startDate || startDate < addDays(today, -START_BACK_DAYS) || startDate > addDays(today, START_AHEAD_DAYS)) {
    refuse("invalid-argument", "005", `Choose a start day from ${START_BACK_DAYS} days ago to one year ahead.`);
  }
  const setup = data.withSetup === true ? item.prices[currency].setup ?? 0 : 0;
  const packageName = {en: priceItemTitle(item, "en"), fr: priceItemTitle(item, "fr")};

  await db().runTransaction(async (transaction) => {
    const [existing, settingsDoc, counters] = await transaction.getAll(subscriptionRef(organization.id), settingsRef(), countersRef());
    if (existing.exists && existing.get("status") !== "ended") refuse("already-exists", "006", "This organization already has a subscription. End it before you start another.");
    const settings = readSettings(settingsDoc.data());
    if (!settings.legalName || !settings.address) refuse("failed-precondition", "007", "Fill in Seller and payment details first: they are printed on every invoice.");
    const subscription = {
      organizationId: organization.id, organizationName: organization.name, itemId: item.id, packageName, applications: item.applications, currency, price,
      // Applications paused under an earlier subscription come back with the first payment of this one.
      pausedApplications: existing.get("pausedApplications") ?? [], lastPayment: null, createdAt: FieldValue.serverTimestamp(), createdBy: actor.uid,
    };
    const {from, to} = periodDays(startDate, period, 1);
    const lines = [
      {text: {en: `${packageName.en}, ${period === "yearly" ? "one year" : "one month"}`, fr: `${packageName.fr}, ${period === "yearly" ? "un an" : "un mois"}`}, amount: price},
      ...(setup > 0 ? [{text: {en: "Setup, once", fr: "Mise en place, une seule fois"}, amount: setup}] : []),
    ];
    const {open, total} = writeInvoice(transaction, organization, {subscription, from, to, dueOn: dueDay(startDate, today), today, lines, settings, counters: counters.data() ?? {}});
    transaction.set(subscriptionRef(organization.id), {...subscription, ...clockFields({status: "active", period, startDate, periods: 0, paidUntil: null, open})});
    audit(transaction, actor, organization.id, "SUBSCRIPTION_STARTED", `${packageName.en}, ${period}, from ${startDate}. Invoice ${open.number}.`, {itemId: item.id, currency, price, total, startDate});
  });
  return organization.id;
}

async function pay(actor: Actor, data: Record<string, unknown>): Promise<string> {
  const organization = await loadOrganization(text(data.organizationId));
  const number = text(data.invoiceNumber);
  const method = data.method as PaymentMethod;
  const reference = text(data.reference, 80);
  const note = text(data.note, 300);
  const receivedOn = readDay(data.receivedOn);
  if (!PAYMENT_METHODS.includes(method)) refuse("invalid-argument", "008", "Choose how the money arrived.");
  const key = referenceKey(method, reference);
  if (key.length - method.length - 1 < 3) refuse("invalid-argument", "009", "Write the payment's reference: the transaction number, or the number of your cash receipt.");
  const hash = createHash("sha256").update(key).digest("hex").slice(0, 40);

  await db().runTransaction(async (transaction) => {
    const used = db().collection("subscriptionReferences").doc(hash);
    const [snapshot, known, counters, settingsDoc] = await transaction.getAll(subscriptionRef(organization.id), used, countersRef(), settingsRef());
    const subscription = snapshot.data();
    if (!subscription || subscription.open?.number !== number) refuse("failed-precondition", "010", "This invoice is not waiting for a payment. Reload the page: it may already be paid.");
    if (known.exists) refuse("already-exists", "011", `This reference was already used for receipt ${known.get("receiptNumber")}. Nothing was recorded.`);
    const invoice = (await transaction.get(invoiceRef(number))).data() ?? {};
    const today = todayFor(subscription.currency);
    if (!receivedOn || receivedOn > today || receivedOn < addDays(today, -365)) refuse("invalid-argument", "012", "Choose the day the money arrived: today or earlier.");
    if (data.amount !== invoice.total) refuse("invalid-argument", "013", "The amount must be the full amount of the invoice. Nothing was recorded.");

    const before = clockOf(subscription);
    const {clock, from, to} = afterPayment(before, receivedOn);
    const paused = (subscription.pausedApplications ?? []) as string[];
    const applications = paused.length ? await transaction.getAll(...paused.map((id) => applicationRef(organization.id, id))) : [];

    const year = today.slice(0, 4);
    const count = Number(counters.get(`REC-${year}`) ?? 0) + 1;
    const receiptNumber = documentNumber("REC", year, count);
    transaction.set(countersRef(), {[`REC-${year}`]: count}, {merge: true});
    transaction.create(used, {receiptNumber, organizationId: organization.id, createdAt: FieldValue.serverTimestamp()});
    transaction.create(paymentRef(receiptNumber), {
      number: receiptNumber, organizationId: organization.id, invoiceNumber: number, method, reference, referenceHash: hash, note, receivedOn, amount: invoice.total, currency: invoice.currency,
      from, to, status: "valid", before, recordedBy: actor.uid, recordedByName: actor.name || actor.email, recordedAt: FieldValue.serverTimestamp(),
    });
    transaction.update(invoiceRef(number), {status: "paid", receiptNumber, paidOn: receivedOn});
    transaction.update(snapshot.ref, {...clockFields(clock), lastPayment: receiptNumber, pausedApplications: []});
    // Only what the late payment switched off: an application suspended for another reason stays off.
    for (const application of applications) {
      if (application.get("status") !== "suspended" || application.get("suspendedBy") !== PAUSED_BY) continue;
      transaction.update(application.ref, {status: "active", statusReason: null, resumedAt: FieldValue.serverTimestamp(), resumedBy: PAUSED_BY, statusChangedBy: PAUSED_BY, statusChangedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()});
    }
    queueEmail(transaction, organization, {
      kind: "receipt", packageName: subscription.packageName, currency: invoice.currency, total: invoice.total, invoiceNumber: number, dueOn: before.open?.dueOn ?? today,
      receiptNumber, paidUntil: to, howToPay: readSettings(settingsDoc.data()).howToPay,
    });
    audit(transaction, actor, organization.id, "SUBSCRIPTION_PAYMENT_RECORDED", `Receipt ${receiptNumber} for invoice ${number}. Reference: ${reference}.`, {receiptNumber, method, amount: invoice.total, currency: invoice.currency, receivedOn, paidUntil: to});
  });
  return organization.id;
}

/** A payment recorded by mistake: the receipt stays, marked as cancelled, and its invoice is to be paid again. */
async function cancelPayment(actor: Actor, data: Record<string, unknown>): Promise<string> {
  const organization = await loadOrganization(text(data.organizationId));
  const receiptNumber = text(data.receiptNumber);
  const reason = text(data.reason, 300);
  if (reason.length < 5) refuse("invalid-argument", "014", "Write the reason. The organization will see it.");

  await db().runTransaction(async (transaction) => {
    const [snapshot, settingsDoc] = await transaction.getAll(subscriptionRef(organization.id), settingsRef());
    const subscription = snapshot.data();
    if (!receiptNumber || subscription?.lastPayment !== receiptNumber || subscription.status === "ended") {
      refuse("failed-precondition", "015", "Only the latest payment of a running subscription can be cancelled.");
    }
    const payment = (await transaction.get(paymentRef(receiptNumber))).data() ?? {};
    const invoice = (await transaction.get(invoiceRef(payment.invoiceNumber))).data() ?? {};
    const today = todayFor(subscription.currency);
    // The organization thought it had paid: it gets the full time again.
    const dueOn = dueDay(invoice.dueOn, today);
    const open = {number: invoice.number as string, dueOn, stage: stageWhenSent(today, dueOn)};
    const cancelled = {status: "cancelled", cancelReason: reason, cancelledBy: actor.uid, cancelledAt: FieldValue.serverTimestamp()};
    transaction.update(paymentRef(receiptNumber), cancelled);
    transaction.delete(db().collection("subscriptionReferences").doc(payment.referenceHash));
    transaction.update(invoiceRef(open.number), {status: "open", receiptNumber: null, paidOn: null, dueOn});
    if (subscription.open) transaction.update(invoiceRef(subscription.open.number), {...cancelled, cancelReason: `Replaced: receipt ${receiptNumber} was cancelled.`});
    transaction.update(snapshot.ref, {...clockFields({...payment.before as SubscriptionClock, status: "active", open}), lastPayment: null});
    queueEmail(transaction, organization, {
      kind: "payment-cancelled", packageName: subscription.packageName, currency: invoice.currency, total: invoice.total, invoiceNumber: open.number, dueOn, receiptNumber, reason,
      howToPay: readSettings(settingsDoc.data()).howToPay,
    });
    audit(transaction, actor, organization.id, "SUBSCRIPTION_PAYMENT_CANCELLED", `Receipt ${receiptNumber}: ${reason}`, {receiptNumber, invoiceNumber: open.number});
  });
  return organization.id;
}

/** No more invoices. The applications stay as they are: a person decides about them. */
async function end(actor: Actor, data: Record<string, unknown>): Promise<string> {
  const organizationId = text(data.organizationId);
  const reason = text(data.reason, 300);
  if (!organizationId || reason.length < 5) refuse("invalid-argument", "014", "Write the reason. The organization will see it.");
  await db().runTransaction(async (transaction) => {
    const snapshot = await transaction.get(subscriptionRef(organizationId));
    const subscription = snapshot.data();
    if (!subscription || subscription.status === "ended") refuse("failed-precondition", "016", "This organization has no running subscription.");
    if (subscription.open) {
      transaction.update(invoiceRef(subscription.open.number), {status: "cancelled", cancelReason: reason, cancelledBy: actor.uid, cancelledAt: FieldValue.serverTimestamp()});
    }
    transaction.update(snapshot.ref, {...clockFields({...clockOf(subscription), status: "ended", open: null}), endReason: reason, endedAt: FieldValue.serverTimestamp(), endedBy: actor.uid});
    audit(transaction, actor, organizationId, "SUBSCRIPTION_ENDED", reason, {cancelledInvoice: subscription.open?.number ?? null});
  });
  return organizationId;
}

async function saveSettings(actor: Actor, value: unknown): Promise<BillingSettings> {
  const settings = readSettings(value);
  const rates = record(record(value)["taxRate"]);
  if (!settings.legalName || !settings.address) refuse("invalid-argument", "017", "Write the company's legal name and address.");
  if (settings.email && !/^\S+@\S+\.\S+$/.test(settings.email)) refuse("invalid-argument", "018", "The billing email address is not complete.");
  if (Boolean(settings.howToPay.en) !== Boolean(settings.howToPay.fr)) refuse("invalid-argument", "019", "Write how to pay in English and in French, or leave both empty.");
  if (PRICE_CURRENCIES.some((currency) => rates[currency] !== null && rates[currency] !== undefined && rates[currency] !== settings.taxRate[currency])) {
    refuse("invalid-argument", "020", "A tax rate is a percentage above 0 and under 100, or empty when no tax is charged.");
  }
  await db().runTransaction(async (transaction) => {
    transaction.set(settingsRef(), {...settings, updatedAt: FieldValue.serverTimestamp(), updatedBy: actor.uid});
    audit(transaction, actor, "settings", "SUBSCRIPTION_SETTINGS_SAVED", "Seller and payment details changed.", {...settings});
  });
  return settings;
}

// ------------------------------------------------------------ administrators

/** The list, and what the New subscription form needs. */
async function list() {
  const [subscriptions, settings, organizations, items] = await Promise.all([
    db().collection("subscriptions").limit(LIST).get(),
    settingsRef().get(),
    db().collection("organizations").select("name", "organizationName", "status", "active", "currency").limit(1000).get(),
    soldItems(),
  ]);
  return {
    subscriptions: subscriptions.docs.map((item) => {
      const data = item.data();
      const clock = clockOf(data);
      return {
        organizationId: item.id, organizationName: data.organizationName, packageName: data.packageName, period: clock.period, currency: data.currency, price: data.price,
        status: shownStatus(clock, todayFor(data.currency)), paidUntil: clock.paidUntil, open: clock.open, next: nextStep(clock),
      };
    }),
    settings: readSettings(settings.data()),
    organizations: organizations.docs.filter((item) => isOpen(item.data()) && !isDemoOrganization(item.id))
      .map((item) => ({id: item.id, name: text(item.get("name")) || text(item.get("organizationName")) || item.id, currency: item.get("currency") === "XAF" ? "XAF" : "USD"}))
      .sort((a, b) => a.name.localeCompare(b.name)),
    items: items.map((item) => ({id: item.id, name: priceItemTitle(item, "en"), applications: item.applications, prices: item.prices})),
    today: {XAF: todayFor("XAF"), USD: todayFor("USD")},
  };
}

export const subscriptionAction = onCall({region: REGION}, async (request) => {
  await requirePlatformAdministrator(request);
  const data = record(request.data);
  const actor: Actor = {uid: request.auth?.uid ?? "", name: text(request.auth?.token.name), email: text(request.auth?.token.email)};
  const changed = async (organizationId: Promise<string>) => ({organizationId: await organizationId, subscription: await subscriptionOverview(await organizationId, true)});

  switch (data.action) {
  case "list":
    return list();
  case "load": {
    const organizationId = text(data.organizationId);
    if (!organizationId || organizationId.includes("/")) refuse("invalid-argument", "001", "The organization could not be found.");
    return {organizationId, subscription: await subscriptionOverview(organizationId, true)};
  }
  case "start":
  case "pay":
  case "cancelPayment":
  case "end": {
    if (!text(data.organizationId) || text(data.organizationId).includes("/")) refuse("invalid-argument", "001", "The organization could not be found.");
    return changed({start, pay, cancelPayment, end}[data.action](actor, data));
  }
  case "saveSettings":
    return {settings: await saveSettings(actor, data.settings)};
  default:
    throw new HttpsError("invalid-argument", "Unknown action.");
  }
});

// ------------------------------------------------------------ daily

/** Does the one thing that is due for a subscription. Returns what was done. */
async function advance(organizationId: string, now: Date): Promise<StepKind | null> {
  const organization = await loadOrganization(organizationId);
  return db().runTransaction(async (transaction) => {
    const organizationRef = db().collection("organizations").doc(organizationId);
    const [snapshot, current, settingsDoc, counters] = await transaction.getAll(subscriptionRef(organizationId), organizationRef, settingsRef(), countersRef());
    const subscription = snapshot.data();
    if (!subscription) return null;
    const clock = clockOf(subscription);
    const today = todayFor(subscription.currency, now);
    const step = nextStep(clock);
    if (!step || step.on > today) return null;
    // A suspended organization cannot use anything: nothing is asked of it until it is back.
    if (!isOpen(current.data())) return null;
    const settings = readSettings(settingsDoc.data());

    if (step.kind === "invoice") {
      const {from, to} = periodDays(clock.startDate, clock.period, clock.periods + 1);
      const yearly = clock.period === "yearly";
      const lines = [{text: {en: `${subscription.packageName.en}, ${yearly ? "one year" : "one month"}`, fr: `${subscription.packageName.fr}, ${yearly ? "un an" : "un mois"}`}, amount: subscription.price}];
      const {open} = writeInvoice(transaction, organization, {subscription, from, to, dueOn: dueDay(clock.paidUntil ?? today, today), today, lines, settings, counters: counters.data() ?? {}});
      transaction.update(snapshot.ref, clockFields({...clock, open}));
      return step.kind;
    }

    const open = clock.open as OpenInvoice;
    const invoice = (await transaction.get(invoiceRef(open.number))).data() ?? {};
    const email = {packageName: subscription.packageName, currency: subscription.currency, total: invoice.total, invoiceNumber: open.number, dueOn: open.dueOn, howToPay: settings.howToPay};
    if (step.kind === "pause") {
      const ids = [...new Set([...paidApplications(subscription.applications), "courses"])];
      const applications = await transaction.getAll(...ids.map((id) => applicationRef(organizationId, id)));
      const pausing = applicationsToPause(subscription.applications, (id) => text(applications.find((item) => item.id === id)?.get("status")));
      for (const id of pausing) {
        transaction.update(applicationRef(organizationId, id), {
          status: "suspended", statusReason: `Invoice ${open.number} is not paid.`, suspendedAt: FieldValue.serverTimestamp(), suspendedBy: PAUSED_BY,
          statusChangedBy: PAUSED_BY, statusChangedByName: "Zebron", statusChangedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
        });
      }
      transaction.update(snapshot.ref, {...clockFields({...clock, status: "paused"}), pausedApplications: [...new Set([...(subscription.pausedApplications ?? []), ...pausing])]});
      queueEmail(transaction, organization, {...email, kind: "paused"});
      audit(transaction, null, organizationId, "SUBSCRIPTION_PAUSED", `Invoice ${open.number} was not paid.`, {applications: pausing});
      return step.kind;
    }
    transaction.update(snapshot.ref, clockFields({...clock, open: {...open, stage: step.kind === "due" ? "due" : "reminded"}}));
    queueEmail(transaction, organization, {...email, kind: step.kind === "due" ? "due" : "reminder"});
    return step.kind;
  });
}

/** One step for each subscription with something due; one read when there is none. */
export async function runSubscriptionCheck(now: Date = new Date()): Promise<Record<StepKind, number>> {
  const done: Record<StepKind, number> = {invoice: 0, remind: 0, due: 0, pause: 0};
  const today = [todayFor("XAF", now), todayFor("USD", now)].sort()[1];
  const waiting = await db().collection("subscriptions").where("nextActionOn", "<=", today).get();
  const paused: string[] = [];
  for (const item of waiting.docs) {
    try {
      const step = await advance(item.id, now);
      if (step) done[step]++;
      if (step === "pause") paused.push(text(item.get("organizationName")) || item.id);
    } catch (error) {
      // One organization's problem must not stop the others; it is tried again tomorrow.
      logger.error("Subscription check failed.", {organizationId: item.id, error});
    }
  }
  if (paused.length) {
    await pushToPlatformAdmins({title: "Applications paused: not paid", body: paused.join(", ").slice(0, 200), url: "/admin/subscriptions", tag: "subscriptions-paused"});
  }
  if (waiting.size) logger.info("Subscriptions checked.", {waiting: waiting.size, ...done});
  return done;
}

/** 07:00 in Douala, so nobody loses an application during the night's work of another system. */
export const subscriptionDailyCheck = onSchedule({region: REGION, schedule: "0 7 * * *", timeZone: "Africa/Douala", timeoutSeconds: 540}, async () => {
  await runSubscriptionCheck();
});
