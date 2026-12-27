/* eslint-disable max-len */
/**
 * Stock (ZEB-INV-ARC-001, phase 2): the catalogue of stocked items, movements
 * recorded by hand, transfers, and refunds at the till. Every change of a
 * product's stock is one transaction: the movement and the new quantity
 * together, with an ID made from the request, so sending it again changes
 * nothing. Sales are the only movements written elsewhere (by the till).
 */
import {DocumentReference, DocumentSnapshot, FieldValue, Transaction} from "firebase-admin/firestore";
import {Context, ID, audit, id, need, notFound, settingsOf, storeOf} from "./inventory-context";
import {CURRENCIES, Data, InventoryError, RANK, cleanDate, cleanNote, cleanNumber, cleanText, formatTag, searchTerms, sortName, takeTags} from "./inventory-core";
import {dropProductPhoto, keepProductPhoto, productPhotoPath, withPhoto} from "./inventory-photos";
import {Home, Writes} from "./inventory-store";
import {needApprovedDevice} from "./till-devices";
import {
  ADJUST_REASONS, Batch, MAX_LINK_LINES, MAX_MOVE_LINES, MOVE_KINDS, REFUND_METHODS, StockItemFields, StockMoveKind, Unit, addBatch, allocate, arrivedBatches,
  averageCost, checkMoveLines, checkQty, checkStockItem, mainCode, moveChange, planRefund, readBatches, readNames, refuseBelowZero, round3, signalChange, takeFirst,
  takeFromBatch,
} from "./stock-core";

export const itemRef = (home: Home, itemId: string) => home.tenant.collection("items").doc(itemId);
const storeRef = (home: Home, storeId: string) => home.tenant.collection("stores").doc(storeId);
export const productRef = (home: Home, storeId: string, productId: string) => storeRef(home, storeId).collection("products").doc(productId);
export const movementRef = (home: Home, storeId: string, movementId: string) => storeRef(home, storeId).collection("stockMovements").doc(movementId);
/** Request IDs come from the browser; shorter than IDs, as line numbers are added to them. */
export const requestOf = (value: unknown): string => id(typeof value === "string" ? value.slice(0, 60) : value);
const num = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);

// ------------------------------------------------------------ the ledger

interface Shelf {
  ref: DocumentReference; storeId: string; productId: string; itemId: string; name: string; unit: Unit;
  stock: number; min: number; cost: number | null; batches: Batch[]; before: number; extra: Data; created: Data | null;
}

/**
 * The products of one transaction and what happens to them. Several lines may
 * be about the same product; each product is written once, at the end.
 */
export class StockBook {
  private readonly shelves = new Map<string, Shelf>();

  constructor(private readonly context: Context, private readonly writes: Writes) {}

  /** A product as read in this transaction; `created` when it does not exist yet. */
  open(storeId: string, ref: DocumentReference, data: Data, created = false): Shelf {
    const known = this.shelves.get(ref.path);
    if (known) return known;
    const stock = round3(Number(data.stock ?? 0));
    const shelf: Shelf = {
      ref, storeId, productId: ref.id, itemId: String(data.itemId ?? ""), name: String(data.name ?? ""), unit: data.unit === "kg" ? "kg" : "unit",
      stock, before: stock, min: Number(data.lowStock ?? 0), cost: num(data.cost), batches: allocate(readBatches(data.batches), stock), extra: {},
      created: created ? data : null,
    };
    this.shelves.set(ref.path, shelf);
    return shelf;
  }

  /** Changes the stock and writes the line in the ledger. */
  move(shelf: Shelf, movementId: string, change: number, reason: string, details: Data = {}): void {
    shelf.stock = round3(shelf.stock + change);
    shelf.batches = allocate(shelf.batches, shelf.stock);
    const {caller, home} = this.context;
    this.writes.set(movementRef(home, shelf.storeId, movementId), {
      productId: shelf.productId, itemId: shelf.itemId, name: shelf.name, change, reason, note: "", source: "", batchNo: "", expiry: "", unitCost: null,
      ...details, by: caller.uid, byName: caller.name, at: FieldValue.serverTimestamp(),
    });
  }

  /** Writes each product once, and opens or closes its low-stock signal. */
  finish(): void {
    const {home, caller} = this.context;
    for (const shelf of this.shelves.values()) {
      const values: Data = {...shelf.extra, stock: shelf.stock, updatedAt: FieldValue.serverTimestamp()};
      if (shelf.batches.length || shelf.before !== shelf.stock) values.batches = shelf.batches;
      if (shelf.cost !== null) values.cost = shelf.cost;
      if (shelf.created) this.writes.set(shelf.ref, {...shelf.created, ...values});
      else this.writes.patch(shelf.ref, values);
      const signal = signalChange({stock: shelf.before, min: shelf.created ? -1 : shelf.min}, {stock: shelf.stock, min: shelf.created ? -1 : shelf.min});
      if (signal) this.writes.set(signalRef(home, shelf.storeId, shelf.productId), signalData(shelf, shelf.stock, shelf.min, signal === "open", caller.uid));
    }
  }
}

export const signalRef = (home: Home, storeId: string, productId: string) => home.tenant.collection("signals").doc(`${storeId}_${productId}`);
export const signalData = (product: {storeId: string; productId: string; name: string}, stock: number, min: number, open: boolean, by: string): Data => ({
  type: "below_min", open, storeId: product.storeId, productId: product.productId, name: product.name, stock, min, by, at: FieldValue.serverTimestamp(),
});

/** A movement already in the ledger means the request arrived before. */
async function alreadyDone(transaction: Transaction, home: Home, storeId: string, movementId: string): Promise<boolean> {
  return (await transaction.get(movementRef(home, storeId, movementId))).exists;
}

/** What a product takes from its item. The till's own fields (price, tax, quick key, code) stay the store's. */
const copied = (item: Data): Data => ({
  itemId: item.id, ...readNames(item), photo: item.photo ?? "", sortName: item.sortName, category: item.category ?? "", unit: item.unit,
  codes: [...(item.barcodes as string[] ?? []), ...(item.internalCode ? [item.internalCode as string] : [])],
});

/**
 * A new product of an item at a location: price and tax as at another
 * location that has it. Without a price it is not sold yet (inactive).
 */
const newProduct = (item: Data, sibling: Data | undefined): Data => {
  const price = Number(sibling?.price ?? 0);
  return {
    ...copied(item), barcode: mainCode(item.barcodes as string[] ?? [], String(item.internalCode ?? "")),
    plu: String(sibling?.plu ?? ""), price, taxable: sibling ? sibling.taxable === true : true, quickKey: false, active: price > 0 && sibling?.active === true,
    stock: 0, lowStock: 0, max: null, cost: null, batches: [],
  };
};

const placesOf = (item: Data | undefined): Record<string, string> => (item?.stocked ?? {}) as Record<string, string>;
const itemData = (document: DocumentSnapshot): Data => {
  if (!document.exists || document.get("kind") !== "stock") throw notFound();
  return {...document.data(), id: document.id};
};

/**
 * Reads the products of stocked items at one location inside a transaction,
 * and returns how to open each on the book: the item's product there, or a
 * new one when it arrives at the location for the first time.
 */
export async function shelvesFor(transaction: Transaction, home: Home, storeId: string, itemIds: string[]): Promise<(book: StockBook, writes: Writes, itemId: string) => Shelf> {
  const ids = [...new Set(itemIds)];
  if (!ids.length) {
    return () => {
      throw notFound();
    };
  }
  const items = new Map((await transaction.getAll(...ids.map((itemId) => itemRef(home, itemId)))).map((document) => [document.id, itemData(document)]));
  const products = await transaction.getAll(...ids.map((itemId) => productRef(home, storeId, placesOf(items.get(itemId))[storeId] ?? itemId)));
  const byItem = new Map(ids.map((itemId, index) => [itemId, products[index]]));
  const siblings = new Map<string, Data | undefined>();
  for (const itemId of ids) {
    const place = byItem.get(itemId)?.exists ? undefined : Object.entries(placesOf(items.get(itemId))).find(([other]) => other !== storeId);
    if (place) siblings.set(itemId, (await transaction.get(productRef(home, place[0], place[1]))).data());
  }
  return (book, writes, itemId) => {
    const product = byItem.get(itemId) as DocumentSnapshot;
    if (product.exists) return book.open(storeId, product.ref, product.data() ?? {});
    writes.patch(itemRef(home, itemId), {[`stocked.${storeId}`]: product.id});
    return book.open(storeId, product.ref, newProduct(items.get(itemId) as Data, siblings.get(itemId)), true);
  };
}

// ------------------------------------------------------------ the catalogue

async function refuseUsedBarcodes(home: Home, barcodes: string[], itemId: string): Promise<void> {
  if (!barcodes.length) return;
  const others = await home.tenant.collection("items").where("barcodes", "array-contains-any", barcodes).limit(5).get();
  const other = others.docs.find((document) => document.id !== itemId);
  if (other) throw new InventoryError("ZINV-TAG-001", "The barcode is already used by “{name}”.", "already-exists", {name: String(other.get("name"))});
}

/** What an item is found by: both names, its codes and its category. */
const itemSearch = (item: Data): string[] => {
  const {name, nameEn} = readNames(item);
  return searchTerms(name, String(item.sku ?? ""), ...(item.barcodes as string[] ?? []), String(item.internalCode ?? ""), String(item.category ?? ""), nameEn);
};
const itemValues = (fields: StockItemFields, internalCode: string): Data => ({
  ...fields, sortName: sortName(fields.name), search: itemSearch({...fields, internalCode}), updatedAt: FieldValue.serverTimestamp(),
});

/**
 * Adds or changes a stocked item; its names, picture, category and codes are
 * copied to every location's product. `photo`: a new picture, "" to remove
 * it, left out when it stays.
 */
async function saveStockItem(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const itemId = id(data.itemId);
  const sent = checkStockItem(data.item);
  const settings = await settingsOf(home);
  await refuseUsedBarcodes(home, sent.barcodes, itemId);
  const photo = data.photo === undefined ? null : await keepProductPhoto(context, data.photo);
  const replaced = await withPhoto(photo ? productPhotoPath(home.organizationId, photo) : "", () => home.db.runTransaction(async (transaction) => {
    const before = await transaction.get(itemRef(home, itemId));
    if (before.exists && before.get("kind") !== "stock") throw notFound();
    const fields = checkStockItem(data.item, before.data());
    const places = Object.entries(placesOf(before.data()));
    if (places.length && before.get("unit") !== fields.unit) {
      throw new InventoryError("ZINV-STK-007", "The unit cannot change once the item has stock at a location. Add a new item instead.", "failed-precondition");
    }
    const internalCode = String(before.get("internalCode") ?? "");
    const products = places.length ? await transaction.getAll(...places.map(([storeId, productId]) => productRef(home, storeId, productId))) : [];
    const values = {...itemValues(fields, internalCode), photo: photo ?? before.get("photo") ?? ""};
    transaction.set(before.ref, before.exists ? values : {
      kind: "stock", ...values, internalCode: "", stocked: {}, currency: settings.currency ?? CURRENCIES[0],
      createdBy: caller.uid, createdAt: FieldValue.serverTimestamp(),
    }, {merge: true});
    const item = {...values, id: itemId, internalCode};
    for (const product of products) {
      if (!product.exists) continue;
      const patch = copied(item);
      const barcode = String(product.get("barcode") ?? "");
      // A location may sell the pack with another of the item's barcodes: kept.
      const known = (patch.codes as string[]).includes(barcode);
      transaction.update(product.ref, {
        ...patch, ...(known ? {} : {barcode: mainCode(fields.barcodes, internalCode)}), ...(fields.active ? {} : {active: false}), updatedAt: FieldValue.serverTimestamp(),
      });
    }
    return photo === null ? "" : before.get("photo");
  }));
  await dropProductPhoto(context, replaced);
  return {itemId};
}

/** The picture of a product the till looks after itself; with a catalogue item, the picture is the item's. */
async function saveProductPhoto(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, pos} = context;
  if (!pos) throw new InventoryError("ZINV-ACC-001", "Zebron POS is not switched on for this organization.");
  const store = await storeOf(home, data.storeId);
  const ref = productRef(home, store.id, id(data.productId));
  const photo = await keepProductPhoto(context, data.photo);
  const replaced = await withPhoto(photo ? productPhotoPath(home.organizationId, photo) : "", () => home.db.runTransaction(async (transaction) => {
    const product = await transaction.get(ref);
    if (!product.exists) throw notFound();
    if (product.get("itemId")) {
      throw new InventoryError("ZINV-STK-017", "The picture of “{name}” comes from the catalogue. Change it in Zebron (Assets and inventory → Stock).", "failed-precondition", {name: String(product.get("name"))});
    }
    transaction.update(ref, {photo, updatedAt: FieldValue.serverTimestamp()});
    return product.get("photo");
  }));
  await dropProductPhoto(context, replaced);
  return {photo};
}

/** Gives items without a barcode the organization's own code (DS-ITM-0001), to print and scan like a tag. */
async function giveCodes(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const ids = [...new Set((Array.isArray(data.itemIds) ? data.itemIds : []).map(id))].slice(0, MAX_LINK_LINES);
  if (!ids.length) throw notFound();
  const prefix = String((await settingsOf(home)).tagPrefix);
  const codes = await home.db.runTransaction(async (transaction) => {
    const items = (await transaction.getAll(...ids.map((itemId) => itemRef(home, itemId)))).map(itemData);
    const fresh = items.filter((item) => !item.internalCode);
    const result: Data[] = items.filter((item) => item.internalCode).map((item) => ({itemId: item.id, code: item.internalCode, name: item.name}));
    if (!fresh.length) return result;
    const counterRef = home.tenant.collection("counters").doc("tag_ITM");
    const counter = await transaction.get(counterRef);
    const {tags, next} = await takeTags(Number(counter.get("next") ?? 1), fresh.length, (number) => formatTag(prefix, "ITM", number), async (wanted) => {
      const documents = await transaction.getAll(...wanted.map((tag) => home.tenant.collection("tags").doc(tag)));
      return new Set(documents.filter((document) => document.exists).map((document) => document.id));
    });
    const places = fresh.flatMap((item, index) => Object.entries(placesOf(item)).map(([storeId, productId]) => ({ref: productRef(home, storeId, productId), code: tags[index]})));
    const products = places.length ? await transaction.getAll(...places.map((place) => place.ref)) : [];
    transaction.set(counterRef, {next}, {merge: true});
    fresh.forEach((item, index) => {
      const code = tags[index];
      transaction.set(home.tenant.collection("tags").doc(code), {itemId: item.id, createdAt: FieldValue.serverTimestamp(), createdBy: caller.uid, printCount: 0, replacedCount: 0});
      transaction.update(itemRef(home, String(item.id)), {
        internalCode: code, updatedAt: FieldValue.serverTimestamp(),
        search: itemSearch({...item, internalCode: code}),
      });
      result.push({itemId: item.id, code, name: item.name});
    });
    products.forEach((product, index) => {
      if (!product.exists) return;
      transaction.update(product.ref, {codes: FieldValue.arrayUnion(places[index].code), ...(product.get("barcode") ? {} : {barcode: places[index].code}), updatedAt: FieldValue.serverTimestamp()});
    });
    return result;
  });
  return {codes};
}

/**
 * Link POS products (design 11.2): each product becomes an item of the
 * catalogue, or joins one that exists (the manager confirmed the match).
 * Stock does not change. Sending the same lines again changes nothing.
 */
async function linkProducts(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const store = await storeOf(home, data.storeId);
  const settings = await settingsOf(home);
  const rows = Array.isArray(data.lines) ? data.lines as Data[] : [];
  if (!rows.length || rows.length > MAX_LINK_LINES) throw new InventoryError("ZINV-STK-004", "Send 1 to {max} lines at a time.", "invalid-argument", {max: MAX_LINK_LINES});
  const lines = rows.map((row) => ({productId: id(row?.productId), itemId: row?.itemId ? id(row.itemId) : ""}));
  const failed: Data[] = [];
  let linked = 0;
  // Ten at a time: each line is a transaction of its own, so one refusal stops nothing else.
  for (let start = 0; start < lines.length; start += 10) {
    await Promise.all(lines.slice(start, start + 10).map(async ({productId, itemId}) => {
      try {
        const product = (await productRef(home, store.id, productId).get()).data();
        if (!product) throw notFound();
        const barcode = cleanText(product.barcode, 48);
        const target = itemId || productId;
        await refuseUsedBarcodes(home, barcode ? [barcode] : [], target);
        const unused = await home.db.runTransaction(async (transaction) => {
          const [current, item] = await transaction.getAll(productRef(home, store.id, productId), itemRef(home, target));
          if (!current.exists) throw notFound();
          if (current.get("itemId")) return "";
          if (itemId || item.exists) {
            const found = itemData(item);
            const place = placesOf(found)[store.id];
            if (place && place !== productId) throw new InventoryError("ZINV-STK-008", "“{name}” already has a product at this location.", "already-exists", {name: String(found.name)});
            if (found.unit !== (current.get("unit") === "kg" ? "kg" : "unit")) throw new InventoryError("ZINV-STK-009", "“{name}” is counted in another unit. Link it to another item.", "failed-precondition", {name: String(found.name)});
            const barcodes = [...new Set([...(found.barcodes as string[] ?? []), ...(barcode ? [barcode] : [])])].slice(0, 10);
            // The item's picture counts; without one it takes the product's.
            const photo = found.photo || current.get("photo") || "";
            transaction.update(item.ref, {
              barcodes, photo, search: itemSearch({...found, barcodes}),
              [`stocked.${store.id}`]: productId, updatedAt: FieldValue.serverTimestamp(),
            });
            transaction.update(current.ref, {...copied({...found, barcodes, photo}), updatedAt: FieldValue.serverTimestamp()});
            return photo === current.get("photo") ? "" : current.get("photo");
          }
          const fields = checkStockItem({...readNames(product), name: String(product.name ?? "").padEnd(2, "."), barcodes: barcode ? [barcode] : [], unit: product.unit});
          const values = {...itemValues(fields, ""), photo: current.get("photo") ?? ""};
          transaction.set(item.ref, {
            kind: "stock", ...values, internalCode: "", stocked: {[store.id]: productId}, currency: settings.currency ?? CURRENCIES[0],
            createdBy: caller.uid, createdAt: FieldValue.serverTimestamp(),
          });
          transaction.update(current.ref, {...copied({...values, id: target}), updatedAt: FieldValue.serverTimestamp()});
          return "";
        });
        await dropProductPhoto(context, unused);
        linked++;
      } catch (error) {
        if (!(error instanceof InventoryError)) throw error;
        failed.push({productId, template: error.template, params: error.params});
      }
    }));
  }
  await audit(context, "linked", "stock", store.id, store.name, `${linked} products of ${store.name} linked to the catalogue`);
  return {linked, failed};
}

/** Minimum and maximum of a product at a location. */
async function saveLevels(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const store = await storeOf(home, data.storeId);
  const ref = productRef(home, store.id, id(data.productId));
  const min = cleanNumber(data.min, "Minimum", 0, 1e7) ?? 0;
  const max = cleanNumber(data.max, "Maximum", 0, 1e7);
  if (max !== null && max < min) throw new InventoryError("ZINV-STK-010", "The maximum must be above the minimum.", "invalid-argument");
  await home.db.runTransaction(async (transaction) => {
    const product = await transaction.get(ref);
    if (!product.exists) throw notFound();
    const stock = Number(product.get("stock") ?? 0);
    transaction.update(ref, {lowStock: min, max, updatedAt: FieldValue.serverTimestamp()});
    const signal = signalChange({stock, min: Number(product.get("lowStock") ?? 0)}, {stock, min});
    if (signal) transaction.set(signalRef(home, store.id, ref.id), signalData({storeId: store.id, productId: ref.id, name: String(product.get("name"))}, stock, min, signal === "open", caller.uid));
  });
  return {ok: true};
}

// ------------------------------------------------------------ movements recorded by hand

/** Received, returned, damaged or adjusted: one or many lines at one location. */
async function stockMove(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const kind = MOVE_KINDS.find((entry) => entry === data.kind) as StockMoveKind | undefined;
  if (!kind) throw new InventoryError("ZINV-STK-004", "Choose what happened to the stock.", "invalid-argument");
  const requestId = requestOf(data.requestId);
  const lines = checkMoveLines(kind, data.lines);
  const why = kind === "adjusted" ? ADJUST_REASONS.find((entry) => entry === data.why) : "";
  if (why === undefined) throw new InventoryError("ZINV-STK-004", "Choose the reason of the adjustment.", "invalid-argument");
  const note = cleanNote(data.note, 300);
  if (why === "other" && !note) throw new InventoryError("ZINV-STK-004", "Write the reason in the note.", "invalid-argument");
  const store = await storeOf(home, data.storeId);
  const already = await home.db.runTransaction(async (transaction) => {
    if (await alreadyDone(transaction, home, store.id, `m_${requestId}-0`)) return true;
    const writes = new Writes(home, caller);
    const book = new StockBook(context, writes);

    // Lines by item: the item's product here, or a new one when goods arrive.
    const itemIds = [...new Set(lines.filter((line) => !line.productId).map((line) => id(line.itemId)))];
    const items = new Map((itemIds.length ? await transaction.getAll(...itemIds.map((itemId) => itemRef(home, itemId))) : []).map((document) => [document.id, itemData(document)]));
    const productIds = lines.map((line) => (line.productId ? id(line.productId) : placesOf(items.get(line.itemId))[store.id] ?? line.itemId));
    const unique = [...new Set(productIds)];
    const products = new Map((await transaction.getAll(...unique.map((productId) => productRef(home, store.id, productId)))).map((document) => [document.id, document]));
    const siblings = new Map<string, Data | undefined>();
    for (const item of items.values()) {
      const place = Object.entries(placesOf(item)).find(([storeId]) => storeId !== store.id);
      if (place && !placesOf(item)[store.id]) siblings.set(String(item.id), (await transaction.get(productRef(home, place[0], place[1]))).data());
    }

    lines.forEach((line, index) => {
      const product = products.get(productIds[index]);
      const item = items.get(line.itemId);
      if (!product?.exists && (!item || kind === "damaged")) throw notFound();
      const shelf = product?.exists ?
        book.open(store.id, product.ref, product.data() ?? {}) :
        book.open(store.id, productRef(home, store.id, productIds[index]), newProduct(item as Data, siblings.get(line.itemId)), true);
      if (!product?.exists) writes.patch(itemRef(home, line.itemId), {[`stocked.${store.id}`]: shelf.productId});
      const change = moveChange(kind, line.qty, shelf.unit, shelf.name);
      refuseBelowZero(shelf.stock, change, shelf.name);
      if (kind === "received") {
        shelf.cost = averageCost(shelf.stock, shelf.cost, change, line.unitCost);
        if (line.unitCost !== null && shelf.itemId && context.inventory) writes.patch(itemRef(home, shelf.itemId), {costPrice: line.unitCost});
      }
      const hasBatch = Boolean(line.batchNo || line.expiry);
      if (hasBatch && change < 0) shelf.batches = takeFromBatch(shelf.batches, {no: line.batchNo, expiry: line.expiry}, -change, shelf.name);
      book.move(shelf, `m_${requestId}-${index}`, change, kind, {
        note: line.note || note, ...(why ? {why} : {}), batchNo: line.batchNo, expiry: line.expiry, unitCost: line.unitCost, source: cleanText(data.source, 120),
      });
      if (hasBatch && change > 0) shelf.batches = addBatch(shelf.batches, {no: line.batchNo, expiry: line.expiry, qty: change}, shelf.name);
    });
    book.finish();
    writes.flush(transaction);
    return false;
  });
  if (!already && (kind === "damaged" || kind === "adjusted")) {
    await audit(context, kind, "stock", store.id, store.name, `${lines.length} ${lines.length === 1 ? "product" : "products"} ${kind} at ${store.name}${note ? `: ${note}` : ""}`);
  }
  return {already};
}

// ------------------------------------------------------------ transfers

const transferRef = (home: Home, transferId: string) => home.tenant.collection("transfers").doc(transferId);

/** Sends stock to another location: it leaves here now and arrives when it is received there. */
async function sendTransfer(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const transferId = requestOf(data.requestId);
  const rows = Array.isArray(data.lines) ? data.lines as Data[] : [];
  if (!rows.length || rows.length > MAX_MOVE_LINES) throw new InventoryError("ZINV-STK-004", "Send 1 to {max} lines at a time.", "invalid-argument", {max: MAX_MOVE_LINES});
  const productIds = rows.map((row) => id(row?.productId));
  if (new Set(productIds).size !== rows.length) throw new InventoryError("ZINV-STK-004", "The same item is on two lines. Put the quantities together.", "invalid-argument");
  const [from, to] = await Promise.all([storeOf(home, data.fromId), storeOf(home, data.toId)]);
  if (from.id === to.id) throw new InventoryError("ZINV-STK-011", "Choose two different locations.", "invalid-argument");
  const number = await home.db.runTransaction(async (transaction) => {
    const counterRef = home.tenant.collection("counters").doc("transfers");
    const [existing, counter, ...products] = await transaction.getAll(transferRef(home, transferId), counterRef, ...productIds.map((productId) => productRef(home, from.id, productId)));
    if (existing.exists) return String(existing.get("number"));
    const writes = new Writes(home, caller);
    const book = new StockBook(context, writes);
    const next = Number(counter.get("next") ?? 1);
    const name = `TR-${String(next).padStart(4, "0")}`;
    const lines = rows.map((row, index) => {
      const product = products[index];
      if (!product.exists) throw notFound();
      const shelf = book.open(from.id, product.ref, product.data() ?? {});
      if (!shelf.itemId) throw new InventoryError("ZINV-STK-012", "“{name}” is not linked to the catalogue yet. Open Stock → Link POS products first.", "failed-precondition", {name: shelf.name});
      const qty = checkQty(row.qty, shelf.unit, shelf.name);
      refuseBelowZero(shelf.stock, -qty, shelf.name);
      const batches = takeFirst(shelf.batches, shelf.stock, qty);
      book.move(shelf, `t_${transferId}-out-${index}`, -qty, "transfer_out", {source: name, note: to.name, unitCost: shelf.cost});
      return {productId: shelf.productId, itemId: shelf.itemId, name: shelf.name, unit: shelf.unit, qty, received: null, cost: shelf.cost, batches};
    });
    book.finish();
    writes.set(counterRef, {next: next + 1}, true);
    writes.set(transferRef(home, transferId), {
      number: name, status: "sent", fromId: from.id, fromName: from.name, toId: to.id, toName: to.name, lines, note: cleanNote(data.note, 300),
      sentBy: caller.uid, sentByName: caller.name, sentAt: FieldValue.serverTimestamp(), receivedBy: "", receivedByName: "", receivedAt: null,
      updatedAt: FieldValue.serverTimestamp(),
    });
    writes.flush(transaction);
    return name;
  });
  return {transferId, number};
}

interface TransferLine { productId: string; itemId: string; name: string; unit: Unit; qty: number; received: number | null; cost: number | null; batches: Batch[] }

/** What arrived is added at the destination; what is missing stays marked on the transfer. */
async function receiveTransfer(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const transferId = id(data.transferId);
  const arrived = Array.isArray(data.received) ? data.received : [];
  const note = cleanNote(data.note, 300);
  const status = await home.db.runTransaction(async (transaction) => {
    const transfer = await transaction.get(transferRef(home, transferId));
    if (!transfer.exists) throw notFound();
    if (transfer.get("status") !== "sent") throw new InventoryError("ZINV-STK-002", "This transfer was already received or cancelled. Reload the page.");
    const lines = transfer.get("lines") as TransferLine[];
    const toId = String(transfer.get("toId"));
    const received = lines.map((line, index) => {
      const value = arrived[index];
      if (Number(value) === 0 && value !== "" && value !== null) return 0;
      const qty = checkQty(value, line.unit, line.name);
      if (qty > line.qty) throw new InventoryError("ZINV-STK-013", "{name}: {qty} were sent. Record the extra ones as received stock.", "invalid-argument", {name: line.name, qty: line.qty});
      return qty;
    });
    const items = (await transaction.getAll(...lines.map((line) => itemRef(home, line.itemId)))).map(itemData);
    const targets = await transaction.getAll(...lines.map((line, index) => productRef(home, toId, placesOf(items[index])[toId] ?? line.itemId)));
    const origins = targets.some((product) => !product.exists) ? await transaction.getAll(...lines.map((line) => productRef(home, String(transfer.get("fromId")), line.productId))) : [];
    const writes = new Writes(home, caller);
    const book = new StockBook(context, writes);
    lines.forEach((line, index) => {
      const target = targets[index];
      const qty = received[index];
      if (!qty) return;
      const shelf = target.exists ? book.open(toId, target.ref, target.data() ?? {}) : book.open(toId, target.ref, newProduct(items[index], origins[index]?.data()), true);
      if (!target.exists) writes.patch(itemRef(home, line.itemId), {[`stocked.${toId}`]: target.id});
      shelf.cost = averageCost(shelf.stock, shelf.cost, qty, line.cost);
      book.move(shelf, `t_${transferId}-in-${index}`, qty, "transfer_in", {source: transfer.get("number"), note: transfer.get("fromName"), unitCost: line.cost});
      for (const batch of arrivedBatches(readBatches(line.batches), qty)) shelf.batches = addBatch(shelf.batches, batch, shelf.name);
    });
    book.finish();
    const result = received.every((qty, index) => qty === lines[index].qty) ? "received" : "discrepancy";
    writes.patch(transfer.ref, {
      status: result, lines: lines.map((line, index) => ({...line, received: received[index]})), receivedNote: note,
      receivedBy: caller.uid, receivedByName: caller.name, receivedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    writes.flush(transaction);
    return result;
  });
  if (status === "discrepancy") await audit(context, "discrepancy", "transfer", transferId, "Transfer", `A transfer arrived with less than was sent${note ? `: ${note}` : ""}`, true);
  return {status};
}

/** A transfer that never left: the stock goes back. */
async function cancelTransfer(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const transferId = id(data.transferId);
  await home.db.runTransaction(async (transaction) => {
    const transfer = await transaction.get(transferRef(home, transferId));
    if (!transfer.exists) throw notFound();
    if (transfer.get("status") !== "sent") throw new InventoryError("ZINV-STK-002", "This transfer was already received or cancelled. Reload the page.");
    const lines = transfer.get("lines") as TransferLine[];
    const fromId = String(transfer.get("fromId"));
    const products = await transaction.getAll(...lines.map((line) => productRef(home, fromId, line.productId)));
    const writes = new Writes(home, caller);
    const book = new StockBook(context, writes);
    lines.forEach((line, index) => {
      if (!products[index].exists) return;
      const shelf = book.open(fromId, products[index].ref, products[index].data() ?? {});
      book.move(shelf, `t_${transferId}-back-${index}`, line.qty, "transfer_in", {source: transfer.get("number"), note: cleanNote(data.note, 300) || "Cancelled", unitCost: line.cost});
      for (const batch of readBatches(line.batches)) shelf.batches = addBatch(shelf.batches, batch, shelf.name);
    });
    book.finish();
    writes.patch(transfer.ref, {status: "cancelled", cancelledBy: caller.uid, cancelledByName: caller.name, updatedAt: FieldValue.serverTimestamp()});
    writes.flush(transaction);
  });
  return {ok: true};
}

// ------------------------------------------------------------ refunds at the till

/**
 * Money given back for goods of a sale. The sale itself never changes; the
 * refund is its own record, checked here against the receipt and its earlier
 * refunds. Goods that can be sold again go back in stock; the others are
 * written as returned and damaged, so the ledger tells the whole story.
 */
async function refundSale(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  if (!context.pos) throw new InventoryError("ZINV-RFD-003", "Zebron POS is not switched on for this organization.");
  const store = await storeOf(home, data.storeId);
  await needApprovedDevice(context, store.id, data);
  const refundId = requestOf(data.requestId);
  const saleId = id(data.saleId);
  const method = REFUND_METHODS.find((entry) => entry === data.method);
  if (!method) throw new InventoryError("ZINV-RFD-002", "Choose how the money is given back.", "invalid-argument");
  const reason = cleanNote(data.reason, 200);
  if (!reason) throw new InventoryError("ZINV-RFD-002", "Write why the goods come back.", "invalid-argument");
  const refunds = storeRef(home, store.id).collection("refunds");
  const result = await home.db.runTransaction(async (transaction) => {
    const [existing, sale] = await transaction.getAll(refunds.doc(refundId), storeRef(home, store.id).collection("sales").doc(saleId));
    if (existing.exists) return {already: true, refund: existing.data() as Data};
    if (!sale.exists) throw new InventoryError("ZINV-RFD-004", "This sale has not reached the server yet. Connect the till that made it, then try again.", "not-found");
    const earlier = (await transaction.get(refunds.where("saleId", "==", saleId))).docs.map((document) => document.data());
    const plan = planRefund(sale.data() ?? {}, earlier, data.lines);
    const productIds = [...new Set(plan.lines.map((line) => line.productId).filter((productId) => ID.test(productId)))];
    const products = new Map((productIds.length ? await transaction.getAll(...productIds.map((productId) => productRef(home, store.id, productId))) : []).map((document) => [document.id, document]));
    const writes = new Writes(home, caller);
    const book = new StockBook(context, writes);
    const refundNo = `${sale.get("receiptNo")}-R${earlier.length + 1}`;
    for (const line of plan.lines) {
      const product = products.get(line.productId);
      // A product deleted since: the money is recorded, there is no stock to change.
      if (!product?.exists) continue;
      const shelf = book.open(store.id, product.ref, product.data() ?? {});
      const details = {saleId, receiptNo: sale.get("receiptNo"), source: refundNo, note: reason};
      book.move(shelf, `r_${refundId}-${line.index}`, line.qty, "returned", details);
      if (!line.restock) book.move(shelf, `r_${refundId}-${line.index}-damaged`, -line.qty, "damaged", details);
    }
    book.finish();
    const refund: Data = {
      saleId, receiptNo: sale.get("receiptNo"), refundNo, lines: plan.lines, total: plan.total, taxable: plan.taxable, vat: plan.vat, method,
      reference: cleanText(data.reference, 60), register: cleanText(data.register, 20), reason, by: caller.uid, byName: caller.name, clientAt: cleanText(data.clientAt, 40),
    };
    writes.set(refunds.doc(refundId), {...refund, at: FieldValue.serverTimestamp()});
    writes.flush(transaction);
    return {already: false, refund};
  });
  const {refund} = result;
  if (!result.already) await audit(context, "refunded", "sale", saleId, String(refund.receiptNo), `Refund ${refund.refundNo}: ${refund.total} FCFA (${method}), ${reason}`, true);
  return {already: result.already, refund: {
    id: refundId, saleId, receiptNo: refund.receiptNo, refundNo: refund.refundNo, lines: refund.lines, total: refund.total, taxable: refund.taxable, vat: refund.vat,
    method: refund.method, reference: refund.reference, register: refund.register, reason: refund.reason, by: refund.by, byName: refund.byName, clientAt: refund.clientAt,
  }};
}

// ------------------------------------------------------------ batches

/** Corrects the batches of a product (wrong date typed, stock found without its batch). The stock does not change. */
async function saveBatches(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home} = context;
  const store = await storeOf(home, data.storeId);
  const ref = productRef(home, store.id, id(data.productId));
  const rows = Array.isArray(data.batches) ? data.batches as Data[] : [];
  await home.db.runTransaction(async (transaction) => {
    const product = await transaction.get(ref);
    if (!product.exists) throw notFound();
    const name = String(product.get("name"));
    const unit: Unit = product.get("unit") === "kg" ? "kg" : "unit";
    let batches: Batch[] = [];
    for (const row of rows) {
      const batch = {no: cleanText(row?.no, 40), expiry: cleanDate(row?.expiry, "Expiry date"), qty: checkQty(row?.qty, unit, name)};
      if (!batch.no && !batch.expiry) throw new InventoryError("ZINV-STK-004", "Give each batch a number or an expiry date.", "invalid-argument");
      batches = addBatch(batches, batch, name);
    }
    const stock = round3(Number(product.get("stock") ?? 0));
    if (round3(batches.reduce((sum, batch) => sum + batch.qty, 0)) > Math.max(0, stock)) {
      throw new InventoryError("ZINV-STK-014", "{name}: the batches hold more than the {qty} in stock.", "invalid-argument", {name, qty: stock});
    }
    transaction.update(ref, {batches, updatedAt: FieldValue.serverTimestamp()});
  });
  await audit(context, "batches", "stock", ref.id, store.name, "Batches of a product corrected");
  return {ok: true};
}

export const STOCK_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {
  saveStockItem, saveProductPhoto, giveCodes, linkProducts, saveLevels, stockMove, sendTransfer, receiveTransfer, cancelTransfer, saveBatches, refundSale,
};
/** What Zebron POS may use without Assets & Inventory. */
export const POS_ACTIONS = ["stockMove", "refundSale", "saveProductPhoto", "salesFigures", "salesExported", "approveTill", "blockTill", "acceptSale", "checkTills"];
/** What belongs to the till also with Assets & Inventory on: the organization's limits for Zebron POS apply. */
export const TILL_ACTIONS = POS_ACTIONS.filter((action) => action !== "stockMove");
