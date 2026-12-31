/* eslint-disable max-len, require-jsdoc */
/**
 * Appointments: who takes a booking, and the short reminder they get.
 *
 * remindStaffOfAppointments runs every 5 minutes with one query (one read when
 * nothing is near). About 15 minutes before a confirmed booking it puts one
 * line in the staff member's list under the bell, with the time; the browser
 * already listens to that list and shows the small notice
 * (features/appointments/reminder). The line has the id of the "New booking"
 * line, so a later change of the booking replaces it.
 */
import { FieldValue, Timestamp, getFirestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { onSchedule } from "firebase-functions/v2/scheduler";

import { listedUpdate } from "../notification-list-core";
import { ORGANIZATION_ROLE_RANK } from "../organization-caller";
import { sendPush, uidsForEmails } from "../push-notifications";

/** With a run every 5 minutes, the reminder comes 15 to 20 minutes before. */
export const STAFF_REMINDER_MINUTES = 20;
const MAX_A_RUN = 300;
const STAFF_RANK = 2;

type Item = Record<string, unknown>;
type Lookup = (emails: Iterable<string>) => Promise<string[]>;

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const millis = (value: unknown): number => (value instanceof Timestamp ? value.toMillis() : 0);

export const bookingTag = (appointmentId: string): string => `booking-${appointmentId}`;
export const bookingsPage = (organizationId: string): string => `/partner/org/${organizationId}/appointments`;

/** The account behind a staff entry, only while that person is staff of the organization; "" if none. */
export async function staffAccount(organizationId: string, email: string, lookup: Lookup = uidsForEmails): Promise<string> {
  if (!email) return "";
  const [uid] = await lookup([email]);
  if (!uid) return "";
  const membership = await getFirestore().doc(`organizationMemberships/${uid}_${organizationId}`).get();
  const isStaff = membership.get("active") === true && (ORGANIZATION_ROLE_RANK[text(membership.get("role"))] ?? 0) >= STAFF_RANK;
  return isStaff ? uid : "";
}

/** The staff entries that carry this sign-in email. */
export async function staffIdsOf(organizationId: string, email: unknown): Promise<string[]> {
  const address = text(email).trim().toLowerCase();
  if (!address) return [];
  const found = await getFirestore().collection(`organizations/${organizationId}/appointmentStaff`).where("email", "==", address).limit(30).get();
  return found.docs.map((document) => document.id);
}

/** Confirmed, not started, the customer not there yet, and not reminded for this very time and person. */
export function reminderDue(item: Item, now: number): boolean {
  const start = millis(item.startAt);
  if (item.status !== "confirmed" || item.arrivedAt || start <= now || start > now + STAFF_REMINDER_MINUTES * 60000) return false;
  const done = (item.staffReminder ?? {}) as Item;
  return millis(done.startAt) !== start || done.staffId !== item.staffId;
}

/** The booking ended or moved, or the customer arrived: the small notice goes away. Never throws. */
export async function endStaffReminder(item: Item, appointmentId: string): Promise<void> {
  const uid = text(((item.staffReminder ?? {}) as Item).uid);
  const line = listedUpdate({ category: "bookings", title: "", body: "", url: "/", tag: bookingTag(appointmentId) });
  if (!uid || !line) return;
  await getFirestore().doc(`users/${uid}/notifications/${line.id}`).update({ startsAt: FieldValue.delete() }).catch(() => undefined);
}

/** The language and staff emails of an organization that may use Appointments now, else null. */
async function businessOf(organizationId: string): Promise<{ french: boolean; emails: Map<string, string> } | null> {
  const organization = getFirestore().doc(`organizations/${organizationId}`);
  const [saved, application, settings, staff] = await Promise.all([
    organization.get(),
    organization.collection("applications").doc("appointments").get(),
    organization.collection("appointmentSettings").doc("main").get(),
    organization.collection("appointmentStaff").get(),
  ]);
  const status = text(saved.get("status")) || (saved.get("active") === false ? "suspended" : "active");
  if (!saved.exists || status !== "active" || application.get("status") !== "active") return null;
  return { french: settings.get("language") === "fr", emails: new Map(staff.docs.map((document) => [document.id, text(document.get("email"))])) };
}

export async function remindStaff(now = Date.now(), lookup: Lookup = uidsForEmails): Promise<number> {
  const db = getFirestore();
  const near = await db.collectionGroup("appointments")
    .where("startAt", ">", Timestamp.fromMillis(now))
    .where("startAt", "<=", Timestamp.fromMillis(now + STAFF_REMINDER_MINUTES * 60000))
    .orderBy("startAt").limit(MAX_A_RUN).get();
  const businesses = new Map<string, ReturnType<typeof businessOf>>();
  const accounts = new Map<string, Promise<string>>();
  let sent = 0;
  for (const document of near.docs) {
    if (!reminderDue(document.data(), now)) continue;
    const organizationId = document.ref.parent.parent?.id ?? "";
    try {
      if (!businesses.has(organizationId)) businesses.set(organizationId, businessOf(organizationId));
      const business = await businesses.get(organizationId);
      if (!business) continue;
      const staffId = text(document.get("staffId"));
      const key = `${organizationId}/${staffId}`;
      if (!accounts.has(key)) accounts.set(key, staffAccount(organizationId, business.emails.get(staffId) ?? "", lookup));
      const uid = await accounts.get(key) ?? "";
      // Marked first, and only if nothing changed meanwhile: never twice, never for a cancelled booking.
      const item = await db.runTransaction(async (transaction) => {
        const fresh = (await transaction.get(document.ref)).data() ?? {};
        if (!reminderDue(fresh, now) || fresh.staffId !== staffId) return null;
        transaction.update(document.ref, { staffReminder: { startAt: fresh.startAt, staffId, uid } });
        return fresh as Item;
      });
      if (!item || !uid) continue;
      const start = millis(item.startAt);
      const timeZone = text(item.timeZone) || "UTC";
      const time = new Intl.DateTimeFormat(business.french ? "fr-CA" : "en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(start);
      await sendPush([uid], {
        category: "bookings",
        title: business.french ? `Rendez-vous à ${time}` : `Appointment at ${time}`,
        body: [text(((item.customer ?? {}) as Item).name), text(item.serviceName)].filter(Boolean).join(" · "),
        url: `${bookingsPage(organizationId)}?open=${document.id}`,
        tag: bookingTag(document.id),
        startsAt: start,
        timeZone,
      });
      sent++;
    } catch (error) {
      logger.error("A staff reminder failed.", { organizationId, appointmentId: document.id, error });
    }
  }
  if (sent) logger.info("Staff reminded of appointments.", { sent });
  return sent;
}

export const remindStaffOfAppointments = onSchedule({ region: "us-central1", schedule: "every 5 minutes", timeZone: "UTC" }, async () => {
  await remindStaff();
});
