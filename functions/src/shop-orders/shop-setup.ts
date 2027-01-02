/* eslint-disable max-len */
/**
 * The shop's side of its page (ZEB-PLT-ARC-012, part A): the manager's
 * settings, and the public copy of the chosen products.
 */
import {Timestamp, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import {CallableRequest, HttpsError} from "firebase-functions/v2/https";
import {recordOrganizationEvent} from "../organization-caller";
import {timeZoneOf} from "../inventory/inventory-sales";
import {isDemoOrganization} from "../demo/demo-core";
import {isPlatformAdministrator} from "../platform-admin-authorization";
import {COPY_MINUTES, Data, FULL_COPY_HOURS, Good, ShopError, addressOf, freeStock, goodOf, readSettings, whyNotSold} from "./shop-core";
import {
  SHOP_DATABASE, ShopPage, ShopState, addressRef, goodsOf, idOf, managerOf, notHere, pageRef, shopDb, stateRef, storeRef, takesOrders, tenantRef,
} from "./shop-store";

const FIELDS = ["name", "nameFr", "nameEn", "price", "unit", "stock", "photo", "category", "active"];
const picture = (organizationId: string, file: string) => `shopPictures/${organizationId}/${file}`;
export const pictureFolder = (organizationId: string): string => `shopPictures/${organizationId}/`;

// ------------------------------------------------------------ the public copy

type Stocks = Record<string, number>;
const stocksOf = (page: Partial<ShopPage> | undefined): Stocks => {
  try {
    return JSON.parse(page?.stocks || "{}") as Stocks;
  } catch {
    return {};
  }
};

/** The pictures everybody may open. One that cannot be copied is left out: the product shows without it. */
async function publishPictures(organizationId: string, goods: Good[], before: ReadonlySet<string>): Promise<void> {
  const missing = goods.filter((good) => good.h && !before.has(good.h));
  for (let start = 0; start < missing.length; start += 10) {
    await Promise.all(missing.slice(start, start + 10).map(async (good) => {
      try {
        const bucket = getStorage().bucket();
        const copy = bucket.file(picture(organizationId, good.h as string));
        await bucket.file(`organizations/${organizationId}/products/${good.h}`).copy(copy, {metadata: {cacheControl: "public, max-age=31536000, immutable"}});
      } catch (error) {
        logger.warn("Shop picture not copied", {organizationId, product: good.i, error: error instanceof Error ? error.message : String(error)});
        delete good.h;
      }
    }));
  }
  const used = new Set(goods.map((good) => good.h));
  const unused = [...before].filter((file) => !used.has(file));
  await Promise.all(unused.map((file) => getStorage().bucket().file(picture(organizationId, file)).delete({ignoreNotFound: true}).catch(() => undefined)));
}

/**
 * Reads the chosen products at the till and makes the public copy. With a
 * copy less than a day old, only what changed since is read.
 */
async function copyGoods(organizationId: string, storeId: string, products: string[], before: Partial<ShopPage> | undefined, state: ShopState | undefined, now: number): Promise<Pick<ShopPage, "goods" | "stocks" | "copiedAt" | "fullAt">> {
  const shelf = storeRef(organizationId, storeId).collection("products");
  const aside = state?.aside ?? {};
  const full = !before?.fullAt || now - before.fullAt > FULL_COPY_HOURS * 3_600_000;
  const old = new Map(goodsOf({goods: before?.goods ?? ""}).map((good) => [good.i, good]));
  const stocks = full ? {} : stocksOf(before);
  const found = new Map<string, Data | null>();
  if (full) {
    const documents = products.length ? await shopDb().getAll(...products.map((id) => shelf.doc(id)), {fieldMask: FIELDS}) : [];
    for (const document of documents) found.set(document.id, document.data() ?? null);
  } else {
    // A minute of overlap: a sale that was being written during the last copy.
    const changed = await shelf.where("updatedAt", ">", Timestamp.fromMillis((before?.copiedAt ?? 0) - 60_000)).select(...FIELDS).get();
    for (const document of changed.docs) found.set(document.id, document.data());
  }
  const goods: Good[] = [];
  for (const id of products) {
    const product = found.get(id);
    if (product) stocks[id] = typeof product.stock === "number" ? product.stock : 0;
    const good = product ? goodOf(id, product, aside[id]) : product === null ? null : old.get(id) ?? null;
    if (good) goods.push(product ? good : {...good, a: freeStock({stock: stocks[id]}, aside[id]) > 0 ? 1 : 0});
  }
  await publishPictures(organizationId, goods, new Set([...old.values()].flatMap((good) => (good.h ? [good.h] : []))));
  return {goods: JSON.stringify(goods), stocks: JSON.stringify(stocks), copiedAt: now, fullAt: full ? now : before?.fullAt ?? now};
}

/** What everybody may see of a shop. */
export function publicPage(organizationId: string, storeId: string, page: ShopPage): Data {
  return {
    address: page.address, organizationId, storeId, name: page.name, phone: page.phone, district: page.district, city: page.city, timeZone: page.timeZone,
    receive: page.receive, paused: page.paused, hours: page.hours, pickup: page.pickup, areas: page.areas, goods: goodsOf(page), copiedAt: page.copiedAt,
  };
}

const copying = new Map<string, Promise<Data>>();

/** page {address}: for everybody. Makes the copy again when it is over 5 minutes old. */
export async function showPage(data: Data, now = Date.now()): Promise<Data> {
  const address = typeof data.address === "string" && /^[a-z0-9-]{3,70}$/.test(data.address) ? data.address : "";
  const place = address ? (await addressRef(address).get()).data() : undefined;
  if (!place) throw notHere();
  const [organizationId, storeId] = [String(place.organizationId), String(place.storeId)];
  const [tenant, saved, state] = await shopDb().getAll(tenantRef(organizationId), pageRef(organizationId, storeId), stateRef(organizationId, storeId));
  const page = saved.data() as ShopPage | undefined;
  if (!page || !page.receive || !takesOrders(organizationId, tenant.data())) throw notHere();
  if (now - page.copiedAt < COPY_MINUTES * 60_000) return publicPage(organizationId, storeId, page);
  // Several visitors at once: this server makes one copy.
  const running = copying.get(address) ?? (async () => {
    const copy = await copyGoods(organizationId, storeId, page.products, page, state.data() as ShopState | undefined, now);
    // Settings saved meanwhile have their own, newer copy.
    await shopDb().runTransaction(async (transaction) => {
      const latest = await transaction.get(saved.ref);
      if (latest.get("savedAt") === page.savedAt) transaction.update(saved.ref, {...copy});
    });
    return publicPage(organizationId, storeId, {...page, ...copy});
  })();
  copying.set(address, running);
  return running.finally(() => copying.delete(address));
}

// ------------------------------------------------------------ the manager

/** setup {storeId?}: the stores, and the settings of one of them. */
export async function setup(request: CallableRequest<unknown>, data: Data): Promise<Data> {
  const organizationId = idOf(data.organizationId);
  const canAllow = await isPlatformAdministrator(request);
  if (canAllow) {
    const tenant = await tenantRef(organizationId).get();
    const isManager = await managerOf(request, organizationId).then(() => true, () => false);
    if (!isManager) return {canAllow: true, allowed: tenant.get("shopOrders") === true, till: tenant.get("active") === true, stores: [], settings: null};
  }
  await managerOf(request, organizationId);
  const found = await tenantRef(organizationId).collection("stores").select("name", "kind").get();
  const stores = found.docs.filter((store) => (store.get("kind") ?? "store") === "store").map((store) => ({id: store.id, name: String(store.get("name") ?? "")}));
  const storeId = stores.find((store) => store.id === data.storeId)?.id ?? stores[0]?.id ?? "";
  const page = storeId ? (await pageRef(organizationId, storeId).get()).data() as ShopPage | undefined : undefined;
  const settings = page ? {...publicPage(organizationId, storeId, page), goods: undefined, products: page.products} : null;
  return {canAllow, allowed: true, till: true, stores, storeId, settings};
}

/** products {storeId}: every product of the store, and why some cannot be shown. */
export async function listProducts(request: CallableRequest<unknown>, data: Data): Promise<Data> {
  const [organizationId, storeId] = [idOf(data.organizationId), idOf(data.storeId)];
  await managerOf(request, organizationId);
  const found = await storeRef(organizationId, storeId).collection("products").select(...FIELDS).limit(3000).get();
  const products = found.docs.filter((product) => product.get("active") !== false).map((product) => {
    const values = product.data();
    const name = String(values.name ?? "");
    return {id: product.id, fr: String(values.nameFr || name), en: String(values.nameEn || name), price: Number(values.price ?? 0), available: freeStock(values, 0) > 0, why: whyNotSold(values)};
  });
  return {products};
}

/** save {storeId, ...settings}: checks everything, and makes the whole copy. */
export async function saveSettings(request: CallableRequest<unknown>, data: Data, now = Date.now()): Promise<Data> {
  const [organizationId, storeId] = [idOf(data.organizationId), idOf(data.storeId)];
  const {caller} = await managerOf(request, organizationId);
  const settings = readSettings((data.settings ?? {}) as Data);
  const store = storeRef(organizationId, storeId);
  const [found, before, state] = await shopDb().getAll(store, pageRef(organizationId, storeId), stateRef(organizationId, storeId));
  if (!found.exists || (found.get("kind") ?? "store") !== "store") throw new HttpsError("not-found", "Unknown shop.");

  const chosen = settings.products.length ? await shopDb().getAll(...settings.products.map((id) => store.collection("products").doc(id)), {fieldMask: FIELDS}) : [];
  const refused = chosen.filter((product) => product.exists && ["kind", "weight"].includes(whyNotSold(product.data() as Data))).map((product) => String(product.get("name") ?? ""));
  if (refused.length) {
    throw new ShopError("ZORD-SET-011", "These products cannot be ordered online at first (alcohol, tobacco, medicines, products by weight): {names}. Take them off the list.", {names: refused.slice(0, 5).join(", ")});
  }

  const old = before.data() as ShopPage | undefined;
  const timeZone = await timeZoneOf(organizationId)();
  // The products are read again in full, whatever the age of the last copy.
  const copy = await copyGoods(organizationId, storeId, settings.products, old ? {...old, fullAt: 0} : undefined, state.data() as ShopState | undefined, now);
  const address = old?.address || await newAddress(settings.name, organizationId, storeId);
  const page: ShopPage = {...settings, address, timeZone, ...copy, savedAt: now, savedBy: caller.uid};
  await before.ref.set(page);
  await recordOrganizationEvent(organizationId, caller, {
    id: `shop_orders_${storeId}_${now}`, action: "updated", entityType: "shop_orders", entityId: storeId, entityPath: before.ref.path, entityLabel: settings.name,
    summary: `Online orders of “${settings.name}” ${settings.receive ? (settings.paused ? "paused" : "open") : "off"}, ${settings.products.length} products shown`, severity: "info",
  });
  return {settings: {...publicPage(organizationId, storeId, page), goods: undefined, products: page.products}};
}

/** An address nobody has: the shop's name, then with a number. It never changes afterwards: it is on printed QR codes. */
async function newAddress(name: string, organizationId: string, storeId: string): Promise<string> {
  const base = addressOf(name);
  for (let count = 1; count <= 50; count++) {
    const address = count === 1 ? base : `${base}-${count}`;
    try {
      await addressRef(address).create({organizationId, storeId, at: Date.now()});
      return address;
    } catch (error) {
      if ((error as {code?: number}).code !== 6) throw error;
      const taken = (await addressRef(address).get()).data();
      if (taken?.organizationId === organizationId && taken.storeId === storeId) return address;
    }
  }
  throw new ShopError("ZORD-SET-012", "No free address was found for this name. Write the name of the shop with its district.");
}

/** pause {storeId, paused}: one button, at once. */
export async function pause(request: CallableRequest<unknown>, data: Data): Promise<Data> {
  const [organizationId, storeId] = [idOf(data.organizationId), idOf(data.storeId)];
  await managerOf(request, organizationId);
  const paused = data.paused === true;
  await pageRef(organizationId, storeId).update({paused}).catch((error) => {
    throw error?.code === 5 ? new ShopError("ZORD-SET-013", "Save the settings of the shop first.") : error;
  });
  return {paused};
}

/** allow {on}: a Zebron administrator switches orders on or off for an organization. */
export async function allow(request: CallableRequest<unknown>, data: Data): Promise<Data> {
  const organizationId = idOf(data.organizationId);
  if (!await isPlatformAdministrator(request)) throw new HttpsError("permission-denied", "Only Zebron administrators can do this.");
  const on = data.on === true;
  const tenant = await tenantRef(organizationId).get();
  if (on && (tenant.get("active") !== true || isDemoOrganization(organizationId) || (tenant.get("dataHome") ?? SHOP_DATABASE) !== SHOP_DATABASE)) {
    throw new ShopError("ZORD-ACC-004", "Online orders need Zebron POS switched on, in a real organization without a database of its own.");
  }
  if (tenant.exists) await tenant.ref.update({shopOrders: on});
  const profile = request.auth?.uid ? await getFirestore().doc(`users/${request.auth.uid}`).get() : null;
  await recordOrganizationEvent(organizationId, {
    uid: request.auth?.uid ?? "", name: String(profile?.get("displayName") ?? ""), email: String(profile?.get("email") ?? ""), role: "", isPlatformAdmin: true,
  }, {
    id: `shop_orders_allowed_${Date.now()}`, action: on ? "enabled" : "disabled", entityType: "shop_orders", entityId: organizationId, entityPath: tenant.ref.path, entityLabel: "Online orders",
    summary: `Online orders switched ${on ? "on" : "off"} by Zebron`, severity: "notice",
  });
  return {allowed: on};
}

/** The addresses and public pictures of an organization whose till data is deleted. Its orders and settings go with its stores. */
export async function deleteShopPages(organizationId: string): Promise<void> {
  const pages = await shopDb().collection("shopPages").where("organizationId", "==", organizationId).get();
  if (pages.empty) return;
  await Promise.all(pages.docs.map((page) => page.ref.delete()));
  await getStorage().bucket().deleteFiles({prefix: pictureFolder(organizationId)});
}
