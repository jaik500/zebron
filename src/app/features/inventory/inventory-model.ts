/**
 * Zebron Assets & Inventory (ZEB-INV-ARC-001), phase 1: what the pages show,
 * as pure data and functions (no Angular, no Firebase). The lists are copies
 * of functions/src/inventory/inventory-core.ts; tests/unit/inventory-core.test.ts
 * checks that they match.
 */

export interface Label {
  en: string;
  fr: string;
}

export const CI_CLASSES = ['equipment', 'software', 'licence', 'service', 'network', 'contract'] as const;
export type CiClass = (typeof CI_CLASSES)[number];

export const CLASS_LABELS: Record<CiClass, string> = {
  equipment: 'Equipment',
  software: 'Software',
  licence: 'Licence',
  service: 'Service',
  network: 'Network or internet line',
  contract: 'Contract',
};

export const CLASS_ICONS: Record<CiClass, string> = {
  equipment: 'devices',
  software: 'terminal',
  licence: 'key',
  service: 'hub',
  network: 'lan',
  contract: 'description',
};

export const STATUSES: Record<CiClass, readonly string[]> = {
  equipment: ['in_stock', 'assigned', 'in_repair', 'returned', 'retired', 'disposed', 'lost'],
  software: ['planned', 'active', 'down', 'retired'],
  service: ['planned', 'active', 'down', 'retired'],
  network: ['planned', 'active', 'down', 'retired'],
  licence: ['active', 'retired'],
  contract: ['active', 'ended'],
};

export const FINAL_STATUSES = ['retired', 'disposed', 'lost', 'ended'];

export const STATUS_LABELS: Record<string, string> = {
  in_stock: 'In stock',
  assigned: 'Assigned',
  in_repair: 'In repair',
  returned: 'Returned, to check',
  retired: 'Out of use',
  disposed: 'Disposed of',
  lost: 'Lost',
  planned: 'Planned',
  active: 'In use',
  down: 'Not working',
  ended: 'Finished',
  expiring: 'Expiring soon',
  expired: 'Expired',
};

/** Colors of the status pill (Tailwind's status colors follow dark mode by themselves). */
export const STATUS_CLASSES: Record<string, string> = {
  in_stock: 'bg-emerald-100 text-emerald-800',
  active: 'bg-emerald-100 text-emerald-800',
  assigned: 'bg-sky-100 text-sky-800',
  in_repair: 'bg-amber-100 text-amber-800',
  returned: 'bg-amber-100 text-amber-800',
  expiring: 'bg-amber-100 text-amber-800',
  planned: 'bg-slate-100 text-slate-700',
  down: 'bg-red-100 text-red-800',
  lost: 'bg-red-100 text-red-800',
  expired: 'bg-red-100 text-red-800',
  retired: 'bg-slate-100 text-slate-700',
  disposed: 'bg-slate-100 text-slate-700',
  ended: 'bg-slate-100 text-slate-700',
};

export type MoveKind = 'assign' | 'return' | 'check_in' | 'repair_out' | 'repair_in' | 'retire' | 'dispose' | 'lose' | 'find';

/** Equipment moves: from which statuses and the lowest role rank (2 staff, 3 manager, 4 administrator). */
export const EQUIPMENT_MOVES: Record<MoveKind, { from: readonly string[]; rank: number }> = {
  assign: { from: ['in_stock'], rank: 3 },
  return: { from: ['assigned'], rank: 3 },
  check_in: { from: ['returned'], rank: 3 },
  repair_out: { from: ['in_stock', 'assigned'], rank: 3 },
  repair_in: { from: ['in_repair'], rank: 3 },
  retire: { from: ['in_stock', 'assigned', 'in_repair', 'returned'], rank: 4 },
  dispose: { from: ['in_stock', 'assigned', 'in_repair', 'returned'], rank: 4 },
  lose: { from: ['in_stock', 'assigned', 'in_repair', 'returned'], rank: 4 },
  find: { from: ['lost'], rank: 4 },
};

export const MOVE_LABELS: Record<MoveKind | 'relocate' | 'status', string> = {
  assign: 'Assign',
  return: 'Take back',
  check_in: 'Checked, back in stock',
  repair_out: 'Send to repair',
  repair_in: 'Back from repair',
  retire: 'Take out of use',
  dispose: 'Dispose',
  lose: 'Mark lost',
  find: 'Found again',
  relocate: 'Move',
  status: 'Change status',
};

export const MOVE_ICONS: Record<MoveKind | 'relocate' | 'status', string> = {
  assign: 'person_add',
  return: 'assignment_return',
  check_in: 'fact_check',
  repair_out: 'build',
  repair_in: 'build_circle',
  retire: 'inventory',
  dispose: 'delete_sweep',
  lose: 'help_center',
  find: 'travel_explore',
  relocate: 'place',
  status: 'sync',
};

/** The moves a person may make on an item now. */
export function movesFor(ci: Pick<Ci, 'class' | 'status'>, rank: number): MoveKind[] {
  if (ci.class !== 'equipment') return [];
  return (Object.keys(EQUIPMENT_MOVES) as MoveKind[]).filter((move) => rank >= EQUIPMENT_MOVES[move].rank && EQUIPMENT_MOVES[move].from.includes(ci.status));
}

export const FIELD_TYPES = ['text', 'number', 'date', 'list', 'yesno'] as const;
export type FieldType = (typeof FIELD_TYPES)[number];
export const FIELD_TYPE_LABELS: Record<FieldType, string> = { text: 'Text', number: 'Number', date: 'Date', list: 'List of choices', yesno: 'Yes or no' };

export interface CustomField {
  key: string;
  label: Label;
  type: FieldType;
  options: string[];
  required: boolean;
}

export interface ItemType {
  id: string;
  name: Label;
  class: CiClass;
  tagPrefix: string;
  fields: CustomField[];
  lifeYears: number | null;
  residualPct: number | null;
  active: boolean;
}

export const LOCATION_KINDS = ['office', 'store', 'warehouse'] as const;
export type LocationKind = (typeof LOCATION_KINDS)[number];
export const LOCATION_LABELS: Record<LocationKind, string> = { office: 'Office', store: 'Store', warehouse: 'Warehouse' };

export interface StoreLocation {
  id: string;
  name: string;
  kind: LocationKind;
  address: string;
  /** Verified every so many months; null: no plan. */
  verifyEveryMonths: number | null;
  nextVerifyAt: string;
  /** Items here (kept by the server). */
  count: number;
}

export interface Assignee {
  key: string;
  kind: 'person' | 'team' | 'project' | 'location';
  name: string;
  userId: string | null;
  since: number | null;
  photoPath: string;
  confirmedAt: number | null;
  confirmedBy: string;
}

/** Support tickets linked to an item (kept by the server). */
export interface TicketCounts {
  open: number;
  total: number;
  thisYear: number;
  /** Tickets that sent it to repair this year. */
  repairThisYear: number;
}

export interface Ci {
  id: string;
  name: string;
  class: CiClass;
  typeId: string;
  typeName: Label;
  itemId: string;
  /** The purchase order it came with. */
  poId: string;
  poNumber: string;
  tag: string;
  status: string;
  serial: string;
  storeId: string;
  storeName: string;
  assignee: Assignee | null;
  personal: boolean;
  returnDue: string;
  repair: { supplier: string; expectedAt: string; ticketId: string; ticketNo: string } | null;
  cost: number | null;
  currency: string;
  supplier: string;
  notes: string;
  custom: Record<string, unknown>;
  purchasedAt: string;
  warrantyEnd: string;
  insuranceEnd: string;
  nextServiceAt: string;
  /** Serviced every so many months; null: no plan. */
  serviceEveryMonths: number | null;
  lastServiceAt: string;
  lifeYears: number | null;
  residualPct: number | null;
  vendor: string;
  version: string;
  seats: number | null;
  seatsUsed: number;
  keyLast4: string;
  startDate: string;
  endDate: string;
  importance: string;
  hours: string;
  provider: string;
  reference: string;
  /** The person responsible (not equipment: that has a holder). */
  owner: { employeeId: string; name: string } | null;
  rel: { up: number; down: number; dependents: number };
  tickets: TicketCounts;
  lastSeen: { at: number | null; byName: string; storeName: string; action: string } | null;
  createdAt: number | null;
}

export interface CiEvent {
  id: string;
  type: string;
  from: string;
  to: string;
  note: string;
  photoPath: string;
  cost: number | null;
  byName: string;
  at: number | null;
  /** The support ticket a repair was for. */
  ticketId?: string;
  ticketNo?: string;
  /** The person saw what depends on the item, and went on. */
  impactSeen?: boolean;
}

export const EVENT_LABELS: Record<string, string> = {
  created: 'Added',
  imported: 'Imported',
  received: 'Received with an order',
  edited: 'Changed',
  assign: 'Assigned',
  confirm: 'Receipt confirmed',
  return: 'Taken back',
  check_in: 'Checked, back in stock',
  repair_out: 'Sent to repair',
  repair_in: 'Back from repair',
  retire: 'Taken out of use',
  dispose: 'Disposed of',
  lose: 'Marked lost',
  find: 'Found again',
  moved: 'Moved',
  seen: 'Seen here',
  verified: 'Seen during a verification',
  serviced: 'Service done',
  change_done: 'Planned change finished',
  change_undone: 'Planned change undone',
  status: 'Status changed',
  tag_printed: 'Tag printed',
  tag_reprinted: 'Tag printed again',
  tag_replaced: 'Damaged tag replaced',
};

export const IMPORTANCE_LABELS: Record<string, string> = { low: 'Low importance', normal: 'Normal importance', high: 'High importance' };
export const CURRENCIES = ['XAF', 'USD', 'EUR'] as const;

// ------------------------------------------------------------ relationships

export const END_KINDS = [...CI_CLASSES, 'person', 'team', 'project', 'location'] as const;
export const KIND_LABELS: Record<string, string> = { ...CLASS_LABELS, person: 'Person', team: 'Team', project: 'Project', location: 'Location' };

export interface RelationshipType {
  id: string;
  label: Label;
  reverseLabel: Label;
  from: string[];
  to: string[];
  impact: 'from' | 'to' | 'none';
  loopCheck: boolean;
  active: boolean;
  system: boolean;
}

export interface LinkEnd {
  kind: string;
  id: string;
  name: string;
  class: string;
}

export interface Relationship {
  id: string;
  fromKey: string;
  toKey: string;
  from: LinkEnd;
  to: LinkEnd;
  type: string;
  active: boolean;
  startDate: string;
  endDate: string;
  note: string;
  loop: boolean;
  personal: boolean;
  createdByName: string;
  createdAt: number | null;
}

const ALL: string[] = [...CI_CLASSES];
const rel = (
  id: string,
  en: string,
  fr: string,
  reverseEn: string,
  reverseFr: string,
  from: string[],
  to: string[],
  impact: RelationshipType['impact'],
  loopCheck: boolean,
): RelationshipType => ({ id, label: { en, fr }, reverseLabel: { en: reverseEn, fr: reverseFr }, from, to, impact, loopCheck, active: true, system: true });

/** The default set, used until the organization changes it. */
export const DEFAULT_RELATIONSHIP_TYPES: RelationshipType[] = [
  rel('depends_on', 'depends on', 'dépend de', 'required by', 'nécessaire à', ALL, ALL, 'from', true),
  rel('runs_on', 'runs on', 'fonctionne sur', 'hosts', 'héberge', ['software', 'service'], ['equipment', 'network'], 'from', true),
  rel('part_of', 'part of', 'fait partie de', 'contains', 'contient', ['equipment', 'network'], ['equipment', 'network', 'service'], 'to', true),
  rel('connected_to', 'connected to', 'connecté à', 'connected to', 'connecté à', ['equipment', 'network'], ['equipment', 'network'], 'none', false),
  rel('installed_on', 'installed on', 'installé sur', 'has installed', 'a comme logiciel installé', ['software'], ['equipment'], 'from', false),
  rel('licensed_to', 'licensed to', 'sous licence pour', 'uses licence', 'utilise la licence', ['licence'], [...ALL, 'person', 'team'], 'to', false),
  rel('covered_by', 'covered by', 'couvert par', 'covers', 'couvre', ['equipment', 'service'], ['contract'], 'none', false),
  rel('assigned_to', 'assigned to', 'attribué à', 'uses', 'utilise', ['equipment'], ['person', 'team', 'project', 'location'], 'to', false),
  rel('located_at', 'located at', 'situé à', 'houses', 'abrite', ['equipment', 'network'], ['location'], 'none', false),
];

/** Made only by Assign, Return and Move. */
export const ACTION_TYPES = ['assigned_to', 'located_at'];
export const SYMMETRIC_TYPES = ['connected_to'];

/** One choice of "Add relationship": a type in one direction, in plain words. */
export interface LinkChoice {
  typeId: string;
  reverse: boolean;
  label: Label;
  /** What the other end may be. */
  others: string[];
}

/** What can be said about an item of this class. People and teams never come first, so they appear only as the other end. */
export function linkChoices(types: RelationshipType[], ciClass: CiClass): LinkChoice[] {
  const choices: LinkChoice[] = [];
  for (const type of types) {
    if (!type.active || ACTION_TYPES.includes(type.id)) continue;
    if (type.from.includes(ciClass)) choices.push({ typeId: type.id, reverse: false, label: type.label, others: type.to });
    if (type.to.includes(ciClass) && !SYMMETRIC_TYPES.includes(type.id)) choices.push({ typeId: type.id, reverse: true, label: type.reverseLabel, others: type.from });
  }
  return choices;
}

export const other = (link: Relationship, key: string): LinkEnd => (link.fromKey === key ? link.to : link.from);

export interface LinkGroup {
  label: Label;
  links: Relationship[];
}

/**
 * The two lists of the Relationships panel: what the item depends on or uses
 * (links that start at it) and what depends on it, grouped in plain words.
 */
export function groupLinks(links: Relationship[], key: string, types: RelationshipType[]): { up: LinkGroup[]; down: LinkGroup[] } {
  const groups = { up: new Map<string, LinkGroup>(), down: new Map<string, LinkGroup>() };
  for (const link of links) {
    const type = types.find((item) => item.id === link.type);
    const starts = link.fromKey === key || SYMMETRIC_TYPES.includes(link.type);
    const label = (starts ? type?.label : type?.reverseLabel) ?? { en: link.type, fr: link.type };
    const side = starts ? groups.up : groups.down;
    const group = side.get(link.type) ?? { label, links: [] };
    group.links.push(link);
    side.set(link.type, group);
  }
  return { up: [...groups.up.values()], down: [...groups.down.values()] };
}

// ------------------------------------------------------------ settings, returns

export interface InventorySettings {
  tagPrefix: string;
  currency: string;
  teams: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  label: { layout: string; name: boolean; serial: boolean; logo: boolean; barcode: boolean };
  /** The public page "Found this item?" is on. */
  foundPage: boolean;
}

export interface ReturnList {
  employeeId: string;
  employeeName: string;
  endDate: number | null;
  status: 'open' | 'done' | 'cancelled';
  assets: { ciId: string; tag: string; name: string; returnedAt: number | null; outcome: string }[];
  licences: { relId: string; name: string; freedAt?: number | null }[];
}

export interface CatalogueItem {
  id: string;
  name: string;
  typeId: string;
  sku: string;
  barcodes: string[];
  costPrice: number | null;
  currency: string;
  active: boolean;
}

// ------------------------------------------------------------ dates and value

/** Today on this device, YYYY-MM-DD. */
export function todayText(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

const dayNumber = (date: string): number => Math.round(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
/** Days from one date to another (YYYY-MM-DD). */
export const daysBetween = (from: string, to: string): number => dayNumber(to) - dayNumber(from);

/** "Soon" is within this many days. */
export const SOON_DAYS = 30;

/** Whether a date (warranty, insurance, licence end) has passed or comes soon. */
export function dueState(date: string, today = todayText()): '' | 'soon' | 'past' {
  if (!date) return '';
  const days = daysBetween(today, date);
  return days < 0 ? 'past' : days <= SOON_DAYS ? 'soon' : '';
}

/** The status shown: licences and contracts follow their end date. */
export function shownStatus(ci: Pick<Ci, 'class' | 'status' | 'endDate'>, today = todayText()): string {
  if ((ci.class === 'licence' || ci.class === 'contract') && ci.status === 'active') {
    const due = dueState(ci.endDate, today);
    if (due === 'past') return ci.class === 'licence' ? 'expired' : 'ended';
    if (due === 'soon') return 'expiring';
  }
  return ci.status;
}

/** Whole months from one date to another; 0 when it is in the future. */
export function monthsBetween(from: string, to: string): number {
  const [y1, m1, d1] = from.split('-').map(Number);
  const [y2, m2, d2] = to.split('-').map(Number);
  return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0));
}

/**
 * Straight line, by whole months, never below the value left at the end
 * (design 6.4). null when the cost, the purchase date or the life is not known.
 * A management estimate, not tax depreciation.
 */
export function bookValue(
  ci: Pick<Ci, 'cost' | 'purchasedAt' | 'lifeYears' | 'residualPct'>,
  type: Pick<ItemType, 'lifeYears' | 'residualPct'> | null | undefined,
  today = todayText(),
): number | null {
  const life = ci.lifeYears ?? type?.lifeYears ?? null;
  if (ci.cost === null || !ci.purchasedAt || !life) return null;
  const residual = (ci.cost * (ci.residualPct ?? type?.residualPct ?? 0)) / 100;
  const value = ci.cost - ((ci.cost - residual) * monthsBetween(ci.purchasedAt, today)) / (life * 12);
  return Math.round(Math.max(residual, value) * 100) / 100;
}

/** 450000, 'XAF' → "450 000 FCFA" in French, "450,000 FCFA" in English. */
export function money(amount: number | null, currency: string, language: string): string {
  if (amount === null) return '';
  const digits = currency === 'XAF' ? 0 : 2;
  const text = new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { minimumFractionDigits: 0, maximumFractionDigits: digits }).format(amount);
  return `${text} ${currency === 'XAF' ? 'FCFA' : currency}`;
}

/** The label in the person's language. */
export const inLanguage = (label: Label | null | undefined, language: string): string => (label ? (language === 'fr' ? label.fr || label.en : label.en || label.fr) : '');

/** The beginning of the first word typed, as the search index keeps it (inventory-core.ts, searchTerms). */
export function searchTerm(text: string): string {
  const plain = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const words = plain.split(/[^a-z0-9]+/).filter((word) => word.length > 1);
  // The longest word finds the fewest items.
  return (words.sort((a, b) => b.length - a.length)[0] ?? '').slice(0, 12);
}

/** Whether an item holds every word typed. */
export function matchesSearch(ci: Pick<Ci, 'name' | 'tag' | 'serial' | 'vendor' | 'provider'>, text: string): boolean {
  const plain = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const all = plain([ci.name, ci.tag, ci.serial, ci.vendor, ci.provider].join(' '));
  return plain(text)
    .split(/[^a-z0-9]+/)
    .every((word) => all.includes(word));
}
