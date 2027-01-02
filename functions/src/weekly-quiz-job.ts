/* eslint-disable max-len */
/**
 * What happens to a quiz at its times: marking when it closes, the hidden
 * numbers when the picking opens, a reminder, and the winners when it ends.
 * Every step can be repeated after a failure without giving anything twice.
 */
import {randomBytes} from "crypto";

import {FieldPath, FieldValue} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {onSchedule} from "firebase-functions/v2/scheduler";

import {sendPush} from "./push-notifications";
import {
  DAY_MS, GRACE_MS, KEEP_ENTRIES_MS, KEEP_NAMES_MS,
  addBadge, closePicks, listFingerprint, scoreOf, winningNumbers,
} from "./weekly-quiz-core";
import {
  Current, Week, Winner, boardRef, contentFrom, contentRef, creditWin, currentFrom, db, detailsComplete, entryFrom, now,
  playerFrom, playerRef, settingsRef, totalsRef, weekFrom, weekRef,
} from "./weekly-quiz-store";

const PAGE = 400;
export const newSeed = (): string => randomBytes(32).toString("hex");

/** When the job next has something to do for a quiz. */
export function dueAt(week: Week): number {
  switch (week.status) {
  case "scheduled": return week.closesAt + GRACE_MS;
  case "marking": return 0;
  case "checking": return week.picksOpenAt;
  default: return week.reminded ? week.endsAt + GRACE_MS : Math.max(week.picksOpenAt, week.endsAt - DAY_MS);
  }
}

/** The schedule with one quiz's times brought up to date. */
export function rescheduled(current: Current, week: Week): Current["schedule"] {
  const item = {weekId: week.weekId, opensAt: week.opensAt, closesAt: week.closesAt, picksOpenAt: week.picksOpenAt, endsAt: week.endsAt, dueAt: dueAt(week), kind: week.kind};
  return [...current.schedule.filter((entry) => entry.weekId !== week.weekId), item].sort((a, b) => a.opensAt - b.opensAt);
}

const without = (current: Current, weekId: string) => current.schedule.filter((entry) => entry.weekId !== weekId);
const retireLater = (current: Current, weekId: string) => [
  ...current.retire.filter((entry) => entry.weekId !== weekId),
  {weekId, at: now() + KEEP_ENTRIES_MS, what: "entries" as const},
  {weekId, at: now() + KEEP_NAMES_MS, what: "names" as const},
];

/** Every ten minutes. When nothing is due it costs one read. */
export const weeklyQuizTick = onSchedule(
  {region: "us-central1", schedule: "every 10 minutes", timeZone: "Africa/Douala", timeoutSeconds: 540, memory: "512MiB", maxInstances: 1},
  async () => {
    await runDue();
  },
);

/** Does everything that is due. Returns what was done, for the Admin page and the tests. */
export async function runDue(): Promise<string[]> {
  const done: string[] = [];
  const current = currentFrom((await settingsRef().get()).data());
  for (const item of current.schedule) {
    if (item.dueAt > now()) continue;
    try {
      // At most the four steps of one quiz, when the job was late.
      for (let i = 0; i < 6; i++) {
        const step = await advance(item.weekId);
        if (!step) break;
        done.push(`${item.weekId}:${step}`);
      }
    } catch (error) {
      logger.error("Weekly quiz: a step failed and will be tried again.", {weekId: item.weekId, error: String(error)});
    }
  }
  for (const item of current.retire) {
    if (item.at > now()) continue;
    await retire(item.weekId, item.what);
    done.push(`${item.weekId}:retire-${item.what}`);
  }
  if (done.length) logger.info("Weekly quiz", {done});
  return done;
}

async function advance(weekId: string): Promise<string> {
  const week = weekFrom(weekId, (await weekRef(weekId).get()).data());
  if (week.status === "scheduled" && now() >= week.closesAt + GRACE_MS) {
    await startMarking(weekId);
    await mark(weekId);
    return "marked";
  }
  if (week.status === "marking") {
    await mark(weekId);
    return "marked";
  }
  if (week.status === "checking" && now() >= week.picksOpenAt) return openPicks(weekId);
  if (week.status === "picking") {
    if (now() >= week.endsAt + GRACE_MS) {
      await closeWeek(weekId);
      return "closed";
    }
    if (!week.reminded && now() >= week.endsAt - DAY_MS) {
      await remind(week);
      return "reminded";
    }
  }
  return "";
}

/** Stops answers, and gives a Quiz of the Week its place in the row (streaks). */
async function startMarking(weekId: string): Promise<void> {
  await db().runTransaction(async (transaction) => {
    const [weekSnap, settingsSnap] = await Promise.all([transaction.get(weekRef(weekId)), transaction.get(settingsRef())]);
    const week = weekFrom(weekId, weekSnap.data());
    if (week.status !== "scheduled") return;
    const current = currentFrom(settingsSnap.data());
    const next: Week = {...week, status: "marking"};
    const lastSeq = current.lastSeq + (week.kind === "weekly" ? 1 : 0);
    transaction.update(weekRef(weekId), {status: "marking", seq: week.kind === "weekly" ? lastSeq : 0});
    transaction.set(settingsRef(), {lastSeq, schedule: rescheduled(current, next)}, {merge: true});
  });
}

/**
 * Marks every entry, gives badges, and publishes the answers and totals.
 * Runs again after a question is withdrawn: scores can only go up.
 */
export async function mark(weekId: string): Promise<void> {
  const [weekSnap, contentSnap] = await Promise.all([weekRef(weekId).get(), contentRef(weekId).get()]);
  const week = weekFrom(weekId, weekSnap.data());
  const {questions} = contentFrom(contentSnap.data());
  if (week.status !== "marking" || !questions.length) return;
  const right = questions.map((question) => question.answer);
  const counts = questions.map((question) => new Array<number>(question.choices.length).fill(0));
  let took = 0; let perfect = 0; let mayPick = 0; let last = "";

  for (;;) {
    let query = weekRef(weekId).collection("entries").orderBy(FieldPath.documentId()).limit(PAGE);
    if (last) query = query.startAfter(last);
    const page = await query.get();
    const newlyPerfect: string[] = [];
    for (const doc of page.docs) {
      const entry = entryFrom(doc.data());
      if (!entry) continue;
      took++;
      entry.answers.forEach((choice, index) => {
        if (counts[index]?.[choice] !== undefined) counts[index][choice]++;
      });
      if (scoreOf(entry.answers, right, week.withdrawn) < week.pass) continue;
      perfect++;
      if (!entry.noPick) mayPick++;
      if (!entry.perfect) newlyPerfect.push(doc.id);
    }
    for (let i = 0; i < newlyPerfect.length; i += 20) {
      await Promise.all(newlyPerfect.slice(i, i + 20).map((uid) => giveBadge(week, uid)));
    }
    if (page.size < PAGE) break;
    last = page.docs[page.size - 1].id;
  }

  await db().runTransaction(async (transaction) => {
    const [fresh, settingsSnap] = await Promise.all([transaction.get(weekRef(weekId)), transaction.get(settingsRef())]);
    if (fresh.get("status") !== "marking") return;
    transaction.update(weekRef(weekId), {
      status: "checking", took, perfect, mayPick,
      results: questions.map((question, index) => ({answer: question.answer, explanation: question.explanation, counts: counts[index]})),
    });
    transaction.set(settingsRef(), {schedule: rescheduled(currentFrom(settingsSnap.data()), {...week, status: "checking"})}, {merge: true});
  });
}

async function giveBadge(week: Week, uid: string): Promise<void> {
  if (week.kind === "other") {
    const batch = db().batch();
    batch.set(playerRef(uid), {otherBadges: FieldValue.arrayUnion(week.weekId)}, {merge: true});
    batch.update(weekRef(week.weekId).collection("entries").doc(uid), {perfect: true});
    await batch.commit();
    return;
  }
  await db().runTransaction(async (transaction) => {
    const player = playerFrom((await transaction.get(playerRef(uid))).data());
    const after = addBadge(player, week.weekId, week.seq);
    transaction.set(playerRef(uid), {badges: after.badges, streak: after.streak, bestStreak: after.bestStreak, lastPerfectSeq: after.lastPerfectSeq}, {merge: true});
    transaction.update(weekRef(week.weekId).collection("entries").doc(uid), {perfect: true});
  });
}

/** Locks the list of people who may pick and fixes the winning numbers. Without prizes the quiz ends here. */
async function openPicks(weekId: string): Promise<string> {
  const result = await db().runTransaction(async (transaction) => {
    const [weekSnap, contentSnap, settingsSnap] = await Promise.all([
      transaction.get(weekRef(weekId)), transaction.get(contentRef(weekId)), transaction.get(settingsRef()),
    ]);
    const week = weekFrom(weekId, weekSnap.data());
    if (week.status !== "checking") return null;
    const current = currentFrom(settingsSnap.data());
    const prizes = week.settings.prizesOn ? week.settings.winners : 0;
    const people = prizes ?
      (await transaction.get(weekRef(weekId).collection("entries").where("perfect", "==", true))).docs.filter((doc) => !doc.get("noPick")).map((doc) => doc.id) : [];

    if (!prizes || !people.length) {
      transaction.update(weekRef(weekId), {status: "done", toNext: prizes});
      transaction.set(settingsRef(), {
        schedule: without(current, weekId), ...(week.kind === "weekly" ? {lastDoneId: weekId} : {}), retire: retireLater(current, weekId), carried: current.carried + prizes,
      }, {merge: true});
      return {step: "finished", people: []};
    }
    const {seed} = contentFrom(contentSnap.data());
    const list = listFingerprint(weekId, people);
    const available = prizes + current.carried;
    const winning = winningNumbers(seed, weekId, list, people.length, available);
    const next: Week = {...week, status: "picking"};
    transaction.update(contentRef(weekId), {winning});
    transaction.set(boardRef(weekId), {taken: []});
    transaction.update(weekRef(weekId), {status: "picking", numbers: people.length, winningCount: winning.length, list, mayPick: people.length});
    transaction.set(settingsRef(), {schedule: rescheduled(current, next), carried: available - winning.length}, {merge: true});
    return {step: "opened", people};
  });
  if (!result) return "";
  await tell(result.people, weekId, "open", (language) => language === "fr" ?
    {title: "Tout est juste ! Choisissez votre numéro", body: "Vous pouvez choisir un numéro au Quiz de la semaine et peut-être gagner des points."} :
    {title: "All right! Pick your number", body: "You can pick a number in the Quiz of the Week, and you may win points."});
  return result.step;
}

/** The day before the picking closes: to those who have not picked. */
async function remind(week: Week): Promise<void> {
  const entries = await weekRef(week.weekId).collection("entries").where("perfect", "==", true).get();
  const waiting = entries.docs.filter((doc) => !doc.get("noPick") && !doc.get("number")).map((doc) => doc.id);
  await db().runTransaction(async (transaction) => {
    const settingsSnap = await transaction.get(settingsRef());
    transaction.update(weekRef(week.weekId), {reminded: true});
    transaction.set(settingsRef(), {schedule: rescheduled(currentFrom(settingsSnap.data()), {...week, reminded: true})}, {merge: true});
  });
  await tell(waiting, week.weekId, "reminder", (language, missing) => language === "fr" ?
    {title: "Dernier jour pour choisir votre numéro", body: missing ? "Il manque encore vos informations pour le prix : date de naissance et numéro MTN ou Orange." : "Le choix des numéros du Quiz de la semaine se termine demain."} :
    {title: "Last day to pick your number", body: missing ? "Your details for the prize are still missing: date of birth and MTN or Orange number." : "Picking a number in the Quiz of the Week closes tomorrow."});
}

/** Gives the prizes nobody picked, as the setting says, and publishes the winners and the secret code. */
async function closeWeek(weekId: string): Promise<void> {
  const [numbers, contentSnap] = await Promise.all([weekRef(weekId).collection("numbers").get(), contentRef(weekId).get()]);
  const owner = new Map(numbers.docs.map((doc) => [Number(doc.id), String(doc.get("uid"))]));
  const {seed, winning} = contentFrom(contentSnap.data());

  const drawn = await db().runTransaction(async (transaction) => {
    const [weekSnap, settingsSnap] = await Promise.all([transaction.get(weekRef(weekId)), transaction.get(settingsRef())]);
    const week = weekFrom(weekId, weekSnap.data());
    if (week.status !== "picking") return [];
    const current = currentFrom(settingsSnap.data());
    const {extra, toNext} = closePicks({seed, weekId, winning, picked: [...owner.keys()], unpicked: week.settings.unpicked});
    const given = [
      ...winning.filter((n) => owner.has(n)).map((number) => ({number, how: "pick" as const})),
      ...extra.map((number) => ({number, how: "draw" as const})),
    ].map((item) => ({...item, uid: owner.get(item.number) ?? ""}));
    const players = given.length ? await transaction.getAll(...given.map((item) => playerRef(item.uid))) : [];
    const winners: Winner[] = given.map((item, index) => {
      const player = playerFrom(players[index].data());
      return {...item, nickname: player.nickname, neutral: player.neutral};
    });
    for (const item of given) if (item.how === "draw") creditWin(transaction, weekId, item.uid, item.number, "draw", week.settings.prizePoints);
    transaction.update(weekRef(weekId), {status: "done", seed, winning, winners, toNext, picked: owner.size});
    transaction.set(settingsRef(), {
      schedule: without(current, weekId), lastDoneId: weekId, retire: retireLater(current, weekId), carried: current.carried + toNext,
    }, {merge: true});
    transaction.set(totalsRef(), {won: FieldValue.increment(given.length * week.settings.prizePoints)}, {merge: true});
    return given.filter((item) => item.how === "draw").map((item) => ({uid: item.uid, points: week.settings.prizePoints}));
  });
  if (drawn.length) {
    const points = drawn[0].points;
    await tell(drawn.map((item) => item.uid), weekId, "draw", (language) => language === "fr" ?
      {title: `Vous avez gagné ${points} points !`, body: "Un numéro gagnant n’avait été choisi par personne, et le tirage vous l’a donné."} :
      {title: `You won ${points} points!`, body: "Nobody had picked one of the winning numbers, and the draw gave it to you."}, "/rewards/me");
  }
}

/** Deletes answers and picks after 90 days; hides winners' nicknames after 12 months. */
async function retire(weekId: string, what: "entries" | "names"): Promise<void> {
  if (what === "entries") {
    await db().recursiveDelete(weekRef(weekId).collection("entries"));
    await db().recursiveDelete(weekRef(weekId).collection("numbers"));
    await db().recursiveDelete(weekRef(weekId).collection("opens"));
    await boardRef(weekId).delete();
  }
  await db().runTransaction(async (transaction) => {
    const [settingsSnap, weekSnap] = await Promise.all([transaction.get(settingsRef()), transaction.get(weekRef(weekId))]);
    const current = currentFrom(settingsSnap.data());
    if (what === "names" && weekSnap.exists) {
      transaction.update(weekRef(weekId), {winners: weekFrom(weekId, weekSnap.data()).winners.map((winner) => ({...winner, uid: "", nickname: "", neutral: 0}))});
    }
    transaction.set(settingsRef(), {retire: current.retire.filter((item) => item.weekId !== weekId || item.what !== what)}, {merge: true});
  });
}

/** A notification for each person, in the language they play in. Never stops the job. */
async function tell(
  uids: string[], weekId: string, step: string,
  words: (language: "en" | "fr", missing: boolean) => {title: string; body: string}, url = `/community/quiz/${weekId}`,
): Promise<void> {
  try {
    for (let i = 0; i < uids.length; i += 100) {
      const people = await db().getAll(...uids.slice(i, i + 100).map(playerRef));
      const groups = new Map<string, string[]>();
      for (const doc of people) {
        const player = playerFrom(doc.data());
        const key = `${player.language}|${detailsComplete(player) ? "" : "missing"}`;
        groups.set(key, [...(groups.get(key) ?? []), doc.id]);
      }
      for (const [key, group] of groups) {
        const [language, missing] = key.split("|");
        await sendPush(group, {...words(language as "en" | "fr", !!missing), category: "community", listAs: "quiz", listId: `${weekId}_${step}`, tag: `quiz_${weekId}`, url});
      }
    }
  } catch (error) {
    logger.warn("Weekly quiz: notifications not sent.", {weekId, step, error: String(error)});
  }
}
