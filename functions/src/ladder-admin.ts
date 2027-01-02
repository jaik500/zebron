/* eslint-disable max-len */
/**
 * Admin → Risk It or Keep It, for platform administrators: opening the game,
 * the questions, the reports and the figures (ZEB-PLT-STR-003, sections 5 and 8).
 */
import {FieldValue} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {LadderQuestion, MIN_PER_ROUND, ROUNDS, bankFrom, bankProblems, dayOf, weekOf} from "./ladder-core";
import {LadderSettings, forgetLadderSettings, ladderBank, ladderBankRef, ladderSettingsFrom, ladderSettingsRef, ladderStatsRef, refuseLadder} from "./ladder-store";
import {requirePlatformAdministrator} from "./platform-admin-authorization";
import {Data, audit, db, isId, now, textOf} from "./weekly-quiz-store";

const WEEKS = 6;
interface Admin { uid: string; name: string }

export const ladderAdminAction = onCall({region: "us-central1"}, async (request) => {
  await requirePlatformAdministrator(request);
  const uid = request.auth?.uid ?? "";
  const by: Admin = {uid, name: textOf(request.auth?.token?.name, 80) || uid};
  const data = (request.data ?? {}) as Data;
  try {
    switch (data.action) {
    case "overview": return await overview();
    case "setOpen": return await setOpen(by, data);
    case "questions": return await questions(by);
    case "importQuestions": return await importQuestions(by, data);
    case "withdraw": return await withdraw(by, data);
    case "resolveReport": return await resolveReport(by, data);
    default: throw refuseLadder("002", "Unknown action.", "invalid-argument");
    }
  } finally {
    forgetLadderSettings();
  }
});

const load = async (): Promise<LadderSettings> => ladderSettingsFrom((await ladderSettingsRef().get()).data());
/** Questions in use, for each round. */
const perRound = (settings: LadderSettings, list: LadderQuestion[]): number[] =>
  Array.from({length: ROUNDS}, (_, i) => list.filter((item) => item.round === i + 1 && !settings.withdrawn.includes(item.id)).length);

async function overview() {
  const thisWeek = Date.parse(`${weekOf(dayOf(now()))}T00:00:00Z`);
  const weeks = Array.from({length: WEEKS}, (_, i) => new Date(thisWeek - i * 7 * 86400000).toISOString().slice(0, 10));
  const [settings, stats, reports] = await Promise.all([
    load(), db().getAll(...weeks.map(ladderStatsRef)), db().collection("ladderReports").where("state", "==", "open").limit(200).get(),
  ]);
  const {list, byId} = await ladderBank(settings.bank);
  const rounds = (value: unknown): number[] => Array.from({length: ROUNDS}, (_, i) => Number((value as Data | undefined)?.[String(i + 1)] ?? 0));
  return {
    open: settings.open, checkedBy: settings.checkedBy, perRound: perRound(settings, list), minPerRound: MIN_PER_ROUND,
    weeks: stats.map((snap, index) => ({
      week: weeks[index], games: Number(snap.get("games") ?? 0), people: Number(snap.get("people") ?? 0), newPeople: Number(snap.get("newPeople") ?? 0),
      kept: rounds(snap.get("kept")), lost: rounds(snap.get("lost")), top: rounds(snap.get("top"))[ROUNDS - 1],
    })),
    reports: reports.docs.map((doc) => ({
      id: doc.id, what: doc.get("what"), question: doc.get("question") ?? "", about: doc.get("about") ?? "", nickname: doc.get("nickname") ?? "", text: doc.get("text") ?? "", at: doc.get("at") ?? 0,
      // Without the answer: reading a report must not take away a place in the ranking.
      asks: byId.get(String(doc.get("question") ?? ""))?.text.en ?? "",
    })).sort((a, b) => a.at - b.at),
  };
}

async function setOpen(by: Admin, data: Data) {
  const open = data.open === true;
  const checkedBy = textOf(data.checkedBy, 80);
  if (open) {
    if (checkedBy.length < 3) throw refuseLadder("020", "Write the name of the person who checked the questions.", "invalid-argument");
    const settings = await load();
    if (perRound(settings, (await ladderBank(settings.bank)).list).some((count) => count < MIN_PER_ROUND)) throw refuseLadder("023", `Each round needs at least ${MIN_PER_ROUND} questions in use.`);
  }
  await ladderSettingsRef().set({open, ...(open ? {checkedBy} : {})}, {merge: true});
  await audit(by, open ? "ladderOpen" : "ladderClose", "", open ? {checkedBy} : {});
  return {saved: true};
}

/** All questions with their answers. Whoever opens them no longer has a place in the ranking. */
async function questions(by: Admin) {
  const settings = await load();
  if (!settings.saw.includes(by.uid)) {
    await ladderSettingsRef().set({saw: FieldValue.arrayUnion(by.uid)}, {merge: true});
    await audit(by, "ladderQuestions", "");
  }
  return {questions: (await ladderBank(settings.bank)).list.map((item) => ({...item, withdrawn: settings.withdrawn.includes(item.id)}))};
}

/** A new list takes the place of the old one. The game closes until someone confirms that the questions were checked. */
async function importQuestions(by: Admin, data: Data) {
  const list = bankFrom(data.questions);
  const problems = list.length ? bankProblems(list) : ["There is no question in this file."];
  if (problems.length) throw new HttpsError("invalid-argument", "These questions cannot be loaded yet.", {id: "ZPLT-RSK-024", problems: problems.slice(0, 50)});
  await db().runTransaction(async (transaction) => {
    const before = ladderSettingsFrom((await transaction.get(ladderSettingsRef())).data());
    transaction.set(ladderBankRef(), {json: JSON.stringify(list), by: by.uid, at: now()});
    transaction.set(ladderSettingsRef(), {bank: before.bank + 1, open: false, checkedBy: "", saw: FieldValue.arrayUnion(by.uid)}, {merge: true});
    audit(by, "ladderImport", "", {questions: list.length}, transaction);
  });
  return {loaded: list.length};
}

/** A wrong question is not asked any more; it can come back after a correction. */
async function withdraw(by: Admin, data: Data) {
  const id = data.question;
  if (typeof id !== "string" || !(await ladderBank((await load()).bank)).byId.has(id)) throw refuseLadder("021", "This question was not found.", "not-found");
  const back = data.back === true;
  await ladderSettingsRef().set({withdrawn: back ? FieldValue.arrayRemove(id) : FieldValue.arrayUnion(id)}, {merge: true});
  await audit(by, back ? "ladderRestore" : "ladderWithdraw", "", {question: id});
  return {saved: true};
}

async function resolveReport(by: Admin, data: Data) {
  const ref = isId(data.id) ? db().doc(`ladderReports/${data.id}`) : null;
  if (!ref || !(await ref.get()).exists) throw refuseLadder("022", "This report was not found.", "not-found");
  await ref.update({state: "closed", closedBy: by.uid, closedAt: now()});
  return {saved: true};
}
