/* eslint-disable max-len */
import {DocumentReference, DocumentSnapshot, Firestore} from "firebase-admin/firestore";
import {HttpsError} from "firebase-functions/v2/https";

import {personCard} from "./connections-policy";
import {Evidence, answeredAfter, sellerKeyOf} from "./reviews-policy";

/**
 * What can be reviewed besides courses (ZEB-PLT-ARC-006, phase 2): Market
 * sellers and services, and the proof that the author dealt with them.
 * Used by reviews.ts and market-items.ts.
 *
 * To make something else reviewable: a type and its tags in
 * reviews-policy.ts, a loader here with its own proof, its route in
 * reviewRoute, and where its stars are copied in reviews.ts (writeTotals).
 *
 * marketSales/{itemId}: who bought an item, named by the seller. Private (no
 * browser access): sold items are public and must not say who bought them.
 */

type Data = Record<string, unknown>;
const safeId = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{1,300}$/.test(value);
const str = (value: unknown, max = 200) => typeof value === "string" ? value.trim().slice(0, max) : "";

export interface SellerItem {
  type: "market-seller" | "service";
  key: string;
  itemId: string;
  title: string;
  /** The member who sells; null for a company. */
  sellerId: string | null;
  /** The selling organization; null for a member. */
  organizationId: string | null;
  /** The company page's address. */
  slug: string | null;
  /** A seller under 18: a person reads every text first. */
  young: boolean;
}

export interface Proof {
  evidence: Evidence;
  /** The item bought, when the seller named the buyer. */
  about: string;
}

/** The seller of a review form: key is m-{uid} for a member, c-{organizationId} for a company. */
export async function loadMarketSeller(db: Firestore, key: unknown): Promise<SellerItem> {
  const missing = () => new HttpsError("not-found", "This seller could not be found.");
  if (!safeId(key) || !/^[mc]-./.test(key)) throw missing();
  const id = key.slice(2);
  if (key.startsWith("c-")) {
    const page = await db.doc(`companyPages/${id}`).get();
    if (page.get("listed") !== true || !safeId(page.get("slug"))) throw missing();
    return {type: "market-seller", key, itemId: id, title: str(page.get("name"), 120), sellerId: null, organizationId: id, slug: page.get("slug"), young: false};
  }
  const name = await memberName(db, id);
  if (name === null) throw missing();
  return {type: "market-seller", key, itemId: id, title: name, sellerId: id, organizationId: null, slug: null, young: false};
}

/** The name a member sells under, or null without an account. */
export async function memberName(db: Firestore, uid: string): Promise<string | null> {
  const [profile, user] = await db.getAll(db.doc(`communityProfiles/${uid}`), db.doc(`users/${uid}`));
  return user.exists ? personCard(profile.exists ? profile.data() : user.data(), "Member").displayName : null;
}

/** A published service. */
export async function loadService(db: Firestore, id: unknown): Promise<SellerItem> {
  const listing = safeId(id) ? await db.doc(`serviceListings/${id}`).get() : null;
  if (!listing?.exists || listing.get("status") !== "published") throw new HttpsError("not-found", "This service is not available.");
  return {
    type: "service", key: listing.id, itemId: listing.id, title: str(listing.get("title"), 120), sellerId: str(listing.get("sellerId"), 128),
    organizationId: null, slug: null, young: listing.get("sellerUnder18") === true,
  };
}

/** How the person dealt with the seller, or null: named as a buyer, else wrote about an item or service and got an answer. */
export async function proofFor(db: Firestore, item: SellerItem, uid: string): Promise<Proof | null> {
  if (item.type === "market-seller") {
    const sales = await db.collection("marketSales").where("buyerId", "==", uid).where("sellerKey", "==", item.key).limit(20).get();
    const latest = sales.docs.sort((a, b) => b.get("at").toMillis() - a.get("at").toMillis())[0];
    if (latest) return {evidence: "purchase", about: str(latest.get("itemTitle"), 120)};
  }
  const conversations = item.sellerId ? await conversationsBetween(db, uid, item.sellerId) : await conversationsAboutItems(db, uid);
  for (const conversation of conversations) {
    if (await wroteAndAnswered(db, conversation, item, uid)) return {evidence: "contacted", about: ""};
  }
  return null;
}

/** Personal conversations only: an organization's internal messages prove nothing about its shop. */
const isPersonal = (conversation: DocumentSnapshot) => conversation.get("type") === "direct" && !conversation.get("organizationId");

async function conversationsBetween(db: Firestore, a: string, b: string): Promise<DocumentSnapshot[]> {
  // Direct conversations store both people in alphabetical order.
  const found = await db.collection("communityConversations").where("participantIds", "==", [a, b].sort()).limit(5).get();
  return found.docs.filter(isPersonal);
}

/** The person's latest conversations that started from, or mention, an item. */
async function conversationsAboutItems(db: Firestore, uid: string): Promise<DocumentSnapshot[]> {
  const found = await db.collection("communityConversations").where("participantIds", "array-contains", uid)
    .orderBy("lastMessageAt", "desc").limit(100).get();
  return found.docs.filter((conversation) => isPersonal(conversation) && !!conversation.get("item")).slice(0, 30);
}

const otherIn = (conversation: DocumentSnapshot, uid: string) =>
  ((conversation.get("participantIds") ?? []) as string[]).find((id) => id !== uid) ?? "";

async function wroteAndAnswered(db: Firestore, conversation: DocumentSnapshot, item: SellerItem, uid: string): Promise<boolean> {
  const messages = conversation.ref.collection("messages");
  const kind = item.type === "service" ? "service" : "market";
  const written = await messages.where("senderId", "==", uid).where("item.kind", "==", kind).limit(100).get();
  const ids = Array.from(new Set(written.docs.map((message) => message.get("item.id")))).filter(safeId).slice(0, 20);
  if (!ids.length) return false;
  const seller = otherIn(conversation, uid);
  // The message's own copy comes from the browser: what was for sale, and by whom, is read from the item.
  const about = item.type === "service" ? ids.filter((id) => id === item.itemId) :
    (await db.getAll(...ids.map((id) => db.doc(`marketItems/${id}`))))
      .filter((stored) => stored.exists && stored.get("sellerId") === seller && sellerKeyOf(stored.data() as Data) === item.key).map((stored) => stored.id);
  const times = written.docs.filter((message) => about.includes(message.get("item.id")) && message.get("createdAt")).map((message) => message.get("createdAt"));
  if (!times.length) return false;
  const first = times.reduce((a, b) => a.toMillis() <= b.toMillis() ? a : b);
  const later = await messages.where("createdAt", ">", first).orderBy("createdAt").limit(100).get();
  return answeredAfter(later.docs.map((message) => str(message.get("senderId"), 128)), seller);
}

export interface PossibleBuyer {
  id: string;
  name: string;
}

/** The people who wrote to a seller about an item: the only ones the seller can name as its buyer. */
export async function possibleBuyers(db: Firestore, sellerId: string, itemId: string): Promise<PossibleBuyer[]> {
  const conversations = await conversationsAboutItems(db, sellerId);
  const found = await Promise.all(conversations.map(async (conversation) => {
    const id = otherIn(conversation, sellerId);
    const wrote = await conversation.ref.collection("messages").where("senderId", "==", id).where("item.id", "==", itemId).limit(1).get();
    if (wrote.empty) return null;
    const people = (conversation.get("participantInfo") ?? []) as Data[];
    return {id, name: str(people.find((person) => person.userId === id)?.displayName, 80) || "Zebron member"};
  }));
  const seen = new Set<string>();
  return found.filter((person): person is PossibleBuyer => !!person && !!person.id && !seen.has(person.id) && !!seen.add(person.id));
}

/** The page that shows a review. */
export function reviewRoute(review: Data): string {
  const id = String(review.openedId ?? review.itemId);
  if (review.type === "service") return `/services/${id}`;
  if (review.type === "market-seller") return review.slug ? `/market/company/${String(review.slug)}` : `/market/seller/${String(review.itemId)}`;
  return review.organizationId ? `/partner/org/${String(review.organizationId)}/courses/${id}` : `/courses/${id}`;
}

/** The documents that hold a copy of the item's stars; read inside the transaction, those that still exist are kept. */
export function copyRefs(db: Firestore, review: Data): DocumentReference[] {
  if (review.type === "market-seller") return [];
  if (review.type === "service") return [db.doc(`serviceListings/${String(review.itemId)}`)];
  const ids = (Array.isArray(review.copies) ? review.copies : [review.itemId]).filter(safeId);
  const base = review.organizationId ? `organizations/${String(review.organizationId)}/courses` : "courses";
  return ids.map((id) => db.doc(`${base}/${id}`));
}
