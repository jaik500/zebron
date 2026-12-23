/**
 * Zebron Assets & Inventory phase 1b (ZEB-INV-ARC-001 section 9): the real
 * support ticket functions and inventoryAction, against the Firestore
 * emulator. No email leaves: the sender is replaced.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/inventory-tickets.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mail = vi.hoisted(() => ({ sent: 0 }));
vi.mock("../../functions/src/environment", async (original) => ({
  ...(await original<object>()),
  resendFetch: async () => {
    mail.sent++;
    return new Response("{}", { status: 200 });
  },
}));
vi.mock("../../functions/node_modules/firebase-admin/lib/esm/auth/index.js", () => ({
  getAuth: () => ({
    getUser: async (uid: string) => ({ uid, email: `${uid}@example.test` }),
    getUserByEmail: async (email: string) => {
      if (email === "member@example.test") return { uid: "member", emailVerified: true };
      throw new Error("not found");
    },
  }),
}));

import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { inventoryAction } from "../../functions/src/inventory/inventory-action";
import { syncPosTenant } from "../../functions/src/pos-tenants";
import { addSupportTicketMessage, createSupportTicket, getSupportTicket, updateSupportTicket } from "../../functions/src/support-tickets";

const ORG = "org_tkt";
const OTHER = "org_other";
type Result = Record<string, any>;

const run = (fn: unknown, uid: string, data: Record<string, unknown>) =>
  (fn as any).run({ auth: { uid, token: { name: uid, email: `${uid}@example.test`, email_verified: true } }, data, rawRequest: { headers: {} } }) as Promise<Result>;
const call = (uid: string, op: string, data: Record<string, unknown> = {}, organizationId = ORG) => run(inventoryAction, uid, { organizationId, op, ...data });
const report = (uid: string, ciIds: unknown, extra: Record<string, unknown> = {}) => run(createSupportTicket, uid, {
  subject: "Problem with HP ProBook", description: "It does not start since this morning.", category: "technical_issue", priority: "high",
  organizationId: ORG, handledBy: "organization", ciIds, ...extra,
});
const change = (uid: string, ticketId: string, data: Record<string, unknown>) => run(updateSupportTicket, uid, { ticketId, ...data });

async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: any) {
    return String(error?.details?.id ?? error?.code ?? error);
  }
  throw new Error("Expected a refusal");
}

const pos = () => getFirestore("zebron-pos");
const tenant = (id = ORG) => pos().doc(`tenants/${id}`);
const ci = async (id: string) => (await tenant().collection("cis").doc(id).get()).data() as Result;
const ticket = async (id: string) => (await getFirestore().doc(`supportTickets/${id}`).get()).data() as Result;
const add = async (requestId: string, uid = "manager", organizationId = ORG) =>
  (await call(uid, "createCi", { requestId, ci: { typeId: "laptop", name: "HP ProBook", serial: requestId, storeId: "akwa" } }, organizationId)).items[0].ciId as string;
const give = (ciId: string) => call("manager", "move", { ciId, move: "assign", target: { kind: "person", id: "e1" } });

describe("tickets linked to items", () => {
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
    process.env.RESEND_API_KEY ||= "test";
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  beforeEach(async () => {
    const db = getFirestore();
    for (const database of [db, pos()]) await Promise.all((await database.listCollections()).map((collection) => database.recursiveDelete(collection)));
    const member = (uid: string, role: string, org = ORG) => db.doc(`organizationMemberships/${uid}_${org}`).set({ userId: uid, organizationId: org, role, active: true });
    await Promise.all([
      ...[ORG, OTHER].flatMap((org) => [
        db.doc(`organizations/${org}`).set({ name: org, status: "active", active: true, country: "CM" }),
        db.doc(`organizations/${org}/applications/assets-inventory`).set({ status: "active" }),
      ]),
      ...(["admin", "manager", "staff", "member"] as const).map((role) => member(role, `org_${role}`)),
      member("stranger", "org_admin", OTHER),
      db.doc(`organizations/${ORG}/employees/e1`).set({ name: "Marie Ngo", email: "member@example.test", jobTitle: "Technician", endDate: null }),
    ]);
    for (const [org, uid] of [[ORG, "admin"], [OTHER, "stranger"]]) {
      await syncPosTenant(org);
      await call(uid, "setup", { tagPrefix: "zb", currency: "XAF" }, org);
      await tenant(org).collection("stores").doc("akwa").set({ name: "Akwa office", kind: "office" });
    }
    mail.sent = 0;
  });

  it("lets a member report a problem with their own equipment only", async () => {
    const [own, other] = [await add("own"), await add("other")];
    await give(own);
    expect(await refusal(report("member", [other]))).toBe("ZINV-TKT-003");
    expect((await getFirestore().collection("supportTickets").get()).size).toBe(0);

    const { ticketId } = await report("member", [own]);
    expect(await ticket(ticketId)).toMatchObject({ organizationId: ORG, handledBy: "organization", priority: "high", ciIds: [own], ciLinks: [{ ciId: own, name: "HP ProBook", class: "equipment" }] });
    expect((await ci(own)).tickets).toMatchObject({ open: 1, total: 1, thisYear: 1, repairThisYear: 0 });
    // The requester sees what the ticket is about.
    expect((await run(getSupportTicket, "member", { ticketId })).ticket.items).toMatchObject([{ ciId: own, name: "HP ProBook" }]);
  });

  it("refuses items of another organization, personal ones to staff, and more than ten", async () => {
    const [mine, personal, foreign] = [await add("mine"), await add("personal"), await add("foreign", "stranger", OTHER)];
    await give(personal);
    expect(await refusal(report("manager", [foreign]))).toBe("ZINV-TKT-001");
    expect(await refusal(report("staff", [personal]))).toBe("ZINV-ACC-002");
    expect(await refusal(report("manager", ["../x"]))).toBe("ZINV-TKT-001");
    expect(await refusal(report("manager", Array.from({ length: 11 }, (_, index) => `x${index}`)))).toBe("ZINV-TKT-002");

    // The eleventh added later is refused too; the same one twice counts once.
    const ten = (await call("manager", "createCi", { requestId: "ten", ci: { typeId: "laptop", name: "Ten", storeId: "akwa" }, serials: Array.from({ length: 10 }, (_, index) => `T${index}`) })).items.map((item: Result) => item.ciId);
    const { ticketId } = await report("manager", [...ten, ten[0]]);
    expect((await ticket(ticketId)).ciIds).toHaveLength(10);
    expect(await refusal(change("manager", ticketId, { linkCi: mine }))).toBe("ZINV-TKT-002");
  });

  it("links and unlinks for staff and above, writes it in the ticket, and sends no email for it", async () => {
    const id = await add("a");
    const { ticketId } = await report("member", undefined);
    mail.sent = 0;
    expect(await refusal(change("member", ticketId, { linkCi: id }))).toBe("ZINV-ACC-003");
    expect((await change("manager", ticketId, { linkCi: id })).items).toMatchObject([{ ciId: id }]);
    await change("manager", ticketId, { linkCi: id });
    expect((await ci(id)).tickets).toMatchObject({ open: 1, total: 1 });
    expect((await change("manager", ticketId, { unlinkCi: id })).items).toEqual([]);
    expect((await ci(id)).tickets).toMatchObject({ open: 0, total: 0, thisYear: 0 });
    const lines = (await getFirestore().collection(`supportTickets/${ticketId}/messages`).where("kind", "==", "event").get()).docs.map((item) => item.get("body")).sort();
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^Linked to HP ProBook \(ZB-LAP-/);
    expect(lines[1]).toMatch(/^No longer linked to HP ProBook/);
    expect(mail.sent).toBe(0);
    // Someone outside the organization does not get in through a link.
    expect(await refusal(change("stranger", ticketId, { linkCi: id }))).toBe("permission-denied");
  });

  it("keeps the counters right when tickets close, reopen, get an answer and go to Zebron", async () => {
    const id = await add("a");
    const [first, second] = [(await report("staff", [id])).ticketId, (await report("staff", [id])).ticketId];
    const open = async () => (await ci(id)).tickets.open;
    expect(await open()).toBe(2);
    await change("manager", first, { status: "in_progress" });
    expect(await open()).toBe(2);
    await change("manager", first, { status: "resolved" });
    expect(await open()).toBe(1);
    await change("staff", second, { status: "closed" });
    expect(await open()).toBe(0);
    // An answer to a resolved ticket opens it again.
    await run(addSupportTicketMessage, "staff", { ticketId: first, body: "It is broken again, sorry." });
    expect(await open()).toBe(1);
    await change("manager", first, { status: "resolved" });
    await change("manager", first, { escalate: true, note: "We cannot solve it." });
    expect(await ci(id)).toMatchObject({ tickets: { open: 1, total: 2, thisYear: 2 } });
    // Counted again, a wrong counter comes right by itself.
    await tenant().collection("cis").doc(id).update({ "tickets.open": 9 });
    await change("staff", second, { status: "open" });
    expect(await open()).toBe(2);
  });

  it("counts right when several tickets arrive at the same moment", async () => {
    const id = await add("a");
    await Promise.all(["admin", "manager", "staff"].map((uid) => report(uid, [id])));
    expect((await ci(id)).tickets).toMatchObject({ open: 3, total: 3 });
  });

  it("sends to repair for a ticket, and names it on the item and in its history", async () => {
    const id = await add("a");
    const { ticketId, ticketNumber } = await report("staff", [id]);
    const unlinked = (await report("staff", undefined)).ticketId;
    const repair = (ticketOf: string) => call("manager", "move", { ciId: id, move: "repair_out", supplier: "Tech Douala", condition: "damaged", ticketId: ticketOf });
    expect(await refusal(repair(unlinked))).toBe("ZINV-TKT-004");
    await repair(ticketId);
    expect(await ci(id)).toMatchObject({ status: "in_repair", repair: { ticketId, ticketNo: ticketNumber }, tickets: { open: 1, repairThisYear: 1 } });
    await call("manager", "move", { ciId: id, move: "repair_in", storeId: "akwa", condition: "good" });
    // Sent again for the same ticket: one ticket that needed a repair.
    await repair(ticketId);
    expect((await ci(id)).tickets.repairThisYear).toBe(1);
    const history = (await tenant().collection("cis").doc(id).collection("events").get()).docs.map((item) => item.data());
    expect(history.filter((item) => item.ticketId === ticketId && item.ticketNo === ticketNumber).length).toBeGreaterThanOrEqual(2);
    // Counting the tickets again keeps the repairs.
    await change("staff", ticketId, { status: "closed" });
    expect((await ci(id)).tickets).toMatchObject({ open: 0, repairThisYear: 1 });
  });

  it("lists the tickets of an item to staff; the conversation is for its requester and managers", async () => {
    const [id, personal] = [await add("a"), await add("p")];
    await report("staff", [id]);
    await report("manager", [id]);
    await give(personal);
    const forStaff = await call("staff", "tickets", { ciId: id });
    expect(forStaff.tickets.map((item: Result) => item.canOpen)).toEqual([false, true]);
    expect(forStaff.more).toBe(false);
    expect((await call("manager", "tickets", { ciId: id })).tickets.every((item: Result) => item.canOpen)).toBe(true);
    expect(JSON.stringify(forStaff)).not.toContain("does not start");
    expect(await refusal(call("member", "tickets", { ciId: id }))).toBe("ZINV-ACC-003");
    expect(await refusal(call("staff", "tickets", { ciId: personal }))).toBe("ZINV-ACC-002");
  });

  it("notes that the warning was seen only when something depends on the item", async () => {
    const [server, till] = [await add("server"), await add("till")];
    await call("staff", "link", { ciId: till, typeId: "depends_on", target: { kind: "ci", id: server } });
    expect((await ci(server)).rel.dependents).toBe(1);
    for (const id of [server, till]) await call("manager", "move", { ciId: id, move: "repair_out", supplier: "Tech", condition: "damaged", impactSeen: true });
    const seen = async (id: string) => (await tenant().collection("cis").doc(id).collection("events").where("impactSeen", "==", true).get()).size;
    expect([await seen(server), await seen(till)]).toEqual([1, 0]);
  });

  it("counts what depends on an item again when an administrator changes a relationship type", async () => {
    const [server, till] = [await add("server"), await add("till")];
    // The standard types keep their direction; an organization's own type can change it.
    const save = (impact: string) => call("admin", "saveRelationshipTypes", { types: [{ id: "x_powers", label: { en: "takes power from" }, reverseLabel: { en: "powers" }, from: ["equipment"], to: ["equipment"], impact, active: true }] });
    await save("from");
    await call("staff", "link", { ciId: till, typeId: "x_powers", target: { kind: "ci", id: server } });
    expect((await ci(server)).rel.dependents).toBe(1);
    await save("none");
    expect([(await ci(server)).rel.dependents, (await ci(till)).rel.dependents]).toEqual([0, 0]);
    await save("to");
    expect([(await ci(server)).rel.dependents, (await ci(till)).rel.dependents]).toEqual([0, 1]);
    await save("from");
    expect([(await ci(server)).rel.dependents, (await ci(till)).rel.dependents]).toEqual([1, 0]);
  });
});
