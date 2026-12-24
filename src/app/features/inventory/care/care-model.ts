/**
 * Reminders and maintenance (ZEB-INV-ARC-001, phase 4): what the pages show,
 * as pure data. The list is a copy of functions/src/inventory/care-core.ts;
 * tests/unit/inventory-care.test.ts checks that they match.
 */

export const REMINDER_KINDS = [
  'service', 'warranty', 'insurance', 'licence', 'contract', 'return', 'employment_return', 'unconfirmed', 'order', 'verify', 'batch', 'low', 'ticket', 'change',
] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];

export const REMINDER_LABELS: Record<ReminderKind, string> = {
  service: 'Service due',
  warranty: 'Warranties ending',
  insurance: 'Insurance ending',
  licence: 'Licences ending',
  contract: 'Contracts ending',
  return: 'Items not given back in time',
  employment_return: 'Former employees with items to return',
  unconfirmed: 'Receipt not confirmed',
  order: 'Late deliveries',
  verify: 'Locations to verify',
  batch: 'Batches close to expiry',
  low: 'Newly low in stock',
  ticket: 'Tickets answered or solved late',
  change: 'Planned changes not finished',
};

/** When each one appears, for the switches under Rules. */
export const REMINDER_HINTS: Record<ReminderKind, string> = {
  service: '14 days before the next service, until it is recorded.',
  warranty: '30 days before the end, and 30 days after.',
  insurance: '30 days before the end, and 30 days after.',
  licence: '30 days before the end, and 30 days after.',
  contract: '30 days before the end, and 30 days after.',
  return: 'When the return date has passed. The person who has the item is told too.',
  employment_return: '7 days after the end of an employment.',
  unconfirmed: '3 days after an item was given to someone. The person is told too.',
  order: 'When the day the order was expected has passed.',
  verify: '7 days before the next verification, for locations you verify every few months.',
  batch: '30 days before the expiry date.',
  low: 'When a product falls to its minimum.',
  ticket: 'When a ticket is past its response time. Set the times under Help desk.',
  change: 'When the planned end has passed and the change was not finished or cancelled.',
};

export const REMINDER_ICONS: Record<ReminderKind, string> = {
  service: 'build',
  warranty: 'verified_user',
  insurance: 'shield',
  licence: 'key',
  contract: 'description',
  return: 'assignment_return',
  employment_return: 'badge',
  unconfirmed: 'pending_actions',
  order: 'local_shipping',
  verify: 'fact_check',
  batch: 'event_busy',
  low: 'trending_down',
  ticket: 'timer_off',
  change: 'event_repeat',
};

export interface DueLine {
  kind: ReminderKind;
  id: string;
  name: string;
  detail: string;
  date: string;
  storeId: string;
  qty?: number;
  unit?: string;
}

export interface Reminders {
  day: string;
  lines: DueLine[];
  counts: Partial<Record<ReminderKind, number>>;
  /** Lines that did not fit (at most 300 are kept). */
  more: number;
  at: number | null;
}

/** The lines of each kind that has some, in the order above. */
export function groupDue(lines: DueLine[]): { kind: ReminderKind; lines: DueLine[] }[] {
  return REMINDER_KINDS.map((kind) => ({ kind, lines: lines.filter((line) => line.kind === kind) })).filter((group) => group.lines.length);
}

/** Where a line leads, below /partner/org/{organization}/inventory; a ticket has its own page. */
export function dueLink(line: DueLine): string[] {
  switch (line.kind) {
    case 'order':
      return ['orders', line.id];
    case 'employment_return':
      return ['returns'];
    case 'change':
      return ['desk', 'changes', line.id];
    case 'verify':
      return ['counts'];
    case 'batch':
    case 'low':
      return ['stock'];
    default:
      return ['item', line.id];
  }
}

/** The same day some months later, or the last day of that month. */
export function addMonths(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const last = new Date(Date.UTC(year, month + months, 0));
  return new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), Math.min(day, last.getUTCDate()))).toISOString().slice(0, 10);
}
