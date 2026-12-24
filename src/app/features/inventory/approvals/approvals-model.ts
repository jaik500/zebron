/** What waits for a person's decision, whatever it is (tests/unit/inventory-approvals.test.ts). */
export type ApprovalKind = 'purchase' | 'service' | 'change' | 'count';

export interface Approval {
  kind: ApprovalKind;
  id: string;
  /** The page where it is decided, after /inventory/. */
  path: string[];
  title: string;
  /** More lines than the one in the title. */
  more: number;
  number: string;
  byName: string;
  /** Waiting since. */
  since: number | null;
  total: number | null;
  currency: string;
  /** When a planned change starts. */
  startAt: number | null;
}

export const APPROVAL_LABELS: Record<ApprovalKind, string> = { purchase: 'Purchase request', service: 'Service request', change: 'Planned change', count: 'Stock count' };
export const APPROVAL_ICONS: Record<ApprovalKind, string> = { purchase: 'shopping_cart', service: 'support_agent', change: 'event', count: 'fact_check' };

/** Actions of a manager that change what waits for them. */
export const DECISIONS: readonly string[] = ['decideRequest', 'decideChange', 'submitCount', 'reviewCount', 'approveCount', 'cancelCount'];

type Data = Record<string, unknown>;
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const amount = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
/** A Firestore time, or milliseconds. */
const time = (value: unknown): number | null => {
  const stamp = value as { toMillis?: () => number } | null | undefined;
  return typeof stamp?.toMillis === 'function' ? stamp.toMillis() : amount(value);
};

export function fromRequest(id: string, data: Data): Approval {
  const lines = Array.isArray(data['lines']) ? (data['lines'] as Data[]) : [];
  const service = data['type'] === 'service';
  const total = amount(data['total']);
  return {
    kind: service ? 'service' : 'purchase',
    id,
    path: ['requests', id],
    title: text(lines[0]?.['name']),
    more: Math.max(0, lines.length - 1),
    number: text(data['number']),
    byName: text(data['requesterName']),
    since: time(data['submittedAt']) ?? time(data['createdAt']),
    total: service && !total ? null : total,
    currency: text(data['currency']) || 'XAF',
    startAt: null,
  };
}

export function fromChange(id: string, data: Data): Approval {
  return {
    kind: 'change',
    id,
    path: ['desk', 'changes', id],
    title: text(data['title']),
    more: 0,
    number: text(data['number']),
    byName: text(data['requesterName']),
    since: time(data['updatedAt']) ?? time(data['createdAt']),
    total: null,
    currency: '',
    startAt: time(data['startAt']),
  };
}

export function fromCount(id: string, data: Data): Approval {
  return {
    kind: 'count',
    id,
    path: ['counts', id],
    title: text(data['storeName']),
    more: 0,
    number: text(data['number']),
    byName: text(data['submittedByName']) || text(data['createdByName']),
    since: time(data['submittedAt']) ?? time(data['createdAt']),
    total: null,
    currency: '',
    startAt: null,
  };
}

/** The longest waiting first; what has no time comes first too, so it is not forgotten. */
export function inOrder(items: Approval[]): Approval[] {
  return [...items].sort((a, b) => (a.since ?? 0) - (b.since ?? 0));
}
