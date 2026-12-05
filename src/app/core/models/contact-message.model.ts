import { Timestamp } from 'firebase/firestore';

/**
 * Status values for contact messages.
 *
 * new       - Message has not been reviewed.
 * read      - Administrator has reviewed the message.
 * archived  - Message has been archived.
 */
export type ContactMessageStatus =
  | 'unread'
  | 'read'
  | 'archived';

/**
 * Represents a message submitted through
 * the public Zebron contact form.
 */
export interface ContactMessage {
  id: string;

  name: string;

  email: string;

  subject: string;

  message: string;

  status: ContactMessageStatus;

  submittedBy?: string;

  /** WhatsApp number (digits with country code) the sender gave, for "Reply on WhatsApp". */
  whatsapp?: string;

  /** Platform mailbox (support, billing...); missing means General (contact@). */
  mailboxId?: string;

  mailboxName?: string;

  /** HTML version of an email (email messages only); `message` is the text. */
  html?: string;

  /** Files of a received email ({ id, filename, content_type, size }[]; older messages: { data: [...] }). */
  attachments?: unknown;

  /** Starred as important: listed under Important (admin Mailbox). */
  starred?: boolean;

  /** Addresses the email was sent to (email messages only). */
  to?: string[];

  createdAt: Timestamp;

  updatedAt?: Timestamp;
}
