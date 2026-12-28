/* eslint-disable max-len, require-jsdoc */
/**
 * My work (ZEB-PLT-ARC-009, phase 1): what a task and a team are, dates, and
 * who may do what. No Firebase here: tests/unit/work-core.test.ts.
 */
import type {FunctionsErrorCode} from "firebase-functions/v2/https";

export type Data = Record<string, unknown>;
export type State = "todo" | "doing" | "blocked" | "done" | "cancelled";
export type Repeat = "none" | "day" | "week" | "month";
export interface Person {uid: string; name: string}
export interface Comment {uid: string; name: string; text: string; at: number}

export interface Task {
  title: string;
  note: string;
  assigneeUid: string;
  assigneeName: string;
  byUid: string;
  byName: string;
  /** Written down by the person for themselves: nobody else sees it. False for good once it was handed on. */
  own: boolean;
  /** YYYY-MM-DD in the organization's time zone, or "" (no day). */
  due: string;
  high: boolean;
  repeat: Repeat;
  /** The day of the month it repeats on: 31 stays 31 after a short month. */
  repeatDay: number;
  state: State;
  /** Why it is blocked. */
  reason: string;
  comments: Comment[];
  open: boolean;
  /** The day it was done or cancelled, or "". */
  closedOn: string;
  createdAt: number;
  updatedAt: number;
  /** Goes up with each change: an old screen cannot overwrite a newer one. */
  revision: number;
}

export interface Team {id: string; name: string; leadUid: string; leadName: string; members: Person[]}

export const LIMITS = {title: 140, note: 2000, reason: 300, comment: 500, comments: 50, openTasks: 200, teams: 20, members: 30, teamName: 60} as const;
export const RANK = {member: 1, staff: 2, manager: 3} as const;
export const HOME_TIME_ZONE = "Africa/Douala";
const DAY_MS = 86_400_000;
const REPEATS: readonly Repeat[] = ["none", "day", "week", "month"];

/** A refusal with its error ID (ZEB-PLT-ERR-001); the template is translated in the browser. */
export class WorkError extends Error {
  constructor(readonly id: string, readonly template: string, readonly code: FunctionsErrorCode = "invalid-argument", readonly params: Record<string, string | number> = {}) {
    super(template.replace(/\{(\w+)\}/g, (whole, key) => String(params[key] ?? whole)));
  }
}

// ------------------------------------------------------------ dates

export function dayIn(timeZone: unknown, at = Date.now()): string {
  const format = (zone: string) => new Intl.DateTimeFormat("en-CA", {timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit"}).format(at);
  try {
    return format(typeof timeZone === "string" && timeZone ? timeZone : HOME_TIME_ZONE);
  } catch {
    return format(HOME_TIME_ZONE);
  }
}

export const addDays = (day: string, days: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** The same day next month, or the month's last day when it is shorter. */
function nextMonth(day: string, wanted: number): string {
  const [year, month] = day.split("-").map(Number);
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(wanted, last))).toISOString().slice(0, 10);
}

/** The next day of a repeating task: after `due`, and never in the past. */
export function nextDue(due: string, repeat: Repeat, repeatDay: number, today: string): string {
  if (repeat === "day") return addDays(due, 1) < today ? today : addDays(due, 1);
  let next = due;
  do next = repeat === "week" ? addDays(next, 7) : nextMonth(next, repeatDay); while (next < today);
  return next;
}

// ------------------------------------------------------------ reading what was sent

const text = (value: unknown, max: number): string => (typeof value === "string" ? value.trim().slice(0, max) : "");
const fields = (value: unknown): Data => (value && typeof value === "object" ? value : {}) as Data;

function readDay(value: unknown, today: string): string {
  if (value === "" || value === undefined || value === null) return "";
  const day = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
  const time = Date.parse(`${day}T00:00:00Z`);
  if (!day || Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== day || day > addDays(today, 3 * 366)) {
    throw new WorkError("ZPLT-WRK-004", "Choose a day within the next three years.");
  }
  return day;
}

export type TaskInput = Pick<Task, "title" | "note" | "due" | "high" | "repeat" | "repeatDay">;

/** What the form sends. A day already past is accepted only when it was there before. */
export function readTask(value: unknown, today: string, before?: Task): TaskInput {
  const input = fields(value);
  const title = text(input.title, LIMITS.title);
  if (title.length < 2) throw new WorkError("ZPLT-WRK-003", "Say in a few words what has to be done.");
  const due = readDay(input.due, today);
  if (due && due < today && due !== before?.due) throw new WorkError("ZPLT-WRK-005", "This day has already passed. Choose today or later.");
  const repeat = REPEATS.find((item) => item === input.repeat) ?? "none";
  if (repeat !== "none" && !due) throw new WorkError("ZPLT-WRK-006", "A task that repeats needs a first day.");
  const kept = before && before.due === due && before.repeat === repeat;
  return {title, note: text(input.note, LIMITS.note), due, high: input.high === true, repeat, repeatDay: repeat !== "month" ? 0 : kept ? before.repeatDay : Number(due.slice(8))};
}

export function newTask(input: TaskInput, assignee: Person, by: Person, now: number): Task {
  return {
    ...input, assigneeUid: assignee.uid, assigneeName: assignee.name, byUid: by.uid, byName: by.name, own: assignee.uid === by.uid,
    state: "todo", reason: "", comments: [], open: true, closedOn: "", createdAt: now, updatedAt: now, revision: 1,
  };
}

/** The task that follows a repeating one when it is done, or null. */
export function followUp(task: Task, today: string, now: number): Task | null {
  if (task.repeat === "none" || !task.due) return null;
  const {title, note, high, repeat, repeatDay} = task;
  return newTask(
    {title, note, high, repeat, repeatDay, due: nextDue(task.due, repeat, repeatDay, today)},
    {uid: task.assigneeUid, name: task.assigneeName}, {uid: task.byUid, name: task.byName}, now,
  );
}

/** Moves a task to another state. A done task is opened again by moving it back. */
export function moveTask(task: Task, state: unknown, reason: unknown, today: string): void {
  if (state !== "todo" && state !== "doing" && state !== "blocked" && state !== "done") throw new WorkError("ZPLT-WRK-007", "Choose what happened with this task.");
  if (task.state === "cancelled") throw new WorkError("ZPLT-WRK-008", "This task was cancelled.", "failed-precondition");
  const why = text(reason, LIMITS.reason);
  if (state === "blocked" && !why) throw new WorkError("ZPLT-WRK-009", "Say what stops you, so somebody can help.");
  task.state = state;
  task.reason = state === "blocked" ? why : "";
  task.open = state !== "done";
  task.closedOn = task.open ? "" : today;
}

export function addComment(task: Task, person: Person, value: unknown, now: number): void {
  const words = text(value, LIMITS.comment);
  if (!words) throw new WorkError("ZPLT-WRK-010", "Write something first.");
  if (task.comments.length >= LIMITS.comments) throw new WorkError("ZPLT-WRK-011", "This task has {max} comments already. Talk to each other, or start a new task.", "failed-precondition", {max: LIMITS.comments});
  task.comments.push({uid: person.uid, name: person.name, text: words, at: now});
}

// ------------------------------------------------------------ teams and rights

export function readTeam(value: unknown, people: readonly Person[]): Omit<Team, "id"> {
  const input = fields(value);
  const name = text(input.name, LIMITS.teamName);
  if (name.length < 2) throw new WorkError("ZPLT-WRK-012", "Give the team a name.");
  const known = new Map(people.map((person) => [person.uid, person]));
  const lead = known.get(String(input.leadUid ?? ""));
  if (!lead) throw new WorkError("ZPLT-WRK-013", "Choose who leads the team. Only people with the Staff role or higher can.");
  const uids = [...new Set((Array.isArray(input.memberUids) ? input.memberUids : []).map(String))].filter((uid) => uid !== lead.uid);
  if (uids.length > LIMITS.members) throw new WorkError("ZPLT-WRK-014", "A team has at most {max} people besides its lead.", "invalid-argument", {max: LIMITS.members});
  const members = uids.flatMap((uid) => known.get(uid) ?? []);
  if (members.length !== uids.length) throw new WorkError("ZPLT-WRK-015", "Somebody on the list no longer has the Staff role. Reload the page.", "failed-precondition");
  return {name, leadUid: lead.uid, leadName: lead.name, members};
}

export interface Who {
  uid: string;
  rank: number;
  /** The people in the teams this person leads. */
  led: ReadonlySet<string>;
}
export const isManager = (who: Who): boolean => who.rank >= RANK.manager;

export const mayGiveTo = (who: Who, uid: string): boolean => uid === who.uid || isManager(who) || who.led.has(uid);

/** Change the text, the day or the person, or cancel: the one who gave it, the lead, managers. A person's own task: only that person. */
export const mayManage = (who: Who, task: Task): boolean =>
  task.byUid === who.uid || (!task.own && (isManager(who) || (who.led.has(task.assigneeUid) && task.assigneeUid !== who.uid)));

export const maySee = (who: Who, task: Task): boolean => task.assigneeUid === who.uid || mayManage(who, task);
