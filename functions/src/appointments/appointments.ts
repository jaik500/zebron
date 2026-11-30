/* eslint-disable max-len */
import { createHash, randomBytes } from "node:crypto";
import { FieldValue, Firestore, Timestamp, getFirestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { CallableRequest, HttpsError, onCall } from "firebase-functions/v2/https";

import { tooFastToBeHuman, visitorKey, withinHourlyLimit } from "../form-guard";
import { isPlatformAdministrator } from "../platform-admin-authorization";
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
}

export interface AppointmentStaff {
  id: string;
  name: string;
  title: string;
  photoUrl: string;
  hours: WeeklyHours;
  active: boolean;
  order: number;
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
    about: clean(data.about, 1000),
    language: data.language === "fr" ? "fr" : "en",
    businessHours: cleanWeeklyHours(data.businessHours),
    closures: [...new Set(closures)].sort(),
    leadMinutes: intIn(data.leadMinutes, 0, 7 * 24 * 60, 120),
    maxAdvanceDays: intIn(data.maxAdvanceDays, 1, 365, 60),
    stepMinutes: [5, 10, 15, 20, 30, 60].includes(Number(data.stepMinutes)) ? Number(data.stepMinutes) : 15,
    cancellationCutoffHours: intIn(data.cancellationCutoffHours, 0, 14 * 24, 24),
    requireApproval: data.requireApproval === true,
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
    services: services.docs.map((document) => ({ ...(document.data() as AppointmentService), id: document.id })).sort((a, b) => a.order - b.order),
    staff: staff.docs.map((document) => ({ ...(document.data() as AppointmentStaff), id: document.id })).sort((a, b) => a.order - b.order),
  };
}

export const getAppointmentSetup = onCall({ region: REGION }, async (request) => {
  const { db, organizationId } = await requireManager(request);
  return readSetup(db, organizationId);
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
      logoUrl: clean(brand.get("logoUrl"), 2048) || null,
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
async function staffDays(db: Firestore, business: PublicBusiness, staff: AppointmentStaff[], date: string): Promise<StaffDay[]> {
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
      if (item.staffId !== member.id || item.status === "cancelled") return;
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

export const getAppointmentAvailability = onCall({ region: REGION }, async (request) => {
  const data = (request.data ?? {}) as Record<string, unknown>;
  const db = getFirestore();
  const business = await publicBusiness(db, data.slug);
  const service = business.services.find((item) => item.id === clean(data.serviceId, 128));
  if (!service) throw new HttpsError("not-found", "That service isn't available.");
  const date = clean(data.date, 10);
  if (!isDate(date)) throw new HttpsError("invalid-argument", "Choose a date.");
  const staff = staffFor(business, service, clean(data.staffId, 128) || "any");

  const { settings } = business;
  const slots = availableSlots({
    date,
    timeZone: settings.timeZone,
    durationMinutes: service.durationMinutes,
    bufferMinutes: service.bufferMinutes,
    stepMinutes: settings.stepMinutes,
    staff: await staffDays(db, business, staff, date),
    now: Date.now(),
    leadMinutes: settings.leadMinutes,
    maxAdvanceDays: settings.maxAdvanceDays,
  });
  return { date, timeZone: settings.timeZone, slots: slots.map((slot) => ({ start: slot.start, staffIds: slot.staffIds })) };
});

/** A booking's private manage link token: random, only its hash is stored. */
function newManageToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: createHash("sha256").update(token).digest("hex") };
}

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
  if (!name) throw new HttpsError("invalid-argument", "Enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpsError("invalid-argument", "Enter a valid email address.");
  if (phone && !/^[+()\d\s.-]{6,40}$/.test(phone)) throw new HttpsError("invalid-argument", "Enter a valid phone number.");

  const start = typeof data.start === "number" && Number.isFinite(data.start) ? Math.round(data.start) : NaN;
  if (!Number.isFinite(start)) throw new HttpsError("invalid-argument", "Choose a time.");
  const { settings } = business;
  const date = dateIn(start, settings.timeZone);
  const candidates = staffFor(business, service, clean(data.staffId, 128) || "any");

  // The slot must still be offered (hours, closures, lead time, other bookings).
  const offered = availableSlots({
    date,
    timeZone: settings.timeZone,
    durationMinutes: service.durationMinutes,
    bufferMinutes: service.bufferMinutes,
    stepMinutes: settings.stepMinutes,
    staff: await staffDays(db, business, candidates, date),
    now: Date.now(),
    leadMinutes: settings.leadMinutes,
    maxAdvanceDays: settings.maxAdvanceDays,
  }).find((slot) => slot.start === start);
  if (!offered) throw new HttpsError("failed-precondition", "That time was just taken. Please choose another.");

  const end = start + service.durationMinutes * 60000;
  const blockedUntil = end + service.bufferMinutes * 60000;
  const base = db.collection("organizations").doc(business.organizationId);
  const manage = newManageToken();
  const appointmentRef = base.collection("appointments").doc();

  // Final check and write in one transaction, so two people can't take the same time.
  const staffId = await db.runTransaction(async (transaction) => {
    const nearby = await transaction.get(
      base.collection("appointments")
        .where("startAt", ">=", Timestamp.fromMillis(start - 12 * 3600000))
        .where("startAt", "<", Timestamp.fromMillis(blockedUntil)),
    );
    const takenBy = new Set(
      nearby.docs
        .map((document) => document.data())
        .filter((item) => item.status !== "cancelled" && (item.blockedUntil as Timestamp).toMillis() > start)
        .map((item) => item.staffId as string),
    );
    const free = offered.staffIds.find((id) => !takenBy.has(id));
    if (!free) throw new HttpsError("aborted", "That time was just taken. Please choose another.");
    const member = business.staff.find((item) => item.id === free);
    transaction.set(appointmentRef, {
      serviceId: service.id,
      serviceName: service.name,
      durationMinutes: service.durationMinutes,
      priceCents: service.priceCents,
      currency: service.currency,
      staffId: free,
      staffName: member?.name ?? "",
      staffChosen: clean(data.staffId, 128) !== "any" && !!clean(data.staffId, 128),
      startAt: Timestamp.fromMillis(start),
      endAt: Timestamp.fromMillis(end),
      blockedUntil: Timestamp.fromMillis(blockedUntil),
      date,
      timeZone: settings.timeZone,
      status: settings.requireApproval ? "pending" : "confirmed",
      customer: { name, email, phone },
      notes: clean(data.notes, 500),
      source: "online",
      language: data.language === "fr" ? "fr" : "en",
      manageTokenHash: manage.hash,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return free;
  });

  logger.info("Appointment booked", { organizationId: business.organizationId, appointmentId: appointmentRef.id });
  const member = business.staff.find((item) => item.id === staffId);
  return {
    appointmentId: appointmentRef.id,
    status: settings.requireApproval ? "pending" : "confirmed",
    start,
    end,
    timeZone: settings.timeZone,
    serviceName: service.name,
    staffName: member?.name ?? "",
    businessName: settings.businessName,
    // Shown once and emailed (step 2): lets the guest cancel or reschedule.
    manageToken: manage.token,
  };
});
