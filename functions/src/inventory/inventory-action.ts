/* eslint-disable max-len */
/**
 * inventoryAction (ZEB-INV-ARC-001, phase 1): every change in Zebron Assets &
 * Inventory. Browsers read the organization's data home directly (rules in the
 * zebron-pos repository) and never write there.
 *
 *   setup, saveSettings, saveType, saveRelationshipTypes, saveLocation   administrators
 *   saveItem (catalogue), createCi, updateCi, importCis, people          managers
 *   move: assign, return, check_in, repair_out, repair_in                managers
 *         retire, dispose, lose, find                                    administrators
 *   relocate, print (replace: managers), link, unlink, linkNote          staff (links to people: managers)
 *   setStatus (software, licences, services, networks, contracts)        managers
 *   confirm                                                              the person who has the item
 *   tickets (support tickets linked to an item, ticket-links.ts)         staff
 *
 * Each call costs 4 reads to check who calls (sign-in role, organization
 * switch) plus what the action needs; no emails or SMS are ever sent.
 */
import "../firebase-admin";

import {getAuth} from "firebase-admin/auth";
import {DocumentReference, FieldPath, FieldValue, Transaction, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";
import {ORGANIZATION_ROLE_RANK, loadOrganizationCaller} from "../organization-caller";
import {
  ACTION_TYPES, CURRENCIES, CiClass, DEFAULT_RELATIONSHIP_TYPES, DEFAULT_TYPES, Data, End, FINAL_STATUSES, InventoryError, ItemType,
  MAX_TYPES, PHOTO_MAX_BYTES, RANK, RelationshipType, ReturnLine, ReturnSeat, checkCi, checkManualStatus, checkPrefix, checkRelationshipTypes, checkType,
  cleanDate, cleanNote, cleanNumber, cleanTag, cleanText, findLoop, formatTag, markReturned, nextStatus, photoType, planLink, refuseRank, returnStatus,
  searchTerms, sortName, takeTags, validTag,
} from "./inventory-core";
import {Context, ID, asHttpsError, audit, id, need, newId, notFound, settingsOf, storeOf} from "./inventory-context";
import {COUNT_ACTIONS} from "./inventory-counts";
import {DAILY_ACTIONS} from "./inventory-daily";
import {POS_ACTIONS, STOCK_ACTIONS} from "./inventory-stock";
import {Home, Writes, dataHome, keyOf} from "./inventory-store";
import {notifyPeople, organizationLanguage} from "./inventory-notify";
import {countRepair, ticketOfItem, ticketsOfItem} from "./ticket-links";

const LOCATION_KINDS = ["store", "warehouse", "office", "site", "vehicle"];
const MAX_IMPORT_ROWS = 50;
const MAX_SERIALS = 50;
const MAX_LABELS = 500;
/** Print layouts (label-drawing.ts): A4 sheet, receipt paper, label roll. */
const LAYOUTS = ["a4-3x8", "receipt-80", "thermal-50x25"];
const layoutOf = (value: unknown): string => LAYOUTS.find((layout) => layout === value) ?? LAYOUTS[0];

const ciRef = (home: Home, ciId: string) => home.tenant.collection("cis").doc(ciId);
const relRef = (home: Home, relId: string) => home.tenant.collection("relationships").doc(relId);

// ------------------------------------------------------------ what the actions read

async function relationshipTypes(home: Home): Promise<RelationshipType[]> {
  const saved = (await home.tenant.collection("settings").doc("relationshipTypes").get()).get("types");
  return Array.isArray(saved) ? saved as RelationshipType[] : DEFAULT_RELATIONSHIP_TYPES;
}

const impactOf = (types: RelationshipType[], typeId: unknown) => types.find((type) => type.id === typeId)?.impact ?? "none";
/** Assignment and place never change their impact, so their actions need no settings read. */
const fixedImpact = (typeId: string) => impactOf(DEFAULT_RELATIONSHIP_TYPES, typeId);

async function typeOf(home: Home, typeId: unknown): Promise<ItemType & {id: string}> {
  const type = typeof typeId === "string" && ID.test(typeId) ? await home.tenant.collection("types").doc(typeId).get() : null;
  if (!type?.exists) throw new InventoryError("ZINV-AST-003", "Choose the type of item.", "invalid-argument");
  return {id: type.id, ...type.data() as ItemType};
}

const ciEnd = (ciId: string, data: Data): End => ({key: keyOf.ci(ciId), kind: String(data.class), id: ciId, name: ciName(data)});
const ciName = (data: Data): string => (data.tag ? `${data.name} (${data.tag})` : String(data.name));

/** The person, team, project or location something is linked or given to. */
async function targetEnd(home: Home, target: unknown): Promise<End & {userId: string | null}> {
  const data = (target ?? {}) as Data;
  const targetId = typeof data.id === "string" && ID.test(data.id) ? data.id : "";
  if (data.kind === "person" && targetId) {
    const employee = (await getFirestore().doc(`organizations/${home.organizationId}/employees/${targetId}`).get()).data();
    if (!employee) throw new InventoryError("ZINV-AST-007", "This employee record no longer exists.", "not-found");
    return {key: keyOf.person(targetId), kind: "person", id: targetId, name: String(employee.name ?? ""), userId: await accountOf(home.organizationId, employee)};
  }
  if (data.kind === "location") {
    const store = await storeOf(home, targetId);
    return {key: keyOf.location(store.id), kind: "location", id: store.id, name: store.name, userId: null};
  }
  if ((data.kind === "team" || data.kind === "project") && targetId) {
    const settings = await settingsOf(home);
    const list = (data.kind === "team" ? settings.teams : settings.projects) as {id: string; name: string}[] | undefined;
    const found = list?.find((item) => item.id === targetId);
    if (found) return {key: keyOf[data.kind](found.id), kind: data.kind, id: found.id, name: found.name, userId: null};
  }
  throw new InventoryError("ZINV-AST-007", "Choose who or what to give it to.", "invalid-argument");
}

/**
 * The employee's Zebron account: the one linked to the record, else the
 * account with the record's email when that email is verified and the account
 * is an active member of the organization.
 */
async function accountOf(organizationId: string, employee: Data): Promise<string | null> {
  if (typeof employee.userId === "string" && employee.userId) return employee.userId;
  const email = typeof employee.email === "string" ? employee.email.trim() : "";
  if (!email) return null;
  const user = await getAuth().getUserByEmail(email).catch(() => null);
  if (!user?.emailVerified) return null;
  const membership = await getFirestore().doc(`organizationMemberships/${user.uid}_${organizationId}`).get();
  return membership.get("active") === true ? user.uid : null;
}

// ------------------------------------------------------------ condition photos

/**
 * Keeps a condition photo (a data URL made small in the browser) in Storage:
 * organizations/{org}/inventory/{item}/{person's account or "none"}/{event}.
 * storage.rules lets managers and that person open it.
 */
async function keepPhoto(context: Context, ciId: string, person: string | null, eventId: string, photo: unknown): Promise<string> {
  if (photo === undefined || photo === null || photo === "") return "";
  const refusal = new InventoryError("ZINV-AST-002", "The photo could not be saved. Use a JPEG, PNG or WebP picture of at most 1 MB.", "invalid-argument");
  const match = typeof photo === "string" ? /^data:image\/[a-z]+;base64,([A-Za-z0-9+/=]+)$/.exec(photo) : null;
  if (!match || match[1].length > PHOTO_MAX_BYTES * 1.4) throw refusal;
  const bytes = Buffer.from(match[1], "base64");
  const contentType = photoType(bytes);
  if (!contentType || bytes.length > PHOTO_MAX_BYTES) throw refusal;
  const path = `organizations/${context.home.organizationId}/inventory/${ciId}/${person ?? "none"}/${eventId}.${contentType.split("/")[1]}`;
  try {
    await getStorage().bucket().file(path).save(bytes, {contentType, resumable: false, metadata: {cacheControl: "private, max-age=3600"}});
  } catch {
    throw refusal;
  }
  return path;
}

/** Runs the change; a photo kept for it is removed again when it is refused. */
async function withPhoto<T>(path: string, change: () => Promise<T>): Promise<T> {
  try {
    return await change();
  } catch (error) {
    if (path) await getStorage().bucket().file(path).delete({ignoreNotFound: true}).catch(() => undefined);
    throw error;
  }
}

// ------------------------------------------------------------ set up and rules

async function setup(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  const {home, caller} = context;
  const tagPrefix = checkPrefix(data.tagPrefix);
  const currency = CURRENCIES.includes(data.currency as never) ? data.currency : "XAF";
  const settingsRef = home.tenant.collection("settings").doc("inventory");
  const locationName = cleanText(data.locationName, 80);
  await home.db.runTransaction(async (transaction) => {
    if ((await transaction.get(settingsRef)).exists) return;
    transaction.set(settingsRef, {
      tagPrefix, currency, teams: [], projects: [], label: {layout: "a4-3x8", name: true, serial: true, logo: false, barcode: true},
      createdBy: caller.uid, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    for (const {id: typeId, ...type} of DEFAULT_TYPES) {
      transaction.set(home.tenant.collection("types").doc(typeId), {...type, updatedAt: FieldValue.serverTimestamp()});
    }
    if (locationName) {
      transaction.set(home.tenant.collection("stores").doc(newId()), {
        name: locationName, kind: LOCATION_KINDS.includes(String(data.locationKind)) ? data.locationKind : "office", address: "",
        createdBy: caller.uid, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
      });
    }
  });
  await audit(context, "created", "settings", "inventory", "Assets & Inventory", `Assets & Inventory set up (tags ${tagPrefix}-…, ${currency})`);
  return {ok: true};
}

/** A named list (teams, projects): entries keep their ID; new ones get one. */
function namedList(value: unknown): {id: string; name: string}[] {
  return (Array.isArray(value) ? value as Data[] : []).slice(0, 50)
    .map((item) => ({id: typeof item?.id === "string" && ID.test(item.id) ? item.id : newId(), name: cleanText(item?.name, 80)}))
    .filter((item) => item.name);
}

async function saveSettings(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  const label = (data.label ?? {}) as Data;
  const settings = {
    tagPrefix: checkPrefix(data.tagPrefix),
    currency: CURRENCIES.includes(data.currency as never) ? data.currency : "XAF",
    teams: namedList(data.teams),
    projects: namedList(data.projects),
    label: {
      layout: layoutOf(label.layout),
      name: label.name !== false, serial: label.serial !== false, logo: label.logo === true, barcode: label.barcode !== false,
    },
    updatedAt: FieldValue.serverTimestamp(),
  };
  await settingsOf(context.home);
  await context.home.tenant.collection("settings").doc("inventory").update(settings);
  await audit(context, "updated", "settings", "inventory", "Assets & Inventory", "Assets & Inventory settings changed (tags, currency, teams, projects, labels)");
  return {ok: true};
}

async function saveType(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  const type = checkType(data.type);
  const types = context.home.tenant.collection("types");
  const all = await types.get();
  const typeId = typeof data.typeId === "string" && data.typeId ? id(data.typeId) : newId();
  const before = all.docs.find((item) => item.id === typeId);
  if (data.typeId && !before) throw notFound();
  if (before && before.get("class") !== type.class) throw new InventoryError("ZINV-AST-003", "The kind of an existing type cannot change. Add a new type instead.", "invalid-argument");
  if (!before && all.size >= MAX_TYPES) throw new InventoryError("ZINV-AST-003", "At most {max} item types.", "invalid-argument", {max: MAX_TYPES});
  if (type.tagPrefix && all.docs.some((item) => item.id !== typeId && item.get("tagPrefix") === type.tagPrefix)) {
    throw new InventoryError("ZINV-TAG-006", "Another type already uses the tag letters {letters}.", "already-exists", {letters: type.tagPrefix});
  }
  await types.doc(typeId).set({...type, updatedAt: FieldValue.serverTimestamp()});
  await audit(context, before ? "updated" : "created", "type", typeId, type.name.en, `Item type ${before ? "changed" : "added"}: ${type.name.en}`);
  return {typeId};
}

async function saveRelationshipTypes(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  const types = checkRelationshipTypes(data.types);
  const before = await relationshipTypes(context.home);
  await context.home.tenant.collection("settings").doc("relationshipTypes").set({types, updatedAt: FieldValue.serverTimestamp()});
  await audit(context, "updated", "settings", "relationshipTypes", "Relationship types", "Relationship types changed");
  for (const type of new Set([...before, ...types].map((item) => item.id))) {
    await countDependentsAgain(context.home, type, impactOf(before, type), impactOf(types, type));
  }
  return {types};
}

/**
 * "Needed by" follows the impact of a type, and the warning before a repair
 * follows "Needed by": when an administrator changes what a failure affects,
 * the links already made count the new way.
 */
async function countDependentsAgain(home: Home, typeId: string, from: RelationshipType["impact"], to: RelationshipType["impact"]): Promise<void> {
  if (from === to) return;
  const links = await home.tenant.collection("relationships").where("type", "==", typeId).where("active", "==", true).select("fromKey", "toKey").get();
  const changes = new Map<string, number>();
  for (const item of links.docs) {
    for (const [impact, by] of [[from, -1], [to, 1]] as const) {
      // The end that others need: the far end when "from" is affected, and the other way round.
      const key = impact === "none" ? "" : String(item.get(impact === "from" ? "toKey" : "fromKey"));
      if (key.startsWith("ci_")) changes.set(key.slice(3), (changes.get(key.slice(3)) ?? 0) + by);
    }
  }
  const writer = home.db.bulkWriter();
  for (const [ciId, by] of changes) {
    if (by) void writer.update(ciRef(home, ciId), {"rel.dependents": FieldValue.increment(by)}).catch(() => undefined);
  }
  await writer.close();
}

async function saveLocation(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  const name = cleanText(data.name, 80);
  if (!name) throw new InventoryError("ZINV-AST-003", "Give the location a name.", "invalid-argument");
  const stores = context.home.tenant.collection("stores");
  const values: Data = {
    name, kind: LOCATION_KINDS.includes(String(data.kind)) ? data.kind : "office", address: cleanText(data.address, 200), updatedAt: FieldValue.serverTimestamp(),
  };
  let storeId = typeof data.storeId === "string" ? data.storeId : "";
  if (storeId) {
    await storeOf(context.home, storeId);
    await stores.doc(storeId).update(values);
  } else {
    storeId = newId();
    await stores.doc(storeId).set({...values, createdBy: context.caller.uid, createdAt: FieldValue.serverTimestamp()});
  }
  await audit(context, data.storeId ? "updated" : "created", "location", storeId, name, `Location ${data.storeId ? "changed" : "added"}: ${name}`);
  return {storeId};
}

/** The catalogue of equipment: a model the organization buys more than once. Stocked items: inventory-stock.ts. */
async function saveItem(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const item = (data.item ?? {}) as Data;
  const name = cleanText(item.name, 120);
  if (name.length < 2) throw new InventoryError("ZINV-AST-003", "Give the item a name.", "invalid-argument");
  const type = await typeOf(context.home, item.typeId);
  const barcodes = [...new Set((Array.isArray(item.barcodes) ? item.barcodes : []).map((code) => cleanText(code, 48)).filter(Boolean))].slice(0, 10);
  const items = context.home.tenant.collection("items");
  if (barcodes.length) {
    const others = await items.where("barcodes", "array-contains-any", barcodes).limit(5).get();
    const other = others.docs.find((document) => document.id !== data.itemId);
    if (other) throw new InventoryError("ZINV-TAG-001", "The barcode is already used by “{name}”.", "already-exists", {name: String(other.get("name"))});
  }
  const values: Data = {
    kind: "ci", name, sortName: sortName(name), typeId: type.id, class: type.class, sku: cleanText(item.sku, 60), barcodes,
    costPrice: cleanNumber(item.costPrice, "Cost", 0, 1e12), currency: CURRENCIES.includes(item.currency as never) ? item.currency : "XAF",
    active: item.active !== false, updatedAt: FieldValue.serverTimestamp(),
  };
  const itemId = typeof data.itemId === "string" && data.itemId ? id(data.itemId) : newId();
  await items.doc(itemId).set(data.itemId ? values : {...values, createdBy: context.caller.uid, createdAt: FieldValue.serverTimestamp()}, {merge: true});
  return {itemId};
}

// ------------------------------------------------------------ adding items

interface NewCi {
  ciId: string; type: ItemType & {id: string}; fields: Data; store: {id: string; name: string} | null; tag: string; itemId: string; status: string;
}

const needsPlace = (ciClass: CiClass) => ciClass === "equipment" || ciClass === "network";

function newCi(ciId: string, type: ItemType & {id: string}, input: Data, currency: string, store: NewCi["store"]): NewCi {
  const fields = checkCi(input, type, currency);
  if (type.class === "equipment" && !store) throw new InventoryError("ZINV-AST-006", "Choose a location.", "invalid-argument");
  const tag = cleanTag(input.tag);
  if (tag && !validTag(tag)) throw new InventoryError("ZINV-TAG-006", "The tag “{tag}” cannot be used: 3 to 32 letters, digits, dashes or dots.", "invalid-argument", {tag});
  return {
    ciId, type, fields, store: needsPlace(type.class) ? store : null, tag,
    itemId: typeof input.itemId === "string" && ID.test(input.itemId) ? input.itemId : "",
    status: type.class === "equipment" ? "in_stock" : input.status === "planned" && ["software", "service", "network"].includes(type.class) ? "planned" : "active",
  };
}

/**
 * Writes new items with their tags, history and place in one transaction, so
 * a tag number is never lost or used twice. Items whose chosen tag is taken
 * are left out and reported. Sending the same items again changes nothing.
 */
async function addItems(context: Context, prefix: string, items: NewCi[], how: "created" | "imported"): Promise<{added: {ciId: string; tag: string}[]; taken: NewCi[]}> {
  const {home, caller} = context;
  const tagRef = (tag: string) => home.tenant.collection("tags").doc(tag);
  return home.db.runTransaction(async (transaction) => {
    const writes = new Writes(home, caller);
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

    for (const {ref, next} of counters) writes.set(ref, {next}, true);
    for (const item of fresh) {
      const tag = tagOf.get(item.ciId) ?? "";
      const {fields, type, store} = item;
      writes.set(ciRef(home, item.ciId), {
        ...fields, class: type.class, typeId: type.id, typeName: type.name, itemId: item.itemId, tag, status: item.status,
        storeId: store?.id ?? "", storeName: store?.name ?? "", assignee: null, personal: false, repair: null,
        search: searchTerms(String(fields.name), tag, String(fields.serial ?? ""), String(fields.vendor ?? ""), String(fields.provider ?? "")),
        rel: {up: store ? 1 : 0, down: 0, dependents: 0}, ...(type.class === "licence" ? {seatsUsed: 0} : {}),
        lastSeen: store && type.class === "equipment" ? {at: FieldValue.serverTimestamp(), by: caller.uid, byName: caller.name, storeId: store.id, storeName: store.name, action: "created"} : null,
        createdBy: caller.uid, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
      });
      if (tag) writes.set(tagRef(tag), {ciId: item.ciId, createdAt: FieldValue.serverTimestamp(), createdBy: caller.uid, printCount: 0, replacedCount: 0});
      writes.event(item.ciId, how, {to: store?.name ?? ""});
      if (store) {
        // The item's own counter is already in rel above.
        const name = tag ? `${fields.name} (${tag})` : String(fields.name);
        const plan = planLink({key: keyOf.ci(item.ciId), kind: type.class, id: item.ciId, name}, {key: keyOf.location(store.id), kind: "location", id: store.id, name: store.name}, DEFAULT_RELATIONSHIP_TYPES.find((entry) => entry.id === "located_at"));
        writes.link(plan, undefined, "none", {quiet: true, uncountedFrom: true});
      }
      added.push({ciId: item.ciId, tag});
    }
    writes.flush(transaction);
    return {added, taken};
  });
}

async function createCi(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const input = (data.ci ?? {}) as Data;
  const baseId = id(data.requestId);
  const [settings, type] = await Promise.all([settingsOf(context.home), typeOf(context.home, input.typeId)]);
  if (!type.active) throw new InventoryError("ZINV-AST-003", "This item type is switched off.", "invalid-argument");
  const store = input.storeId && needsPlace(type.class) ? await storeOf(context.home, input.storeId) : null;
  const serials = type.class === "equipment" && Array.isArray(data.serials) ? data.serials.map((serial) => cleanText(serial, 80)) : [];
  if (serials.length > MAX_SERIALS) throw new InventoryError("ZINV-AST-003", "Add at most {max} at a time.", "invalid-argument", {max: MAX_SERIALS});
  const currency = String(settings.currency ?? "XAF");
  const items = serials.length > 1 ?
    serials.map((serial, index) => newCi(`${baseId}-${index + 1}`, type, {...input, serial, tag: ""}, currency, store)) :
    [newCi(baseId, type, serials.length ? {...input, serial: serials[0]} : input, currency, store)];
  const {added, taken} = await addItems(context, String(settings.tagPrefix), items, "created");
  if (taken.length) throw new InventoryError("ZINV-TAG-001", "The tag {tag} is already used in this organization. Tags are never reused.", "already-exists", {tag: taken[0].tag});
  return {items: added};
}

async function updateCi(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const ref = ciRef(home, id(data.ciId));
  const before = (await ref.get()).data();
  if (!before) throw notFound();
  const type = await typeOf(home, before.typeId);
  const fields = checkCi(data.ci, type, String(before.currency ?? "XAF"));
  const changed = Object.keys(fields).filter((key) => key !== "sortName" && JSON.stringify(fields[key] ?? null) !== JSON.stringify(before[key] ?? null));
  if (!changed.length) return {ok: true};
  await home.db.runTransaction(async (transaction) => {
    const writes = new Writes(home, caller);
    const fresh = (await transaction.get(ref)).data();
    if (!fresh) throw notFound();
    writes.patch(ref, {
      ...fields, typeName: type.name,
      search: searchTerms(String(fields.name), String(fresh.tag ?? ""), String(fields.serial ?? ""), String(fields.vendor ?? ""), String(fields.provider ?? "")),
      updatedAt: FieldValue.serverTimestamp(),
    });
    writes.event(ref.id, "edited", {note: changed.join(", ")});
    writes.flush(transaction);
  });
  return {ok: true};
}

async function importCis(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home} = context;
  const importId = id(data.importId);
  const rows = Array.isArray(data.rows) ? data.rows as Data[] : [];
  if (!rows.length || rows.length > MAX_IMPORT_ROWS) throw new InventoryError("ZINV-AST-008", "Send 1 to {max} rows at a time.", "invalid-argument", {max: MAX_IMPORT_ROWS});
  const [settings, typeDocs, storeDocs] = await Promise.all([settingsOf(home), home.tenant.collection("types").get(), home.tenant.collection("stores").get()]);
  const types = new Map(typeDocs.docs.map((item) => [item.id, {id: item.id, ...item.data() as ItemType}]));
  const stores = new Map(storeDocs.docs.map((item) => [item.id, {id: item.id, name: String(item.get("name") ?? "")}]));
  const failed: Data[] = [];
  const items: NewCi[] = [];
  const lineOf = new Map<string, number>();
  for (const row of rows) {
    const line = Number(row?.line) || 0;
    try {
      const type = types.get(String(row?.typeId));
      if (!type) throw new InventoryError("ZINV-AST-003", "Choose the type of item.", "invalid-argument");
      const item = newCi(`${importId.slice(0, 100)}-${line}`, type, row, String(settings.currency ?? "XAF"), stores.get(String(row.storeId)) ?? null);
      items.push(item);
      lineOf.set(item.ciId, line);
    } catch (error) {
      if (!(error instanceof InventoryError)) throw error;
      failed.push({line, id: error.id, template: error.template, params: error.params});
    }
  }
  const {added, taken} = items.length ? await addItems(context, String(settings.tagPrefix), items, "imported") : {added: [], taken: []};
  for (const item of taken) {
    failed.push({line: lineOf.get(item.ciId), id: "ZINV-TAG-001", template: "The tag {tag} is already used in this organization. Tags are never reused.", params: {tag: item.tag}});
  }
  if (data.last === true) await audit(context, "imported", "import", importId, "CSV", "Items imported from a CSV file");
  return {added: added.map((item) => ({...item, line: lineOf.get(item.ciId)})), failed};
}

// ------------------------------------------------------------ status moves

/** Ends the item's present place and starts the new one; returns the writes (after all reads). */
async function readPlaceChange(context: Context, writes: Writes, transaction: Transaction, ciId: string, ci: Data, store: {id: string; name: string} | null): Promise<(() => void)> {
  if (!store || store.id === ci.storeId) return () => undefined;
  const {home} = context;
  const type = DEFAULT_RELATIONSHIP_TYPES.find((entry) => entry.id === "located_at");
  const end = ciEnd(ciId, ci);
  const plan = planLink(end, {key: keyOf.location(store.id), kind: "location", id: store.id, name: store.name}, type);
  const oldId = ci.storeId ? `${end.key}~located_at~${keyOf.location(String(ci.storeId))}` : "";
  const [next, old] = await transaction.getAll(relRef(home, plan.id), ...(oldId ? [relRef(home, oldId)] : []));
  return () => {
    if (old) writes.unlink(oldId, old.data(), "none", {quiet: true});
    if (next.data()?.active !== true) writes.link(plan, next.data(), "none", {quiet: true});
    writes.patch(ciRef(home, ciId), {storeId: store.id, storeName: store.name});
  };
}

/** The person was shown what depends on the item, and went on (design 5.7). */
const warned = (data: Data, ci: Data): Data => (data.impactSeen === true && Number((ci.rel as Data | undefined)?.dependents ?? 0) > 0 ? {impactSeen: true} : {});

async function move(context: Context, data: Data): Promise<Data> {
  const {home, caller, rank} = context;
  const kind = String(data.move ?? "");
  const ciId = id(data.ciId);
  const note = cleanNote(data.note);
  const cost = kind === "repair_in" || kind === "dispose" ? cleanNumber(data.cost, "Cost", 0, 1e12) : null;
  if ((kind === "dispose" || kind === "retire" || kind === "lose") && !note) throw new InventoryError("ZINV-AST-003", "Write the reason.", "invalid-argument");
  // Refuse a role that is too low before reading anything else.
  const first = (await ciRef(home, ciId).get()).data();
  if (!first) throw notFound();
  if (first.class !== "equipment") throw new InventoryError("ZINV-AST-001", "This item cannot go to that status from the one it has now. Reload the page and check its status.");
  nextStatus(kind, String(first.status), rank, Boolean(first.assignee));

  const target = kind === "assign" ? await targetEnd(home, data.target) : null;
  const ticket = kind === "repair_out" && data.ticketId ? await ticketOfItem(home.organizationId, data.ticketId, ciId) : null;
  const store = data.storeId ? await storeOf(home, data.storeId) : null;
  if (kind === "return" && !store) throw new InventoryError("ZINV-AST-006", "Choose a location.", "invalid-argument");
  const eventId = newId();
  const holder = target?.userId ?? ((first.assignee as Data | null)?.userId as string | null) ?? null;
  const photoPath = await keepPhoto(context, ciId, holder, eventId, data.photo);

  const result = await withPhoto(photoPath, () => home.db.runTransaction(async (transaction) => {
    // A new set of writes for every try: a transaction can run again.
    const writes = new Writes(home, caller);
    const ref = ciRef(home, ciId);
    const ci = (await transaction.get(ref)).data();
    if (!ci) throw notFound();
    const assignee = ci.assignee as Data | null;
    const status = nextStatus(kind, String(ci.status), rank, Boolean(assignee));
    const end = ciEnd(ciId, ci);
    const ends = kind === "return" || FINAL_STATUSES.includes(status);

    // Reads.
    const oldLinkId = ends && assignee ? `${end.key}~assigned_to~${assignee.key}` : "";
    const plan = target ? planLink(end, target, DEFAULT_RELATIONSHIP_TYPES.find((entry) => entry.id === "assigned_to")) : null;
    const oldLink = oldLinkId ? await transaction.get(relRef(home, oldLinkId)) : null;
    const newLink = plan ? await transaction.get(relRef(home, plan.id)) : null;
    const employeeId = ends && String(assignee?.key ?? "").startsWith("emp_") ? String(assignee?.key).slice(4) : "";
    const returnsRef = employeeId ? home.tenant.collection("returns").doc(employeeId) : null;
    const returns = returnsRef ? await transaction.get(returnsRef) : null;
    const place = await readPlaceChange(context, writes, transaction, ciId, ci, store);

    // Writes.
    place();
    const patch: Data = {status, updatedAt: FieldValue.serverTimestamp()};
    if (!FINAL_STATUSES.includes(status)) {
      patch.lastSeen = {
        at: FieldValue.serverTimestamp(), by: caller.uid, byName: caller.name, action: kind,
        storeId: store?.id ?? ci.storeId, storeName: store?.name ?? ci.storeName,
      };
    }
    const personal = target?.kind === "person" || (ci.personal === true && (ends || kind.startsWith("repair")));
    let from = "";
    let to = "";
    if (target && plan) {
      const dueDate = data.returnDue ? cleanDate(data.returnDue, "Return due") : "";
      patch.assignee = {key: target.key, kind: target.kind, name: target.name, userId: target.userId, since: FieldValue.serverTimestamp(), photoPath, confirmedAt: null, confirmedBy: ""};
      patch.personal = target.kind === "person";
      patch.returnDue = dueDate || (target.kind === "person" ? "employment_end" : "");
      writes.link(plan, newLink?.data(), fixedImpact("assigned_to"), {note});
      to = target.name;
    }
    if (ends) {
      from = String(assignee?.name ?? "");
      to = store?.name ?? "";
      if (oldLinkId) writes.unlink(oldLinkId, oldLink?.data(), fixedImpact("assigned_to"), {note});
      Object.assign(patch, {assignee: null, personal: false, returnDue: "", repair: null});
      if (returnsRef && returns?.get("status") === "open") {
        const marked = markReturned((returns.get("assets") ?? []) as ReturnLine[], ciId, Date.now(), status, (returns.get("licences") ?? []) as ReturnSeat[]);
        writes.patch(returnsRef, {assets: marked.lines, status: marked.status, updatedAt: FieldValue.serverTimestamp()});
      }
    }
    if (kind === "repair_out") {
      const supplier = cleanText(data.supplier, 120);
      patch.repair = {supplier, expectedAt: cleanDate(data.expectedAt, "Expected back"), since: FieldValue.serverTimestamp(), ticketId: ticket?.id ?? "", ticketNo: ticket?.number ?? ""};
      if (ticket) patch.tickets = countRepair(ci.tickets as Data | undefined, ticket.id);
      to = supplier;
    }
    if (kind === "repair_in") {
      from = String((ci.repair as Data | null)?.supplier ?? "");
      patch.repair = null;
    }
    writes.patch(ref, patch);
    // The ticket a repair was for, on both of its lines.
    const repair = (kind === "repair_in" ? ci.repair : patch.repair) as Data | null | undefined;
    writes.event(ciId, kind, {
      from, to, note, photoPath, cost, personal, ...warned(data, ci),
      ...(repair?.ticketId ? {ticketId: repair.ticketId, ticketNo: repair.ticketNo} : {}),
    }, eventId);
    writes.flush(transaction);
    return {status, name: ciName(ci)};
  }));

  if (["retire", "dispose", "lose", "find"].includes(kind)) {
    const verb: Record<string, string> = {retire: "retired", dispose: "disposed of", lose: "marked lost", find: "found again"};
    await audit(context, kind, "item", ciId, result.name, `${result.name} ${verb[kind]}${note ? `: ${note}` : ""}`, true);
  }
  if (target?.userId && target.userId !== caller.uid) {
    const french = (await organizationLanguage(home.organizationId)) === "fr";
    await notifyPeople([target.userId], `inventory_assigned_${eventId}`, {
      title: french ? "Un équipement vous a été attribué" : "Equipment was assigned to you",
      body: french ? `${result.name} : confirmez que vous l’avez bien reçu.` : `${result.name}: confirm that you received it.`,
      link: `/partner/org/${home.organizationId}/inventory/mine`,
    });
  }
  return {status: result.status};
}

async function relocate(context: Context, data: Data): Promise<Data> {
  need(context, RANK.staff);
  const {home, caller, rank} = context;
  const ciId = id(data.ciId);
  const store = await storeOf(home, data.storeId);
  await home.db.runTransaction(async (transaction) => {
    const writes = new Writes(home, caller);
    const ci = (await transaction.get(ciRef(home, ciId))).data();
    if (!ci || !needsPlace(ci.class)) throw notFound();
    if (ci.personal === true && rank < RANK.manager) throw new InventoryError("ZINV-ACC-002", "This item is assigned to a person. A manager can open it.", "permission-denied");
    if (FINAL_STATUSES.includes(String(ci.status))) throw new InventoryError("ZINV-AST-001", "This item cannot go to that status from the one it has now. Reload the page and check its status.");
    const place = await readPlaceChange(context, writes, transaction, ciId, ci, store);
    place();
    writes.patch(ciRef(home, ciId), {
      lastSeen: {at: FieldValue.serverTimestamp(), by: caller.uid, byName: caller.name, storeId: store.id, storeName: store.name, action: "moved"},
      updatedAt: FieldValue.serverTimestamp(),
    });
    writes.event(ciId, store.id === ci.storeId ? "seen" : "moved", {from: ci.storeName, to: store.name, note: cleanNote(data.note)});
    writes.flush(transaction);
  });
  return {ok: true};
}

async function setStatus(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller, rank} = context;
  const ref = ciRef(home, id(data.ciId));
  const status = String(data.status ?? "");
  const name = await home.db.runTransaction(async (transaction) => {
    const writes = new Writes(home, caller);
    const ci = (await transaction.get(ref)).data();
    if (!ci) throw notFound();
    checkManualStatus(ci.class, String(ci.status), status, rank);
    writes.patch(ref, {status, updatedAt: FieldValue.serverTimestamp()});
    writes.event(ref.id, "status", {from: ci.status, to: status, note: cleanNote(data.note), ...warned(data, ci)});
    writes.flush(transaction);
    return ciName(ci);
  });
  if (FINAL_STATUSES.includes(status)) await audit(context, status, "item", ref.id, name, `${name}: ${status}`, true);
  return {ok: true};
}

/** "I received it": the person who has the item, or a manager for someone without a Zebron account. */
async function confirm(context: Context, data: Data): Promise<Data> {
  const {home, caller, rank} = context;
  const ref = ciRef(home, id(data.ciId));
  const mayConfirm = (ci: Data | undefined): Data => {
    const assignee = ci?.assignee as Data | null | undefined;
    if (!ci || !assignee || !(assignee.userId === caller.uid || (!assignee.userId && rank >= RANK.manager))) {
      throw new InventoryError("ZINV-AST-009", "Only the person who has this item can confirm it.", "permission-denied");
    }
    return assignee;
  };
  mayConfirm((await ref.get()).data());
  const eventId = newId();
  const photoPath = await keepPhoto(context, ref.id, rank >= RANK.manager ? null : caller.uid, eventId, data.photo);
  return withPhoto(photoPath, () => home.db.runTransaction(async (transaction) => {
    const writes = new Writes(home, caller);
    const ci = (await transaction.get(ref)).data();
    const assignee = mayConfirm(ci);
    if (assignee.confirmedAt) return {ok: true};
    writes.patch(ref, {
      "assignee.confirmedAt": FieldValue.serverTimestamp(), "assignee.confirmedBy": caller.name,
      ...(photoPath ? {"assignee.photoPath": photoPath} : {}),
      "lastSeen": {at: FieldValue.serverTimestamp(), by: caller.uid, byName: caller.name, storeId: ci?.storeId ?? "", storeName: ci?.storeName ?? "", action: "confirm"},
      "updatedAt": FieldValue.serverTimestamp(),
    });
    writes.event(ref.id, "confirm", {to: assignee.name, note: cleanNote(data.note), photoPath, personal: ci?.personal === true}, eventId);
    writes.flush(transaction);
    return {ok: true};
  }));
}

// ------------------------------------------------------------ relationships

async function link(context: Context, data: Data): Promise<Data> {
  need(context, RANK.staff);
  const {home, caller, rank} = context;
  const typeId = String(data.typeId ?? "");
  if (ACTION_TYPES.includes(typeId)) throw new InventoryError("ZINV-REL-004", "Use Assign, Take back or Move for this.", "invalid-argument");
  const target = (data.target ?? {}) as Data;
  const own = await ciRef(home, id(data.ciId)).get();
  const ownData = own.data();
  if (!ownData) throw notFound();
  let other: End;
  if (target.kind === "ci") {
    const document = await ciRef(home, id(target.id)).get();
    const found = document.data();
    if (!found) throw notFound();
    other = ciEnd(document.id, found);
  } else {
    if (target.kind === "person") need(context, RANK.manager);
    const {key, kind, id: endId, name} = await targetEnd(home, target);
    other = {key, kind, id: endId, name};
  }
  if (ownData.personal === true && rank < RANK.manager) throw new InventoryError("ZINV-ACC-002", "This item is assigned to a person. A manager can open it.", "permission-denied");
  const types = await relationshipTypes(home);
  const type = types.find((item) => item.id === typeId);
  const mine = ciEnd(own.id, ownData);
  const plan = data.reverse === true ? planLink(other, mine, type) : planLink(mine, other, type);

  let loop: string[] | null = null;
  if (type?.loopCheck) {
    const checked = new Set(types.filter((item) => item.loopCheck).map((item) => item.id));
    loop = await findLoop(plan.to, plan.from, async (keys) => {
      const found: {fromKey: string; toKey: string; toName: string}[] = [];
      for (let index = 0; index < keys.length; index += 30) {
        const links = await home.tenant.collection("relationships").where("fromKey", "in", keys.slice(index, index + 30)).where("active", "==", true).limit(200).get();
        for (const item of links.docs) {
          if (checked.has(item.get("type"))) found.push({fromKey: item.get("fromKey"), toKey: item.get("toKey"), toName: String(item.get("to")?.name ?? "")});
        }
      }
      return found;
    });
    if (loop && data.confirmLoop !== true) return {loop, id: "ZINV-REL-003"};
  }

  await home.db.runTransaction(async (transaction) => {
    const writes = new Writes(home, caller);
    const existing = (await transaction.get(relRef(home, plan.id))).data();
    writes.link(plan, existing, type?.impact ?? "none", {note: cleanNote(data.note, 300), startDate: cleanDate(data.startDate, "Starts"), loop: Boolean(loop)});
    writes.flush(transaction);
  });
  return {relId: plan.id};
}

async function changeLink(context: Context, data: Data, action: "unlink" | "note"): Promise<Data> {
  need(context, RANK.staff);
  const {home, caller, rank} = context;
  const relId = typeof data.relId === "string" && /^[A-Za-z0-9_~-]{5,400}$/.test(data.relId) ? data.relId : "";
  if (!relId) throw notFound();
  const types = action === "unlink" ? await relationshipTypes(home) : [];
  await home.db.runTransaction(async (transaction) => {
    const writes = new Writes(home, caller);
    const existing = (await transaction.get(relRef(home, relId))).data();
    if (!existing) throw notFound();
    if (existing.personal === true && rank < RANK.manager) throw refuseRank(RANK.manager);
    // A licence seat of somebody who is leaving: their return list says it is free.
    const holder = action === "unlink" && existing.type === "licensed_to" ? /^emp_(.+)$/.exec(String(existing.toKey))?.[1] : undefined;
    const returnsRef = holder ? home.tenant.collection("returns").doc(holder) : null;
    const returns = returnsRef ? await transaction.get(returnsRef) : null;
    if (action === "note") writes.noteChanged(relId, existing, cleanNote(data.note, 300));
    else {
      if (ACTION_TYPES.includes(existing.type)) throw new InventoryError("ZINV-REL-004", "Use Assign, Take back or Move for this.", "invalid-argument");
      writes.unlink(relId, existing, impactOf(types, existing.type), {note: cleanNote(data.note, 300)});
      if (returnsRef && returns?.get("status") === "open") {
        const licences = ((returns.get("licences") ?? []) as ReturnSeat[]).map((seat) => (seat.relId === relId && !seat.freedAt ? {...seat, freedAt: Date.now()} : seat));
        writes.patch(returnsRef, {licences, status: returnStatus((returns.get("assets") ?? []) as ReturnLine[], licences), updatedAt: FieldValue.serverTimestamp()});
      }
    }
    writes.flush(transaction);
  });
  return {ok: true};
}

// ------------------------------------------------------------ labels, people

/** Records a print (the browser makes the labels): one job, and a line on each tag and item. */
async function print(context: Context, data: Data): Promise<Data> {
  need(context, RANK.staff);
  const {home, caller} = context;
  const tags = [...new Set((Array.isArray(data.tags) ? data.tags : []).map(cleanTag))].filter(validTag);
  if (!tags.length || tags.length > MAX_LABELS) throw new InventoryError("ZINV-TAG-005", "Choose 1 to {max} items with a tag.", "invalid-argument", {max: MAX_LABELS});
  const replace = data.reason === "replace";
  if (replace) need(context, RANK.manager);
  const layoutId = layoutOf(data.layoutId);
  for (let index = 0; index < tags.length; index += 150) {
    const documents = await home.db.getAll(...tags.slice(index, index + 150).map((tag) => home.tenant.collection("tags").doc(tag)));
    const batch = home.db.batch();
    for (const document of documents) {
      if (!document.exists) throw new InventoryError("ZINV-TAG-002", "Not found in this organization: {tag}", "not-found", {tag: document.id});
      const reprint = Number(document.get("printCount") ?? 0) > 0;
      batch.update(document.ref, {
        printCount: FieldValue.increment(1), lastPrintedAt: FieldValue.serverTimestamp(),
        ...(replace ? {replacedCount: FieldValue.increment(1), lastReplacedAt: FieldValue.serverTimestamp()} : {}),
      });
      const ciId = document.get("ciId");
      if (typeof ciId === "string" && ciId) {
        batch.set(ciRef(home, ciId).collection("events").doc(), {
          type: replace ? "tag_replaced" : reprint ? "tag_reprinted" : "tag_printed", from: "", to: "", note: "", photoPath: "", cost: null, personal: false,
          by: caller.uid, byName: caller.name, at: FieldValue.serverTimestamp(),
        });
      }
    }
    await batch.commit();
  }
  const job = await home.tenant.collection("printJobs").add({
    by: caller.uid, byName: caller.name, at: FieldValue.serverTimestamp(), layoutId, reason: replace ? "replace" : data.reason === "reprint" ? "reprint" : "new", tags,
  });
  return {jobId: job.id};
}

/** Employees to choose from: names and job titles only. */
async function people(context: Context): Promise<Data> {
  need(context, RANK.manager);
  const snapshot = await getFirestore().collection("organizations").doc(context.home.organizationId).collection("employees")
    .select("name", "jobTitle", "endDate").orderBy(FieldPath.documentId()).limit(500).get();
  const now = Date.now();
  return {
    people: snapshot.docs
      .filter((item) => !item.get("endDate") || item.get("endDate").toMillis() > now)
      .map((item) => ({id: item.id, name: String(item.get("name") ?? ""), jobTitle: String(item.get("jobTitle") ?? "")}))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

/** The support tickets linked to an item, 20 at a time (design 9). */
async function tickets(context: Context, data: Data): Promise<Data> {
  need(context, RANK.staff);
  const {home, caller, rank} = context;
  const ci = await ciRef(home, id(data.ciId)).get();
  if (!ci.exists) throw notFound();
  if (ci.get("personal") === true && rank < RANK.manager) throw new InventoryError("ZINV-ACC-002", "This item is assigned to a person. A manager can open it.", "permission-denied");
  return ticketsOfItem(home.organizationId, ci.id, data.before, caller.uid, rank);
}

// ------------------------------------------------------------ the callable

const ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {
  setup, saveSettings, saveType, saveRelationshipTypes, saveLocation, saveItem, createCi, updateCi, importCis,
  move, relocate, setStatus, confirm, link, print, people, tickets,
  unlink: (context, data) => changeLink(context, data, "unlink"),
  linkNote: (context, data) => changeLink(context, data, "note"),
  ...STOCK_ACTIONS, ...COUNT_ACTIONS, ...DAILY_ACTIONS,
};

export async function runInventoryAction(request: CallableRequest<unknown>): Promise<Data> {
  const data = (request.data ?? {}) as Data;
  const organizationId = typeof data.organizationId === "string" && ID.test(data.organizationId) ? data.organizationId : "";
  const action = Object.prototype.hasOwnProperty.call(ACTIONS, String(data.op)) ? ACTIONS[String(data.op)] : null;
  if (!organizationId || !action) throw new HttpsError("invalid-argument", "Unknown action.");
  if (!request.auth) throw new HttpsError("unauthenticated", "You must be signed in.");
  try {
    const [caller, {home, inventory, pos}] = await Promise.all([
      loadOrganizationCaller(request, organizationId, RANK.member, "You are not a member of this organization."),
      dataHome(organizationId),
    ]);
    // Zebron's own administrators have no access to an organization's inventory without a role in it.
    const rank = ORGANIZATION_ROLE_RANK[caller.role] ?? 0;
    if (!rank) throw refuseRank(RANK.staff);
    // A till refunds and adjusts stock also where only Zebron POS is on.
    if (!inventory && !(pos && POS_ACTIONS.includes(String(data.op)))) throw new InventoryError("ZINV-ACC-001", "Assets & Inventory is not switched on for this organization.");
    return await action({home, caller, rank, inventory, pos}, data);
  } catch (error) {
    throw asHttpsError(error);
  }
}

export const inventoryAction = onCall({region: "us-central1", memory: "512MiB", timeoutSeconds: 60}, runInventoryAction);
