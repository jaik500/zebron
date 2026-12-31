/** My work (ZEB-PLT-ARC-009), as workAction sends it (functions/src/work.ts, work-core.ts). Pure functions: tests/unit/work-model.test.ts. */

export type TaskState = 'todo' | 'doing' | 'blocked' | 'done' | 'cancelled';
export type Repeat = 'none' | 'day' | 'week' | 'month';
export interface Person { uid: string; name: string }

export interface Task {
  id: string;
  title: string;
  note: string;
  assigneeUid: string;
  assigneeName: string;
  byUid: string;
  byName: string;
  own: boolean;
  due: string;
  high: boolean;
  repeat: Repeat;
  state: TaskState;
  reason: string;
  comments: { uid: string; name: string; text: string; at: number }[];
  open: boolean;
  closedOn: string;
  revision: number;
  /** My team: the person is no longer staff. */
  left?: boolean;
}

/** What waits in another application, and is finished there. */
export interface Line { kind: 'course' | 'step' | 'approval' | 'service' | 'support' | 'appointment'; id: string; title: string; detail: string; due: string; link: string }

export interface Team { id: string; name: string; leadUid: string; leadName: string; members: Person[] }

export interface WorkPage {
  today: string;
  uid: string;
  manager: boolean;
  lead: boolean;
  missing: string[];
  tasks: Task[];
  lines: Line[];
  me: {
    name: string;
    job: { title: string; type: string; startDate: number; manager: string; contract: boolean; steps: number; stepsDone: number } | null;
    teams: { name: string; leadName: string }[];
  };
}

export interface TeamPage { today: string; manager: boolean; people: Person[]; teams: Team[]; tasks: Task[] }

export const LINE_KINDS: Record<Line['kind'], { label: string; icon: string }> = {
  course: { label: 'Course', icon: 'school' },
  step: { label: 'Onboarding step', icon: 'checklist' },
  approval: { label: 'Waits for your approval', icon: 'approval' },
  service: { label: 'Service to provide', icon: 'handyman' },
  support: { label: 'Support request', icon: 'confirmation_number' },
  appointment: { label: 'Appointment', icon: 'event' },
};
export const REPEATS: Record<Repeat, string> = { none: 'Does not repeat', day: 'Every day', week: 'Every week', month: 'Every month' };
export const MISSING: Record<string, string> = { employment: 'My employment', courses: 'Courses', inventory: 'Assets and inventory', support: 'Support requests', appointments: 'Appointments' };

export type Entry = { key: string; due: string; task: Task; line?: undefined } | { key: string; due: string; line: Line; task?: undefined };
export interface Group { id: 'late' | 'today' | 'waiting' | 'soon' | 'later' | 'someday' | 'closed'; label: string; entries: Entry[] }

const addDays = (day: string, days: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
export const isLate = (task: Pick<Task, 'open' | 'due'>, today: string): boolean => task.open && !!task.due && task.due < today;

/** Today's page: what is late, today, waiting without a day, in the next 7 days, later, and just finished. Empty groups are left out. */
export function groupsOf(tasks: readonly Task[], lines: readonly Line[], today: string): Group[] {
  const groups: Group[] = [
    { id: 'late', label: 'Late', entries: [] },
    { id: 'today', label: 'Today', entries: [] },
    { id: 'waiting', label: 'Waits for you', entries: [] },
    { id: 'soon', label: 'Next 7 days', entries: [] },
    { id: 'later', label: 'Later', entries: [] },
    { id: 'someday', label: 'Without a day', entries: [] },
    { id: 'closed', label: 'Finished in the last 7 days', entries: [] },
  ];
  const put = (id: Group['id'], entry: Entry) => groups.find((group) => group.id === id)!.entries.push(entry);
  const week = addDays(today, 7);
  const place = (due: string): Group['id'] => (due < today ? 'late' : due === today ? 'today' : due <= week ? 'soon' : 'later');
  for (const task of tasks) put(!task.open ? 'closed' : task.due ? place(task.due) : 'someday', { key: `task_${task.id}`, due: task.due, task });
  for (const line of lines) put(line.due ? place(line.due) : 'waiting', { key: `${line.kind}_${line.id}`, due: line.due, line });
  const title = (entry: Entry) => entry.task?.title ?? entry.line!.title;
  for (const group of groups) {
    if (group.id === 'closed') group.entries.sort((a, b) => b.task!.closedOn.localeCompare(a.task!.closedOn) || title(a).localeCompare(title(b)));
    else group.entries.sort((a, b) => a.due.localeCompare(b.due) || Number(b.task?.high ?? false) - Number(a.task?.high ?? false) || title(a).localeCompare(title(b)));
  }
  return groups.filter((group) => group.entries.length);
}

export interface Row extends Person { open: number; late: number; blocked: number }

/** My team: one row a person, those who need help first. */
export function rowsOf(page: TeamPage): Row[] {
  const count = (uid: string, test: (task: Task) => boolean) => page.tasks.filter((task) => task.assigneeUid === uid && test(task)).length;
  return page.people
    .map((person) => ({ ...person, open: count(person.uid, () => true), late: count(person.uid, (task) => isLate(task, page.today)), blocked: count(person.uid, (task) => task.state === 'blocked') }))
    .sort((a, b) => b.blocked - a.blocked || b.late - a.late || a.name.localeCompare(b.name));
}

/** The tasks of My team in order: late first, then by day; without a day last. */
export const inOrder = (tasks: readonly Task[]): Task[] =>
  [...tasks].sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || Number(b.high) - Number(a.high) || a.title.localeCompare(b.title));

/** The list after a change: the new version in place of the old one, and a task that repeats added. */
export function withTask(tasks: readonly Task[], changed: Task, next?: Task | null): Task[] {
  const list = tasks.some((task) => task.id === changed.id) ? tasks.map((task) => (task.id === changed.id ? { ...task, ...changed } : task)) : [...tasks, changed];
  return next ? [...list, next] : list;
}

/** "Mon 28 Dec": a day as people say it, without shifting it to another time zone. */
export function dayText(day: string, language: string, today = ''): string {
  if (!day) return '';
  const year = day.slice(0, 4) !== today.slice(0, 4) ? ({ year: 'numeric' } as const) : {};
  return new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', ...year }).format(Date.parse(`${day}T00:00:00Z`));
}

/** Names a new task before it is sent, so that trying again makes one task. */
export function newRequestId(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
