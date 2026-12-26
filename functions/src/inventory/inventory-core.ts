/* eslint-disable max-len */
/**
 * Zebron Assets & Inventory (ZEB-INV-ARC-001), phase 1: the rules of the
 * application as pure functions (no Firebase), tested in
 * tests/unit/inventory-core.test.ts. The web app keeps a copy of the lists it
 * shows in src/app/features/inventory/inventory-model.ts (the same test
 * checks that they match).
 */

export type Data = Record<string, unknown>;
export interface Label { en: string; fr: string }

/** Ranks of the organization roles (organization-caller.ts). */
export const RANK = {member: 1, staff: 2, manager: 3, admin: 4, owner: 5} as const;

/**
 * An error people can meet: the ID is shown in the message (ZEB-INV-ERR-001).
 * The template and its values travel with it, so the web app shows it in the
 * person's language (French in core/i18n/fr/inventory.ts; a test checks that
 * every template here has French).
 */
export class InventoryError extends Error {
  constructor(
    readonly id: string,
    readonly template: string,
    readonly code: "invalid-argument" | "failed-precondition" | "already-exists" | "not-found" | "permission-denied" = "failed-precondition",
    readonly params: Record<string, string | number> = {},
  ) {
    super(template.replace(/\{(\w+)\}/g, (whole, key) => String(params[key] ?? whole)));
  }
}

/** The refusal when the role would do, but the organization limited it (Administration, Application access). */
export const refuseLimited = (): InventoryError =>
  new InventoryError("ZINV-ACC-005", "Your organization's administrators have limited this for your role.", "permission-denied");

/** The refusal for a role that is too low. */
export function refuseRank(needed: number): InventoryError {
  if (needed >= RANK.admin) return new InventoryError("ZINV-ACC-003", "Only owners and administrators can do this.", "permission-denied");
  if (needed === RANK.manager) return new InventoryError("ZINV-ACC-003", "Only managers, administrators and owners can do this.", "permission-denied");
  return new InventoryError("ZINV-ACC-003", "Your role in this organization does not allow this.", "permission-denied");
}

// ------------------------------------------------------------ classes, statuses

export const CI_CLASSES = ["equipment", "software", "licence", "service", "network", "contract"] as const;
export type CiClass = (typeof CI_CLASSES)[number];

export const EQUIPMENT_STATUSES = ["in_stock", "assigned", "in_repair", "returned", "retired", "disposed", "lost"] as const;

/** Statuses kept on the record. Expiring, expired, ending and ended by date are worked out when shown. */
export const STATUSES: Record<CiClass, readonly string[]> = {
  equipment: EQUIPMENT_STATUSES,
  software: ["planned", "active", "down", "retired"],
  service: ["planned", "active", "down", "retired"],
  network: ["planned", "active", "down", "retired"],
  licence: ["active", "retired"],
  contract: ["active", "ended"],
};

/** Nothing moves out of these (except lost, which can be found). */
export const FINAL_STATUSES = ["retired", "disposed", "lost", "ended"];

export interface Move { from: readonly string[]; to: string; rank: number }

/** Equipment moves (design 6.1): from which statuses, to which, and the lowest role. */
export const EQUIPMENT_MOVES: Record<string, Move> = {
  assign: {from: ["in_stock"], to: "assigned", rank: RANK.manager},
  return: {from: ["assigned"], to: "returned", rank: RANK.manager},
  check_in: {from: ["returned"], to: "in_stock", rank: RANK.manager},
  repair_out: {from: ["in_stock", "assigned"], to: "in_repair", rank: RANK.manager},
  repair_in: {from: ["in_repair"], to: "in_stock", rank: RANK.manager},
  retire: {from: ["in_stock", "assigned", "in_repair", "returned"], to: "retired", rank: RANK.admin},
  dispose: {from: ["in_stock", "assigned", "in_repair", "returned"], to: "disposed", rank: RANK.admin},
  lose: {from: ["in_stock", "assigned", "in_repair", "returned"], to: "lost", rank: RANK.admin},
  find: {from: ["lost"], to: "in_stock", rank: RANK.admin},
};

/**
 * The status after a move, or a refusal.
 *
 * @param {string} move The move (a key of EQUIPMENT_MOVES).
 * @param {string} status The status now.
 * @param {number} rank The caller's rank.
 * @param {boolean} hasAssignee Whether someone still has the item (back from repair it returns to them).
 * @return {string} The new status.
 */
export function nextStatus(move: string, status: string, rank: number, hasAssignee = false): string {
  const rule = EQUIPMENT_MOVES[move];
  if (!rule) throw new InventoryError("ZINV-AST-001", "This action does not exist.", "invalid-argument");
  if (rank < rule.rank) {
    throw refuseRank(rule.rank);
  }
  if (!rule.from.includes(status)) {
    throw new InventoryError("ZINV-AST-001", "This item cannot go to that status from the one it has now. Reload the page and check its status.");
  }
  if (move === "repair_in" && hasAssignee) return "assigned";
  return rule.to;
}

/** A status chosen by hand for software, licences, services, networks and contracts. */
export function checkManualStatus(ciClass: CiClass, current: string, next: string, rank: number): void {
  if (ciClass === "equipment" || !STATUSES[ciClass].includes(next) || FINAL_STATUSES.includes(current) || next === current) {
    throw new InventoryError("ZINV-AST-001", "This item cannot go to that status from the one it has now. Reload the page and check its status.");
  }
  if (FINAL_STATUSES.includes(next) && rank < RANK.admin) {
    throw refuseRank(RANK.admin);
  }
}

// ------------------------------------------------------------ text helpers

const text = (value: unknown, max: number): string => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "");
export const cleanText = text;
/** Text over several lines. */
export const cleanNote = (value: unknown, max = 500): string => (typeof value === "string" ? value.trim().slice(0, max) : "");

export function cleanDate(value: unknown, label: string): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const time = Date.parse(`${value}T00:00:00Z`);
    if (Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value) return value;
  }
  throw new InventoryError("ZINV-AST-003", "{field}: use a date such as 2027-01-31.", "invalid-argument", {field: label});
}

export function cleanNumber(value: unknown, label: string, min: number, max: number): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new InventoryError("ZINV-AST-003", "{field}: use a number from {min} to {max}.", "invalid-argument", {field: label, min, max});
  }
  return number;
}

const plain = (value: string): string => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** What the list is sorted by. */
export const sortName = (name: string): string => plain(name).slice(0, 120);

/**
 * The beginnings of each word (2 to 12 letters), so typing "lap" finds
 * "Laptop" with one indexed query. At most 120.
 */
export function searchTerms(...values: string[]): string[] {
  const terms = new Set<string>();
  for (const value of values) {
    const whole = plain(value).replace(/\s+/g, " ").trim();
    for (const word of [...whole.split(/[^a-z0-9]+/), whole.replace(/[^a-z0-9]+/g, "")]) {
      for (let length = 2; length <= Math.min(word.length, 12); length++) terms.add(word.slice(0, length));
    }
  }
  return [...terms].slice(0, 200);
}

// ------------------------------------------------------------ item types

export const FIELD_TYPES = ["text", "number", "date", "list", "yesno"] as const;
export interface CustomField { key: string; label: Label; type: (typeof FIELD_TYPES)[number]; options: string[]; required: boolean }
export interface ItemType { name: Label; class: CiClass; tagPrefix: string; fields: CustomField[]; lifeYears: number | null; residualPct: number | null; active: boolean }

export const MAX_TYPES = 20;
export const MAX_FIELDS = 20;

const label = (value: unknown, max: number): Label => {
  const both = (value ?? {}) as Data;
  const en = text(both.en, max);
  const fr = text(both.fr, max);
  return {en: en || fr, fr: fr || en};
};

/** Checks an item type as the Rules page sends it. */
export function checkType(input: unknown): ItemType {
  const data = (input ?? {}) as Data;
  const name = label(data.name, 60);
  if (!name.en) throw new InventoryError("ZINV-AST-003", "Give the type a name.", "invalid-argument");
  if (!CI_CLASSES.includes(data.class as CiClass)) throw new InventoryError("ZINV-AST-003", "Choose what kind of item this type is.", "invalid-argument");
  const tagPrefix = text(data.tagPrefix, 4).toUpperCase();
  if (data.class === "equipment" ? !/^[A-Z]{2,4}$/.test(tagPrefix) : tagPrefix !== "" && !/^[A-Z]{2,4}$/.test(tagPrefix)) {
    throw new InventoryError("ZINV-TAG-006", "The tag letters must be 2 to 4 letters, for example LAP.", "invalid-argument");
  }
  const rows = Array.isArray(data.fields) ? data.fields : [];
  if (rows.length > MAX_FIELDS) throw new InventoryError("ZINV-AST-003", "A type can have at most {max} fields.", "invalid-argument", {max: MAX_FIELDS});
  const keys = new Set<string>();
  const fields = rows.map((row): CustomField => {
    const field = (row ?? {}) as Data;
    const fieldLabel = label(field.label, 60);
    if (!fieldLabel.en) throw new InventoryError("ZINV-AST-003", "Give every field a name.", "invalid-argument");
    const type = FIELD_TYPES.includes(field.type as never) ? field.type as CustomField["type"] : "text";
    let key = /^[a-z][a-z0-9_]{0,30}$/.test(String(field.key ?? "")) ? String(field.key) : `f_${plain(fieldLabel.en).replace(/[^a-z0-9]+/g, "_").slice(0, 26)}`;
    while (keys.has(key)) key = `${key.slice(0, 28)}_x`;
    keys.add(key);
    const options = type === "list" && Array.isArray(field.options) ? [...new Set(field.options.map((option) => text(option, 60)).filter(Boolean))].slice(0, 50) : [];
    if (type === "list" && !options.length) throw new InventoryError("ZINV-AST-003", "Add the choices for “{field}”.", "invalid-argument", {field: fieldLabel.en});
    return {key, label: fieldLabel, type, options, required: field.required === true};
  });
  const equipment = data.class === "equipment";
  return {
    name,
    class: data.class as CiClass,
    tagPrefix,
    fields,
    lifeYears: equipment ? cleanNumber(data.lifeYears, "Useful life in years", 1, 50) : null,
    residualPct: equipment ? cleanNumber(data.residualPct, "Value left at the end (%)", 0, 100) : null,
    active: data.active !== false,
  };
}

/** The custom values of an item, checked against its type. */
export function checkCustom(fields: CustomField[], input: unknown): Data {
  const given = (input ?? {}) as Data;
  const result: Data = {};
  for (const field of fields) {
    const value = given[field.key];
    let clean: unknown = "";
    if (field.type === "number") clean = cleanNumber(value, field.label.en, -1e12, 1e12);
    else if (field.type === "date") clean = cleanDate(value, field.label.en);
    else if (field.type === "yesno") clean = value === true || value === "true" ? true : value === false || value === "false" ? false : null;
    else clean = text(value, 300);
    if (field.type === "list" && clean && !field.options.includes(clean as string)) {
      throw new InventoryError("ZINV-AST-003", "{field}: choose one of the listed values.", "invalid-argument", {field: field.label.en});
    }
    if (field.required && (clean === "" || clean === null)) {
      throw new InventoryError("ZINV-AST-003", "{field} is required.", "invalid-argument", {field: field.label.en});
    }
    if (clean !== "" && clean !== null) result[field.key] = clean;
  }
  return result;
}

const type = (id: string, en: string, fr: string, ciClass: CiClass, tagPrefix = "", lifeYears: number | null = null, residualPct: number | null = null) =>
  ({id, name: {en, fr}, class: ciClass, tagPrefix, fields: [], lifeYears, residualPct, active: true});

/** Made by "Set up" (all of them can be changed or switched off). */
export const DEFAULT_TYPES = [
  type("laptop", "Laptop", "Ordinateur portable", "equipment", "LAP", 3, 0),
  type("desktop", "Desktop computer", "Ordinateur de bureau", "equipment", "DSK", 4, 0),
  type("phone", "Phone", "Téléphone", "equipment", "PHO", 2, 0),
  type("tablet", "Tablet", "Tablette", "equipment", "TAB", 3, 0),
  type("printer", "Printer", "Imprimante", "equipment", "PRN", 4, 0),
  type("network-device", "Router or network device", "Routeur ou appareil réseau", "equipment", "NET", 4, 0),
  type("vehicle", "Vehicle", "Véhicule", "equipment", "VEH", 5, 10),
  type("furniture", "Furniture", "Mobilier", "equipment", "FUR", 10, 0),
  type("other-equipment", "Other equipment", "Autre équipement", "equipment", "EQP", 5, 0),
  type("software", "Software", "Logiciel", "software"),
  type("licence", "Licence", "Licence", "licence"),
  type("service", "Service", "Service", "service"),
  type("network", "Network or internet line", "Réseau ou ligne internet", "network"),
  type("contract", "Contract", "Contrat", "contract"),
];

// ------------------------------------------------------------ items

export const CURRENCIES = ["XAF", "USD", "EUR"] as const;
export const IMPORTANCE = ["low", "normal", "high"] as const;

/** Every how many months; null: no plan. */
export function cleanMonths(value: unknown, label: string): number | null {
  const months = cleanNumber(value, label, 1, 120);
  return months === null ? null : Math.round(months);
}

/** The fields of an item people fill in (not status, tag, place or person). */
export function checkCi(input: unknown, itemType: Pick<ItemType, "class" | "fields">, defaultCurrency: string): Data {
  const data = (input ?? {}) as Data;
  const name = text(data.name, 120);
  if (name.length < 2) throw new InventoryError("ZINV-AST-003", "Give the item a name.", "invalid-argument");
  const cost = cleanNumber(data.cost, "Cost", 0, 1e12);
  const result: Data = {
    name,
    sortName: sortName(name),
    cost,
    currency: CURRENCIES.includes(data.currency as never) ? data.currency : defaultCurrency,
    supplier: text(data.supplier, 120),
    notes: cleanNote(data.notes, 1000),
    custom: checkCustom(itemType.fields, data.custom),
  };
  const date = (key: string, fieldLabel: string) => {
    result[key] = cleanDate(data[key], fieldLabel);
  };
  switch (itemType.class) {
  case "equipment":
    result.serial = text(data.serial, 80);
    date("purchasedAt", "Bought on");
    date("warrantyEnd", "Warranty ends");
    date("insuranceEnd", "Insurance ends");
    date("nextServiceAt", "Next service");
    result.serviceEveryMonths = cleanMonths(data.serviceEveryMonths, "Service every (months)");
    result.lifeYears = cleanNumber(data.lifeYears, "Useful life in years", 1, 50);
    result.residualPct = cleanNumber(data.residualPct, "Value left at the end (%)", 0, 100);
    break;
  case "software":
    result.vendor = text(data.vendor, 120);
    result.version = text(data.version, 60);
    break;
  case "licence":
    result.vendor = text(data.vendor, 120);
    result.seats = cleanNumber(data.seats, "Seats", 0, 100000);
    result.keyLast4 = text(data.keyLast4, 200);
    if (String(result.keyLast4).length > 4) {
      throw new InventoryError("ZINV-AST-004", "Never store the licence key here: only its last 4 characters.", "invalid-argument");
    }
    date("startDate", "Starts");
    date("endDate", "Ends");
    break;
  case "service":
    result.importance = IMPORTANCE.includes(data.importance as never) ? data.importance : "normal";
    result.hours = text(data.hours, 120);
    break;
  case "network":
    result.provider = text(data.provider, 120);
    result.reference = text(data.reference, 80);
    break;
  case "contract":
    result.reference = text(data.reference, 80);
    date("startDate", "Starts");
    date("endDate", "Ends");
    break;
  }
  if (result.startDate && result.endDate && String(result.endDate) < String(result.startDate)) {
    throw new InventoryError("ZINV-AST-003", "The end date is before the start date.", "invalid-argument");
  }
  return result;
}

// ------------------------------------------------------------ tags

/** ZB-LAP-0007: at least 4 digits, more when needed. */
export function formatTag(prefix: string, typePrefix: string, number: number): string {
  return `${prefix}-${typePrefix}-${String(number).padStart(4, "0")}`;
}

/** A tag typed, scanned or imported, in the form it is stored. */
export function cleanTag(value: unknown): string {
  return typeof value === "string" ? value.trim().toUpperCase().replace(/\s+/g, "-") : "";
}

/** 3 to 32 letters, digits, dashes and dots, with a letter or digit at both ends (Code 128 and Firestore can hold them). */
export function validTag(tag: string): boolean {
  return /^[A-Z0-9][A-Z0-9.-]{1,30}[A-Z0-9]$/.test(tag) && !tag.includes("..");
}

/**
 * The next free tags of a series. Numbers already used by imported stickers
 * are skipped; nothing else is, so the series has no gaps.
 *
 * @param {number} next The counter: the next number to try.
 * @param {number} count How many tags are needed.
 * @param {Function} format Number to tag.
 * @param {Function} taken Which of the given tags exist already.
 * @return {Promise<object>} The tags and the counter to store.
 */
export async function takeTags(
  next: number,
  count: number,
  format: (number: number) => string,
  taken: (tags: string[]) => Promise<Set<string>>,
): Promise<{tags: string[]; next: number}> {
  const tags: string[] = [];
  let number = Math.max(1, Math.floor(next) || 1);
  let tried = 0;
  while (tags.length < count) {
    const batch = Array.from({length: Math.min(100, count - tags.length)}, (_, index) => format(number + index));
    const used = await taken(batch);
    for (const tag of batch) {
      if (!used.has(tag)) tags.push(tag);
    }
    number += batch.length;
    tried += batch.length;
    if (tried > 5000) throw new InventoryError("ZINV-TAG-001", "No free tag number was found for this type. Change the type's tag letters under Rules.", "already-exists");
  }
  return {tags, next: number};
}

/** The organization's tag letters. */
export function checkPrefix(value: unknown): string {
  const prefix = text(value, 10).toUpperCase();
  if (!/^[A-Z]{2,4}$/.test(prefix)) throw new InventoryError("ZINV-TAG-006", "The tag letters must be 2 to 4 letters, for example ZB.", "invalid-argument");
  return prefix;
}

// ------------------------------------------------------------ relationships

export const END_KINDS = [...CI_CLASSES, "person", "team", "project", "location"] as const;
export interface RelationshipType {
  id: string; label: Label; reverseLabel: Label; from: string[]; to: string[];
  /** Which end is affected when the other one fails. */
  impact: "from" | "to" | "none";
  loopCheck: boolean; active: boolean; system: boolean;
}

export const MAX_RELATIONSHIP_TYPES = 30;
const ALL = [...CI_CLASSES] as string[];
const rel = (
  id: string, en: string, fr: string, reverseEn: string, reverseFr: string, from: string[], to: string[],
  impact: RelationshipType["impact"], loopCheck: boolean,
): RelationshipType => ({id, label: {en, fr}, reverseLabel: {en: reverseEn, fr: reverseFr}, from, to, impact, loopCheck, active: true, system: true});

/** The default set (design 7.2). The IDs never change. */
export const DEFAULT_RELATIONSHIP_TYPES: RelationshipType[] = [
  rel("depends_on", "depends on", "dépend de", "required by", "nécessaire à", ALL, ALL, "from", true),
  rel("runs_on", "runs on", "fonctionne sur", "hosts", "héberge", ["software", "service"], ["equipment", "network"], "from", true),
  rel("part_of", "part of", "fait partie de", "contains", "contient", ["equipment", "network"], ["equipment", "network", "service"], "to", true),
  rel("connected_to", "connected to", "connecté à", "connected to", "connecté à", ["equipment", "network"], ["equipment", "network"], "none", false),
  rel("installed_on", "installed on", "installé sur", "has installed", "a comme logiciel installé", ["software"], ["equipment"], "from", false),
  rel("licensed_to", "licensed to", "sous licence pour", "uses licence", "utilise la licence", ["licence"], [...ALL, "person", "team"], "to", false),
  rel("covered_by", "covered by", "couvert par", "covers", "couvre", ["equipment", "service"], ["contract"], "none", false),
  rel("assigned_to", "assigned to", "attribué à", "uses", "utilise", ["equipment"], ["person", "team", "project", "location"], "to", false),
  rel("located_at", "located at", "situé à", "houses", "abrite", ["equipment", "network"], ["location"], "none", false),
];

/** Written only by the assign, return and move actions. */
export const ACTION_TYPES = ["assigned_to", "located_at"];
/** The same both ways: stored once, with the two keys in sorted order. */
export const SYMMETRIC_TYPES = ["connected_to"];

/** Checks the relationship types as the Rules page sends them: default types stay, with their joins. */
export function checkRelationshipTypes(input: unknown): RelationshipType[] {
  const rows = Array.isArray(input) ? input as Data[] : [];
  const result: RelationshipType[] = DEFAULT_RELATIONSHIP_TYPES.map((standard) => {
    const row = rows.find((item) => item?.id === standard.id);
    if (!row) return standard;
    const names = label(row.label, 60);
    const reverse = label(row.reverseLabel, 60);
    return {
      ...standard,
      label: names.en ? names : standard.label,
      reverseLabel: reverse.en ? reverse : standard.reverseLabel,
      impact: standard.id === "connected_to" && row.impact === "from" ? "from" : standard.impact,
      active: ACTION_TYPES.includes(standard.id) || row.active !== false,
    };
  });
  const ids = new Set(result.map((item) => item.id));
  for (const row of rows) {
    if (!row || DEFAULT_RELATIONSHIP_TYPES.some((standard) => standard.id === row.id)) continue;
    const names = label(row.label, 60);
    const reverse = label(row.reverseLabel, 60);
    if (!names.en || !reverse.en) throw new InventoryError("ZINV-REL-005", "Give the relationship type a name in both directions.", "invalid-argument");
    const from = ALL.filter((kind) => Array.isArray(row.from) && row.from.includes(kind));
    const to = END_KINDS.filter((kind) => Array.isArray(row.to) && row.to.includes(kind)) as string[];
    if (!from.length || !to.length) throw new InventoryError("ZINV-REL-005", "Choose which kinds of items the relationship type can join.", "invalid-argument");
    let id = /^[a-z][a-z0-9_]{1,30}$/.test(String(row.id ?? "")) ? String(row.id) : `x_${plain(names.en).replace(/[^a-z0-9]+/g, "_").slice(0, 26)}`;
    while (ids.has(id)) id = `${id.slice(0, 28)}_x`;
    ids.add(id);
    result.push({
      id, label: names, reverseLabel: reverse, from, to,
      impact: row.impact === "from" || row.impact === "to" ? row.impact : "none",
      loopCheck: row.loopCheck === true, active: row.active !== false, system: false,
    });
  }
  if (result.length > MAX_RELATIONSHIP_TYPES) throw new InventoryError("ZINV-REL-005", "At most {max} relationship types.", "invalid-argument", {max: MAX_RELATIONSHIP_TYPES});
  return result;
}

/** One end of a relationship. */
export interface End { key: string; kind: string; id: string; name: string }

export interface LinkPlan { id: string; from: End; to: End; type: string; personal: boolean }

/**
 * The relationship to store: ends in their stored order and the document ID,
 * which makes a second copy impossible.
 */
export function planLink(from: End, to: End, relationshipType: RelationshipType | undefined): LinkPlan {
  if (!relationshipType || !relationshipType.active) throw new InventoryError("ZINV-REL-004", "This relationship type is not available.", "invalid-argument");
  if (from.key === to.key) throw new InventoryError("ZINV-REL-002", "An item cannot be linked to itself.");
  if (!relationshipType.from.includes(from.kind) || !relationshipType.to.includes(to.kind)) {
    throw new InventoryError("ZINV-REL-004", "This relationship type cannot join these two items.");
  }
  const [first, second] = SYMMETRIC_TYPES.includes(relationshipType.id) && from.key > to.key ? [to, from] : [from, to];
  return {
    id: `${first.key}~${relationshipType.id}~${second.key}`,
    from: first,
    to: second,
    type: relationshipType.id,
    personal: first.kind === "person" || second.kind === "person",
  };
}

/** How the counters on both ends change when a link is added (sign 1) or ended (sign -1). */
export function counterChanges(impact: RelationshipType["impact"], sign: 1 | -1): {from: Record<string, number>; to: Record<string, number>} {
  return {
    from: {up: sign, down: 0, dependents: impact === "to" ? sign : 0},
    to: {up: 0, down: sign, dependents: impact === "from" ? sign : 0},
  };
}

export const LOOP_LEVELS = 6;
export const LOOP_ITEMS = 200;

/**
 * Looks for a way from `start` back to `target` along the links, breadth
 * first, up to LOOP_LEVELS levels and LOOP_ITEMS items (design 7.3).
 *
 * @param {End} start The far end of the new link.
 * @param {End} target The near end.
 * @param {Function} next The links starting at the given keys.
 * @return {Promise<string[] | null>} The names along the loop, or null.
 */
export async function findLoop(
  start: {key: string; name: string},
  target: {key: string; name: string},
  next: (keys: string[]) => Promise<{fromKey: string; toKey: string; toName: string}[]>,
): Promise<string[] | null> {
  const names = new Map<string, string[]>([[start.key, [start.name]]]);
  let frontier = [start.key];
  for (let level = 0; level < LOOP_LEVELS && frontier.length && names.size < LOOP_ITEMS; level++) {
    const links = await next(frontier);
    frontier = [];
    for (const link of links) {
      const path = names.get(link.fromKey);
      if (!path) continue;
      if (link.toKey === target.key) return [target.name, ...path, target.name];
      if (names.has(link.toKey) || names.size >= LOOP_ITEMS) continue;
      names.set(link.toKey, [...path, link.toName]);
      frontier.push(link.toKey);
    }
  }
  return null;
}

// ------------------------------------------------------------ returns

export interface ReturnLine { ciId: string; tag: string; name: string; returnedAt: number | null; outcome: string }

/** A licence seat the person had. */
export interface ReturnSeat { relId: string; name: string; freedAt?: number | null }

/** A return list is done when every item is back (or closed) and every seat is free. */
export function returnStatus(lines: ReturnLine[], seats: ReturnSeat[]): "open" | "done" {
  return lines.every((line) => line.returnedAt) && seats.every((seat) => seat.freedAt) ? "done" : "open";
}

/** Marks one item on a return list. */
export function markReturned(lines: ReturnLine[], ciId: string, at: number, outcome: string, seats: ReturnSeat[] = []): {lines: ReturnLine[]; status: "open" | "done"} {
  const next = lines.map((line) => (line.ciId === ciId && !line.returnedAt ? {...line, returnedAt: at, outcome} : line));
  return {lines: next, status: returnStatus(next, seats)};
}

// ------------------------------------------------------------ photos

export const PHOTO_MAX_BYTES = 1024 * 1024;
/** Pictures of products: made about 10 KB in the browser, as every till keeps them all. */
export const PRODUCT_PHOTO_MAX_BYTES = 60 * 1024;

/** The bytes and type of a picture sent as a data URL, or null when it is not a picture or too large. */
export function readPhoto(photo: unknown, maxBytes: number): {bytes: Buffer; contentType: string} | null {
  const match = typeof photo === "string" ? /^data:image\/[a-z]+;base64,([A-Za-z0-9+/=]+)$/.exec(photo) : null;
  if (!match || match[1].length > maxBytes * 1.4) return null;
  const bytes = Buffer.from(match[1], "base64");
  const contentType = photoType(bytes);
  return contentType && bytes.length <= maxBytes ? {bytes, contentType} : null;
}

/** The type of a picture from its first bytes, or "" when it is not JPEG, PNG or WebP. */
export function photoType(bytes: Uint8Array): "" | "image/jpeg" | "image/png" | "image/webp" {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return "";
}
