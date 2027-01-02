/* eslint-disable max-len */
import "./firebase-admin";

import { createHash } from "node:crypto";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { logger } from "firebase-functions";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";

import { ListedKind, listedUpdate } from "./notification-list-core";

/**
 * Phone notifications (web push through Firebase Cloud Messaging: free).
 *
 *   users/{uid}/pushDevices/{hash}     { token, platform, createdAt, lastSeenAt } one per browser or installed app
 *   users/{uid}/preferences/alerts     { push: { messages, support, bookings }, whatsappNumber, updatedAt }
 *
 * Both are written by these functions only (no Firestore rules needed; the
 * owner may read preferences/alerts under the existing preferences rule).
 *
 * The app's Angular service worker (ngsw-worker.js) shows the notification:
 * it reads `notification` from the push payload and opens
 * notification.data.onActionClick.default.url when it is tapped.
 *
 * Jobs, support, bookings and shop orders are also kept in the list under the bell
 * (users/{uid}/notifications), whether or not the person wants them on the phone.
 *
 * Categories (each person turns them on or off on /notifications):
 *   messages   a new chat message
 *   support    replies and status changes on support tickets
 *   bookings   new, cancelled, moved or near appointments (staff)
 *   learning   courses assigned, assignments, reviews, due dates, group invitations
 *   community  comments, replies and mentions in Community
 *   jobs       the daily job alert
 *   orders     shop orders: new ones for the shop, each step for the customer (shop-orders)
 *   admin      Zebron administrators: new support tickets, partner requests, contact messages
 *
 *   registerPushDevice({ token, platform })   unregisterPushDevice({ token })
 *   getNotificationSettings()                 saveNotificationSettings({ push?, whatsappNumber? })
 *   sendTestPush()
 *   pushOnChatMessage (communityConversations/{id}/messages/{id} created)
 *   pushOnCommunityComment (communityPosts/{postId}/comments/{id} created): writes the
 *     Community bell notifications for the post's author ("comment") and, for a reply, the
 *     parent comment's author ("reply"); the browser never wrote those
 *   pushOnCommunityNotification (communityNotifications/{id} created: comment, reply, mention)
 *   pushOnContactMessage (contactMessages/{id} created: Zebron administrators)
 */

const REGION = "us-central1";
const MAX_DEVICES = 10;
const ICON = "/icons/icon-192.png";
const BADGE = "/icons/icon-192.png";
const MANAGER_ROLES = ["org_owner", "org_admin", "org_manager"];

export type PushCategory = "messages" | "support" | "bookings" | "learning" | "community" | "jobs" | "orders" | "admin";
export const PUSH_CATEGORIES: readonly PushCategory[] = ["messages", "support", "bookings", "learning", "community", "jobs", "orders", "admin"];

export interface PushMessage {
  category: PushCategory;
  title: string;
  body: string;
  /** In-app path opened when the notification is tapped. */
  url: string;
  /** Same tag: a newer notification replaces the older one (one per chat, per ticket). */
  tag?: string;
  /** The application in the list under the bell, when the category does not say it (administrators). */
  listAs?: ListedKind;
  /** Its own line in that list; without it, one line per tag, the newest. */
  listId?: string;
  /** An appointment near (appointments/staff-reminders.ts): a small notice on the screen until it starts. */
  startsAt?: number;
  timeZone?: string;
}

const clean = (value: unknown, max = 200): string => (typeof value === "string" ? value.trim().slice(0, max) : "");
const safeId = (value: string): boolean => /^[A-Za-z0-9_-]{1,128}$/.test(value);
const tokenKey = (token: string): string => createHash("sha256").update(token).digest("hex").slice(0, 40);
const db = () => getFirestore();

/** +1 514 555 0101 → "15145550101"; "" when it isn't a full international number. */
export function cleanWhatsAppNumber(value: unknown): string {
  const digits = clean(value, 30).replace(/\D/g, "").replace(/^00/, "");
  return /^\d{8,15}$/.test(digits) ? digits : "";
}

function requireUid(uid: string | undefined): string {
  if (!uid) throw new HttpsError("unauthenticated", "Sign in first.");
  return uid;
}

async function preferencesOf(uid: string): Promise<{ push: Record<PushCategory, boolean>; whatsappNumber: string }> {
  const data = (await db().doc(`users/${uid}/preferences/alerts`).get()).data() ?? {};
  const push = (data.push ?? {}) as Record<string, unknown>;
  return {
    // Every category is on until the person turns it off.
    push: Object.fromEntries(PUSH_CATEGORIES.map((category) => [category, push[category] !== false])) as Record<PushCategory, boolean>,
    whatsappNumber: cleanWhatsAppNumber(data.whatsappNumber),
  };
}

/** The WhatsApp number a person chose to give (support staff can reply on WhatsApp); "" if none. */
export async function whatsappNumberOf(uid: string): Promise<string> {
  if (!safeId(uid)) return "";
  return (await preferencesOf(uid)).whatsappNumber;
}

/** Keeps the update in each person's list under the bell. Never throws. */
async function keepInList(people: string[], message: PushMessage): Promise<void> {
  const update = listedUpdate(message);
  if (!update || !people.length) return;
  try {
    const now = FieldValue.serverTimestamp();
    const batch = db().batch();
    // emailedAt is set, so the learners' summary email leaves it out.
    for (const uid of people) batch.set(db().doc(`users/${uid}/notifications/${update.id}`), { ...update.fields, read: false, emailedAt: now, createdAt: now });
    await batch.commit();
  } catch (error) {
    logger.warn("Updates not kept in the list.", { error, category: message.category });
  }
}

/**
 * Sends a notification to each person's phones and computers, if they turned
 * phone notifications on and didn't turn this category off. Never throws:
 * a failed push must not break the action that caused it.
 */
export async function sendPush(uids: Iterable<string>, message: PushMessage, options: { ignorePreferences?: boolean } = {}): Promise<{ sent: number; failed: number }> {
  const result = { sent: 0, failed: 0 };
  const people = [...new Set([...uids].filter(safeId))].slice(0, 200);
  await keepInList(people, message);
  try {
    for (const uid of people) {
      if (!options.ignorePreferences && !(await preferencesOf(uid)).push[message.category]) continue;
      const devices = await db().collection(`users/${uid}/pushDevices`).limit(MAX_DEVICES).get();
      const tokens = devices.docs.map((device) => clean(device.get("token"), 4096)).filter(Boolean);
      if (!tokens.length) continue;
      const url = message.url.startsWith("/") && !message.url.startsWith("//") ? message.url : "/notifications";
      const response = await getMessaging().sendEachForMulticast({
        tokens,
        webpush: {
          headers: { Urgency: "high", TTL: String(2 * 24 * 3600) },
          notification: {
            title: clean(message.title, 120) || "Zebron",
            body: clean(message.body, 240),
            icon: ICON,
            badge: BADGE,
            ...(message.tag ? { tag: clean(message.tag, 120), renotify: true } : {}),
            data: { onActionClick: { default: { operation: "navigateLastFocusedOrOpen", url } } },
          },
        },
      });
      result.sent += response.successCount;
      result.failed += response.failureCount;
      // Uninstalled apps and blocked browsers: forget their tokens.
      const stale = response.responses
        .map((item, index) => (item.success ? null : { code: item.error?.code ?? "", token: tokens[index] }))
        .filter((item): item is { code: string; token: string } => !!item && ["messaging/registration-token-not-registered", "messaging/invalid-registration-token", "messaging/invalid-argument"].includes(item.code));
      await Promise.all(stale.map((item) => db().doc(`users/${uid}/pushDevices/${tokenKey(item.token)}`).delete().catch(() => undefined)));
    }
  } catch (error) {
    logger.warn("Push notification failed.", { error, category: message.category });
  }
  return result;
}

/** An organization's managers, admins and owners (up to 50), without the person acting. */
export async function organizationManagerUids(organizationId: string, exceptUid: string | null = null): Promise<string[]> {
  if (!safeId(organizationId)) return [];
  const memberships = await db().collection("organizationMemberships").where("organizationId", "==", organizationId).limit(2000).get();
  return memberships.docs
    .map((document) => document.data())
    .filter((data) => data.active === true && MANAGER_ROLES.includes(clean(data.role)))
    .map((data) => clean(data.userId, 128))
    .filter((uid) => uid && uid !== exceptUid)
    .slice(0, 50);
}

/** Zebron's platform administrators (users/{uid}.platformRole "platform-admin", or the legacy role "admin"). */
export async function platformAdminUids(): Promise<string[]> {
  const [current, legacy] = await Promise.all([
    db().collection("users").where("platformRole", "==", "platform-admin").limit(50).get(),
    db().collection("users").where("role", "==", "admin").limit(50).get(),
  ]);
  return [...new Set([
    ...current.docs.map((document) => document.id),
    ...legacy.docs.filter((document) => document.get("platformRole") === undefined).map((document) => document.id),
  ])];
}

/** Phone notification to every Zebron administrator. Never throws. */
export async function pushToPlatformAdmins(message: Omit<PushMessage, "category">): Promise<void> {
  try {
    await sendPush(await platformAdminUids(), { ...message, category: "admin" });
  } catch (error) {
    logger.warn("Admin notification failed.", { error });
  }
}

/** Zebron accounts for these email addresses (unknown addresses are skipped). */
export async function uidsForEmails(emails: Iterable<string>): Promise<string[]> {
  const unique = [...new Set([...emails].map((email) => clean(email).toLowerCase()).filter((email) => email.includes("@")))].slice(0, 20);
  const found = await Promise.all(unique.map((email) => getAuth().getUserByEmail(email).then((user) => user.uid).catch(() => "")));
  return found.filter(Boolean);
}

// ---------- Callables ----------

export const registerPushDevice = onCall({ region: REGION }, async (request) => {
  const uid = requireUid(request.auth?.uid);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const token = clean(data.token, 4096);
  if (token.length < 20) throw new HttpsError("invalid-argument", "This device couldn't be registered.");
  const devices = db().collection(`users/${uid}/pushDevices`);
  const ref = devices.doc(tokenKey(token));
  const existing = await ref.get();
  await ref.set({
    token,
    platform: clean(data.platform, 80),
    lastSeenAt: FieldValue.serverTimestamp(),
    ...(existing.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
  }, { merge: true });
  // Keep the newest few: old browsers and reinstalled apps leave tokens behind.
  const all = await devices.orderBy("lastSeenAt", "desc").get();
  await Promise.all(all.docs.slice(MAX_DEVICES).map((device) => device.ref.delete()));
  return { ok: true };
});

export const unregisterPushDevice = onCall({ region: REGION }, async (request) => {
  const uid = requireUid(request.auth?.uid);
  const token = clean((request.data as Record<string, unknown> | undefined)?.token, 4096);
  if (token) await db().doc(`users/${uid}/pushDevices/${tokenKey(token)}`).delete();
  return { ok: true };
});

export const getNotificationSettings = onCall({ region: REGION }, async (request) => {
  const uid = requireUid(request.auth?.uid);
  const [preferences, devices, admins] = await Promise.all([preferencesOf(uid), db().collection(`users/${uid}/pushDevices`).count().get(), platformAdminUids()]);
  // The "Zebron administration" switch is only shown to administrators.
  return { ...preferences, devices: devices.data().count, isPlatformAdmin: admins.includes(uid) };
});

export const saveNotificationSettings = onCall({ region: REGION }, async (request) => {
  const uid = requireUid(request.auth?.uid);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const changes: Record<string, unknown> = { updatedAt: Timestamp.now() };
  if (data.push && typeof data.push === "object") {
    const push = data.push as Record<string, unknown>;
    for (const category of PUSH_CATEGORIES) {
      if (typeof push[category] === "boolean") changes[`push.${category}`] = push[category];
    }
  }
  if (data.whatsappNumber !== undefined) {
    const raw = clean(data.whatsappNumber, 30);
    const number = cleanWhatsAppNumber(raw);
    if (raw && !number) throw new HttpsError("invalid-argument", "Enter your WhatsApp number with its country code, for example +1 514 555 0101.");
    changes.whatsappNumber = number;
  }
  const ref = db().doc(`users/${uid}/preferences/alerts`);
  // update() understands "push.messages"; the first save creates the document.
  await ref.update(changes).catch(async () => {
    const created: Record<string, unknown> = { updatedAt: changes.updatedAt };
    const push: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(changes)) {
      if (key.startsWith("push.")) push[key.slice(5)] = value as boolean;
      else if (key === "whatsappNumber") created.whatsappNumber = value;
    }
    await ref.set({ ...created, push });
  });
  return { ...(await preferencesOf(uid)) };
});

export const sendTestPush = onCall({ region: REGION }, async (request) => {
  const uid = requireUid(request.auth?.uid);
  const result = await sendPush([uid], { category: "messages", title: "Zebron", body: "Phone notifications are working.", url: "/notifications", tag: "zebron-test" }, { ignorePreferences: true });
  if (!result.sent) throw new HttpsError("failed-precondition", "No device received it. Turn notifications on again on this device.");
  return result;
});

// ---------- Chat messages ----------

/** A new chat message: notify the other people in the conversation. */
export const pushOnChatMessage = onDocumentCreated(
  { region: REGION, document: "communityConversations/{conversationId}/messages/{messageId}" },
  async (event) => {
    const message = event.data?.data();
    if (!message) return;
    const senderId = clean(message.senderId, 128);
    const conversation = (await db().doc(`communityConversations/${event.params.conversationId}`).get()).data();
    if (!conversation) return;
    const participants = (Array.isArray(conversation.participantIds) ? conversation.participantIds : []).map((id: unknown) => clean(id, 128)).filter((id: string) => id && id !== senderId);
    if (!participants.length) return;
    const info = (Array.isArray(conversation.participantInfo) ? conversation.participantInfo : []) as Array<Record<string, unknown>>;
    const sender = clean(info.find((person) => person.userId === senderId)?.displayName, 80) || "New message";
    const type = clean(message.type);
    const body = type === "text" || !type ? clean(message.content, 200) : type === "image" ? "📷 Photo" : type === "video" ? "🎬 Video" : type === "audio" ? "🎤 Voice message" : "📎 File";
    const organizationId = clean(conversation.organizationId, 128);
    const base = organizationId ? `/partner/org/${organizationId}/community/chat` : "/community/chat";
    await sendPush(participants, {
      category: "messages",
      title: sender,
      body: body || "New message",
      url: `${base}?to=${encodeURIComponent(senderId)}`,
      tag: `chat-${event.params.conversationId}`,
    });
  },
);

// ---------- Community ----------

/** Comments, replies and mentions (likes and follows stay in the bell only). */
export const pushOnCommunityNotification = onDocumentCreated(
  { region: REGION, document: "communityNotifications/{notificationId}" },
  async (event) => {
    const item = event.data?.data();
    if (!item || !["comment", "reply", "mention"].includes(clean(item.type))) return;
    const recipient = clean(item.recipientId, 128);
    if (!recipient || recipient === clean(item.actorId, 128)) return;
    const route = clean(item.route, 300);
    const postId = clean(item.postId, 128);
    await sendPush([recipient], {
      category: "community",
      title: "Zebron Community",
      body: clean(item.message, 200),
      url: route.startsWith("/") ? route : postId && safeId(postId) ? `/community/post/${postId}` : "/community/notifications",
      tag: postId ? `community-${postId}` : undefined,
    });
  },
);

/**
 * A new comment: tell the post's author, and the author of the comment it
 * replies to, in the Community bell (communityNotifications). Writing those
 * notifications fires pushOnCommunityNotification, which sends the push.
 */
export const pushOnCommunityComment = onDocumentCreated(
  { region: REGION, document: "communityPosts/{postId}/comments/{commentId}" },
  async (event) => {
    const comment = event.data?.data();
    if (!comment || clean(comment.status) === "deleted") return;
    const { postId, commentId } = event.params;
    const actorId = clean(comment.authorId, 128);
    const author = (comment.author ?? {}) as Record<string, unknown>;
    const actorName = clean(author.displayName, 80) || "A member";
    const excerpt = clean(comment.content, 120);
    const post = (await db().doc(`communityPosts/${postId}`).get()).data();
    if (!post) return;
    const organizationId = clean(post.organizationId, 128);
    const route = organizationId ? `/partner/org/${organizationId}/community/post/${postId}` : `/community/post/${postId}`;

    const recipients = new Map<string, { type: "comment" | "reply"; message: string }>();
    const parentId = clean(comment.parentCommentId, 128);
    if (parentId && safeId(parentId)) {
      const parent = (await db().doc(`communityPosts/${postId}/comments/${parentId}`).get()).data();
      const parentAuthor = clean(parent?.authorId, 128);
      if (parentAuthor && parentAuthor !== actorId) {
        recipients.set(parentAuthor, { type: "reply", message: `${actorName} replied to your comment: “${excerpt}”` });
      }
    }
    const postAuthor = clean(post.authorId, 128);
    if (postAuthor && postAuthor !== actorId && !recipients.has(postAuthor)) {
      recipients.set(postAuthor, { type: "comment", message: `${actorName} commented on your post: “${excerpt}”` });
    }

    await Promise.all([...recipients].map(([recipientId, item]) => db().collection("communityNotifications").add({
      recipientId,
      actorId,
      actorDisplayName: actorName,
      actorPhotoUrl: clean(author.photoUrl, 2048) || null,
      type: item.type,
      message: item.message,
      postId,
      commentId,
      route,
      // Deleted automatically after 180 days (TTL), like the browser's notifications.
      expireAt: Timestamp.fromMillis(Date.now() + 180 * 24 * 3600 * 1000),
      read: false,
      createdAt: Timestamp.now(),
      readAt: null,
    }).catch((error: unknown) => logger.warn("Could not write a Community notification.", { error, postId }))));
  },
);

// ---------- Zebron administration ----------

/** A new message from the public contact form (or contact@ email): Zebron administrators. */
export const pushOnContactMessage = onDocumentCreated(
  { region: REGION, document: "contactMessages/{messageId}" },
  async (event) => {
    const item = event.data?.data();
    if (!item) return;
    await pushToPlatformAdmins({
      title: `New message from ${clean(item.name, 80) || clean(item.email, 120) || "a visitor"}`,
      body: clean(item.subject, 200) || clean(item.message, 200),
      url: "/admin/contact",
      tag: `contact-${event.params.messageId}`,
    });
  },
);
