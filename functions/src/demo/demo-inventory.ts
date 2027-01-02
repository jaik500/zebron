/* eslint-disable max-len */
/**
 * The example set of Zebron Assets & Inventory (ZEB-PLT-ARC-011 section 5): a
 * small invented supermarket. Everything is made through the application's own
 * actions, so the records always have the form its pages expect.
 *
 * All names, addresses and numbers are invented. Codes start with 200, the
 * range shops use inside their own walls: no maker's barcode.
 */
import {accessOf} from "../application-access-core";
import {INVENTORY_ACTIONS} from "../inventory/inventory-action";
import {Context} from "../inventory/inventory-context";
import {Data, RANK} from "../inventory/inventory-core";
import {Home} from "../inventory/inventory-store";
import {OrganizationCaller} from "../organization-caller";

export type DemoLanguage = "en" | "fr";

/** Bump when the examples change: a demo says which one filled it. */
export const INVENTORY_SET_VERSION = 2;

const CATEGORIES = {
  grocery: {fr: "Épicerie", en: "Groceries"},
  drinks: {fr: "Boissons", en: "Drinks"},
  fresh: {fr: "Frais", en: "Fresh food"},
  home: {fr: "Maison et hygiène", en: "Home and hygiene"},
} as const;

/** `cost` in CFA francs; `shop` and `min`: in stock and at least, in the shop. */
interface Product {id: string; fr: string; en: string; category: keyof typeof CATEGORIES; cost: number; shop: number; min: number; unit?: "kg"}

const product = (id: string, fr: string, en: string, category: Product["category"], cost: number, shop: number, min: number, unit?: "kg"): Product =>
  ({id, fr, en, category, cost, shop, min, ...(unit ? {unit} : {})});

export const PRODUCTS: Product[] = [
  product("oil", "Huile végétale 1 L", "Vegetable oil 1 L", "grocery", 1300, 6, 12),
  product("rice", "Riz parfumé 5 kg", "Fragrant rice 5 kg", "grocery", 2900, 40, 10),
  product("sugar", "Sucre 1 kg", "Sugar 1 kg", "grocery", 750, 35, 10),
  product("salt", "Sel fin 500 g", "Fine salt 500 g", "grocery", 150, 60, 15),
  product("flour", "Farine de blé 1 kg", "Wheat flour 1 kg", "grocery", 550, 30, 10),
  product("pasta", "Spaghetti 500 g", "Spaghetti 500 g", "grocery", 350, 80, 20),
  product("tomato-paste", "Concentré de tomate 400 g", "Tomato paste 400 g", "grocery", 600, 45, 12),
  product("sardines", "Sardines à l’huile 125 g", "Sardines in oil 125 g", "grocery", 480, 70, 20),
  product("milk-powder", "Lait en poudre 400 g", "Milk powder 400 g", "grocery", 2100, 4, 6),
  product("coffee", "Café soluble 50 g", "Instant coffee 50 g", "grocery", 900, 25, 8),
  product("tea", "Thé noir, 25 sachets", "Black tea, 25 bags", "grocery", 500, 28, 8),
  product("biscuits", "Biscuits 200 g", "Biscuits 200 g", "grocery", 300, 90, 25),
  product("water", "Eau minérale 1,5 L", "Mineral water 1.5 L", "drinks", 300, 96, 24),
  product("soda", "Boisson gazeuse 1,5 L", "Soft drink 1.5 L", "drinks", 780, 48, 12),
  product("juice", "Jus d’ananas 1 L", "Pineapple juice 1 L", "drinks", 850, 30, 10),
  product("malt", "Boisson maltée 33 cl", "Malt drink 33 cl", "drinks", 420, 72, 24),
  product("eggs", "Œufs, plateau de 30", "Eggs, tray of 30", "fresh", 1900, 12, 5),
  product("tomatoes", "Tomates", "Tomatoes", "fresh", 550, 18.5, 5, "kg"),
  product("onions", "Oignons", "Onions", "fresh", 400, 24, 8, "kg"),
  product("plantain", "Plantain", "Plantain", "fresh", 350, 31, 10, "kg"),
  product("yoghurt", "Yaourt nature 125 g", "Plain yoghurt 125 g", "fresh", 220, 40, 12),
  product("soap", "Savon de lessive 1 kg", "Laundry soap 1 kg", "home", 1450, 24, 6),
  product("detergent", "Détergent en poudre 500 g", "Washing powder 500 g", "home", 800, 32, 10),
  product("tissue", "Papier hygiénique, 4 rouleaux", "Toilet paper, 4 rolls", "home", 650, 50, 15),
  product("toothpaste", "Dentifrice 75 ml", "Toothpaste 75 ml", "home", 480, 36, 10),
  product("candles", "Bougies, paquet de 6", "Candles, pack of 6", "home", 350, 3, 8),
];

const DEPOT = "demo-depot";
const BISCUITS_DAMAGED = 4;

/** A day so many days from today (negative: before), as the forms send it. */
const day = (from: number, now: number): string => new Date(now + from * 86_400_000).toISOString().slice(0, 10);

/** The same work for many, a few at a time. */
export async function each<T>(items: readonly T[], work: (item: T, index: number) => Promise<unknown>, atOnce = 6): Promise<void> {
  for (let start = 0; start < items.length; start += atOnce) {
    await Promise.all(items.slice(start, start + atOnce).map((item, index) => work(item, start + index)));
  }
}

const invented = (uid: string, name: string, role: string): OrganizationCaller => ({uid, name, email: "", role, isPlatformAdmin: false});

/**
 * Writes the example. The demo must be empty, with its tenant document
 * written (syncPosTenant). `shopId`: a new one at every filling, so that a
 * sale a till made before "Start again" finds no product and is refused.
 */
export async function fillInventory(home: Home, language: DemoLanguage, currency: string, shopId: string, now = Date.now()): Promise<void> {
  const say = (fr: string, en: string) => (language === "fr" ? fr : en);
  // The list is in CFA francs; another currency gets small round amounts.
  const money = (xaf: number) => (currency === "XAF" ? xaf : Math.max(0.5, Math.round(xaf / 300) / 2));
  const access = accessOf("assets-inventory", null);
  const as = (caller: OrganizationCaller, rank: number) => async (op: string, data: Data = {}) => {
    try {
      return await INVENTORY_ACTIONS[op]({home, caller, rank, deletingRank: rank, access, inventory: true, pos: false} as Context, data);
    } catch (error) {
      // Says which step of the example is wrong.
      throw new Error(`Example, ${op} ${JSON.stringify(data).slice(0, 200)}: ${error instanceof Error ? error.message : error}`);
    }
  };
  const manager = as(invented("demo-manager", "Estelle Exemple", "org_owner"), RANK.owner);
  const storekeeper = as(invented("demo-staff", "Bruno Exemple", "org_staff"), RANK.staff);

  await manager("setup", {tagPrefix: "DEMO", currency});
  // Fixed ids, so the rest of the example can name the places.
  const stores = home.tenant.collection("stores");
  for (const place of [
    {id: shopId, name: say("Magasin du centre", "Town shop"), kind: "store", address: say("Rue de l’Exemple 1", "1 Example Street")},
    {id: DEPOT, name: say("Réserve", "Stock room"), kind: "warehouse", address: say("Rue de l’Exemple 3", "3 Example Street")},
  ]) {
    const {storeId} = await manager("saveLocation", {name: place.name, kind: place.kind, address: place.address});
    const made = await stores.doc(String(storeId)).get();
    await stores.doc(place.id).set(made.data() ?? {});
    await made.ref.delete();
  }
  await manager("saveSettings", {
    tagPrefix: "DEMO", currency, projects: [],
    teams: [{id: "demo-till", name: say("Équipe des caisses", "Till team")}, {id: "demo-office", name: say("Bureau", "Office")}],
  });

  await each([
    {id: "demo-wholesale", name: say("Grossiste Exemple", "Example Wholesale"), days: 3},
    {id: "demo-drinks", name: say("Boissons Exemple", "Example Drinks"), days: 2},
    {id: "demo-tech", name: say("Informatique Exemple", "Example Computers"), days: 10},
  ], (supplier) => manager("saveSupplier", {
    supplierId: supplier.id,
    supplier: {name: supplier.name, leadTimeDays: supplier.days, currency, paymentTerms: say("30 jours", "30 days"), contact: say("Service des ventes", "Sales desk")},
  }));

  await each(PRODUCTS, (item, index) => manager("saveStockItem", {
    itemId: item.id,
    item: {
      nameFr: item.fr, nameEn: item.en, category: CATEGORIES[item.category][language], unit: item.unit ?? "unit", costPrice: money(item.cost),
      barcodes: [`200${String(index + 1).padStart(10, "0")}`],
      ...(item.category === "drinks" ? {purchaseUnit: say("Carton de 12", "Case of 12"), perPurchaseUnit: 12} : {}),
    },
  }));
  await each(PRODUCTS, (item) => manager("savePrice", {
    supplierId: item.category === "drinks" ? "demo-drinks" : "demo-wholesale", itemId: item.id, unitPrice: money(item.cost), currency,
  }));

  // What arrived, then what happened to it: every line has its history.
  const opening = say("Livraison", "Delivery");
  await manager("stockMove", {
    kind: "received", storeId: shopId, requestId: "demo-opening-shop", note: opening,
    lines: PRODUCTS.map((item) => ({itemId: item.id, qty: item.shop + (item.id === "biscuits" ? BISCUITS_DAMAGED : 0), unitCost: money(item.cost)})),
  });
  await manager("stockMove", {
    kind: "received", storeId: DEPOT, requestId: "demo-opening-depot", note: opening,
    lines: PRODUCTS.filter((item) => item.category !== "fresh").map((item) => ({itemId: item.id, qty: 48, unitCost: money(item.cost)})),
  });
  // A product made by an arrival has the id of its item.
  await manager("stockMove", {
    kind: "damaged", storeId: shopId, requestId: "demo-damaged", note: say("Carton mouillé", "Wet carton"),
    lines: [{productId: "biscuits", qty: BISCUITS_DAMAGED}],
  });
  await each(PRODUCTS, (item) => manager("saveLevels", {storeId: shopId, productId: item.id, min: item.min, max: item.min * 5}));

  // One order that arrived in part, one on its way, and one request that waits for an answer.
  const cost = (itemId: string) => money(PRODUCTS.find((item) => item.id === itemId)?.cost ?? 0);
  const ask = (requestId: string, reason: string, lines: {itemId: string; qty: number}[]) => storekeeper("saveRequest", {
    requestId, submit: true, request: {storeId: shopId, reason, currency, lines: lines.map((line) => ({...line, unitPrice: cost(line.itemId)}))},
  });
  const buy = async (requestId: string, reason: string, lines: {itemId: string; qty: number}[], supplierId: string): Promise<string> => {
    await ask(requestId, reason, lines);
    const {poIds} = await manager("decideRequest", {requestId, decision: "approve", step: 0, round: 1, createOrders: true, suppliers: lines.map(() => supplierId)});
    const poId = String((poIds as string[])[0]);
    await manager("issueOrder", {poId});
    return poId;
  };
  const partly = await buy("demo-request-1", say("Réassort de la semaine", "Weekly restock"), [{itemId: "sugar", qty: 20}, {itemId: "flour", qty: 20}], "demo-wholesale");
  await manager("receiveOrder", {poId: partly, requestId: "demo-receipt-1", lines: [{index: 0, qty: 20}]});
  await buy("demo-request-2", say("Boissons pour le week-end", "Drinks for the weekend"), [{itemId: "water", qty: 48}, {itemId: "soda", qty: 24}], "demo-drinks");
  await ask("demo-request-3", say("Stock bas", "Low stock"), [{itemId: "oil", qty: 48}, {itemId: "milk-powder", qty: 24}]);

  // A count that waits for somebody to start it.
  await manager("createCount", {requestId: "demo-count", type: "cycle", category: CATEGORIES.fresh[language], storeId: shopId, note: say("Comptage du vendredi", "Friday count")});

  const equipment: {id: string; type: string; name: string; place: string; cost: number; team?: string; more: Data}[] = [
    {id: "demo-tablet", type: "tablet", name: say("Tablette de la caisse 1", "Tablet of till 1"), place: shopId, cost: 120_000, team: "demo-till", more: {purchasedAt: day(-345, now), warrantyEnd: day(20, now)}},
    {id: "demo-printer", type: "printer", name: say("Imprimante à tickets", "Receipt printer"), place: shopId, cost: 65_000, more: {purchasedAt: day(-200, now), warrantyEnd: day(165, now)}},
    {id: "demo-laptop", type: "laptop", name: say("Ordinateur du bureau", "Office laptop"), place: shopId, cost: 350_000, team: "demo-office", more: {purchasedAt: day(-400, now), warrantyEnd: day(330, now)}},
    {id: "demo-generator", type: "other-equipment", name: say("Groupe électrogène", "Generator"), place: DEPOT, cost: 900_000, more: {purchasedAt: day(-700, now), serviceEveryMonths: 6, nextServiceAt: day(5, now)}},
    {id: "demo-fridge", type: "other-equipment", name: say("Vitrine réfrigérée", "Display fridge"), place: shopId, cost: 650_000, more: {purchasedAt: day(-500, now), serviceEveryMonths: 12, nextServiceAt: day(90, now)}},
    {id: "demo-van", type: "vehicle", name: say("Camionnette de livraison", "Delivery van"), place: DEPOT, cost: 6_500_000, more: {purchasedAt: day(-900, now), insuranceEnd: day(25, now), serviceEveryMonths: 6, nextServiceAt: day(40, now)}},
    {id: "demo-internet", type: "network", name: say("Ligne internet", "Internet line"), place: shopId, cost: 25_000, more: {}},
    {id: "demo-broken", type: "printer", name: say("Imprimante du bureau", "Office printer"), place: shopId, cost: 80_000, more: {purchasedAt: day(-600, now)}},
  ];
  // One after the other: each takes the next number of its kind.
  for (const item of equipment) {
    const {items} = await manager("createCi", {requestId: item.id, ci: {typeId: item.type, name: item.name, storeId: item.place, cost: money(item.cost), currency, ...item.more}});
    const ciId = String((items as {ciId: string}[])[0].ciId);
    if (item.team) await manager("move", {ciId, move: "assign", target: {kind: "team", id: item.team}});
    if (item.id === "demo-broken") await manager("move", {ciId, move: "repair_out", note: say("N’imprime plus en noir", "No longer prints black")});
  }
}
