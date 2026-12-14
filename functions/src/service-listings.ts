/* eslint-disable max-len */
import "./firebase-admin";

import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {personCard} from "./connections-policy";
import {
  MAX_LISTINGS_PER_SELLER,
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
 * - status {id, status: published | paused}.
 * - delete {id}.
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
