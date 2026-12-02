/* eslint-disable max-len */
/**
 * Pure rules for Messages actions (delete and forward), kept apart from
 * chat-message-actions.ts so they can be unit tested without Firebase.
 */

export const MAX_FORWARD_TARGETS = 5;
export const DELETED_PREVIEW = "Message deleted";

export type ChatMessageType = "text" | "image" | "video" | "audio" | "file";

const MESSAGE_TYPES: readonly ChatMessageType[] = ["text", "image", "video", "audio", "file"];

const safeId = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);

/** A Firestore document id we accept from the website. */
export function isSafeId(value: unknown): value is string {
  return safeId(value);
}

/** A known message type, or "text". */
export function messageType(value: unknown): ChatMessageType {
  return MESSAGE_TYPES.includes(value as ChatMessageType) ? (value as ChatMessageType) : "text";
}

/** The conversation list's one-line preview: the same text the website writes when sending. */
export function messagePreview(content: string, type: ChatMessageType, attachmentName?: string | null): string {
  const text = content.trim();
  if (text) return text.slice(0, 5000);
  switch (type) {
  case "image": return "📷 Photo";
  case "video": return "🎥 Video";
  case "audio": return "🎵 Audio";
  case "file": return attachmentName ? `📎 ${attachmentName}` : "📎 File";
  default: return "";
  }
}

/**
 * The conversations to forward to: distinct, valid ids, 1 to
 * MAX_FORWARD_TARGETS of them. Throws a readable message otherwise.
 */
export function forwardTargets(value: unknown): string[] {
  if (!Array.isArray(value)) throw new Error("Choose at least one conversation.");
  const ids = [...new Set(value.filter(safeId))];
  if (ids.length === 0) throw new Error("Choose at least one conversation.");
  if (ids.length > MAX_FORWARD_TARGETS) throw new Error(`You can forward to up to ${MAX_FORWARD_TARGETS} conversations at a time.`);
  return ids;
}

/**
 * An attachment may be deleted or copied only when it is stored under its
 * own conversation's folder, so a message can never point the function at
 * another file.
 */
export function attachmentBelongsTo(storagePath: unknown, conversationId: string): storagePath is string {
  if (typeof storagePath !== "string") return false;
  const prefix = `communityChat/${conversationId}/attachments/`;
  const rest = storagePath.slice(prefix.length);
  return storagePath.startsWith(prefix) && rest.length > 0 && !rest.includes("/") && !rest.includes("..");
}

/** A safe file name for a Storage path, the same way the website names uploads. */
export function safeFileName(name: unknown): string {
  const cleaned = (typeof name === "string" ? name : "")
    .trim()
    .replace(/[\\/:*?"<>|#%{}[\]^`]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/\.\.+/g, "_");
  return cleaned.slice(0, 180) || "attachment";
}

/**
 * Unread counts after a message is deleted for everyone: each other
 * participant who hadn't read it loses that one unread message.
 */
export function unreadAfterDelete(
  unreadCounts: Record<string, unknown> | undefined,
  participantIds: string[],
  senderId: string,
  readBy: string[],
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const id of participantIds) {
    const current = typeof unreadCounts?.[id] === "number" ? Math.max(0, unreadCounts[id] as number) : 0;
    result[id] = id !== senderId && !readBy.includes(id) ? Math.max(0, current - 1) : current;
  }
  return result;
}

/** Unread counts after the sender adds one message: everyone else gets one more. */
export function unreadAfterSend(
  unreadCounts: Record<string, unknown> | undefined,
  participantIds: string[],
  senderId: string,
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const id of participantIds) {
    const current = typeof unreadCounts?.[id] === "number" ? Math.max(0, unreadCounts[id] as number) : 0;
    result[id] = id === senderId ? current : current + 1;
  }
  return result;
}
