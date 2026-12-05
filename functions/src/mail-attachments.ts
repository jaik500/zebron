import { getFirestore } from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { Resend } from "resend";

import { MAILBOX_KEY_PATTERN } from "./inbound-email";
import { isPlatformAdministrator } from "./platform-admin-authorization";

/**
 * A download link for an attachment of a received email.
 *
 * Callable: getMailAttachmentUrl({ messageId, attachmentId,
 * organizationId?, mailboxId? })
 *
 * Received emails keep only the attachment list (id, filename, content_type,
 * size) from Resend (inbound-email.ts); the files stay at Resend. This asks
 * Resend for a fresh, short-lived download link, so nothing is copied to
 * Zebron's storage.
 *
 * - Platform mailbox (contactMessages): platform administrators.
 * - Organization mailbox: platform administrators, and active members who
 *   can read that mailbox (main: owner, admin, manager; a department:
 *   owner, admin, or staff listed in its memberIds).
 */

const MANAGER_ROLES = ["org_owner", "org_admin", "org_manager"];
const ADMIN_ROLES = ["org_owner", "org_admin"];
const STAFF_ROLES = ["org_owner", "org_admin", "org_manager", "org_staff"];

const clean = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const safeId = (value: string): boolean => /^[A-Za-z0-9_.:-]{1,200}$/.test(value);

interface StoredAttachment {
  id?: string;
  filename?: string;
  content_type?: string;
}

export const getMailAttachmentUrl = onCall(
  { region: "us-central1", secrets: ["RESEND_API_KEY"] },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError("unauthenticated", "Sign in to open attachments.");
    }

    const data = (request.data ?? {}) as Record<string, unknown>;
    const messageId = clean(data.messageId);
    const attachmentId = clean(data.attachmentId);
    const organizationId = clean(data.organizationId);
    const mailboxId = clean(data.mailboxId).toLowerCase() || "main";

    if (!safeId(messageId) || !safeId(attachmentId)) {
      throw new HttpsError("invalid-argument", "Invalid attachment.");
    }
    if (organizationId && !safeId(organizationId)) {
      throw new HttpsError("invalid-argument", "Invalid organization.");
    }
    if (mailboxId !== "main" && !MAILBOX_KEY_PATTERN.test(mailboxId)) {
      throw new HttpsError("invalid-argument", "Invalid mailbox.");
    }

    const db = getFirestore();
    const platformAdmin = await isPlatformAdministrator(request);

    let messageRef = db.collection("contactMessages").doc(messageId);

    if (organizationId) {
      const organizationRef = db.collection("organizations").doc(organizationId);
      messageRef = mailboxId === "main" ?
        organizationRef.collection("inboundMessages").doc(messageId) :
        organizationRef.collection("mailboxes").doc(mailboxId).collection("inboundMessages").doc(messageId);

      if (!platformAdmin) {
        const [membershipSnapshot, mailboxSnapshot] = await Promise.all([
          db.collection("organizationMemberships").doc(`${uid}_${organizationId}`).get(),
          mailboxId === "main" ? Promise.resolve(null) : organizationRef.collection("mailboxes").doc(mailboxId).get(),
        ]);
        const membership = membershipSnapshot.data();
        const role = String(membership?.role ?? "");
        const active = membershipSnapshot.exists && membership?.active === true;
        const memberIds: string[] = Array.isArray(mailboxSnapshot?.data()?.memberIds) ?
          mailboxSnapshot!.data()!.memberIds.map(String) :
          [];
        const allowed = mailboxId === "main" ?
          active && MANAGER_ROLES.includes(role) :
          active && (ADMIN_ROLES.includes(role) || (STAFF_ROLES.includes(role) && memberIds.includes(uid)));
        if (!allowed) {
          throw new HttpsError("permission-denied", "You can't open attachments in this mailbox.");
        }
      }
    } else if (!platformAdmin) {
      throw new HttpsError("permission-denied", "Only platform administrators can open these attachments.");
    }

    const message = (await messageRef.get()).data();
    if (!message) {
      throw new HttpsError("not-found", "The message could not be found.");
    }

    // Older messages stored Resend's whole list response ({ data: [...] }).
    const stored = message.attachments;
    const attachments: StoredAttachment[] = Array.isArray(stored) ? stored : Array.isArray(stored?.data) ? stored.data : [];
    const attachment = attachments.find((file) => file?.id === attachmentId);
    const emailId = clean(message.emailId) || messageId;
    if (!attachment) {
      throw new HttpsError("not-found", "This attachment is not on the message.");
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      logger.error("RESEND_API_KEY is not configured.");
      throw new HttpsError("failed-precondition", "Email is not configured.");
    }

    const { data: file, error } = await new Resend(apiKey).emails.receiving.attachments.get({
      emailId,
      id: attachmentId,
    });

    if (error || !file?.download_url) {
      logger.warn("Attachment download link failed.", { messageId, attachmentId, error });
      throw new HttpsError("unavailable", "The attachment is no longer available from the email service.");
    }

    return {
      url: file.download_url,
      expiresAt: file.expires_at,
      filename: attachment.filename ?? file.filename ?? "attachment",
      contentType: attachment.content_type ?? file.content_type ?? "",
    };
  },
);
