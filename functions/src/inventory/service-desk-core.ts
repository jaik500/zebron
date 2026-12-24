/* eslint-disable max-len */
/**
 * The service desk of Assets & Inventory (ZEB-INV-ARC-001 section 15.9,
 * phase 5), as pure functions (no Firebase), tested in
 * tests/unit/inventory-service-desk.test.ts: response times counted in the
 * organization's opening hours, problems, planned changes and the services
 * people can ask for. The web app keeps a copy of the few it shows
 * (service-desk/service-desk-model.ts; the same test checks that they agree).
 */
import {Data, InventoryError, RANK, cleanDate, cleanNote, cleanNumber, cleanText} from "./inventory-core";
import {Approver, Step, StepRole, STEP_ROLES, canFinish} from "./purchase-core";

// ------------------------------------------------------------ opening hours

/** days: 1 Monday to 7 Sunday; from and to: minutes after midnight, Cameroon time. */
export interface OpeningHours { days: number[]; from: number; to: number }
export const DEFAULT_HOURS: OpeningHours = {days: [1, 2, 3, 4, 5, 6], from: 8 * 60, to: 18 * 60};

const MINUTE = 60_000;
const DAY = 1440;
/** Cameroon is one hour ahead of UTC all year. */
const local = (at: number): number => Math.floor(at / MINUTE) + 60;
/** 1 Monday to 7 Sunday; 1 January 1970 was a Thursday. */
const weekday = (day: number): number => ((day + 3) % 7) + 1;

/** The moment when so many opening minutes have passed. */
export function addOpenMinutes(at: number, minutes: number, hours: OpeningHours): number {
  let [now, left] = [local(at), minutes];
  // Two years of days at most: opening hours are checked, so it ends long before.
  for (let guard = 0; guard < 800; guard++) {
    const day = Math.floor(now / DAY);
    const [from, to] = [day * DAY + hours.from, day * DAY + hours.to];
    if (hours.days.includes(weekday(day)) && now < to) {
      const start = Math.max(now, from);
      if (start + left <= to) return (start + left - 60) * MINUTE;
      left -= to - start;
    }
    now = (day + 1) * DAY;
  }
  return (now - 60) * MINUTE;
}

/** Opening minutes between two moments. */
export function openMinutes(start: number, end: number, hours: OpeningHours): number {
  const [a, b] = [local(start), local(end)];
  let total = 0;
  for (let day = Math.floor(a / DAY), guard = 0; day * DAY < b && guard < 1500; day++, guard++) {
    if (!hours.days.includes(weekday(day))) continue;
    total += Math.max(0, Math.min(b, day * DAY + hours.to) - Math.max(a, day * DAY + hours.from));
  }
  return total;
}

// ------------------------------------------------------------ response times

export const PRIORITIES = ["urgent", "high", "normal", "low"] as const;
export type Priority = (typeof PRIORITIES)[number];
/** Opening hours until the first answer, and until it is solved. */
export interface Target { answer: number; solve: number }
export type Targets = Record<Priority, Target>;
export const DEFAULT_TARGETS: Targets = {urgent: {answer: 1, solve: 8}, high: {answer: 4, solve: 20}, normal: {answer: 10, solve: 50}, low: {answer: 20, solve: 100}};
export const MAX_SERVICE_TARGETS = 30;

/** Who approves a planned change, by how much it affects. "none": no approval. */
export type ChangeApprover = StepRole | "none";
export interface ChangeRules { nothing: ChangeApprover; some: ChangeApprover; many: ChangeApprover; manyFrom: number }
export const DEFAULT_CHANGE_RULES: ChangeRules = {nothing: "manager", some: "admin", many: "owner", manyFrom: 20};

export interface DeskSettings {
  /** Response times are measured only once an administrator switched them on. */
  on: boolean;
  hours: OpeningHours;
  targets: Targets;
  /** Services with their own times, by the service's item ID. */
  services: Record<string, {name: string; targets: Targets}>;
  changes: ChangeRules;
}

const refuse = (id: string, template: string, params?: Record<string, string | number>) => new InventoryError(id, template, "invalid-argument", params);

function checkTargets(input: unknown): Targets {
  const data = (input ?? {}) as Record<string, Data | undefined>;
  return Object.fromEntries(PRIORITIES.map((priority) => {
    const answer = cleanNumber(data[priority]?.answer, "Hours", 0.25, 1000) ?? DEFAULT_TARGETS[priority].answer;
    const solve = cleanNumber(data[priority]?.solve, "Hours", 0.25, 2000) ?? DEFAULT_TARGETS[priority].solve;
    if (solve < answer) throw refuse("ZINV-SVC-001", "The time to solve cannot be shorter than the time to answer.");
    return [priority, {answer, solve}];
  })) as Targets;
}

/** The settings as the Rules page sends them; services keep the name the server knows. */
export function checkDesk(input: unknown, names: Map<string, string>): DeskSettings {
  const data = (input ?? {}) as Data;
  const hours = (data.hours ?? {}) as Data;
  const days = [...new Set((Array.isArray(hours.days) ? hours.days : []).map(Number))].filter((day) => Number.isInteger(day) && day >= 1 && day <= 7).sort();
  const [from, to] = [Number(hours.from), Number(hours.to)];
  if (!days.length) throw refuse("ZINV-SVC-001", "Choose at least one day when you answer.");
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to > DAY || to - from < 60) throw refuse("ZINV-SVC-001", "The closing time must be at least one hour after the opening time.");
  const own = Object.entries((data.services ?? {}) as Record<string, Data>).filter(([ciId]) => names.has(ciId));
  if (own.length > MAX_SERVICE_TARGETS) throw refuse("ZINV-SVC-001", "At most {max} services can have their own times.", {max: MAX_SERVICE_TARGETS});
  return {
    on: data.on === true, hours: {days, from, to}, targets: checkTargets(data.targets),
    services: Object.fromEntries(own.map(([ciId, value]) => [ciId, {name: names.get(ciId) as string, targets: checkTargets(value?.targets)}])),
    changes: checkChangeRules(data.changes),
  };
}

function checkChangeRules(input: unknown): ChangeRules {
  const data = (input ?? {}) as Data;
  const who = (value: unknown, usual: ChangeApprover): ChangeApprover => (value === "none" || STEP_ROLES.includes(value as never) ? value as ChangeApprover : usual);
  return {
    nothing: who(data.nothing, DEFAULT_CHANGE_RULES.nothing), some: who(data.some, DEFAULT_CHANGE_RULES.some), many: who(data.many, DEFAULT_CHANGE_RULES.many),
    manyFrom: Math.round(cleanNumber(data.manyFrom, "Number of items", 2, 300) ?? DEFAULT_CHANGE_RULES.manyFrom),
  };
}

/** What was saved, with the standard answers for what was not. */
export function deskOf(saved: Data | undefined): DeskSettings {
  const data = saved ?? {};
  return {
    on: data.on === true, hours: (data.hours as OpeningHours | undefined) ?? DEFAULT_HOURS, targets: {...DEFAULT_TARGETS, ...(data.targets as Targets | undefined)},
    services: (data.services as DeskSettings["services"] | undefined) ?? {}, changes: {...DEFAULT_CHANGE_RULES, ...(data.changes as ChangeRules | undefined)},
  };
}

/** What the clock knows of a ticket. Moments are milliseconds. */
export interface TicketNow {
  status: string; priority: string; createdAt: number;
  /** The first answer to the person, when there is one. */
  answeredAt: number | null;
  solvedAt: number | null;
  /** The services linked to the ticket. */
  serviceIds: string[];
}

export interface TicketClock {
  priority: Priority; serviceId: string; serviceName: string;
  createdAt: number; answeredAt: number | null; solvedAt: number | null;
  /** Waiting for the person who asked: that time does not count. */
  waitingSince: number | null; waited: number;
  answerDue: number; solveDue: number;
  answerLate: boolean; solveLate: boolean;
  /** The next moment something becomes late; null when nothing can. */
  nextDue: number | null;
}

/**
 * The clock of a ticket after a change. `before` keeps the first answer and
 * the time spent waiting; a ticket opened again runs on from where it was.
 */
export function runClock(before: TicketClock | null, ticket: TicketNow, desk: DeskSettings, now: number): TicketClock {
  const priority = PRIORITIES.find((item) => item === ticket.priority) ?? "normal";
  // Several services on one ticket: the one that must be solved first counts.
  const own = ticket.serviceIds.filter((ciId) => desk.services[ciId]).sort((a, b) => desk.services[a].targets[priority].solve - desk.services[b].targets[priority].solve)[0] ?? "";
  const target = (own ? desk.services[own].targets : desk.targets)[priority];
  const solved = ticket.status === "resolved" || ticket.status === "closed";
  // Solved, then opened again: the time in between is not held against anyone.
  const paused = before?.waitingSince ?? (before?.solvedAt && !solved ? before.solvedAt : null);
  const waiting = ticket.status === "waiting_on_requester";
  const waited = (before?.waited ?? 0) + (paused !== null && !waiting ? openMinutes(paused, now, desk.hours) : 0);
  const solvedAt = solved ? before?.solvedAt ?? ticket.solvedAt ?? now : null;
  const answeredAt = before?.answeredAt ?? ticket.answeredAt ?? solvedAt;
  const answerDue = addOpenMinutes(ticket.createdAt, target.answer * 60, desk.hours);
  const solveDue = addOpenMinutes(ticket.createdAt, target.solve * 60 + waited, desk.hours);
  return {
    priority, serviceId: own, serviceName: own ? desk.services[own].name : "", createdAt: ticket.createdAt, answeredAt, solvedAt,
    waitingSince: waiting ? before?.waitingSince ?? now : null, waited, answerDue, solveDue,
    answerLate: (answeredAt ?? now) > answerDue, solveLate: !waiting && (solvedAt ?? now) > solveDue,
    nextDue: solved || waiting ? null : answeredAt === null ? Math.min(answerDue, solveDue) : solveDue,
  };
}

// ------------------------------------------------------------ problems

export const PROBLEM_STATUSES = ["open", "known", "solved"] as const;
export type ProblemStatus = (typeof PROBLEM_STATUSES)[number];
export const MAX_PROBLEM_TICKETS = 50;

export interface ProblemFields { title: string; description: string; status: ProblemStatus; cause: string; workaround: string; solution: string }

export function checkProblem(input: unknown): ProblemFields {
  const data = (input ?? {}) as Data;
  const title = cleanText(data.title, 120);
  if (title.length < 3) throw refuse("ZINV-PRB-001", "Say in a few words what keeps happening.");
  const status = PROBLEM_STATUSES.find((item) => item === data.status) ?? "open";
  const [cause, solution] = [cleanNote(data.cause, 1000), cleanNote(data.solution, 1000)];
  if (status === "known" && !cause) throw refuse("ZINV-PRB-001", "Write the cause you found.");
  if (status === "solved" && !solution) throw refuse("ZINV-PRB-001", "Write how it was solved, for the next time.");
  return {title, description: cleanNote(data.description, 1000), status, cause, workaround: cleanNote(data.workaround, 1000), solution};
}

// ------------------------------------------------------------ planned changes

export const CHANGE_STATUSES = ["draft", "submitted", "changes_requested", "approved", "started", "done", "undone", "rejected", "cancelled"] as const;
export type ChangeStatus = (typeof CHANGE_STATUSES)[number];
/** Each item has a picture before and after. */
export const MAX_CHANGE_ITEMS = 5;

export interface ChangeFields { title: string; reason: string; plan: string; fallback: string; startAt: number; endAt: number }

const moment = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? Math.round(value) : 0);

export function checkChange(input: unknown, submit: boolean, now: number): ChangeFields {
  const data = (input ?? {}) as Data;
  const fields = {title: cleanText(data.title, 120), reason: cleanNote(data.reason, 1000), plan: cleanNote(data.plan, 2000), fallback: cleanNote(data.fallback, 1000), startAt: moment(data.startAt), endAt: moment(data.endAt)};
  if (fields.title.length < 3) throw refuse("ZINV-CHG-001", "Say in a few words what will change.");
  if (fields.endAt && fields.endAt <= fields.startAt) throw refuse("ZINV-CHG-001", "The end must be after the start.");
  if (!submit) return fields;
  if (!fields.startAt || !fields.endAt) throw refuse("ZINV-CHG-001", "Choose the day and time of the start and of the end.");
  if (fields.startAt < now - 60 * MINUTE) throw refuse("ZINV-CHG-001", "The start is in the past. Choose another day or time.");
  if (!fields.plan) throw refuse("ZINV-CHG-001", "Write what will be done.");
  if (!fields.fallback) throw refuse("ZINV-CHG-001", "Write what you do if it goes wrong.");
  return fields;
}

/** The approval step of a change that affects so many others, or null when none is needed. */
export function changeStep(rules: ChangeRules, affected: number): Step | null {
  const role = affected === 0 ? rules.nothing : affected >= rules.manyFrom ? rules.many : rules.some;
  return role === "none" ? null : {role, people: [], all: false};
}

/**
 * Whether the change waits for someone. An owner whom nobody else could
 * approve for goes ahead alone; anyone else must have somebody who can say yes.
 */
export function needsApproval(step: Step | null, requester: {uid: string; rank: number}, people: Approver[]): boolean {
  if (!step) return false;
  if (canFinish({requesterUid: requester.uid, totalBase: 0, storeId: ""}, [step], people, {})) return true;
  if (requester.rank >= RANK.owner) return false;
  throw new InventoryError("ZINV-CHG-003", "Nobody else can approve this change. An administrator changes who approves under Rules, Help desk.");
}

// ------------------------------------------------------------ services people can ask for

export const MAX_QUESTIONS = 5;
export const MAX_OFFERS = 100;

export interface OfferFields { name: string; description: string; cost: number; approval: boolean; questions: string[]; days: number | null; active: boolean }

export function checkOffer(input: unknown): OfferFields {
  const data = (input ?? {}) as Data;
  const name = cleanText(data.name, 80);
  if (name.length < 3) throw refuse("ZINV-SVC-002", "Give the service a name.");
  const questions = (Array.isArray(data.questions) ? data.questions : []).map((item) => cleanText(item, 120)).filter(Boolean);
  if (questions.length > MAX_QUESTIONS) throw refuse("ZINV-SVC-002", "Ask at most {max} questions.", {max: MAX_QUESTIONS});
  const days = cleanNumber(data.days, "Usual days", 0, 365);
  return {
    name, questions, description: cleanNote(data.description, 500), cost: cleanNumber(data.cost, "Cost", 0, 1e12) ?? 0, approval: data.approval !== false,
    days: days === null ? null : Math.round(days), active: data.active !== false,
  };
}

export interface Answer { question: string; answer: string }

/** Every question of the service is answered. */
export function checkAnswers(questions: string[], input: unknown): Answer[] {
  const given = Array.isArray(input) ? input : [];
  return questions.map((question, index) => {
    const answer = cleanNote(given[index], 500);
    if (!answer) throw refuse("ZINV-SVC-003", "Answer the question “{question}”.", {question});
    return {question, answer};
  });
}

export const checkNeededBy = (value: unknown): string => cleanDate(value, "Needed by");
