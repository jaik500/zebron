/* eslint-disable max-len */
/**
 * The rules of Risk It or Keep It (ZEB-PLT-STR-003, section 5): points, days,
 * weeks, which question comes next, and what a player may see. Nothing here
 * reads or writes the database.
 */
import {Text2, text2} from "./weekly-quiz-core";

export const ROUNDS = 8;
export const START_POINTS = 100;
export const QUESTION_MS = 30000;
/** Slow networks: an answer may arrive this long after the clock has reached zero. */
export const GRACE_MS = 5000;
export const GAMES_A_DAY = 3;
/** The week's points are the best games of this many days. */
export const BEST_DAYS = 4;
/** A player does not meet a question again within these days, as long as there are others. */
export const NO_REPEAT_DAYS = 90;
/** Fewer questions than this in a round, and the game cannot be opened. */
export const MIN_PER_ROUND = 10;
/** The rankings and the games are kept this long. */
export const KEEP_MS = 90 * 86400000;

export const SUBJECTS = {
  general: {en: "General knowledge", fr: "Culture générale"},
  cameroon: {en: "Cameroon", fr: "Cameroun"},
  africa: {en: "Africa", fr: "Afrique"},
  world: {en: "Geography", fr: "Géographie"},
  science: {en: "Science", fr: "Sciences"},
  maths: {en: "Mathematics", fr: "Mathématiques"},
  technology: {en: "Technology", fr: "Technologie"},
  history: {en: "History", fr: "Histoire"},
  sport: {en: "Sport", fr: "Sport"},
  language: {en: "Language", fr: "Langue"},
} as const;
export type Subject = keyof typeof SUBJECTS;

/** The right answer is the first choice; every player gets another order. */
export interface LadderQuestion {
  id: string;
  round: number;
  subject: Subject;
  text: Text2;
  choices: Text2[];
  why: Text2;
}

/** Points after this many right answers: 200, 400, ... 25,600. */
export const pointsAfter = (right: number): number => START_POINTS * 2 ** right;

/** The day in Cameroon (UTC+1, no summer time), as 2027-01-04. */
export const dayOf = (at: number): string => new Date(at + 3600000).toISOString().slice(0, 10);
const dayNumber = (day: string): number => Date.parse(`${day}T00:00:00Z`) / 86400000;
/** The Monday of the week a day is in: the name of that week. */
export function weekOf(day: string): string {
  const number = dayNumber(day);
  // 1 January 1970 was a Thursday.
  return new Date((number - (number + 3) % 7) * 86400000).toISOString().slice(0, 10);
}
/** When a week ends: Monday at midnight in Cameroon. */
export const weekEnds = (week: string): number => (dayNumber(week) + 7) * 86400000 - 3600000;

export type GameState = "question" | "choice" | "over";
/** kept: the player stopped; lost: wrong or too late; top: all eight right. */
export type GameEnd = "" | "kept" | "lost" | "top";

export interface Answered {
  round: number;
  question: string;
  order: number[];
  /** Position on the player's screen; -1: no answer in time. */
  mine: number;
  right: boolean;
}
export interface Game {
  day: string;
  state: GameState;
  end: GameEnd;
  /** The question being asked, or the last one answered. */
  round: number;
  points: number;
  /** The question being asked, or the next one while the player chooses. */
  question: string;
  order: number[];
  askedAt: number;
  last: Answered | null;
  /** Someone who has seen the questions in Admin plays without a place in the ranking. */
  ranked: boolean;
}

export interface LadderPlayer {
  game: Game | null;
  /** Games begun today. */
  day: string;
  begun: number;
  /** The best finished game of each day, for the last days only. */
  days: Record<string, number>;
  /** When each question was last seen, as a day number. */
  seen: Record<string, number>;
  /** What the ranking shows now. */
  posted: {week: string; points: number};
  /** The weeks this person has a place in, to remove them with the account. */
  weeks: string[];
  /** The last week counted in the figures. */
  countedWeek: string;
}

const obj = (value: unknown): Record<string, unknown> => value && typeof value === "object" ? value as Record<string, unknown> : {};
export function ladderPlayerFrom(data: Record<string, unknown> | undefined): LadderPlayer {
  const posted = obj(data?.posted);
  return {
    game: data?.game ? data.game as Game : null,
    day: typeof data?.day === "string" ? data.day : "",
    begun: typeof data?.begun === "number" ? data.begun : 0,
    days: obj(data?.days) as Record<string, number>,
    seen: obj(data?.seen) as Record<string, number>,
    posted: {week: typeof posted.week === "string" ? posted.week : "", points: typeof posted.points === "number" ? posted.points : 0},
    weeks: Array.isArray(data?.weeks) ? data.weeks as string[] : [],
    countedWeek: typeof data?.countedWeek === "string" ? data.countedWeek : "",
  };
}

export const gamesLeft = (player: LadderPlayer, today: string): number => player.day === today ? Math.max(0, GAMES_A_DAY - player.begun) : GAMES_A_DAY;

/** The best game of each day of a week. Points a player holds while choosing count already: leaving then keeps them. */
export function daysOf(player: LadderPlayer, week: string): {day: string; points: number}[] {
  const days: Record<string, number> = {...player.days};
  const game = player.game;
  if (game?.ranked && (game.state === "choice" || game.end === "kept" || game.end === "top")) days[game.day] = Math.max(days[game.day] ?? 0, game.points);
  return Object.entries(days).filter(([day, points]) => points > 0 && weekOf(day) === week).map(([day, points]) => ({day, points})).sort((a, b) => a.day.localeCompare(b.day));
}
export const weekPoints = (player: LadderPlayer, week: string): number =>
  daysOf(player, week).map((item) => item.points).sort((a, b) => b - a).slice(0, BEST_DAYS).reduce((sum, points) => sum + points, 0);

/** A whole number from 0 to below-1. */
export type Random = (below: number) => number;

/** One of the round's questions the player has not seen lately; when all were seen, the one seen longest ago. */
export function chooseQuestion(bank: LadderQuestion[], round: number, player: LadderPlayer, withdrawn: string[], today: string, random: Random): LadderQuestion | null {
  const open = bank.filter((item) => item.round === round && !withdrawn.includes(item.id));
  const now = dayNumber(today);
  const fresh = open.filter((item) => !(item.id in player.seen) || now - player.seen[item.id] >= NO_REPEAT_DAYS);
  if (fresh.length) return fresh[random(fresh.length)];
  const oldest = Math.min(...open.map((item) => player.seen[item.id]));
  const longest = open.filter((item) => player.seen[item.id] === oldest);
  return longest.length ? longest[random(longest.length)] : null;
}

export function shuffledOrder(size: number, random: Random): number[] {
  const order = Array.from({length: size}, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = random(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** Puts a question on the screen and starts its clock. */
function ask(player: LadderPlayer, game: Game, question: LadderQuestion, at: number, random: Random): LadderPlayer {
  return {
    ...player,
    game: {...game, state: "question", question: question.id, order: shuffledOrder(question.choices.length, random), askedAt: at},
    seen: {...player.seen, [question.id]: dayNumber(dayOf(at))},
  };
}

export function beginGame(player: LadderPlayer, question: LadderQuestion, at: number, ranked: boolean, random: Random): LadderPlayer {
  const today = dayOf(at);
  const game: Game = {day: today, state: "question", end: "", round: 1, points: START_POINTS, question: "", order: [], askedAt: 0, last: null, ranked};
  return ask({...player, day: today, begun: (player.day === today ? player.begun : 0) + 1}, game, question, at, random);
}

/** Ends the game and keeps the day's best. Days of earlier weeks and questions seen long ago are forgotten. */
function finish(player: LadderPlayer, game: Game, end: GameEnd): LadderPlayer {
  const points = end === "lost" ? 0 : game.points;
  const days = {...player.days};
  if (game.ranked && points) days[game.day] = Math.max(days[game.day] ?? 0, points);
  const today = dayNumber(game.day);
  const recent = <T>(map: Record<string, T>, keep: (key: string, value: T) => boolean) => Object.fromEntries(Object.entries(map).filter(([key, value]) => keep(key, value)));
  return {
    ...player,
    game: {...game, state: "over", end, points},
    days: recent(days, (day) => today - dayNumber(day) < 14),
    seen: recent(player.seen, (_id, day) => today - day < NO_REPEAT_DAYS),
  };
}

/** Time that has passed: a question nobody answered is lost; points held since an earlier day are kept. */
export function settle(player: LadderPlayer, at: number): LadderPlayer {
  const game = player.game;
  if (game?.state === "question" && at > game.askedAt + QUESTION_MS + GRACE_MS) return answered(player, game, -1, null);
  if (game?.state === "choice" && game.day !== dayOf(at)) return finish(player, game, "kept");
  return player;
}

/** mine: position on the screen, -1 for none. next: the question after this one; null after a wrong answer or the last round. */
export function answered(player: LadderPlayer, game: Game, mine: number, next: LadderQuestion | null): LadderPlayer {
  const right = mine >= 0 && game.order[mine] === 0;
  const last: Answered = {round: game.round, question: game.question, order: game.order, mine, right};
  if (!right) return finish(player, {...game, last}, "lost");
  const held: Game = {...game, last, points: pointsAfter(game.round)};
  // With no question left the player cannot be asked to risk anything.
  if (game.round === ROUNDS) return finish(player, held, "top");
  if (!next) return finish(player, held, "kept");
  return {...player, game: {...held, state: "choice", question: next.id, order: [], askedAt: 0}};
}

export const keepPoints = (player: LadderPlayer, game: Game): LadderPlayer => finish(player, game, "kept");
export const riskPoints = (player: LadderPlayer, game: Game, question: LadderQuestion, at: number, random: Random): LadderPlayer =>
  ask(player, {...game, round: game.round + 1}, question, at, random);

const onScreen = (question: LadderQuestion, order: number[]): Text2[] => order.map((choice) => question.choices[choice]);

/** What the player may see: never the next question, and the right answer only of a question that is over. */
export function gameView(game: Game | null, find: (id: string) => LadderQuestion | undefined) {
  if (!game) return null;
  const question = game.question ? find(game.question) : undefined;
  const before = game.last ? find(game.last.question) : undefined;
  return {
    state: game.state, end: game.end, round: game.round, points: game.points, ranked: game.ranked,
    question: game.state === "question" && question ? {subject: SUBJECTS[question.subject], text: question.text, choices: onScreen(question, game.order), endsAt: game.askedAt + QUESTION_MS} : null,
    next: game.state === "choice" && question ? {subject: SUBJECTS[question.subject], points: pointsAfter(game.round + 1)} : null,
    last: game.state !== "question" && game.last && before ? {
      id: before.id, round: game.last.round, text: before.text, choices: onScreen(before, game.last.order), answer: game.last.order.indexOf(0), mine: game.last.mine, right: game.last.right, why: before.why,
    } : null,
  };
}

/** Places with equal points share a place: 1, 2, 2, 4. */
export function places(points: number[]): number[] {
  return points.map((value) => points.findIndex((other) => other === value) + 1);
}

/** At most this many questions in one list: it is one record of the database. */
export const MAX_QUESTIONS = 600;

/** The questions as sent from the spreadsheet; the right answer comes first. */
export function bankFrom(input: unknown): LadderQuestion[] {
  return (Array.isArray(input) ? input : []).slice(0, MAX_QUESTIONS).map((value) => {
    const data = obj(value);
    return {
      id: typeof data.id === "string" ? data.id.trim().slice(0, 20) : "", round: Number(data.round), subject: String(data.subject) as Subject,
      text: text2(data.text, 400), choices: (Array.isArray(data.choices) ? data.choices : []).slice(0, 4).map((choice) => text2(choice, 160)), why: text2(data.why, 600),
    };
  });
}

/** What is wrong with the list of questions; empty when it is ready. */
export function bankProblems(bank: LadderQuestion[]): string[] {
  const problems: string[] = [];
  const texts = new Set<string>();
  const ids = new Set<string>();
  for (const item of bank) {
    const say = (what: string) => problems.push(`${item.id}: ${what}`);
    if (!/^[A-Za-z0-9-]{1,20}$/.test(item.id)) say("the number may have letters, digits and -");
    if (ids.has(item.id)) say("this number is there twice");
    ids.add(item.id);
    if (!Number.isInteger(item.round) || item.round < 1 || item.round > ROUNDS) say(`the round goes from 1 to ${ROUNDS}`);
    if (!Object.keys(SUBJECTS).includes(item.subject)) say("unknown subject");
    if (item.choices.length < 3 || item.choices.length > 4) say("a right answer and two or three wrong ones");
    for (const language of ["en", "fr"] as const) {
      if (!item.text[language] || !item.why[language] || item.choices.some((choice) => !choice[language])) say(`a text is missing (${language})`);
      const words = item.choices.map((choice) => choice[language].toLowerCase());
      if (new Set(words).size !== words.length) say(`two choices are the same (${language})`);
      const key = `${language}|${item.text[language].toLowerCase()}`;
      if (texts.has(key)) say("this question is there twice");
      texts.add(key);
    }
  }
  return problems;
}
