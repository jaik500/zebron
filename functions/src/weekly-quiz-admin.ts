/* eslint-disable max-len */
/**
 * Admin → Pick a Number, for platform administrators: settings, quizzes, the
 * page of each quiz, prize payments, reports (ZEB-PLT-STR-002, section 12).
 *
 * The right answers of a coming or open quiz are shown only to the people who
 * prepare it, and to someone who opens them with a written reason. Winning
 * numbers are never sent before the picking closes.
 */
import {FieldPath, FieldValue} from "firebase-admin/firestore";
import {onCall} from "firebase-functions/v2/https";

import {renameInLadder} from "./ladder-store";
import {requirePlatformAdministrator} from "./platform-admin-authorization";
import {forgetCache, askPayment, publicWinner, renameInLists} from "./weekly-quiz";
import {
  About, CHOICES, HOUR_MS, LIMITS, LOGO_MAX, QUESTIONS, Question, QuizSettings, QuizTimes, aboutFrom, aboutProblems, checkAbout, checkSettings, mostOpen, nicknameKey, overlaps, passFrom, phaseOf, prizeProblems, questionKey, questionProblems,
  questionsFrom, seedFingerprint, timesFor,
} from "./weekly-quiz-core";
import {mark, newSeed, rescheduled, runDue} from "./weekly-quiz-job";
import {
  Current, Data, Player, Week, audit, boardRef, contentFrom, contentRef, currentFrom, db, detailsComplete, entryFrom, entryRef, isId, isWeekly, now, playerFrom,
  playerRef, pointsRef, refuse, settingsRef, textOf, timesOf, totalsRef, weekFrom, weekIdOf, weekRef,
} from "./weekly-quiz-store";

const PAGE = 50;
const LIST = 40;
/** Earlier quizzes searched for a question used before: about ten years of them. */
const PAST = 500;
interface Admin { uid: string; name: string }

export const weeklyQuizAdminAction = onCall({region: "us-central1", timeoutSeconds: 540, memory: "512MiB"}, async (request) => {
  await requirePlatformAdministrator(request);
  const uid = request.auth?.uid ?? "";
  const by: Admin = {uid, name: textOf(request.auth?.token?.name, 80) || uid};
  const data = (request.data ?? {}) as Data;
  forgetCache();
  try {
    switch (data.action) {
    case "overview": return await overview();
    case "saveSettings": return await saveSettings(by, data);
    case "createQuiz": return await createQuiz(by, data);
    case "saveDraft": return await saveDraft(by, data);
    case "saveAbout": return await saveAbout(by, data);
    case "editQuiz": return await editQuiz(by, data);
    case "pastQuestions": return await pastQuestions();
    case "deleteDraft": return await deleteDraft(by, data);
    case "schedule": return await schedule(by, data);
    case "backToDraft": return await backToDraft(by, data);
    case "cancel": return await cancel(by, data);
    case "extend": return await extend(by, data);
    case "quiz": return await quizPage(by, data);
    case "prepare": return await prepare(by, data);
    case "reveal": return await reveal(by, data);
    case "withdraw": return await withdraw(by, data);
    case "people": return await people(data);
    case "export": return await exportPeople(by, data);
    case "cancelWin": return await cancelWin(by, data);
    case "reports": return await reports();
    case "resolveReport": return await resolveReport(by, data);
    case "requests": return await requests();
    case "answerRequest": return await answerRequest(by, data);
    case "member": return await member(data);
    case "settleMember": return await settleMember(by, data);
    case "freeze": return await freeze(by, data);
    case "correctBirthDate": return await correctBirthDate(by, data);
    case "replaceNickname": return await replaceNickname(by, data);
    case "run": return {done: await runDue()};
    default: throw refuse("003", "Unknown quiz action.", "invalid-argument");
    }
  } finally {
    forgetCache();
  }
});

const reasonOf = (value: unknown): string => {
  const reason = textOf(value, 500);
  if (reason.length < 5) throw refuse("030", "Write the reason in a few words.", "invalid-argument");
  return reason;
};
const memberOf = (value: unknown): string => {
  if (!isId(value)) throw refuse("031", "Choose a member.", "invalid-argument");
  return value;
};
const phase = (week: Week) => phaseOf(week.status, timesOf(week), now());

// ---------------------------------------------------------------------------
// Overview and settings
// ---------------------------------------------------------------------------

async function overview() {
  const [settingsSnap, totals, weeks, asked, reported] = await Promise.all([
    settingsRef().get(), totalsRef().get(),
    db().collection("pickWeekly").orderBy("createdAt", "desc").limit(LIST).get(),
    db().collection("pickPrizePoints").where("state", "==", "asked").count().get(),
    db().collection("pickReports").where("state", "==", "open").count().get(),
  ]);
  const current = currentFrom(settingsSnap.data());
  const quizzes = weeks.docs.map((doc) => weekFrom(doc.id, doc.data()));
  const running = quizzes.find((week) => week.status === "picking");
  const won = Number(totals.get("won") ?? 0); const paid = Number(totals.get("paid") ?? 0); const cancelled = Number(totals.get("cancelled") ?? 0);
  return {
    now: now(), settings: current.settings, limits: LIMITS, carried: current.carried,
    // Winners of a quiz still open are not in "won" yet: that would show how many prizes are left.
    money: {won, paid, cancelled, owed: won - paid - cancelled, setAside: running ? running.winningCount * running.settings.prizePoints : 0},
    waiting: {payments: asked.data().count, reports: reported.data().count},
    quizzes: quizzes.map((week) => ({
      weekId: week.weekId, phase: phase(week), ...timesOf(week), prizes: week.settings.prizesOn,
      kind: week.kind, title: week.title.en, sponsor: week.sponsor?.name ?? "", sponsored: !!week.sponsor,
      // Counted when the quiz closes.
      took: week.results.length ? week.took : null, perfect: week.results.length ? week.perfect : null,
      winners: week.winners.length, checkedBy: week.checkedBy,
    })).sort((a, b) => (b.opensAt || Infinity) - (a.opensAt || Infinity)),
  };
}

async function saveSettings(by: Admin, data: Data) {
  const checked = checkSettings((data.settings ?? {}) as Data);
  if (!checked.ok) throw refuse("032", checked.message, "invalid-argument");
  await db().runTransaction(async (transaction) => {
    const before = currentFrom((await transaction.get(settingsRef())).data()).settings;
    if (checked.value.prizesOn && !before.prizesOn && data.rulesChecked !== true) {
      throw refuse("033", "Before prizes are turned on, confirm that the rules on prizes by chance were checked.");
    }
    transaction.set(settingsRef(), {...checked.value}, {merge: true});
    audit(by, "settings", "", {before: {...before}, after: {...checked.value}}, transaction);
  });
  return {saved: true};
}

// ---------------------------------------------------------------------------
// Preparing a quiz
// ---------------------------------------------------------------------------

/** An empty draft, or a copy of a finished or cancelled quiz (data.from). */
async function createQuiz(by: Admin, data: Data) {
  const weekId = db().collection("pickWeekly").doc().id;
  let questions = questionsFrom([]);
  let pass = 0;
  let about: About = aboutFrom({kind: data.kind});
  const from = data.from === undefined ? "" : weekIdOf(data.from);
  if (from) {
    const [weekSnap, contentSnap] = await Promise.all([weekRef(from).get(), contentRef(from).get()]);
    const week = weekFrom(from, weekSnap.data());
    if (!["done", "cancelled"].includes(week.status)) throw refuse("054", "Only a finished or cancelled quiz can be used again.");
    questions = questionsFrom(contentFrom(contentSnap.data()).questions);
    pass = weekSnap.get("pass") ?? 0;
    // Each quiz with a sponsor needs its own agreement.
    about = aboutFrom({...week, sponsor: week.sponsor && {...week.sponsor, agreement: "", allowed: false}});
  }
  const batch = db().batch();
  batch.create(weekRef(weekId), {status: "draft", createdAt: now(), preparers: [by], pass, ...about});
  batch.create(contentRef(weekId), {questions});
  await batch.commit();
  await audit(by, "create", weekId, from ? {from} : {});
  return {weekId};
}

/** Finished quizzes: their answers are public. */
async function finishedQuizzes(): Promise<Week[]> {
  const snap = await db().collection("pickWeekly").orderBy("closesAt", "desc").limit(PAST).get();
  return snap.docs.map((doc) => weekFrom(doc.id, doc.data())).filter((week) => week.results.length);
}

/** For each question: when a finished quiz last used it, or 0. */
async function usedAtOf(questions: Question[], weekId: string): Promise<number[]> {
  const last = new Map<string, number>();
  for (const week of await finishedQuizzes()) {
    if (week.weekId === weekId) continue;
    for (const {text} of week.questions) {
      for (const key of [questionKey(text.en), questionKey(text.fr)]) if (key && !last.has(key)) last.set(key, week.closesAt);
    }
  }
  return questions.map(({text}) => Math.max(last.get(questionKey(text.en)) ?? 0, last.get(questionKey(text.fr)) ?? 0));
}

/** The questions of finished quizzes, to take some into a draft. The same question is listed once, with its last use. */
async function pastQuestions() {
  const seen = new Set<string>();
  const questions: Data[] = [];
  for (const week of await finishedQuizzes()) {
    week.questions.forEach((question, index) => {
      const key = questionKey(question.text.en);
      if (seen.has(key)) return;
      seen.add(key);
      const {answer, explanation, counts} = week.results[index];
      questions.push({...question, answer, explanation, usedAt: week.closesAt, took: week.took, right: counts[answer] ?? 0, withdrawn: week.withdrawn.includes(index)});
    });
  }
  return {questions};
}

/** The settings a quiz is played with. Only the Quiz of the Week can have prizes. */
const settingsOf = (week: Week, settings: QuizSettings): QuizSettings => week.kind === "weekly" ? settings : {...settings, openHours: week.openHours, prizesOn: false};

/** Two Quizzes of the Week never overlap; and not too many quizzes of any kind are open at once. */
function checkCalendar(current: Current, week: Week, times: QuizTimes): void {
  const others = current.schedule.filter((item) => item.weekId !== week.weekId);
  if (week.kind === "weekly" && others.some((item) => isWeekly(item) && overlaps(item, times))) throw refuse("038", "Another quiz is not finished at that time. Choose a later opening.");
  if (mostOpen(others, times) > current.settings.openAtOnce) {
    throw refuse("057", "Too many quizzes are open at that time. Choose another time, or raise the number in Settings.");
  }
}

/** Everything still missing before members may play these questions. */
function allProblems(questions: Question[], pass: number, checkedBy: string, settings: QuizSettings, usedAt: number[], about: About): string[] {
  const problems = [...aboutProblems(about), ...questionProblems(questions)];
  if (!checkedBy) problems.push("Write the name of the person who checked the questions.");
  if (settings.prizesOn && settings.winners > 0) problems.push(...prizeProblems(questions, pass, usedAt));
  return problems;
}

/** The questions as members may see them. */
const withoutAnswers = (questions: Question[]) => questions.map(({text, choices}) => ({text, choices}));

const isPreparer = (week: Week, by: Admin) => week.preparers.some((person) => person.uid === by.uid);
/** Whoever has seen the answers cannot play, so they may correct them. */
const mayEdit = (week: Week, by: Admin) => isPreparer(week, by) || week.revealed.some((person) => person.uid === by.uid);

async function saveDraft(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const questions = questionsFrom(data.questions);
  const pass = passFrom(data.pass, questions.length);
  const about = await db().runTransaction(async (transaction): Promise<About> => {
    const week = weekFrom(weekId, (await transaction.get(weekRef(weekId))).data());
    if (week.status !== "draft") throw refuse("034", "This quiz is no longer a draft. Take it back to a draft first.");
    if (!isPreparer(week, by)) throw refuse("035", "Only the people who prepare this quiz can change it.", "permission-denied");
    transaction.update(contentRef(weekId), {questions});
    transaction.update(weekRef(weekId), {checkedBy: textOf(data.checkedBy, 120), pass, updatedAt: now()});
    return week;
  });
  return {saved: true, problems: [...aboutProblems(about), ...questionProblems(questions)], usedAt: await usedAtOf(questions, weekId)};
}

/**
 * The kind, title, hours and sponsor. Kind and hours are fixed once the quiz is
 * scheduled; a spelling mistake in the title or the sponsor can be corrected
 * until it closes.
 */
async function saveAbout(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const checked = checkAbout(data);
  if (!checked.ok) throw refuse("058", checked.message, "invalid-argument");
  await db().runTransaction(async (transaction) => {
    const week = weekFrom(weekId, (await transaction.get(weekRef(weekId))).data());
    if (!["draft", "soon", "open"].includes(phase(week))) throw refuse("055", "Only a quiz that is scheduled or open can be corrected.");
    if (!isPreparer(week, by)) throw refuse("035", "Only the people who prepare this quiz can change it.", "permission-denied");
    const draft = week.status === "draft";
    const about: About = draft ? checked.value : aboutFrom({...checked.value, kind: week.kind, openHours: week.openHours});
    if (!draft) {
      const problems = aboutProblems(about);
      if (problems.length) throw refuse("037", "The quiz is not complete.", "failed-precondition", {problems});
      audit(by, "about", weekId, {title: about.title, sponsor: about.sponsor?.name ?? "", agreement: about.sponsor?.agreement ?? ""}, transaction);
    }
    transaction.update(weekRef(weekId), {...about, updatedAt: now()});
  });
  return {saved: true};
}

/**
 * Corrects a scheduled or open quiz while nobody has sent answers. Its times,
 * secret code and fingerprint stay. Answers sent meanwhile either stop the
 * change (056) or carry the old version number and are refused (053): both
 * transactions read the quiz's record.
 */
async function editQuiz(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const questions = questionsFrom(data.questions);
  const pass = passFrom(data.pass, questions.length);
  const checkedBy = textOf(data.checkedBy, 120);
  const usedAt = await usedAtOf(questions, weekId);
  await db().runTransaction(async (transaction) => {
    const [weekSnap, contentSnap, played] = await Promise.all([
      transaction.get(weekRef(weekId)), transaction.get(contentRef(weekId)), transaction.get(weekRef(weekId).collection("entries").limit(1)),
    ]);
    const week = weekFrom(weekId, weekSnap.data());
    if (!["soon", "open"].includes(phase(week))) throw refuse("055", "Only a quiz that is scheduled or open can be corrected.");
    if (!mayEdit(week, by)) throw refuse("035", "Only the people who prepare this quiz can change it.", "permission-denied");
    if (!played.empty) throw refuse("056", "Someone has already sent answers, so the questions can no longer be changed. You can withdraw a wrong question.");
    const problems = allProblems(questions, pass, checkedBy, week.settings, usedAt, week);
    if (problems.length) throw refuse("037", "The quiz is not complete.", "failed-precondition", {problems});
    const before = contentFrom(contentSnap.data()).questions;
    const changed = questions.map((question, index) => JSON.stringify(question) === JSON.stringify(questionsFrom(before)[index]) ? 0 : index + 1).filter(Boolean);
    transaction.update(contentRef(weekId), {questions});
    transaction.update(weekRef(weekId), {questions: withoutAnswers(questions), pass, checkedBy, version: week.version + 1, withdrawn: [], updatedAt: now()});
    audit(by, "editQuiz", weekId, {changed, before: before.length, after: questions.length, pass}, transaction);
  });
  return {saved: true};
}

async function deleteDraft(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  await db().runTransaction(async (transaction) => {
    const week = weekFrom(weekId, (await transaction.get(weekRef(weekId))).data());
    if (week.status !== "draft") throw refuse("034", "This quiz is no longer a draft. Take it back to a draft first.");
    if (!isPreparer(week, by)) throw refuse("035", "Only the people who prepare this quiz can change it.", "permission-denied");
    transaction.delete(contentRef(weekId));
    transaction.delete(weekRef(weekId));
    audit(by, "deleteDraft", weekId, {}, transaction);
  });
  return {deleted: true};
}

/** Fixes the times and settings, makes the secret code and publishes its fingerprint. */
async function schedule(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const opensAt = data.opensAt;
  if (typeof opensAt !== "number" || !Number.isInteger(opensAt) || opensAt < now() - 5 * 60000) throw refuse("036", "Choose an opening time that is not in the past.", "invalid-argument");
  // Read before the transaction: past quizzes do not change.
  const usedAt = await usedAtOf(contentFrom((await contentRef(weekId).get()).data()).questions, weekId);
  return db().runTransaction(async (transaction) => {
    const [weekSnap, contentSnap, settingsSnap] = await Promise.all([
      transaction.get(weekRef(weekId)), transaction.get(contentRef(weekId)), transaction.get(settingsRef()),
    ]);
    const week = weekFrom(weekId, weekSnap.data());
    if (week.status !== "draft") throw refuse("034", "This quiz is no longer a draft. Take it back to a draft first.");
    if (!isPreparer(week, by)) throw refuse("035", "Only the people who prepare this quiz can change it.", "permission-denied");
    const {questions} = contentFrom(contentSnap.data());
    const current = currentFrom(settingsSnap.data());
    const pass = passFrom(weekSnap.get("pass"), questions.length);
    const settings = settingsOf(week, current.settings);
    const problems = allProblems(questions, pass, week.checkedBy, settings, usedAt, week);
    if (problems.length) throw refuse("037", "The quiz is not complete.", "failed-precondition", {problems});
    const times = timesFor(opensAt, settings);
    checkCalendar(current, week, times);
    const seed = newSeed();
    const next: Week = {...week, ...times, status: "scheduled", settings};
    transaction.update(contentRef(weekId), {seed});
    transaction.update(weekRef(weekId), {
      status: "scheduled", ...times, settings: {...settings}, fingerprint: seedFingerprint(seed), withdrawn: [], pass,
      questions: withoutAnswers(questions),
    });
    transaction.set(settingsRef(), {schedule: rescheduled(current, next)}, {merge: true});
    audit(by, "schedule", weekId, {opensAt, kind: week.kind, ...(week.sponsor ? {sponsor: week.sponsor.name, agreement: week.sponsor.agreement} : {})}, transaction);
    return {scheduled: true, ...times};
  });
}

async function leaveSchedule(by: Admin, weekId: string, action: string, check: (week: Week) => void, change: Data, reason = "") {
  await db().runTransaction(async (transaction) => {
    const [weekSnap, settingsSnap] = await Promise.all([transaction.get(weekRef(weekId)), transaction.get(settingsRef())]);
    const week = weekFrom(weekId, weekSnap.data());
    check(week);
    const current = currentFrom(settingsSnap.data());
    transaction.update(weekRef(weekId), change);
    transaction.set(settingsRef(), {schedule: current.schedule.filter((item) => item.weekId !== weekId)}, {merge: true});
    audit(by, action, weekId, {reason}, transaction);
  });
}

async function backToDraft(by: Admin, data: Data) {
  await leaveSchedule(by, weekIdOf(data.weekId), "backToDraft", (week) => {
    if (phase(week) !== "soon") throw refuse("039", "Only a quiz that has not opened can go back to a draft.");
    if (!isPreparer(week, by)) throw refuse("035", "Only the people who prepare this quiz can change it.", "permission-denied");
  }, {status: "draft", questions: [], fingerprint: "", opensAt: 0, closesAt: FieldValue.delete(), picksOpenAt: 0, endsAt: 0});
  return {saved: true};
}

async function cancel(by: Admin, data: Data) {
  const reason = reasonOf(data.reason);
  await leaveSchedule(by, weekIdOf(data.weekId), "cancel", (week) => {
    if (!["soon", "open"].includes(phase(week))) throw refuse("040", "Only a quiz that has not closed can be cancelled.");
  }, {status: "cancelled", cancelReason: reason}, reason);
  return {cancelled: true};
}

/** For a quiz that is open, when Zebron was down. Every later time moves with it. */
async function extend(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const hours = data.hours;
  const reason = reasonOf(data.reason);
  if (typeof hours !== "number" || !Number.isInteger(hours) || hours < 1 || hours > 48) throw refuse("041", "Add 1 to 48 hours.", "invalid-argument");
  return db().runTransaction(async (transaction) => {
    const [weekSnap, settingsSnap] = await Promise.all([transaction.get(weekRef(weekId)), transaction.get(settingsRef())]);
    const week = weekFrom(weekId, weekSnap.data());
    if (phase(week) !== "open") throw refuse("042", "Only a quiz that is open can stay open longer.");
    const more = hours * HOUR_MS;
    const times = {opensAt: week.opensAt, closesAt: week.closesAt + more, picksOpenAt: week.picksOpenAt + more, endsAt: week.endsAt + more};
    const current = currentFrom(settingsSnap.data());
    checkCalendar(current, week, times);
    transaction.update(weekRef(weekId), times);
    transaction.set(settingsRef(), {schedule: rescheduled(current, {...week, ...times})}, {merge: true});
    audit(by, "extend", weekId, {hours, reason}, transaction);
    return times;
  });
}

// ---------------------------------------------------------------------------
// The page of one quiz
// ---------------------------------------------------------------------------

async function quizPage(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const weekSnap = await weekRef(weekId).get();
  const week = weekFrom(weekId, weekSnap.data());
  const rawPass = weekSnap.get("pass");
  const now_ = phase(week);
  const closed = ["checking", "picking", "done"].includes(now_) || (now_ === "counting" && week.status === "picking");
  const revealed = week.revealed.some((person) => person.uid === by.uid);
  const maySee = closed || isPreparer(week, by) || revealed;
  const content = maySee ? contentFrom((await contentRef(weekId).get()).data()) : null;
  // While the quiz is open the database counts the entries; afterwards the total is stored.
  const took = closed ? week.took : week.status === "draft" ? 0 : (await weekRef(weekId).collection("entries").count().get()).data().count;
  const opened = week.sponsor && week.status !== "draft" ? (await weekRef(weekId).collection("opens").count().get()).data().count : null;
  const taken = week.status === "picking" ? (await boardRef(weekId).get()).get("taken") : null;
  const draft = week.status === "draft" && content;
  await audit(by, "open", weekId);
  return {
    now: now(), weekId, phase: now_, ...timesOf(week), kind: week.kind, title: week.title, openHours: week.openHours, sponsor: week.sponsor, logoMax: LOGO_MAX,
    // The title and the sponsor, until the quiz closes.
    aboutEditable: ["draft", "soon", "open"].includes(now_) && isPreparer(week, by), settings: week.settings, checkedBy: week.checkedBy, preparers: week.preparers, revealed: week.revealed,
    pass: draft ? passFrom(rawPass, content.questions.length) : week.pass, total: draft ? content.questions.length : week.questions.length, limits: {questions: QUESTIONS, choices: CHOICES},
    usedAt: draft ? await usedAtOf(content.questions, weekId) : [],
    // Until the first answers arrive the questions can be corrected.
    editable: ["soon", "open"].includes(now_) && !took && mayEdit(week, by),
    preparer: isPreparer(week, by), fingerprint: week.fingerprint, cancelReason: week.cancelReason, withdrawn: week.withdrawn,
    steps: {
      opened, took, perfect: closed ? week.perfect : null, mayPick: closed && week.settings.prizesOn ? week.mayPick : null,
      picked: week.status === "picking" ? (Array.isArray(taken) ? taken.length : 0) : week.status === "done" && week.numbers ? week.picked : null,
      won: week.status === "done" && week.numbers ? week.winners.filter((winner) => !winner.cancelled).length : null,
    },
    questions: content ? content.questions.map((question, index) => ({...question, counts: closed ? week.results[index]?.counts ?? [] : null})) : null,
    problems: week.status === "draft" && content ? [...aboutProblems(week), ...questionProblems(content.questions)] : [],
    outcome: week.status === "done" && week.numbers ?
      {numbers: week.numbers, winning: week.winning, toNext: week.toNext, seed: week.seed, winners: week.winners.map((winner) => ({...publicWinner(winner), uid: winner.uid}))} : null,
    numbers: week.numbers, winningCount: week.winningCount,
  };
}

/** A second administrator joins to check the questions, or takes over a draft. */
async function prepare(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  await db().runTransaction(async (transaction) => {
    const week = weekFrom(weekId, (await transaction.get(weekRef(weekId))).data());
    if (isPreparer(week, by)) return;
    if (week.preparers.length >= 2) throw refuse("043", "Two people already prepare this quiz.");
    if (!["draft", "soon"].includes(phase(week))) throw refuse("034", "This quiz is no longer a draft. Take it back to a draft first.");
    transaction.update(weekRef(weekId), {preparers: [...week.preparers, by]});
    audit(by, "prepare", weekId, {}, transaction);
  });
  return {saved: true};
}

async function reveal(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const reason = reasonOf(data.reason);
  await db().runTransaction(async (transaction) => {
    const [weekSnap, entry] = await Promise.all([transaction.get(weekRef(weekId)), transaction.get(entryRef(weekId, by.uid))]);
    const week = weekFrom(weekId, weekSnap.data());
    if (week.revealed.some((person) => person.uid === by.uid)) return;
    transaction.update(weekRef(weekId), {revealed: [...week.revealed, {...by, at: now(), reason}]});
    audit(by, "reveal", weekId, {reason, hadAnswered: entry.exists}, transaction);
  });
  return {saved: true};
}

/** A wrong question counts as right for everyone. Possible until the picking opens. */
async function withdraw(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const reason = reasonOf(data.reason);
  const question = data.question;
  if (typeof question !== "number" || !Number.isInteger(question) || question < 0) throw refuse("023", "Choose the question you want to report.", "invalid-argument");
  const again = await db().runTransaction(async (transaction) => {
    const [weekSnap, settingsSnap] = await Promise.all([transaction.get(weekRef(weekId)), transaction.get(settingsRef())]);
    const week = weekFrom(weekId, weekSnap.data());
    const state = phase(week);
    const checking = week.status === "checking" && now() < week.picksOpenAt;
    if (!checking && state !== "open") throw refuse("044", "A question can be withdrawn while the quiz is open and until the check is over.");
    if (question >= week.questions.length) throw refuse("023", "Choose the question you want to report.", "invalid-argument");
    if (week.withdrawn.includes(question)) return false;
    transaction.update(weekRef(weekId), {withdrawn: [...week.withdrawn, question], ...(checking ? {status: "marking"} : {})});
    if (checking) transaction.set(settingsRef(), {schedule: rescheduled(currentFrom(settingsSnap.data()), {...week, status: "marking"})}, {merge: true});
    audit(by, "withdraw", weekId, {question: question + 1, reason}, transaction);
    return checking;
  });
  if (again) await mark(weekId);
  return {saved: true};
}

const shownName = (player: Player) => player.nickname || (player.neutral ? `Player ${player.neutral}` : "Player");

/** People who earned the badge, 50 at a time. No number that wins, no phone number, no date of birth. */
async function peoplePage(weekId: string, after: string, size: number) {
  const week = weekFrom(weekId, (await weekRef(weekId).get()).data());
  let query = weekRef(weekId).collection("entries").where("perfect", "==", true).orderBy(FieldPath.documentId()).limit(size);
  if (after) query = query.startAfter(after);
  const page = await query.get();
  const players = page.empty ? [] : await db().getAll(...page.docs.map((doc) => playerRef(doc.id)));
  const over = week.status === "done";
  const rows = page.docs.map((doc, index) => {
    const entry = entryFrom(doc.data());
    const player = playerFrom(players[index].data());
    const winner = over ? week.winners.find((item) => item.uid === doc.id) : undefined;
    return {
      uid: doc.id, name: shownName(player), answeredAt: entry?.at ?? 0,
      state: entry?.noPick || (!week.settings.prizesOn ? "badge" : entry?.number ? "picked" : over ? "missed" : detailsComplete(player) ? "waiting" : "details"),
      pickedAt: entry?.pickedAt ?? 0, number: entry?.number ?? 0,
      won: winner ? (winner.cancelled ? "cancelled" : winner.how) : "",
    };
  });
  return {rows, next: page.size === size ? page.docs[page.size - 1].id : ""};
}

async function people(data: Data) {
  return peoplePage(weekIdOf(data.weekId), isId(data.after) ? data.after : "", PAGE);
}

async function exportPeople(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const rows: Data[] = [];
  for (let after = ""; rows.length < 20000;) {
    const page = await peoplePage(weekId, after, 300);
    rows.push(...page.rows);
    if (!page.next) break;
    after = page.next;
  }
  await audit(by, "export", weekId, {rows: rows.length});
  return {rows};
}

// ---------------------------------------------------------------------------
// Wins, payments and members
// ---------------------------------------------------------------------------

/**
 * A win obtained by cheating. The record of the win stays; the points not yet
 * redeemed go back, and the prize goes to the next quiz.
 */
async function cancelWin(by: Admin, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const reason = reasonOf(data.reason);
  await db().runTransaction(async (transaction) => {
    const [weekSnap, settingsSnap] = await Promise.all([transaction.get(weekRef(weekId)), transaction.get(settingsRef())]);
    const week = weekFrom(weekId, weekSnap.data());
    const winner = week.winners.find((item) => item.number === data.number);
    if (!winner || winner.cancelled || !winner.uid) throw refuse("045", "This win was not found, or it is already cancelled.", "not-found");
    const player = playerFrom((await transaction.get(playerRef(winner.uid))).data());
    const back = Math.min(player.balance, week.settings.prizePoints);
    transaction.create(pointsRef(`${weekId}_${winner.uid}_cancel`), {type: "cancel", uid: winner.uid, weekId, points: -back, reason, by: by.uid, at: now()});
    transaction.set(playerRef(winner.uid), {balance: player.balance - back}, {merge: true});
    transaction.update(weekRef(weekId), {winners: week.winners.map((item) => item.number === winner.number ? {...item, cancelled: true} : item)});
    transaction.set(settingsRef(), {carried: currentFrom(settingsSnap.data()).carried + 1}, {merge: true});
    transaction.set(totalsRef(), {cancelled: FieldValue.increment(back)}, {merge: true});
    audit(by, "cancelWin", weekId, {member: winner.uid, points: back, reason}, transaction);
  });
  return {saved: true};
}

/** Payments to make, oldest first, and the last ones answered. */
async function requests() {
  const [asked, answered, totals] = await Promise.all([
    db().collection("pickPrizePoints").where("state", "==", "asked").limit(300).get(),
    db().collection("pickPrizePoints").orderBy("answeredAt", "desc").limit(50).get(),
    totalsRef().get(),
  ]);
  const row = (doc: FirebaseFirestore.QueryDocumentSnapshot) => {
    const get = (field: string) => doc.get(field) ?? "";
    return {
      id: doc.id, uid: get("uid"), name: get("nickname") || `Player ${get("neutral")}`, points: doc.get("points") ?? 0, at: doc.get("at") ?? 0,
      payoutNumber: get("payoutNumber"), operator: get("operator"), minor: doc.get("minor") === true, state: get("state"),
      method: get("method"), reference: get("reference"), reason: get("reason"), answeredAt: doc.get("answeredAt") ?? 0,
    };
  };
  return {
    asked: asked.docs.map(row).sort((a, b) => a.at - b.at), answered: answered.docs.map(row),
    paid: Number(totals.get("paid") ?? 0),
  };
}

/** Paid by hand (method and reference), or refused with a reason: the points come back. */
async function answerRequest(by: Admin, data: Data) {
  if (!isId(data.id)) throw refuse("046", "This request was not found, or it is already answered.", "not-found");
  const ref = pointsRef(data.id);
  const paid = data.paid === true;
  const reason = paid ? "" : reasonOf(data.reason);
  const method = textOf(data.method, 60);
  const reference = textOf(data.reference, 120);
  if (paid && (!method || !reference)) throw refuse("047", "Say how it was paid, and give the reference of the payment.", "invalid-argument");
  await db().runTransaction(async (transaction) => {
    const snap = await transaction.get(ref);
    if (snap.get("type") !== "ask" || snap.get("state") !== "asked") throw refuse("046", "This request was not found, or it is already answered.", "not-found");
    const uid = String(snap.get("uid"));
    const points = Number(snap.get("points"));
    if (uid === by.uid) throw refuse("048", "Someone else has to answer your own request.", "permission-denied");
    const player = playerFrom((await transaction.get(playerRef(uid))).data());
    if (paid && snap.get("minor") === true && /money|momo|cash/i.test(method)) throw refuse("049", "This member is under 18: pay in airtime or data only.");
    transaction.update(ref, {state: paid ? "paid" : "refused", method, reference, reason, answeredBy: by.uid, answeredAt: now()});
    transaction.set(playerRef(uid), paid ? {asked: player.asked - points, paid: player.paid + points} : {asked: player.asked - points, balance: player.balance + points}, {merge: true});
    if (paid) transaction.set(totalsRef(), {paid: FieldValue.increment(points), ...(player.paid ? {} : {paidPeople: FieldValue.increment(1)})}, {merge: true});
    audit(by, paid ? "paid" : "refused", "", {member: uid, points, reason}, transaction);
  });
  return {saved: true};
}

/** One member, found by nickname or account id. */
async function member(data: Data) {
  const search = textOf(data.search, 128);
  let uid = "";
  const key = nicknameKey(search);
  if (key) uid = String((await db().doc(`pickNames/${key}`).get()).get("uid") ?? "");
  if (!uid && isId(search)) uid = search;
  const snap = uid ? await playerRef(uid).get() : null;
  if (!snap?.exists) throw refuse("050", "No player has this nickname or account.", "not-found");
  const player = playerFrom(snap.data());
  const records = await db().collection("pickPrizePoints").where("uid", "==", uid).limit(200).get();
  return {
    uid, name: shownName(player), nickname: player.nickname, balance: player.balance, asked: player.asked, paid: player.paid, badges: player.badges.length + player.otherBadges.length,
    frozen: player.frozen, frozenNote: player.frozenNote, details: detailsComplete(player), birthDateGiven: !!player.birthDate,
    records: records.docs.map((doc) => ({
      id: doc.id, type: doc.get("type"), points: doc.get("points"), at: doc.get("at"), state: doc.get("state") ?? "", reason: doc.get("reason") ?? "",
    })).sort((a, b) => b.at - a.at),
  };
}

/** Before an account is deleted: pay everything whatever its size, or the member gives the points up. */
async function settleMember(by: Admin, data: Data) {
  const uid = memberOf(data.uid);
  const reason = reasonOf(data.reason);
  await db().runTransaction(async (transaction) => {
    const player = playerFrom((await transaction.get(playerRef(uid))).data());
    if (player.balance <= 0) throw refuse("051", "This member has no prize points to settle.");
    if (data.how === "pay") {
      if (!detailsComplete(player)) throw refuse("019", "Give your details for the prize first.");
      askPayment(transaction, uid, player, player.balance, pointsRef(`ask_${uid}_settle${now()}`));
    } else if (data.how === "giveUp") {
      transaction.create(pointsRef(`up_${uid}_${now()}`), {type: "giveUp", uid, points: -player.balance, reason, by: by.uid, at: now()});
      transaction.set(playerRef(uid), {balance: 0}, {merge: true});
      transaction.set(totalsRef(), {cancelled: FieldValue.increment(player.balance)}, {merge: true});
    } else {
      throw refuse("003", "Unknown quiz action.", "invalid-argument");
    }
    audit(by, `settle-${data.how}`, "", {member: uid, points: player.balance, reason}, transaction);
  });
  return {saved: true};
}

async function playerExists(uid: string): Promise<Player> {
  const snap = await playerRef(uid).get();
  if (!snap.exists) throw refuse("050", "No player has this nickname or account.", "not-found");
  return playerFrom(snap.data());
}

async function freeze(by: Admin, data: Data) {
  const uid = memberOf(data.uid);
  const reason = reasonOf(data.reason);
  await playerExists(uid);
  await playerRef(uid).set({frozen: data.frozen === true, frozenNote: data.frozen === true ? reason : ""}, {merge: true});
  await audit(by, data.frozen === true ? "freeze" : "unfreeze", "", {member: uid, reason});
  return {saved: true};
}

/** Clears the date of birth, so that the member can give the right one. */
async function correctBirthDate(by: Admin, data: Data) {
  const uid = memberOf(data.uid);
  const reason = reasonOf(data.reason);
  await playerExists(uid);
  await playerRef(uid).set({birthDate: "", ageOk: FieldValue.delete()}, {merge: true});
  await audit(by, "clearBirthDate", "", {member: uid, reason});
  return {saved: true};
}

/** The neutral name takes its place; nobody can take the removed nickname. */
async function replaceNickname(by: Admin, data: Data) {
  const uid = memberOf(data.uid);
  const reason = reasonOf(data.reason);
  const player = await playerExists(uid);
  if (!player.nickname) return {saved: true};
  await Promise.all([
    db().doc(`pickNames/${nicknameKey(player.nickname)}`).set({uid: "", removed: true, at: now()}),
    playerRef(uid).set({nickname: "", nicknameAt: 0}, {merge: true}),
  ]);
  await renameInLists(uid, player.wonWeeks, "");
  await renameInLadder(uid, "");
  await audit(by, "replaceNickname", "", {member: uid, nickname: player.nickname, reason});
  return {saved: true};
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

async function reports() {
  const snap = await db().collection("pickReports").where("state", "==", "open").limit(200).get();
  return {
    reports: snap.docs.map((doc) => ({
      id: doc.id, what: doc.get("what"), weekId: doc.get("weekId"), question: doc.get("question") ?? -1, about: doc.get("about") ?? "",
      nickname: doc.get("nickname") ?? "", text: doc.get("text") ?? "", at: doc.get("at") ?? 0,
    })).sort((a, b) => a.at - b.at),
  };
}

async function resolveReport(by: Admin, data: Data) {
  if (!isId(data.id)) throw refuse("052", "This report was not found.", "not-found");
  const ref = db().doc(`pickReports/${data.id}`);
  if (!(await ref.get()).exists) throw refuse("052", "This report was not found.", "not-found");
  await ref.update({state: "closed", note: textOf(data.note, 500), closedBy: by.uid, closedAt: now()});
  return {saved: true};
}
