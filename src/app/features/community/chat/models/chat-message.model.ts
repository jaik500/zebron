import { Timestamp } from 'firebase/firestore';

export type ChatMessageStatus =
  | 'sent'
  | 'delivered'
  | 'read'
  | 'deleted';

export type ChatMessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'file';

export interface ChatAttachment {
  name: string;
  url: string;
  storagePath: string;
  contentType: string;
  size: number;
}

/**
 * What a message is about: a Market item the buyer wrote from
 * (Is this still available?, Message, Make an offer), or a service (Contact). A copy taken when
 * the message is sent, so showing it costs no reads; the card links to
 * the item page, which has the current status.
 */
export interface ChatItemRef {
  kind: 'market' | 'service';
  id: string;
  title: string;
  /** 0 with no price ("Negotiable"). */
  price: number;
  currency: string;
  /** The first photo, or ''. */
  photoUrl: string;
  sellerId: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: ChatMessageType;
  attachment?: ChatAttachment | null;
  status: ChatMessageStatus;
  createdAt: Timestamp | null;
  updatedAt?: Timestamp | null;
  readBy: string[];
  /** Sent with Forward (forwardChatMessage). */
  forwarded?: boolean;
  /** People who chose Delete for me; the website hides it from them. */
  hiddenFor?: string[];
  /** The Market item it is about, if any. */
  item?: ChatItemRef | null;
}

export interface SendChatMessageInput {
  conversationId: string;
  senderId: string;
  content: string;
  type?: ChatMessageType;
  attachment?: ChatAttachment | null;
  item?: ChatItemRef | null;
}

/**
 * A stored item reference, or null when it is missing or malformed
 * (old messages have none). Text is cut to the lengths the card shows.
 */
export function normalizeChatItem(value: unknown): ChatItemRef | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const text = (x: unknown, max: number) => (typeof x === 'string' ? x.slice(0, max) : '');
  const id = text(v['id'], 128);
  const title = text(v['title'], 200);
  const kind = v['kind'];
  if ((kind !== 'market' && kind !== 'service') || !/^[A-Za-z0-9_-]+$/.test(id) || !title) return null;
  const price = typeof v['price'] === 'number' && Number.isFinite(v['price']) && v['price'] > 0 ? v['price'] : 0;
  const photoUrl = text(v['photoUrl'], 2000);
  return {
    kind,
    id,
    title,
    price,
    currency: text(v['currency'], 8),
    photoUrl: photoUrl.startsWith('https://') ? photoUrl : '',
    sellerId: text(v['sellerId'], 128),
  };
}
