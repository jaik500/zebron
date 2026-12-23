/* eslint-disable max-len */
/**
 * Book values and the figures for dashboards (ZEB-INV-ARC-001 sections 6.4
 * and 4): the value of each piece of equipment is worked out when somebody
 * asks and never stored; the figures are one document a day, made of counts,
 * so no dashboard reads the register.
 */
import {FieldValue, Query} from "firebase-admin/firestore";
import {Context, need} from "./inventory-context";
import {CURRENCIES, Data, InventoryError, RANK, cleanDate} from "./inventory-core";
import {Home, today} from "./inventory-store";

/** Above this, the report covers the first ones and says so. */
export const MAX_VALUED = 5000;
const IN_USE = ["in_stock", "assigned", "in_repair", "returned"];

/** Whole months from one date to another; 0 when it is in the future. */
export function monthsBetween(from: string, to: string): number {
  const [y1, m1, d1] = from.split("-").map(Number);
  const [y2, m2, d2] = to.split("-").map(Number);
  return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0));
}

/** Straight line, by whole months, never below the value left at the end; null when something is not known. */
export function bookValue(ci: Data, type: Data | undefined, day: string): number | null {
  const life = (ci.lifeYears ?? type?.lifeYears ?? null) as number | null;
  if (typeof ci.cost !== "number" || !ci.purchasedAt || !life) return null;
  const residual = (ci.cost * Number(ci.residualPct ?? type?.residualPct ?? 0)) / 100;
  const value = ci.cost - ((ci.cost - residual) * monthsBetween(String(ci.purchasedAt), day)) / (life * 12);
  return Math.round(Math.max(residual, value) * 100) / 100;
}

/** The equipment in use now, each with its cost and book value on a day. One read for each piece. */
async function valueReport(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {tenant} = context.home;
  const day = cleanDate(data.date, "Date") || today();
  if (day < "2000-01-01" || day > `${Number(today().slice(0, 4)) + 20}-12-31`) throw new InventoryError("ZINV-AST-003", "Choose a date between 2000 and 20 years from now.", "invalid-argument");
  const [items, types] = await Promise.all([
    tenant.collection("cis").where("class", "==", "equipment").where("status", "in", IN_USE).limit(MAX_VALUED + 1)
      .select("name", "tag", "typeId", "storeId", "status", "cost", "currency", "purchasedAt", "lifeYears", "residualPct").get(),
    tenant.collection("types").get(),
  ]);
  const typeOf = new Map(types.docs.map((item) => [item.id, item.data() as Data]));
  const rows = items.docs.slice(0, MAX_VALUED)
    // Bought after that day: it was not there yet.
    .filter((item) => !item.get("purchasedAt") || String(item.get("purchasedAt")) <= day)
    .map((item) => {
      const ci = item.data() as Data;
      return {
        id: item.id, name: ci.name, tag: ci.tag ?? "", typeId: ci.typeId ?? "", storeId: ci.storeId ?? "", status: ci.status,
        cost: typeof ci.cost === "number" ? ci.cost : null, currency: CURRENCIES.includes(ci.currency as never) ? ci.currency : "XAF",
        purchasedAt: ci.purchasedAt ?? "", value: bookValue(ci, typeOf.get(String(ci.typeId)), day),
      };
    });
  return {date: day, rows, more: items.size > MAX_VALUED};
}

/** daily/figures: counts only (one read each), and what the stock summaries say already. */
export async function writeFigures(home: Home, summaries: Data[], attention: number): Promise<void> {
  const cis = home.tenant.collection("cis");
  const count = async (query: Query) => (await query.count().get()).data().count;
  const equipment = ["in_stock", "assigned", "in_repair", "returned", "lost"];
  const [settings, orders, requests, down, ...byStatus] = await Promise.all([
    home.tenant.collection("settings").doc("inventory").get(),
    count(home.tenant.collection("purchaseOrders").where("status", "in", ["issued", "partly_received"])),
    count(home.tenant.collection("requests").where("status", "==", "submitted")),
    count(cis.where("status", "==", "down")),
    ...equipment.map((status) => count(cis.where("status", "==", status))),
  ]);
  const sum = (field: string) => summaries.reduce((total, summary) => total + Number(summary[field] ?? 0), 0);
  await home.tenant.collection("daily").doc("figures").set({
    day: today(), currency: settings.get("currency") ?? "XAF",
    stockValue: sum("value"), low: sum("low"), expiring: sum("expiringCount"), orders, requests, down, attention,
    equipment: Object.fromEntries(equipment.map((status, index) => [status, byStatus[index]])),
    at: FieldValue.serverTimestamp(),
  });
}

export const VALUE_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {valueReport};
