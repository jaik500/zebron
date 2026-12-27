/* eslint-disable max-len */
/**
 * Zebron Assets & Inventory: reading and writing the organization's data home
 * (tenants/{organizationId} in the "zebron-pos" database, or its dedicated
 * database; ZEB-INV-ARC-001 section 10). Shared by inventoryAction and the
 * hooks in the employee functions.
 */
import {DocumentReference, FieldValue, Firestore, Timestamp, Transaction, getFirestore} from "firebase-admin/firestore";
import {ApplicationAccess, accessOf} from "../application-access-core";
import {isApplicationDatabase} from "../organization-data-home";
import {Data, End, InventoryError, LinkPlan, RelationshipType, counterChanges} from "./inventory-core";

const DIRECTORY_DATABASE = "zebron-pos";

/** An organization's data home, opened because Assets & Inventory is on. */
export interface Home {
  organizationId: string;
  db: Firestore;
  tenant: DocumentReference;
  organizationName: string;
}

/**
 * An organization's data home and which of its two applications are switched
 * on, and who may use each (its levels, ZEB-PLT-ARC-005 section 4.1). One
 * read: the shared database's tenants/{organizationId}.
 */
export async function dataHome(organizationId: string): Promise<{home: Home; inventory: boolean; pos: boolean; access: Record<"pos" | "assets-inventory", ApplicationAccess>; tillCheckOff: unknown}> {
  const directory = await getFirestore(DIRECTORY_DATABASE).doc(`tenants/${organizationId}`).get();
  const databaseId = directory.get("dataHome");
  const db = getFirestore(isApplicationDatabase("pos", databaseId) ? databaseId : DIRECTORY_DATABASE);
  const levels = (directory.get("access") ?? {}) as Record<string, unknown>;
  return {
    access: {"pos": accessOf("pos", levels["pos"]), "assets-inventory": accessOf("assets-inventory", levels["assets-inventory"])},
    home: {organizationId, db, tenant: db.doc(`tenants/${organizationId}`), organizationName: String(directory.get("name") ?? "")},
    inventory: directory.get("inventory") === true, pos: directory.get("active") === true,
    tillCheckOff: directory.get("tillCheckOff"),
  };
}

/** The data home of an organization that has Assets & Inventory switched on, or null. */
export async function inventoryHome(organizationId: string): Promise<Home | null> {
  const {home, inventory} = await dataHome(organizationId);
  return inventory ? home : null;
}

/** Who acts, as written on every record. */
export interface Actor { uid: string; name: string }

export const keyOf = {
  ci: (id: string) => `ci_${id}`,
  person: (id: string) => `emp_${id}`,
  team: (id: string) => `team_${id}`,
  project: (id: string) => `prj_${id}`,
  location: (id: string) => `loc_${id}`,
};

/**
 * The writes of one transaction, collected so each document is written once
 * (Firestore charges per write). Every read must come before flush().
 */
export class Writes {
  private readonly patches = new Map<string, {ref: DocumentReference; data: Data; increments: Record<string, number>}>();
  private readonly creates: {ref: DocumentReference; data: Data; merge: boolean}[] = [];

  constructor(private readonly home: Home, private readonly actor: Actor) {}

  private entry(ref: DocumentReference) {
    let entry = this.patches.get(ref.path);
    if (!entry) this.patches.set(ref.path, entry = {ref, data: {}, increments: {}});
    return entry;
  }

  patch(ref: DocumentReference, data: Data): void {
    Object.assign(this.entry(ref).data, data);
  }

  increment(ref: DocumentReference, field: string, by: number): void {
    if (!by) return;
    const {increments} = this.entry(ref);
    increments[field] = (increments[field] ?? 0) + by;
  }

  set(ref: DocumentReference, data: Data, merge = false): void {
    this.creates.push({ref, data, merge});
  }

  /** One line of an item's history. `personal` lines (they name a person) are for managers only. */
  event(ciId: string, type: string, data: Data = {}, id?: string): void {
    const events = this.home.tenant.collection("cis").doc(ciId).collection("events");
    this.set(id ? events.doc(id) : events.doc(), {
      type, from: "", to: "", note: "", photoPath: "", cost: null, personal: false,
      ...data,
      by: this.actor.uid, byName: this.actor.name, at: FieldValue.serverTimestamp(),
    });
  }

  /** The counters on both ends of a link: items and locations have them, people and teams do not. */
  private count(plan: Pick<LinkPlan, "from" | "to" | "type">, impact: RelationshipType["impact"], sign: 1 | -1, skipFrom = false): void {
    const changes = counterChanges(impact, sign);
    for (const [end, change] of [[plan.from, changes.from], [plan.to, changes.to]] as const) {
      const ref = this.endRef(end);
      if (!ref || (skipFrom && end === plan.from)) continue;
      for (const [field, by] of Object.entries(change)) this.increment(ref, `rel.${field}`, by);
    }
    if (plan.type === "licensed_to" && plan.from.kind === "licence") {
      const ref = this.endRef(plan.from);
      if (ref) this.increment(ref, "seatsUsed", sign);
    }
  }

  private endRef(end: End): DocumentReference | null {
    if (end.key.startsWith("ci_")) return this.home.tenant.collection("cis").doc(end.id);
    if (end.key.startsWith("loc_")) return this.home.tenant.collection("stores").doc(end.id);
    return null;
  }

  private log(relId: string, action: string, plan: Pick<LinkPlan, "from" | "to" | "type" | "personal">, note: string): void {
    this.set(this.home.tenant.collection("relationshipLog").doc(), {
      keys: [plan.from.key, plan.to.key], relId, action, type: plan.type,
      fromName: plan.from.name, toName: plan.to.name, note, personal: plan.personal,
      by: this.actor.uid, byName: this.actor.name, at: FieldValue.serverTimestamp(),
    });
  }

  /**
   * Adds a link, or adds a period to one that ended.
   *
   * @param {LinkPlan} plan The link.
   * @param {Data | undefined} existing The relationship document now.
   * @param {string} impact The type's impact direction.
   * @param {object} options Note, start date, loop mark; quiet: no log line (the item's own history has it); uncountedFrom: a new item, written with its counter.
   */
  link(plan: LinkPlan, existing: Data | undefined, impact: RelationshipType["impact"], options: {note?: string; startDate?: string; loop?: boolean; quiet?: boolean; uncountedFrom?: boolean} = {}): void {
    if (existing?.active === true) throw new InventoryError("ZINV-REL-001", "This link already exists.", "already-exists");
    const periods = Array.isArray(existing?.periods) ? existing.periods as Data[] : [];
    const start = options.startDate || today();
    const end = ({key, kind, id, name}: End) => ({kind: key.startsWith("ci_") ? "ci" : kind, id, name, class: key.startsWith("ci_") ? kind : ""});
    this.set(this.home.tenant.collection("relationships").doc(plan.id), {
      fromKey: plan.from.key, toKey: plan.to.key, from: end(plan.from), to: end(plan.to),
      type: plan.type, active: true, startDate: start, endDate: "", note: options.note ?? "",
      loop: options.loop === true, personal: plan.personal,
      periods: [...periods, {start, end: "", addedBy: this.actor.name, endedBy: ""}].slice(-50),
      createdBy: this.actor.uid, createdByName: this.actor.name, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    this.count(plan, impact, 1, options.uncountedFrom);
    if (!options.quiet) this.log(plan.id, "linked", plan, options.note ?? "");
  }

  /** Ends a link: it stays, with its dates. */
  unlink(relId: string, existing: Data | undefined, impact: RelationshipType["impact"], options: {note?: string; quiet?: boolean} = {}): void {
    if (existing?.active !== true) return;
    const plan = storedPlan(relId, existing);
    const periods = (Array.isArray(existing.periods) ? existing.periods as Data[] : []).map((period, index, all) =>
      (index === all.length - 1 ? {...period, end: today(), endedBy: this.actor.name} : period));
    this.patch(this.home.tenant.collection("relationships").doc(relId), {
      active: false, endDate: today(), periods, updatedAt: FieldValue.serverTimestamp(),
    });
    this.count(plan, impact, -1);
    if (!options.quiet) this.log(relId, "ended", plan, options.note ?? "");
  }

  noteChanged(relId: string, existing: Data, note: string): void {
    this.patch(this.home.tenant.collection("relationships").doc(relId), {note, updatedAt: FieldValue.serverTimestamp()});
    this.log(relId, "edited", storedPlan(relId, existing), note);
  }

  flush(transaction: Transaction): void {
    for (const {ref, data, merge} of this.creates) transaction.set(ref, data, {merge});
    for (const {ref, data, increments} of this.patches.values()) {
      const counters = Object.fromEntries(Object.entries(increments).filter(([, by]) => by).map(([field, by]) => [field, FieldValue.increment(by)]));
      const all = {...data, ...counters};
      if (Object.keys(all).length) transaction.update(ref, all);
    }
  }
}

function storedPlan(relId: string, data: Data): LinkPlan {
  const end = (key: unknown, value: unknown): End => {
    const side = (value ?? {}) as Data;
    const isCi = String(key).startsWith("ci_");
    return {key: String(key), id: String(side.id ?? ""), name: String(side.name ?? ""), kind: String(isCi ? side.class : side.kind)};
  };
  return {id: relId, from: end(data.fromKey, data.from), to: end(data.toKey, data.to), type: String(data.type), personal: data.personal === true};
}

/** Today in Cameroon (the application's home market), YYYY-MM-DD. */
export function today(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {timeZone: "Africa/Douala"}).format(now);
}

export const millis = (value: unknown): number | null => (value instanceof Timestamp ? value.toMillis() : null);
