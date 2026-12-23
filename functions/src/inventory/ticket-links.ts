/* eslint-disable max-len */
/**
 * Support tickets linked to items (ZEB-INV-ARC-001 section 9, phase 1b).
 *
 * The ticket (supportTickets, main database) holds the links: `ciIds` for
 * queries and `ciLinks` to show them. The item (tenants/{org}/cis, the data
 * home) holds counters. The two are different databases, so no transaction
 * covers both: the counters are not added to but counted again from the
 * tickets, with the item locked. A lost write is put right by the next one.
 */
import {effectiveRank} from "../application-access-core";
import {DocumentData, Timestamp, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {Data, InventoryError, RANK, refuseRank} from "./inventory-core";
import {Home, dataHome, today} from "./inventory-store";

export const MAX_TICKET_ITEMS = 10;
export const TICKETS_PAGE = 20;
/** Tickets still being worked on. Resolved and closed ones are not. */
export const ACTIVE_TICKETS = ["open", "in_progress", "waiting_on_requester"];

/** What a ticket keeps of an item, to show it without opening the register. */
export interface TicketItem { ciId: string; tag: string; name: string; class: string }

const ID = /^[A-Za-z0-9_-]{1,128}$/;
const tickets = () => getFirestore().collection("supportTickets");
const notInOrganization = () => new InventoryError("ZINV-TKT-001", "This item is not in the ticket's organization.", "not-found");
export const tooManyItems = () => new InventoryError("ZINV-TKT-002", "A ticket can be linked to at most {max} items.", "failed-precondition", {max: MAX_TICKET_ITEMS});

/** The item IDs a caller sent: a short list without repeats. */
export function cleanItemIds(value: unknown): string[] {
  if (value === undefined || value === null) return [];
  const ids = [...new Set(Array.isArray(value) ? value : [value])];
  if (ids.length > MAX_TICKET_ITEMS) throw tooManyItems();
  if (!ids.every((item) => typeof item === "string" && ID.test(item))) throw notInOrganization();
  return ids as string[];
}

/**
 * The items to put on a ticket, checked: they are in the organization, and
 * the person may name them. Staff and above link any item they can open; a
 * member only what was given to them. One read for the organization and one
 * for each item.
 *
 * @param {string} organizationId The ticket's organization.
 * @param {string[]} ids The items.
 * @param {string} uid Who links.
 * @param {number} roleRank Their role's rank in that organization.
 * @return {Promise<TicketItem[]>} What the ticket keeps.
 */
export async function itemsForTicket(organizationId: string, ids: string[], uid: string, roleRank: number): Promise<TicketItem[]> {
  if (!ids.length) return [];
  if (!organizationId) throw notInOrganization();
  if (!roleRank) throw refuseRank(RANK.staff);
  const {home, inventory, access} = await dataHome(organizationId);
  const rank = effectiveRank(roleRank, access["assets-inventory"]);
  if (!inventory) throw new InventoryError("ZINV-ACC-001", "Assets & Inventory is not switched on for this organization.");
  const documents = await home.db.getAll(...ids.map((id) => home.tenant.collection("cis").doc(id)));
  return documents.map((document) => {
    const ci = document.data();
    if (!ci) throw notInOrganization();
    const own = (ci.assignee as Data | null)?.userId === uid;
    if (!own && rank < RANK.staff) throw new InventoryError("ZINV-TKT-003", "You can report a problem only with equipment that was given to you.", "permission-denied");
    if (!own && ci.personal === true && rank < RANK.manager) throw new InventoryError("ZINV-ACC-002", "This item is assigned to a person. A manager can open it.", "permission-denied");
    return {ciId: document.id, tag: String(ci.tag ?? ""), name: String(ci.name ?? ""), class: String(ci.class ?? "")};
  });
}

/** Whether a change of status changes what is open. */
export const activeChanged = (from: string, to: string): boolean => ACTIVE_TICKETS.includes(from) !== ACTIVE_TICKETS.includes(to);

/** The first moment of a year in Cameroon (UTC+1, no summer time). */
const yearStart = (year: number) => Timestamp.fromMillis(Date.UTC(year, 0, 1) - 60 * 60 * 1000);

/**
 * Counts the tickets of these items again and writes the result on each:
 * three counts and one read per item, one write when something changed.
 * Never throws: a counter must not undo a ticket.
 *
 * @param {string} organizationId The tickets' organization.
 * @param {string[]} ids The items.
 */
export async function refreshTicketCounters(organizationId: string, ids: string[]): Promise<void> {
  if (!organizationId || !ids.length) return;
  try {
    const {home} = await dataHome(organizationId);
    await Promise.all(ids.map((id) => refreshItem(home, id)));
  } catch (error) {
    logger.error("Ticket counters of items not updated.", {organizationId, ids, error});
  }
}

async function refreshItem(home: Home, ciId: string): Promise<void> {
  const ref = home.tenant.collection("cis").doc(ciId);
  const year = Number(today().slice(0, 4));
  const linked = tickets().where("organizationId", "==", home.organizationId).where("ciIds", "array-contains", ciId);
  await home.db.runTransaction(async (transaction) => {
    // The item is locked first: whoever counts last also sees the other's ticket.
    const ci = (await transaction.get(ref)).data();
    if (!ci) return;
    const [total, open, thisYear] = (await Promise.all([
      linked.count().get(),
      linked.where("status", "in", ACTIVE_TICKETS).count().get(),
      linked.where("createdAt", ">=", yearStart(year)).orderBy("createdAt", "desc").count().get(),
    ])).map((result) => result.data().count);
    const before = (ci.tickets ?? {}) as Data;
    const next: Data = {open, total, year, thisYear, ...repairsOf(before, year)};
    if (Object.entries(next).some(([key, value]) => before[key] !== value)) transaction.update(ref, {tickets: next});
  });
}

const repairsOf = (counters: Data, year: number) => ({
  repairThisYear: counters.year === year ? Number(counters.repairThisYear ?? 0) : 0,
  lastRepairTicket: String(counters.lastRepairTicket ?? ""),
});

/** An item sent to repair from a ticket: its counters after it. The same ticket counts once. */
export function countRepair(counters: Data | undefined, ticketId: string, year = Number(today().slice(0, 4))): Data {
  const before: Data = {open: 0, total: 0, thisYear: 0, ...counters};
  const repairs = repairsOf(before, year);
  return {
    ...before, year, thisYear: before.year === year ? before.thisYear : 0,
    repairThisYear: repairs.repairThisYear + (repairs.lastRepairTicket === ticketId ? 0 : 1),
    lastRepairTicket: ticketId,
  };
}

/** The ticket a repair is for: it must be linked to the item. */
export async function ticketOfItem(organizationId: string, ticketId: unknown, ciId: string): Promise<{id: string; number: string}> {
  const ticket = typeof ticketId === "string" && ID.test(ticketId) ? await tickets().doc(ticketId).get() : null;
  if (!ticket?.exists || ticket.get("organizationId") !== organizationId || !((ticket.get("ciIds") ?? []) as string[]).includes(ciId)) {
    throw new InventoryError("ZINV-TKT-004", "This ticket is not linked to the item. Link it first, then try again.");
  }
  return {id: ticket.id, number: String(ticket.get("number") ?? "")};
}

/** An item's tickets, newest first. The caller has checked that the person may open the item. */
export async function ticketsOfItem(organizationId: string, ciId: string, before: unknown, uid: string, rank: number): Promise<Data> {
  let query = tickets().where("organizationId", "==", organizationId).where("ciIds", "array-contains", ciId).orderBy("createdAt", "desc");
  if (typeof before === "number" && Number.isFinite(before)) query = query.startAfter(Timestamp.fromMillis(before));
  const found = await query.limit(TICKETS_PAGE).get();
  return {
    tickets: found.docs.map((document) => line(document.id, document.data(), uid, rank)),
    more: found.size === TICKETS_PAGE,
  };
}

const line = (id: string, ticket: DocumentData, uid: string, rank: number): Data => ({
  id, number: ticket.number, subject: ticket.subject, status: ticket.status, priority: ticket.priority,
  createdAt: ticket.createdAt instanceof Timestamp ? ticket.createdAt.toMillis() : null,
  // Staff see that a ticket exists; the conversation is for its requester and the managers.
  canOpen: rank >= RANK.manager || ticket.requesterUid === uid,
});
