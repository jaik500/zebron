import { getFirestore } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";

/**
 * How many people follow a Community member, and how many they follow.
 *
 * The rules let a member list only the follows they are part of
 * (userFollows: followerId or followingId == their uid), so who follows whom
 * stays private. A profile only needs the two numbers, so this returns
 * counts, never ids. Two count() aggregations (one read per 1,000 follows).
 *
 * Also the member's number of connections (connections.ts, status accepted)
 * and the viewer's own connection with them (status and who invited), so the
 * profile's Connect button needs no other call.
 *
 * Client: CommunityUserProfileComponent (community-user-profile.component.ts).
 */

const REGION = "us-central1";

const clean = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const safeId = (value: string): boolean => /^[A-Za-z0-9_-]{1,128}$/.test(value);

export const getFollowCounts = onCall({ region: REGION }, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Sign in to see community profiles.");
  }
  const userId = clean((request.data as Record<string, unknown> | null)?.userId);
  if (!safeId(userId)) {
    throw new HttpsError("invalid-argument", "A member is required.");
  }

  const db = getFirestore();
  const follows = db.collection("userFollows");
  const viewerId = request.auth.uid;
  const pair = viewerId < userId ? `${viewerId}_${userId}` : `${userId}_${viewerId}`;
  const [followers, following, connections, mine] = await Promise.all([
    follows.where("followingId", "==", userId).count().get(),
    follows.where("followerId", "==", userId).count().get(),
    db.collection("connections").where("userIds", "array-contains", userId)
      .where("status", "==", "accepted").count().get(),
    viewerId === userId ? Promise.resolve(null) : db.doc(`connections/${pair}`).get(),
  ]);
  const status = mine?.get("status");

  return {
    followers: followers.data().count,
    following: following.data().count,
    connections: connections.data().count,
    connection: status === "pending" || status === "accepted" ?
      {status, requesterId: String(mine?.get("requesterId") ?? "")} : null,
  };
});
