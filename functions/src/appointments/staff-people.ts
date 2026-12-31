/* eslint-disable max-len, require-jsdoc */
/**
 * Appointments: the people a manager can choose in the Staff tab, with the
 * email they sign in with (staff see their own bookings by that email).
 * Read only when the Name field is opened.
 */
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions";

const STAFF_ROLES = ["org_owner", "org_admin", "org_manager", "org_staff"];
const MAX_PEOPLE = 500;

export interface StaffPerson { name: string; email: string }
type Emails = (uids: string[]) => Promise<Map<string, string>>;

/** The sign-in emails, from Firebase Auth: the profile can hold an older one. */
async function signInEmails(uids: string[]): Promise<Map<string, string>> {
  const parts = Array.from({ length: Math.ceil(uids.length / 100) }, (_, index) => uids.slice(index * 100, index * 100 + 100));
  const found = await Promise.all(parts.map((part) => getAuth().getUsers(part.map((uid) => ({ uid })))));
  return new Map(found.flatMap((part) => part.users.filter((user) => user.email && !user.disabled).map((user) => [user.uid, String(user.email).toLowerCase()] as const)));
}

/** Everybody with the Staff role or higher in this organization and an email to sign in with, by name. */
export async function staffPeople(organizationId: string, emails: Emails = signInEmails): Promise<StaffPerson[]> {
  const db = getFirestore();
  const found = await db.collection("organizationMemberships").where("organizationId", "==", organizationId).where("role", "in", STAFF_ROLES).limit(MAX_PEOPLE).get();
  const uids = found.docs.filter((membership) => membership.get("active") === true).map((membership) => String(membership.get("userId")));
  if (!uids.length) return [];
  const [users, addresses] = await Promise.all([
    db.getAll(...uids.map((uid) => db.doc(`users/${uid}`)), { fieldMask: ["displayName", "firstName", "lastName"] }),
    emails(uids),
  ]);
  if (addresses.size < uids.length) logger.info("Staff without a sign-in email are left out of the list.", { organizationId, count: uids.length - addresses.size });
  return users.flatMap((user) => {
    const email = addresses.get(user.id);
    if (!email) return [];
    const full = [user.get("firstName"), user.get("lastName")].filter(Boolean).join(" ");
    return [{ name: String(user.get("displayName") || full || email).trim().slice(0, 80), email }];
  }).sort((a, b) => a.name.localeCompare(b.name));
}
