/* eslint-disable max-len */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { DocumentReference, DocumentSnapshot, FieldValue, Firestore, Query, Timestamp, Transaction, getFirestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { CallableRequest, HttpsError, onCall } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";

import { isDemoOrganization } from "../demo/demo-core";
import { EMAIL_FREE_DAILY_LIMIT } from "../email-usage";
import { tooFastToBeHuman, visitorKey, withinHourlyLimit } from "../form-guard";
import { isPlatformAdministrator } from "../platform-admin-authorization";
import { organizationManagerUids, sendPush } from "../push-notifications";
import {
  AppointmentEmailInput,
  AppointmentEmailKind,
  buildWhatsAppText,
  formatWhen,
  manageUrl,
  optionalEmailRoom,
  organizationShareRoom,
  queueAppointmentEmail,
  sendAppointmentEmail,
} from "./appointment-emails";
import {
  Period,
  StaffDay,
  WeeklyHours,
  addDays,
  availableSlots,
  cleanWeeklyHours,
  dateIn,
  intersect,
  isDate,
  isTimeZone,
  periodsOn,
  weekdayOf,
  zonedMoment,
} from "./slots";
import { publicWebsite } from "./business-website";
import { staffPeople } from "./staff-people";
import { bookingTag, bookingsPage, endStaffReminder, staffAccount, staffIdsOf } from "./staff-reminders";

/**
 * Appointments: online booking for small businesses (salons, barbers,
 * clinics, tutors…). Step 1: setup and the booking engine.
 *
 * Everything goes through these functions (no client Firestore rules), so
 * the rules stay small and every booking is checked on the server.
 *
 * organizations/{organizationId}/
 *   appointmentSettings/main   business name, time zone, opening hours, closures, booking rules, booking address (slug)
 *   appointmentServices/{id}   name, duration, buffer, price, which staff
 *   appointmentStaff/{id}      name, title, working hours
 *   appointmentBlocks/{id}     time off for a staff member
 *   appointments/{id}          the bookings
 * appointmentSlugs/{slug}      { organizationId }: the public booking address /book/{slug}
 *
 * Callables
 *   getAppointmentSetup({ organizationId })                    managers
 *   saveAppointmentSetup({ organizationId, settings?, services?, staff? })   managers
 *   getBookingPage({ slug })                                    anyone (guest booking)
 *   getAppointmentAvailability({ slug, serviceId, staffId, date })          anyone
 *   bookAppointment({ slug, serviceId, staffId, start, customer, notes, elapsedMs })   anyone, bot-guarded
 *   getManagedAppointment / cancelManagedAppointment / rescheduleManagedAppointment
 *     ({ slug, appointmentId, token, … })   the guest, with the private link from their email
 *
 * Payments are not part of the first version.
 */

const REGION = "us-central1";
const MANAGER_RANK = 3; // org_manager and above
const ROLE_RANK: Record<string, number> = { org_member: 1, org_staff: 2, org_manager: 3, org_admin: 4, org_owner: 5 };
const MAX_SERVICES = 100;
const MAX_STAFF = 50;
const MAX_CLOSURES = 120;
/** Guests: bookings per visitor per hour. */
const GUEST_HOURLY_LIMIT = 6;
/** Guests can move one booking this many times online. */
const MAX_RESCHEDULES = 3;
/** Reminders go out about this long before the appointment. */
const REMINDER_HOURS = 24;

const clean = (value: unknown, max = 200): string => (typeof value === "string" ? value.trim().slice(0, max) : "");
const safeId = (value: string): boolean => /^[A-Za-z0-9_-]{1,128}$/.test(value);
const intIn = (value: unknown, min: number, max: number, fallback: number): number => {
  const number = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.min(max, Math.max(min, number));
};

// ---------- Settings, services and staff (as stored) ----------

export interface AppointmentSettings {
  active: boolean;
  businessName: string;
  slug: string;
  timeZone: string;
  phone: string;
  address: string;
  /** The website shown on the booking page (full http or https address); empty: no link. */
  website: string;
  about: string;
  language: "en" | "fr";
  businessHours: WeeklyHours;
  /** Closed dates ("YYYY-MM-DD"), e.g. holidays. */
  closures: string[];
  leadMinutes: number;
  maxAdvanceDays: number;
  stepMinutes: number;
  cancellationCutoffHours: number;
  /** New online bookings wait for staff approval. */
  requireApproval: boolean;
  /** Where to send "new booking" notices (optional; uses the daily email allowance). */
  notifyEmail: string;
  /**
   * How customers get their confirmation: email (automatic), whatsapp (staff
   * send it from the bookings list; no customer emails) or both.
   */
  confirmationChannel: "email" | "whatsapp" | "both";
  /** The business's WhatsApp number, digits with country code (shown to customers). */
  whatsappNumber: string;
  /** Country calling code for customers' local numbers, e.g. "1". */
  phoneCountryCode: string;
}

export interface AppointmentService {
  id: string;
  name: string;
  description: string;
  category: string;
  durationMinutes: number;
  bufferMinutes: number;
  /** In cents; 0 = free or price on request. */
  priceCents: number;
  currency: string;
  staffIds: string[];
  active: boolean;
  order: number;
  /** Where it happens: at the business, a phone call, or online (video link). */
  location: ServiceLocation;
  /** Video meeting link (https), sent in the confirmation and reminder. */
  meetingUrl: string;
  /** Optional question customers answer when booking, e.g. "What would you like help with?". */
  question: string;
  questionRequired: boolean;
}

export type ServiceLocation = "in_person" | "phone" | "video";

export interface AppointmentStaff {
  id: string;
  name: string;
  title: string;
  photoUrl: string;
  hours: WeeklyHours;
  active: boolean;
  order: number;
  /** Their Zebron sign-in email (optional): links them to their own bookings in the bookings list. Never shown to customers. */
  email: string;
}

/** Booking address: lowercase letters, digits and dashes, 3–40 long. */
export function cleanSlug(value: unknown): string {
  return clean(value, 60).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
}

export function cleanSettings(value: unknown, previous?: Partial<AppointmentSettings>): AppointmentSettings {
  const data = (value ?? {}) as Record<string, unknown>;
  const closures = Array.isArray(data.closures) ? data.closures.filter(isDate).slice(0, MAX_CLOSURES) : previous?.closures ?? [];
  return {
    active: data.active === undefined ? previous?.active ?? true : data.active === true,
    businessName: clean(data.businessName, 120) || previous?.businessName || "",
    slug: cleanSlug(data.slug) || previous?.slug || "",
    timeZone: isTimeZone(data.timeZone) ? (data.timeZone as string) : previous?.timeZone || "America/New_York",
    phone: clean(data.phone, 40),
    address: clean(data.address, 300),
    website: data.website === undefined ? previous?.website ?? "" : publicWebsite(data.website) ?? "",
    about: clean(data.about, 1000),
    language: data.language === "fr" ? "fr" : "en",
    businessHours: cleanWeeklyHours(data.businessHours),
    closures: [...new Set(closures)].sort(),
    leadMinutes: intIn(data.leadMinutes, 0, 7 * 24 * 60, 120),
    maxAdvanceDays: intIn(data.maxAdvanceDays, 1, 365, 60),
    stepMinutes: [5, 10, 15, 20, 30, 60].includes(Number(data.stepMinutes)) ? Number(data.stepMinutes) : 15,
    cancellationCutoffHours: intIn(data.cancellationCutoffHours, 0, 14 * 24, 24),
    requireApproval: data.requireApproval === true,
    notifyEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean(data.notifyEmail, 200)) ? clean(data.notifyEmail, 200).toLowerCase() : "",
    confirmationChannel: data.confirmationChannel === "whatsapp" || data.confirmationChannel === "both" ? data.confirmationChannel : "email",
    whatsappNumber: /^\d{8,15}$/.test(clean(data.whatsappNumber, 30).replace(/\D/g, "")) ? clean(data.whatsappNumber, 30).replace(/\D/g, "") : "",
    phoneCountryCode: /^\d{1,4}$/.test(clean(data.phoneCountryCode, 6).replace(/\D/g, "")) ? clean(data.phoneCountryCode, 6).replace(/\D/g, "") : "1",
  };
}

export function cleanService(value: unknown, staffIds: ReadonlySet<string>, order: number): AppointmentService | null {
  const data = (value ?? {}) as Record<string, unknown>;
  const id = clean(data.id, 128);
  const name = clean(data.name, 120);
  if (!safeId(id) || !name) return null;
  return {
    id,
    name,
    description: clean(data.description, 500),
    category: clean(data.category, 60),
    durationMinutes: intIn(data.durationMinutes, 5, 8 * 60, 30),
    bufferMinutes: intIn(data.bufferMinutes, 0, 120, 0),
    priceCents: intIn(data.priceCents, 0, 10_000_000, 0),
    currency: /^[A-Z]{3}$/.test(clean(data.currency, 3)) ? clean(data.currency, 3) : "USD",
    staffIds: (Array.isArray(data.staffIds) ? data.staffIds : []).filter((staffId): staffId is string => typeof staffId === "string" && staffIds.has(staffId)),
    active: data.active !== false,
    order,
    location: data.location === "phone" || data.location === "video" ? data.location : "in_person",
    meetingUrl: data.location === "video" && /^https:\/\/\S+$/.test(clean(data.meetingUrl, 500)) ? clean(data.meetingUrl, 500) : "",
    question: clean(data.question, 200),
    questionRequired: data.questionRequired === true && !!clean(data.question, 200),
  };
}

export function cleanStaff(value: unknown, order: number): AppointmentStaff | null {
  const data = (value ?? {}) as Record<string, unknown>;
  const id = clean(data.id, 128);
  const name = clean(data.name, 80);
  if (!safeId(id) || !name) return null;
  const photoUrl = clean(data.photoUrl, 2048);
  return {
    id,
    name,
    title: clean(data.title, 80),
    photoUrl: /^https:\/\//.test(photoUrl) ? photoUrl : "",
    hours: cleanWeeklyHours(data.hours),
    active: data.active !== false,
    order,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean(data.email, 200)) ? clean(data.email, 200).toLowerCase() : "",
  };
}

// ---------- Access ----------

async function hasActiveEntitlement(db: Firestore, organizationId: string): Promise<boolean> {
  const [organization, entitlement] = await Promise.all([
    db.collection("organizations").doc(organizationId).get(),
    db.doc(`organizations/${organizationId}/applications/appointments`).get(),
  ]);
  const status = clean(organization.get("status")) || (organization.get("active") === false ? "suspended" : "active");
  return organization.exists && status === "active" && entitlement.get("status") === "active";
}

/** Organization managers and above (or platform administrators) of an organization with Appointments. */
async function requireManager(request: CallableRequest<unknown>): Promise<{ db: Firestore; organizationId: string; uid: string }> {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to manage appointments.");
  const organizationId = clean((request.data as Record<string, unknown> | undefined)?.organizationId, 128);
  if (!safeId(organizationId)) throw new HttpsError("invalid-argument", "An organization is required.");
  const db = getFirestore();
  const [membership, isAdmin, entitled] = await Promise.all([
    db.doc(`organizationMemberships/${uid}_${organizationId}`).get(),
    isPlatformAdministrator(request),
    hasActiveEntitlement(db, organizationId),
  ]);
  const rank = membership.get("active") === true ? ROLE_RANK[clean(membership.get("role"))] ?? 0 : 0;
  if (!isAdmin && rank < MANAGER_RANK) {
    throw new HttpsError("permission-denied", "Only managers, administrators and owners can manage appointments.");
  }
  if (!entitled) {
    throw new HttpsError("failed-precondition", "This organization doesn't have Appointments.");
  }
  return { db, organizationId, uid };
}

// ---------- Setup (managers) ----------

async function readSetup(db: Firestore, organizationId: string) {
  const base = db.collection("organizations").doc(organizationId);
  const [settings, services, staff] = await Promise.all([
    base.collection("appointmentSettings").doc("main").get(),
    base.collection("appointmentServices").get(),
    base.collection("appointmentStaff").get(),
  ]);
  return {
    settings: settings.exists ? cleanSettings(settings.data()) : null,
    // Services saved before location and questions existed get the defaults.
    services: services.docs.map((document) => {
      const data = document.data() as Partial<AppointmentService>;
      return {
        ...data,
        id: document.id,
        location: data.location ?? "in_person",
        meetingUrl: data.meetingUrl ?? "",
        question: data.question ?? "",
        questionRequired: data.questionRequired ?? false,
      } as AppointmentService;
    }).sort((a, b) => a.order - b.order),
    staff: staff.docs.map((document) => ({ ...(document.data() as AppointmentStaff), id: document.id })).sort((a, b) => a.order - b.order),
  };
}

export const getAppointmentSetup = onCall({ region: REGION }, async (request) => {
  const { db, organizationId } = await requireManager(request);
  // The Name field of the Staff tab was opened: only the people to choose from.
  if ((request.data as Record<string, unknown>).people === true) return { people: await staffPeople(organizationId) };
  const setup = await readSetup(db, organizationId);
  if (setup.settings) return setup;
  // First time: start from the organization's country profile.
  const organization = await db.doc(`organizations/${organizationId}`).get();
  return {
    ...setup,
    organization: {
      name: clean(organization.get("name"), 120),
      country: clean(organization.get("country"), 2) || null,
      timeZone: isTimeZone(organization.get("timeZone")) ? (organization.get("timeZone") as string) : null,
      language: clean(organization.get("defaultLanguage"), 2) || null,
    },
  };
});

/**
 * Saves any of settings, services (the full list) and staff (the full list).
 * Items left out of a list are removed. The booking address (slug) must be
 * free; it is reserved in appointmentSlugs.
 */
export const saveAppointmentSetup = onCall({ region: REGION }, async (request) => {
  const { db, organizationId, uid } = await requireManager(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const base = db.collection("organizations").doc(organizationId);
  const current = await readSetup(db, organizationId);

  // Staff first: services refer to them.
  let staffList = current.staff;
  if (Array.isArray(data.staff)) {
    staffList = data.staff.slice(0, MAX_STAFF).map((item, index) => cleanStaff(item, index)).filter((item): item is AppointmentStaff => !!item);
  }
  const staffIds = new Set(staffList.map((member) => member.id));

  let services = current.services;
  if (Array.isArray(data.services)) {
    services = data.services.slice(0, MAX_SERVICES).map((item, index) => cleanService(item, staffIds, index)).filter((item): item is AppointmentService => !!item);
  } else if (Array.isArray(data.staff)) {
    // Staff removed: take them off services too.
    services = services.map((service) => ({ ...service, staffIds: service.staffIds.filter((id) => staffIds.has(id)) }));
  }

  let settings = current.settings;
  if (data.settings) {
    settings = cleanSettings(data.settings, current.settings ?? undefined);
    if (!settings.businessName) throw new HttpsError("invalid-argument", "Enter the business name.");
    const { website } = data.settings as Record<string, unknown>;
    if (typeof website === "string" && website.trim() && !settings.website) {
      throw new HttpsError("invalid-argument", "Enter a full website address, such as www.example.com.");
    }
    if (settings.slug.length < 3) throw new HttpsError("invalid-argument", "Choose a booking address of at least 3 letters or numbers.");
  }

  await db.runTransaction(async (transaction) => {
    if (settings && settings.slug !== current.settings?.slug) {
      const slugRef = db.collection("appointmentSlugs").doc(settings.slug);
      const taken = await transaction.get(slugRef);
      if (taken.exists && taken.get("organizationId") !== organizationId) {
        throw new HttpsError("already-exists", "That booking address is taken. Try another one.");
      }
      transaction.set(slugRef, { organizationId, updatedAt: FieldValue.serverTimestamp() });
      if (current.settings?.slug) transaction.delete(db.collection("appointmentSlugs").doc(current.settings.slug));
    }
    if (settings) {
      transaction.set(base.collection("appointmentSettings").doc("main"), { ...settings, updatedAt: FieldValue.serverTimestamp(), updatedBy: uid });
    }
    if (Array.isArray(data.staff)) {
      const keep = new Set(staffList.map((member) => member.id));
      current.staff.filter((member) => !keep.has(member.id)).forEach((member) => transaction.delete(base.collection("appointmentStaff").doc(member.id)));
      staffList.forEach((member) => transaction.set(base.collection("appointmentStaff").doc(member.id), member));
    }
    if (Array.isArray(data.services) || Array.isArray(data.staff)) {
      const keep = new Set(services.map((service) => service.id));
      current.services.filter((service) => !keep.has(service.id)).forEach((service) => transaction.delete(base.collection("appointmentServices").doc(service.id)));
      services.forEach((service) => transaction.set(base.collection("appointmentServices").doc(service.id), service));
    }
  });

  return readSetup(db, organizationId);
});

// ---------- Public booking page (guests) ----------

interface PublicBusiness {
  organizationId: string;
  settings: AppointmentSettings;
  services: AppointmentService[];
  staff: AppointmentStaff[];
}

/** The business behind a booking address, if it takes bookings. */
async function publicBusiness(db: Firestore, slugValue: unknown): Promise<PublicBusiness> {
  const slug = cleanSlug(slugValue);
  if (slug.length < 3) throw new HttpsError("not-found", "This booking page doesn't exist.");
  const pointer = await db.collection("appointmentSlugs").doc(slug).get();
  const organizationId = clean(pointer.get("organizationId"), 128);
  if (!safeId(organizationId) || !(await hasActiveEntitlement(db, organizationId))) {
    throw new HttpsError("not-found", "This booking page doesn't exist.");
  }
  const setup = await readSetup(db, organizationId);
  if (!setup.settings || !setup.settings.active || setup.settings.slug !== slug) {
    throw new HttpsError("not-found", "This business isn't taking online bookings right now.");
  }
  return {
    organizationId,
    settings: setup.settings,
    services: setup.services.filter((service) => service.active && service.staffIds.length),
    staff: setup.staff.filter((member) => member.active),
  };
}

export const getBookingPage = onCall({ region: REGION }, async (request) => {
  const business = await publicBusiness(getFirestore(), (request.data as Record<string, unknown> | undefined)?.slug);
  const { settings } = business;
  const brand = await getFirestore().doc(`organizations/${business.organizationId}/settings/branding`).get();
  return {
    business: {
      name: settings.businessName,
      slug: settings.slug,
      phone: settings.phone,
      address: settings.address,
      about: settings.about,
      timeZone: settings.timeZone,
      language: settings.language,
      maxAdvanceDays: settings.maxAdvanceDays,
      cancellationCutoffHours: settings.cancellationCutoffHours,
      confirmationChannel: settings.confirmationChannel,
      whatsappNumber: settings.whatsappNumber || null,
      logoUrl: clean(brand.get("logoUrl"), 2048) || null,
      website: settings.website || null,
      accent: clean(brand.get("accent"), 40) || null,
    },
    services: business.services.map((service) => ({
      id: service.id,
      name: service.name,
      description: service.description,
      category: service.category,
      durationMinutes: service.durationMinutes,
      priceCents: service.priceCents,
      currency: service.currency,
      staffIds: service.staffIds.filter((id) => business.staff.some((member) => member.id === id)),
      location: service.location,
      question: service.question,
      questionRequired: service.questionRequired,
    })),
    staff: business.staff.map((member) => ({ id: member.id, name: member.name, title: member.title, photoUrl: member.photoUrl || null })),
  };
});

/** The staff who could do this service (one, or all for "any"). */
function staffFor(business: PublicBusiness, service: AppointmentService, staffId: string): AppointmentStaff[] {
  const eligible = business.staff.filter((member) => service.staffIds.includes(member.id));
  if (staffId === "any") return eligible;
  const chosen = eligible.find((member) => member.id === staffId);
  if (!chosen) throw new HttpsError("invalid-argument", "That person doesn't offer this service.");
  return [chosen];
}

/** Working periods (staff hours within business hours) and busy periods on a date. */
async function staffDays(db: Firestore, business: PublicBusiness, staff: AppointmentStaff[], date: string, excludeAppointmentId = ""): Promise<StaffDay[]> {
  const { settings } = business;
  if (settings.closures.includes(date)) return [];
  const weekday = weekdayOf(date);
  const open = periodsOn(date, settings.businessHours[weekday], settings.timeZone);
  if (!open.length) return [];

  // Everything that could touch this date: from 12 h before its start to its end.
  const dayStart = zonedMoment(date, "00:00", settings.timeZone);
  const dayEnd = zonedMoment(addDays(date, 1), "00:00", settings.timeZone);
  const base = db.collection("organizations").doc(business.organizationId);
  const [appointments, blocks] = await Promise.all([
    base.collection("appointments")
      .where("startAt", ">=", Timestamp.fromMillis(dayStart - 12 * 3600000))
      .where("startAt", "<", Timestamp.fromMillis(dayEnd))
      .get(),
    base.collection("appointmentBlocks")
      .where("startAt", "<", Timestamp.fromMillis(dayEnd))
      .get(),
  ]);

  return staff.map((member) => {
    const busy: Period[] = [];
    appointments.docs.forEach((document) => {
      const item = document.data();
      if (document.id === excludeAppointmentId || item.staffId !== member.id || item.status === "cancelled") return;
      busy.push({ start: (item.startAt as Timestamp).toMillis(), end: (item.blockedUntil as Timestamp).toMillis() });
    });
    blocks.docs.forEach((document) => {
      const item = document.data();
      if (item.staffId && item.staffId !== member.id) return; // No staffId: the whole business.
      const end = (item.endAt as Timestamp).toMillis();
      if (end > dayStart) busy.push({ start: (item.startAt as Timestamp).toMillis(), end });
    });
    return { id: member.id, working: intersect(periodsOn(date, member.hours[weekday], settings.timeZone), open), busy };
  });
}


/** Start times offered for a service on a date (optionally ignoring one booking being moved). */
async function slotsFor(db: Firestore, business: PublicBusiness, service: AppointmentService, staff: AppointmentStaff[], date: string, excludeAppointmentId = "") {
  const { settings } = business;
  return availableSlots({
    date,
    timeZone: settings.timeZone,
    durationMinutes: service.durationMinutes,
    bufferMinutes: service.bufferMinutes,
    stepMinutes: settings.stepMinutes,
    staff: await staffDays(db, business, staff, date, excludeAppointmentId),
    now: Date.now(),
    leadMinutes: settings.leadMinutes,
    maxAdvanceDays: settings.maxAdvanceDays,
  });
}

// ---------- Guest manage link ----------

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** A booking's private manage link token: random, only its hash is stored. */
function newManageToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashToken(token) };
}

/** The link works with any token issued for the booking (confirmation, change, reminder emails). */
function tokenMatches(token: unknown, storedHashes: unknown): boolean {
  if (typeof token !== "string" || token.length < 20 || token.length > 100 || !Array.isArray(storedHashes)) return false;
  const given = Buffer.from(hashToken(token), "hex");
  return storedHashes.some((storedHash) => {
    if (typeof storedHash !== "string") return false;
    const stored = Buffer.from(storedHash, "hex");
    return given.length === stored.length && timingSafeEqual(given, stored);
  });
}

/** The guest's booking, from the link in their email. */
async function managedAppointment(db: Firestore, data: Record<string, unknown>): Promise<{ business: PublicBusiness; snapshot: DocumentSnapshot; token: string }> {
  const business = await publicBusiness(db, data.slug);
  const appointmentId = clean(data.appointmentId, 128);
  const notFound = new HttpsError("not-found", "This booking link isn't valid. Please use the link from your latest email, or contact the business.");
  if (!safeId(appointmentId)) throw notFound;
  const snapshot = await db.doc(`organizations/${business.organizationId}/appointments/${appointmentId}`).get();
  if (!snapshot.exists || !tokenMatches(data.token, snapshot.get("manageTokenHashes"))) throw notFound;
  return { business, snapshot, token: data.token as string };
}

/** Whether the guest can still cancel or move the booking online. */
function changeableOnline(business: PublicBusiness, item: Record<string, unknown>): { canChange: boolean; reason: string } {
  const start = (item.startAt as Timestamp).toMillis();
  if (item.status === "cancelled") return { canChange: false, reason: "cancelled" };
  if (item.status !== "confirmed" && item.status !== "pending") return { canChange: false, reason: "past" };
  if (start <= Date.now()) return { canChange: false, reason: "past" };
  if (start - Date.now() < business.settings.cancellationCutoffHours * 3600000) return { canChange: false, reason: "cutoff" };
  return { canChange: true, reason: "" };
}

/** Email details for a booking. */
function emailFor(kind: AppointmentEmailKind, business: PublicBusiness, item: Record<string, unknown>, appointmentId: string, token = ""): AppointmentEmailInput {
  const customer = (item.customer ?? {}) as Record<string, string>;
  const { settings } = business;
  const forBusiness = kind === "business_new";
  return {
    kind,
    language: forBusiness ? settings.language : item.language === "fr" ? "fr" : "en",
    // WhatsApp customers get no emails: staff send their messages on WhatsApp.
    to: forBusiness ? settings.notifyEmail : item.contactBy === "whatsapp" ? "" : customer.email ?? "",
    businessName: settings.businessName,
    businessPhone: settings.phone,
    businessAddress: settings.address,
    serviceName: String(item.serviceName ?? ""),
    staffName: String(item.staffName ?? ""),
    start: (item.startAt as Timestamp).toMillis(),
    durationMinutes: Number(item.durationMinutes ?? 0),
    timeZone: settings.timeZone,
    customerName: customer.name ?? "",
    manageUrl: token ? manageUrl(settings.slug, appointmentId, token) : undefined,
    cancellationCutoffHours: settings.cancellationCutoffHours,
    customerEmail: customer.email,
    customerPhone: customer.phone,
    notes: String(item.notes ?? ""),
    location: item.location === "phone" || item.location === "video" ? item.location : "in_person",
    meetingUrl: String(item.meetingUrl ?? ""),
    question: String(item.question ?? ""),
    answer: String(item.answer ?? ""),
  };
}

/**
 * Phone notification to the business: its managers, admins and owners, and
 * the staff member booked (by their Zebron sign-in email). Never throws.
 */
async function pushToTeam(business: PublicBusiness, item: Record<string, unknown>, appointmentId: string, title: string): Promise<void> {
  try {
    const staffEmail = business.staff.find((member) => member.id === item.staffId)?.email ?? "";
    const [managers, staff] = await Promise.all([organizationManagerUids(business.organizationId), staffAccount(business.organizationId, staffEmail)]);
    const customer = String(((item.customer ?? {}) as Record<string, unknown>).name ?? "");
    const start = item.startAt instanceof Timestamp ? item.startAt.toMillis() : 0;
    const when = start ? formatWhen(start, business.settings.timeZone, business.settings.language === "fr" ? "fr" : "en") : "";
    await sendPush([...managers, staff], {
      category: "bookings",
      title,
      body: [customer, String(item.serviceName ?? ""), when].filter(Boolean).join(" · "),
      url: `${bookingsPage(business.organizationId)}?open=${appointmentId}`,
      tag: bookingTag(appointmentId),
    });
  } catch (error) {
    logger.warn("Booking notification failed.", { error });
  }
}

/** When the reminder is due (none for bookings less than a day away: the confirmation is fresh). */
function reminderAtFor(start: number): Timestamp | null {
  const at = start - REMINDER_HOURS * 3600000;
  return at - Date.now() > 2 * 3600000 ? Timestamp.fromMillis(at) : null;
}

/** Staff already busy around [start, until), ignoring one booking. */
async function takenStaff(transaction: Transaction, base: DocumentReference, start: number, until: number, excludeAppointmentId = ""): Promise<Set<string>> {
  const nearby = await transaction.get(
    base.collection("appointments")
      .where("startAt", ">=", Timestamp.fromMillis(start - 12 * 3600000))
      .where("startAt", "<", Timestamp.fromMillis(until)),
  );
  return new Set(
    nearby.docs
      .filter((document) => document.id !== excludeAppointmentId)
      .map((document) => document.data())
      .filter((item) => item.status !== "cancelled" && (item.blockedUntil as Timestamp).toMillis() > start)
      .map((item) => item.staffId as string),
  );
}

// ---------- Availability and booking (guests) ----------

export const getAppointmentAvailability = onCall({ region: REGION }, async (request) => {
  const data = (request.data ?? {}) as Record<string, unknown>;
  const db = getFirestore();
  // When a guest is moving their booking, its own time doesn't count as taken.
  let excludeAppointmentId = "";
  let business: PublicBusiness;
  if (data.appointmentId) {
    const managed = await managedAppointment(db, data);
    business = managed.business;
    excludeAppointmentId = managed.snapshot.id;
  } else {
    business = await publicBusiness(db, data.slug);
  }
  const service = business.services.find((item) => item.id === clean(data.serviceId, 128));
  if (!service) throw new HttpsError("not-found", "That service isn't available.");
  const date = clean(data.date, 10);
  if (!isDate(date)) throw new HttpsError("invalid-argument", "Choose a date.");
  const staff = staffFor(business, service, clean(data.staffId, 128) || "any");
  const slots = await slotsFor(db, business, service, staff, date, excludeAppointmentId);
  return { date, timeZone: business.settings.timeZone, slots: slots.map((slot) => ({ start: slot.start, staffIds: slot.staffIds })) };
});

export const bookAppointment = onCall({ region: REGION }, async (request) => {
  const data = (request.data ?? {}) as Record<string, unknown>;
  if (tooFastToBeHuman(data.elapsedMs)) {
    throw new HttpsError("failed-precondition", "Please take a moment to check your details, then try again.");
  }
  if (!(await withinHourlyLimit("appointments", visitorKey(request), GUEST_HOURLY_LIMIT))) {
    throw new HttpsError("resource-exhausted", "Too many bookings from here. Please try again later or call the business.");
  }

  const db = getFirestore();
  const business = await publicBusiness(db, data.slug);
  const service = business.services.find((item) => item.id === clean(data.serviceId, 128));
  if (!service) throw new HttpsError("not-found", "That service isn't available.");

  const customer = (data.customer ?? {}) as Record<string, unknown>;
  const name = clean(customer.name, 100);
  const email = clean(customer.email, 200).toLowerCase();
  const phone = clean(customer.phone, 40);
  const byWhatsApp = business.settings.confirmationChannel === "whatsapp";
  if (!name) throw new HttpsError("invalid-argument", "Enter your name.");
  // WhatsApp confirmations: the phone is required and the email optional.
  if ((email || !byWhatsApp) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpsError("invalid-argument", "Enter a valid email address.");
  if (phone && !/^[+()\d\s.-]{6,40}$/.test(phone)) throw new HttpsError("invalid-argument", "Enter a valid phone number.");
  if (byWhatsApp && !phone) throw new HttpsError("invalid-argument", "Enter your phone number: your confirmation comes on WhatsApp.");
  if (service.location === "phone" && !phone) throw new HttpsError("invalid-argument", "Enter your phone number: this appointment is a phone call.");
  const answer = service.question ? clean(data.answer, 1000) : "";
  if (service.questionRequired && !answer) throw new HttpsError("invalid-argument", "Please answer the question.");

  const start = typeof data.start === "number" && Number.isFinite(data.start) ? Math.round(data.start) : NaN;
  if (!Number.isFinite(start)) throw new HttpsError("invalid-argument", "Choose a time.");
  const { settings } = business;
  const date = dateIn(start, settings.timeZone);
  const requestedStaff = clean(data.staffId, 128) || "any";
  const candidates = staffFor(business, service, requestedStaff);

  // The slot must still be offered (hours, closures, lead time, other bookings).
  const offered = (await slotsFor(db, business, service, candidates, date)).find((slot) => slot.start === start);
  if (!offered) throw new HttpsError("failed-precondition", "That time was just taken. Please choose another.");

  const end = start + service.durationMinutes * 60000;
  const blockedUntil = end + service.bufferMinutes * 60000;
  const base = db.collection("organizations").doc(business.organizationId);
  const manage = newManageToken();
  const appointmentRef = base.collection("appointments").doc();
  const status = settings.requireApproval ? "pending" : "confirmed";

  // Final check and write in one transaction, so two people can't take the same time.
  const record = await db.runTransaction(async (transaction) => {
    const takenBy = await takenStaff(transaction, base, start, blockedUntil);
    const free = offered.staffIds.find((id) => !takenBy.has(id));
    if (!free) throw new HttpsError("aborted", "That time was just taken. Please choose another.");
    const member = business.staff.find((item) => item.id === free);
    const item = {
      serviceId: service.id,
      serviceName: service.name,
      durationMinutes: service.durationMinutes,
      priceCents: service.priceCents,
      currency: service.currency,
      staffId: free,
      staffName: member?.name ?? "",
      staffChosen: requestedStaff !== "any",
      startAt: Timestamp.fromMillis(start),
      endAt: Timestamp.fromMillis(end),
      blockedUntil: Timestamp.fromMillis(blockedUntil),
      date,
      timeZone: settings.timeZone,
      status,
      customer: { name, email, phone },
      notes: clean(data.notes, 500),
      location: service.location,
      meetingUrl: service.meetingUrl,
      question: service.question,
      answer,
      source: "online",
      language: data.language === "fr" ? "fr" : "en",
      manageTokenHashes: [manage.hash],
      // WhatsApp customers: staff send the reminder from the bookings list.
      reminderAt: status === "confirmed" && !byWhatsApp ? reminderAtFor(start) : null,
      contactBy: byWhatsApp ? "whatsapp" : "email",
      rescheduleCount: 0,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };
    transaction.set(appointmentRef, item);
    queueAppointmentEmail(db, transaction, emailFor(status, business, item, appointmentRef.id, manage.token), business.organizationId, appointmentRef.id);
    return item;
  });

  // The business's notice is optional: only while today's email allowance has room.
  if (settings.notifyEmail && (await optionalEmailRoom(business.organizationId).catch(() => 0)) > 0) {
    await sendAppointmentEmail(emailFor("business_new", business, record, appointmentRef.id), business.organizationId, appointmentRef.id)
      .catch((error: unknown) => logger.warn("Could not queue the new-booking notice.", { error }));
  }

  await pushToTeam(business, record, appointmentRef.id, status === "pending" ? "New booking request" : "New booking");

  logger.info("Appointment booked", { organizationId: business.organizationId, appointmentId: appointmentRef.id });
  return {
    appointmentId: appointmentRef.id,
    status,
    start,
    end,
    timeZone: settings.timeZone,
    serviceName: service.name,
    staffName: record.staffName,
    businessName: settings.businessName,
    location: service.location,
    meetingUrl: service.meetingUrl,
    // Shown once on screen and in the email: lets the guest cancel or reschedule.
    manageToken: manage.token,
  };
});

// ---------- The guest's booking (manage link) ----------

function managedView(business: PublicBusiness, snapshot: DocumentSnapshot) {
  const item = snapshot.data() ?? {};
  const customer = (item.customer ?? {}) as Record<string, string>;
  const changeable = changeableOnline(business, item);
  const service = business.services.find((entry) => entry.id === item.serviceId);
  return {
    appointmentId: snapshot.id,
    status: item.status as string,
    start: (item.startAt as Timestamp).toMillis(),
    end: (item.endAt as Timestamp).toMillis(),
    serviceId: item.serviceId as string,
    serviceName: item.serviceName as string,
    durationMinutes: Number(item.durationMinutes ?? 0),
    staffId: item.staffId as string,
    staffName: item.staffName as string,
    staffChosen: item.staffChosen === true,
    customerName: customer.name ?? "",
    location: (item.location as string) || "in_person",
    meetingUrl: item.status === "cancelled" ? "" : String(item.meetingUrl ?? ""),
    canChange: changeable.canChange,
    canReschedule: changeable.canChange && !!service && Number(item.rescheduleCount ?? 0) < MAX_RESCHEDULES,
    reason: changeable.reason,
  };
}

export const getManagedAppointment = onCall({ region: REGION }, async (request) => {
  const { business, snapshot } = await managedAppointment(getFirestore(), (request.data ?? {}) as Record<string, unknown>);
  return managedView(business, snapshot);
});

export const cancelManagedAppointment = onCall({ region: REGION }, async (request) => {
  const db = getFirestore();
  const { business, snapshot } = await managedAppointment(db, (request.data ?? {}) as Record<string, unknown>);
  await db.runTransaction(async (transaction) => {
    const fresh = await transaction.get(snapshot.ref);
    const item = fresh.data() ?? {};
    const changeable = changeableOnline(business, item);
    if (!changeable.canChange) {
      throw new HttpsError("failed-precondition", changeable.reason === "cutoff" ?
        "It's too close to the appointment to cancel online. Please call the business." :
        "This appointment can't be cancelled anymore.");
    }
    transaction.update(snapshot.ref, {
      status: "cancelled",
      cancelledBy: "guest",
      cancelledAt: FieldValue.serverTimestamp(),
      reminderAt: null,
      updatedAt: FieldValue.serverTimestamp(),
    });
    queueAppointmentEmail(db, transaction, emailFor("cancelled", business, item, snapshot.id), business.organizationId, snapshot.id);
  });
  const cancelled = await snapshot.ref.get();
  await endStaffReminder(cancelled.data() ?? {}, snapshot.id);
  await pushToTeam(business, snapshot.data() ?? {}, snapshot.id, "Booking cancelled by the customer");
  return managedView(business, cancelled);
});

export const rescheduleManagedAppointment = onCall({ region: REGION }, async (request) => {
  const db = getFirestore();
  const data = (request.data ?? {}) as Record<string, unknown>;
  const { business, snapshot, token } = await managedAppointment(db, data);
  const current = snapshot.data() ?? {};
  const service = business.services.find((entry) => entry.id === current.serviceId);
  const view = managedView(business, snapshot);
  if (!service || !view.canReschedule) {
    throw new HttpsError("failed-precondition", view.reason === "cutoff" ?
      "It's too close to the appointment to change it online. Please call the business." :
      "This appointment can't be changed online anymore. Please contact the business.");
  }

  const start = typeof data.start === "number" && Number.isFinite(data.start) ? Math.round(data.start) : NaN;
  if (!Number.isFinite(start)) throw new HttpsError("invalid-argument", "Choose a time.");
  const requestedStaff = clean(data.staffId, 128) || (current.staffChosen ? String(current.staffId) : "any");
  const candidates = staffFor(business, service, requestedStaff);
  const date = dateIn(start, business.settings.timeZone);
  const offered = (await slotsFor(db, business, service, candidates, date, snapshot.id)).find((slot) => slot.start === start);
  if (!offered) throw new HttpsError("failed-precondition", "That time was just taken. Please choose another.");

  const end = start + service.durationMinutes * 60000;
  const blockedUntil = end + service.bufferMinutes * 60000;
  const base = db.collection("organizations").doc(business.organizationId);

  await db.runTransaction(async (transaction) => {
    const fresh = await transaction.get(snapshot.ref);
    const item = fresh.data() ?? {};
    if (!changeableOnline(business, item).canChange) throw new HttpsError("failed-precondition", "This appointment can't be changed online anymore.");
    const takenBy = await takenStaff(transaction, base, start, blockedUntil, snapshot.id);
    // Keep the same person when they're free, otherwise anyone offered.
    const free = offered.staffIds.includes(String(item.staffId)) && !takenBy.has(String(item.staffId)) ?
      String(item.staffId) :
      offered.staffIds.find((id) => !takenBy.has(id));
    if (!free) throw new HttpsError("aborted", "That time was just taken. Please choose another.");
    const member = business.staff.find((entry) => entry.id === free);
    const changes = {
      staffId: free,
      staffName: member?.name ?? "",
      staffChosen: requestedStaff !== "any",
      startAt: Timestamp.fromMillis(start),
      endAt: Timestamp.fromMillis(end),
      blockedUntil: Timestamp.fromMillis(blockedUntil),
      date,
      reminderAt: item.status === "confirmed" && item.contactBy !== "whatsapp" ? reminderAtFor(start) : null,
      rescheduleCount: FieldValue.increment(1),
      updatedAt: FieldValue.serverTimestamp(),
    };
    transaction.update(snapshot.ref, changes);
    queueAppointmentEmail(db, transaction, emailFor("rescheduled", business, { ...item, ...changes }, snapshot.id, token), business.organizationId, snapshot.id);
  });
  const moved = await snapshot.ref.get();
  await endStaffReminder(moved.data() ?? {}, snapshot.id);
  await pushToTeam(business, moved.data() ?? {}, snapshot.id, "Booking moved by the customer");
  return managedView(business, moved);
});

// ---------- Reminders ----------

/**
 * Hourly: emails tomorrow's guests a reminder (about 24 hours before).
 * Only while today's email allowance has room; reminders that can't go out
 * before the appointment starts are dropped.
 */
export const sendAppointmentReminders = onSchedule({ region: REGION, schedule: "every 60 minutes", timeZone: "America/New_York" }, async () => {
  const db = getFirestore();
  const due = await db.collectionGroup("appointments").where("reminderAt", "<=", Timestamp.now()).orderBy("reminderAt").limit(100).get();
  if (due.empty) return;
  let room = await optionalEmailRoom();
  const businesses = new Map<string, PublicBusiness | null>();
  // Each organization's share of today's emails (Admin → Usage), when set.
  const shares = new Map<string, number>();
  let sent = 0;
  let skipped = 0;

  for (const document of due.docs) {
    const item = document.data();
    const organizationId = document.ref.parent.parent?.id ?? "";
    const start = (item.startAt as Timestamp).toMillis();
    if (!shares.has(organizationId)) shares.set(organizationId, await organizationShareRoom(organizationId).catch(() => 0));
    if (item.status !== "confirmed" || start <= Date.now() || room <= 0 || (shares.get(organizationId) ?? 0) <= 0) {
      if (start <= Date.now() || item.status !== "confirmed") await document.ref.update({ reminderAt: null });
      else skipped++;
      continue;
    }
    if (!businesses.has(organizationId)) {
      const pointer = await db.doc(`organizations/${organizationId}/appointmentSettings/main`).get();
      businesses.set(organizationId, await publicBusiness(db, pointer.get("slug")).catch(() => null));
    }
    const business = businesses.get(organizationId);
    if (!business) {
      await document.ref.update({ reminderAt: null });
      continue;
    }
    // The manage link needs a new token (only hashes are stored); earlier links keep working.
    const manage = newManageToken();
    await db.runTransaction(async (transaction) => {
      transaction.update(document.ref, { reminderAt: null, reminderSentAt: FieldValue.serverTimestamp(), manageTokenHashes: FieldValue.arrayUnion(manage.hash) });
      queueAppointmentEmail(db, transaction, emailFor("reminder", business, item, document.id, manage.token), organizationId, document.id);
    });
    room--;
    shares.set(organizationId, (shares.get(organizationId) ?? 1) - 1);
    sent++;
  }
  logger.info("Appointment reminders.", { sent, skipped });
});

// ---------- Platform overview (Zebron administrators) ----------

/**
 * Every organization with the Appointments application: its booking page,
 * setup, bookings in the last 30 days and upcoming, plus today's platform
 * email usage (Resend's free plan: 100 a day). For reviewing new
 * businesses and spotting spam.
 */
export const getAppointmentsOverview = onCall({ region: REGION }, async (request) => {
  if (!request.auth?.uid || !(await isPlatformAdministrator(request))) {
    throw new HttpsError("permission-denied", "Only Zebron administrators can see this.");
  }
  const db = getFirestore();
  const organizations = await db.collection("organizations").select("name", "organizationName", "status", "active", "createdAt").get();
  if (organizations.empty) return { businesses: [], otherOrganizations: [], email: await emailToday(db) };
  const entitlements = await db.getAll(...organizations.docs.map((document) => document.ref.collection("applications").doc("appointments")));
  const withAppointments = organizations.docs.filter((_, index) => entitlements[index].exists);
  const now = Date.now();
  const monthAgo = Timestamp.fromMillis(now - 30 * 86400000);

  const businesses = await Promise.all(withAppointments.map(async (organization) => {
    const entitlement = entitlements[organizations.docs.indexOf(organization)];
    const base = organization.ref;
    const [settings, services, staff, recent, upcoming] = await Promise.all([
      base.collection("appointmentSettings").doc("main").get(),
      base.collection("appointmentServices").count().get(),
      base.collection("appointmentStaff").count().get(),
      base.collection("appointments").where("createdAt", ">=", monthAgo).count().get(),
      base.collection("appointments").where("startAt", ">=", Timestamp.fromMillis(now)).count().get(),
    ]);
    const status = clean(organization.get("status")) || (organization.get("active") === false ? "suspended" : "active");
    const created = organization.get("createdAt");
    return {
      organizationId: organization.id,
      organizationName: clean(organization.get("name"), 200) || clean(organization.get("organizationName"), 200) || organization.id,
      organizationStatus: status,
      applicationStatus: clean(entitlement.get("status")) || "unknown",
      createdAt: created instanceof Timestamp ? created.toMillis() : null,
      businessName: clean(settings.get("businessName"), 200),
      slug: clean(settings.get("slug"), 60),
      bookingPageOn: settings.exists && settings.get("active") !== false,
      services: services.data().count,
      staff: staff.data().count,
      bookingsLast30Days: recent.data().count,
      upcomingBookings: upcoming.data().count,
    };
  }));

  businesses.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  // Organizations without Appointments, for "Add online booking" (a demo gets no public page).
  const otherOrganizations = organizations.docs
    .filter((organization, index) => !entitlements[index].exists && !isDemoOrganization(organization.id))
    .map((organization) => ({
      organizationId: organization.id,
      organizationName: clean(organization.get("name"), 200) || clean(organization.get("organizationName"), 200) || organization.id,
      organizationStatus: clean(organization.get("status")) || (organization.get("active") === false ? "suspended" : "active"),
    }))
    .sort((a, b) => a.organizationName.localeCompare(b.organizationName));
  return { businesses, otherOrganizations, email: await emailToday(db) };
});

async function emailToday(db: Firestore): Promise<{ sentToday: number; dailyLimit: number; waiting: number }> {
  const day = new Date().toISOString().slice(0, 10);
  const [usage, waiting] = await Promise.all([
    db.doc(`platformEmailUsage/day-${day}`).get(),
    db.collection("organizationEmailOutbox").where("status", "==", "pending").count().get(),
  ]);
  return { sentToday: Number(usage.get("sent") ?? 0), dailyLimit: EMAIL_FREE_DAILY_LIMIT, waiting: waiting.data().count };
}

// ---------- Bookings list and actions (the organization's staff) ----------

/** Days of bookings one listAppointments call can cover. */
const MAX_LIST_DAYS = 400;
const MAX_LIST_ITEMS = 2000;

interface StaffAccess {
  db: Firestore;
  organizationId: string;
  uid: string;
  /** Managers and above (and platform administrators) see and act on every booking. */
  isManager: boolean;
  /** The staff entries linked to their sign-in email (managers can take bookings too). */
  ownStaffIds: Set<string>;
}

/** Staff and above of an organization with Appointments. Staff only get their own bookings. */
async function requireStaff(request: CallableRequest<unknown>): Promise<StaffAccess> {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to see appointments.");
  const organizationId = clean((request.data as Record<string, unknown> | undefined)?.organizationId, 128);
  if (!safeId(organizationId)) throw new HttpsError("invalid-argument", "An organization is required.");
  const db = getFirestore();
  const [membership, isAdmin, entitled] = await Promise.all([
    db.doc(`organizationMemberships/${uid}_${organizationId}`).get(),
    isPlatformAdministrator(request),
    hasActiveEntitlement(db, organizationId),
  ]);
  const rank = membership.get("active") === true ? ROLE_RANK[clean(membership.get("role"))] ?? 0 : 0;
  if (!isAdmin && rank < 2) {
    throw new HttpsError("permission-denied", "Only the organization's staff can see appointments.");
  }
  if (!entitled) throw new HttpsError("failed-precondition", "This organization doesn't have Appointments.");
  const isManager = isAdmin || rank >= MANAGER_RANK;
  const ownStaffIds = new Set(await staffIdsOf(organizationId, request.auth?.token?.email));
  return { db, organizationId, uid, isManager, ownStaffIds };
}

function millisOf(value: unknown): number | null {
  return value instanceof Timestamp ? value.toMillis() : null;
}

/** A booking as the bookings list shows it. */
function staffView(id: string, item: Record<string, unknown>) {
  const customer = (item.customer ?? {}) as Record<string, string>;
  return {
    appointmentId: id,
    status: String(item.status ?? ""),
    start: millisOf(item.startAt) ?? 0,
    end: millisOf(item.endAt) ?? 0,
    serviceId: String(item.serviceId ?? ""),
    serviceName: String(item.serviceName ?? ""),
    durationMinutes: Number(item.durationMinutes ?? 0),
    staffId: String(item.staffId ?? ""),
    staffName: String(item.staffName ?? ""),
    customer: { name: customer.name ?? "", email: customer.email ?? "", phone: customer.phone ?? "" },
    notes: String(item.notes ?? ""),
    question: String(item.question ?? ""),
    answer: String(item.answer ?? ""),
    location: String(item.location ?? "in_person"),
    meetingUrl: String(item.meetingUrl ?? ""),
    source: String(item.source ?? "online"),
    language: String(item.language ?? "en"),
    createdAt: millisOf(item.createdAt),
    arrivedAt: millisOf(item.arrivedAt),
    cancelledBy: String(item.cancelledBy ?? ""),
    cancelReason: String(item.cancelReason ?? ""),
    rescheduleCount: Number(item.rescheduleCount ?? 0),
    contactBy: String(item.contactBy ?? "email"),
    /** When staff last opened each WhatsApp message (confirmation, reminder, cancellation). */
    whatsappSent: Object.fromEntries(Object.entries((item.whatsappSent ?? {}) as Record<string, unknown>).map(([kind, at]) => [kind, millisOf(at)])),
  };
}

/**
 * Bookings between from and to (milliseconds), plus every request still
 * waiting for confirmation. Managers get all; staff their own.
 */
export const listAppointments = onCall({ region: REGION }, async (request) => {
  const access = await requireStaff(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const now = Date.now();
  const from = typeof data.from === "number" && Number.isFinite(data.from) ? data.from : now - 30 * 86400000;
  let to = typeof data.to === "number" && Number.isFinite(data.to) ? data.to : now + 90 * 86400000;
  if (to <= from) throw new HttpsError("invalid-argument", "Choose a valid date range.");
  to = Math.min(to, from + MAX_LIST_DAYS * 86400000);

  const base = access.db.collection("organizations").doc(access.organizationId);
  // Staff: only their own bookings are read (index staffId + startAt); none without a staff entry.
  const own = [...access.ownStaffIds];
  const all = base.collection("appointments");
  const bookings: Query = access.isManager ? all : all.where("staffId", "in", own.length ? own : ["-"]);
  const [inRange, future, settings, staff, services] = await Promise.all([
    bookings.where("startAt", ">=", Timestamp.fromMillis(from)).where("startAt", "<", Timestamp.fromMillis(to)).orderBy("startAt").limit(MAX_LIST_ITEMS).get(),
    // Requests waiting can be further ahead than the range.
    bookings.where("startAt", ">=", Timestamp.fromMillis(Math.max(now - 86400000, to))).orderBy("startAt").limit(500).get(),
    base.collection("appointmentSettings").doc("main").get(),
    base.collection("appointmentStaff").get(),
    base.collection("appointmentServices").get(),
  ]);

  const mine = (item: Record<string, unknown>) => access.isManager || access.ownStaffIds.has(String(item.staffId ?? ""));
  const seen = new Set<string>();
  const appointments = [...inRange.docs, ...future.docs.filter((document) => document.get("status") === "pending")]
    .filter((document) => {
      if (seen.has(document.id)) return false;
      seen.add(document.id);
      return mine(document.data());
    })
    .map((document) => staffView(document.id, document.data()));

  const staffList = staff.docs
    .map((document) => ({ id: document.id, name: String(document.get("name") ?? ""), order: Number(document.get("order") ?? 0) }))
    .filter((member) => access.isManager || access.ownStaffIds.has(member.id))
    .sort((a, b) => a.order - b.order);

  return {
    appointments,
    truncated: inRange.size >= MAX_LIST_ITEMS,
    canManageAll: access.isManager,
    linkedToStaff: access.isManager || access.ownStaffIds.size > 0,
    /** The caller's own staff entries, for "My appointments". */
    myStaffIds: own,
    address: clean(settings.get("address"), 300),
    timeZone: clean(settings.get("timeZone")) || "America/New_York",
    confirmationChannel: clean(settings.get("confirmationChannel")) || "email",
    businessName: clean(settings.get("businessName"), 200),
    slug: clean(settings.get("slug"), 60),
    staff: staffList.map(({ id, name }) => ({ id, name })),
    services: services.docs
      .map((document) => ({ id: document.id, name: String(document.get("name") ?? ""), order: Number(document.get("order") ?? 0) }))
      .sort((a, b) => a.order - b.order)
      .map(({ id, name }) => ({ id, name })),
  };
});

type StaffAction = "confirm" | "decline" | "cancel" | "arrived" | "completed" | "no_show" | "undo";

/**
 * Staff actions on one booking:
 * - confirm (a request: the customer is emailed, with their manage link)
 * - decline (a request) and cancel: the customer is emailed, with the optional reason
 * - arrived, completed, no_show; undo puts a completed or missed booking back to confirmed
 */
export const updateAppointmentStatus = onCall({ region: REGION }, async (request) => {
  const access = await requireStaff(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const appointmentId = clean(data.appointmentId, 128);
  const action = clean(data.action) as StaffAction;
  const reason = clean(data.reason, 500);
  if (!safeId(appointmentId)) throw new HttpsError("invalid-argument", "Choose a booking.");
  if (!["confirm", "decline", "cancel", "arrived", "completed", "no_show", "undo"].includes(action)) {
    throw new HttpsError("invalid-argument", "Unknown action.");
  }

  const { db, organizationId } = access;
  const ref = db.doc(`organizations/${organizationId}/appointments/${appointmentId}`);
  const settingsSnapshot = await db.doc(`organizations/${organizationId}/appointmentSettings/main`).get();
  if (!settingsSnapshot.exists) throw new HttpsError("failed-precondition", "Set up online booking first.");
  const settings = cleanSettings(settingsSnapshot.data());
  const business: PublicBusiness = { organizationId, settings, services: [], staff: [] };

  const result = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists) throw new HttpsError("not-found", "This booking no longer exists.");
    const item = snapshot.data() ?? {};
    if (!access.isManager && !access.ownStaffIds.has(String(item.staffId ?? ""))) {
      throw new HttpsError("permission-denied", "You can only change your own bookings.");
    }
    const status = String(item.status ?? "");
    const start = millisOf(item.startAt) ?? 0;
    const changes: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp(), updatedBy: access.uid };
    let email: AppointmentEmailKind | null = null;
    let token = "";

    switch (action) {
      case "confirm": {
        if (status !== "pending") throw new HttpsError("failed-precondition", "Only requests waiting for confirmation can be confirmed.");
        if (start <= Date.now()) throw new HttpsError("failed-precondition", "This request's time has passed. Decline it instead.");
        // Another booking may have taken the time meanwhile (requests don't hold it for others' requests).
        const taken = await takenStaff(transaction, ref.parent.parent as DocumentReference, start, millisOf(item.blockedUntil) ?? start, appointmentId);
        if (taken.has(String(item.staffId ?? ""))) {
          throw new HttpsError("failed-precondition", `${String(item.staffName || "This person")} already has a booking at this time.`);
        }
        const manage = newManageToken();
        token = manage.token;
        Object.assign(changes, {
          status: "confirmed",
          confirmedAt: FieldValue.serverTimestamp(),
          confirmedBy: access.uid,
          reminderAt: item.contactBy === "whatsapp" ? null : reminderAtFor(start),
          manageTokenHashes: FieldValue.arrayUnion(manage.hash),
        });
        email = "approved";
        break;
      }
      case "decline":
      case "cancel": {
        if (action === "decline" && status !== "pending") throw new HttpsError("failed-precondition", "Only requests can be declined. Cancel it instead.");
        if (status !== "pending" && status !== "confirmed") throw new HttpsError("failed-precondition", "This booking can't be cancelled.");
        Object.assign(changes, {
          status: "cancelled",
          cancelledBy: "business",
          cancelledByUid: access.uid,
          cancelReason: reason,
          cancelledAt: FieldValue.serverTimestamp(),
          reminderAt: null,
          declined: action === "decline",
        });
        // Past bookings: no email (the customer already knows).
        email = start <= Date.now() ? null : action === "decline" ? "declined" : "cancelled_by_business";
        break;
      }
      case "arrived": {
        if (status !== "confirmed") throw new HttpsError("failed-precondition", "Only confirmed bookings can be marked as arrived.");
        changes.arrivedAt = item.arrivedAt ? null : FieldValue.serverTimestamp();
        break;
      }
      case "completed":
      case "no_show": {
        if (status !== "confirmed" && status !== "completed" && status !== "no_show") {
          throw new HttpsError("failed-precondition", "Only confirmed bookings can be marked like this.");
        }
        Object.assign(changes, { status: action, reminderAt: null, [`${action === "completed" ? "completed" : "noShow"}At`]: FieldValue.serverTimestamp() });
        break;
      }
      case "undo": {
        if (status !== "completed" && status !== "no_show") throw new HttpsError("failed-precondition", "There's nothing to undo.");
        changes.status = "confirmed";
        break;
      }
    }

    transaction.update(ref, changes);
    if (email) {
      queueAppointmentEmail(db, transaction, { ...emailFor(email, business, item, appointmentId, token), reason }, organizationId, appointmentId);
    }
    // WhatsApp customers get no email (staff send it on WhatsApp).
    return { email: !!email && item.contactBy !== "whatsapp" };
  });

  logger.info("Appointment updated by staff.", { organizationId, appointmentId, action });
  const fresh = await ref.get();
  if (action !== "confirm" && action !== "undo") await endStaffReminder(fresh.data() ?? {}, appointmentId);
  return { appointment: staffView(fresh.id, fresh.data() ?? {}), emailed: result.email };
});

// ---------- WhatsApp messages (sent by staff from their own WhatsApp) ----------

type WhatsAppKind = "confirmation" | "reminder" | "cancellation";

/** Digits for wa.me: +1 514… / 00 33 6… as given; local numbers get the business's country code. */
export function whatsappDigits(phone: string, countryCode: string): string {
  const trimmed = phone.trim();
  if (trimmed.startsWith("+")) return trimmed.replace(/\D/g, "");
  const digits = trimmed.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.slice(2);
  // A number already starting with the country code and long enough: keep it.
  if (digits.startsWith(countryCode) && digits.length >= 10 + countryCode.length - 1) return digits;
  return countryCode + digits.replace(/^0+/, "");
}

/**
 * The WhatsApp message for one booking, in the customer's language, with a
 * fresh cancel/change link; records that staff opened it.
 * Returns { url } for https://wa.me/<digits>?text=…
 */
export const getAppointmentWhatsAppMessage = onCall({ region: REGION }, async (request) => {
  const access = await requireStaff(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const appointmentId = clean(data.appointmentId, 128);
  const kind = clean(data.kind) as WhatsAppKind;
  if (!safeId(appointmentId) || !["confirmation", "reminder", "cancellation"].includes(kind)) {
    throw new HttpsError("invalid-argument", "Choose a booking and a message.");
  }
  const { db, organizationId } = access;
  const settingsSnapshot = await db.doc(`organizations/${organizationId}/appointmentSettings/main`).get();
  if (!settingsSnapshot.exists) throw new HttpsError("failed-precondition", "Set up online booking first.");
  const settings = cleanSettings(settingsSnapshot.data());
  const business: PublicBusiness = { organizationId, settings, services: [], staff: [] };
  const ref = db.doc(`organizations/${organizationId}/appointments/${appointmentId}`);

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists) throw new HttpsError("not-found", "This booking no longer exists.");
    const item = snapshot.data() ?? {};
    if (!access.isManager && !access.ownStaffIds.has(String(item.staffId ?? ""))) {
      throw new HttpsError("permission-denied", "You can only change your own bookings.");
    }
    const phone = String(((item.customer ?? {}) as Record<string, string>).phone ?? "");
    if (!phone) throw new HttpsError("failed-precondition", "This customer didn't give a phone number.");
    const status = String(item.status ?? "");
    let emailKind: AppointmentEmailKind;
    if (kind === "cancellation") {
      if (status !== "cancelled") throw new HttpsError("failed-precondition", "Cancel the booking first.");
      emailKind = item.cancelledBy === "guest" ? "cancelled" : item.declined === true ? "declined" : "cancelled_by_business";
    } else {
      if (status !== "confirmed" && status !== "pending") throw new HttpsError("failed-precondition", "This booking isn't active.");
      emailKind = kind === "reminder" ? "reminder" : status === "pending" ? "pending" : "confirmed";
    }
    let token = "";
    const changes: Record<string, unknown> = { [`whatsappSent.${kind}`]: FieldValue.serverTimestamp() };
    if (kind !== "cancellation") {
      const manage = newManageToken();
      token = manage.token;
      changes.manageTokenHashes = FieldValue.arrayUnion(manage.hash);
    }
    transaction.update(ref, changes);
    const text = buildWhatsAppText({ ...emailFor(emailKind, business, item, appointmentId, token), reason: String(item.cancelReason ?? "") });
    const digits = whatsappDigits(phone, settings.phoneCountryCode);
    return { url: `https://wa.me/${digits}?text=${encodeURIComponent(text)}`, phone: `+${digits}`, text };
  });
});
