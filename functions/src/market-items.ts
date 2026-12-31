/* eslint-disable max-len */
import "./firebase-admin";

import {DocumentSnapshot, FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import {logger} from "firebase-functions/v2";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";

import {personCard} from "./connections-policy";
import {requirePlatformAdministrator} from "./platform-admin-authorization";
import {possibleBuyers} from "./review-items";
import {sellerKeyOf} from "./reviews-policy";
import {
  DAY_MS,
  DELETE_AFTER_DAYS,
  EXPIRED_STATUS,
  HIDDEN_STATUS,
  MARKET_REPORT_REASONS,
  MARKET_RULES_VERSION,
  MarketReportReason,
  SELLER_STATUSES,
  SellerStatus,
  canRenew,
  canSellForCompany,
  checkItem,
  checkMarketAge,
  checkPhotos,
  checkStatusChange,
  countsTowardLimit,
  expiryFrom,
  hidesItem,
  itemLimit,
  sweepAction,
} from "./market-items-policy";
import {checkSeller} from "./service-listings-policy";

/**
 * Market (/market, network plan 6a): goods listed by members, contact
 * through Messages; no payment, order or delivery through Zebron.
 *
 * Browsers read marketItems (active and sold ones: everyone; their own: the
 * seller; all: platform administrators) and upload photos to Storage
 * marketItems/{uid}/{itemId}/ (storage.rules); every write to marketItems
 * goes through these callables, which check the fields
 * (market-items-policy.ts), so the Firestore rules stay small.
 *
 * marketItemAction({action, ...}):
 * - seller {accept: true, birthDate?, country?}: accepts the prohibited
 *   items list. The date of birth is shared with Services
 *   (serviceSellers/{uid}); a member who has not given it yet gives it here.
 *   18 or older.
 * - save {id, title, category, description, price, negotiable, currency,
 *   condition, country, city, neighbourhood, delivery, photos, companyId?}:
 *   creates (active for 30 days; at most 30 listed, 200 under a verified
 *   company page) or updates the caller's item. Photos removed in an edit
 *   are deleted from Storage.
 * - status {id, status: active | paused | sold}.
 * - buyers {id}: who wrote to the seller about the item, to choose from.
 * - buyer {id, buyerId}: who bought a sold item, once. Kept in
 *   marketSales/{itemId} (private: sold items are public) and lets the buyer
 *   review the seller with "Confirmed purchase" (reviews.ts).
 * - renew {id}: 30 more days, from 7 days before the end or once expired.
 * - delete {id}: the item and its photos.
 *
 * reportMarketItem, moderateMarketItem and the daily expireMarketItems are
 * below. Client: features/market/market.service.ts.
 */

const REGION = "us-central1";
const ACTIONS = ["seller", "save", "status", "buyers", "buyer", "renew", "delete"] as const;
type Action = typeof ACTIONS[number];
const ITEMS = "marketItems";
const safeId = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);

/** Deletes an item's photo folder (best effort: a file left behind is harmless). */
async function deletePhotos(sellerId: string, itemId: string): Promise<void> {
  await getStorage().bucket().deleteFiles({prefix: `${ITEMS}/${sellerId}/${itemId}/`}).catch((error: unknown) =>
    logger.warn("Market photos not deleted", {itemId, error: error instanceof Error ? error.message : String(error)}));
}

/** Items listed now by a seller, or under a company page. */
async function listedCount(field: "sellerId" | "company.id", value: string): Promise<number> {
  const snapshot = await getFirestore().collection(ITEMS)
    .where(field, "==", value).where("status", "in", ["active", "paused"]).count().get();
  return snapshot.data().count;
}

/** Records who bought an item, tells them, and lifts the label of a review they had already written. */
async function nameBuyer(item: DocumentSnapshot, buyerId: string): Promise<void> {
  const db = getFirestore();
  const itemTitle = String(item.get("title") ?? "").slice(0, 120);
  const sellerId = String(item.get("sellerId"));
  const company = item.get("company") as {name?: string; slug?: string} | undefined;
  const sellerKey = sellerKeyOf(item.data() ?? {});
  try {
    await db.doc(`marketSales/${item.id}`).create({itemId: item.id, itemTitle, sellerId, sellerKey, buyerId, at: Timestamp.now()});
  } catch (error) {
    if ((error as {code?: number}).code === 6) throw new HttpsError("already-exists", "You have already said who bought this item.");
    throw error;
  }
  const review = db.doc(`reviews/market-seller_${sellerKey}_${buyerId}`);
  const [written, buyer] = await db.getAll(review, db.doc(`users/${buyerId}`));
  if (written.exists) await review.update({evidence: "purchase", about: itemTitle});
  const seller = String(company?.name || item.get("sellerName") || "").slice(0, 80);
  await db.collection("communityNotifications").add({
    recipientId: buyerId, actorId: null, actorDisplayName: "Zebron", actorPhotoUrl: "", type: "moderation",
    message: buyer.get("preferredLanguage") === "fr" ?
      `${seller} indique que vous avez acheté « ${itemTitle} ». Donnez votre avis sur le vendeur.` :
      `${seller} says you bought "${itemTitle}". Review the seller.`,
    route: company?.slug ? `/market/company/${company.slug}` : `/market/seller/${sellerId}`,
    read: false, createdAt: FieldValue.serverTimestamp(),
  }).catch((error: unknown) => logger.warn("Buyer not told", {error: String(error)}));
}

export const marketItemAction = onCall({region: REGION}, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to sell on Market.");
  const data = (request.data ?? {}) as Record<string, unknown>;
  const action = data.action as Action;
  if (!ACTIONS.includes(action)) throw new HttpsError("invalid-argument", "Unknown action.");

  const db = getFirestore();
  const now = Date.now();
  const sellerRef = db.doc(`serviceSellers/${uid}`);

  if (action === "seller") {
    if (data.accept !== true) throw new HttpsError("invalid-argument", "Accept the prohibited items list to sell.");
    await db.runTransaction(async (tx) => {
      const seller = await tx.get(sellerRef);
      const birth = seller.get("birthDate") as Timestamp | undefined;
      if (birth) {
        const age = checkMarketAge(birth.toMillis(), now);
        if (!age.ok) throw new HttpsError("failed-precondition", age.message);
        tx.update(sellerRef, {marketRulesVersion: MARKET_RULES_VERSION, marketRulesAcceptedAt: FieldValue.serverTimestamp()});
        return;
      }
      const checked = checkSeller(data, now);
      if (!checked.ok) throw new HttpsError("invalid-argument", checked.message);
      const age = checkMarketAge(checked.value.birthMs, now);
      if (!age.ok) throw new HttpsError("failed-precondition", age.message);
      tx.create(sellerRef, {
        birthDate: Timestamp.fromMillis(checked.value.birthMs),
        country: checked.value.country,
        createdAt: FieldValue.serverTimestamp(),
        marketRulesVersion: MARKET_RULES_VERSION,
        marketRulesAcceptedAt: FieldValue.serverTimestamp(),
      });
    });
    return {ok: true};
  }

  const id = data.id;
  if (!safeId(id)) throw new HttpsError("invalid-argument", "An item is required.");
  const ref = db.doc(`${ITEMS}/${id}`);
  const current = await ref.get();
  if (current.exists && current.get("sellerId") !== uid) throw new HttpsError("not-found", "This item no longer exists.");
  if (!current.exists && action !== "save") throw new HttpsError("not-found", "This item no longer exists.");
  const status = String(current.get("status") ?? "");

  if (action === "delete") {
    await ref.delete();
    await deletePhotos(uid, id);
    return {id};
  }

  if (action === "status") {
    const next = data.status as SellerStatus;
    if (!SELLER_STATUSES.includes(next)) throw new HttpsError("invalid-argument", "Unknown status.");
    const allowed = checkStatusChange(status, next);
    if (!allowed.ok) throw new HttpsError("failed-precondition", allowed.message);
    if (next === "active" && !countsTowardLimit(status)) {
      const company = current.get("company") as {id?: string; verified?: boolean} | undefined;
      const count = company?.id ? await listedCount("company.id", company.id) : await listedCount("sellerId", uid);
      if (count >= itemLimit(company?.verified === true)) {
        throw new HttpsError("resource-exhausted", "You have reached your limit of listed items. Mark one as sold or delete it first.");
      }
    }
    await ref.update({
      status: next,
      updatedAt: FieldValue.serverTimestamp(),
      endedAt: next === "sold" ? FieldValue.serverTimestamp() : FieldValue.delete(),
    });
    // For sale again: nobody bought it.
    if (status === "sold" && next !== "sold") await db.doc(`marketSales/${id}`).delete();
    return {id};
  }

  if (action === "buyers" || action === "buyer") {
    if (status !== "sold") throw new HttpsError("failed-precondition", "Mark the item as sold first.");
    const people = await possibleBuyers(db, uid, id);
    if (action === "buyers") return {buyers: (await db.doc(`marketSales/${id}`).get()).exists ? [] : people};
    const buyer = people.find((person) => person.id === data.buyerId);
    if (!buyer) throw new HttpsError("failed-precondition", "Choose someone who wrote to you about this item.");
    await nameBuyer(current, buyer.id);
    return {id};
  }

  if (action === "renew") {
    const expires = current.get("expiresAt") as Timestamp | undefined;
    if (!canRenew(status, expires?.toMillis() ?? 0, now)) {
      throw new HttpsError("failed-precondition", "You can renew an item in its last 7 days, or once it has expired.");
    }
    if (status === EXPIRED_STATUS) {
      const company = current.get("company") as {id?: string; verified?: boolean} | undefined;
      const count = company?.id ? await listedCount("company.id", company.id) : await listedCount("sellerId", uid);
      if (count >= itemLimit(company?.verified === true)) {
        throw new HttpsError("resource-exhausted", "You have reached your limit of listed items. Mark one as sold or delete it first.");
      }
    }
    await ref.update({
      status: status === EXPIRED_STATUS ? "active" : status,
      expiresAt: Timestamp.fromMillis(expiryFrom(now)),
      listedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      endedAt: FieldValue.delete(),
    });
    return {id, expiresAt: expiryFrom(now)};
  }

  // save
  const [seller, profile, user] = await db.getAll(sellerRef, db.doc(`communityProfiles/${uid}`), db.doc(`users/${uid}`));
  const birth = seller.get("birthDate") as Timestamp | undefined;
  const age = checkMarketAge(birth ? birth.toMillis() : null, now);
  if (!age.ok) throw new HttpsError("failed-precondition", age.message);
  if (Number(seller.get("marketRulesVersion") ?? 0) < MARKET_RULES_VERSION) {
    throw new HttpsError("failed-precondition", "Accept the prohibited items list before you sell.");
  }
  const checked = checkItem(data, now);
  if (!checked.ok) throw new HttpsError("invalid-argument", checked.message);
  const photos = checkPhotos(data.photos, uid, id);
  if (!photos.ok) throw new HttpsError("invalid-argument", photos.message);

  // Selling under a company page: owners and administrators of the organization.
  let company: {id: string; name: string; slug: string; logoUrl: string; verified: boolean} | null = null;
  if (data.companyId) {
    if (!safeId(data.companyId)) throw new HttpsError("invalid-argument", "Choose a company.");
    const [membership, page] = await db.getAll(
      db.doc(`organizationMemberships/${uid}_${data.companyId}`), db.doc(`companyPages/${data.companyId}`));
    if (!canSellForCompany(membership.data()) || page.get("listed") !== true) {
      throw new HttpsError("permission-denied", "Only owners and administrators can sell under this company's page.");
    }
    company = {
      id: data.companyId,
      name: String(page.get("name") ?? "").slice(0, 120),
      slug: String(page.get("slug") ?? ""),
      logoUrl: String(page.get("logoUrl") ?? ""),
      verified: page.get("verified") === true,
    };
  }

  const counted = current.exists && countsTowardLimit(status) &&
    ((current.get("company.id") ?? null) === (company?.id ?? null));
  if (!counted && (!current.exists || countsTowardLimit(status))) {
    const count = company ? await listedCount("company.id", company.id) : await listedCount("sellerId", uid);
    if (count >= itemLimit(company?.verified === true)) {
      throw new HttpsError("resource-exhausted", `You can list at most ${itemLimit(company?.verified === true)} items at once. Mark one as sold or delete it to add another.`);
    }
  }

  const card = personCard(profile.exists ? profile.data() : user.data(), "Member");
  const created = user.get("createdAt");
  await ref.set({
    ...checked.value,
    photos: photos.value,
    sellerId: uid,
    sellerName: card.displayName,
    sellerPhotoUrl: card.photoUrl,
    sellerSince: created instanceof Timestamp ? created : null,
    sellerEmailVerified: request.auth?.token.email_verified === true,
    company: company ?? FieldValue.delete(),
    ...(current.exists ? {} : {
      status: "active",
      reportCount: 0,
      createdAt: FieldValue.serverTimestamp(),
      listedAt: FieldValue.serverTimestamp(),
      expiresAt: Timestamp.fromMillis(expiryFrom(now)),
    }),
    updatedAt: FieldValue.serverTimestamp(),
  }, {merge: true});

  // Photos taken out in this edit.
  const kept = new Set(photos.value.map((photo) => photo.path));
  const old = (current.get("photos") as {path?: string}[] | undefined) ?? [];
  const bucket = getStorage().bucket();
  await Promise.all(old.map((photo) => photo.path).filter((path): path is string => !!path && !kept.has(path))
    .map((path) => bucket.file(path).delete({ignoreNotFound: true}).catch(() => undefined)));
  return {id};
});

/**
 * Report this item (signed-in members, not the seller): one open report per
 * member per item, marketReports/{itemId}_{uid}. The third open report, or
 * one about a young person's safety, hides the item until a platform
 * administrator reviews it (hidesItem).
 */
export const reportMarketItem = onCall({region: REGION}, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to report an item.");
  const data = (request.data ?? {}) as Record<string, unknown>;
  const id = data.id;
  const reason = data.reason as MarketReportReason;
  const details = typeof data.details === "string" ? data.details.trim().slice(0, 1000) : "";
  if (!safeId(id)) throw new HttpsError("invalid-argument", "An item is required.");
  if (!MARKET_REPORT_REASONS.includes(reason)) throw new HttpsError("invalid-argument", "Choose what is wrong.");

  const db = getFirestore();
  const itemRef = db.doc(`${ITEMS}/${id}`);
  const reportRef = db.doc(`marketReports/${id}_${uid}`);
  return db.runTransaction(async (tx) => {
    const [item, existing] = await Promise.all([tx.get(itemRef), tx.get(reportRef)]);
    if (!item.exists || !["active", "sold"].includes(String(item.get("status")))) {
      throw new HttpsError("not-found", "This item no longer exists.");
    }
    if (item.get("sellerId") === uid) throw new HttpsError("invalid-argument", "You cannot report your own item.");
    if (existing.exists && existing.get("status") === "open") {
      throw new HttpsError("already-exists", "You have already reported this item. Zebron will review it.");
    }
    const open = Number(item.get("reportCount") ?? 0) + 1;
    const hide = hidesItem(reason, open);
    tx.set(reportRef, {
      itemId: id,
      itemTitle: String(item.get("title") ?? "").slice(0, 120),
      sellerId: item.get("sellerId"),
      reporterId: uid,
      reason,
      details,
      status: "open",
      createdAt: FieldValue.serverTimestamp(),
    });
    tx.update(itemRef, {
      reportCount: open,
      ...(hide ? {status: HIDDEN_STATUS, hiddenAt: FieldValue.serverTimestamp()} : {}),
    });
    return {hidden: hide};
  });
});

const MODERATION = ["hide", "restore", "dismiss", "delete"] as const;
type Moderation = typeof MODERATION[number];

/**
 * Platform administrators (Admin → Market): hide, restore (active again,
 * reports closed), dismiss (reports closed, status unchanged) or delete an
 * item and its photos (reports closed as resolved).
 */
export const moderateMarketItem = onCall({region: REGION}, async (request) => {
  await requirePlatformAdministrator(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const id = data.id;
  const action = data.action as Moderation;
  if (!safeId(id) || !MODERATION.includes(action)) throw new HttpsError("invalid-argument", "An item and an action are required.");

  const db = getFirestore();
  const itemRef = db.doc(`${ITEMS}/${id}`);
  const item = await itemRef.get();
  if (!item.exists) throw new HttpsError("not-found", "This item no longer exists.");
  const reports = await db.collection("marketReports").where("itemId", "==", id).where("status", "==", "open").get();
  const batch = db.batch();
  const closed = {status: action === "delete" || action === "hide" ? "resolved" : "dismissed", closedBy: request.auth?.uid, closedAt: FieldValue.serverTimestamp()};
  if (action !== "hide") reports.docs.forEach((report) => batch.update(report.ref, closed));
  if (action === "delete") batch.delete(itemRef);
  if (action === "hide") batch.update(itemRef, {status: HIDDEN_STATUS, hiddenAt: FieldValue.serverTimestamp()});
  if (action === "restore") {
    const expires = item.get("expiresAt") as Timestamp | undefined;
    const ended = !expires || expires.toMillis() <= Date.now();
    batch.update(itemRef, {status: ended ? EXPIRED_STATUS : "active", reportCount: 0, hiddenAt: FieldValue.delete(), ...(ended ? {endedAt: FieldValue.serverTimestamp()} : {})});
  }
  if (action === "dismiss") batch.update(itemRef, {reportCount: 0});
  await batch.commit();
  if (action === "delete") await deletePhotos(String(item.get("sellerId") ?? ""), id);
  return {id};
});

/**
 * Every day at 02:20 (Douala time): active items past their 30 days become
 * expired (the seller can renew them from My items), and sold or expired
 * items that ended DELETE_AFTER_DAYS ago are deleted with their photos.
 * Indexes: marketItems (status, expiresAt) and (status, endedAt).
 */
export const expireMarketItems = onSchedule(
  {schedule: "every day 02:20", timeZone: "Africa/Douala", region: REGION},
  async () => {
    const db = getFirestore();
    const now = Date.now();
    const [due, old] = await Promise.all([
      db.collection(ITEMS).where("status", "==", "active").where("expiresAt", "<=", Timestamp.fromMillis(now)).limit(2000).get(),
      db.collection(ITEMS).where("status", "in", [EXPIRED_STATUS, "sold"])
        .where("endedAt", "<=", Timestamp.fromMillis(now - 90 * 24 * 60 * 60 * 1000)).limit(500).get(),
    ]);
    let batch = db.batch();
    let pending = 0;
    let expired = 0;
    const removed: {sellerId: string; id: string}[] = [];
    for (const doc of [...due.docs, ...old.docs]) {
      const expires = (doc.get("expiresAt") as Timestamp | undefined)?.toMillis() ?? null;
      const ended = (doc.get("endedAt") as Timestamp | undefined)?.toMillis() ?? null;
      const what = sweepAction(String(doc.get("status")), expires, ended, now);
      if (what === "expire") {
        batch.update(doc.ref, {status: EXPIRED_STATUS, endedAt: doc.get("expiresAt"), updatedAt: FieldValue.serverTimestamp()});
        expired++;
      } else if (what === "delete") {
        batch.delete(doc.ref);
        removed.push({sellerId: String(doc.get("sellerId") ?? ""), id: doc.id});
      } else {
        continue;
      }
      if (++pending === 400) {
        await batch.commit();
        batch = db.batch();
        pending = 0;
      }
    }
    if (pending) await batch.commit();
    for (const item of removed) await deletePhotos(item.sellerId, item.id);
    // Who bought what is kept no longer than the sold item itself.
    const sales = await db.collection("marketSales").where("at", "<=", Timestamp.fromMillis(now - DELETE_AFTER_DAYS * DAY_MS)).limit(400).get();
    if (!sales.empty) {
      const old = db.batch();
      sales.docs.forEach((sale) => old.delete(sale.ref));
      await old.commit();
    }
    logger.info("Market items swept", {expired, deleted: removed.length, sales: sales.size});
  },
);
