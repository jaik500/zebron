/* eslint-disable max-len */
import { getFirestore, FieldValue, Firestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { HttpsError, onCall, CallableRequest } from "firebase-functions/v2/https";

import { isPlatformAdministrator } from "./platform-admin-authorization";

/**
 * Organization Messages: private chats between members of one
 * organization, on its own Messages page (/partner/org/{id}/community/chat).
 *
 * Who may start chats is the organization's choice (organization
 * administrators and owners set it):
 *
 *   organizations/{id}/settings/messaging = { mode, updatedAt, updatedBy }
 *     everyone  any member can find and message any other member
 *     staff     staff, managers, admins and owners start chats; members reply (default)
 *     off       no new chats (existing conversations stay open)
 *
 * Members can't read their organization's member list, so these functions
 * hand out only what the chosen mode allows: user id, display name and
 * photo (never email). Conversations are created here (with organizationId)
 * because firestore.rules refuse organization conversations from browsers.
 * Each person's own message settings (chatSettings/{uid}: blocked,
 * allowFrom) still apply.
 *
 *   getOrganizationMessaging({ organizationId })
 *   startOrganizationConversation({ organizationId, otherUserId })
 *   setOrganizationMessagingMode({ organizationId, mode })
 */

const REGION = "us-central1";
const ROLE_RANK: Record<string, number> = {
  org_member: 1,
  org_staff: 2,
  org_manager: 3,
  org_admin: 4,
  org_owner: 5,
};
const STAFF_RANK = 2;
const ADMIN_RANK = 4;
const MAX_MEMBERS = 2000;

export type MessagingMode = "everyone" | "staff" | "off";
export const MESSAGING_MODES: readonly MessagingMode[] = ["everyone", "staff", "off"];
export const DEFAULT_MESSAGING_MODE: MessagingMode = "staff";

const clean = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const safeId = (value: string): boolean => /^[A-Za-z0-9_-]{1,128}$/.test(value);

/** Whether someone with this rank may start a chat under this mode. */
export function canStartChats(mode: MessagingMode, rank: number): boolean {
  if (rank < 1) return false;
  if (mode === "everyone") return true;
  if (mode === "staff") return rank >= STAFF_RANK;
  return false;
}

interface Caller {
  db: Firestore;
  uid: string;
  organizationId: string;
  rank: number;
  isPlatformAdmin: boolean;
  mode: MessagingMode;
}

/** Signed in, a valid organization that is active, and an active member (or a platform administrator). */
async function caller(request: CallableRequest<unknown>): Promise<Caller> {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to use Messages.");
  const data = (request.data ?? {}) as Record<string, unknown>;
  const organizationId = clean(data.organizationId);
  if (!safeId(organizationId)) throw new HttpsError("invalid-argument", "An organization is required.");

  const db = getFirestore();
  const organizationRef = db.collection("organizations").doc(organizationId);
  const [isPlatformAdmin, organization, membership, settings] = await Promise.all([
    isPlatformAdministrator(request),
    organizationRef.get(),
    db.doc(`organizationMemberships/${uid}_${organizationId}`).get(),
    organizationRef.collection("settings").doc("messaging").get(),
  ]);
  const status = clean(organization.get("status")) || (organization.get("active") === false ? "suspended" : "active");
  if (!organization.exists || status !== "active") {
    throw new HttpsError("failed-precondition", "This organization isn't active.");
  }
  const rank = membership.get("active") === true ? ROLE_RANK[clean(membership.get("role"))] ?? 0 : 0;
  if (!isPlatformAdmin && rank < 1) {
    throw new HttpsError("permission-denied", "Only members of this organization can use its Messages.");
  }
  const savedMode = clean(settings.get("mode")) as MessagingMode;
  const mode = MESSAGING_MODES.includes(savedMode) ? savedMode : DEFAULT_MESSAGING_MODE;
  return { db, uid, organizationId, rank: isPlatformAdmin ? Math.max(rank, ADMIN_RANK) : rank, isPlatformAdmin, mode };
}

interface Person {
  userId: string;
  displayName: string;
  photoUrl: string | null;
  role: string;
}

/** Display name and photo: the Community profile first, then the account. */
async function people(db: Firestore, ids: string[]): Promise<Map<string, { displayName: string; photoUrl: string | null }>> {
  const result = new Map<string, { displayName: string; photoUrl: string | null }>();
  for (let index = 0; index < ids.length; index += 200) {
    const slice = ids.slice(index, index + 200);
    const [profiles, users] = await Promise.all([
      db.getAll(...slice.map((id) => db.collection("communityProfiles").doc(id))),
      db.getAll(...slice.map((id) => db.collection("users").doc(id))),
    ]);
    slice.forEach((id, position) => {
      const profile = profiles[position].data() ?? {};
      const user = users[position].data() ?? {};
      const name =
        clean(profile.displayName) ||
        clean(user.displayName) ||
        [clean(user.firstName), clean(user.lastName)].filter(Boolean).join(" ") ||
        "Member";
      result.set(id, { displayName: name, photoUrl: clean(profile.photoUrl) || clean(user.photoUrl) || null });
    });
  }
  return result;
}

/**
 * The organization's messaging mode, what the caller may do, and the people
 * they may start a chat with (empty when they can't start chats).
 */
export const getOrganizationMessaging = onCall({ region: REGION }, async (request) => {
  const who = await caller(request);
  const canStart = canStartChats(who.mode, who.rank);
  let list: Person[] = [];

  if (canStart) {
    const snapshot = await who.db
      .collection("organizationMemberships")
      .where("organizationId", "==", who.organizationId)
      .limit(MAX_MEMBERS)
      .get();
    const members = snapshot.docs
      .map((document) => document.data())
      .filter((item) => item.active === true && clean(item.userId) && clean(item.userId) !== who.uid);
    const details = await people(who.db, members.map((item) => clean(item.userId)));
    list = members
      .map((item) => {
        const id = clean(item.userId);
        const detail = details.get(id);
        return { userId: id, displayName: detail?.displayName ?? "Member", photoUrl: detail?.photoUrl ?? null, role: clean(item.role) };
      })
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
  }

  return {
    organizationId: who.organizationId,
    mode: who.mode,
    canStart,
    canManage: who.rank >= ADMIN_RANK,
    people: list,
  };
});

/** Opens the existing conversation with that member, or creates one. */
export const startOrganizationConversation = onCall({ region: REGION }, async (request) => {
  const who = await caller(request);
  const otherUserId = clean((request.data as Record<string, unknown> | undefined)?.otherUserId);
  if (!safeId(otherUserId) || otherUserId === who.uid) {
    throw new HttpsError("invalid-argument", "Choose another member.");
  }

  const db = who.db;
  const [otherMembership, otherSettings, existingSnapshot] = await Promise.all([
    db.doc(`organizationMemberships/${otherUserId}_${who.organizationId}`).get(),
    db.doc(`chatSettings/${otherUserId}`).get(),
    db.collection("communityConversations")
      .where("participantIds", "array-contains", who.uid)
      .where("organizationId", "==", who.organizationId)
      .limit(500)
      .get(),
  ]);

  // An existing conversation opens whatever the mode (people can always reply).
  const existing = existingSnapshot.docs.find((document) => {
    const ids = document.get("participantIds");
    return Array.isArray(ids) && ids.length === 2 && ids.includes(otherUserId);
  });
  if (existing) {
    return { conversationId: existing.id, created: false };
  }

  if (!canStartChats(who.mode, who.rank)) {
    throw new HttpsError(
      "permission-denied",
      who.mode === "off" ? "New messages are turned off in this organization." : "In this organization, staff and managers start conversations. You can reply to theirs.",
    );
  }
  if (otherMembership.get("active") !== true) {
    throw new HttpsError("failed-precondition", "That person isn't an active member of this organization.");
  }

  const blocked = otherSettings.get("blocked");
  const allowFrom = clean(otherSettings.get("allowFrom")) || "everyone";
  if (Array.isArray(blocked) && blocked.includes(who.uid)) {
    throw new HttpsError("permission-denied", "This person isn't accepting new messages from you.");
  }
  if (allowFrom === "nobody") {
    throw new HttpsError("permission-denied", "This person isn't accepting new messages.");
  }
  if (allowFrom === "following") {
    const follows = await db.doc(`userFollows/${otherUserId}_${who.uid}`).get();
    if (!follows.exists) {
      throw new HttpsError("permission-denied", "This person only accepts new messages from people they follow.");
    }
  }

  const details = await people(db, [who.uid, otherUserId]);
  const participantInfo = [who.uid, otherUserId].map((id) => ({
    userId: id,
    displayName: details.get(id)?.displayName ?? "Member",
    ...(details.get(id)?.photoUrl ? { photoUrl: details.get(id)?.photoUrl } : {}),
  }));
  const reference = await db.collection("communityConversations").add({
    type: "direct",
    organizationId: who.organizationId,
    participantIds: [who.uid, otherUserId].sort(),
    participantInfo,
    lastMessage: "",
    lastMessageSenderId: "",
    lastMessageAt: null,
    unreadCounts: { [who.uid]: 0, [otherUserId]: 0 },
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  logger.info("Organization conversation created", { organizationId: who.organizationId, conversationId: reference.id });
  return { conversationId: reference.id, created: true };
});

/** Organization administrators and owners (and platform administrators) choose the mode. */
export const setOrganizationMessagingMode = onCall({ region: REGION }, async (request) => {
  const who = await caller(request);
  if (who.rank < ADMIN_RANK) {
    throw new HttpsError("permission-denied", "Only organization administrators and owners can change this.");
  }
  const mode = clean((request.data as Record<string, unknown> | undefined)?.mode) as MessagingMode;
  if (!MESSAGING_MODES.includes(mode)) {
    throw new HttpsError("invalid-argument", "Choose everyone, staff or off.");
  }
  await who.db.doc(`organizations/${who.organizationId}/settings/messaging`).set({
    mode,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: who.uid,
  });
  return { mode };
});
