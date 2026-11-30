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

  /** Addresses the email was sent to (email messages only). */
  to?: string[];

  createdAt: Timestamp;

  updatedAt?: Timestamp;
}
