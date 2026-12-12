/**
 * RondConnect "For you" feed: keeps each member's topic interests
 * (users/{uid}/feedProfile/main) from what they react to, comment on and
 * save. Public posts only (organization communities are not ranked), and
 * never the member's own posts. The weighting is in feed-profile-policy.ts.
 */
import "./firebase-admin";

import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {logger} from "firebase-functions";
import {onDocumentCreated} from "firebase-functions/v2/firestore";

import {FeedProfileData, FeedSignal, addFeedSignal} from "./feed-profile-policy";

const REGION = "us-central1";
const db = () => getFirestore();

const isId = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);

/**
 * Adds one action to a member's interests.
 * @param {string} userId Who acted.
 * @param {string} postId On which post.
 * @param {FeedSignal} signal What they did.
 * @return {Promise<void>} Done.
 */
async function recordFeedSignal(userId: string, postId: string, signal: FeedSignal): Promise<void> {
  if (!isId(userId) || !isId(postId)) return;
  const post = (await db().doc(`communityPosts/${postId}`).get()).data();
  if (!post || post.organizationId || post.authorId === userId) return;
  const topicId = post.topicId;
  if (!isId(topicId)) return;

  const ref = db().doc(`users/${userId}/feedProfile/main`);
  try {
    await db().runTransaction(async (transaction) => {
      const stored = (await transaction.get(ref)).data();
      const profile: FeedProfileData | null = stored ?
        {
          topics: (stored.topics ?? {}) as Record<string, number>,
          updatedAtMs: stored.updatedAt instanceof Timestamp ? stored.updatedAt.toMillis() : Date.now(),
        } :
        null;
      const next = addFeedSignal(profile, topicId, signal, Date.now());
      transaction.set(ref, {topics: next.topics, updatedAt: Timestamp.fromMillis(next.updatedAtMs)});
    });
  } catch (error) {
    logger.warn("feed-profile: could not record", {userId, postId, signal, error: String(error)});
  }
}

export const feedProfileOnReaction = onDocumentCreated(
  {region: REGION, document: "communityPosts/{postId}/reactions/{userId}"},
  async (event) => recordFeedSignal(event.params.userId, event.params.postId, "reaction"),
);

export const feedProfileOnComment = onDocumentCreated(
  {region: REGION, document: "communityPosts/{postId}/comments/{commentId}"},
  async (event) => {
    const comment = event.data?.data();
    if (!comment || comment.status === "deleted") return;
    await recordFeedSignal(comment.authorId, event.params.postId, "comment");
  },
);

export const feedProfileOnSave = onDocumentCreated(
  {region: REGION, document: "users/{userId}/communityBookmarks/{postId}"},
  async (event) => recordFeedSignal(event.params.userId, event.params.postId, "save"),
);
