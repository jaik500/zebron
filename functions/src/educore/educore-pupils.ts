/* eslint-disable max-len */
/** Zebron EduCore: pupils, one by one and from a spreadsheet. */
import {DocumentSnapshot, FieldValue, Transaction} from "firebase-admin/firestore";
import {
  Data, EducoreError, ImportLine, ImportProblem, LEFT_REASONS, LIMITS, PupilFields, checkLines, checkPupil, enrol, isDate, lineProblem, nameKey, numberTaken, pupilDetails, pupilNumber, pupilRecord,
} from "./educore-core";
import {accountRef} from "./educore-fees";
import {leaveClubs} from "./educore-life";
import {Context, audit, gone, id, need, today} from "./educore-store";

const now = () => FieldValue.serverTimestamp();
const pupilRef = (context: Context, pupilId: string) => context.school.collection("pupils").doc(pupilId);
const detailsRef = (context: Context, pupilId: string) => context.school.collection("pupilDetails").doc(pupilId);
const numberRef = (context: Context, number: string) => context.school.collection("pupilNumbers").doc(number);
const classRef = (context: Context, classId: string) => context.school.collection("classes").doc(classId);
const classFull = () => new EducoreError("ZEDU-PUP-004", "This class already has {max} pupils, the most one class can have.", "failed-precondition", {max: LIMITS.classPupils});

/** A place in the class for so many more pupils; marks the class as used. */
function join(transaction: Transaction, found: DocumentSnapshot, count: number): void {
  if (Number(found.get("pupilCount") ?? 0) + count > LIMITS.classPupils) throw classFull();
  transaction.update(found.ref, {pupilCount: FieldValue.increment(count), used: true});
}

/** The next free numbers of the school. Numbers typed by hand are stepped over. Reads only. */
async function freeNumbers(context: Context, transaction: Transaction, school: DocumentSnapshot, count: number, typed: ReadonlySet<string>): Promise<{numbers: string[]; next: number}> {
  const prefix = String(school.get("numberPrefix"));
  let next = Number(school.get("nextNumber") ?? 1);
  const numbers: string[] = [];
  while (numbers.length < count) {
    const wanted = Array.from({length: count - numbers.length}, (_, index) => pupilNumber(prefix, next + index));
    next += wanted.length;
    const taken = await transaction.getAll(...wanted.map((number) => numberRef(context, number)));
    numbers.push(...taken.filter((item) => !item.exists && !typed.has(item.id)).map((item) => item.id));
  }
  return {numbers, next};
}

/** Adds pupils to their classes: all of them or none. Those already added by the same request are left as they are. */
async function add(context: Context, entries: {pupilId: string; line: number; classId: string; fields: PupilFields}[]): Promise<number> {
  const day = today();
  return context.home.db.runTransaction(async (transaction) => {
    const [school, ...known] = await transaction.getAll(context.school, ...entries.map((entry) => pupilRef(context, entry.pupilId)));
    const fresh = entries.filter((_, index) => !known[index].exists);
    if (!fresh.length) return 0;
    const classIds = [...new Set(fresh.map((entry) => entry.classId))];
    const classes = new Map((await transaction.getAll(...classIds.map((classId) => classRef(context, classId)))).map((item) => [item.id, item]));
    const typed = fresh.map((entry) => entry.fields.number).filter(Boolean);
    if (typed.length) {
      const taken = (await transaction.getAll(...typed.map((number) => numberRef(context, number)))).find((item) => item.exists);
      if (taken) throw numberTaken(taken.id);
    }
    const {numbers, next} = await freeNumbers(context, transaction, school, fresh.length - typed.length, new Set(typed));

    for (const [classId, found] of classes) {
      if (!found.exists) throw gone();
      join(transaction, found, fresh.filter((entry) => entry.classId === classId).length);
    }
    for (const {pupilId, classId, fields} of fresh) {
      const number = fields.number || numbers.shift() as string;
      const found = classes.get(classId) as DocumentSnapshot;
      const place = {yearId: String(found.get("yearId")), classId, className: String(found.get("name"))};
      transaction.create(numberRef(context, number), {pupilId});
      transaction.set(pupilRef(context, pupilId), {
        ...pupilRecord(fields, number), status: "active", classId, yearId: place.yearId, enrolments: enrol([], place, day), leftOn: "", leftReason: "",
        createdBy: context.caller.uid, createdAt: now(), updatedAt: now(),
      });
      transaction.set(detailsRef(context, pupilId), {...pupilDetails(fields), updatedAt: now()});
    }
    transaction.update(context.school, {pupilCount: FieldValue.increment(fresh.length), nextNumber: next});
    return fresh.length;
  });
}

/** Adds a pupil (requestId, classId) or changes one (pupilId). The class changes with movePupil. */
async function savePupil(context: Context, data: Data): Promise<Data> {
  need(context, "pupils");
  const fields = checkPupil(data.pupil, today());
  if (!data.pupilId) {
    const pupilId = id(data.requestId);
    const added = await add(context, [{pupilId, line: 0, classId: id(data.classId), fields}]);
    const number = String((await pupilRef(context, pupilId).get()).get("number"));
    if (added) await audit(context.home, context.caller, "created", "pupil", pupilId, number, `Pupil ${number} added`);
    return {pupilId, number};
  }
  const ref = pupilRef(context, id(data.pupilId));
  const number = await context.home.db.runTransaction(async (transaction) => {
    const before = await transaction.get(ref);
    if (!before.exists) throw gone();
    const old = String(before.get("number"));
    const wanted = fields.number || old;
    if (wanted !== old) {
      const taken = await transaction.get(numberRef(context, wanted));
      if (taken.exists && taken.get("pupilId") !== ref.id) throw numberTaken(wanted);
      // The old number stays reserved: it may be on paper already.
      transaction.set(numberRef(context, wanted), {pupilId: ref.id});
    }
    transaction.update(ref, {...pupilRecord(fields, wanted), updatedAt: now()});
    transaction.set(detailsRef(context, ref.id), {...pupilDetails(fields), updatedAt: now()});
    return wanted;
  });
  await audit(context.home, context.caller, "updated", "pupil", ref.id, number, `Pupil ${number} changed`);
  return {pupilId: ref.id, number};
}

/** To another class, or back to the school after leaving it. */
async function movePupil(context: Context, data: Data): Promise<Data> {
  need(context, "pupils");
  const ref = pupilRef(context, id(data.pupilId));
  const target = classRef(context, id(data.classId));
  const done = await context.home.db.runTransaction(async (transaction) => {
    const [pupil, next] = await transaction.getAll(ref, target);
    if (!pupil.exists || !next.exists) throw gone();
    const from = String(pupil.get("classId") ?? "");
    if (from === next.id) return null;
    const back = pupil.get("status") !== "active";
    const account = await transaction.get(accountRef(context, ref.id, String(next.get("yearId"))));
    // They owe the fees of the new class; what they paid stays.
    if (account.exists) transaction.update(account.ref, {classId: next.id, active: true, updatedAt: now()});
    join(transaction, next, 1);
    if (from) transaction.update(classRef(context, from), {pupilCount: FieldValue.increment(-1)});
    if (back) transaction.update(context.school, {pupilCount: FieldValue.increment(1)});
    const place = {yearId: String(next.get("yearId")), classId: next.id, className: String(next.get("name"))};
    transaction.update(ref, {status: "active", classId: next.id, yearId: place.yearId, enrolments: enrol(pupil.get("enrolments"), place, today()), leftOn: "", leftReason: "", updatedAt: now()});
    return {number: String(pupil.get("number")), to: place.className, back};
  });
  if (done) await audit(context.home, context.caller, "updated", "pupil", ref.id, done.number, done.back ? `Pupil ${done.number} is back, in ${done.to}` : `Pupil ${done.number} moved to ${done.to}`);
  return {ok: true};
}

async function leavePupil(context: Context, data: Data): Promise<Data> {
  need(context, "pupils");
  const ref = pupilRef(context, id(data.pupilId));
  const leftOn = data.leftOn;
  if (!isDate(leftOn) || leftOn > today()) throw new EducoreError("ZEDU-PUP-001", "Give the day the pupil left: today or earlier.");
  const leftReason = LEFT_REASONS.find((reason) => reason === data.reason);
  if (!leftReason) throw new EducoreError("ZEDU-PUP-001", "Choose why the pupil left.");
  const number = await context.home.db.runTransaction(async (transaction) => {
    const pupil = await transaction.get(ref);
    if (!pupil.exists) throw gone();
    if (pupil.get("status") !== "active") throw new EducoreError("ZEDU-PUP-003", "This pupil has already left.", "failed-precondition");
    const account = await transaction.get(accountRef(context, ref.id, String(pupil.get("yearId"))));
    if (account.exists) transaction.update(account.ref, {active: false, updatedAt: now()});
    const open = ((pupil.get("enrolments") ?? []) as {from: string; to: string}[]).find((item) => !item.to);
    // Never before the day they came into the class.
    const day = open && leftOn < open.from ? open.from : leftOn;
    transaction.update(classRef(context, String(pupil.get("classId"))), {pupilCount: FieldValue.increment(-1)});
    transaction.update(context.school, {pupilCount: FieldValue.increment(-1)});
    transaction.update(ref, {status: "left", classId: "", enrolments: enrol(pupil.get("enrolments"), null, day), leftOn, leftReason, updatedAt: now()});
    return String(pupil.get("number"));
  });
  await leaveClubs(context, ref.id);
  await audit(context.home, context.caller, "updated", "pupil", ref.id, number, `Pupil ${number} left`, true);
  return {ok: true};
}

// ------------------------------------------------------------ import

const rowsOf = (data: Data, max: number): unknown[] => {
  const rows = Array.isArray(data.rows) ? data.rows : [];
  if (!rows.length || rows.length > max) throw new EducoreError("ZEDU-IMP-001", "A file has 1 to {max} pupils.", "invalid-argument", {max});
  return rows;
};

/** The file against the school: classes of this year, numbers and names it already has. */
async function review(context: Context, rows: unknown[], own: (line: number) => string = () => ""): Promise<{lines: ImportLine[]; problems: ImportProblem[]}> {
  const classes = await context.school.collection("classes").where("yearId", "==", String(context.schoolData.currentYearId || "-")).select("pupilCount", "name").get();
  const {lines, problems} = checkLines(rows, new Set(classes.docs.map((item) => item.id)), today());

  const typed = lines.filter((line) => line.fields.number);
  if (typed.length) {
    const found = await context.home.db.getAll(...typed.map((line) => numberRef(context, line.fields.number)));
    found.forEach((item, index) => {
      if (item.exists && item.get("pupilId") !== own(typed[index].line)) problems.push(lineProblem(typed[index].line, numberTaken(item.id)));
    });
  }
  const byName = new Map(lines.map((line) => [nameKey(line.fields), line]));
  const keys = [...byName.keys()];
  const pupils = context.school.collection("pupils");
  const same = await Promise.all(Array.from({length: Math.ceil(keys.length / 30)}, (_, index) =>
    pupils.where("sortName", "in", keys.slice(index * 30, index * 30 + 30)).select("sortName", "number").get()));
  for (const pupil of same.flatMap((part) => part.docs)) {
    const line = byName.get(String(pupil.get("sortName")));
    if (line && pupil.id !== own(line.line)) {
      problems.push(lineProblem(line.line, new EducoreError("ZEDU-PUP-005", "A pupil with this name is already in the school ({number}).", "already-exists", {number: String(pupil.get("number"))}), true));
    }
  }
  for (const found of classes.docs) {
    const coming = lines.filter((line) => line.classId === found.id);
    if (Number(found.get("pupilCount") ?? 0) + coming.length > LIMITS.classPupils) problems.push(lineProblem(coming[0].line, classFull()));
  }
  return {lines, problems: problems.sort((a, b) => a.line - b.line)};
}

/** Checks a whole file. Nothing is saved. */
async function checkPupils(context: Context, data: Data): Promise<Data> {
  need(context, "pupils");
  const {lines, problems} = await review(context, rowsOf(data, LIMITS.importRows));
  return {ready: lines.length, problems};
}

/** Saves a group of lines: all of them or none. A line with an error stops it; warnings were shown before. */
async function importPupils(context: Context, data: Data): Promise<Data> {
  need(context, "pupils");
  const importId = id(data.importId).slice(0, 60);
  const idOf = (line: number) => `${importId}-${line}`;
  const {lines, problems} = await review(context, rowsOf(data, LIMITS.importBatch), idOf);
  const errors = problems.filter((item) => !item.warning);
  if (errors.length) return {added: 0, problems: errors};
  const added = await add(context, lines.map((line) => ({...line, pupilId: idOf(line.line)})));
  if (added) await audit(context.home, context.caller, "created", "pupils", importId, String(context.schoolData.name), `${added} pupils imported`, true);
  return {added, problems: []};
}

export const PUPIL_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {savePupil, movePupil, leavePupil, checkPupils, importPupils};
