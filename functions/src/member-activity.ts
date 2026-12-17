/* eslint-disable max-len */
import { DocumentSnapshot, getFirestore, Firestore, Timestamp } from "firebase-admin/firestore";
import { CallableRequest, HttpsError, onCall } from "firebase-functions/v2/https";

import { separatedFrom } from "./connections";

/**
 * A member's public Community comments, for their profile's Activity
 * (Comments tab).
 *
 * Comments don't record which community they belong to, so the browser
 * can't safely list "all comments by this person": some sit under an
 * organization's private posts. This function reads them with the Admin
 * SDK and returns only comments that are published, on posts in the public
 * Zebron Community that are published and approved.
 *
 *   getMemberCommunityComments({ userId, after? })
 *     -> { comments: [...], next: string | null, total: number, totalCapped: boolean }
 *
 * Only signed-in people can call it (Community profiles are for signed-in
 * members only). Each comment carries a short preview, never more.
 * A separated member gets no comments by, or on the posts of, another one.
 */

const REGION = "us-central1";
/** Comments returned per page. */
const PAGE = 10;
/** Comments read per pass while filling a page (some are skipped). */
const BATCH = 30;
/** Passes per call, so one call stays cheap. */
const MAX_PASSES = 4;
/** The count is exact up to this many public comments. */
const COUNT_CAP = 300;
const PREVIEW = 280;

const clean = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const safeId = (value: string): boolean => /^[A-Za-z0-9_-]{1,128}$/.test(value);
const millis = (value: unknown): number | null => (value instanceof Timestamp ? value.toMillis() : null);

export interface MemberCommentItem {
  commentId: string;
  postId: string;
  postTitle: string;
  content: string;
  createdAt: number | null;
  likes: number;
  isReply: boolean;
}

/** Post id → whether it is a published, approved post in the public Community the caller may see (and its title). */
async function publicPosts(db: Firestore, auth: CallableRequest["auth"], postIds: string[], cache: Map<string, { ok: boolean; title: string }>): Promise<void> {
  const missing = [...new Set(postIds)].filter((id) => !cache.has(id));
  if (!missing.length) return;
  const snapshots = await db.getAll(...missing.map((id) => db.collection("communityPosts").doc(id)));
  const hidden = await separatedFrom(auth, snapshots.map((snapshot) => clean(snapshot.get("authorId"))));
  snapshots.forEach((snapshot) => {
    const data = snapshot.data();
    const ok = !!data &&
      !hidden.has(clean(data.authorId)) &&
      (data.organizationId === null || data.organizationId === undefined) &&
      data.status === "published" &&
      data.moderationStatus === "approved";
    cache.set(snapshot.id, { ok, title: clean(data?.title) || "a post" });
  });
}

function totalLikes(value: unknown): number {
  if (!value || typeof value !== "object") return 0;
  return Object.values(value as Record<string, unknown>).reduce<number>((sum, count) => sum + (typeof count === "number" && count > 0 ? count : 0), 0);
}

export const getMemberCommunityComments = onCall({ region: REGION }, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Sign in to see community activity.");
  }
  const data = (request.data ?? {}) as Record<string, unknown>;
  const userId = clean(data.userId);
  if (!safeId(userId)) {
    throw new HttpsError("invalid-argument", "A member is required.");
  }
  if ((await separatedFrom(request.auth, [userId])).size) {
    return { comments: [], next: null, total: 0, totalCapped: false };
  }
  // Cursor: "<createdAt millis>_<comment path>" of the last comment read.
  const after = clean(data.after);

  const db = getFirestore();
  const base = db.collectionGroup("comments")
    .where("authorId", "==", userId)
    .where("status", "==", "published")
    .orderBy("createdAt", "desc");

  const cache = new Map<string, { ok: boolean; title: string }>();
  const comments: MemberCommentItem[] = [];
  let cursor: DocumentSnapshot | null = null;
  if (after) {
    const path = after.slice(after.indexOf("_") + 1);
    if (/^communityPosts\/[A-Za-z0-9_-]+\/comments\/[A-Za-z0-9_-]+$/.test(path)) {
      const snapshot = await db.doc(path).get();
      cursor = snapshot.exists ? snapshot : null;
    }
  }

  let exhausted = false;
  for (let pass = 0; pass < MAX_PASSES && comments.length < PAGE && !exhausted; pass += 1) {
    const query = cursor ? base.startAfter(cursor).limit(BATCH) : base.limit(BATCH);
    const snapshot = await query.get();
    if (snapshot.size < BATCH) exhausted = true;
    if (!snapshot.size) break;
    const postIds = snapshot.docs.map((document) => document.ref.parent.parent?.id ?? "").filter(Boolean);
    await publicPosts(db, request.auth, postIds, cache);
    for (const document of snapshot.docs) {
      cursor = document;
      const postId = document.ref.parent.parent?.id ?? "";
      const post = cache.get(postId);
      if (!post?.ok) continue;
      const content = clean(document.get("content"));
      comments.push({
        commentId: document.id,
        postId,
        postTitle: post.title,
        content: content.length > PREVIEW ? `${content.slice(0, PREVIEW - 1).trimEnd()}…` : content,
        createdAt: millis(document.get("createdAt")),
        likes: totalLikes(document.get("reactionCounts")),
        isReply: !!clean(document.get("parentCommentId")),
      });
      if (comments.length >= PAGE) break;
    }
  }

  const last = comments.length >= PAGE && cursor ? cursor : (!exhausted && cursor ? cursor : null);
  const next = last ? `${millis(last.get("createdAt")) ?? 0}_${last.ref.path}` : null;

  // Total public comments (first page only): exact up to COUNT_CAP.
  let total = -1;
  let totalCapped = false;
  if (!after) {
    const all = await base.limit(COUNT_CAP).select("createdAt").get();
    const ids = all.docs.map((document) => document.ref.parent.parent?.id ?? "").filter(Boolean);
    for (let index = 0; index < ids.length; index += 100) {
      await publicPosts(db, request.auth, ids.slice(index, index + 100), cache);
    }
    total = ids.filter((id) => cache.get(id)?.ok).length;
    totalCapped = all.size >= COUNT_CAP;
  }

  return { comments, next, total, totalCapped };
});
