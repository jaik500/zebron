import "./firebase-admin";

import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {
  CONNECTION_ACTIONS,
  ConnectionAction,
  MAX_PENDING_SENT,
  StoredConnection,
  decideConnection,
  pairId,
  personCard,
} from "./connections-policy";

/**
 * Connections between RondConnect members (two-way: invite, then accept).
 * Browsers only read connections/{pairId} (firestore.rules, participants
 * only); every change goes through this callable, so the rules stay small.
 *
 * connectionAction({action, userId}):
 * - request: invite userId (or accept, when they invited you first).
 *   Refused when either has blocked the other in Messages
 *   (chatSettings.blocked), when both are separated members, with
 *   MAX_PENDING_SENT pending invitations already sent, or again too soon
 *   after an ignored or withdrawn invitation (connections-policy.ts).
 * - accept / ignore: the invited member answers.
 * - withdraw: the member who invited takes it back.
 * - remove: either member ends an accepted connection (document deleted).
 * Invitations and acceptances notify the other member
 * (communityNotifications, type "connection").
 *
 * Client: features/community/services/connection.service.ts.
 */

const REGION = "us-central1";
const safeId = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);

interface Card {
  displayName: string;
  photoUrl: string;
}

/**
 * Whether one member has blocked the other in Messages.
 * @param {string} a One uid.
 * @param {string} b The other uid.
 * @return {Promise<boolean>} True when either blocked the other.
 */
export async function blockedBetween(a: string, b: string): Promise<boolean> {
  const db = getFirestore();
  const [sa, sb] = await db.getAll(
    db.doc(`chatSettings/${a}`), db.doc(`chatSettings/${b}`));
  const blocks = (snap: FirebaseFirestore.DocumentSnapshot, other: string) => {
    const list = snap.get("blocked");
    return Array.isArray(list) && list.includes(other);
  };
  return blocks(sa, b) || blocks(sb, a);
}

/**
 * Which of these members the caller must not reach: other separated
 * members, when the caller is one too (token claim networkRestricted,
 * setNetworkRestriction). Reads nothing for everyone else.
 * @param {object} auth request.auth of the callable.
 * @param {string[]} userIds The members.
 * @return {Promise<Set<string>>} Those out of reach.
 */
export async function separatedFrom(
  auth: {uid: string; token: Record<string, unknown>} | undefined,
  userIds: string[],
): Promise<Set<string>> {
  const ids = [...new Set(userIds)].filter((id) => id && id !== auth?.uid);
  if (auth?.token.networkRestricted !== true || !ids.length) return new Set();
  const db = getFirestore();
  const found = await db.getAll(
    ...ids.map((id) => db.doc(`networkRestrictions/${id}`)));
  return new Set(found.filter((doc) => doc.get("restricted") === true)
    .map((doc) => doc.id));
}

/**
 * A RondConnect notification (Notifications page).
 * @param {string} type "connection" or "recommendation".
 * @param {string} recipientId Who is told.
 * @param {string} actorId Who acted.
 * @param {Card} actor Their name and photo.
 * @param {string} message The text shown.
 * @param {string} route Where tapping it goes.
 * @return {Promise<void>} Done.
 */
export async function notifyMember(
  type: "connection" | "recommendation",
  recipientId: string,
  actorId: string,
  actor: Card,
  message: string,
  route: string,
): Promise<void> {
  await getFirestore().collection("communityNotifications").add({
    recipientId,
    actorId,
    actorDisplayName: actor.displayName,
    actorPhotoUrl: actor.photoUrl,
    type,
    message,
    route,
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  });
}

export const connectionAction = onCall({region: REGION}, async (request) => {
  const callerId = request.auth?.uid;
  if (!callerId) {
    throw new HttpsError("unauthenticated",
      "Sign in to connect with members.");
  }
  const data = (request.data ?? {}) as Record<string, unknown>;
  const action = data.action as ConnectionAction;
  const userId = data.userId;
  if (!CONNECTION_ACTIONS.includes(action) || !safeId(userId) ||
      userId === callerId) {
    throw new HttpsError("invalid-argument",
      "A member and an action are required.");
  }

  const db = getFirestore();
  const ref = db.doc(`connections/${pairId(callerId, userId)}`);
  const current = await ref.get();
  const closedAt = current.get("closedAt") as Timestamp | undefined;
  const stored: StoredConnection | null = current.exists ? {
    status: current.get("status"),
    requesterId: current.get("requesterId"),
    recipientId: current.get("recipientId"),
    closedAtMs: closedAt?.toMillis() ?? 0,
  } : null;
  const decision = decideConnection(action, callerId, stored, Date.now());
  if (decision.kind === "refuse") {
    const details = decision.retryAfterMs ?
      {retryAfter: new Date(decision.retryAfterMs).toISOString()} :
      undefined;
    throw new HttpsError(decision.code, decision.message, details);
  }

  const now = FieldValue.serverTimestamp();
  if (decision.kind === "remove") {
    await ref.delete();
    return {status: "none"};
  }
  if (decision.kind === "ignore" || decision.kind === "withdraw") {
    const status = decision.kind === "ignore" ? "ignored" : "withdrawn";
    await ref.update({status, closedAt: now, updatedAt: now});
    return {status};
  }

  // Invite or accept: both members must still be reachable.
  if (await blockedBetween(callerId, userId)) {
    throw new HttpsError("failed-precondition",
      "You can't connect with this member. " +
      "If you blocked them in Messages, unblock them first.");
  }
  const [mine, theirs] = await db.getAll(
    db.doc(`communityProfiles/${callerId}`),
    db.doc(`communityProfiles/${userId}`),
  );
  const notFound = new HttpsError("not-found", "This member was not found.");
  if (!theirs.exists) throw notFound;
  if ((await separatedFrom(request.auth, [userId])).size) throw notFound;
  const me = personCard(mine.data(), request.auth?.token.name || "Member");
  const people = {[callerId]: me, [userId]: personCard(theirs.data())};

  if (decision.kind === "accept") {
    const requesterId = stored?.requesterId === callerId ? callerId : userId;
    await ref.update({status: "accepted", people, acceptedAt: now,
      updatedAt: now});
    await notifyMember("connection", requesterId, callerId, me,
      `${me.displayName} accepted your invitation to connect.`,
      `/community/users/${callerId}`);
    return {status: "accepted"};
  }

  // A new invitation.
  const sent = await db.collection("connections")
    .where("requesterId", "==", callerId)
    .where("status", "==", "pending").count().get();
  if (sent.data().count >= MAX_PENDING_SENT) {
    throw new HttpsError("resource-exhausted",
      `You have ${MAX_PENDING_SENT} invitations waiting for an answer. ` +
      "Withdraw some before sending more.");
  }
  await ref.set({
    userIds: [callerId, userId].sort(),
    requesterId: callerId,
    recipientId: userId,
    status: "pending",
    people,
    createdAt: now,
    updatedAt: now,
  });
  await notifyMember("connection", userId, callerId, me,
    `${me.displayName} invited you to connect.`,
    "/community/network?tab=invitations");
  return {status: "pending"};
});
