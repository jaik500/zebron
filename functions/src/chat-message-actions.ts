/* eslint-disable max-len */
import {randomUUID} from "node:crypto";

import {FieldValue, getFirestore, type DocumentData, type Firestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import {logger} from "firebase-functions";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {
  DELETED_PREVIEW,
  attachmentBelongsTo,
  forwardTargets,
  isSafeId,
  messagePreview,
  messageType,
  safeFileName,
  unreadAfterDelete,
  unreadAfterSend,
} from "./chat-message-actions-policy";

/**
 * Messages actions on one message (Community → Messages, public and
 * organization Messages alike). Done here rather than in firestore.rules
 * because the rules are close to Firebase's compiled-size limit, and
 * because deleting and forwarding also touch Storage.
 *
 *   deleteChatMessage({ conversationId, messageId, forEveryone })
 *     forEveryone true:  the sender only. The message stays as a
 *       placeholder (status "deleted", no text, no attachment), its file is
 *       deleted from Storage, unread counts drop for anyone who hadn't read
 *       it, and the conversation preview reads "Message deleted" when it was
 *       the latest message.
 *     forEveryone false: any participant. Adds them to the message's
 *       hiddenFor list; the website no longer shows it to them.
 *
 *   forwardChatMessage({ conversationId, messageId, toConversationIds })
 *     Sends a copy (forwarded: true) into up to 5 of the caller's other
 *     conversations in the same place (public Community, or the same
 *     organization). An attachment is copied to the target conversation's
 *     own Storage folder, so deleting the original doesn't break the copy.
 *     A conversation where the other person blocked the caller is skipped.
 */

const REGION = "us-central1";

const clean = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const ids = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
const scopeOf = (data: DocumentData | undefined): string | null => clean(data?.organizationId) || null;

/** The signed-in caller, or an unauthenticated error. */
function requireUid(uid: string | undefined): string {
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to use Messages.");
  return uid;
}

/** The conversation and message ids from the request, checked. */
function requireIds(data: unknown): { conversationId: string; messageId: string } {
  const input = (data ?? {}) as Record<string, unknown>;
  const conversationId = clean(input.conversationId);
  const messageId = clean(input.messageId);
  if (!isSafeId(conversationId) || !isSafeId(messageId)) {
    throw new HttpsError("invalid-argument", "A conversation and a message are required.");
  }
  return {conversationId, messageId};
}

/** The conversation (the caller must be in it) and the message. */
async function loadMessage(db: Firestore, uid: string, conversationId: string, messageId: string) {
  const conversationRef = db.collection("communityConversations").doc(conversationId);
  const messageRef = conversationRef.collection("messages").doc(messageId);
  const [conversation, message] = await Promise.all([conversationRef.get(), messageRef.get()]);
  if (!conversation.exists || !ids(conversation.get("participantIds")).includes(uid)) {
    throw new HttpsError("permission-denied", "You aren't in this conversation.");
  }
  if (!message.exists) {
    throw new HttpsError("not-found", "This message no longer exists.");
  }
  return {conversationRef, messageRef, conversation, message};
}

/** Deletes a message for everyone (sender only) or hides it for the caller. */
export const deleteChatMessage = onCall({region: REGION}, async (request) => {
  const uid = requireUid(request.auth?.uid);
  const {conversationId, messageId} = requireIds(request.data);
  const forEveryone = (request.data as Record<string, unknown>)?.forEveryone === true;
  const db = getFirestore();
  const {conversationRef, messageRef, message} = await loadMessage(db, uid, conversationId, messageId);

  if (!forEveryone) {
    await messageRef.update({hiddenFor: FieldValue.arrayUnion(uid)});
    return {deleted: "for-me"};
  }

  if (clean(message.get("senderId")) !== uid) {
    throw new HttpsError("permission-denied", "You can delete only your own messages for everyone.");
  }
  if (message.get("status") === "deleted") {
    return {deleted: "for-everyone"};
  }

  const storagePath = (message.get("attachment") as DocumentData | null | undefined)?.storagePath;

  await db.runTransaction(async (transaction) => {
    const [conversation, current, latest] = await Promise.all([
      transaction.get(conversationRef),
      transaction.get(messageRef),
      transaction.get(conversationRef.collection("messages").orderBy("createdAt", "desc").limit(1)),
    ]);
    if (!current.exists || current.get("status") === "deleted") return;

    const participantIds = ids(conversation.get("participantIds"));
    const readBy = ids(current.get("readBy"));
    const conversationUpdate: DocumentData = {
      unreadCounts: unreadAfterDelete(conversation.get("unreadCounts"), participantIds, uid, readBy),
    };
    if (latest.docs[0]?.id === messageId) {
      conversationUpdate.lastMessage = DELETED_PREVIEW;
    }

    transaction.update(messageRef, {
      content: "",
      type: "text",
      attachment: null,
      status: "deleted",
      // Everyone counts as having read it, so no one marks it read later.
      readBy: [...new Set([...readBy, ...participantIds])],
      deletedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    transaction.update(conversationRef, conversationUpdate);
  });

  // Saved translations of the text go too (chat-translation.ts).
  const translations = await messageRef.collection("translations").listDocuments();
  await Promise.all(translations.map((document) => document.delete()));

  if (attachmentBelongsTo(storagePath, conversationId)) {
    await getStorage().bucket().file(storagePath).delete({ignoreNotFound: true}).catch((error: unknown) =>
      logger.warn("Chat attachment could not be deleted", {conversationId, messageId, error: String(error)}),
    );
  }
  logger.info("Chat message deleted for everyone", {conversationId, messageId});
  return {deleted: "for-everyone"};
});

interface ForwardResult {
  conversationId: string;
  messageId?: string;
  skipped?: string;
}

/** Copies the attachment into the target conversation's folder, with its own download link. */
async function copyAttachment(attachment: DocumentData, fromConversationId: string, toConversationId: string): Promise<DocumentData | null> {
  if (!attachmentBelongsTo(attachment.storagePath, fromConversationId)) return null;
  const bucket = getStorage().bucket();
  const path = `communityChat/${toConversationId}/attachments/${randomUUID()}-${safeFileName(attachment.name)}`;
  const token = randomUUID();
  const target = bucket.file(path);
  await bucket.file(attachment.storagePath).copy(target);
  await target.setMetadata({metadata: {firebaseStorageDownloadTokens: token}});
  return {
    name: clean(attachment.name) || "attachment",
    storagePath: path,
    contentType: clean(attachment.contentType) || "application/octet-stream",
    size: typeof attachment.size === "number" ? attachment.size : 0,
    url: `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`,
  };
}

/** Forwards a message to some of the caller's other conversations. */
export const forwardChatMessage = onCall({region: REGION}, async (request) => {
  const uid = requireUid(request.auth?.uid);
  const {conversationId, messageId} = requireIds(request.data);
  let targets: string[];
  try {
    targets = forwardTargets((request.data as Record<string, unknown>)?.toConversationIds);
  } catch (error) {
    throw new HttpsError("invalid-argument", (error as Error).message);
  }

  const db = getFirestore();
  const {conversation: source, message} = await loadMessage(db, uid, conversationId, messageId);
  if (message.get("status") === "deleted") {
    throw new HttpsError("failed-precondition", "A deleted message can't be forwarded.");
  }
  if (ids(message.get("hiddenFor")).includes(uid)) {
    throw new HttpsError("failed-precondition", "This message was deleted for you.");
  }

  const content = clean(message.get("content")).slice(0, 5000);
  const type = messageType(message.get("type"));
  const sourceAttachment = message.get("attachment") as DocumentData | null | undefined;
  if (!content && !sourceAttachment) {
    throw new HttpsError("failed-precondition", "This message has nothing to forward.");
  }
  const sourceScope = scopeOf(source.data());
  const results: ForwardResult[] = [];

  for (const targetId of targets) {
    const targetRef = db.collection("communityConversations").doc(targetId);
    const target = await targetRef.get();
    const participantIds = ids(target.get("participantIds"));
    if (!target.exists || !participantIds.includes(uid)) {
      results.push({conversationId: targetId, skipped: "You aren't in that conversation."});
      continue;
    }
    if (scopeOf(target.data()) !== sourceScope) {
      results.push({conversationId: targetId, skipped: "Messages can be forwarded only within the same Messages."});
      continue;
    }
    const others = participantIds.filter((id) => id !== uid);
    const settings = others.length ? await db.getAll(...others.map((id) => db.doc(`chatSettings/${id}`))) : [];
    if (settings.some((item) => ids(item.get("blocked")).includes(uid))) {
      results.push({conversationId: targetId, skipped: "This person isn't accepting messages from you."});
      continue;
    }

    let attachment: DocumentData | null = null;
    if (sourceAttachment) {
      try {
        attachment = await copyAttachment(sourceAttachment, conversationId, targetId);
      } catch (error) {
        logger.warn("Chat attachment could not be copied", {conversationId, messageId, targetId, error: String(error)});
      }
      if (!attachment) {
        results.push({conversationId: targetId, skipped: "The attachment could not be copied."});
        continue;
      }
    }

    const newMessageRef = targetRef.collection("messages").doc();
    try {
      await db.runTransaction(async (transaction) => {
        const fresh = await transaction.get(targetRef);
        const freshIds = ids(fresh.get("participantIds"));
        if (!fresh.exists || !freshIds.includes(uid)) throw new Error("left");
        transaction.set(newMessageRef, {
          conversationId: targetId,
          senderId: uid,
          content,
          type: attachment ? type : "text",
          attachment,
          forwarded: true,
          status: "sent",
          readBy: [uid],
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
        transaction.update(targetRef, {
          lastMessage: messagePreview(content, attachment ? type : "text", attachment?.name),
          lastMessageSenderId: uid,
          lastMessageAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
          unreadCounts: unreadAfterSend(fresh.get("unreadCounts"), freshIds, uid),
        });
      });
      results.push({conversationId: targetId, messageId: newMessageRef.id});
    } catch (error) {
      if (attachment) {
        await getStorage().bucket().file(attachment.storagePath).delete({ignoreNotFound: true}).catch(() => undefined);
      }
      logger.warn("Chat message could not be forwarded", {conversationId, messageId, targetId, error: String(error)});
      results.push({conversationId: targetId, skipped: "It could not be sent there."});
    }
  }

  const forwarded = results.filter((item) => item.messageId).length;
  logger.info("Chat message forwarded", {conversationId, messageId, forwarded, skipped: results.length - forwarded});
  return {forwarded, results};
});
