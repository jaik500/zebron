/* eslint-disable max-len */
/**
 * Zebron EduCore: fee lists, payments and receipts (ZEB-EDU-ARC-001 section
 * 11). What a pupil owes is never stored: it is the fee list of their class,
 * less their discount and what they paid. A payment is never changed or
 * deleted; a mistake is cancelled with a reason.
 */
import {DocumentReference, DocumentSnapshot, FieldValue, Transaction} from "firebase-admin/firestore";
import {Data, EducoreError, Enrolment, FeeLine, LIMITS, amountOf, checkFees, checkPayment, checkReason, feeTotal, receiptNumber} from "./educore-core";
import {Context, audit, gone, id, need, newId, today} from "./educore-store";

const now = () => FieldValue.serverTimestamp();
export const accountRef = (context: Context, pupilId: string, yearId: string): DocumentReference =>
  context.school.collection("pupilAccounts").doc(`${pupilId}_${yearId}`);

/** The same fee list for one or more classes of a year. No line takes the list away. */
async function saveFees(context: Context, data: Data): Promise<Data> {
  need(context, "fees");
  const chosen = [...new Set((Array.isArray(data.classIds) ? data.classIds : []).map(id))];
  if (!chosen.length || chosen.length > LIMITS.classes) throw new EducoreError("ZEDU-FEE-001", "Choose at least one class.");
  const lines = checkFees(data.lines, newId);
  const names = await context.home.db.runTransaction(async (transaction) => {
    const classes = await transaction.getAll(...chosen.map((classId) => context.school.collection("classes").doc(classId)));
    if (classes.some((item) => !item.exists)) throw gone();
    for (const item of classes) {
      transaction.set(context.school.collection("classFees").doc(item.id), {yearId: String(item.get("yearId")), lines, updatedBy: context.caller.uid, updatedAt: now()});
    }
    return classes.map((item) => String(item.get("name"))).join(", ").slice(0, 300);
  });
  await audit(context.home, context.caller, "updated", "fees", chosen[0], names, `Fee list of ${names}: ${feeTotal(lines)} FCFA`, true);
  return {ok: true};
}

interface Account {ref: DocumentReference; pupil: DocumentSnapshot; place: Enrolment; total: number; discount: number; paid: number}

/** What a pupil owes in a year, read inside the transaction that changes it. */
async function readAccount(context: Context, transaction: Transaction, data: Data): Promise<Account> {
  const pupil = await transaction.get(context.school.collection("pupils").doc(id(data.pupilId)));
  if (!pupil.exists) throw gone();
  const yearId = id(data.yearId);
  // Also for a pupil who left: the last class they were in that year.
  const place = ((pupil.get("enrolments") ?? []) as Enrolment[]).filter((item) => item.yearId === yearId).pop();
  if (!place) throw gone();
  const ref = accountRef(context, pupil.id, yearId);
  const [account, fees] = await transaction.getAll(ref, context.school.collection("classFees").doc(place.classId));
  const total = feeTotal((fees.get("lines") ?? []) as FeeLine[]);
  if (!total) throw new EducoreError("ZEDU-FEE-002", "This class has no fee list yet.", "failed-precondition");
  return {ref, pupil, place, total, discount: Number(account.get("discount") ?? 0), paid: Number(account.get("paid") ?? 0)};
}

const accountFields = ({pupil, place}: Account): Data => ({
  pupilId: pupil.id, yearId: place.yearId, classId: place.classId, active: pupil.get("status") === "active", updatedAt: now(),
});

/** Money the school has received. The same request twice makes one payment and one receipt. */
async function recordPayment(context: Context, data: Data): Promise<Data> {
  need(context, "fees");
  const ref = context.school.collection("payments").doc(id(data.requestId));
  const {amount, method, reference} = checkPayment(data.payment);
  const day = today();
  const done = await context.home.db.runTransaction(async (transaction) => {
    const [before, school] = await transaction.getAll(ref, context.school);
    if (before.exists) return {receipt: String(before.get("receipt")), number: ""};
    const account = await readAccount(context, transaction, data);
    const left = account.total - account.discount - account.paid;
    if (amount > left) throw new EducoreError("ZEDU-FEE-003", "This is more than what is left to pay: {left} FCFA.", "failed-precondition", {left: Math.max(0, left)});
    const next = Number(school.get("nextReceipt") ?? 1);
    const receipt = receiptNumber(String(school.get("numberPrefix")), next);
    const number = String(account.pupil.get("number"));
    // A copy of the names, so the receipt always reads as it was given.
    transaction.create(ref, {
      receipt, pupilId: account.pupil.id, pupilNumber: number, pupilName: `${account.pupil.get("lastName")} ${account.pupil.get("firstName")}`.trim(),
      yearId: account.place.yearId, classId: account.place.classId, className: account.place.className,
      amount, method, reference, left: left - amount, day, at: now(), by: context.caller.uid, byName: context.caller.name,
      cancelledOn: "", cancelReason: "", cancelledByName: "",
    });
    transaction.set(account.ref, {...accountFields(account), paid: FieldValue.increment(amount)}, {merge: true});
    transaction.update(context.school, {nextReceipt: next + 1});
    return {receipt, number};
  });
  if (done.number) await audit(context.home, context.caller, "created", "payment", ref.id, done.receipt, `Receipt ${done.receipt}: ${amount} FCFA from pupil ${done.number}`);
  return {paymentId: ref.id, receipt: done.receipt};
}

/** A mistake: the receipt stays, marked as cancelled, and the pupil owes the money again. */
async function cancelPayment(context: Context, data: Data): Promise<Data> {
  need(context, "fees");
  const ref = context.school.collection("payments").doc(id(data.paymentId));
  const reason = checkReason(data.reason, "Write why the payment is cancelled.");
  const day = today();
  const done = await context.home.db.runTransaction(async (transaction) => {
    const payment = await transaction.get(ref);
    if (!payment.exists) throw gone();
    if (payment.get("cancelledOn")) throw new EducoreError("ZEDU-FEE-004", "This payment is already cancelled.", "failed-precondition");
    const amount = Number(payment.get("amount"));
    transaction.update(ref, {cancelledOn: day, cancelReason: reason, cancelledBy: context.caller.uid, cancelledByName: context.caller.name, cancelledAt: now()});
    transaction.update(accountRef(context, String(payment.get("pupilId")), String(payment.get("yearId"))), {paid: FieldValue.increment(-amount), updatedAt: now()});
    return {receipt: String(payment.get("receipt")), amount};
  });
  await audit(context.home, context.caller, "updated", "payment", ref.id, done.receipt, `Receipt ${done.receipt} cancelled: ${done.amount} FCFA`, true);
  return {ok: true};
}

/** Less to pay for one pupil in one year; 0 takes the discount away. */
async function saveDiscount(context: Context, data: Data): Promise<Data> {
  need(context, "fees");
  const discount = amountOf(data.amount, 0);
  const reason = discount ? checkReason(data.reason, "Write why the pupil has a discount.") : "";
  const number = await context.home.db.runTransaction(async (transaction) => {
    const account = await readAccount(context, transaction, data);
    const most = Math.max(0, account.total - account.paid);
    if (discount > most) throw new EducoreError("ZEDU-FEE-005", "The discount can be at most {most} FCFA: the fees less what is already paid.", "failed-precondition", {most});
    transaction.set(account.ref, {...accountFields(account), discount, discountReason: reason, discountBy: context.caller.name}, {merge: true});
    return String(account.pupil.get("number"));
  });
  await audit(context.home, context.caller, "updated", "discount", id(data.pupilId), number, `Discount of pupil ${number}: ${discount} FCFA`, true);
  return {ok: true};
}

export const FEE_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {saveFees, recordPayment, cancelPayment, saveDiscount};
