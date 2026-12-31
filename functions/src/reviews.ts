/* eslint-disable max-len */
import "./firebase-admin";

import {getAuth} from "firebase-admin/auth";
import {DocumentReference, DocumentSnapshot, FieldValue, Firestore, Query, Timestamp, Transaction, getFirestore} from "firebase-admin/firestore";
import {logger} from "firebase-functions/v2";
import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";

import {ORGANIZATION_ROLE_RANK} from "./organization-caller";
import {isPlatformAdministrator} from "./platform-admin-authorization";
import {SellerItem, copyRefs, loadMarketSeller, loadService, memberName, proofFor, reviewRoute} from "./review-items";
import {
  Counted,
  Evidence,
  REFUSE_AFTER_PER_DAY,
  REPORT_REASONS,
  ReportReason,
  ReviewStatus,
  ReviewType,
  bestProgress,
  changeTotals,
  checkNote,
  checkReply,
  checkReview,
  checkSiteReview,
  courseEvidence,
  heldReason,
  itemRating,
  publicName,
  readTotals,
  reportHides,
  withoutContact,
} from "./reviews-policy";

/**
 * Shared reviews and feedback (ZEB-PLT-ARC-006): courses, Market sellers,
 * services, and the reviews of Zebron on the home page. Browsers only read;
 * every write comes through here, so the Firestore rules stay small. What is
 * special to sellers and services is in review-items.ts.
 *
 * - reviews/{type}_{itemKey}_{uid}: the public review. visibleTo is null, or
 *   the organization whose members alone may see the item (its own courses).
 * - reviewStats/{type}_{itemKey}: count, sum, count per star and per tag.
 *   The item's own document holds a copy (rating {average, count}) so lists
 *   need no extra read; a course and its copy in the other language share
 *   one total, kept under the original course. A Market seller has no
 *   document: a company's stars are copied to companyStats/{slug}, and every
 *   seller's to reviewSummaries/marketSellers (read by the web server only).
 * - reviewPrivate/{same id}: the private note, what the checks found, the
 *   decisions. No browser access.
 * - reviewReports/{reviewId}_{uid}: reports of a review. No browser access.
 *
 * reviewAction({action, ...}), signed-in people:
 * - save {courseId, organizationId?, rating, tags, text, note, language}:
 *   a public review from half the lessons done; before that, only note.
 * - save {type: "market-seller" | "service", itemKey, rating, tags, text,
 *   language}: from a named buyer, or someone who wrote and got an answer.
 *   No private note: they can write to the seller. A text about a seller
 *   under 18 waits in reviewPrivate.pendingText; the stars count at once.
 * - may {type, itemKey}: whether the caller may review the seller or service.
 * - delete {id}: the caller's review and note (also after the course closed).
 * - mine {id}: the caller's private note and why their
 *   review is not shown.
 * - reply {id, text} ("" removes it): managers and above of the organization;
 *   platform administrators for Zebron's courses; the seller for a member's
 *   shop or service.
 * - report {id, reason, details}.
 * - inbox {organizationId}: an organization's reviews and private feedback,
 *   for its managers and above. Private feedback carries no name.
 * - siteSave, siteDelete: the home page review (always approved first).
 *
 * moderateReview({action, ...}): list, publish, clean, hide, reject, recount,
 * note, and for the home page siteDecide and siteDelete. Platform
 * administrators; hide and publish also for managers and above of an
 * organization, on its members-only courses.
 *
 * Client: src/app/shared/reviews/.
 */

const REGION = "us-central1";
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MANAGER = ORGANIZATION_ROLE_RANK.org_manager;
const STAFF = ORGANIZATION_ROLE_RANK.org_staff;

type Data = Record<string, unknown>;
const safeId = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{1,300}$/.test(value);
const str = (value: unknown, max = 200) => typeof value === "string" ? value.trim().slice(0, max) : "";
const invalid = (message: string) => new HttpsError("invalid-argument", message);
const gone = () => new HttpsError("not-found", "This review no longer exists.");

/** The course being reviewed: its totals are kept under the original of a bilingual pair. */
interface CourseItem {
  key: string;
  itemId: string;
  organizationId: string | null;
  title: string;
  authorId: string;
  /** Every copy: they show the same stars. */
  refs: DocumentReference[];
  /** Progress ids of every copy. */
  progressIds: string[];
}

async function loadCourse(db: Firestore, courseId: unknown, organization: unknown): Promise<CourseItem> {
  if (!safeId(courseId)) throw invalid("A course is required.");
  const organizationId = organization ? (safeId(organization) ? organization : "") : null;
  if (organizationId === "") throw invalid("A course is required.");
  const base = organizationId ? db.collection(`organizations/${organizationId}/courses`) : db.collection("courses");
  const opened = await base.doc(courseId).get();
  if (!opened.exists || opened.get("status") !== "published") throw new HttpsError("not-found", "This course is not available.");
  const originalId = safeId(opened.get("translationOf")) ? opened.get("translationOf") as string : courseId;
  const original = originalId === courseId ? opened : await base.doc(originalId).get();
  const course = original.exists ? original : opened;
  const copies = Object.values((course.get("translations") ?? {}) as Data).filter(safeId);
  const ids = Array.from(new Set([course.id, courseId, ...copies])).slice(0, 4);
  return {
    key: organizationId ? `${organizationId}__${course.id}` : course.id,
    itemId: course.id,
    organizationId,
    title: str(opened.get("title")),
    authorId: str(opened.get("authorId"), 128),
    refs: ids.map((id) => base.doc(id)),
    progressIds: ids.map((id) => organizationId ? `${organizationId}__${id}` : id),
  };
}


/** A review ID of the caller's own, or refused. */
function ownId(id: unknown, uid: string): string {
  if (!safeId(id) || !id.endsWith(`_${uid}`)) throw gone();
  return id;
}

/** The last decision, without who took it. */
function decisionOf(hidden: Data | undefined): Data | null {
  const decision = hidden?.decision as Data | null | undefined;
  return decision ? {action: decision.action, reason: decision.reason ?? null, note: decision.note ?? "", side: decision.side} : null;
}

async function rankIn(db: Firestore, uid: string, organizationId: string | null): Promise<number> {
  if (!organizationId) return 0;
  const membership = await db.doc(`organizationMemberships/${uid}_${organizationId}`).get();
  return membership.get("active") === true ? ORGANIZATION_ROLE_RANK[str(membership.get("role"))] ?? 0 : 0;
}

/** What a stored review counts for in the totals. */
function counted(data: Data | undefined): Counted | null {
  if (!data || data.status !== "published") return null;
  return {rating: Number(data.rating), tags: Array.isArray(data.tags) ? data.tags as string[] : []};
}

const statsRef = (db: Firestore, type: unknown, itemKey: unknown) => db.doc(`reviewStats/${String(type)}_${String(itemKey)}`);
const SELLER_STARS = "reviewSummaries/marketSellers";

/** The copies of a reviewed item that still exist, read inside the transaction. */
async function readCopies(tx: Transaction, db: Firestore, review: Data): Promise<DocumentReference[]> {
  const found = await Promise.all(copyRefs(db, review).map((ref) => tx.get(ref)));
  return found.filter((copy) => copy.exists).map((copy) => copy.ref);
}

/** Writes the totals and the copy on every item document. All reads must be done before. */
function writeTotals(tx: Transaction, stats: DocumentSnapshot, copies: DocumentReference[], review: Data, before: Counted | null, after: Counted | null, hour?: Data): void {
  if (!before && !after && !hour) return;
  const totals = changeTotals(readTotals(stats.data()), before, after);
  tx.set(stats.ref, {
    ...totals,
    type: review.type,
    itemKey: review.itemKey,
    visibleTo: review.visibleTo ?? null,
    hour: hour ?? stats.get("hour") ?? null,
    updatedAt: FieldValue.serverTimestamp(),
  });
  if (before || after) writeCopies(tx, copies, review, itemRating(totals));
}

/** The stars on the item itself; for a Market seller, on the company page and in the web server's list. */
function writeCopies(tx: Transaction, copies: DocumentReference[], review: Data, rating: ReturnType<typeof itemRating>): void {
  for (const ref of copies) tx.update(ref, {rating});
  if (review.type !== "market-seller") return;
  const db = getFirestore();
  tx.set(db.doc(SELLER_STARS), {sellers: {[String(review.itemKey)]: rating.count ? rating : FieldValue.delete()}}, {merge: true});
  if (safeId(review.slug)) tx.set(db.doc(`companyStats/${review.slug}`), {rating}, {merge: true});
}

/** An in-app notice, in the language the review was written in. Never blocks what it follows. */
async function notify(recipientId: string, language: unknown, en: string, fr: string, route: string): Promise<void> {
  if (!safeId(recipientId)) return;
  try {
    await getFirestore().collection("communityNotifications").add({
      recipientId, actorId: null, actorDisplayName: "Zebron", actorPhotoUrl: "", type: "moderation",
      message: language === "fr" ? fr : en, route, read: false, createdAt: FieldValue.serverTimestamp(),
    });
  } catch (error) {
    logger.warn("Review notice not sent", {error: error instanceof Error ? error.message : String(error)});
  }
}

/** What a review is about, and whether this person may review it. */
interface Subject {
  type: ReviewType;
  key: string;
  itemId: string;
  title: string;
  organizationId: string | null;
  visibleTo: string | null;
  /** null: private feedback only. */
  evidence: Evidence | null;
  /** Percent of the course done; null for anything else. */
  percent: number | null;
  /** Only on some types: copies (courses), sellerId, slug and about (sellers and services). */
  extra: Data;
  /** A person reads the text first. */
  young: boolean;
}

async function courseSubject(request: CallableRequest<unknown>, uid: string, data: Data): Promise<Subject> {
  const db = getFirestore();
  const item = await loadCourse(db, data.courseId, data.organizationId);
  const [rank, isAdmin, ...progress] = await Promise.all([
    rankIn(db, uid, item.organizationId),
    isPlatformAdministrator(request),
    ...item.progressIds.map((id) => db.doc(`users/${uid}/courseProgress/${id}`).get()),
  ]);
  if (item.organizationId && rank < 1) throw new HttpsError("permission-denied", "This course is for members of the organization.");
  if (item.authorId === uid || (item.organizationId ? rank >= STAFF : isAdmin)) {
    throw new HttpsError("failed-precondition", "You can't review a course from your own team.");
  }
  const best = bestProgress(progress.map((record) => record.data()));
  if (!best || best.percent <= 0) throw new HttpsError("failed-precondition", "Finish the first lesson before you give feedback.");
  const evidence = courseEvidence(best);
  if (!evidence && data.rating) throw new HttpsError("failed-precondition", "You can review this course once you have done half of the lessons.");
  return {
    type: "course", key: item.key, itemId: item.itemId, title: item.title, organizationId: item.organizationId, visibleTo: item.organizationId,
    evidence, percent: Math.round(best.percent), extra: {copies: item.refs.map((copy) => copy.id), openedId: str(data.courseId, 300)}, young: false,
  };
}

const isSellerType = (type: unknown): type is SellerItem["type"] => type === "market-seller" || type === "service";

async function sellerSubject(uid: string, data: Data): Promise<Subject> {
  const db = getFirestore();
  const item = data.type === "service" ? await loadService(db, data.itemKey) : await loadMarketSeller(db, data.itemKey);
  const [rank, proof, own] = await Promise.all([
    rankIn(db, uid, item.organizationId), proofFor(db, item, uid), db.doc(`reviews/${item.type}_${item.key}_${uid}`).get(),
  ]);
  if (item.sellerId === uid || rank >= 1) throw new HttpsError("failed-precondition", "You can't review yourself or your own organization.");
  // Once written it can always be changed: the item, or the seller's answer, may be gone by then.
  const evidence = proof?.evidence ?? (own.get("evidence") as Evidence | undefined);
  if (!evidence) {
    throw new HttpsError("failed-precondition", item.type === "service" ?
      "You can review this service once you have written to the provider from its page and they have answered." :
      "You can review this seller once you have written to them about an item and they have answered.");
  }
  return {
    type: item.type, key: item.key, itemId: item.itemId, title: item.title, organizationId: item.organizationId, visibleTo: null,
    evidence, percent: null, young: item.young,
    extra: {sellerId: item.sellerId, slug: item.slug, about: proof?.about || str(own.get("about"), 120)},
  };
}

async function save(request: CallableRequest<unknown>, uid: string, data: Data) {
  const db = getFirestore();
  const token = request.auth?.token;
  if (token?.email_verified !== true && !token?.phone_number) {
    throw new HttpsError("failed-precondition", "Verify your email address before you write a review.");
  }
  const [item, account, user] = await Promise.all([
    isSellerType(data.type) ? sellerSubject(uid, data) : courseSubject(request, uid, data),
    getAuth().getUser(uid),
    db.doc(`users/${uid}`).get(),
  ]);
  const isCourse = item.type === "course";
  const note = isCourse ? checkNote(data.note) : "";

  let fields: ReturnType<typeof checkReview> | null = null;
  if (data.rating || !isCourse) {
    fields = checkReview(item.type, data);
    if (!fields.ok) throw invalid(fields.message);
  } else if (!note) {
    throw invalid("Write your feedback first.");
  }

  const id = `${item.type}_${item.key}_${uid}`;
  const now = Date.now();
  const written = fields?.ok ? await db.collection("reviews")
    .where("authorId", "==", uid).where("updatedAt", ">", Timestamp.fromMillis(now - DAY_MS)).orderBy("updatedAt", "desc").count().get() : null;
  const writtenToday = written?.data().count ?? 0;
  if (writtenToday >= REFUSE_AFTER_PER_DAY) {
    throw new HttpsError("resource-exhausted", "You have written many reviews today. Try again tomorrow.");
  }
  const accountAgeDays = (now - Date.parse(account.metadata.creationTime)) / DAY_MS;

  const result = await db.runTransaction(async (tx) => {
    const ref = db.doc(`reviews/${id}`);
    const [current, hidden, stats] = await tx.getAll(ref, db.doc(`reviewPrivate/${id}`), statsRef(db, item.type, item.key));
    const shared = {
      type: item.type, itemKey: item.key, itemId: item.itemId, itemTitle: item.title,
      organizationId: item.organizationId, authorId: uid,
    };
    const review: Data = {...shared, ...item.extra, visibleTo: item.visibleTo};
    const copies = fields?.ok ? await readCopies(tx, db, review) : [];

    let status: ReviewStatus | null = current.exists ? current.get("status") as ReviewStatus : null;
    let held: string | null = str(hidden.get("held")) || null;
    let pendingText = "";
    if (fields?.ok) {
      const thisHour = Math.floor(now / HOUR_MS);
      const stored = stats.get("hour") as {at?: number; n?: number} | null | undefined;
      const itemThisHour = stored?.at === thisHour ? Number(stored.n) || 0 : 0;
      const same = current.exists && current.get("text") === fields.value.text && status === "published";
      held = same ? null : heldReason({text: fields.value.text, before: status, writtenToday, itemThisHour: current.exists ? 0 : itemThisHour, accountAgeDays});
      status = held ? "held" : "published";
      // About a seller under 18: the stars count now, the text once a person has read it.
      if (!held && !same && item.young && fields.value.text) {
        pendingText = fields.value.text;
        held = "young-seller";
      }
      const reply = current.get("reply") as Data | null | undefined;
      const before = counted(current.data());
      tx.set(ref, {
        ...review,
        ...fields.value,
        ...(pendingText ? {text: "", textPending: true} : {}),
        authorName: publicName(user.data()),
        evidence: item.evidence,
        status,
        edited: current.exists,
        reply: reply ? {...reply, beforeEdit: true} : null,
        createdAt: current.get("createdAt") ?? FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      writeTotals(tx, stats, copies, review, before, status === "published" ? {rating: fields.value.rating, tags: fields.value.tags} : null,
        current.exists ? undefined : {at: thisHour, n: itemThisHour + 1});
    }
    const reports = Number(hidden.get("reports") ?? 0);
    tx.set(hidden.ref, {
      ...shared,
      ...(isCourse ? {
        note,
        noteDone: hidden.get("note") === note ? hidden.get("noteDone") === true : false,
        noteAt: note ? (hidden.get("note") === note ? hidden.get("noteAt") ?? FieldValue.serverTimestamp() : FieldValue.serverTimestamp()) : null,
        percent: item.percent,
      } : {pendingText}),
      // A new version is checked again: an earlier decision no longer covers it.
      ...(fields?.ok ? {held, cleared: false, decision: null, needsCheck: !!held || reports > 0} : {}),
      updatedAt: FieldValue.serverTimestamp(),
    }, {merge: true});
    return {id, status, held, isNew: !current.exists};
  });
  // The seller learns of a new review; a company's managers find it in Course reviews.
  const sellerId = item.extra.sellerId;
  if (result.isNew && result.status === "published" && safeId(sellerId)) {
    const seller = await db.doc(`users/${sellerId}`).get();
    const service = item.type === "service";
    await notify(sellerId, seller.get("preferredLanguage") ?? data.language,
      service ? `Your service "${item.title.slice(0, 80)}" has a new review.` : "You have a new review as a seller on Market.",
      service ? `Votre service « ${item.title.slice(0, 80)} » a reçu un nouvel avis.` : "Vous avez reçu un nouvel avis comme vendeur sur le Marché.",
      reviewRoute({...item.extra, type: item.type, itemId: item.itemId}));
  }
  return {id: result.id, status: result.status, held: result.held};
}

/** Removes one review with its note, its reports and its share of the totals. */
async function removeReview(db: Firestore, id: string): Promise<void> {
  await db.runTransaction(async (tx) => {
    const review = await tx.get(db.doc(`reviews/${id}`));
    const before = counted(review.data());
    if (before) {
      const stats = await tx.get(statsRef(db, review.get("type"), review.get("itemKey")));
      const copies = await readCopies(tx, db, review.data() as Data);
      writeTotals(tx, stats, copies, review.data() as Data, before, null);
    }
    tx.delete(review.ref);
    tx.delete(db.doc(`reviewPrivate/${id}`));
  });
  await deleteAll(db, db.collection("reviewReports").where("reviewId", "==", id));
}

async function deleteAll(db: Firestore, query: Query): Promise<void> {
  const found = await query.limit(400).get();
  if (found.empty) return;
  const batch = db.batch();
  found.docs.forEach((document) => batch.delete(document.ref));
  await batch.commit();
}

/**
 * Everything a person wrote in reviews, for deleteUser: their home page
 * review, their reviews (the totals follow), private notes and reports. Also
 * what others wrote about them as a seller or provider, and their sales.
 * @param {string} uid The person.
 * @return {Promise<number>} How many reviews and notes went.
 */
export async function deleteReviewsOf(uid: string): Promise<number> {
  const db = getFirestore();
  const [reviews, about, notes] = await Promise.all([
    db.collection("reviews").where("authorId", "==", uid).select().get(),
    db.collection("reviews").where("sellerId", "==", uid).select("type", "itemKey").get(),
    db.collection("reviewPrivate").where("authorId", "==", uid).select().get(),
  ]);
  const ids = Array.from(new Set([...reviews.docs, ...about.docs, ...notes.docs].map((document) => document.id)));
  for (const id of ids) await removeReview(db, id);
  const totals = new Set(about.docs.map((document) => statsRef(db, document.get("type"), document.get("itemKey")).path));
  await Promise.all(Array.from(totals).map((path) => db.doc(path).delete()));
  await deleteAll(db, db.collection("reviewReports").where("reporterId", "==", uid));
  await deleteAll(db, db.collection("marketSales").where("sellerId", "==", uid));
  await deleteAll(db, db.collection("marketSales").where("buyerId", "==", uid));
  await db.doc(`siteReviews/${uid}`).delete();
  return ids.length;
}

const millis = (value: unknown) => value instanceof Timestamp ? value.toMillis() : null;

/** A review as the inbox and the admin page show it (dates in ms). */
function listed(document: DocumentSnapshot, hidden: Data | undefined, admin: boolean): Data {
  const data = document.data() ?? {};
  return {
    id: document.id, type: data.type, itemId: data.openedId ?? data.itemId, itemTitle: data.itemTitle,
    organizationId: data.organizationId ?? null, rating: data.rating, tags: data.tags ?? [], text: (admin ? hidden?.pendingText : "") || (data.text ?? ""),
    slug: data.slug ?? null, about: data.about ?? "",
    language: data.language, authorName: data.authorName, evidence: data.evidence, status: data.status, edited: data.edited === true,
    reply: data.reply ? {text: (data.reply as Data).text, name: (data.reply as Data).name, beforeEdit: (data.reply as Data).beforeEdit === true} : null,
    createdAt: millis(data.createdAt), updatedAt: millis(data.updatedAt),
    ...(admin ? {
      authorId: data.authorId, held: hidden?.held ?? null, reports: Number(hidden?.reports ?? 0),
      reportReasons: hidden?.reportReasons ?? [], decision: decisionOf(hidden),
    } : {}),
  };
}

/** Private feedback without its author; the date is enough to act on it. */
function listedNote(document: DocumentSnapshot): Data {
  return {
    id: document.id.replace(/_[^_]*$/, "") + "_" + (millis(document.get("noteAt")) ?? 0),
    itemTitle: document.get("itemTitle"), itemId: document.get("itemId"), organizationId: document.get("organizationId") ?? null,
    note: document.get("note"), 
    // In a small team the progress could give the author away.
    percent: document.get("organizationId") ? null : document.get("percent") ?? null, at: millis(document.get("noteAt")), done: document.get("noteDone") === true,
  };
}

const newestNotes = (db: Firestore, organizationId: string | null) => db.collection("reviewPrivate")
  .where("organizationId", "==", organizationId).orderBy("noteAt", "desc").limit(60).get()
  .then((found) => found.docs.filter((document) => !!document.get("note")).map(listedNote));

export const reviewAction = onCall({region: REGION}, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to write a review.");
  const data = (request.data ?? {}) as Data;
  const db = getFirestore();

  switch (data.action) {
  case "save":
    return save(request, uid, data);

  case "may": {
    if (!isSellerType(data.type)) throw invalid("Unknown action.");
    return {evidence: (await sellerSubject(uid, data)).evidence};
  }

  case "delete": {
    await removeReview(db, ownId(data.id, uid));
    return {ok: true};
  }

  case "mine": {
    const hidden = await db.doc(`reviewPrivate/${ownId(data.id, uid)}`).get();
    return {note: str(hidden.get("note"), 800), text: str(hidden.get("pendingText"), 800), held: hidden.get("held") ?? null, decision: decisionOf(hidden.data())};
  }

  case "reply": {
    if (!safeId(data.id)) throw gone();
    const reply = checkReply(data.text);
    if (!reply.ok) throw invalid(reply.message);
    const ref = db.doc(`reviews/${data.id}`);
    const review = await ref.get();
    if (!review.exists || review.get("status") !== "published") throw gone();
    const organizationId = (review.get("organizationId") ?? null) as string | null;
    const sellerId = review.get("sellerId") as string | null | undefined;
    const allowed = sellerId ? sellerId === uid : organizationId ? await rankIn(db, uid, organizationId) >= MANAGER : await isPlatformAdministrator(request);
    if (!allowed) throw new HttpsError("permission-denied", isSellerType(review.get("type")) ? "Only the seller can reply." : "Only the course's team can reply.");
    const name = sellerId ? await memberName(db, sellerId) ?? "The seller" :
      organizationId ? str((await db.doc(`organizations/${organizationId}`).get()).get("name"), 120) || "The organization" : "Zebron";
    const first = !review.get("reply");
    await ref.update({reply: reply.value ? {text: reply.value, name, at: Timestamp.now(), beforeEdit: false} : null});
    await db.doc(`reviewPrivate/${data.id}`).set({replyBy: uid, replyAt: FieldValue.serverTimestamp()}, {merge: true});
    if (reply.value && first) {
      const title = str(review.get("itemTitle"), 80);
      await notify(String(review.get("authorId")), review.get("language"),
        `${name} replied to your review of "${title}".`, `${name} a répondu à votre avis sur « ${title} ».`, reviewRoute(review.data() as Data));
    }
    return {name};
  }

  case "report":
    return report(request, uid, data);

  case "inbox": {
    const organizationId = data.organizationId;
    if (!safeId(organizationId)) throw invalid("An organization is required.");
    if (await rankIn(db, uid, organizationId) < MANAGER && !(await isPlatformAdministrator(request))) {
      throw new HttpsError("permission-denied", "Only managers and above can open this page.");
    }
    const [reviews, notes] = await Promise.all([
      db.collection("reviews").where("organizationId", "==", organizationId).orderBy("updatedAt", "desc").limit(100).get(),
      newestNotes(db, organizationId),
    ]);
    return {reviews: reviews.docs.filter((document) => ["published", "hidden"].includes(document.get("status"))).map((document) => listed(document, undefined, false)), notes};
  }

  case "siteSave": {
    const checked = checkSiteReview(data);
    if (!checked.ok) throw invalid(checked.message);
    const ref = db.doc(`siteReviews/${uid}`);
    const current = await ref.get();
    await ref.set({
      userId: uid, ...checked.value, status: "pending", moderatorNote: "", reviewedAt: null, reviewedBy: null,
      createdAt: current.get("createdAt") ?? FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    return {ok: true};
  }

  case "siteDelete":
    await db.doc(`siteReviews/${uid}`).delete();
    return {ok: true};
  }
  throw invalid("Unknown action.");
});

async function report(request: CallableRequest<unknown>, uid: string, data: Data) {
  const db = getFirestore();
  const id = data.id;
  const reason = data.reason as ReportReason;
  if (!safeId(id)) throw gone();
  if (!REPORT_REASONS.includes(reason)) throw invalid("Choose what is wrong.");
  const review = await db.doc(`reviews/${id}`).get();
  const organizationId = (review.get("organizationId") ?? null) as string | null;
  const [rank, isAdmin] = await Promise.all([rankIn(db, uid, organizationId), isPlatformAdministrator(request)]);
  if (!review.exists || review.get("status") !== "published" || (review.get("visibleTo") && rank < 1 && !isAdmin)) throw gone();
  if (review.get("authorId") === uid) throw invalid("You cannot report your own review.");
  const reviewedSide = isSellerType(review.get("type")) ? review.get("sellerId") === uid || rank >= 1 : organizationId ? rank >= STAFF : isAdmin;

  return db.runTransaction(async (tx) => {
    const [current, hidden, existing, stats] = await tx.getAll(
      review.ref, db.doc(`reviewPrivate/${id}`), db.doc(`reviewReports/${id}_${uid}`), statsRef(db, review.get("type"), review.get("itemKey")));
    if (!current.exists || current.get("status") !== "published") throw gone();
    if (existing.exists && existing.get("status") === "open") throw new HttpsError("already-exists", "You have already reported this review. Zebron will check it.");
    const hide = reportHides(reason, reviewedSide, hidden.get("cleared") === true);
    const copies = hide ? await readCopies(tx, db, current.data() as Data) : [];
    tx.set(existing.ref, {
      reviewId: id, reporterId: uid, reviewedSide, reason, details: str(data.details, 1000), status: "open", createdAt: FieldValue.serverTimestamp(),
    });
    tx.set(hidden.ref, {
      type: current.get("type"), itemKey: current.get("itemKey"), itemId: current.get("itemId"), itemTitle: current.get("itemTitle"),
      organizationId, authorId: current.get("authorId"),
      reports: FieldValue.increment(1), reportReasons: FieldValue.arrayUnion(reason), needsCheck: true,
      ...(hide ? {held: "reported"} : {}), updatedAt: FieldValue.serverTimestamp(),
    }, {merge: true});
    if (hide) {
      tx.update(current.ref, {status: "held"});
      writeTotals(tx, stats, copies, current.data() as Data, counted(current.data()), null);
    }
    return {hidden: hide};
  });
}

/** Reads the reviews that go with these private records, or the other way round. */
async function withPrivate(db: Firestore, ids: string[], from: "reviews" | "reviewPrivate"): Promise<Map<string, DocumentSnapshot>> {
  if (!ids.length) return new Map();
  const found = await db.getAll(...ids.map((id) => db.doc(`${from}/${id}`)));
  return new Map(found.filter((document) => document.exists).map((document) => [document.id, document]));
}

export const moderateReview = onCall({region: REGION}, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "You must be signed in.");
  const data = (request.data ?? {}) as Data;
  const db = getFirestore();
  const isAdmin = await isPlatformAdministrator(request);
  const adminOnly = () => {
    if (!isAdmin) throw new HttpsError("permission-denied", "Only platform administrators can perform this operation.");
  };

  switch (data.action) {
  case "list": {
    adminOnly();
    const [queue, recent, notes] = await Promise.all([
      db.collection("reviewPrivate").where("needsCheck", "==", true).limit(100).get(),
      db.collection("reviews").orderBy("updatedAt", "desc").limit(100).get(),
      newestNotes(db, null),
    ]);
    const waiting = await withPrivate(db, queue.docs.map((document) => document.id), "reviews");
    const known = new Map<string, DocumentSnapshot>(queue.docs.map((document) => [document.id, document]));
    const rest = recent.docs.filter((document) => !waiting.has(document.id));
    // Hidden and rejected ones show why.
    const decided = await withPrivate(db, rest.filter((document) => document.get("status") !== "published").map((document) => document.id), "reviewPrivate");
    return {
      queue: Array.from(waiting.values()).map((document) => listed(document, known.get(document.id)?.data(), true)),
      recent: rest.map((document) => listed(document, decided.get(document.id)?.data(), true)),
      notes,
    };
  }

  case "note": {
    // Private feedback read and handled. Its list id hides the author, so find it by item and date.
    const organizationId = data.organizationId ? data.organizationId : null;
    if (organizationId !== null && !safeId(organizationId)) throw invalid("An organization is required.");
    if (!isAdmin && await rankIn(db, uid, organizationId) < MANAGER) throw new HttpsError("permission-denied", "Only managers and above can do this.");
    const at = Number(data.at);
    if (!Number.isFinite(at)) throw invalid("Unknown feedback.");
    const found = await db.collection("reviewPrivate").where("organizationId", "==", organizationId)
      .where("noteAt", ">=", Timestamp.fromMillis(at)).where("noteAt", "<", Timestamp.fromMillis(at + 1)).orderBy("noteAt", "desc").limit(5).get();
    const match = found.docs.find((document) => listedNote(document).id === data.id);
    if (!match) throw new HttpsError("not-found", "This feedback no longer exists.");
    await match.ref.update({noteDone: data.done === true});
    return {ok: true};
  }

  case "publish":
  case "clean":
  case "hide":
  case "reject":
    return decide(db, uid, isAdmin, data);

  case "recount": {
    adminOnly();
    if (!safeId(data.id)) throw gone();
    return recount(db, data.id);
  }

  case "siteDecide": {
    adminOnly();
    const status = data.status;
    if (!safeId(data.id) || !["pending", "approved", "rejected"].includes(String(status))) throw invalid("A review and a decision are required.");
    const ref = db.doc(`siteReviews/${data.id}`);
    if (!(await ref.get()).exists) throw gone();
    await ref.update({
      status, moderatorNote: status === "rejected" ? str(data.note, 300) : "", reviewedAt: FieldValue.serverTimestamp(),
      reviewedBy: uid, updatedAt: FieldValue.serverTimestamp(),
    });
    return {ok: true};
  }

  case "siteDelete":
    adminOnly();
    if (!safeId(data.id)) throw gone();
    await db.doc(`siteReviews/${data.id}`).delete();
    return {ok: true};
  }
  throw invalid("Unknown action.");
});

/** Publish, publish without contact details, hide or reject; recorded with who, when and why. */
async function decide(db: Firestore, uid: string, isAdmin: boolean, data: Data) {
  const {id, action} = data;
  if (!safeId(id)) throw gone();
  const reason = data.reason as ReportReason;
  const down = action === "hide" || action === "reject";
  if (down && !REPORT_REASONS.includes(reason)) throw invalid("Choose a reason.");
  const ref = db.doc(`reviews/${id}`);
  const review = await ref.get();
  if (!review.exists) throw gone();
  const visibleTo = review.get("visibleTo") as string | null;
  if (!isAdmin && (!visibleTo || !["hide", "publish"].includes(String(action)) || await rankIn(db, uid, visibleTo) < MANAGER)) {
    throw new HttpsError("permission-denied", "Only platform administrators can perform this operation.");
  }
  const status: ReviewStatus = action === "hide" ? "hidden" : action === "reject" ? "rejected" : "published";
  const result = await db.runTransaction(async (tx) => {
    const [current, hidden, stats] = await tx.getAll(ref, db.doc(`reviewPrivate/${id}`), statsRef(db, review.get("type"), review.get("itemKey")));
    if (!current.exists) throw gone();
    const stored = current.data() as Data;
    // A manager may only bring back what a manager hid, never what Zebron holds or hid.
    if (!isAdmin && action === "publish" && (stored.status !== "hidden" || (hidden.get("decision") as Data | null)?.side !== "organization")) {
      throw new HttpsError("permission-denied", "Zebron is checking this review.");
    }
    const copies = await readCopies(tx, db, stored);
    // A text waiting to be read comes out of the private record with the decision.
    const words = str(hidden.get("pendingText"), 800) || String(stored.text ?? "");
    const text = action === "clean" ? withoutContact(words) : words;
    const before = counted(stored);
    tx.update(ref, {status, text, ...(stored.textPending ? {textPending: false} : {})});
    tx.set(hidden.ref, {
      held: null, pendingText: "", cleared: status === "published" && isAdmin,
      // Hiding by an organization does not close the reports: Zebron still reads them.
      ...(isAdmin ? {needsCheck: false, reports: 0, reportReasons: []} : {}),
      decision: {action, reason: down ? reason : null, note: down ? str(data.note, 300) : "", by: uid, side: isAdmin ? "zebron" : "organization", at: Timestamp.now()},
      updatedAt: FieldValue.serverTimestamp(),
    }, {merge: true});
    writeTotals(tx, stats, copies, stored, before, counted({...stored, status}));
    return {status, text, was: stored.status, review: stored};
  });
  if (isAdmin) {
    const open = await db.collection("reviewReports").where("reviewId", "==", id).where("status", "==", "open").limit(400).get();
    if (!open.empty) {
      const batch = db.batch();
      open.docs.forEach((document) => batch.update(document.ref, {status: down ? "resolved" : "dismissed", closedBy: uid, closedAt: FieldValue.serverTimestamp()}));
      await batch.commit();
    }
  }
  if (result.was !== result.status) {
    const title = str(result.review.itemTitle, 80);
    await notify(String(result.review.authorId), result.review.language,
      down ? `Your review of "${title}" is not shown. Open it to see why, change it or delete it.` : `Your review of "${title}" is now published.`,
      down ? `Votre avis sur « ${title} » n’est pas affiché. Ouvrez-le pour voir pourquoi, le modifier ou le supprimer.` : `Votre avis sur « ${title} » est maintenant publié.`,
      reviewRoute(result.review));
  }
  return {status: result.status, text: result.text};
}

/** Counts an item's published reviews again (after a repair by hand, or when the stars on the item were lost). */
async function recount(db: Firestore, id: string) {
  const review = await db.doc(`reviews/${id}`).get();
  if (!review.exists) throw gone();
  const stored = review.data() as Data;
  return db.runTransaction(async (tx) => {
    const all = await tx.get(db.collection("reviews").where("type", "==", stored.type).where("itemKey", "==", stored.itemKey).where("status", "==", "published"));
    const copies = await readCopies(tx, db, stored);
    let totals = readTotals(undefined);
    for (const document of all.docs) totals = changeTotals(totals, null, counted(document.data()));
    tx.set(statsRef(db, stored.type, stored.itemKey), {
      ...totals, type: stored.type, itemKey: stored.itemKey, visibleTo: stored.visibleTo ?? null, hour: null, updatedAt: FieldValue.serverTimestamp(),
    });
    writeCopies(tx, copies, stored, itemRating(totals));
    return itemRating(totals);
  });
}
