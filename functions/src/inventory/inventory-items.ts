/* eslint-disable max-len */
/** New items of the register, with their tags, history and place: added by hand, imported, or received with an order. */
import {DocumentReference, FieldValue, Transaction} from "firebase-admin/firestore";
import {Context, ID} from "./inventory-context";
import {
  CiClass, DEFAULT_RELATIONSHIP_TYPES, Data, InventoryError, ItemType, checkCi, cleanTag, formatTag, planLink, searchTerms, takeTags, validTag,
} from "./inventory-core";
import {planService} from "./care-core";
import {Home, Writes, keyOf, today} from "./inventory-store";

export const ciRef = (home: Home, ciId: string): DocumentReference => home.tenant.collection("cis").doc(ciId);

export async function typeOf(home: Home, typeId: unknown): Promise<ItemType & {id: string}> {
  const type = typeof typeId === "string" && ID.test(typeId) ? await home.tenant.collection("types").doc(typeId).get() : null;
  if (!type?.exists) throw new InventoryError("ZINV-AST-003", "Choose the type of item.", "invalid-argument");
  return {id: type.id, ...type.data() as ItemType};
}

export interface NewCi {
  ciId: string; type: ItemType & {id: string}; fields: Data; store: {id: string; name: string} | null; tag: string; itemId: string; status: string;
  /** The order it came with: kept on the item and in its history. */
  order?: {poId: string; poNumber: string; supplierId: string};
}

export const needsPlace = (ciClass: CiClass) => ciClass === "equipment" || ciClass === "network";

export function newCi(ciId: string, type: ItemType & {id: string}, input: Data, currency: string, store: NewCi["store"]): NewCi {
  const fields = planService(checkCi(input, type, currency), today(), today());
  if (type.class === "equipment" && !store) throw new InventoryError("ZINV-AST-006", "Choose a location.", "invalid-argument");
  const tag = cleanTag(input.tag);
  if (tag && !validTag(tag)) throw new InventoryError("ZINV-TAG-006", "The tag “{tag}” cannot be used: 3 to 32 letters, digits, dashes or dots.", "invalid-argument", {tag});
  return {
    ciId, type, fields, store: needsPlace(type.class) ? store : null, tag,
    itemId: typeof input.itemId === "string" && ID.test(input.itemId) ? input.itemId : "",
    status: type.class === "equipment" ? "in_stock" : input.status === "planned" && ["software", "service", "network"].includes(type.class) ? "planned" : "active",
  };
}

export interface ItemsPlan {
  added: {ciId: string; tag: string}[];
  /** Items left out because the tag chosen for them is already used. */
  taken: NewCi[];
  write: (writes: Writes) => void;
}

/**
 * Reads what new items need inside a transaction (their tag numbers), and
 * returns how to write them with their tags, history and place: in one
 * transaction a tag number is never lost or used twice. Items whose chosen
 * tag is taken are left out and reported; items that exist already are not
 * written again.
 */
export async function planItems(transaction: Transaction, context: Context, prefix: string, items: NewCi[], how: "created" | "imported" | "received"): Promise<ItemsPlan> {
  const {home, caller} = context;
  const tagRef = (tag: string) => home.tenant.collection("tags").doc(tag);
  if (!items.length) return {added: [], taken: [], write: () => undefined};
  const existing = await transaction.getAll(...items.map((item) => ciRef(home, item.ciId)));
  const added = existing.filter((item) => item.exists).map((item) => ({ciId: item.id, tag: String(item.get("tag") ?? "")}));
  let fresh = items.filter((_, index) => !existing[index].exists);

  // Tags people chose (stickers already on the items).
  const chosen = fresh.filter((item) => item.tag);
  const used = new Set<string>();
  if (chosen.length) {
    const documents = await transaction.getAll(...chosen.map((item) => tagRef(item.tag)));
    documents.filter((item) => item.exists).forEach((item) => used.add(item.id));
  }
  const taken: NewCi[] = [];
  fresh = fresh.filter((item) => {
    if (!item.tag) return true;
    if (used.has(item.tag)) {
      taken.push(item);
      return false;
    }
    used.add(item.tag);
    return true;
  });

  // The next numbers of each series.
  const series = new Map<string, NewCi[]>();
  for (const item of fresh) {
    if (!item.tag && item.type.class === "equipment") series.set(item.type.tagPrefix, [...series.get(item.type.tagPrefix) ?? [], item]);
  }
  const tagOf = new Map(fresh.map((item) => [item.ciId, item.tag]));
  const counters: {ref: DocumentReference; next: number}[] = [];
  for (const [typePrefix, list] of series) {
    const ref = home.tenant.collection("counters").doc(`tag_${typePrefix}`);
    const counter = await transaction.get(ref);
    const result = await takeTags(Number(counter.get("next") ?? 1), list.length, (number) => formatTag(prefix, typePrefix, number), async (tags) => {
      const documents = await transaction.getAll(...tags.map(tagRef));
      return new Set([...documents.filter((item) => item.exists).map((item) => item.id), ...tags.filter((tag) => used.has(tag))]);
    });
    list.forEach((item, index) => tagOf.set(item.ciId, result.tags[index]));
    counters.push({ref, next: result.next});
  }

  for (const item of fresh) added.push({ciId: item.ciId, tag: tagOf.get(item.ciId) ?? ""});

  const write = (writes: Writes): void => {
    for (const {ref, next} of counters) writes.set(ref, {next}, true);
    for (const item of fresh) {
      const tag = tagOf.get(item.ciId) ?? "";
      const {fields, type, store} = item;
      writes.set(ciRef(home, item.ciId), {
        ...fields, class: type.class, typeId: type.id, typeName: type.name, itemId: item.itemId, tag, status: item.status,
        storeId: store?.id ?? "", storeName: store?.name ?? "", assignee: null, personal: false, repair: null, ...item.order,
        search: searchTerms(String(fields.name), tag, String(fields.serial ?? ""), String(fields.vendor ?? ""), String(fields.provider ?? "")),
        rel: {up: store ? 1 : 0, down: 0, dependents: 0}, ...(type.class === "licence" ? {seatsUsed: 0} : {}),
        lastSeen: store && type.class === "equipment" ? {at: FieldValue.serverTimestamp(), by: caller.uid, byName: caller.name, storeId: store.id, storeName: store.name, action: "created"} : null,
        createdBy: caller.uid, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
      });
      if (tag) writes.set(tagRef(tag), {ciId: item.ciId, createdAt: FieldValue.serverTimestamp(), createdBy: caller.uid, printCount: 0, replacedCount: 0});
      writes.event(item.ciId, how, {to: store?.name ?? "", ...(item.order ? {from: String(fields.supplier ?? ""), note: item.order.poNumber} : {})});
      if (store) {
        // The item's own counter is already in rel above.
        const name = tag ? `${fields.name} (${tag})` : String(fields.name);
        const plan = planLink({key: keyOf.ci(item.ciId), kind: type.class, id: item.ciId, name}, {key: keyOf.location(store.id), kind: "location", id: store.id, name: store.name}, DEFAULT_RELATIONSHIP_TYPES.find((entry) => entry.id === "located_at"));
        writes.link(plan, undefined, "none", {quiet: true, uncountedFrom: true});
      }
    }
  };
  return {added, taken, write};
}

/** Adds items in a transaction of their own. Sending the same items again changes nothing. */
export async function addItems(context: Context, prefix: string, items: NewCi[], how: "created" | "imported"): Promise<Pick<ItemsPlan, "added" | "taken">> {
  return context.home.db.runTransaction(async (transaction) => {
    const {added, taken, write} = await planItems(transaction, context, prefix, items, how);
    const writes = new Writes(context.home, context.caller);
    write(writes);
    writes.flush(transaction);
    return {added, taken};
  });
}
