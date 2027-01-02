/* eslint-disable max-len */
/**
 * The quizzes in RondConnect, for members (/community/quiz and
 * /rewards/me): the Quiz of the Week and the others. The rules are in weekly-quiz-core.ts, the records in
 * weekly-quiz-store.ts, the plan in ZEB-PLT-STR-002.
 *
 * No answer leaves the server before the quiz closes: the quiz's own record
 * does not hold them until then.
 */
import {FieldValue} from "firebase-admin/firestore";
import {onCall} from "firebase-functions/v2/https";

import {ladderSettings, renameInLadder} from "./ladder-store";
import {directoryCountry} from "./people-directory-policy";
import {ageOn, checkJoin} from "./rewards-policy";
import {
  MIN_AGE, NICKNAME_EVERY_MS, PEOPLE_BEFORE_TOTAL, PersonalOrder, answersFromScreen, checkNickname, checkRedeem, nicknameKey,
  isActive, noPickReason, orderFor, phaseOf, publicSponsor, scoreOf, streakNow,
} from "./weekly-quiz-core";
import {
  Current, Data, Entry, Player, Week, Winner, boardRef, contentFrom, contentRef, creditWin, currentFrom, db, detailsComplete, entryFrom,
  entryRef, isId, isWeekly, newNeutral, now, numberRef, openRef, playerFrom, playerRef, pointsRef, refuse, settingsRef, sizesOf, textOf, timesOf, totalsRef, weekFrom,
  weekIdOf, weekRef,
} from "./weekly-quiz-store";

const STAFF_ROLES = ["platform-admin", "operator", "support", "auditor"];
/** The settings and the quiz are kept this long per instance: many people open the page in the same minutes. */
const CACHE_MS = 20000;
const HISTORY = 12;
/** Quizzes read for the lists of finished ones, the newest first. */
const RECENT = 30;
/** Finished quizzes, and coming ones, on the Quizzes page. */
const LISTED = 6;

const cache = new Map<string, {at: number; value: unknown}>();
async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const found = cache.get(key);
  if (found && now() - found.at < CACHE_MS && now() >= found.at) return found.value as T;
  const value = await load();
  if (cache.size > 50) cache.clear();
  cache.set(key, {at: now(), value});
  return value;
}
/** For the tests and after an administrator's change on this instance. */
export const forgetCache = () => cache.clear();

const loadCurrent = () => cached("settings", async () => currentFrom((await settingsRef().get()).data()));
const loadWeek = (weekId: string) => cached(`week_${weekId}`, async () => weekFrom(weekId, (await weekRef(weekId).get()).data()));

export const weeklyQuizAction = onCall({region: "us-central1"}, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw refuse("002", "Sign in to take part in the quiz.", "unauthenticated");
  const data = (request.data ?? {}) as Data;
  switch (data.action) {
  case "home": return withLadder(home(uid));
  case "list": return withLadder(list(uid));
  case "one": return withLadder(one(uid, data));
  // "state" and "past" are for pages opened before there were several quizzes.
  case "state": return state(uid, data.fresh === true);
  case "past": return past(uid, data);
  case "history": return history();
  case "submit": return submit(uid, data);
  case "saveDetails": return saveDetails(uid, data);
  case "setNickname": return setNickname(uid, data.nickname);
  case "pick": return pick(uid, data);
  case "points": return points(uid);
  case "redeem": return redeem(uid, data);
  case "report": return report(uid, data);
  default: throw refuse("003", "Unknown quiz action.", "invalid-argument");
  }
});

/** Whether the page may also show the way to Risk It or Keep It. */
async function withLadder<T extends object>(reply: Promise<T>): Promise<T & {ladder: boolean}> {
  const [value, settings] = await Promise.all([reply, ladderSettings()]);
  return {...value, ladder: settings.open};
}

// ---------------------------------------------------------------------------
// What the page shows
// ---------------------------------------------------------------------------

/**
 * What the Quiz button opens: the list when members can play or pick in two
 * quizzes or more, else the quiz itself. With nothing to play it is the
 * Quiz of the Week being counted, or the last one finished.
 */
async function home(uid: string) {
  const current = await loadCurrent();
  const active = current.schedule.filter((item) => isActive(item, now()));
  if (active.length > 1) return {quizzes: await list(uid)};
  const next = current.schedule.find((item) => item.opensAt > now());
  const weekId = active[0]?.weekId ?? current.schedule.find((item) => isWeekly(item) && item.opensAt <= now())?.weekId ?? current.lastDoneId;
  const player = playerFrom((await playerRef(uid).get()).data());
  return {now: now(), quiz: weekId ? await quizFor(uid, weekId, player) : null, next: next ? {opensAt: next.opensAt} : null, me: me(player, current)};
}

/** One quiz by its own address: coming, open or finished. */
async function one(uid: string, data: Data) {
  if (data.fresh === true) forgetCache();
  const [week, current, player] = await Promise.all([loadWeek(weekIdOf(data.weekId)), loadCurrent(), playerRef(uid).get()]);
  if (week.status === "draft") throw refuse("001", "This quiz was not found.", "not-found");
  const person = playerFrom(player.data());
  return {now: now(), quiz: await quizFor(uid, week.weekId, person), next: null, me: me(person, current)};
}

/** The newest quizzes that have a closing time. */
const recent = () => cached("recent", async () => {
  const snap = await db().collection("pickWeekly").orderBy("closesAt", "desc").limit(RECENT).get();
  return snap.docs.map((doc) => weekFrom(doc.id, doc.data()));
});

/** The Quizzes page: open now (the Quiz of the Week first), coming soon, finished. */
async function list(uid: string) {
  const current = await loadCurrent();
  const at = now();
  const active = current.schedule.filter((item) => isActive(item, at)).sort((a, b) => Number(isWeekly(b)) - Number(isWeekly(a)) || a.closesAt - b.closesAt);
  const coming = current.schedule.filter((item) => item.opensAt > at).slice(0, LISTED);
  const [open, soon, latest] = await Promise.all([
    Promise.all(active.map((item) => loadWeek(item.weekId))), Promise.all(coming.map((item) => loadWeek(item.weekId))), recent(),
  ]);
  const shown = new Set([...active, ...coming].map((item) => item.weekId));
  const finished = latest.filter((week) => !shown.has(week.weekId) && ["counting", "checking", "picking", "done"].includes(phaseOf(week.status, timesOf(week), at))).slice(0, LISTED);
  const played = [...open, ...finished];
  const entries = played.length ? await db().getAll(...played.map((week) => entryRef(week.weekId, uid))) : [];
  const mineIn = new Map(entries.map((snap, index) => [played[index].weekId, entryFrom(snap.data())]));
  const card = (week: Week) => {
    const phase = phaseOf(week.status, timesOf(week), at);
    const entry = mineIn.get(week.weekId) ?? null;
    const counted = week.results.length > 0 && ["checking", "picking", "done"].includes(phase);
    return {
      weekId: week.weekId, kind: week.kind, title: week.title, sponsor: publicSponsor(week.sponsor), phase, opensAt: week.opensAt, closesAt: week.closesAt, endsAt: week.endsAt,
      total: week.questions.length, pass: week.pass, answered: !!entry,
      score: entry && counted ? scoreOf(entry.answers, week.results.map((result) => result.answer), week.withdrawn) : null,
      mayPick: phase === "picking" && !!entry?.perfect && !entry.noPick && !entry.number,
    };
  };
  return {now: at, open: open.map(card), soon: soon.map(card), finished: finished.map(card)};
}

/** The Quiz of the Week to show now: the one running, else the last one finished; and the next one. */
async function state(uid: string, fresh: boolean) {
  // After "This quiz was corrected": the copy kept here may be the old one.
  if (fresh) forgetCache();
  const current = await loadCurrent();
  const weekly = current.schedule.filter(isWeekly);
  const running = weekly.find((item) => item.opensAt <= now());
  const next = weekly.find((item) => item.opensAt > now());
  const weekId = running?.weekId ?? current.lastDoneId;
  const player = playerFrom((await playerRef(uid).get()).data());
  return {
    now: now(),
    quiz: weekId ? await quizFor(uid, weekId, player) : null,
    next: next ? {opensAt: next.opensAt} : null,
    me: me(player, current),
  };
}

async function past(uid: string, data: Data) {
  const week = await loadWeek(weekIdOf(data.weekId));
  if (week.status !== "done") throw refuse("001", "This quiz was not found.", "not-found");
  return {now: now(), quiz: await quizFor(uid, week.weekId, playerFrom((await playerRef(uid).get()).data()))};
}

/** What a person may know about themself. */
function me(player: Player, current: Current) {
  return {
    nickname: player.nickname, neutral: player.neutral,
    nicknameChangeAt: player.nicknameAt ? player.nicknameAt + NICKNAME_EVERY_MS : 0,
    details: detailsComplete(player), birthDateGiven: !!player.birthDate,
    // The last digits only: enough to recognize one's own number.
    payoutEnding: player.payoutNumber.slice(-3), operator: player.operator,
    ageOk: player.ageOk ?? null,
    badges: player.badges.length + player.otherBadges.length, streak: streakNow(player, current.lastSeq), bestStreak: player.bestStreak,
    balance: player.balance, asked: player.asked,
  };
}

export function publicWinner(winner: Winner): Data {
  if (winner.cancelled) return {number: winner.number, how: winner.how, cancelled: true};
  return {number: winner.number, how: winner.how, nickname: winner.nickname, neutral: winner.neutral, former: winner.former === true};
}

/** One quiz as one member may see it now. */
async function quizFor(uid: string, weekId: string, player: Player): Promise<Data> {
  const week = await loadWeek(weekId);
  const phase = phaseOf(week.status, timesOf(week), now());
  const entry = entryFrom((await entryRef(weekId, uid).get()).data());
  const base: Data = {
    weekId, phase, ...timesOf(week), kind: week.kind, title: week.title, sponsor: publicSponsor(week.sponsor),
    prizes: week.settings.prizesOn && week.settings.winners > 0 ? {numbers: week.settings.winners, points: week.settings.prizePoints, unpicked: week.settings.unpicked} : null,
    fingerprint: week.fingerprint, total: week.questions.length, pass: week.pass, version: week.version,
    answered: !!entry, answeredAt: entry?.at ?? 0,
  };
  if (phase === "open") {
    if (week.sponsor) await countOpen(weekId, uid);
    if (entry) return base;
    const order = orderFor(weekId, uid, sizesOf(week));
    return {...base, questions: order.questions.map((q, position) => screenQuestion(week, order, q, position)), ask: await questionsAboutPerson(uid, player)};
  }
  if (!week.results.length || phase === "counting" && week.status !== "picking") return base;

  // Closed and marked: the answers are public.
  const right = week.results.map((result) => result.answer);
  const result: Data = {
    ...base, took: week.took, perfect: week.perfect,
    review: week.questions.map((question, index) => ({
      text: question.text, choices: question.choices, answer: week.results[index].answer, explanation: week.results[index].explanation,
      mine: entry ? entry.answers[index] : -1, withdrawn: week.withdrawn.includes(index),
    })),
    score: entry ? scoreOf(entry.answers, right, week.withdrawn) : null,
    noPick: entry?.perfect ? entry.noPick : "",
  };
  if (phase === "picking" && entry?.perfect && !entry.noPick) {
    const board = (await boardRef(weekId).get()).get("taken");
    result.pick = {numbers: week.numbers, winning: week.winningCount, taken: Array.isArray(board) ? board : [], ...mine(entry)};
  }
  if (phase === "done" && week.numbers) {
    const totals = await cached("totals", async () => (await totalsRef().get()).data() ?? {});
    result.outcome = {
      numbers: week.numbers, winningNumbers: week.winning, picked: week.picked, winners: week.winners.map(publicWinner), toNext: week.toNext,
      seed: week.seed, list: week.list, ...(entry ? mine(entry) : {number: 0, won: false}),
      wonDraw: week.winners.some((winner) => winner.uid === uid && winner.how === "draw"),
      redeemed: Number(totals.paidPeople ?? 0) >= PEOPLE_BEFORE_TOTAL ? Number(totals.paid ?? 0) : 0,
    };
  }
  return result;
}

/** A sponsor is told how many people opened its quiz, never who. Counting must not stop anyone from playing. */
async function countOpen(weekId: string, uid: string): Promise<void> {
  await openRef(weekId, uid).create({at: now()}).catch(() => undefined);
}

const mine = (entry: Entry) => ({number: entry.number, won: entry.number > 0 && entry.won});

function screenQuestion(week: Week, order: PersonalOrder, question: number, position: number) {
  const stored = week.questions[question];
  return {position, text: stored.text, choices: order.choices[question].map((choice) => stored.choices[choice])};
}

/** One tap each, and only what Zebron does not know yet. */
async function questionsAboutPerson(uid: string, player: Player) {
  const country = directoryCountry((await db().doc(`users/${uid}`).get()).get("currentCountry"));
  return {age: !player.birthDate && player.ageOk === undefined, country: !country && player.inCameroon === undefined};
}

async function history() {
  return {
    quizzes: (await recent()).filter((week) => week.status === "done" && week.kind === "weekly").slice(0, HISTORY).map((week) => ({
      weekId: week.weekId, closesAt: week.closesAt, took: week.took, perfect: week.perfect, points: week.settings.prizePoints,
      winningNumbers: week.winning, winners: week.winners.map(publicWinner),
    })),
  };
}

// ---------------------------------------------------------------------------
// Answers
// ---------------------------------------------------------------------------

/** One try: the entry is created, never changed. */
async function submit(uid: string, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const user = await db().doc(`users/${uid}`).get();
  const role = user.get("platformRole");
  const staff = (typeof role === "string" && STAFF_ROLES.includes(role)) || (role === undefined && user.get("role") === "admin");
  const accountCountry = directoryCountry(user.get("currentCountry"));

  await db().runTransaction(async (transaction) => {
    const [weekSnap, entrySnap, playerSnap] = await Promise.all([
      transaction.get(weekRef(weekId)), transaction.get(entryRef(weekId, uid)), transaction.get(playerRef(uid)),
    ]);
    const week = weekFrom(weekId, weekSnap.data());
    if (entrySnap.exists) throw refuse("005", "Your answers are already in. Each person answers once.", "already-exists");
    if (phaseOf(week.status, timesOf(week), now()) !== "open") throw refuse("006", "This quiz is closed. Answers are no longer accepted.");
    if ([...week.preparers, ...week.revealed].some((person) => person.uid === uid)) {
      throw refuse("007", "You have seen the answers of this quiz, so you cannot take part in it.", "permission-denied");
    }
    // Nobody's answers are compared with questions they did not see.
    if ((data.version ?? 0) !== week.version) throw refuse("053", "This quiz was corrected a moment ago. Read the questions again, then send your answers.");
    const answers = answersFromScreen(data.answers, orderFor(weekId, uid, sizesOf(week)));
    if (!answers) throw refuse("004", "Answer all the questions first.", "invalid-argument");
    const player = playerFrom(playerSnap.data());
    const ageOk = player.birthDate ? ageOn(player.birthDate, now()) >= MIN_AGE : player.ageOk ?? data.ageOk;
    const inCameroon = accountCountry ? accountCountry === "CM" : player.inCameroon ?? data.inCameroon;
    if (typeof ageOk !== "boolean" || typeof inCameroon !== "boolean") throw refuse("008", "Say whether you are 15 or older, and whether you live in Cameroon.", "invalid-argument");
    transaction.create(entryRef(weekId, uid), {answers, at: now(), noPick: noPickReason({staff, ageOk, inCameroon})});
    transaction.set(playerRef(uid), {
      language: data.language === "fr" ? "fr" : "en",
      ...(player.ageOk === undefined && typeof data.ageOk === "boolean" ? {ageOk: data.ageOk} : {}),
      ...(!accountCountry && player.inCameroon === undefined ? {inCameroon} : {}),
      ...(player.neutral ? {} : {neutral: newNeutral()}),
      updatedAt: FieldValue.serverTimestamp(),
    }, {merge: true});
  });
  return {received: true};
}

// ---------------------------------------------------------------------------
// Details for a prize
// ---------------------------------------------------------------------------

/**
 * Nickname (may stay empty), date of birth, number and rules. Someone who
 * joined the rewards campaign can use the details given there.
 */
async function saveDetails(uid: string, data: Data) {
  let input: Data = data;
  if (data.useRewards === true) {
    const member = (await db().doc(`rewardMembers/${uid}`).get()).data();
    if (member?.enrolled !== true) throw refuse("009", "Zebron has no details of yours from the rewards. Fill in the form.", "not-found");
    input = {payoutNumber: member.payoutNumber, operator: member.operator, birthDate: member.birthDate, acceptRules: data.acceptRules, nickname: data.nickname};
  }
  const nickname = textOf(input.nickname, 40);
  const name = nickname ? checkNickname(nickname) : null;
  if (name && !name.ok) throw refuse("010", name.message, "invalid-argument");

  const outcome = await db().runTransaction(async (transaction) => {
    const player = playerFrom((await transaction.get(playerRef(uid))).data());
    // The date of birth is given once; Zebron support corrects a mistake.
    const checked = checkJoin({...input, birthDate: player.birthDate || input.birthDate}, now());
    if (!checked.ok) {
      const birthDate = textOf(input.birthDate, 10);
      if (!player.birthDate && /^\d{4}-\d{2}-\d{2}$/.test(birthDate) && ageOn(birthDate, now()) >= 0 && ageOn(birthDate, now()) < MIN_AGE) {
        // Kept, so that another date cannot be tried afterwards.
        transaction.set(playerRef(uid), {birthDate, ageOk: false}, {merge: true});
        return {young: true, message: ""};
      }
      return {young: !!player.birthDate && ageOn(player.birthDate, now()) < MIN_AGE, message: checked.message};
    }
    const details = checked.value;
    const registry = db().doc(`rewardPayoutNumbers/${details.payoutNumber}`);
    const key = name ? nicknameKey(name.value) : "";
    const nameRef = key ? db().doc(`pickNames/${key}`) : null;
    const [numberSnap, nameSnap] = await Promise.all([transaction.get(registry), nameRef ? transaction.get(nameRef) : null]);
    if (numberSnap.exists && numberSnap.get("uid") !== uid) throw refuse("011", "This number is already used by another account.", "already-exists");
    const newName = name && name.value !== player.nickname;
    if (newName) checkNameFree(player, uid, nameSnap?.data());
    if (!numberSnap.exists) transaction.set(registry, {uid, createdAt: FieldValue.serverTimestamp()});
    if (newName && nameRef) takeName(transaction, player, nameRef, uid);
    transaction.set(playerRef(uid), {
      payoutNumber: details.payoutNumber, operator: details.operator, birthDate: details.birthDate, ageOk: true,
      rulesAt: player.rulesAt || now(), ...(player.neutral ? {} : {neutral: newNeutral()}),
      ...(newName ? {nickname: name.value, nicknameAt: now()} : {}),
    }, {merge: true});
    return {young: false, message: "", renamed: newName ? player.wonWeeks : [], nickname: name?.value ?? ""};
  });
  if (outcome.young) throw refuse("012", "You can pick a number from the day you turn 15. Your badge stays.");
  if (outcome.message) throw refuse("013", outcome.message, "invalid-argument");
  await renameInLists(uid, outcome.renamed ?? [], outcome.nickname ?? "");
  if (outcome.nickname) await renameInLadder(uid, outcome.nickname);
  return {saved: true};
}

function checkNameFree(player: Player, uid: string, taken: Data | undefined): void {
  if (player.nicknameAt && now() < player.nicknameAt + NICKNAME_EVERY_MS) throw refuse("014", "You can change your nickname once in 30 days.");
  if (taken && taken.uid !== uid) throw refuse("015", "This nickname is already taken.", "already-exists");
}

function takeName(transaction: FirebaseFirestore.Transaction, player: Player, nameRef: FirebaseFirestore.DocumentReference, uid: string): void {
  if (player.nickname) transaction.delete(db().doc(`pickNames/${nicknameKey(player.nickname)}`));
  transaction.set(nameRef, {uid, at: now()});
}

async function setNickname(uid: string, value: unknown) {
  const checked = checkNickname(value);
  if (!checked.ok) throw refuse("010", checked.message, "invalid-argument");
  const nameRef = db().doc(`pickNames/${nicknameKey(checked.value)}`);
  const weeks = await db().runTransaction(async (transaction) => {
    const [playerSnap, nameSnap] = await Promise.all([transaction.get(playerRef(uid)), transaction.get(nameRef)]);
    const player = playerFrom(playerSnap.data());
    if (player.nickname === checked.value) return [];
    checkNameFree(player, uid, nameSnap.data());
    takeName(transaction, player, nameRef, uid);
    transaction.set(playerRef(uid), {nickname: checked.value, nicknameAt: now(), ...(player.neutral ? {} : {neutral: newNeutral()})}, {merge: true});
    return player.wonWeeks;
  });
  await renameInLists(uid, weeks, checked.value);
  await renameInLadder(uid, checked.value);
  return {saved: true};
}

/** Winners' lists hold a copy of the nickname, so showing them costs one read. */
export async function renameInLists(uid: string, weekIds: string[], nickname: string, more: Partial<Winner> = {}): Promise<void> {
  for (const weekId of weekIds) {
    await db().runTransaction(async (transaction) => {
      const snap = await transaction.get(weekRef(weekId));
      const winners = snap.exists ? weekFrom(weekId, snap.data()).winners : [];
      if (!winners.some((winner) => winner.uid === uid)) return;
      transaction.update(weekRef(weekId), {winners: winners.map((winner) => winner.uid === uid ? {...winner, nickname, ...more} : winner)});
    });
    cache.delete(`week_${weekId}`);
  }
}

// ---------------------------------------------------------------------------
// The pick
// ---------------------------------------------------------------------------

/** One number each. Sending it again returns the same result. */
async function pick(uid: string, data: Data) {
  const weekId = weekIdOf(data.weekId);
  const number = data.number;
  return db().runTransaction(async (transaction) => {
    const [weekSnap, entrySnap, playerSnap, contentSnap] = await Promise.all([
      transaction.get(weekRef(weekId)), transaction.get(entryRef(weekId, uid)), transaction.get(playerRef(uid)), transaction.get(contentRef(weekId)),
    ]);
    const week = weekFrom(weekId, weekSnap.data());
    const entry = entryFrom(entrySnap.data());
    if (entry?.number) return {...mine(entry), already: true};
    if (phaseOf(week.status, timesOf(week), now()) !== "picking") throw refuse("016", "Numbers cannot be picked now.");
    if (!entry?.perfect || entry.noPick) throw refuse("017", "Only people with every answer right who can win a prize pick a number.", "permission-denied");
    const player = playerFrom(playerSnap.data());
    if (player.frozen) throw refuse("018", "Your account is being checked. Write to Zebron support.", "permission-denied");
    if (player.birthDate && ageOn(player.birthDate, now()) < MIN_AGE) throw refuse("012", "You can pick a number from the day you turn 15. Your badge stays.");
    if (!detailsComplete(player)) throw refuse("019", "Give your details for the prize first.");
    if (typeof number !== "number" || !Number.isInteger(number) || number < 1 || number > week.numbers) throw refuse("020", "Pick one of the numbers shown.", "invalid-argument");
    if ((await transaction.get(numberRef(weekId, number))).exists) throw refuse("021", "Just taken. Pick another one.", "already-exists");

    const won = contentFrom(contentSnap.data()).winning.includes(number);
    transaction.create(numberRef(weekId, number), {uid, at: now()});
    transaction.update(entryRef(weekId, uid), {number, pickedAt: now(), won});
    transaction.set(boardRef(weekId), {taken: FieldValue.arrayUnion(number)}, {merge: true});
    if (won) creditWin(transaction, weekId, uid, number, "pick", week.settings.prizePoints);
    return {number, won, already: false};
  });
}

// ---------------------------------------------------------------------------
// Prize points
// ---------------------------------------------------------------------------

/** The quiz and prize parts of /rewards/me. */
async function points(uid: string) {
  const [current, playerSnap] = await Promise.all([loadCurrent(), playerRef(uid).get()]);
  const player = playerFrom(playerSnap.data());
  const records = player.wonWeeks.length ? await db().collection("pickPrizePoints").where("uid", "==", uid).limit(200).get() : null;
  return {
    me: me(player, current), quizOn: current.schedule.length > 0 || !!current.lastDoneId,
    minRedeem: current.settings.minRedeem, frozen: player.frozen,
    minor: !!player.birthDate && ageOn(player.birthDate, now()) < 18,
    records: (records?.docs ?? []).map((doc) => ({
      id: doc.id, type: doc.get("type"), points: doc.get("points"), at: doc.get("at"), state: doc.get("state") ?? "",
      reason: doc.get("reason") ?? "", number: doc.get("number") ?? 0,
    })).sort((a, b) => b.at - a.at).slice(0, 50),
  };
}

/** Sets the points aside at once; a person at Zebron pays by hand. */
async function redeem(uid: string, data: Data) {
  if (!isId(data.requestId) || data.requestId.length < 8) throw refuse("003", "Unknown quiz action.", "invalid-argument");
  const ref = pointsRef(`ask_${uid}_${data.requestId}`);
  return db().runTransaction(async (transaction) => {
    const [playerSnap, settingsSnap, before] = await Promise.all([transaction.get(playerRef(uid)), transaction.get(settingsRef()), transaction.get(ref)]);
    if (before.exists) return {asked: true};
    const player = playerFrom(playerSnap.data());
    if (player.frozen) throw refuse("018", "Your account is being checked. Write to Zebron support.", "permission-denied");
    if (!detailsComplete(player)) throw refuse("019", "Give your details for the prize first.");
    const checked = checkRedeem(data.points, player.balance, currentFrom(settingsSnap.data()).settings.minRedeem);
    if (!checked.ok) throw refuse("022", checked.message, "invalid-argument");
    askPayment(transaction, uid, player, checked.value, ref);
    return {asked: true};
  });
}

export function askPayment(transaction: FirebaseFirestore.Transaction, uid: string, player: Player, amount: number, ref: FirebaseFirestore.DocumentReference): void {
  transaction.create(ref, {
    type: "ask", uid, points: amount, state: "asked", at: now(), nickname: player.nickname, neutral: player.neutral,
    payoutNumber: player.payoutNumber, operator: player.operator, minor: ageOn(player.birthDate, now()) < 18,
  });
  transaction.set(playerRef(uid), {balance: player.balance - amount, asked: player.asked + amount}, {merge: true});
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

/** A question that looks wrong, or a winner's nickname. One report per person and thing. */
async function report(uid: string, data: Data) {
  const week = await loadWeek(weekIdOf(data.weekId));
  const text = textOf(data.text, 500);
  if (data.what === "name") {
    const winner = week.winners.find((item) => item.number === data.number && !item.cancelled);
    if (!winner || !winner.nickname) throw refuse("001", "This quiz was not found.", "not-found");
    await saveReport(`${week.weekId}_name${winner.number}_${uid}`, {what: "name", weekId: week.weekId, about: winner.uid, nickname: winner.nickname, text, by: uid});
    return {sent: true};
  }
  const phase = phaseOf(week.status, timesOf(week), now());
  const question = data.question;
  if (typeof question !== "number" || !Number.isInteger(question) || question < 0 || question >= week.questions.length || phase === "draft" || phase === "soon") {
    throw refuse("023", "Choose the question you want to report.", "invalid-argument");
  }
  if (text.length < 5) throw refuse("024", "Say in a few words what is wrong.", "invalid-argument");
  // While the quiz is open the person sees the questions in their own order.
  const stored = phase === "open" ? orderFor(week.weekId, uid, sizesOf(week)).questions[question] : question;
  await saveReport(`${week.weekId}_q${stored}_${uid}`, {what: "question", weekId: week.weekId, question: stored, text, by: uid});
  return {sent: true};
}

async function saveReport(id: string, record: Data): Promise<void> {
  await db().doc(`pickReports/${id}`).set({...record, state: "open", at: now()});
}

// ---------------------------------------------------------------------------
// When an account is deleted (deleteUser in index.ts)
// ---------------------------------------------------------------------------

/** Stops the deletion while prize points are owed. */
export async function checkQuizPointsSettled(uid: string): Promise<void> {
  const player = playerFrom((await playerRef(uid).get()).data());
  if (player.balance + player.asked > 0) {
    throw refuse("025", `This member still has ${player.balance + player.asked} prize points. Settle them first in Admin → Pick a Number → Prizes.`);
  }
}

/** Removes the player; what they won stays in the lists as "Former player", and payment records are kept. */
export async function forgetQuizPlayer(uid: string): Promise<void> {
  const [playerSnap, settingsSnap, member] = await Promise.all([playerRef(uid).get(), settingsRef().get(), db().doc(`rewardMembers/${uid}`).get()]);
  if (!playerSnap.exists) return;
  const player = playerFrom(playerSnap.data());
  const current = currentFrom(settingsSnap.data());
  await renameInLists(uid, player.wonWeeks, "", {former: true, neutral: 0, uid: ""});
  const batch = db().batch();
  const weeks = new Set([...current.schedule.map((item) => item.weekId), ...current.retire.filter((item) => item.what === "entries").map((item) => item.weekId)]);
  weeks.forEach((weekId) => {
    batch.delete(entryRef(weekId, uid));
    batch.delete(openRef(weekId, uid));
  });
  if (player.nickname) batch.delete(db().doc(`pickNames/${nicknameKey(player.nickname)}`));
  if (player.payoutNumber && member.get("payoutNumber") !== player.payoutNumber) batch.delete(db().doc(`rewardPayoutNumbers/${player.payoutNumber}`));
  batch.delete(playerRef(uid));
  await batch.commit();
}
