/* eslint-disable max-len */
/**
 * Zebron EduCore: marks, and closing a term (ZEB-EDU-ARC-001 section 12). One
 * document per class, term and subject holds the marks of all its pupils.
 * Averages and ranks are worked out when they are read; closing a term keeps
 * them as they are that day, and no mark can change until it is opened again.
 */
import {DocumentReference, DocumentSnapshot, FieldValue, Transaction} from "firebase-admin/firestore";
import {ClassSubject, Data, EducoreError, LIMITS, STARTING_PARTS, Scale, Teaching, Term, checkMarks, checkParts, checkReason, checkTexts, refuseRole} from "./educore-core";
import {summarize} from "./educore-home";
import {MarkPart, PupilMarks, termResults} from "./educore-results";
import {Context, audit, gone, id, need, newId, today} from "./educore-store";

const now = () => FieldValue.serverTimestamp();
const partsOf = (context: Context): MarkPart[] => (context.schoolData.markParts as MarkPart[] | undefined) ?? [...STARTING_PARTS];
const leads = (context: Context): boolean => context.roles.includes("owner") || context.roles.includes("head");

export const notClosed = () => new EducoreError("ZEDU-MRK-006", "This term is not closed for this class.", "failed-precondition");

export interface Place {classId: string; className: string; subjects: ClassSubject[]; yearId: string; yearName: string; term: Term; state: DocumentReference; closing: DocumentSnapshot; results: DocumentReference; closed: boolean}

/** The class and the term asked for, and whether the term is closed there. */
export async function readPlace(context: Context, transaction: Transaction, data: Data): Promise<Place> {
  const [classId, termId] = [id(data.classId), id(data.termId)];
  const state = context.school.collection("classTerms").doc(`${classId}_${termId}`);
  const [group, closing] = await transaction.getAll(context.school.collection("classes").doc(classId), state);
  if (!group.exists) throw gone();
  const yearId = String(group.get("yearId"));
  const year = await transaction.get(context.school.collection("years").doc(yearId));
  const term = ((year.get("terms") ?? []) as Term[]).find((item) => item.id === termId);
  if (!term) throw gone();
  return {
    classId, className: String(group.get("name")), subjects: (group.get("subjects") ?? []) as ClassSubject[], yearId, yearName: String(year.get("name")), term, state, closing,
    results: context.school.collection("classResults").doc(state.id), closed: closing.get("closed") === true,
  };
}

/** What the marks of a term are made of, and how much each part counts. */
async function saveParts(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const markParts = checkParts(data.parts, newId);
  await context.school.update({markParts, updatedAt: now()});
  await audit(context.home, context.caller, "updated", "parts", context.school.id, String(context.schoolData.name), `Marks of a term: ${markParts.map((part) => `${part.en} ${part.weight}`).join(", ")}`, true);
  return {ok: true};
}

/** Only the marks and remarks that changed: two teachers never undo each other's work. */
async function saveMarks(context: Context, data: Data): Promise<Data> {
  need(context, "marks");
  const subjectId = id(data.subjectId);
  const remarks = checkTexts(data.remarks, LIMITS.remark);
  const written = Object.keys(remarks);
  // A remark can be saved without a mark.
  const cells = written.length && data.marks === undefined ? {} : checkMarks(data.marks, new Set(partsOf(context).map((part) => part.id)), Number((context.schoolData.scale as Scale).max));
  const done = await context.home.db.runTransaction(async (transaction) => {
    const place = await readPlace(context, transaction, data);
    if (!place.subjects.some((item) => item.subjectId === subjectId)) throw gone();
    if (!leads(context)) {
      const me = await transaction.get(context.school.collection("staff").doc(context.caller.uid));
      const mine = ((me.get("teaching") ?? []) as Teaching[]).find((item) => item.classId === place.classId);
      if (!mine || (mine.subjectIds.length && !mine.subjectIds.includes(subjectId))) throw refuseRole();
    }
    if (place.closed) throw new EducoreError("ZEDU-MRK-002", "This term is closed for this class. The head can open it again.", "failed-precondition");
    const ref = context.school.collection("marks").doc(`${place.classId}_${place.term.id}_${subjectId}`);
    const [before, subject, ...pupils] = await transaction.getAll(
      ref, context.school.collection("subjects").doc(subjectId), ...[...new Set([...Object.keys(cells), ...written])].map((pupilId) => context.school.collection("pupils").doc(id(pupilId))),
    );
    if (pupils.some((pupil) => pupil.get("classId") !== place.classId)) throw new EducoreError("ZEDU-MRK-005", "A pupil is not in this class any more. Reload the page.", "failed-precondition");
    const saved = (before.get("marks") ?? {}) as Record<string, PupilMarks>;
    const all = Object.entries(cells).flatMap(([pupilId, marks]) => Object.entries(marks).map(([part, mark]) => ({old: saved[pupilId]?.[part], mark})));
    const marks = Object.fromEntries(Object.entries(cells).map(([pupilId, row]) => [pupilId, Object.fromEntries(Object.entries(row).map(([part, mark]) => [part, mark ?? FieldValue.delete()]))]));
    transaction.set(ref, {
      yearId: place.yearId, classId: place.classId, termId: place.term.id, subjectId, key: `${place.classId}_${subjectId}`,
      // An empty map would wipe what is saved.
      ...(Object.keys(marks).length ? {marks} : {}),
      ...(written.length ? {remarks: Object.fromEntries(written.map((pupilId) => [pupilId, remarks[pupilId] ?? FieldValue.delete()]))} : {}),
      updatedBy: context.caller.uid, updatedByName: context.caller.name, updatedAt: now(),
    }, {merge: true});
    return {
      id: ref.id, className: place.className, what: `${subject.get("en")}, ${place.term.en}`,
      added: all.filter((item) => item.old === undefined && item.mark !== null).length,
      changed: all.filter((item) => item.old !== undefined && item.mark !== item.old).length,
    };
  });
  // A mark changed later is worth a look; the pupils are never named here.
  await audit(context.home, context.caller, "updated", "marks", done.id, done.className, `Marks of ${done.className}, ${done.what}: ${done.added} entered, ${done.changed} changed${written.length ? `, ${written.length} remarks` : ""}`, done.changed > 0);
  return {ok: true};
}

/** The results are final: a copy is kept, with the coefficients and names of the day. */
async function closeTerm(context: Context, data: Data): Promise<Data> {
  need(context, "results");
  const done = await context.home.db.runTransaction(async (transaction) => {
    const place = await readPlace(context, transaction, data);
    if (place.closed) throw new EducoreError("ZEDU-MRK-002", "This term is closed for this class. The head can open it again.", "failed-precondition");
    const [school, pupils, subjects, found] = [
      await transaction.get(context.school),
      await transaction.get(context.school.collection("pupils").where("classId", "==", place.classId)),
      await transaction.get(context.school.collection("subjects")),
      await transaction.get(context.school.collection("marks").where("classId", "==", place.classId).where("termId", "==", place.term.id)),
    ];
    const scale = school.get("scale") as Scale;
    const parts = partsOf({...context, schoolData: school.data() ?? {}});
    const marks = Object.fromEntries(found.docs.map((item) => [String(item.get("subjectId")), (item.get("marks") ?? {}) as Record<string, PupilMarks>]));
    const names = new Map(subjects.docs.map((item) => [item.id, item]));
    const results = termResults({
      pupils: pupils.docs.map((item) => ({id: item.id, number: String(item.get("number")), name: `${item.get("lastName")} ${item.get("firstName")}`.trim()})),
      subjects: place.subjects.map((item) => ({id: item.subjectId, en: String(names.get(item.subjectId)?.get("en") ?? ""), fr: String(names.get(item.subjectId)?.get("fr") ?? ""), coefficient: item.coefficient})),
      parts, marks, pass: Number(scale.pass), final: true,
    });
    if (!results.ranked) throw new EducoreError("ZEDU-MRK-004", "No mark was entered for this class in this term.", "failed-precondition");
    if (results.missing && data.anyway !== true) throw new EducoreError("ZEDU-MRK-003", "Marks still missing: {count}. Enter them, or say that they do not count.", "failed-precondition", {count: results.missing});
    const saveSummary = await summarize(context.school, transaction, place.yearId, place.term.id, place.classId, results);
    const by = {closedOn: today(), closedBy: context.caller.uid, closedByName: context.caller.name};
    transaction.set(place.results, {...results, yearId: place.yearId, classId: place.classId, className: place.className, termId: place.term.id, term: place.term, scale, parts, ...by, at: now()});
    transaction.set(place.state, {yearId: place.yearId, classId: place.classId, termId: place.term.id, closed: true, reopenReason: "", ...by, cardsPending: true, updatedAt: now()}, {merge: true});
    saveSummary();
    return {id: place.state.id, className: place.className, term: place.term.en, missing: results.missing};
  });
  await audit(context.home, context.caller, "updated", "term", done.id, done.className, `Term closed: ${done.className}, ${done.term}${done.missing ? `, ${done.missing} missing marks not counted` : ""}`, true);
  return {ok: true};
}

/** A correction: the marks can change again and the kept results go, until the term is closed again. */
async function reopenTerm(context: Context, data: Data): Promise<Data> {
  need(context, "results");
  const reason = checkReason(data.reason, "Write why the term is opened again.", "ZEDU-MRK-001");
  const done = await context.home.db.runTransaction(async (transaction) => {
    const place = await readPlace(context, transaction, data);
    if (!place.closed) throw notClosed();
    const saveSummary = await summarize(context.school, transaction, place.yearId, place.term.id, place.classId, null);
    transaction.update(place.state, {closed: false, reopenReason: reason, reopenedOn: today(), reopenedBy: context.caller.uid, reopenedByName: context.caller.name, updatedAt: now()});
    transaction.delete(place.results);
    saveSummary();
    return {id: place.state.id, className: place.className, term: place.term.en};
  });
  await audit(context.home, context.caller, "updated", "term", done.id, done.className, `Term opened again: ${done.className}, ${done.term}`, true);
  return {ok: true};
}

export const MARK_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {saveParts, saveMarks, closeTerm, reopenTerm};
