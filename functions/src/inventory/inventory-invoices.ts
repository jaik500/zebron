/* eslint-disable max-len */
/**
 * Suppliers' invoices (ZEB-INV-ARC-001, phase 4), operations of
 * inventoryAction: saveInvoice, recheckInvoice, cancelInvoice (managers),
 * acceptInvoice (administrators, for one that does not match).
 */
import {DocumentData, FieldValue, Transaction} from "firebase-admin/firestore";
import {Context, audit, id, need, newId, notFound} from "./inventory-context";
import {Data, InventoryError, RANK, cleanDate, cleanNote} from "./inventory-core";
import {notifyPeople, organizationLanguage} from "./inventory-notify";
import {managersOf} from "./inventory-people";
import {keepPhoto, withPhoto} from "./inventory-photos";
import {Home, today} from "./inventory-store";
import {Difference, Invoice, InvoiceLine, checkInvoice, checkTolerance, countInvoiced, invoiceKey, matchInvoice} from "./invoice-core";
import {OrderLine} from "./purchase-core";

const orderRef = (home: Home, poId: string) => home.tenant.collection("purchaseOrders").doc(poId);
const invoiceRef = (home: Home, invoiceId: string) => home.tenant.collection("supplierInvoices").doc(invoiceId);
const changed = () => new InventoryError("ZINV-INV-003", "This invoice has changed. Reload the page.");
const WITH_INVOICES = ["issued", "partly_received", "received", "closed"];

async function toleranceOf(transaction: Transaction, home: Home): Promise<number> {
  return checkTolerance((await transaction.get(home.tenant.collection("settings").doc("approvals"))).get("tolerance"));
}

/** Copies an invoice from its paper: compared at once with the order and what arrived. */
async function saveInvoice(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const order = orderRef(home, id(data.poId));
  const first = (await order.get()).data();
  if (!first) throw notFound();
  const requestId = id(data.requestId);
  const invoice = checkInvoice(data.invoice, first.lines as OrderLine[], String(first.currency));
  const day = today();
  const date = cleanDate((data.invoice as Data).date, "Date of the invoice") || day;
  if (date > day) throw new InventoryError("ZINV-INV-001", "The date of the invoice cannot be in the future.", "invalid-argument");
  const ref = invoiceRef(home, invoiceKey(String(first.supplierId), invoice.number));
  const photoPath = await keepPhoto(context, requestId, null, newId(), data.photo);
  const saved = await withPhoto(photoPath, () => home.db.runTransaction(async (transaction) => {
    const [now, earlier] = await transaction.getAll(order, ref);
    const fresh = now.data();
    if (!fresh || !WITH_INVOICES.includes(String(fresh.status))) throw new InventoryError("ZINV-PO-001", "This order has changed. Reload the page.");
    // The same press sent twice, or the number typed again.
    if (earlier.exists && earlier.get("requestId") === requestId) return {status: earlier.get("status"), differences: earlier.get("differences"), again: true};
    if (earlier.exists && earlier.get("status") !== "cancelled") throw new InventoryError("ZINV-INV-002", "Invoice {number} of this supplier is already recorded (order {order}).", "already-exists", {number: invoice.number, order: String(earlier.get("poNumber"))});
    const tolerance = await toleranceOf(transaction, home);
    const differences = matchInvoice(invoice, fresh.lines as OrderLine[], String(fresh.currency), tolerance);
    const status = differences.length ? "mismatch" : "matched";
    transaction.set(ref, {
      ...invoice, requestId, date, poId: order.id, poNumber: fresh.number, supplierId: fresh.supplierId, supplierName: String((fresh.supplier as Data | undefined)?.name ?? ""), currency: fresh.currency, tolerance, differences, status,
      note: cleanNote(data.note, 500), photoPath, by: caller.uid, byName: caller.name, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    transaction.update(order, {lines: countInvoiced(fresh.lines as OrderLine[], invoice.lines, 1), invoices: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp()});
    return {status, differences, again: false, number: invoice.number, poNumber: String(fresh.number)};
  }));
  if (saved.status === "mismatch" && !saved.again) await tellMismatch(context, ref.id, order.id, invoice.number, String(saved.poNumber));
  return {invoiceId: ref.id, status: saved.status, differences: saved.differences};
}

async function tellMismatch(context: Context, invoiceId: string, poId: string, number: string, poNumber: string): Promise<void> {
  const {home, caller} = context;
  const [people, language] = await Promise.all([managersOf(home.organizationId, context.access), organizationLanguage(home.organizationId)]);
  const french = language === "fr";
  await notifyPeople(people.filter((person) => person.rank >= RANK.admin && person.uid !== caller.uid).map((person) => person.uid), `inventory_invoice_${invoiceId}`.slice(0, 300), {
    title: french ? "Une facture ne correspond pas à la commande" : "An invoice does not match its order",
    body: french ? `Facture ${number}, commande ${poNumber} : à vérifier avant de payer.` : `Invoice ${number}, order ${poNumber}: check it before paying.`,
    link: `/partner/org/${home.organizationId}/inventory/orders/${poId}`,
  });
}

/** Works in one transaction on an invoice that is still open and its order. */
async function onInvoice(context: Context, invoiceId: unknown, open: string[], work: (transaction: Transaction, invoice: DocumentData, order: DocumentData) => Promise<Data>): Promise<{invoice: DocumentData; result: Data}> {
  const {home} = context;
  const ref = invoiceRef(home, id(invoiceId));
  return home.db.runTransaction(async (transaction) => {
    const invoice = (await transaction.get(ref)).data();
    if (!invoice) throw notFound();
    if (!open.includes(String(invoice.status))) throw changed();
    const order = (await transaction.get(orderRef(home, String(invoice.poId)))).data();
    if (!order) throw changed();
    const result = await work(transaction, invoice, order);
    transaction.update(ref, {...result, updatedAt: FieldValue.serverTimestamp()});
    return {invoice, result};
  });
}

/** More has arrived, or the tolerance changed: compares again. */
async function recheckInvoice(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {result} = await onInvoice(context, data.invoiceId, ["mismatch"], async (transaction, invoice, order) => {
    const tolerance = await toleranceOf(transaction, context.home);
    // Without this invoice's own quantities.
    const lines = countInvoiced(order.lines as OrderLine[], invoice.lines as InvoiceLine[], -1);
    const differences: Difference[] = matchInvoice(invoice as unknown as Invoice, lines, String(invoice.currency), tolerance);
    return {tolerance, differences, status: differences.length ? "mismatch" : "matched"};
  });
  return result;
}

/** An administrator accepts an invoice that does not match, and says why. */
async function acceptInvoice(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  const reason = cleanNote(data.reason, 300);
  if (!reason) throw new InventoryError("ZINV-INV-001", "Write the reason.", "invalid-argument");
  // Somebody else checks it, where there is somebody else.
  const others = (await managersOf(context.home.organizationId, context.access)).some((person) => person.rank >= RANK.admin && person.uid !== context.caller.uid);
  const {invoice} = await onInvoice(context, data.invoiceId, ["mismatch"], async (_transaction, found) => {
    if (others && found.by === context.caller.uid) throw new InventoryError("ZINV-INV-004", "You recorded this invoice yourself. Another administrator accepts it.", "permission-denied");
    return {
    status: "accepted", reason, acceptedBy: context.caller.uid, acceptedByName: context.caller.name, acceptedAt: FieldValue.serverTimestamp(),
    };
  });
  await audit(context, "accepted", "invoice", id(data.invoiceId), String(invoice.number), `Invoice ${invoice.number} (order ${invoice.poNumber}) accepted although it does not match: ${reason}`, true);
  return {status: "accepted"};
}

/** Recorded by mistake: its quantities can be invoiced again, and its number used again. */
async function cancelInvoice(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const reason = cleanNote(data.reason, 300);
  if (!reason) throw new InventoryError("ZINV-INV-001", "Write the reason.", "invalid-argument");
  const {invoice} = await onInvoice(context, data.invoiceId, context.rank >= RANK.admin ? ["matched", "mismatch", "accepted"] : ["matched", "mismatch"], async (transaction, found, order) => {
    transaction.update(orderRef(context.home, String(found.poId)), {lines: countInvoiced(order.lines as OrderLine[], found.lines as InvoiceLine[], -1), invoices: FieldValue.increment(-1), updatedAt: FieldValue.serverTimestamp()});
    return {status: "cancelled", reason, closedByName: context.caller.name};
  });
  await audit(context, "cancelled", "invoice", id(data.invoiceId), String(invoice.number), `Invoice ${invoice.number} (order ${invoice.poNumber}) cancelled: ${reason}`, true);
  return {status: "cancelled"};
}

export const INVOICE_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {saveInvoice, recheckInvoice, acceptInvoice, cancelInvoice};
