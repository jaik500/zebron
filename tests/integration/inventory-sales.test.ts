/**
 * Sales performance (ZEB-POS-ARC-003): the real inventoryAction against the
 * Firestore emulator, with records written as the till writes them.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/inventory-sales.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { Timestamp, getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { inventoryAction } from "../../functions/src/inventory/inventory-action";
import { checkStore } from "../../functions/src/inventory/inventory-sales";
import { dataHome } from "../../functions/src/inventory/inventory-store";
import { syncPosTenant } from "../../functions/src/pos-tenants";

const ORG = "org_sales";
type Result = Record<string, any>;
const call = (uid: string, op: string, data: Record<string, unknown> = {}) =>
  (inventoryAction as any).run({ auth: { uid, token: { name: uid } }, data: { organizationId: ORG, op, ...data }, rawRequest: {} }) as Promise<Result>;
const refusal = (promise: Promise<unknown>) => promise.then(() => "accepted", (error: any) => String(error?.details?.id ?? error?.code ?? error));

const pos = () => getFirestore("zebron-pos");
const shop = (id = "shop") => pos().doc(`tenants/${ORG}/stores/${id}`);
/** 26 December 2026, 15:30 in Douala: figures go up to 15:00. */
const NOW = "2026-12-26T14:30:00Z";
const at = (day: string, hour: number) => new Date(`${day}T${String(hour - 1).padStart(2, "0")}:10:00Z`);
let arrival = 0;

async function sell(id: string, made: Date, total: number, more: Record<string, unknown> = {}, arrived = new Date(Date.parse("2026-12-26T10:00:00Z") + arrival++)) {
  await shop().collection("sales").doc(id).set({
    register: "C1", cashierId: "staff", cashierName: "Amina", clientCreatedAt: made.toISOString(), createdAt: Timestamp.fromDate(arrived), totals: { total },
    lines: [{ productId: "rice", name: "Riz", unit: "unit", qty: 1, unitPrice: total, total }], payments: [{ method: "cash", amount: total }], ...more,
  });
}
const later = (time: string) => vi.setSystemTime(new Date(time));
const sum = (answer: Result, range = "now", figure = 3) =>
  answer.stores.flatMap((store: Result) => store.figures[range]).flatMap((bucket: Result) => bucket.rows).reduce((all: number, row: number[]) => all + row[figure], 0);
const ask = async (period: string, more: Record<string, unknown> = {}, uid = "manager") => {
  for (;;) {
    const answer = await call(uid, "salesFigures", { period, ...more });
    if (!answer.preparing) return answer;
  }
};
const product = async (day: string) => JSON.parse((await shop().collection("salesDays").doc(day).get()).get("data")).products.rice;

describe("sales performance", () => {
  beforeAll(() => {
    // Every test empties the database: only ever the emulator started for this run.
    if (!process.env.FIREBASE_EMULATOR_HUB) throw new Error("Run this through firebase emulators:exec.");
  });
  afterAll(async () => {
    vi.useRealTimers();
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });
  beforeEach(async () => {
    // Emptying the database paces itself by the clock, so it needs the real one.
    vi.useRealTimers();
    const db = getFirestore();
    for (const database of [db, pos()]) await Promise.all((await database.listCollections()).map((collection) => database.recursiveDelete(collection)));
    await Promise.all([
      db.doc(`organizations/${ORG}`).set({ name: "Zebron Douala", status: "active", active: true, country: "CM", timeZone: "Africa/Douala" }),
      db.doc(`organizations/${ORG}/applications/pos`).set({ status: "active" }),
      ...(["owner", "manager", "staff", "member"] as const).map((role) =>
        db.doc(`organizationMemberships/${role}_${ORG}`).set({ userId: role, organizationId: ORG, role: `org_${role}`, active: true })),
      shop().set({ name: "Akwa" }),
      shop("depot").set({ name: "Depot", kind: "warehouse" }),
      shop().collection("products").doc("rice").set({ name: "Riz", cost: 600 }),
    ]);
    await syncPosTenant(ORG);
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(NOW) });
  });

  it("is for managers and above, and only with Zebron POS on", async () => {
    expect(await refusal(call("staff", "salesFigures", { period: "7" }))).toBe("ZINV-ACC-003");
    expect(await refusal(call("staff", "salesExported", {}))).toBe("ZINV-ACC-003");
    expect(await refusal(call("member", "salesFigures", { period: "7" }))).toBe("ZINV-ACC-003");
    expect(await refusal(call("manager", "salesFigures", { period: "custom", from: "2026-12-20", to: "2026-12-10" }))).toBe("ZINV-SAL-001");
    expect((await ask("7")).stores).toEqual([]);
    await getFirestore().doc(`organizations/${ORG}/applications/pos`).set({ status: "suspended" });
    await syncPosTenant(ORG);
    expect(await refusal(call("manager", "salesFigures", { period: "7" }))).toBe("ZINV-ACC-001");
  });

  it("counts each sale once, and late ones on the day they were made", async () => {
    await sell("a", at("2026-12-26", 9), 1000);
    await sell("b", at("2026-12-25", 9), 2000);
    let answer = await ask("7");
    expect([answer.today, answer.ranges.hour, answer.step]).toEqual(["2026-12-26", 15, "day"]);
    expect(answer.stores.map((store: Result) => [store.name, store.first.day, store.names])).toEqual([["Akwa", "2026-12-25", { staff: "Amina" }]]);
    expect(sum(answer)).toBe(3000);
    expect(sum(await ask("7"))).toBe(3000);
    // An offline till sends a sale of the 24th an hour later.
    later("2026-12-26T15:30:00Z");
    await sell("late", at("2026-12-24", 18), 500, {}, new Date("2026-12-26T15:00:00Z"));
    answer = await ask("7");
    expect(sum(answer)).toBe(3500);
    expect(answer.stores[0].figures.now.map((bucket: Result) => bucket.key)).toEqual(["2026-12-24", "2026-12-25", "2026-12-26"]);
    expect(answer.stores[0].first.day).toBe("2026-12-24");
  });

  it("agrees with a closed day, and shows what came after the close", async () => {
    await sell("a", at("2026-12-25", 9), 1000);
    await shop().collection("dayCloses").doc("2026-12-25_C1").set({ day: "2026-12-25", register: "C1", total: 1000, difference: -200, closedAt: Timestamp.fromDate(new Date("2026-12-25T20:00:00Z")) });
    await shop().collection("refunds").doc("r").set({ register: "C1", by: "manager", byName: "Paul", total: 400, lines: [], clientAt: at("2026-12-25", 11).toISOString(), at: Timestamp.fromDate(at("2026-12-25", 11)) });
    await shop().collection("tillEvents").doc("e").set({ type: "sale_cancelled", register: "C1", by: "staff", byName: "Amina", value: 900, clientAt: at("2026-12-25", 12).toISOString(), at: Timestamp.fromDate(at("2026-12-25", 12)) });
    await sell("b", at("2026-12-25", 20), 300);
    const [day] = (await ask("7")).stores[0].figures.now;
    expect(day.closes).toEqual({ C1: [200, 0, 0, 300] });
    expect(day.rows).toEqual([["C1", "staff", 2, 1300, 1300, 0, 0, 0, 0, 1, 900, 0, 0], ["C1", "manager", 0, 0, 0, 0, 0, 1, 400, 0, 0, 0, 0]]);
  });

  it("counts a long history in groups, once, also when two managers open the page together", async () => {
    const batches = [pos().batch(), pos().batch(), pos().batch()];
    for (let index = 0; index < 1000; index++) {
      // Many of the same moment: the order of arrival alone does not tell them apart.
      const made = new Date(Date.parse("2026-11-01T09:00:00Z") + (index % 50) * 86_400_000);
      batches[index % 3].set(shop().collection("sales").doc(`s${index}`), {
        register: index % 2 ? "C1" : "C2", cashierId: "staff", cashierName: "Amina", clientCreatedAt: made.toISOString(), createdAt: Timestamp.fromDate(new Date("2026-12-26T10:00:00Z")),
        totals: { total: 10 }, lines: [], payments: [],
      });
    }
    await Promise.all(batches.map((batch) => batch.commit()));
    const answers = await Promise.all([ask("year"), ask("year", {}, "owner")]);
    expect(answers.map((answer) => [sum(answer), sum(answer, "now", 2)])).toEqual([[10_000, 1000], [10_000, 1000]]);
    expect(answers[0].step).toBe("month");
  }, 60_000);

  it("keeps the day's cost of a product, never today's cost for an old sale", async () => {
    await getFirestore().doc(`organizations/${ORG}/applications/assets-inventory`).set({ status: "active" });
    await syncPosTenant(ORG);
    await sell("a", at("2026-12-26", 9), 1000);
    await sell("old", at("2026-12-10", 9), 1000);
    await ask("7");
    expect(await product("2026-12-26")).toEqual(["Riz", "unit", 1, 1000, 0, 0, 600]);
    expect(await product("2026-12-10")).toEqual(["Riz", "unit", 1, 1000, 0, 0, null]);
  });

  it("finds and corrects a day that does not add up", async () => {
    await sell("a", at("2026-12-22", 9), 1000);
    await sell("b", at("2026-12-22", 23), 700);
    await sell("other", at("2026-12-23", 1), 50);
    await ask("7");
    const { home } = await dataHome(ORG);
    expect(await checkStore(home, shop() as never, "2026-12-26")).toBe(0);
    const month = shop().collection("salesMonths").doc("2026-12");
    const stored = JSON.parse((await month.get()).get("data"));
    stored.days["22"].rows = [];
    await month.set({ data: JSON.stringify(stored) });
    expect(await checkStore(home, shop() as never, "2026-12-26")).toBe(1);
    expect(sum(await ask("7"))).toBe(1750);
  });

  it("writes in the history that the figures were saved in a file", async () => {
    await call("manager", "salesExported", { from: "2026-12-01", to: "2026-12-26" });
    const events = await getFirestore().collectionGroup("auditEvents").get();
    const all = events.empty ? (await Promise.all((await getFirestore().doc(`organizations/${ORG}`).listCollections()).map((collection) => collection.get()))).flatMap((found) => found.docs) : events.docs;
    expect(all.some((event) => event.get("summary") === "Sales figures saved in a file: 2026-12-01 to 2026-12-26")).toBe(true);
  });
});
