/**
 * Connections between RondConnect members (two-way: invite, then accept).
 * Firestore connections/{pairId} (the two uids sorted, joined by "_"),
 * readable by the two members only and written only by the connectionAction
 * function (functions/src/connections.ts, connections-policy.ts).
 */

export type ConnectionAction = 'request' | 'accept' | 'ignore' | 'withdraw' | 'remove';

/** The viewer's relation with another member. */
export type ConnectionState = 'none' | 'sent' | 'received' | 'connected';

export interface ConnectionPerson {
  id: string;
  displayName: string;
  photoUrl: string;
  headline: string;
}

export interface Connection {
  id: string;
  status: 'pending' | 'accepted';
  requesterId: string;
  recipientId: string;
  /** The other member, seen from the viewer. */
  other: ConnectionPerson;
  updatedAt: Date | null;
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** A connection document as the viewer sees it; null when it is closed or not theirs. */
export function readConnection(id: string, data: Record<string, unknown>, viewerId: string): Connection | null {
  const status = data['status'];
  if (status !== 'pending' && status !== 'accepted') return null;
  const userIds = Array.isArray(data['userIds']) ? (data['userIds'] as unknown[]).filter((u): u is string => typeof u === 'string') : [];
  if (!userIds.includes(viewerId)) return null;
  const otherId = userIds.find((u) => u !== viewerId);
  if (!otherId) return null;
  const people = (data['people'] ?? {}) as Record<string, Record<string, unknown> | undefined>;
  const card = people[otherId] ?? {};
  const stamp = data['updatedAt'] as { toDate?: () => Date } | undefined;
  return {
    id,
    status,
    requesterId: text(data['requesterId']),
    recipientId: text(data['recipientId']),
    other: {
      id: otherId,
      displayName: text(card['displayName']) || 'Member',
      photoUrl: text(card['photoUrl']),
      headline: text(card['headline']),
    },
    updatedAt: typeof stamp?.toDate === 'function' ? stamp.toDate() : null,
  };
}

/** The viewer's state from a connection (pending or accepted) with someone, or none. */
export function connectionState(
  viewerId: string,
  connection: { status: string; requesterId: string } | null | undefined,
): ConnectionState {
  if (!connection) return 'none';
  if (connection.status === 'accepted') return 'connected';
  if (connection.status !== 'pending') return 'none';
  return connection.requesterId === viewerId ? 'sent' : 'received';
}
