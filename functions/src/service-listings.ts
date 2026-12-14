/* eslint-disable max-len */
import "./firebase-admin";

import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {personCard} from "./connections-policy";
import {requirePlatformAdministrator} from "./platform-admin-authorization";
import {
  HIDDEN_STATUS,
  MAX_LISTINGS_PER_SELLER,
  SERVICE_REPORT_REASONS,
  ServiceReportReason,
  hidesListing,
  SERVICE_STATUSES,
  ServiceStatus,
  checkListing,
  checkSeller,
  isUnder18,
} from "./service-listings-policy";

/**
 * Services marketplace (network plan 3a). Browsers only read
 * serviceListings (published ones: everyone; their own: the seller) and
 * their own serviceSellers/{uid} (firestore.rules); every write goes through
 * this callable, which checks the fields, the seller's age and the under-18
 * rules (service-listings-policy.ts), so the rules stay small.
 *
 * serviceListingAction({action, ...}):
 * - seller {birthDate: "YYYY-MM-DD", country}: the seller's statement, once
 *   (a correction goes through support). Cameroon 15+, elsewhere 18+.
 * - save {id?, title, category, description, country, city, mode, price,
 *   currency, deliveryDays, languages, portfolio}: create (published, at most
 *   MAX_LISTINGS_PER_SELLER) or update the caller's listing; refreshes the
 *   seller's name, photo and under-18 flag.
 * - status {id, status: published | paused}; refused while Zebron has
 *   hidden the listing (status "hidden").
 * - delete {id}.
 *
 * reportServiceListing and moderateServiceListing (below) handle reports.
 *
 * Client: features/services/service-listing.service.ts.
 */

const REGION = "us-central1";
const ACTIONS = ["seller", "save", "status", "delete"] as const;
type Action = typeof ACTIONS[number];
const safeId = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);

export const serviceListingAction = onCall({region: REGION}, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to offer a service.");
  const data = (request.data ?? {}) as Record<string, unknown>;
  const action = data.action as Action;
  if (!ACTIONS.includes(action)) throw new HttpsError("invalid-argument", "Unknown action.");

  const db = getFirestore();
  const now = Date.now();
  const sellerRef = db.doc(`serviceSellers/${uid}`);

  if (action === "seller") {
    const checked = checkSeller(data, now);
    if (!checked.ok) throw new HttpsError("invalid-argument", checked.message);
    await db.runTransaction(async (tx) => {
      if ((await tx.get(sellerRef)).exists) {
        throw new HttpsError("already-exists",
          "Your date of birth is already saved. To correct it, contact Zebron support.");
      }
      tx.create(sellerRef, {
        birthDate: Timestamp.fromMillis(checked.value.birthMs),
        country: checked.value.country,
        createdAt: FieldValue.serverTimestamp(),
      });
    });
    return {under18: isUnder18(checked.value.birthMs, now)};
  }

  const id = data.id;
  if (action !== "save" && !safeId(id)) throw new HttpsError("invalid-argument", "A listing is required.");
  const ref = safeId(id) ? db.doc(`serviceListings/${id}`) : db.collection("serviceListings").doc();
  const current = safeId(id) ? await ref.get() : null;
  if (current && (!current.exists || current.get("sellerId") !== uid)) {
    throw new HttpsError("not-found", "This service no longer exists.");
  }

  if (action === "delete") {
    await ref.delete();
    return {id: ref.id};
  }
  if (action === "status") {
    const status = data.status as ServiceStatus;
    if (!SERVICE_STATUSES.includes(status)) throw new HttpsError("invalid-argument", "Unknown status.");
    if (current?.get("status") === HIDDEN_STATUS) {
      throw new HttpsError("failed-precondition", "Zebron has hidden this service after reports. To ask for a review, contact Zebron support.");
    }
    await ref.update({status, updatedAt: FieldValue.serverTimestamp()});
    return {id: ref.id};
  }

  // save
  const [seller, profile, user] = await db.getAll(sellerRef, db.doc(`communityProfiles/${uid}`), db.doc(`users/${uid}`));
  const birth = seller.get("birthDate") as Timestamp | undefined;
  if (!birth) throw new HttpsError("failed-precondition", "Enter your date of birth before offering a service.");
  const under18 = isUnder18(birth.toMillis(), now);
  const checked = checkListing(data, under18);
  if (!checked.ok) throw new HttpsError("invalid-argument", checked.message);
  if (!current) {
    const count = await db.collection("serviceListings").where("sellerId", "==", uid).count().get();
    if (count.data().count >= MAX_LISTINGS_PER_SELLER) {
      throw new HttpsError("resource-exhausted", `You can have at most ${MAX_LISTINGS_PER_SELLER} services. Delete one to add another.`);
    }
  }
  const card = personCard(profile.exists ? profile.data() : user.data(), "Member");
  await ref.set({
    ...checked.value,
    sellerId: uid,
    sellerName: card.displayName,
    sellerPhotoUrl: card.photoUrl,
    sellerUnder18: under18,
    ...(current ? {} : {status: "published", createdAt: FieldValue.serverTimestamp()}),
    updatedAt: FieldValue.serverTimestamp(),
  }, {merge: true});
  return {id: ref.id};
});

/**
 * Report this service (signed-in members, not the seller): one report per
 * member per listing, serviceReports/{listingId}_{uid}. The listing's
 * reportCount counts open reports; the third one, or one about a young
 * person's safety, hides the listing (status "hidden") until a platform
 * administrator reviews it (hidesListing, service-listings-policy.ts).
 * Platform administrators read serviceReports (firestore.rules).
 */
export const reportServiceListing = onCall({region: REGION}, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to report a service.");
  const data = (request.data ?? {}) as Record<string, unknown>;
  const id = data.id;
  const reason = data.reason as ServiceReportReason;
  const details = typeof data.details === "string" ? data.details.trim().slice(0, 1000) : "";
  if (!safeId(id)) throw new HttpsError("invalid-argument", "A service is required.");
  if (!SERVICE_REPORT_REASONS.includes(reason)) throw new HttpsError("invalid-argument", "Choose what is wrong.");

  const db = getFirestore();
  const listingRef = db.doc(`serviceListings/${id}`);
  const reportRef = db.doc(`serviceReports/${id}_${uid}`);
  const result = await db.runTransaction(async (tx) => {
    const [listing, existing] = await Promise.all([tx.get(listingRef), tx.get(reportRef)]);
    if (!listing.exists || listing.get("status") !== "published") {
      throw new HttpsError("not-found", "This service no longer exists.");
    }
    if (listing.get("sellerId") === uid) throw new HttpsError("invalid-argument", "You cannot report your own service.");
    if (existing.exists && existing.get("status") === "open") {
      throw new HttpsError("already-exists", "You have already reported this service. Zebron will review it.");
    }
    const open = Number(listing.get("reportCount") ?? 0) + 1;
    const hide = hidesListing(reason, open);
    tx.set(reportRef, {
      listingId: id,
      listingTitle: String(listing.get("title") ?? "").slice(0, 120),
      sellerId: listing.get("sellerId"),
      reporterId: uid,
      reason,
      details,
      status: "open",
      createdAt: FieldValue.serverTimestamp(),
    });
    tx.update(listingRef, {
      reportCount: open,
      ...(hide ? {status: HIDDEN_STATUS, hiddenAt: FieldValue.serverTimestamp()} : {}),
    });
    return {hidden: hide, sellerId: String(listing.get("sellerId") ?? ""), title: String(listing.get("title") ?? "")};
  });
  if (result.hidden) await notifySeller(result.sellerId, "hidden", id, result.title);
  return {hidden: result.hidden};
});

const MODERATION = ["hide", "restore", "dismiss", "delete"] as const;
type Moderation = typeof MODERATION[number];

/**
 * Platform administrators (Admin → Services): hide, restore (published
 * again, reports closed), dismiss (reports closed, status unchanged) or
 * delete a listing (reports closed as resolved).
 */
export const moderateServiceListing = onCall({region: REGION}, async (request) => {
  await requirePlatformAdministrator(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const id = data.id;
  const action = data.action as Moderation;
  if (!safeId(id) || !MODERATION.includes(action)) throw new HttpsError("invalid-argument", "A service and an action are required.");

  const db = getFirestore();
  const listingRef = db.doc(`serviceListings/${id}`);
  const listing = await listingRef.get();
  if (!listing.exists) throw new HttpsError("not-found", "This service no longer exists.");
  const reports = await db.collection("serviceReports").where("listingId", "==", id).where("status", "==", "open").get();
  const batch = db.batch();
  const closed = {status: action === "delete" || action === "hide" ? "resolved" : "dismissed", closedBy: request.auth?.uid, closedAt: FieldValue.serverTimestamp()};
  if (action !== "hide") reports.docs.forEach((report) => batch.update(report.ref, closed));
  if (action === "delete") batch.delete(listingRef);
  if (action === "hide") batch.update(listingRef, {status: HIDDEN_STATUS, hiddenAt: FieldValue.serverTimestamp()});
  if (action === "restore") batch.update(listingRef, {status: "published", reportCount: 0, hiddenAt: FieldValue.delete()});
  if (action === "dismiss") batch.update(listingRef, {reportCount: 0});
  await batch.commit();
  if (action !== "dismiss" && !(action === "hide" && listing.get("status") === HIDDEN_STATUS)) {
    await notifySeller(String(listing.get("sellerId") ?? ""), action, id, String(listing.get("title") ?? ""));
  }
  return {id};
});

/**
 * Tells the seller what Zebron did with their service: a system
 * notification (no actor) on the Notifications page, opening the service
 * (or My services after a delete). Never blocks the action it follows.
 * @param {string} sellerId The seller.
 * @param {string} what hidden (or hide), restore or delete.
 * @param {string} id The listing.
 * @param {string} title The listing's title.
 * @return {Promise<void>} Done.
 */
export async function notifySeller(sellerId: string, what: string, id: string, title: string): Promise<void> {
  if (!safeId(sellerId)) return;
  const name = `"${title.slice(0, 80)}"`;
  const message = what === "restore" ?
    `Zebron reviewed your service ${name} and published it again.` :
    what === "delete" ?
      `Zebron removed your service ${name} after review. To ask about it, contact Zebron support.` :
      `Zebron has hidden your service ${name} after reports, until it is reviewed. Buyers cannot see it. To ask for a review, contact Zebron support.`;
  try {
    await getFirestore().collection("communityNotifications").add({
      recipientId: sellerId,
      actorId: null,
      actorDisplayName: "Zebron",
      actorPhotoUrl: "",
      type: "moderation",
      message,
      route: what === "delete" ? "/services/mine" : `/services/${id}`,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.error("notifySeller failed", error);
  }
}
