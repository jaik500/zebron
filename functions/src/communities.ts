import "./firebase-admin";

import {
  DocumentReference,
  FieldValue,
  Transaction,
  getFirestore,
} from "firebase-admin/firestore";
import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";

import {
  CommunityInput,
  SEED_COMMUNITIES,
  communitySlug,
  memberDocId,
  readCommunityInput,
  validCommunityId,
} from "./communities-policy";
import {
  GROUP_KIND,
  leavesGroupWithoutModerator,
  validInviteCode,
} from "./member-groups-policy";
import {
  isPlatformAdministrator,
  requirePlatformAdministrator,
} from "./platform-admin-authorization";

/**
 * Joinable communities (network plan 1d, communities-policy.ts).
 * The browser only reads communities and communityMembers
 * (firestore.rules); every change goes through these callables, which keep
 * the member counts and the moderator list right.
 */
const COMMUNITIES = "communities";
const MEMBERS = "communityMembers";

/** The signed-in caller's id. */
function caller(request: CallableRequest<unknown>): string {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in first.");
  return uid;
}

/** The communityId the browser sent. */
function communityIdOf(data: Record<string, unknown>): string {
  if (!validCommunityId(data.communityId)) {
    throw new HttpsError("invalid-argument", "Choose a community.");
  }
  return data.communityId;
}

/** A member id (a Firebase user id) the browser sent. */
function userIdOf(data: Record<string, unknown>): string {
  const userId = typeof data.userId === "string" ? data.userId : "";
  if (!/^[A-Za-z0-9]{1,128}$/.test(userId)) {
    throw new HttpsError("invalid-argument", "Choose a member.");
  }
  return userId;
}

/** Name and photo shown in the members list. */
export async function memberCard(
  userId: string,
): Promise<{displayName: string; photoUrl: string}> {
  const profile = (await getFirestore()
    .doc(`communityProfiles/${userId}`).get()).data() ?? {};
  const user = profile.displayName ? {} : (await getFirestore()
    .doc(`users/${userId}`).get()).data() ?? {};
  const name = String(profile.displayName ?? user.displayName ??
    user.name ?? "").slice(0, 120);
  const photo = String(profile.photoUrl ?? profile.photoURL ??
    user.photoURL ?? user.photoUrl ?? "").slice(0, 1000);
  return {displayName: name || "Member", photoUrl: photo};
}

/** The community, or not-found. */
async function readCommunity(
  tx: Transaction,
  communityId: string,
): Promise<{ref: DocumentReference; data: Record<string, unknown>}> {
  const ref = getFirestore().doc(`${COMMUNITIES}/${communityId}`);
  const snapshot = await tx.get(ref);
  if (!snapshot.exists) {
    throw new HttpsError("not-found", "This community no longer exists.");
  }
  return {ref, data: snapshot.data() ?? {}};
}

/** Whether uid moderates the community (or is a platform administrator). */
async function canModerate(
  request: CallableRequest<unknown>,
  data: Record<string, unknown>,
): Promise<boolean> {
  const moderators = Array.isArray(data.moderatorIds) ?
    data.moderatorIds : [];
  return moderators.includes(request.auth?.uid) ||
    await isPlatformAdministrator(request);
}

/** Whether a communities document is a member-made group. */
export function isGroup(data: Record<string, unknown>): boolean {
  return data.kind === GROUP_KIND;
}

/** The page of a community or group. */
export function communityRoute(
  communityId: string,
  data: Record<string, unknown>,
): string {
  return `/community/${isGroup(data) ? "groups" : "communities"}/` +
    communityId;
}

/** Tells a member something about a community (Notifications page). */
export async function notify(
  recipientIds: string[],
  actorId: string,
  message: string,
  communityId: string,
  route = `/community/communities/${communityId}`,
): Promise<void> {
  const db = getFirestore();
  const actor = await memberCard(actorId);
  await Promise.all(recipientIds.filter((id) => id && id !== actorId)
    .map((recipientId) => db.collection("communityNotifications").add({
      recipientId,
      actorId,
      actorDisplayName: actor.displayName,
      actorPhotoUrl: actor.photoUrl,
      type: "system",
      message,
      route,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    })));
}

/** A new community's document (its creator becomes its first moderator). */
function newCommunity(input: CommunityInput, uid: string) {
  return {
    ...input,
    kind: "community",
    nameLower: input.name.toLowerCase(),
    moderatorIds: [uid],
    memberCount: 1,
    pendingCount: 0,
    createdBy: uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };
}

/** The creator's membership as moderator. */
export async function moderatorMembership(communityId: string, uid: string) {
  return {
    communityId,
    userId: uid,
    status: "member",
    role: "moderator",
    ...(await memberCard(uid)),
    joinedAt: FieldValue.serverTimestamp(),
  };
}

/**
 * Create a community (platform administrators) or edit one (its moderators
 * too). {communityId?, name, description, country, city, rules,
 * visibility, active}.
 */
export const saveCommunity = onCall(async (request) => {
  const uid = caller(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const input = readCommunityInput(data);
  if (typeof input === "string") {
    throw new HttpsError("invalid-argument", input);
  }
  const db = getFirestore();
  if (data.communityId === undefined || data.communityId === null) {
    await requirePlatformAdministrator(request);
    const base = communitySlug(input.name);
    let communityId = base;
    for (let n = 2; (await db.doc(`${COMMUNITIES}/${communityId}`).get())
      .exists; n++) {
      communityId = `${base}-${n}`;
    }
    const membership = await moderatorMembership(communityId, uid);
    const batch = db.batch();
    batch.set(db.doc(`${COMMUNITIES}/${communityId}`),
      newCommunity(input, uid));
    batch.set(db.doc(`${MEMBERS}/${memberDocId(communityId, uid)}`),
      membership);
    await batch.commit();
    return {communityId};
  }
  const communityId = communityIdOf(data);
  const ref = db.doc(`${COMMUNITIES}/${communityId}`);
  const snapshot = await ref.get();
  if (!snapshot.exists) {
    throw new HttpsError("not-found", "This community no longer exists.");
  }
  if (isGroup(snapshot.data() ?? {})) {
    throw new HttpsError("failed-precondition",
      "Edit a group from its own page.");
  }
  if (!await canModerate(request, snapshot.data() ?? {})) {
    throw new HttpsError("permission-denied",
      "Only its moderators can edit this community.");
  }
  await ref.update({
    ...input,
    nameLower: input.name.toLowerCase(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return {communityId};
});

/**
 * Platform administrators: add the communities Zebron starts with
 * (SEED_COMMUNITIES) that do not exist yet.
 */
export const seedCommunities = onCall(async (request) => {
  await requirePlatformAdministrator(request);
  const uid = caller(request);
  const db = getFirestore();
  let added = 0;
  for (const seed of SEED_COMMUNITIES) {
    const communityId = communitySlug(seed.name);
    const ref = db.doc(`${COMMUNITIES}/${communityId}`);
    const existing = await ref.get();
    if (existing.exists) {
      // Communities made before groups existed have no kind yet.
      if (!existing.get("kind")) await ref.update({kind: "community"});
      continue;
    }
    const batch = db.batch();
    batch.set(ref, newCommunity(seed, uid));
    batch.set(db.doc(`${MEMBERS}/${memberDocId(communityId, uid)}`),
      await moderatorMembership(communityId, uid));
    await batch.commit();
    added++;
  }
  return {added};
});

/**
 * Join a community or group: a public one at once, an approval one (or a
 * private group) as a request its moderators answer. A private group's
 * invite link ({invite: code}) or a moderator's invitation lets the person
 * join at once (groupInvites, member-groups.ts); an invited person who had
 * asked to join becomes a member. Returns {status: "member" | "pending"}.
 */
export const joinCommunity = onCall(async (request) => {
  const uid = caller(request);
  const input = (request.data ?? {}) as Record<string, unknown>;
  const communityId = communityIdOf(input);
  const invite = validInviteCode(input.invite) ? input.invite : "";
  const card = await memberCard(uid);
  const db = getFirestore();
  const result = await db.runTransaction(async (tx) => {
    const {ref, data} = await readCommunity(tx, communityId);
    const memberRef = db.doc(`${MEMBERS}/${memberDocId(communityId, uid)}`);
    const existing = await tx.get(memberRef);
    const group = isGroup(data);
    if (data.active === false || (group && data.hidden === true)) {
      if (existing.exists) {
        return {status: String(existing.get("status")), data, isNew: false};
      }
      throw new HttpsError("failed-precondition", group ?
        "This group is closed to new members." :
        "This community is closed to new members.");
    }
    const asks = data.visibility === "approval" ||
      data.visibility === "private";
    let invited = false;
    if (asks && group) {
      const [link, personal] = await Promise.all([
        tx.get(db.doc(`groupInvites/${communityId}`)),
        tx.get(db.doc(`groupInvites/${communityId}_${uid}`)),
      ]);
      invited = personal.exists ||
        (!!invite && link.get("code") === invite);
      if (personal.exists) tx.delete(personal.ref);
    }
    if (existing.exists) {
      if (existing.get("status") !== "pending" || !invited) {
        return {status: String(existing.get("status")), data, isNew: false};
      }
      // Invited after asking: the request becomes a membership.
      tx.update(memberRef, {
        status: "member",
        joinedAt: FieldValue.serverTimestamp(),
      });
      tx.update(ref, {
        memberCount: FieldValue.increment(1),
        pendingCount: FieldValue.increment(-1),
      });
      return {status: "member", data, isNew: false};
    }
    const status = asks && !invited ? "pending" : "member";
    tx.set(memberRef, {
      communityId,
      userId: uid,
      status,
      role: "member",
      ...card,
      [status === "member" ? "joinedAt" : "requestedAt"]:
        FieldValue.serverTimestamp(),
    });
    tx.update(ref, status === "member" ?
      {memberCount: FieldValue.increment(1)} :
      {pendingCount: FieldValue.increment(1)});
    return {status, data, isNew: true};
  });
  if (result.isNew && result.status === "pending") {
    const moderators = (Array.isArray(result.data.moderatorIds) ?
      result.data.moderatorIds : []) as string[];
    await notify(moderators, uid,
      `${card.displayName} asked to join ${String(result.data.name)}.`,
      communityId, communityRoute(communityId, result.data));
  }
  return {status: result.status};
});

/** Leave a community, or withdraw a request to join. */
export const leaveCommunity = onCall(async (request) => {
  const uid = caller(request);
  const communityId = communityIdOf(
    (request.data ?? {}) as Record<string, unknown>);
  const db = getFirestore();
  await db.runTransaction(async (tx) => {
    const {ref, data} = await readCommunity(tx, communityId);
    const memberRef = db.doc(`${MEMBERS}/${memberDocId(communityId, uid)}`);
    const existing = await tx.get(memberRef);
    if (!existing.exists) return;
    if (isGroup(data) && existing.get("status") === "member" &&
      leavesGroupWithoutModerator(data.moderatorIds, uid,
        Number(data.memberCount ?? 0))) {
      throw new HttpsError("failed-precondition",
        "Make another member a moderator before you leave.");
    }
    tx.delete(memberRef);
    tx.update(ref, existing.get("status") === "member" ? {
      memberCount: FieldValue.increment(-1),
      moderatorIds: FieldValue.arrayRemove(uid),
    } : {pendingCount: FieldValue.increment(-1)});
  });
  return {status: "none"};
});

/**
 * Moderators: answer a request or manage a member.
 * {communityId, userId, action: "approve" | "decline" | "remove" |
 * "moderator" | "member"} ("moderator" makes a member a moderator,
 * "member" takes that back).
 */
export const manageCommunityMember = onCall(async (request) => {
  caller(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const communityId = communityIdOf(data);
  const userId = userIdOf(data);
  const action = String(data.action ?? "");
  if (!["approve", "decline", "remove", "moderator", "member"]
    .includes(action)) {
    throw new HttpsError("invalid-argument", "Choose what to do.");
  }
  const db = getFirestore();
  const outcome = await db.runTransaction(async (tx) => {
    const {ref, data: community} = await readCommunity(tx, communityId);
    if (!await canModerate(request, community)) {
      throw new HttpsError("permission-denied",
        "Only this community's moderators can do that.");
    }
    const memberRef = db.doc(
      `${MEMBERS}/${memberDocId(communityId, userId)}`);
    const member = await tx.get(memberRef);
    if (!member.exists) {
      throw new HttpsError("not-found", "This person is not a member.");
    }
    const status = member.get("status");
    if (action === "approve") {
      if (status !== "pending") return {community, notifyText: ""};
      tx.update(memberRef, {
        status: "member",
        joinedAt: FieldValue.serverTimestamp(),
      });
      tx.update(ref, {
        memberCount: FieldValue.increment(1),
        pendingCount: FieldValue.increment(-1),
      });
      return {
        community,
        notifyText: `You are now a member of ${String(community.name)}.`,
      };
    }
    if (isGroup(community) && status === "member" &&
      (action === "remove" || action === "member") &&
      leavesGroupWithoutModerator(community.moderatorIds, userId,
        Number(community.memberCount ?? 0))) {
      throw new HttpsError("failed-precondition",
        "Make another member a moderator first.");
    }
    if (action === "decline" || action === "remove") {
      tx.delete(memberRef);
      tx.update(ref, status === "member" ? {
        memberCount: FieldValue.increment(-1),
        moderatorIds: FieldValue.arrayRemove(userId),
      } : {pendingCount: FieldValue.increment(-1)});
      return {community, notifyText: ""};
    }
    if (status !== "member") {
      throw new HttpsError("failed-precondition",
        "Approve this person first.");
    }
    const moderator = action === "moderator";
    tx.update(memberRef, {role: moderator ? "moderator" : "member"});
    tx.update(ref, {
      moderatorIds: moderator ? FieldValue.arrayUnion(userId) :
        FieldValue.arrayRemove(userId),
    });
    return {
      community,
      notifyText: moderator ?
        `You are now a moderator of ${String(community.name)}.` : "",
    };
  });
  if (outcome.notifyText) {
    await notify([userId], request.auth?.uid ?? "", outcome.notifyText,
      communityId, communityRoute(communityId, outcome.community));
  }
  return {ok: true};
});

/**
 * Moderators: hide a post from their community, or show it again.
 * {postId, hidden}.
 */
export const moderateCommunityGroupPost = onCall(async (request) => {
  const uid = caller(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const postId = typeof data.postId === "string" ? data.postId : "";
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(postId) ||
    typeof data.hidden !== "boolean") {
    throw new HttpsError("invalid-argument", "Choose a post.");
  }
  const db = getFirestore();
  const postRef = db.doc(`communityPosts/${postId}`);
  const post = (await postRef.get()).data();
  const communityId = post?.communityId;
  if (!post || !validCommunityId(communityId)) {
    throw new HttpsError("not-found", "This post is not in a community.");
  }
  const community = (await db.doc(`${COMMUNITIES}/${communityId}`).get())
    .data() ?? {};
  if (!await canModerate(request, community)) {
    throw new HttpsError("permission-denied",
      "Only this community's moderators can do that.");
  }
  // The same fields as CommunityPostService.moderatePost, so hidden posts
  // also show on the platform's moderation page.
  await postRef.update({
    status: data.hidden ? "hidden" : "published",
    moderationStatus: data.hidden ? "flagged" : "approved",
    moderatedBy: uid,
    moderatedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return {ok: true};
});
