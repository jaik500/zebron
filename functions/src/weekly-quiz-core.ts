/* eslint-disable max-len */
/**
 * The rules of the weekly quiz (ZEB-PLT-STR-002, sections 12.1, 12.2 and 17)
 * and of the other quizzes, with or without a sponsor (ZEB-PLT-STR-003, 4.2).
 * No Firebase here: tests/unit/weekly-quiz-core.test.ts.
 */
import {createHash, createHmac} from "crypto";

export const HOUR_MS = 3600000;
export const DAY_MS = 24 * HOUR_MS;
/** Questions in one quiz, and choices for each question: fewest, most, and what a new quiz starts with. */
export const QUESTIONS = {min: 3, max: 20, start: 5};
export const CHOICES = {min: 2, max: 6, start: 4};
/** With prizes, someone who guesses everything must have at most one chance in this many. */
export const MIN_GUESSES = 1000;
export const MIN_AGE = 15;
/** The job acts this long after a closing time, so that answers on their way are in. */
export const GRACE_MS = 60000;
/** The nickname can be changed once in this time. */
export const NICKNAME_EVERY_MS = 30 * DAY_MS;
/** Answers and picks of people who did not win are deleted after this. */
export const KEEP_ENTRIES_MS = 90 * DAY_MS;
/** Winners' nicknames become "A player" after this. */
export const KEEP_NAMES_MS = 365 * DAY_MS;
/** "Redeemed so far" is shown once this many people have redeemed. */
export const PEOPLE_BEFORE_TOTAL = 5;

export type Checked<T> = {ok: true; value: T} | {ok: false; message: string};

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/** What happens to a winning number nobody picked. */
export type Unpicked = "draw" | "next" | "none";

export interface QuizSettings {
  /** The quiz stays open (hours). */
  openHours: number;
  /** Time to check reported questions before the picking (hours). */
  checkHours: number;
  /** Picking a number stays open (days). */
  pickDays: number;
  /** Winning numbers. */
  winners: number;
  /** Prize points for each (1 point = 1 FCFA). */
  prizePoints: number;
  /** Smallest amount to redeem (points). */
  minRedeem: number;
  unpicked: Unpicked;
  /** Off at release: the owner turns prizes on. */
  prizesOn: boolean;
  /** Quizzes of every kind that may be open at the same time. */
  openAtOnce: number;
}

export const DEFAULT_SETTINGS: QuizSettings = {
  openHours: 24, checkHours: 24, pickDays: 3, winners: 5, prizePoints: 500, minRedeem: 500, unpicked: "draw", prizesOn: false, openAtOnce: 3,
};

/** Lowest and highest value of each number, and its name in messages. */
export const LIMITS: Record<"openHours" | "checkHours" | "pickDays" | "winners" | "prizePoints" | "minRedeem" | "openAtOnce", [number, number, string]> = {
  openHours: [1, 168, "Quiz stays open (hours)"],
  checkHours: [1, 48, "Time to check reported questions (hours)"],
  pickDays: [1, 5, "Picking stays open (days)"],
  winners: [0, 20, "Winning numbers"],
  prizePoints: [100, 5000, "Prize points for each"],
  minRedeem: [100, 500, "Smallest amount to redeem (points)"],
  openAtOnce: [1, 5, "Quizzes open at the same time"],
};
type LimitKey = keyof typeof LIMITS;
const LIMIT_KEYS = Object.keys(LIMITS) as LimitKey[];

const whole = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value);

/** The stored settings, with the starting value for anything missing or out of range. */
export function settingsFrom(data: Record<string, unknown> | undefined): QuizSettings {
  const result = {...DEFAULT_SETTINGS};
  for (const key of LIMIT_KEYS) {
    const value = data?.[key];
    if (whole(value) && value >= LIMITS[key][0] && value <= LIMITS[key][1]) result[key] = value;
  }
  if (data?.unpicked === "next" || data?.unpicked === "none") result.unpicked = data.unpicked;
  result.prizesOn = data?.prizesOn === true;
  return result;
}

/** Checks settings an administrator typed. */
export function checkSettings(input: Record<string, unknown>): Checked<QuizSettings> {
  for (const key of LIMIT_KEYS) {
    const [low, high, label] = LIMITS[key];
    // A page opened before this setting existed does not send it.
    const value = key === "openAtOnce" ? input[key] ?? DEFAULT_SETTINGS.openAtOnce : input[key];
    if (!whole(value) || value < low || value > high) return {ok: false, message: `${label}: enter a whole number from ${low} to ${high}.`};
  }
  if (!["draw", "next", "none"].includes(input.unpicked as string)) return {ok: false, message: "Choose what happens to a winning number nobody picked."};
  const value = settingsFrom(input);
  if (value.prizesOn && value.openHours * HOUR_MS + value.checkHours * HOUR_MS + value.pickDays * DAY_MS > 7 * DAY_MS) {
    return {ok: false, message: "The quiz, the check and the picking must take 7 days at most together, so that everything is finished before the next weekly quiz."};
  }
  return {ok: true, value};
}

// ---------------------------------------------------------------------------
// A quiz and its times
// ---------------------------------------------------------------------------

export interface Text2 { en: string; fr: string }
export interface Question { text: Text2; choices: Text2[]; answer: number; explanation: Text2 }

export const text2 = (value: unknown, max: number): Text2 => {
  const data = (value ?? {}) as Record<string, unknown>;
  const clean = (item: unknown) => typeof item === "string" ? item.replace(/\s+/g, " ").trim().slice(0, max) : "";
  return {en: clean(data.en), fr: clean(data.fr)};
};

/** How many there are, kept within the limits; the starting number when there is no list yet. */
const howMany = (list: unknown[], limits: {min: number; max: number; start: number}): number =>
  list.length ? Math.min(limits.max, Math.max(limits.min, list.length)) : limits.start;

/** The questions as typed, with missing parts left empty. */
export function questionsFrom(input: unknown): Question[] {
  const list = Array.isArray(input) ? input : [];
  return Array.from({length: howMany(list, QUESTIONS)}, (_, i) => {
    const data = (list[i] ?? {}) as Record<string, unknown>;
    const choices = Array.isArray(data.choices) ? data.choices : [];
    const answer = data.answer;
    const count = howMany(choices, CHOICES);
    return {
      text: text2(data.text, 400),
      choices: Array.from({length: count}, (_c, c) => text2(choices[c], 160)),
      answer: whole(answer) && answer >= 0 && answer < count ? answer : -1,
      explanation: text2(data.explanation, 600),
    };
  });
}

/** What still has to be written before a quiz can be scheduled; empty when it is ready. */
export function questionProblems(questions: Question[]): string[] {
  const problems: string[] = [];
  questions.forEach((question, index) => {
    const at = `Question ${index + 1}`;
    if (!question.text.en || !question.text.fr) problems.push(`${at}: write the question in English and in French.`);
    if (question.choices.some((choice) => !choice.en || !choice.fr)) problems.push(`${at}: write every choice in English and in French.`);
    for (const language of ["en", "fr"] as const) {
      const words = question.choices.map((choice) => choice[language].toLowerCase()).filter(Boolean);
      if (new Set(words).size !== words.length) problems.push(`${at}: two choices are the same (${language === "en" ? "English" : "French"}).`);
    }
    if (question.answer < 0) problems.push(`${at}: mark the right answer.`);
    if (!question.explanation.en || !question.explanation.fr) problems.push(`${at}: write the explanation in English and in French.`);
  });
  return problems;
}

/** Right answers needed for the badge: from half of the questions to all. 0 or anything else means all. */
export function passFrom(value: unknown, questions: number): number {
  return whole(value) && value >= Math.ceil(questions / 2) && value <= questions ? value : questions;
}

/** What prizes ask of a quiz: every answer right, hard to guess, and no question whose answer is public. */
export function prizeProblems(questions: Question[], pass: number, usedAt: number[]): string[] {
  const problems: string[] = [];
  if (pass < questions.length) problems.push("With prizes on, the badge needs every answer right.");
  if (questions.reduce((total, question) => total * question.choices.length, 1) < MIN_GUESSES) {
    problems.push("With prizes on, this quiz is too easy to guess. Add questions or choices.");
  }
  usedAt.forEach((at, index) => {
    if (at) problems.push(`Question ${index + 1}: it was used in an earlier quiz, so its answer is public. With prizes on, write another one.`);
  });
  return problems;
}

/** Recognizes a question used before: the same words, whatever the capitals, accents and signs. */
export const questionKey = (text: string): string => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export interface QuizTimes { opensAt: number; closesAt: number; picksOpenAt: number; endsAt: number }

/** The times of a quiz. Without prizes it ends after the check of the questions. */
export function timesFor(opensAt: number, settings: QuizSettings): QuizTimes {
  const closesAt = opensAt + settings.openHours * HOUR_MS;
  const picksOpenAt = closesAt + settings.checkHours * HOUR_MS;
  return {opensAt, closesAt, picksOpenAt, endsAt: settings.prizesOn && settings.winners > 0 ? picksOpenAt + settings.pickDays * DAY_MS : picksOpenAt};
}

/** Whether two quizzes would run at the same time. */
export function overlaps(a: Pick<QuizTimes, "opensAt" | "endsAt">, b: Pick<QuizTimes, "opensAt" | "endsAt">): boolean {
  return a.opensAt < b.endsAt && b.opensAt < a.endsAt;
}

export type StoredStatus = "draft" | "scheduled" | "marking" | "checking" | "picking" | "done" | "cancelled";
export type Phase = "draft" | "soon" | "open" | "counting" | "checking" | "picking" | "done" | "cancelled";

/** What the person sees now: the stored status and the server's clock together. */
export function phaseOf(status: StoredStatus, times: QuizTimes, now: number): Phase {
  switch (status) {
  case "scheduled": return now < times.opensAt ? "soon" : now < times.closesAt ? "open" : "counting";
  case "marking": return "counting";
  case "picking": return now < times.endsAt ? "picking" : "counting";
  default: return status;
  }
}

// ---------------------------------------------------------------------------
// The Quiz of the Week, and the other quizzes
// ---------------------------------------------------------------------------

/** "weekly" counts for the streak and never overlaps another one; "other" has a title, its own hours, a badge and no prizes. */
export type QuizKind = "weekly" | "other";
export interface Sponsor {
  name: string;
  /** The sponsor's site, or "". */
  url: string;
  /** A small picture as a data address, or "". */
  logo: string;
  /** Reference of the signed agreement. Administrators only. */
  agreement: string;
  /** An administrator confirmed that this kind of sponsor is allowed. Administrators only. */
  allowed: boolean;
}
export interface About { kind: QuizKind; title: Text2; openHours: number; sponsor: Sponsor | null }

/** Longest logo, as a data address: about 30 KB of picture. */
export const LOGO_MAX = 42000;
const line = (value: unknown, max: number): string => typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
const isSite = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.includes(".") && !url.username;
  } catch {
    return false;
  }
};
const isLogo = (value: string): boolean => value.length <= LOGO_MAX && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value);

/** What is stored or typed about a quiz, with missing parts left empty. The Quiz of the Week has no title and no sponsor. */
export function aboutFrom(data: Record<string, unknown> | undefined): About {
  const [low, high] = LIMITS.openHours;
  const hours = data?.openHours;
  const openHours = whole(hours) && hours >= low && hours <= high ? hours : DEFAULT_SETTINGS.openHours;
  if (data?.kind !== "other") return {kind: "weekly", title: {en: "", fr: ""}, openHours, sponsor: null};
  const given = data.sponsor && typeof data.sponsor === "object" ? data.sponsor as Record<string, unknown> : null;
  const url = line(given?.url, 300);
  const logo = typeof given?.logo === "string" ? given.logo : "";
  return {
    kind: "other", title: text2(data.title, 80), openHours,
    sponsor: given && {
      name: line(given.name, 80), url: isSite(url) ? url : "", logo: isLogo(logo) ? logo : "", agreement: line(given.agreement, 120), allowed: given.allowed === true,
    },
  };
}

/** Checks what an administrator typed: nothing is dropped without a word. */
export function checkAbout(input: Record<string, unknown>): Checked<About> {
  const [low, high, label] = LIMITS.openHours;
  if (input.kind === "other" && (!whole(input.openHours) || input.openHours < low || input.openHours > high)) {
    return {ok: false, message: `${label}: enter a whole number from ${low} to ${high}.`};
  }
  const value = aboutFrom(input);
  const given = (input.sponsor ?? {}) as Record<string, unknown>;
  if (value.sponsor && line(given.url, 300) && !value.sponsor.url) return {ok: false, message: "The sponsor's site must be a full address that starts with https://."};
  if (value.sponsor && given.logo && !value.sponsor.logo) return {ok: false, message: "This logo cannot be used. Choose a PNG, JPEG or WebP picture."};
  return {ok: true, value};
}

/** What is missing before a quiz with a title or a sponsor can be shown to members. */
export function aboutProblems(about: About): string[] {
  const problems: string[] = [];
  if (about.kind !== "other") return problems;
  if (!about.title.en || !about.title.fr) problems.push("Write the title of the quiz in English and in French.");
  if (about.sponsor) {
    if (!about.sponsor.name) problems.push("Write the name of the sponsor.");
    if (!about.sponsor.agreement) problems.push("Write the reference of the agreement the sponsor signed.");
    if (!about.sponsor.allowed) problems.push("Confirm that this kind of sponsor is allowed.");
  }
  return problems;
}

/** What members may see of a sponsor. */
export const publicSponsor = (sponsor: Sponsor | null) => sponsor && {name: sponsor.name, url: sponsor.url, logo: sponsor.logo};

/** Members can do something now: answer, or pick a number. */
export const isActive = (times: QuizTimes, now: number): boolean =>
  now >= times.opensAt && (now < times.closesAt || now >= times.picksOpenAt && now < times.endsAt);

/** The most quizzes open at any moment while this one is, this one included. */
export function mostOpen(others: Pick<QuizTimes, "opensAt" | "closesAt">[], times: Pick<QuizTimes, "opensAt" | "closesAt">): number {
  const moments = [times.opensAt, ...others.map((item) => item.opensAt).filter((at) => at > times.opensAt && at < times.closesAt)];
  return 1 + Math.max(...moments.map((at) => others.filter((item) => item.opensAt <= at && at < item.closesAt).length));
}

// ---------------------------------------------------------------------------
// Each person's own order
// ---------------------------------------------------------------------------

/**
 * A repeatable random number source: the same key and label always give the
 * same numbers.
 */
function numbersFrom(key: string, label: string): (below: number) => number {
  let counter = 0;
  return (below) => {
    // Refuse the last incomplete range, so every value is equally likely.
    const limit = Math.floor(0x100000000 / below) * below;
    for (;;) {
      const value = createHmac("sha256", key).update(`${label}|${counter++}`).digest().readUInt32BE(0);
      if (value < limit) return value % below;
    }
  };
}

/** A shuffled copy of 0..count-1. */
export function shuffled(count: number, key: string, label: string): number[] {
  const list = Array.from({length: count}, (_, i) => i);
  const next = numbersFrom(key, label);
  for (let i = count - 1; i > 0; i--) {
    const j = next(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export interface PersonalOrder { questions: number[]; choices: number[][] }

/**
 * The order of the questions and choices for one person: "1B, 2A" is of no use
 * to a friend. Two choices (True, False) keep their order. sizes: how many
 * choices each question has.
 */
export function orderFor(weekId: string, uid: string, sizes: number[]): PersonalOrder {
  const key = `${weekId}|${uid}`;
  return {
    questions: shuffled(sizes.length, key, "questions"),
    choices: sizes.map((size, q) => size === 2 ? [0, 1] : shuffled(size, key, `choices${q}`)),
  };
}

/** Answers as sent (positions on the person's screen) to the stored order; null when they are not complete. */
export function answersFromScreen(sent: unknown, order: PersonalOrder): number[] | null {
  const count = order.questions.length;
  if (!Array.isArray(sent) || sent.length !== count) return null;
  const result = new Array<number>(count).fill(-1);
  for (let position = 0; position < count; position++) {
    const choice = sent[position];
    const question = order.questions[position];
    if (!whole(choice) || choice < 0 || choice >= order.choices[question].length) return null;
    result[question] = order.choices[question][choice];
  }
  return result;
}

/** How many answers are right. A withdrawn question counts as right for everyone. */
export function scoreOf(answers: number[], right: number[], withdrawn: number[]): number {
  return right.filter((answer, index) => withdrawn.includes(index) || answers[index] === answer).length;
}

// ---------------------------------------------------------------------------
// Badges and streaks
// ---------------------------------------------------------------------------

export interface BadgeState { badges: string[]; streak: number; bestStreak: number; lastPerfectSeq: number }

/** Adds the badge of a quiz. The same quiz again changes nothing. */
export function addBadge(state: BadgeState, weekId: string, seq: number): BadgeState {
  if (state.badges.includes(weekId)) return state;
  const streak = state.lastPerfectSeq === seq - 1 ? state.streak + 1 : 1;
  return {badges: [...state.badges, weekId], streak, bestStreak: Math.max(state.bestStreak, streak), lastPerfectSeq: seq};
}

/** The streak now: it is over once a later quiz has been marked. */
export function streakNow(state: BadgeState, lastSeq: number): number {
  return state.lastPerfectSeq > 0 && state.lastPerfectSeq === lastSeq ? state.streak : 0;
}

// ---------------------------------------------------------------------------
// The hidden numbers
// ---------------------------------------------------------------------------

export const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");

/** Published before the quiz opens; the secret code cannot be found from it. */
export const seedFingerprint = (seed: string): string => sha256(`zebron-quiz|${seed}`);

/** The locked list of people who may pick, as a fingerprint. */
export const listFingerprint = (weekId: string, uids: string[]): string => sha256(`${weekId}|${[...uids].sort().join(",")}`);

/**
 * The winning numbers (1 to count), from the secret code and the locked list.
 * Anyone can repeat this once the code is published.
 */
export function winningNumbers(seed: string, weekId: string, list: string, count: number, winners: number): number[] {
  return shuffled(count, seed, `win|${weekId}|${list}|${count}`).slice(0, Math.min(winners, count)).map((n) => n + 1).sort((a, b) => a - b);
}

/** The draw after closing: which of the picked numbers that did not win receive a prize nobody picked. */
export function extraWinners(seed: string, weekId: string, lostNumbers: number[], prizes: number): number[] {
  const sorted = [...lostNumbers].sort((a, b) => a - b);
  return shuffled(sorted.length, seed, `extra|${weekId}|${sorted.join(",")}`).slice(0, Math.max(0, prizes)).map((i) => sorted[i]).sort((a, b) => a - b);
}

/** What is given at closing. */
export function closePicks(input: {seed: string; weekId: string; winning: number[]; picked: number[]; unpicked: Unpicked}): {extra: number[]; toNext: number} {
  const left = input.winning.filter((n) => !input.picked.includes(n)).length;
  if (!left || input.unpicked === "none") return {extra: [], toNext: 0};
  if (input.unpicked === "next") return {extra: [], toNext: left};
  const extra = extraWinners(input.seed, input.weekId, input.picked.filter((n) => !input.winning.includes(n)), left);
  return {extra, toNext: left - extra.length};
}

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

/** Why someone with every answer right does not pick a number; "" when they may. */
export type NoPick = "" | "young" | "abroad" | "staff";

export function noPickReason(person: {staff: boolean; ageOk: boolean; inCameroon: boolean}): NoPick {
  return person.staff ? "staff" : !person.ageOk ? "young" : !person.inCameroon ? "abroad" : "";
}

/** Words no nickname may contain (letters only, accents removed). */
const BLOCKED = [
  "zebron", "admin", "moderat", "support", "formerplayer", "ancienjoueur",
  "fuck", "shit", "bitch", "cunt", "nigg", "whore", "slut", "porn", "nazi", "hitler", "pussy", "faggot",
  "putain", "salope", "connard", "encule", "merde", "batard", "niquer", "bordel", "couille",
];
/** Refused alone only: they are part of ordinary words and names (Monique, violet, grape). */
const BLOCKED_ALONE = ["rape", "dick", "pute", "nique", "viol", "ass", "sex", "sexe", "con"];

/** The key that makes nicknames unique: no accents, no capitals, only letters and digits. */
export const nicknameKey = (name: string): string => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Checks a nickname. No program can recognize a real name, so nicknames can
 * also be reported.
 */
export function checkNickname(value: unknown): Checked<string> {
  const name = typeof value === "string" ? value.trim() : "";
  if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(name)) return {ok: false, message: "A nickname has 3 to 20 letters or digits, without spaces."};
  if ((name.match(/\p{N}/gu) ?? []).length > 5) return {ok: false, message: "A nickname has 5 digits at most, so that nobody gives a phone number."};
  const key = nicknameKey(name);
  if (key.length < 3) return {ok: false, message: "A nickname has 3 to 20 letters or digits, without spaces."};
  if (/^(player|joueur)\d*$/.test(key)) return {ok: false, message: "Choose another nickname."};
  const plain = key.replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s");
  if (BLOCKED.some((word) => key.includes(word) || plain.includes(word)) || BLOCKED_ALONE.includes(plain)) return {ok: false, message: "Choose another nickname."};
  return {ok: true, value: name};
}

/** Checks an amount to redeem. */
export function checkRedeem(points: unknown, balance: number, minRedeem: number): Checked<number> {
  if (!whole(points) || points <= 0) return {ok: false, message: "Enter how many points you want to redeem."};
  if (points < minRedeem) return {ok: false, message: "This is less than the smallest amount you can redeem."};
  if (points > balance) return {ok: false, message: "You do not have that many prize points."};
  return {ok: true, value: points};
}
