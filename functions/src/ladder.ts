/* eslint-disable max-len */
/**
 * Risk It or Keep It for members (/community/risk-it). The server decides
 * everything: right or wrong, the time, the points. A reply never holds the
 * answer of a question that is not over (ladder-core.ts, gameView).
 *
 * Every action can be sent twice: on a bad connection the page repeats it and
 * receives the same game again.
 */
import {createHash, randomInt} from "crypto";

import {FieldValue, Timestamp, Transaction} from "firebase-admin/firestore";
import {onCall} from "firebase-functions/v2/https";

import {
  Game, KEEP_MS, LadderPlayer, LadderQuestion, answered, beginGame, chooseQuestion, dayOf, daysOf, gameView, gamesLeft, keepPoints, ladderPlayerFrom, places, riskPoints, settle,
  weekEnds, weekOf, weekPoints, ROUNDS,
} from "./ladder-core";
import {ladderBank, ladderPlayerRef, ladderSettings, ladderStatsRef, placesRef, refuseLadder} from "./ladder-store";
import {ageOn} from "./rewards-policy";
import {MIN_AGE, NICKNAME_EVERY_MS} from "./weekly-quiz-core";
import {Data, Player, db, newNeutral, now, playerFrom, playerRef, textOf} from "./weekly-quiz-store";

const TOP = 50;
const RANKING_MS = 30000;
/** The switch and the questions. */
async function load() {
  const settings = await ladderSettings();
  const bank = await ladderBank(settings.bank);
  return {settings, list: bank.list, find: (id: string): LadderQuestion | undefined => bank.byId.get(id)};
}
type Find = Awaited<ReturnType<typeof load>>["find"];

export const ladderAction = onCall({region: "us-central1"}, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw refuseLadder("001", "Sign in to play.", "unauthenticated");
  const data = (request.data ?? {}) as Data;
  switch (data.action) {
  case "home": return home(uid);
  case "start": return start(uid, data);
  case "answer": return answer(uid, data);
  case "risk": return choose(uid, data, true);
  case "keep": return choose(uid, data, false);
  case "ranking": return ranking(uid, data);
  case "report": return report(uid, data);
  default: throw refuseLadder("002", "Unknown action.", "invalid-argument");
  }
});

// ---------------------------------------------------------------------------
// One change of a player's record
// ---------------------------------------------------------------------------

const ageKnown = (person: Player): boolean | undefined => person.birthDate ? ageOn(person.birthDate, now()) >= MIN_AGE : person.ageOk;

function view(player: LadderPlayer, find: Find) {
  const today = dayOf(now());
  const week = weekOf(today);
  return {now: now(), gamesLeft: gamesLeft(player, today), today, week: {id: week, endsAt: weekEnds(week), points: weekPoints(player, week), days: daysOf(player, week)}, game: gameView(player.game, find)};
}

/** Writes the player, their place when it changed, and the figures when a game ended. */
function save(transaction: Transaction, uid: string, before: LadderPlayer, after: LadderPlayer, person: Player): LadderPlayer {
  const game = after.game as Game;
  const week = weekOf(game.day);
  const points = weekPoints(after, week);
  const next: LadderPlayer = {...after};
  if (points !== (before.posted.week === week ? before.posted.points : 0)) {
    next.posted = {week, points};
    next.weeks = [...after.weeks.filter((item) => item !== week), week].slice(-14);
    if (points) transaction.set(placesRef(week).doc(uid), {points, nickname: person.nickname, neutral: person.neutral, at: now(), expireAt: Timestamp.fromMillis(weekEnds(week) + KEEP_MS)});
    else transaction.delete(placesRef(week).doc(uid));
  }
  if (game.state === "over" && before.game?.state !== "over" && game.ranked) {
    const round = String(game.round);
    transaction.set(ladderStatsRef(week), {
      games: FieldValue.increment(1), [game.end]: {[round]: FieldValue.increment(1)},
      ...(after.countedWeek === week ? {} : {people: FieldValue.increment(1)}), ...(after.countedWeek ? {} : {newPeople: FieldValue.increment(1)}),
    }, {merge: true});
    next.countedWeek = week;
  }
  transaction.set(ladderPlayerRef(uid), {...next});
  return next;
}

/** Reads the player, lets the passed time count, and applies one step. step returns the record unchanged when there is nothing to do. */
async function change(uid: string, step: (player: LadderPlayer, person: Player, transaction: Transaction) => LadderPlayer): Promise<LadderPlayer> {
  return db().runTransaction(async (transaction) => {
    const [playerSnap, personSnap] = await Promise.all([transaction.get(ladderPlayerRef(uid)), transaction.get(playerRef(uid))]);
    const before = ladderPlayerFrom(playerSnap.data());
    const person = playerFrom(personSnap.data());
    const settled = settle(before, now());
    const after = step(settled, person, transaction);
    if (after === before) return before;
    // Time ended the earlier game and a new one begins: both are counted.
    if (settled !== before && after !== settled && before.game !== after.game && settled.game?.state === "over" && after.game?.state !== "over") {
      const closed = save(transaction, uid, before, settled, person);
      return save(transaction, uid, closed, {...after, posted: closed.posted, weeks: closed.weeks, countedWeek: closed.countedWeek}, person);
    }
    return save(transaction, uid, before, after, person);
  });
}

// ---------------------------------------------------------------------------
// The game
// ---------------------------------------------------------------------------

async function home(uid: string) {
  const [{settings, find}, playerSnap, personSnap] = await Promise.all([load(), ladderPlayerRef(uid).get(), playerRef(uid).get()]);
  const person = playerFrom(personSnap.data());
  let player = ladderPlayerFrom(playerSnap.data());
  // Something ended while the player was away: written once, then only read.
  if (settle(player, now()) !== player) player = await change(uid, (item) => item);
  return {
    open: settings.open, ...view(player, find),
    me: {nickname: person.nickname, neutral: person.neutral, nicknameChangeAt: person.nicknameAt ? person.nicknameAt + NICKNAME_EVERY_MS : 0, ageOk: ageKnown(person) ?? null},
  };
}

async function start(uid: string, data: Data) {
  const {settings, list, find} = await load();
  const player = await change(uid, (item, person, transaction) => {
    // A game is running, here or on another phone: go on with it.
    if (item.game && item.game.state !== "over") return item;
    if (!settings.open) throw refuseLadder("003", "The game is not open at the moment.");
    const ageOk = ageKnown(person) ?? data.ageOk;
    if (typeof ageOk !== "boolean") throw refuseLadder("005", "Say whether you are 15 or older.", "invalid-argument");
    if (ageOk && !gamesLeft(item, dayOf(now()))) throw refuseLadder("006", "You have played your 3 games of today. Come back tomorrow.");
    const question = ageOk ? chooseQuestion(list, 1, item, settings.withdrawn, dayOf(now()), randomInt) : null;
    if (ageOk && !question) throw refuseLadder("003", "The game is not open at the moment.");
    if (person.ageOk === undefined || !person.neutral) {
      person.neutral ||= newNeutral();
      transaction.set(playerRef(uid), {neutral: person.neutral, ...(person.ageOk === undefined ? {ageOk} : {})}, {merge: true});
    }
    return question ? beginGame(item, question, now(), !settings.saw.includes(uid), randomInt) : item;
  });
  if (!player.game || player.game.state === "over") throw refuseLadder("004", "This game is for people of 15 and over.", "permission-denied");
  return view(player, find);
}

const overOrMoved = () => refuseLadder("007", "This game has moved on. Reload the page to see where it stands.");

async function answer(uid: string, data: Data) {
  const {settings, list, find} = await load();
  return view(await change(uid, (player) => {
    const game = player.game;
    // Time ended it, or the answer is received already: show the result.
    if (game && game.state !== "question" && game.last?.round === data.round) return player;
    if (game?.state !== "question" || game.round !== data.round) throw overOrMoved();
    const mine = data.choice;
    // -1: the page's clock has reached zero.
    if (typeof mine !== "number" || !Number.isInteger(mine) || mine < -1 || mine >= game.order.length) throw refuseLadder("008", "Choose one of the answers.", "invalid-argument");
    const next = mine >= 0 && game.order[mine] === 0 && game.round < ROUNDS ? chooseQuestion(list, game.round + 1, player, settings.withdrawn, dayOf(now()), randomInt) : null;
    return answered(player, game, mine, next);
  }), find);
}

async function choose(uid: string, data: Data, risk: boolean) {
  const {find} = await load();
  return view(await change(uid, (player) => {
    const game = player.game;
    if (risk && game?.state === "question" && game.round - 1 === data.round) return player;
    if (game?.state === "over" && game.round === data.round && game.end === "kept") return player;
    if (game?.state !== "choice" || game.round !== data.round) throw overOrMoved();
    const question = find(game.question);
    return risk && question ? riskPoints(player, game, question, now(), randomInt) : keepPoints(player, game);
  }), find);
}

// ---------------------------------------------------------------------------
// The ranking
// ---------------------------------------------------------------------------

interface Place { uid: string; points: number; nickname: string; neutral: number }
const rankings = new Map<string, {at: number; value: Place[]}>();
export const forgetRankings = () => rankings.clear();
async function top(week: string): Promise<Place[]> {
  const found = rankings.get(week);
  if (found && now() >= found.at && now() - found.at < RANKING_MS) return found.value;
  const snap = await placesRef(week).orderBy("points", "desc").limit(TOP).get();
  const value = snap.docs.map((doc) => ({uid: doc.id, points: Number(doc.get("points") ?? 0), nickname: String(doc.get("nickname") ?? ""), neutral: Number(doc.get("neutral") ?? 0)}));
  if (rankings.size > 10) rankings.clear();
  rankings.set(week, {at: now(), value});
  return value;
}
/** Names a line of the ranking in a report without telling who it is. */
const lineOf = (week: string, uid: string): string => createHash("sha256").update(`ladder|${week}|${uid}`).digest("hex").slice(0, 16);

/** This week, or the one before. */
function askedWeek(data: Data): string {
  const week = weekOf(dayOf(now()));
  return data.earlier === true ? weekOf(dayOf(weekEnds(week) - 8 * 86400000)) : week;
}

async function ranking(uid: string, data: Data) {
  const week = askedWeek(data);
  const list = await top(week);
  const place = places(list.map((item) => item.points));
  return {
    week, endsAt: weekEnds(week),
    places: list.map((item, index) => ({place: place[index], line: lineOf(week, item.uid), nickname: item.nickname, neutral: item.neutral, points: item.points, me: item.uid === uid})),
  };
}

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------

/** A question after its answer was shown, or a nickname of the ranking. One report for each person and thing. */
async function report(uid: string, data: Data) {
  const text = textOf(data.text, 500);
  if (text.length < 5) throw refuseLadder("010", "Say in a few words what is wrong.", "invalid-argument");
  if (data.what === "name") {
    const week = askedWeek(data);
    const item = (await top(week)).find((entry) => lineOf(week, entry.uid) === data.line);
    if (!item?.nickname) throw refuseLadder("009", "This was not found.", "not-found");
    await saveReport(`name_${item.uid}_${uid}`, {what: "name", about: item.uid, nickname: item.nickname, text, by: uid});
    return {sent: true};
  }
  const last = ladderPlayerFrom((await ladderPlayerRef(uid).get()).data()).game?.last;
  if (!last || last.question !== data.question) throw refuseLadder("009", "This was not found.", "not-found");
  await saveReport(`${last.question}_${uid}`, {what: "question", question: last.question, text, by: uid});
  return {sent: true};
}

const saveReport = (id: string, record: Data) => db().doc(`ladderReports/${id}`).set({...record, state: "open", at: now()});
