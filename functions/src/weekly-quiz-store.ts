/* eslint-disable max-len */
/**
 * The records of the weekly quiz (ZEB-PLT-STR-002). No collection here has a
 * Firestore rule, so no browser reads or writes any of them: everything goes
 * through weeklyQuizAction and weeklyQuizAdminAction.
 *
 * pickSettings/current            settings, the quizzes not finished yet (schedule), last quiz marked, prizes carried over
 * pickWeekly/{weekId}             times, state, questions WITHOUT answers, totals; the answers only after closing
 *   private/content               the questions with their answers, the secret code and the winning numbers
 *   private/board                 the numbers already taken
 *   entries/{uid}                 one person's answers (created once: one try)
 *   opens/{uid}                   who opened a quiz with a sponsor, only to count them (deleted with the answers)
 *   numbers/{n}                   who picked a number (created once: nobody else can take it)
 * pickPlayers/{uid}               nickname, details for a prize, badges, streak, prize points
 * pickNames/{key}                 keeps nicknames unique
 * pickPrizePoints/{id}            one record per win, request to redeem, cancellation or points given up
 * pickTotals/current              prize points won, paid and cancelled, for all quizzes
 * pickReports/{id}                reported questions and nicknames
 * pickAudit/{id}                  what administrators did
 * rewardPayoutNumbers/{+237...}   one account per number, shared with the rewards campaign
 */
import "./firebase-admin";

import {DocumentReference, FieldValue, Transaction, getFirestore} from "firebase-admin/firestore";
import {FunctionsErrorCode, HttpsError} from "firebase-functions/v2/https";

import {About, BadgeState, Question, QuizKind, QuizSettings, QuizTimes, StoredStatus, Text2, aboutFrom, passFrom, settingsFrom} from "./weekly-quiz-core";

export type Data = Record<string, unknown>;
export const db = () => getFirestore();
export const now = () => Date.now();

export const settingsRef = () => db().doc("pickSettings/current");
export const totalsRef = () => db().doc("pickTotals/current");
export const weekRef = (weekId: string) => db().doc(`pickWeekly/${weekId}`);
export const contentRef = (weekId: string) => db().doc(`pickWeekly/${weekId}/private/content`);
export const boardRef = (weekId: string) => db().doc(`pickWeekly/${weekId}/private/board`);
export const entryRef = (weekId: string, uid: string) => db().doc(`pickWeekly/${weekId}/entries/${uid}`);
export const openRef = (weekId: string, uid: string) => db().doc(`pickWeekly/${weekId}/opens/${uid}`);
export const numberRef = (weekId: string, number: number) => db().doc(`pickWeekly/${weekId}/numbers/${number}`);
export const playerRef = (uid: string) => db().doc(`pickPlayers/${uid}`);
export const pointsRef = (id: string) => db().doc(`pickPrizePoints/${id}`);

/** An error with its number in the catalogue (ZEB-PLT-ERR-001). */
export function refuse(id: string, message: string, code: FunctionsErrorCode = "failed-precondition", more: Data = {}): HttpsError {
  return new HttpsError(code, message, {id: `ZPLT-QUZ-${id}`, ...more});
}

export const isId = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
export function weekIdOf(value: unknown): string {
  if (!isId(value)) throw refuse("001", "This quiz was not found.", "not-found");
  return value;
}
export const textOf = (value: unknown, max: number): string => typeof value === "string" ? value.trim().slice(0, max) : "";
const num = (value: unknown): number => typeof value === "number" && Number.isFinite(value) ? value : 0;
const str = (value: unknown): string => typeof value === "string" ? value : "";
const list = <T>(value: unknown): T[] => Array.isArray(value) ? value as T[] : [];

// ---------------------------------------------------------------------------

export interface ScheduleItem extends QuizTimes {
  weekId: string;
  /** When the job has something to do. */
  dueAt: number;
  /** Missing in items stored before there were other quizzes: weekly. */
  kind?: QuizKind;
}
export const isWeekly = (item: {kind?: QuizKind}): boolean => item.kind !== "other";

export interface Current {
  settings: QuizSettings;
  schedule: ScheduleItem[];
  lastDoneId: string;
  lastSeq: number;
  carried: number;
  retire: {weekId: string; at: number; what: "entries" | "names"}[];
}

export function currentFrom(data: Data | undefined): Current {
  return {
    settings: settingsFrom(data),
    schedule: list<ScheduleItem>(data?.schedule),
    lastDoneId: str(data?.lastDoneId),
    lastSeq: num(data?.lastSeq),
    carried: num(data?.carried),
    retire: list(data?.retire),
  };
}

export interface Winner {
  number: number;
  /** Picked it, or received a prize nobody picked. */
  how: "pick" | "draw";
  uid: string;
  nickname: string;
  neutral: number;
  cancelled?: boolean;
  /** The account was deleted. */
  former?: boolean;
}

export interface Week extends QuizTimes, About {
  weekId: string;
  status: StoredStatus;
  settings: QuizSettings;
  seq: number;
  /** Without answers. */
  questions: {text: Text2; choices: Text2[]}[];
  /** Right answers needed for the badge. */
  pass: number;
  /** How often the questions were corrected since the quiz was scheduled. */
  version: number;
  withdrawn: number[];
  /** Only after closing. */
  results: {answer: number; explanation: Text2; counts: number[]}[];
  took: number;
  perfect: number;
  mayPick: number;
  fingerprint: string;
  /** Hidden numbers, and how many of them win. */
  numbers: number;
  winningCount: number;
  list: string;
  picked: number;
  reminded: boolean;
  /** Only after the picking closes. */
  seed: string;
  winning: number[];
  winners: Winner[];
  toNext: number;
  preparers: {uid: string; name: string}[];
  revealed: {uid: string; name: string; at: number; reason: string}[];
  checkedBy: string;
  cancelReason: string;
}

export function weekFrom(weekId: string, data: Data | undefined): Week {
  if (!data) throw refuse("001", "This quiz was not found.", "not-found");
  return {
    weekId, ...aboutFrom(data),
    status: (str(data.status) || "draft") as StoredStatus,
    settings: settingsFrom(data.settings as Data | undefined),
    seq: num(data.seq),
    opensAt: num(data.opensAt), closesAt: num(data.closesAt), picksOpenAt: num(data.picksOpenAt), endsAt: num(data.endsAt),
    questions: list(data.questions),
    pass: passFrom(data.pass, list(data.questions).length), version: num(data.version),
    withdrawn: list(data.withdrawn),
    results: list(data.results),
    took: num(data.took), perfect: num(data.perfect), mayPick: num(data.mayPick),
    fingerprint: str(data.fingerprint),
    numbers: num(data.numbers), winningCount: num(data.winningCount), list: str(data.list), picked: num(data.picked),
    reminded: data.reminded === true,
    seed: str(data.seed), winning: list(data.winning), winners: list(data.winners), toNext: num(data.toNext),
    preparers: list(data.preparers), revealed: list(data.revealed),
    checkedBy: str(data.checkedBy), cancelReason: str(data.cancelReason),
  };
}

/** How many choices each question has. */
export const sizesOf = (week: Week): number[] => week.questions.map((question) => question.choices.length);

export const timesOf = (week: Week): QuizTimes => ({opensAt: week.opensAt, closesAt: week.closesAt, picksOpenAt: week.picksOpenAt, endsAt: week.endsAt});

export interface Content { questions: Question[]; seed: string; winning: number[] }
export const contentFrom = (data: Data | undefined): Content => ({questions: list(data?.questions), seed: str(data?.seed), winning: list(data?.winning)});

export interface Entry {
  answers: number[];
  at: number;
  noPick: string;
  perfect: boolean;
  number: number;
  pickedAt: number;
  won: boolean;
}
export function entryFrom(data: Data | undefined): Entry | null {
  if (!data) return null;
  return {
    answers: list(data.answers), at: num(data.at), noPick: str(data.noPick), perfect: data.perfect === true,
    number: num(data.number), pickedAt: num(data.pickedAt), won: data.won === true,
  };
}

export interface Player extends BadgeState {
  /** Badges of quizzes that are not the Quiz of the Week: no streak. */
  otherBadges: string[];
  nickname: string;
  nicknameAt: number;
  neutral: number;
  birthDate: string;
  payoutNumber: string;
  operator: string;
  rulesAt: number;
  /** One tap in the quiz: 15 or older. Undefined until given. */
  ageOk: boolean | undefined;
  /** One tap, only when the account has no country. */
  inCameroon: boolean | undefined;
  language: "en" | "fr";
  /** Prize points that can be redeemed, and points in a request not answered yet. */
  balance: number;
  asked: number;
  paid: number;
  frozen: boolean;
  frozenNote: string;
  wonWeeks: string[];
}
export function playerFrom(data: Data | undefined): Player {
  return {
    nickname: str(data?.nickname), nicknameAt: num(data?.nicknameAt), neutral: num(data?.neutral),
    birthDate: str(data?.birthDate), payoutNumber: str(data?.payoutNumber), operator: str(data?.operator), rulesAt: num(data?.rulesAt),
    ageOk: typeof data?.ageOk === "boolean" ? data.ageOk : undefined,
    inCameroon: typeof data?.inCameroon === "boolean" ? data.inCameroon : undefined,
    language: data?.language === "fr" ? "fr" : "en",
    otherBadges: list(data?.otherBadges), badges: list(data?.badges), streak: num(data?.streak), bestStreak: num(data?.bestStreak), lastPerfectSeq: num(data?.lastPerfectSeq),
    balance: num(data?.balance), asked: num(data?.asked), paid: num(data?.paid),
    frozen: data?.frozen === true, frozenNote: str(data?.frozenNote), wonWeeks: list(data?.wonWeeks),
  };
}

/** Whether the details needed for a prize are there. */
export const detailsComplete = (player: Player): boolean => !!(player.birthDate && player.payoutNumber && player.operator && player.rulesAt);

/** A random number shown as "Player 4821" when there is no nickname. */
export const newNeutral = (): number => 1000 + Math.floor(Math.random() * 9000);

/** Credits a win once: the record's id is the quiz and the person. */
export function creditWin(transaction: Transaction, weekId: string, uid: string, number: number, how: "pick" | "draw", points: number): void {
  transaction.create(pointsRef(`${weekId}_${uid}`), {type: "win", uid, weekId, number, how, points, at: now()});
  transaction.set(playerRef(uid), {balance: FieldValue.increment(points), wonWeeks: FieldValue.arrayUnion(weekId)}, {merge: true});
}

export function audit(by: {uid: string; name: string}, action: string, weekId: string, detail: Data = {}, transaction?: Transaction): Promise<unknown> | void {
  const ref: DocumentReference = db().collection("pickAudit").doc();
  const record = {action, weekId, by: by.uid, name: by.name, at: now(), ...detail};
  if (transaction) transaction.create(ref, record);
  else return ref.create(record);
}
