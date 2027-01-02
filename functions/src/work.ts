/* eslint-disable max-len, require-jsdoc */
/**
 * My work (ZEB-PLT-ARC-009, phase 1): tasks, teams, and one list of what a
 * person has to do in an organization.
 *
 *   organizations/{id}/workTasks/{id}   tasks (no rule: read and written here only)
 *   organizations/{id}/workTeams/{id}   teams and who leads them (no rule)
 *
 * Staff and above. The list "Today" is put together when it is opened, from
 * the tasks and from the applications that keep the work themselves:
 * courses, onboarding steps, support requests, appointments, Assets & Inventory. Nothing
 * is copied, so nothing can be out of date.
 */
import "./firebase-admin";

import {DocumentReference, FieldValue, QuerySnapshot, Timestamp, getFirestore} from "firebase-admin/firestore";
import {logger} from "firebase-functions";
import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";

import {staffIdsOf} from "./appointments/staff-reminders";
import {isDemoLink, isDemoOrganization} from "./demo/demo-core";
import type {ChecklistItem} from "./employees-core";
import {myEmployment} from "./employees-onboarding";
import {inventoryHome} from "./inventory/inventory-store";
import {courseAssignmentDone} from "./learner-notifications";
import {ORGANIZATION_ROLE_RANK, OrganizationCaller, loadOrganizationCaller, recordOrganizationEvent} from "./organization-caller";
import {
  Data, HOME_TIME_ZONE, LIMITS, Person, RANK, Task, Team, Who, WorkError, addComment, addDays, dayIn, followUp, isManager, mayGiveTo, mayManage, maySee, moveTask, newTask,
  readTask, readTeam,
} from "./work-core";

const REGION = "us-central1";
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const DAY_MS = 86_400_000;
/** Closed tasks are deleted after a year (time to live on expireAt). */
const KEEP_CLOSED_DAYS = 365;
const STAFF_ROLES = Object.keys(ORGANIZATION_ROLE_RANK).filter((role) => ORGANIZATION_ROLE_RANK[role] >= RANK.staff);

interface Context {
  organizationId: string;
  organization: DocumentReference;
  caller: OrganizationCaller;
  /** The caller, as named on tasks. */
  me: Person;
  who: Who;
  teams: Team[];
  timeZone: unknown;
  today: string;
  french: boolean;
  /** The invented people of a demo (demo/demo-work.ts), who are no members. */
  invented: Person[];
}
type SavedTask = Task & {id: string};
/** One line of Today that another application keeps. */
interface Line {
  kind: "course" | "step" | "approval" | "service" | "support" | "appointment";
  id: string;
  title: string;
  detail: string;
  due: string;
  link: string;
}

const tasksOf = (organization: DocumentReference) => organization.collection("workTasks");
const teamsOf = (organization: DocumentReference) => organization.collection("workTeams");
const gone = () => new WorkError("ZPLT-WRK-002", "This task or team no longer exists, or it is not yours. Reload the page.", "not-found");
const refuse = () => new WorkError("ZPLT-WRK-001", "Only managers and team leads can do this.", "permission-denied");
const closedTask = () => new WorkError("ZPLT-WRK-019", "This task is closed. Open it again first.", "failed-precondition");
const nameOf = (user: Data): string => String(user.displayName || [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || "?").trim().slice(0, 120);
const isFrench = (organization: {get: (field: string) => unknown}): boolean => String(organization.get("defaultLanguage") ?? "").toLowerCase().startsWith("fr");
const staffRole = (membership: {get: (field: string) => unknown}): boolean =>
  membership.get("active") === true && (ORGANIZATION_ROLE_RANK[String(membership.get("role"))] ?? 0) >= RANK.staff;
const toTask = (id: string, saved: Data): SavedTask => {
  const task: Data = {...saved, id};
  delete task.expireAt;
  return task as unknown as SavedTask;
};
const pageOf = (organizationId: string) => `/partner/org/${organizationId}/work`;

/** Everybody with the Staff role or higher, and the invented people of a demo, by name. */
export async function staffOf(organizationId: string, invented: readonly Person[] = []): Promise<Person[]> {
  const db = getFirestore();
  const found = await db.collection("organizationMemberships").where("organizationId", "==", organizationId).where("role", "in", STAFF_ROLES).limit(500).get();
  const uids = found.docs.filter(staffRole).map((doc) => String(doc.get("userId")));
  if (!uids.length) return [...invented];
  const users = await db.getAll(...uids.map((uid) => db.doc(`users/${uid}`)), {fieldMask: ["displayName", "firstName", "lastName", "email"]});
  return [...users.map((user) => ({uid: user.id, name: nameOf(user.data() ?? {})})), ...invented].sort((a, b) => a.name.localeCompare(b.name));
}

async function staffMember({organizationId, me, invented}: Context, uid: string): Promise<Person> {
  if (uid === me.uid) return me;
  const example = invented.find((person) => person.uid === uid);
  if (example) return example;
  const db = getFirestore();
  if (ID.test(uid)) {
    const [membership, user] = await db.getAll(db.doc(`organizationMemberships/${uid}_${organizationId}`), db.doc(`users/${uid}`));
    if (staffRole(membership)) return {uid, name: nameOf(user.data() ?? {})};
  }
  throw new WorkError("ZPLT-WRK-016", "This person does not have the Staff role any more. Choose somebody else.", "failed-precondition");
}

/** Never throws: a notification must not undo the task that caused it. A demo tells nobody. */
async function tell(uid: string, id: string, title: string, body: string, link: string): Promise<void> {
  if (isDemoLink(link)) return;
  const now = FieldValue.serverTimestamp();
  // emailedAt is set, so the learners' summary email leaves it out.
  await getFirestore().doc(`users/${uid}/notifications/${id}`).set({kind: "work", title, body: body.slice(0, 300), link, read: false, emailedAt: now, createdAt: now})
    .catch((error) => logger.warn("A work notification was not written.", {id, error}));
}

async function tellNewTask({me, french, organizationId}: Context, task: SavedTask): Promise<void> {
  if (task.assigneeUid === me.uid) return;
  await tell(task.assigneeUid, `work_${task.id}`, french ? "Une nouvelle tâche pour vous" : "A new task for you", `${me.name}: ${task.title}`, pageOf(organizationId));
}

async function record(context: Context, action: string, kind: "task" | "team", id: string, label: string, summary: string): Promise<void> {
  const collection = kind === "task" ? tasksOf(context.organization) : teamsOf(context.organization);
  await recordOrganizationEvent(context.organizationId, context.caller, {
    id: `work_${collection.doc().id}`, action, entityType: `work_${kind}`, entityId: id, entityPath: collection.doc(id).path, entityLabel: label, summary: summary.slice(0, 500), severity: "info",
  }).catch(() => undefined);
}

// ------------------------------------------------------------ what waits in other applications

async function courseLines({organizationId, organization, me, timeZone}: Context): Promise<Line[]> {
  const found = await organization.collection("courseAssignments").where("userId", "==", me.uid).limit(50).get();
  const lines = await Promise.all(found.docs.map(async (doc): Promise<Line[]> => {
    const courseId = String(doc.get("courseId") ?? "");
    const lesson = String(doc.get("lessonTitle") ?? "");
    if (!ID.test(courseId) || await courseAssignmentDone(me.uid, organizationId, courseId, String(doc.get("lessonId") ?? "") || null)) return [];
    const due = doc.get("dueAt");
    const course = String(doc.get("courseTitle") ?? "");
    return [{
      kind: "course", id: doc.id, title: lesson || course, detail: lesson ? course : "", due: due instanceof Timestamp ? dayIn(timeZone, due.toMillis()) : "",
      link: `/partner/org/${organizationId}/courses/${courseId}`,
    }];
  }));
  return lines.flat();
}

async function inventoryLines({organizationId, me}: Context): Promise<Line[]> {
  const home = await inventoryHome(organizationId);
  if (!home) return [];
  const requests = home.tenant.collection("requests");
  const [approvals, changes, services] = await Promise.all([
    requests.where("waitingFor", "array-contains", me.uid).limit(50).get(),
    home.tenant.collection("changes").where("waitingFor", "array-contains", me.uid).limit(50).get(),
    requests.where("doer.uid", "==", me.uid).where("status", "in", ["approved", "ordered"]).limit(50).get(),
  ]);
  const lines = (found: QuerySnapshot, kind: "approval" | "service", path: string, title: (data: Data) => unknown): Line[] => found.docs.map((doc) => ({
    kind, id: doc.id, title: String(title(doc.data()) ?? ""), detail: [doc.get("number"), doc.get("requesterName")].filter(Boolean).join(", "),
    due: kind === "service" ? String(doc.get("neededBy") ?? "") : "", link: `/partner/org/${organizationId}/inventory/${path}/${doc.id}`,
  }));
  const first = (data: Data) => (data.lines as Data[] | undefined)?.[0]?.name;
  return [...lines(approvals, "approval", "requests", first), ...lines(changes, "approval", "desk/changes", (data) => data.title), ...lines(services, "service", "requests", first)];
}

async function supportLines({organizationId, me}: Context): Promise<Line[]> {
  const found = await getFirestore().collection("supportTickets").where("organizationId", "==", organizationId).where("assigneeUid", "==", me.uid)
    .where("status", "in", ["open", "in_progress"]).limit(50).get();
  return found.docs.map((doc) => ({kind: "support", id: doc.id, title: String(doc.get("subject") ?? ""), detail: String(doc.get("number") ?? ""), due: "", link: `/support/tickets/${doc.id}`}));
}

/** The person's own confirmed appointments that have not ended, today and the next 7 days, at the time of the booking page. */
async function appointmentLines({organizationId, organization, today}: Context, email: unknown): Promise<Line[]> {
  const application = await organization.collection("applications").doc("appointments").get();
  const own = application.get("status") === "active" ? await staffIdsOf(organizationId, email) : [];
  if (!own.length) return [];
  const now = Date.now();
  // A service lasts 8 hours at most.
  const found = await organization.collection("appointments").where("staffId", "in", own).where("startAt", ">=", Timestamp.fromMillis(now - DAY_MS / 3))
    .where("startAt", "<", Timestamp.fromMillis(now + 8 * DAY_MS)).orderBy("startAt").limit(100).get();
  return found.docs.filter((doc) => doc.get("status") === "confirmed" && (doc.get("endAt") as Timestamp).toMillis() > now).map((doc): Line => {
    const start = (doc.get("startAt") as Timestamp).toMillis();
    const timeZone = String(doc.get("timeZone") || HOME_TIME_ZONE);
    const time = new Intl.DateTimeFormat("en-GB", {timeZone, hour: "2-digit", minute: "2-digit"}).format(start);
    return {
      kind: "appointment", id: doc.id, title: `${time} ${String((doc.get("customer") as Data | undefined)?.name ?? "")}`.trim(), detail: String(doc.get("serviceName") ?? ""),
      due: dayIn(timeZone, start), link: `/partner/org/${organizationId}/appointments`,
    };
  }).filter((line) => line.due <= addDays(today, 7));
}

/** A source that fails leaves its lines out and is named; the rest of the page opens. */
async function gather<T>(name: string, missing: string[], read: Promise<T[]>): Promise<T[]> {
  try {
    return await read;
  } catch (error) {
    logger.error("My work: a source could not be read.", {name, error});
    missing.push(name);
    return [];
  }
}

// ------------------------------------------------------------ reading

async function load(context: Context, request: CallableRequest<unknown>): Promise<unknown> {
  const {organization, organizationId, me, today, teams, who} = context;
  const missing: string[] = [];
  const mine = tasksOf(organization).where("assigneeUid", "==", me.uid);
  const [open, closed, records, ...lines] = await Promise.all([
    mine.where("open", "==", true).limit(LIMITS.openTasks + 50).get(),
    mine.where("closedOn", ">=", addDays(today, -7)).limit(50).get(),
    gather("employment", missing, myEmployment(request).then((found) => found.records as Data[])),
    gather("courses", missing, courseLines(context)),
    gather("inventory", missing, inventoryLines(context)),
    gather("support", missing, supportLines(context)),
    gather("appointments", missing, appointmentLines(context, request.auth?.token.email)),
  ]);
  const jobs = records.filter((job) => job.organizationId === organizationId && job.status !== "ended");
  const steps = jobs.flatMap((job) => (job.checklist as ChecklistItem[]).filter((step) => step.byEmployee && !step.done))
    .map((step): Line => ({kind: "step", id: step.id, title: step.text, detail: "", due: "", link: "/jobs/employment"}));
  const job = jobs[0];
  const checklist = (job?.checklist ?? []) as ChecklistItem[];
  return {
    today, uid: me.uid, manager: isManager(who), lead: teams.some((team) => team.leadUid === me.uid), missing,
    tasks: [...open.docs, ...closed.docs].map((doc) => toTask(doc.id, doc.data())), lines: [...steps, ...lines.flat()],
    me: {
      name: me.name,
      job: job ? {
        title: job.jobTitle, type: job.type, startDate: job.startDate, manager: job.manager, contract: (job.documents as unknown[]).length > 0,
        steps: checklist.length, stepsDone: checklist.filter((step) => step.done).length,
      } : null,
      teams: teams.filter((team) => team.leadUid === me.uid || team.members.some((member) => member.uid === me.uid)).map(({name, leadName}) => ({name, leadName})),
    },
  };
}

/** Managers: everybody. A lead: the people of their teams. What people wrote down for themselves is not here. */
async function readTeamPage({organization, organizationId, me, who, teams, today, invented}: Context): Promise<unknown> {
  const manager = isManager(who);
  const led = teams.filter((team) => team.leadUid === me.uid);
  if (!manager && !led.length) throw refuse();
  const staff = await staffOf(organizationId, invented);
  const open = tasksOf(organization).where("open", "==", true);
  const uids = [...who.led, me.uid];
  const chunks = Array.from({length: Math.ceil(uids.length / 30)}, (_, index) => uids.slice(index * 30, index * 30 + 30));
  const found = await Promise.all(manager ? [open.limit(1000).get()] : chunks.map((some) => open.where("assigneeUid", "in", some).limit(500).get()));
  const known = new Set(staff.map((person) => person.uid));
  return {
    today, manager, teams: manager ? teams : led, people: manager ? staff : staff.filter((person) => uids.includes(person.uid)),
    // left: the person is no longer staff, so somebody else has to take it.
    tasks: found.flatMap((part) => part.docs.map((doc) => toTask(doc.id, doc.data()))).filter((task) => !task.own).map((task) => ({...task, left: !known.has(task.assigneeUid)})),
  };
}

// ------------------------------------------------------------ changing

async function giveTask(context: Context, data: Data): Promise<unknown> {
  const {organization, me, who, today} = context;
  const input = readTask(data.task, today);
  const uid = String(data.assigneeUid || me.uid);
  if (!mayGiveTo(who, uid)) throw refuse();
  const assignee = await staffMember(context, uid);
  const count = (await tasksOf(organization).where("assigneeUid", "==", uid).where("open", "==", true).count().get()).data().count;
  if (count >= LIMITS.openTasks) throw new WorkError("ZPLT-WRK-017", "This person already has {max} open tasks. Finish or cancel some first.", "resource-exhausted", {max: LIMITS.openTasks});
  const task = newTask(input, assignee, me, Date.now());
  // The browser names it, so pressing twice or trying again makes one task.
  const ref = typeof data.requestId === "string" && /^[A-Za-z0-9]{16,40}$/.test(data.requestId) ? tasksOf(organization).doc(data.requestId) : tasksOf(organization).doc();
  try {
    await ref.create(task);
  } catch (error) {
    if ((error as {code?: number}).code !== 6) throw error;
    const saved = (await ref.get()).data() as Task;
    if (saved.byUid !== me.uid) throw gone();
    return {task: toTask(ref.id, {...saved})};
  }
  const saved = toTask(ref.id, {...task});
  if (uid !== me.uid) await Promise.all([tellNewTask(context, saved), record(context, "created", "task", ref.id, task.title, `Task "${task.title}" given to ${assignee.name}`)]);
  return {task: saved};
}

/** Changes one task in a transaction, after checking that this person sees it and saw its last version. */
async function changeTask(context: Context, data: Data, edit: (task: Task) => Task | null | void): Promise<{task: SavedTask; before: Task; next: SavedTask | null}> {
  if (typeof data.taskId !== "string" || !ID.test(data.taskId)) throw gone();
  const ref = tasksOf(context.organization).doc(data.taskId);
  const nextRef = tasksOf(context.organization).doc();
  return getFirestore().runTransaction(async (transaction) => {
    const before = (await transaction.get(ref)).data() as Task | undefined;
    if (!before || !maySee(context.who, before)) throw gone();
    if (data.revision !== undefined && data.revision !== before.revision) {
      throw new WorkError("ZPLT-WRK-018", "Somebody changed this task in the meantime. Look at it again, then repeat your change.", "aborted");
    }
    const now = Date.now();
    const task: Task = {...before, comments: [...before.comments]};
    const next = edit(task) ?? null;
    task.revision = before.revision + 1;
    task.updatedAt = now;
    transaction.set(ref, {...task, expireAt: task.open ? null : Timestamp.fromMillis(now + KEEP_CLOSED_DAYS * DAY_MS)});
    if (next) transaction.set(nextRef, next);
    return {task: toTask(ref.id, {...task}), before, next: next && toTask(nextRef.id, {...next})};
  });
}

const ACTIONS: Record<string, (context: Context, data: Data) => Promise<unknown>> = {
  team: readTeamPage,
  giveTask,

  editTask: async (context, data) => {
    const {me, who, today} = context;
    const person = data.assigneeUid ? await staffMember(context, String(data.assigneeUid)) : null;
    const {task, before} = await changeTask(context, data, (now) => {
      if (!mayManage(who, now)) throw refuse();
      if (!now.open) throw closedTask();
      Object.assign(now, readTask(data.task, today, now));
      if (!person || person.uid === now.assigneeUid) return;
      if (!mayGiveTo(who, person.uid)) throw refuse();
      // Who hands it on is the one to turn to from now on.
      Object.assign(now, {assigneeUid: person.uid, assigneeName: person.name, byUid: me.uid, byName: me.name, state: "todo", reason: "", own: false});
    });
    if (task.assigneeUid !== before.assigneeUid) {
      await Promise.all([tellNewTask(context, task), record(context, "updated", "task", task.id, task.title, `Task "${task.title}" moved from ${before.assigneeName} to ${task.assigneeName}`)]);
    }
    return {task};
  },

  moveTask: async (context, data) => {
    const {organizationId, me, today, french} = context;
    const {task, before, next} = await changeTask(context, data, (now) => {
      if (now.assigneeUid !== me.uid) throw new WorkError("ZPLT-WRK-020", "Only the person who has the task can say how far it is.", "permission-denied");
      const wasOpen = now.open;
      moveTask(now, data.state, data.reason, today);
      const follow = wasOpen && !now.open ? followUp(now, today, Date.now()) : null;
      // The next one carries on: opening this one again must not make a third.
      if (follow) now.repeat = "none";
      return follow;
    });
    if (task.state === "blocked" && before.state !== "blocked" && task.byUid !== me.uid) {
      await tell(task.byUid, `work_blocked_${task.id}`, french ? "Une tâche est bloquée" : "A task is blocked", `${task.assigneeName}, ${task.title}: ${task.reason}`, `${pageOf(organizationId)}/team`);
    }
    return {task, next};
  },

  comment: async (context, data) => {
    const {organizationId, me, french} = context;
    const {task} = await changeTask(context, {taskId: data.taskId}, (now) => addComment(now, me, data.text, Date.now()));
    const toAssignee = me.uid !== task.assigneeUid;
    const other = toAssignee ? task.assigneeUid : task.byUid;
    if (other !== me.uid) {
      await tell(other, `work_comment_${task.id}`, french ? "Un commentaire sur une tâche" : "A comment on a task", `${me.name}, ${task.title}`, `${pageOf(organizationId)}${toAssignee ? "" : "/team"}`);
    }
    return {task};
  },

  cancelTask: async (context, data) => {
    const {task} = await changeTask(context, data, (now) => {
      if (!mayManage(context.who, now)) throw refuse();
      if (!now.open) throw closedTask();
      Object.assign(now, {state: "cancelled", open: false, closedOn: context.today, reason: ""});
    });
    if (!task.own) await record(context, "deleted", "task", task.id, task.title, `Task "${task.title}" of ${task.assigneeName} cancelled`);
    return {task};
  },

  saveTeam: async (context, data) => {
    if (!isManager(context.who)) throw refuse();
    const saved = readTeam(data.team, await staffOf(context.organizationId, context.invented));
    const existing = context.teams.find((team) => team.id === data.teamId);
    if (data.teamId && !existing) throw gone();
    if (!existing && context.teams.length >= LIMITS.teams) throw new WorkError("ZPLT-WRK-021", "An organization has at most {max} teams.", "resource-exhausted", {max: LIMITS.teams});
    const ref = existing ? teamsOf(context.organization).doc(existing.id) : teamsOf(context.organization).doc();
    await ref.set({...saved, updatedAt: FieldValue.serverTimestamp()});
    await record(context, existing ? "updated" : "created", "team", ref.id, saved.name, `Team "${saved.name}", led by ${saved.leadName}, with ${saved.members.length} other people`);
    return {team: {id: ref.id, ...saved}};
  },

  deleteTeam: async (context, data) => {
    if (!isManager(context.who)) throw refuse();
    const team = context.teams.find((item) => item.id === data.teamId);
    if (!team) throw gone();
    await teamsOf(context.organization).doc(team.id).delete();
    await record(context, "deleted", "team", team.id, team.name, `Team "${team.name}" deleted; its people keep their tasks`);
    return {ok: true};
  },
};

export async function runWorkAction(request: CallableRequest<unknown>): Promise<unknown> {
  const data = (request.data ?? {}) as Data;
  const organizationId = typeof data.organizationId === "string" && ID.test(data.organizationId) ? data.organizationId : "";
  const op = String(data.op);
  const action = Object.prototype.hasOwnProperty.call(ACTIONS, op) ? ACTIONS[op] : null;
  if (!organizationId || (!action && op !== "load")) throw new HttpsError("invalid-argument", "Unknown action.");
  const organization = getFirestore().collection("organizations").doc(organizationId);
  try {
    const [caller, found, saved] = await Promise.all([
      loadOrganizationCaller(request, organizationId, RANK.staff, "My work is for the staff of the organization."),
      organization.get(),
      teamsOf(organization).limit(LIMITS.teams).get(),
    ]);
    const status = found.get("status") ?? (found.get("active") === false ? "suspended" : "active");
    if (!found.exists || (!caller.isPlatformAdmin && status !== "active" && status !== "onboarding")) {
      throw new WorkError("ZPLT-WRK-022", "This organization is not active.", "failed-precondition");
    }
    const teams = saved.docs.map((doc) => ({...doc.data(), id: doc.id} as Team)).sort((a, b) => a.name.localeCompare(b.name));
    const context: Context = {
      organizationId, organization, caller, teams, timeZone: found.get("timeZone"), today: dayIn(found.get("timeZone")), french: isFrench(found),
      invented: isDemoOrganization(organizationId) ? (found.get("demoPeople") ?? []) as Person[] : [],
      me: {uid: caller.uid, name: caller.name || caller.email},
      who: {
        uid: caller.uid, rank: caller.isPlatformAdmin ? RANK.manager : ORGANIZATION_ROLE_RANK[caller.role] ?? 0,
        led: new Set(teams.filter((team) => team.leadUid === caller.uid).flatMap((team) => team.members.map((member) => member.uid))),
      },
    };
    return action ? await action(context, data) : await load(context, request);
  } catch (error) {
    if (error instanceof WorkError) throw new HttpsError(error.code, `${error.message} (${error.id})`, {id: error.id, template: error.template, params: error.params});
    throw error;
  }
}

export const workAction = onCall({region: REGION, timeoutSeconds: 60}, runWorkAction);

// ------------------------------------------------------------ every morning

/** One update for the tasks that became late the day before: not one for each task, and not again the next day. */
export async function tellLate(now = Date.now()): Promise<number> {
  const db = getFirestore();
  const yesterday = addDays(dayIn(HOME_TIME_ZONE, now), -1);
  const late = await db.collectionGroup("workTasks").where("open", "==", true).where("due", "==", yesterday).limit(2000).get();
  const people = new Map<string, {uid: string; organizationId: string; titles: string[]}>();
  for (const doc of late.docs) {
    const organizationId = doc.ref.parent.parent?.id ?? "";
    if (isDemoOrganization(organizationId)) continue;
    const uid = String(doc.get("assigneeUid"));
    const entry = people.get(`${organizationId}/${uid}`) ?? {uid, organizationId, titles: []};
    entry.titles.push(String(doc.get("title")));
    people.set(`${organizationId}/${uid}`, entry);
  }
  if (!people.size) return 0;
  const organizations = await db.getAll(...[...new Set([...people.values()].map((entry) => entry.organizationId))].map((id) => db.doc(`organizations/${id}`)));
  const french = new Set(organizations.filter(isFrench).map((organization) => organization.id));
  const memberships = await db.getAll(...[...people.values()].map(({uid, organizationId}) => db.doc(`organizationMemberships/${uid}_${organizationId}`)));
  const staff = [...people.values()].filter((_, index) => staffRole(memberships[index]));
  await Promise.all(staff.map(({uid, organizationId, titles}) => {
    const many = titles.length > 1;
    const title = french.has(organizationId) ? (many ? `${titles.length} tâches sont en retard` : "Une tâche est en retard") : (many ? `${titles.length} tasks are late` : "A task is late");
    return tell(uid, `work_late_${organizationId}`, title, titles.join(", "), pageOf(organizationId));
  }));
  return staff.length;
}

export const tellLateWork = onSchedule({schedule: "0 7 * * *", timeZone: HOME_TIME_ZONE, region: REGION}, async () => {
  logger.info("Late work told.", {people: await tellLate()});
});
