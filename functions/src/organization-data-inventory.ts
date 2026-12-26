/* eslint-disable max-len */
/**
 * The data of Zebron Assets & Inventory when an organization leaves
 * (ZEB-INV-ARC-001 section 13.3): reading all of it for the export
 * (organization-data-export.ts) and deleting it
 * (organization-data-deletion.ts).
 *
 * It lives under tenants/{organizationId} in the organization's data home,
 * the same place as Zebron POS. Everything there except `stores`, and the
 * `schools` of Zebron EduCore, belongs to Assets & Inventory, so a new collection is exported and deleted without a
 * change here; only collections inside documents are named
 * (INVENTORY_NESTED, checked by tests/unit/organization-data-inventory.test.ts).
 * `stores` holds the locations with their products and stock history, which
 * both applications use, and the till's own records.
 */
import {CollectionReference, DocumentReference, FieldValue, Firestore, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import {DataApplicationId, INVENTORY_NESTED, PHOTOS_MAX_BYTES, SCHOOLS_COLLECTION, SHARED_WITH_INVENTORY, TILL_COLLECTIONS, isInventoryCollection} from "./organization-data-deletion-policy";
import {ExportedDocument} from "./organization-data-export-files";

const AT_ONCE = 50;
/** Firestore's code for a document that does not exist. */
const NOT_FOUND = 5;

/** Where the photos of items and delivery notes are kept. */
const photoFolder = (organizationId: string) => `organizations/${organizationId}/inventory/`;
/** Pictures of products: the till and the stock pages show the same ones, so they go with whichever is deleted last. */
export const productPictureFolder = (organizationId: string): string => `organizations/${organizationId}/products/`;

/** Runs a task for each entry, a few at a time. */
async function eachOf<T>(entries: T[], atOnce: number, task: (entry: T) => Promise<unknown>): Promise<void> {
  for (let start = 0; start < entries.length; start += atOnce) {
    await Promise.all(entries.slice(start, start + atOnce).map(task));
  }
}

/** Assets & Inventory has been set up here, so there is data of it. It is the last thing a deletion removes. */
export async function hasInventoryData(tenant: DocumentReference): Promise<boolean> {
  return (await tenant.collection("settings").doc("inventory").get()).exists;
}

/** Zebron EduCore has a school here. */
export async function hasSchools(tenant: DocumentReference): Promise<boolean> {
  return !(await tenant.collection(SCHOOLS_COLLECTION).limit(1).get()).empty;
}

/** The till has records of its own at this location: sales, tills, day closes. */
async function hasTillRecords(store: DocumentReference): Promise<boolean> {
  const found = await Promise.all(TILL_COLLECTIONS.map((name) => store.collection(name).limit(1).get()));
  return found.some((records) => !records.empty);
}

// ------------------------------------------------------------ export

/** Every document of the organization's Assets & Inventory. Sales and tills are not in it: they are Zebron POS data. */
export async function readInventory(database: Firestore, organizationId: string): Promise<ExportedDocument[]> {
  const tenant = database.doc(`tenants/${organizationId}`);
  const out: ExportedDocument[] = [];
  const read = async (collection: CollectionReference): Promise<DocumentReference[]> => {
    const {docs} = await collection.get();
    for (const document of docs) out.push({path: document.ref.path, data: document.data()});
    return docs.map((document) => document.ref);
  };
  for (const collection of await tenant.listCollections()) {
    if (collection.id === SCHOOLS_COLLECTION) continue;
    const inside = collection.id === "stores" ? SHARED_WITH_INVENTORY : INVENTORY_NESTED[collection.id] ?? [];
    const documents = await read(collection);
    if (inside.length) await eachOf(documents, AT_ONCE, (document) => Promise.all(inside.map((name) => read(document.collection(name)))));
  }
  return out;
}

/** The photos for the zip, and those left out because the file would be too large. */
export interface ExportedPhotos {
  files: Record<string, Uint8Array>;
  leftOut: string[];
}

/** The pictures of products and, for Assets & Inventory, the photos of items and delivery notes: up to PHOTOS_MAX_BYTES together. */
export async function readPhotos(organizationId: string, application: DataApplicationId): Promise<ExportedPhotos> {
  const folders = [{prefix: productPictureFolder(organizationId), into: `${application}/product-pictures/`}];
  if (application === "assets-inventory") folders.push({prefix: photoFolder(organizationId), into: `${application}/photos/`});
  const bucket = getStorage().bucket();
  const found = (await Promise.all(folders.map(async ({prefix, into}) =>
    (await bucket.getFiles({prefix}))[0].map((file) => ({file, as: into + file.name.slice(prefix.length)}))))).flat();
  const photos: ExportedPhotos = {files: {}, leftOut: []};
  const taken: typeof found = [];
  let total = 0;
  for (const photo of found) {
    const {file} = photo;
    const size = Number(file.metadata.size ?? 0);
    if (total + size > PHOTOS_MAX_BYTES) {
      photos.leftOut.push(file.name);
      continue;
    }
    total += size;
    taken.push(photo);
  }
  await eachOf(taken, 10, async ({file, as}) => {
    const [bytes] = await file.download();
    photos.files[as] = bytes;
  });
  return photos;
}

// ------------------------------------------------------------ deletion

/** Support tickets stay as written; only their links to items go. */
async function unlinkTickets(tenant: DocumentReference, organizationId: string): Promise<void> {
  const tickets = getFirestore().collection("supportTickets");
  const items = await tenant.collection("cis").where("tickets.total", ">", 0).select().get();
  const ids = items.docs.map((item) => item.id);
  for (let start = 0; start < ids.length; start += 30) {
    const linked = await tickets.where("organizationId", "==", organizationId)
      .where("ciIds", "array-contains-any", ids.slice(start, start + 30)).orderBy("createdAt", "desc").select().get();
    await eachOf(linked.docs, AT_ONCE, (ticket) => ticket.ref.update({ciIds: [], ciLinks: []}));
  }
}

/**
 * Deletes an organization's Assets & Inventory data. When the till uses the
 * same stores (`tillInUse`, or it has records), those stay with their
 * products, prices, stock and stock history, no longer tied to the
 * catalogue; otherwise everything goes. Safe to run again after it stopped
 * part way.
 *
 * @param {Firestore} database The organization's data home.
 * @param {string} organizationId The organization.
 * @param {boolean} tillInUse Zebron POS is part of the organization's applications.
 * @return {Promise<object>} How many documents were deleted, whether nothing
 * of the two applications is left, and whether schools are (then the
 * organization's document stays).
 */
export async function deleteInventory(database: Firestore, organizationId: string, tillInUse: boolean): Promise<{deleted: number; everything: boolean; schools: boolean}> {
  const tenant = database.doc(`tenants/${organizationId}`);
  let deleted = 0;
  const writer = database.bulkWriter();
  writer.onWriteResult(() => {
    deleted++;
  });
  const schools = await hasSchools(tenant);
  await unlinkTickets(tenant, organizationId);
  await getStorage().bucket().deleteFiles({prefix: photoFolder(organizationId)});

  const stores = (await tenant.collection("stores").get()).docs;
  const withRecords = await Promise.all(stores.map((store) => hasTillRecords(store.ref)));
  const everything = !tillInUse && !withRecords.includes(true);
  if (everything && !schools) {
    await database.recursiveDelete(tenant, writer);
    await writer.close();
    return {deleted, everything, schools};
  }

  if (everything) await database.recursiveDelete(tenant.collection("stores"), writer);
  else for (const [index, store] of stores.entries()) {
    // Offices, warehouses, sites and vehicles: the till never sees them.
    if ((store.get("kind") ?? "store") !== "store" && !withRecords[index]) {
      await database.recursiveDelete(store.ref, writer);
      continue;
    }
    await releaseStore(database, store.ref);
  }
  const collections = (await tenant.listCollections()).filter((collection) => isInventoryCollection(collection.id));
  // Last: while it is there, a deletion that stopped is known to be unfinished (hasInventoryData).
  collections.sort((a, b) => Number(a.id === "settings") - Number(b.id === "settings"));
  for (const collection of collections) {
    await database.recursiveDelete(collection, writer);
    await writer.flush();
  }
  await writer.close();
  return {deleted, everything, schools};
}

/** A store of the till without what Assets & Inventory added to it and to its products. */
async function releaseStore(database: Firestore, store: DocumentReference): Promise<void> {
  const gone = FieldValue.delete();
  await store.update({rel: gone, managerUids: gone, verifyEveryMonths: gone, nextVerifyAt: gone, lastVerifiedAt: gone});
  // The name, category and codes stay: the till shows and scans them.
  const fields = ["itemId", "max", "cost", "batches", "lastCountAt"];
  const products = await store.collection("products").select(...fields).get();
  const tied = products.docs.filter((product) => Object.keys(product.data()).length);
  const values = Object.fromEntries(fields.map((field) => [field, gone]));
  await eachOf(tied, AT_ONCE, (product) => product.ref.update(values).catch((error) => {
    // Deleted at the till a moment ago: nothing to release.
    if (error?.code !== NOT_FOUND) throw error;
  }));
}
