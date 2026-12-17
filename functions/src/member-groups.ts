/* eslint-disable max-len */
import "./firebase-admin";

import {randomBytes, randomUUID} from "node:crypto";

import {getAuth} from "firebase-admin/auth";
import {DocumentData, FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";

import {communitySlug, memberDocId, validCommunityId} from "./communities-policy";
import {isGroup, memberCard, moderatorMembership, notify} from "./communities";
import {separatedFrom} from "./connections";
import {pairId} from "./connections-policy";
import {
  GROUP_KIND,
  GROUP_REPORT_REASONS,
  GroupReportReason,
  MAX_INVITES_PER_CALL,
  checkGroupCreator,
  groupLimitFor,
  hidesGroup,
  missingProfileSteps,
  readBirthDate,
  readCustomLimit,
  readGroupInput,
  readGroupPhoto,
  readGroupVisibility,
} from "./member-groups-policy";
import {isPlatformAdministrator, requirePlatformAdministrator} from "./platform-admin-authorization";

/**
 * Member-made Groups in RondConnect (member-groups-policy.ts has the rules).
 *
 * - saveGroup: create a group (members with a complete profile, 16 or
 *   older, under their limit) or edit one (its moderators).
 * - getGroupAllowance: whether the caller may create a group, and why not.
 * - groupInvite: the private invite link (moderators), a new link, or
 *   inviting connections.
 * - reportGroup: Report this group; the third open report (or one about a
 *   young person's safety) hides it until Zebron reviews it.
 * - adminGroupAction: Admin → Groups (platform administrators): close,
 *   reopen, reports, and a member's group limit.
 *
 * Joining, leaving, members and moderators use the communities callables
 * (communities.ts), which know about groups.
 *
 * Data: communities/{id} with kind "group"; communityMembers as for
 * communities; groupInvites/{groupId} (link code) and
 * groupInvites/{groupId}_{uid} (a moderator's invitation), groupLimits/{uid}
 * (limit, verified, birthDate) and groupReports/{groupId}_{uid}: server only,
 * no browser access (no rules). Photos: Storage communityGroups/{id}/.
 */
const REGION = "us-central1";
const COMMUNITIES = "communities";
const MEMBERS = "communityMembers";

type Data = Record<string, unknown>;

/**
 * The signed-in caller.
 * @param {CallableRequest} request The call.
 * @return {string} Their uid.
 */
function caller(request: CallableRequest<unknown>): string {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in first.");
  return uid;
}

/**
 * The groupId the browser sent.
 * @param {Data} data The call's data.
 * @return {string} The group id.
 */
function groupIdOf(data: Data): string {
  if (!validCommunityId(data.groupId)) throw new HttpsError("invalid-argument", "Choose a group.");
  return data.groupId;
}

/** The group, or not-found (communities that are not groups count as missing). */
async function readGroup(groupId: string): Promise<DocumentData> {
  const snapshot = await getFirestore().doc(`${COMMUNITIES}/${groupId}`).get();
  const data = snapshot.data();
  if (!snapshot.exists || !data || !isGroup(data)) throw new HttpsError("not-found", "This group no longer exists.");
  return data;
}

/**
 * Whether the caller moderates the group (or is a platform administrator).
 * @param {CallableRequest} request The call.
 * @param {DocumentData} group The group document.
 * @return {Promise<boolean>} True when they may manage it.
 */
async function isModerator(request: CallableRequest<unknown>, group: DocumentData): Promise<boolean> {
  const ids = Array.isArray(group.moderatorIds) ? group.moderatorIds : [];
  return ids.includes(request.auth?.uid) || await isPlatformAdministrator(request);
}

/** A random invite code (24 letters and digits). */
function newInviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  return [...randomBytes(24)].map((byte) => alphabet[byte % alphabet.length]).join("");
}

/** Saves a group photo in Storage; returns its download link and path. */
async function savePhoto(groupId: string, value: unknown): Promise<{photoUrl: string; photoPath: string}> {
  const photo = readGroupPhoto(value);
  if (typeof photo === "string") throw new HttpsError("invalid-argument", photo);
  const extension = photo.contentType.split("/")[1].replace("jpeg", "jpg");
  const path = `communityGroups/${groupId}/photo-${Date.now()}.${extension}`;
  const token = randomUUID();
  const bucket = getStorage().bucket();
  await bucket.file(path).save(photo.bytes, {
    contentType: photo.contentType,
    metadata: {cacheControl: "public, max-age=31536000", metadata: {firebaseStorageDownloadTokens: token}},
  });
  return {
    photoUrl: `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`,
    photoPath: path,
  };
}

/**
 * Deletes an old group photo (ignores anything outside communityGroups/).
 * @param {unknown} path Its Storage path.
 */
async function deletePhoto(path: unknown): Promise<void> {
  if (typeof path !== "string" || !path.startsWith("communityGroups/")) return;
  await getStorage().bucket().file(path).delete({ignoreNotFound: true}).catch(() => undefined);
}

/** What the server knows about a would-be creator (four reads and a count). */
async function creatorState(uid: string) {
  const db = getFirestore();
  const [user, profile, limits, seller, created] = await Promise.all([
    db.doc(`users/${uid}`).get(),
    db.doc(`communityProfiles/${uid}`).get(),
    db.doc(`groupLimits/${uid}`).get(),
    db.doc(`serviceSellers/${uid}`).get(),
    db.collection(COMMUNITIES).where("kind", "==", GROUP_KIND).where("createdBy", "==", uid).count().get(),
  ]);
  const u = user.data() ?? {};
  const p = profile.data() ?? {};
  const settings = limits.data();
  // The date of birth given once, here or when offering a service.
  const birth = (settings?.birthDate ?? seller.get("birthDate")) as Timestamp | undefined;
  return {
    missing: missingProfileSteps({
      displayName: p.displayName ?? u.displayName,
      photoUrl: u.photoUrl ?? u.photoURL ?? p.photoUrl,
      headline: p.headline,
      city: u.city,
      country: u.currentCountry,
    }),
    birthMs: birth instanceof Timestamp ? birth.toMillis() : null,
    created: created.data().count,
    limit: groupLimitFor(settings),
  };
}

/** Whether the caller may create a group now: {canCreate, reason, message, limit, created, missing}. */
export const getGroupAllowance = onCall({region: REGION}, async (request) => {
  const uid = caller(request);
  const state = await creatorState(uid);
  const check = checkGroupCreator({...state, nowMs: Date.now()});
  return {
    canCreate: check.ok,
    reason: check.ok ? "" : check.reason,
    message: check.ok ? "" : check.message,
    limit: state.limit,
    created: state.created,
    missing: state.missing,
  };
});

/**
 * Create a group: {name, description, country, city, rules, visibility,
 * photo?, birthDate?}; or edit one: {groupId, ...same without visibility,
 * photo (data URL to replace, null to remove, absent to keep)}.
 * Returns {groupId}.
 */
export const saveGroup = onCall({region: REGION}, async (request) => {
  const uid = caller(request);
  const data = (request.data ?? {}) as Data;
  const input = readGroupInput(data);
  if (typeof input === "string") throw new HttpsError("invalid-argument", input);
  const db = getFirestore();

  if (data.groupId !== undefined && data.groupId !== null) {
    const groupId = groupIdOf(data);
    const group = await readGroup(groupId);
    if (!await isModerator(request, group)) {
      throw new HttpsError("permission-denied", "Only this group's moderators can edit it.");
    }
    let photo: {photoUrl: string; photoPath: string} | null | undefined;
    if (data.photo === null) photo = null;
    else if (data.photo !== undefined) photo = await savePhoto(groupId, data.photo);
    await db.doc(`${COMMUNITIES}/${groupId}`).update({
      ...input,
      nameLower: input.name.toLowerCase(),
      ...(photo === undefined ? {} : photo ?? {photoUrl: FieldValue.delete(), photoPath: FieldValue.delete()}),
      updatedAt: FieldValue.serverTimestamp(),
    });
    if (photo !== undefined) await deletePhoto(group.photoPath);
    return {groupId};
  }

  const visibility = readGroupVisibility(data.visibility);
  if (!visibility) throw new HttpsError("invalid-argument", "Choose who can see the group.");
  const state = await creatorState(uid);
  const now = Date.now();
  let newBirthMs: number | null = null;
  if (state.birthMs === null && data.birthDate !== undefined) {
    const birth = readBirthDate(data.birthDate, now);
    if (typeof birth === "string") throw new HttpsError("invalid-argument", birth);
    newBirthMs = birth;
  }
  const check = checkGroupCreator({...state, birthMs: state.birthMs ?? newBirthMs, nowMs: now});
  if (newBirthMs !== null) {
    // Saved once (even when too young), never shown, never asked again.
    await db.doc(`groupLimits/${uid}`).set({birthDate: Timestamp.fromMillis(newBirthMs)}, {merge: true});
  }
  if (!check.ok) throw new HttpsError("failed-precondition", check.message, {reason: check.reason});

  const base = communitySlug(input.name);
  let groupId = base;
  for (let n = 2; (await db.doc(`${COMMUNITIES}/${groupId}`).get()).exists; n++) {
    groupId = `${base.slice(0, 56)}-${n}`;
  }
  const photo = data.photo ? await savePhoto(groupId, data.photo) : null;
  const batch = db.batch();
  batch.set(db.doc(`${COMMUNITIES}/${groupId}`), {
    ...input,
    ...(photo ?? {}),
    kind: GROUP_KIND,
    visibility,
    nameLower: input.name.toLowerCase(),
    moderatorIds: [uid],
    memberCount: 1,
    pendingCount: 0,
    reportCount: 0,
    active: true,
    hidden: false,
    createdBy: uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  batch.set(db.doc(`${MEMBERS}/${memberDocId(groupId, uid)}`), await moderatorMembership(groupId, uid));
  await batch.commit();
  return {groupId};
});

/**
 * Invitations: {groupId, action}.
 * - "link": the private group's invite code (moderators; made on first use).
 * - "reset": a new code; the old link stops working (moderators).
 * - "connections" {userIds}: invite up to 20 accepted connections. In a
 *   private group only moderators invite, and the invited join at once.
 */
export const groupInvite = onCall({region: REGION}, async (request) => {
  const uid = caller(request);
  const data = (request.data ?? {}) as Data;
  const groupId = groupIdOf(data);
  const action = String(data.action ?? "");
  const group = await readGroup(groupId);
  const db = getFirestore();
  if (group.active === false || group.hidden === true) {
    throw new HttpsError("failed-precondition", "This group is closed to new members.");
  }
  const moderator = await isModerator(request, group);
  const isPrivate = group.visibility === "private";

  if (action === "link" || action === "reset") {
    if (!isPrivate) return {code: ""};
    if (!moderator) throw new HttpsError("permission-denied", "Only this group's moderators can share its invite link.");
    const ref = db.doc(`groupInvites/${groupId}`);
    const stored = action === "link" ? (await ref.get()).get("code") : undefined;
    if (typeof stored === "string" && stored) return {code: stored};
    const code = newInviteCode();
    await ref.set({groupId, code, updatedBy: uid, updatedAt: FieldValue.serverTimestamp()});
    return {code};
  }

  if (action !== "connections") throw new HttpsError("invalid-argument", "Choose what to do.");
  const membership = await db.doc(`${MEMBERS}/${memberDocId(groupId, uid)}`).get();
  if (membership.get("status") !== "member" && !moderator) {
    throw new HttpsError("permission-denied", "Join this group to invite people.");
  }
  if (isPrivate && !moderator) {
    throw new HttpsError("permission-denied", "Only this group's moderators can invite people to a private group.");
  }
  const raw = Array.isArray(data.userIds) ? data.userIds : [];
  const userIds = [...new Set(raw.filter((id): id is string => typeof id === "string" && /^[A-Za-z0-9]{1,128}$/.test(id) && id !== uid))];
  if (!userIds.length) throw new HttpsError("invalid-argument", "Choose who to invite.");
  if (userIds.length > MAX_INVITES_PER_CALL) {
    throw new HttpsError("invalid-argument", `Invite at most ${MAX_INVITES_PER_CALL} people at a time.`);
  }
  const [connections, memberships, outOfReach] = await Promise.all([
    db.getAll(...userIds.map((id) => db.doc(`connections/${pairId(uid, id)}`))),
    db.getAll(...userIds.map((id) => db.doc(`${MEMBERS}/${memberDocId(groupId, id)}`))),
    separatedFrom(request.auth, userIds),
  ]);
  const invited = userIds.filter((id, i) =>
    connections[i].get("status") === "accepted" && memberships[i].get("status") !== "member" && !outOfReach.has(id));
  if (isPrivate && invited.length) {
    const batch = db.batch();
    invited.forEach((id) => batch.set(db.doc(`groupInvites/${groupId}_${id}`), {
      groupId, userId: id, invitedBy: uid, createdAt: FieldValue.serverTimestamp(),
    }));
    await batch.commit();
  }
  const card = await memberCard(uid);
  await notify(invited, uid, `${card.displayName} invited you to join the group ${String(group.name)}.`,
    groupId, `/community/groups/${groupId}`);
  return {invited: invited.length, skipped: userIds.length - invited.length};
});

/**
 * Report this group: {groupId, reason, details}. One open report per member
 * per group (groupReports/{groupId}_{uid}).
 */
export const reportGroup = onCall({region: REGION}, async (request) => {
  const uid = caller(request);
  const data = (request.data ?? {}) as Data;
  const groupId = groupIdOf(data);
  const reason = data.reason as GroupReportReason;
  const details = typeof data.details === "string" ? data.details.trim().slice(0, 1000) : "";
  if (!GROUP_REPORT_REASONS.includes(reason)) throw new HttpsError("invalid-argument", "Choose what is wrong.");
  const db = getFirestore();
  const groupRef = db.doc(`${COMMUNITIES}/${groupId}`);
  const reportRef = db.doc(`groupReports/${groupId}_${uid}`);
  return db.runTransaction(async (tx) => {
    const [group, existing] = await Promise.all([tx.get(groupRef), tx.get(reportRef)]);
    if (!group.exists || !isGroup(group.data() ?? {})) throw new HttpsError("not-found", "This group no longer exists.");
    const moderators = (group.get("moderatorIds") ?? []) as unknown[];
    if (moderators.includes(uid)) throw new HttpsError("invalid-argument", "You cannot report a group you moderate.");
    if (existing.exists && existing.get("status") === "open") {
      throw new HttpsError("already-exists", "You have already reported this group. Zebron will review it.");
    }
    const open = Number(group.get("reportCount") ?? 0) + 1;
    const hide = hidesGroup(reason, open);
    tx.set(reportRef, {
      groupId,
      groupName: String(group.get("name") ?? "").slice(0, 120),
      reporterId: uid,
      reason,
      details,
      status: "open",
      createdAt: FieldValue.serverTimestamp(),
    });
    tx.update(groupRef, {
      reportCount: open,
      lastReportedAt: FieldValue.serverTimestamp(),
      ...(hide ? {hidden: true, hiddenAt: FieldValue.serverTimestamp()} : {}),
    });
    return {hidden: hide};
  });
});

/** Finds a member by email or user id (Admin → Groups). */
async function findMember(value: unknown): Promise<{uid: string; email: string; displayName: string}> {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new HttpsError("invalid-argument", "Enter the member's email or user id.");
  try {
    const user = text.includes("@") ? await getAuth().getUserByEmail(text) : await getAuth().getUser(text);
    return {uid: user.uid, email: user.email ?? "", displayName: user.displayName ?? ""};
  } catch {
    throw new HttpsError("not-found", "No member has this email or user id.");
  }
}

/** Closes a group's open reports with a resolution. */
async function closeReports(groupId: string, resolution: string, uid: string): Promise<void> {
  const db = getFirestore();
  const open = await db.collection("groupReports").where("groupId", "==", groupId).where("status", "==", "open").limit(200).get();
  if (open.empty) return;
  const batch = db.batch();
  open.docs.forEach((doc) => batch.update(doc.ref, {
    status: resolution, resolvedBy: uid, resolvedAt: FieldValue.serverTimestamp(),
  }));
  await batch.commit();
}

/**
 * Admin → Groups (platform administrators): {action, ...}.
 * - "close" {groupId}: closed (no new members, a notice on its page).
 * - "reopen" {groupId}: open and shown again; open reports dismissed.
 * - "reports" {groupId}: its reports, newest first (50).
 * - "getLimit" {user}: a member's limit (email or user id).
 * - "setLimit" {user, limit (0-200 or null for the default), verified}.
 */
export const adminGroupAction = onCall({region: REGION}, async (request) => {
  await requirePlatformAdministrator(request);
  const uid = caller(request);
  const data = (request.data ?? {}) as Data;
  const action = String(data.action ?? "");
  const db = getFirestore();

  if (action === "close" || action === "reopen") {
    const groupId = groupIdOf(data);
    await readGroup(groupId);
    const close = action === "close";
    await db.doc(`${COMMUNITIES}/${groupId}`).update(close ?
      {active: false, closedBy: uid, closedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()} :
      {active: true, hidden: false, reportCount: 0, closedBy: FieldValue.delete(), closedAt: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp()});
    await closeReports(groupId, close ? "actioned" : "dismissed", uid);
    return {ok: true};
  }

  if (action === "reports") {
    const groupId = groupIdOf(data);
    const snapshot = await db.collection("groupReports").where("groupId", "==", groupId).limit(50).get();
    const reports = snapshot.docs.map((doc) => {
      const r = doc.data();
      return {
        reporterId: String(r.reporterId ?? ""),
        reason: String(r.reason ?? ""),
        details: String(r.details ?? ""),
        status: String(r.status ?? ""),
        createdAt: r.createdAt instanceof Timestamp ? r.createdAt.toMillis() : null,
      };
    }).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
    return {reports};
  }

  if (action === "getLimit" || action === "setLimit") {
    const member = await findMember(data.user);
    const ref = db.doc(`groupLimits/${member.uid}`);
    if (action === "setLimit") {
      const limit = readCustomLimit(data.limit);
      if (limit === undefined) throw new HttpsError("invalid-argument", "Enter a whole number from 0 to 200, or leave it empty for the default.");
      if (typeof data.verified !== "boolean") throw new HttpsError("invalid-argument", "Say whether the member is verified.");
      await ref.set({
        limit: limit === null ? FieldValue.delete() : limit,
        verified: data.verified,
        updatedBy: uid,
        updatedAt: FieldValue.serverTimestamp(),
      }, {merge: true});
    }
    const [settings, created] = await Promise.all([
      ref.get(),
      db.collection(COMMUNITIES).where("kind", "==", GROUP_KIND).where("createdBy", "==", member.uid).count().get(),
    ]);
    const stored = settings.data() ?? {};
    return {
      ...member,
      limit: groupLimitFor(stored),
      customLimit: typeof stored.limit === "number" ? stored.limit : null,
      verified: stored.verified === true,
      created: created.data().count,
    };
  }

  throw new HttpsError("invalid-argument", "Choose what to do.");
});
