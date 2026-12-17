import "./firebase-admin";

import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {
  blockedBetween,
  notifyMember,
  separatedFrom,
} from "./connections";
import {pairId, personCard} from "./connections-policy";
import {
  RECOMMENDATION_ACTIONS,
  RecommendationAction,
  RecommendationStatus,
  cleanRecommendation,
  nextStatus,
} from "./recommendations-policy";

/**
 * Written recommendations (communityProfiles/{userId}/recommendations/
 * {authorId}). Browsers only read them (firestore.rules: shown ones by
 * members, all of them by the two people concerned); this callable makes
 * every change.
 *
 * recommendationAction({action, userId, authorId?, relationship?, text?}):
 * - write: the caller recommends userId. They must be connected
 *   (connections/{pairId} accepted) and neither may have blocked the other
 *   in Messages; two separated members can't. A new or changed
 *   recommendation waits for the member (status pending) and notifies them.
 * - accept / hide / show: the member (caller = userId) decides about
 *   authorId's recommendation. Accepting notifies the author.
 * - delete: the member or the author deletes it.
 *
 * Client: features/community/services/recommendation.service.ts.
 */

const REGION = "us-central1";
const safeId = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);

export const recommendationAction = onCall({region: REGION},
  async (request) => {
    const callerId = request.auth?.uid;
    if (!callerId) {
      throw new HttpsError("unauthenticated",
        "Sign in to write recommendations.");
    }
    const data = (request.data ?? {}) as Record<string, unknown>;
    const action = data.action as RecommendationAction;
    const userId = data.userId;
    if (!RECOMMENDATION_ACTIONS.includes(action) || !safeId(userId)) {
      throw new HttpsError("invalid-argument",
        "A member and an action are required.");
    }
    const db = getFirestore();
    const now = FieldValue.serverTimestamp();
    const gone = new HttpsError("not-found",
      "This recommendation no longer exists.");

    if (action === "write") {
      if (userId === callerId) {
        throw new HttpsError("invalid-argument",
          "You can't recommend yourself.");
      }
      const cleaned = cleanRecommendation(data.relationship, data.text);
      if ("error" in cleaned) {
        throw new HttpsError("invalid-argument", cleaned.error);
      }
      const [connection, mine, theirs] = await db.getAll(
        db.doc(`connections/${pairId(callerId, userId)}`),
        db.doc(`communityProfiles/${callerId}`),
        db.doc(`communityProfiles/${userId}`),
      );
      if (connection.get("status") !== "accepted" || !theirs.exists) {
        throw new HttpsError("failed-precondition",
          "You can recommend only your connections.");
      }
      if (await blockedBetween(callerId, userId)) {
        throw new HttpsError("failed-precondition",
          "You can't recommend this member.");
      }
      if ((await separatedFrom(request.auth, [userId])).size) {
        throw new HttpsError("not-found", "This member was not found.");
      }
      const me = personCard(mine.data(), request.auth?.token.name || "Member");
      const ref = db.doc(
        `communityProfiles/${userId}/recommendations/${callerId}`);
      const existing = await ref.get();
      await ref.set({
        authorId: callerId,
        authorName: me.displayName,
        authorPhotoUrl: me.photoUrl,
        authorHeadline: me.headline,
        relationship: cleaned.relationship,
        text: cleaned.text,
        status: "pending",
        createdAt: existing.exists ? existing.get("createdAt") ?? now : now,
        updatedAt: now,
      });
      await notifyMember("recommendation", userId, callerId, me,
        existing.exists ?
          `${me.displayName} changed the recommendation they wrote you.` :
          `${me.displayName} wrote you a recommendation.`,
        `/community/users/${userId}`);
      return {status: "pending"};
    }

    const authorId = data.authorId;
    if (!safeId(authorId)) {
      throw new HttpsError("invalid-argument", "A recommendation is required.");
    }
    const ref = db.doc(
      `communityProfiles/${userId}/recommendations/${authorId}`);
    const current = await ref.get();
    if (!current.exists) throw gone;

    if (action === "delete") {
      if (callerId !== userId && callerId !== authorId) {
        throw new HttpsError("permission-denied",
          "Only the member or the author can delete a recommendation.");
      }
      await ref.delete();
      return {status: "deleted"};
    }

    if (callerId !== userId) {
      throw new HttpsError("permission-denied",
        "Only the member recommended can do this.");
    }
    const status = nextStatus(action,
      current.get("status") as RecommendationStatus);
    if (!status) throw gone;
    if (action === "accept" &&
        (await separatedFrom(request.auth, [authorId])).size) throw gone;
    await ref.update({status, updatedAt: now});
    if (action === "accept") {
      const me = personCard(
        (await db.doc(`communityProfiles/${callerId}`).get()).data(),
        request.auth?.token.name || "Member");
      await notifyMember("recommendation", authorId, callerId, me,
        `${me.displayName} added your recommendation to their profile.`,
        `/community/users/${callerId}`);
    }
    return {status};
  });
