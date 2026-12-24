/**
 * The help desk (ZEB-INV-ARC-001 section 15.9, phase 5): what the pages show,
 * as pure data and functions. The lists and standard answers are copies of
 * functions/src/inventory/service-desk-core.ts;
 * tests/unit/inventory-service-desk.test.ts checks that they agree.
 */

export const PRIORITIES = ['urgent', 'high', 'normal', 'low'] as const;
export type Priority = (typeof PRIORITIES)[number];
export interface Target {
  answer: number;
  solve: number;
}
export type Targets = Record<Priority, Target>;
export interface OpeningHours {
  days: number[];
  from: number;
  to: number;
}
export type ChangeApprover = 'none' | 'manager' | 'admin' | 'owner';
export interface ChangeRules {
  nothing: ChangeApprover;
  some: ChangeApprover;
  many: ChangeApprover;
  manyFrom: number;
}
export interface DeskSettings {
  on: boolean;
  hours: OpeningHours;
  targets: Targets;
  services: Record<string, { name: string; targets: Targets }>;
  changes: ChangeRules;
}

export const DEFAULT_HOURS: OpeningHours = { days: [1, 2, 3, 4, 5, 6], from: 480, to: 1080 };
export const DEFAULT_TARGETS: Targets = { urgent: { answer: 1, solve: 8 }, high: { answer: 4, solve: 20 }, normal: { answer: 10, solve: 50 }, low: { answer: 20, solve: 100 } };
export const DEFAULT_CHANGE_RULES: ChangeRules = { nothing: 'manager', some: 'admin', many: 'owner', manyFrom: 20 };
export const MAX_SERVICE_TARGETS = 30;
export const MAX_PROBLEM_TICKETS = 50;
export const MAX_CHANGE_ITEMS = 5;
export const MAX_QUESTIONS = 5;

export const deskOf = (saved: Partial<DeskSettings> | undefined): DeskSettings => ({
  on: saved?.on === true,
  hours: saved?.hours ?? DEFAULT_HOURS,
  targets: { ...DEFAULT_TARGETS, ...saved?.targets },
  services: saved?.services ?? {},
  changes: { ...DEFAULT_CHANGE_RULES, ...saved?.changes },
});

/** The clock of a ticket the organization answers itself. Moments are milliseconds. */
export interface TicketTime {
  id: string;
  number: string;
  subject: string;
  status: string;
  priority: Priority;
  serviceName: string;
  createdAt: number;
  answeredAt: number | null;
  solvedAt: number | null;
  answerDue: number;
  solveDue: number;
  nextDue: number | null;
}

export interface TimesSummary {
  tickets: number;
  /** Percent in time, of those answered (or solved), or already too late; null before the first. */
  answered: number | null;
  solved: number | null;
}

/** What part of the tickets was answered and solved in time. A ticket passed on to Zebron does not count. */
export function summarize(times: TicketTime[], now: number): TimesSummary {
  const own = times.filter((item) => item.status !== 'escalated');
  const share = (done: (item: TicketTime) => number | null, due: (item: TicketTime) => number): number | null => {
    // Waiting for the person who asked: nothing is late, and nothing is decided yet.
    const known = own.filter((item) => done(item) !== null || (item.nextDue !== null && due(item) < now));
    return known.length ? Math.round((known.filter((item) => done(item) !== null && done(item)! <= due(item)).length / known.length) * 100) : null;
  };
  return { tickets: own.length, answered: share((item) => item.answeredAt, (item) => item.answerDue), solved: share((item) => item.solvedAt, (item) => item.solveDue) };
}

/** What is late on this ticket: the first answer, or the solution. */
export const lateFor = (item: TicketTime): string => (item.answeredAt === null ? 'No answer yet' : 'Not solved yet');

/** "08:30" for a time field, and back. */
export const clockText = (minutes: number): string => (minutes >= 1440 ? '23:59' : `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
export const clockMinutes = (text: string): number => {
  const [hours, minutes] = text.split(':').map(Number);
  // The end of the day cannot be typed as 24:00.
  return text === '23:59' ? 1440 : hours * 60 + (minutes || 0);
};

// ------------------------------------------------------------ problems

export const PROBLEM_STATUSES = ['open', 'known', 'solved'] as const;
export type ProblemStatus = (typeof PROBLEM_STATUSES)[number];
export interface Problem {
  id: string;
  number: string;
  title: string;
  description: string;
  status: ProblemStatus;
  ciId: string;
  ciName: string;
  cause: string;
  workaround: string;
  solution: string;
  tickets: { id: string; number: string; subject: string }[];
  createdByName: string;
  createdAt: number | null;
}

// ------------------------------------------------------------ planned changes

export const CHANGE_STATUSES = ['draft', 'submitted', 'changes_requested', 'approved', 'started', 'done', 'undone', 'rejected', 'cancelled'] as const;
export type ChangeStatus = (typeof CHANGE_STATUSES)[number];
export interface AffectedSummary {
  count: number;
  people: number;
  capped: boolean;
  items: { id: string; name: string; class: string; level: number }[];
}
export interface PlannedChange {
  id: string;
  number: string;
  title: string;
  reason: string;
  plan: string;
  fallback: string;
  startAt: number;
  endAt: number;
  items: { id: string; name: string }[];
  status: ChangeStatus;
  requesterUid: string;
  requesterName: string;
  round: number;
  step: { role: Exclude<ChangeApprover, 'none'> } | null;
  /** Went ahead without the approval the rules ask for: the owner is the only one who could give it. */
  alone?: boolean;
  waitingFor: string[];
  decisions: { decision: 'approve' | 'change' | 'reject'; note: string; byName: string; at: number }[];
  affected: AffectedSummary | null;
  pictures: { ciId: string; before?: string; after?: string }[];
  startedAt?: number;
  startedByName?: string;
  finishedAt?: number;
  finishedByName?: string;
  result?: string;
  createdAt: number | null;
}

// ------------------------------------------------------------ services people can ask for

export interface ServiceOffer {
  id: string;
  name: string;
  description: string;
  cost: number;
  approval: boolean;
  questions: string[];
  days: number | null;
  doer: { uid: string; name: string } | null;
  ciId: string;
  ciName: string;
  active: boolean;
}

// ------------------------------------------------------------ words

const WAITING = 'bg-amber-100 text-amber-800';
const GOOD = 'bg-emerald-100 text-emerald-800';
const QUIET = 'bg-slate-100 text-slate-700';

export const PRIORITY_LABELS: Record<Priority, string> = { urgent: 'Urgent', high: 'High', normal: 'Normal', low: 'Low' };
export const DAY_LABELS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export const PROBLEM_LABELS: Record<ProblemStatus, string> = { open: 'Being looked into', known: 'Cause known', solved: 'Solved' };
export const PROBLEM_PILLS: Record<ProblemStatus, string> = { open: WAITING, known: 'bg-sky-100 text-sky-800', solved: GOOD };
export const CHANGE_LABELS: Record<ChangeStatus, string> = {
  draft: 'Draft',
  submitted: 'Waiting for approval',
  changes_requested: 'To change',
  approved: 'Approved, not started',
  started: 'In progress',
  done: 'Finished',
  undone: 'Undone, as before',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};
export const CHANGE_PILLS: Record<ChangeStatus, string> = {
  draft: QUIET,
  submitted: WAITING,
  changes_requested: WAITING,
  approved: GOOD,
  started: 'bg-sky-100 text-sky-800',
  done: GOOD,
  undone: QUIET,
  rejected: 'bg-red-100 text-red-800',
  cancelled: QUIET,
};
export const APPROVER_LABELS: Record<ChangeApprover, string> = {
  none: 'No approval',
  manager: 'A manager, administrator or owner',
  admin: 'An administrator or owner',
  owner: 'An owner',
};
export const CHANGE_DECISIONS: Record<'approve' | 'change' | 'reject', string> = { approve: 'Approved', change: 'Sent back', reject: 'Rejected' };

/** A moment for a datetime-local field, in the time of this device; and back (0: not chosen). */
export function momentText(at: number): string {
  if (!at) return '';
  const date = new Date(at);
  return new Date(at - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
/** Whether starting now is well before the planned time (more than an hour): the page asks first. */
export const startsEarly = (startAt: number, now: number): boolean => startAt - now > 60 * 60_000;
export const readMoment = (text: string): number => (text ? new Date(text).getTime() || 0 : 0);
