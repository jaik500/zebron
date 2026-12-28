/**
 * workAction and the morning update (functions/src/work.ts) against the Firestore emulator:
 *
 *   npx firebase emulators:exec --only firestore --project zebron-test \
 *     "npx vitest run tests/integration/work.test.ts"
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { Timestamp, getFirestore } from '../../functions/node_modules/firebase-admin/lib/firestore';
import { tellLate, workAction } from '../../functions/src/work';
import { addDays, dayIn } from '../../functions/src/work-core';

type Any = any;
const ORG = 'org_work';
const OTHER = 'org_other';
const TODAY = dayIn('Africa/Douala');
const db = () => getFirestore();
const org = (id = ORG) => db().doc(`organizations/${id}`);
const call = (uid: string | null, op: string, data: Record<string, unknown> = {}, organizationId = ORG): Promise<Any> =>
  (workAction as Any).run({ auth: uid ? { uid, token: { name: uid, email: `${uid}@example.com`, email_verified: true } } : undefined, data: { organizationId, op, ...data }, rawRequest: {} });
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: Any) {
    return String(error?.details?.id ?? error?.code ?? error);
  }
  throw new Error('Expected a refusal');
}
const give = async (by: string, to: string, task: Record<string, unknown> = {}) => (await call(by, 'giveTask', { assigneeUid: to, task: { title: 'Count the till', ...task } })).task as Any;
const bell = async (uid: string) => (await db().collection(`users/${uid}/notifications`).get()).docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Any);
const setRole = (uid: string, role: string, organizationId = ORG, active = true) =>
  db().doc(`organizationMemberships/${uid}_${organizationId}`).set({ userId: uid, organizationId, active, role });

describe('workAction', () => {
  beforeEach(async () => {
    await Promise.all(['organizations', 'organizationMemberships', 'users', 'supportTickets'].map((name) => db().recursiveDelete(db().collection(name))));
    await getFirestore('zebron-pos').recursiveDelete(getFirestore('zebron-pos').doc(`tenants/${ORG}`));
    await org().set({ name: 'Market', status: 'active', timeZone: 'Africa/Douala' });
    await org(OTHER).set({ name: 'Other', status: 'active', defaultLanguage: 'fr' });
    const people = [['owner', 'org_owner'], ['paul', 'org_manager'], ['brice', 'org_staff'], ['aline', 'org_staff'], ['didier', 'org_staff'], ['pupil', 'org_member']];
    await Promise.all(people.flatMap(([uid, role]) => [setRole(uid, role), db().doc(`users/${uid}`).set({ displayName: `Name ${uid}` })]));
    await setRole('stranger', 'org_owner', OTHER);
    await call('paul', 'saveTeam', { team: { name: 'Shop', leadUid: 'brice', memberUids: ['aline'] } });
  });

  it('is for the staff of the organization', async () => {
    for (const op of ['load', 'team', 'giveTask', 'editTask', 'moveTask', 'comment', 'cancelTask', 'saveTeam', 'deleteTeam']) {
      expect(await refusal(call(null, op))).toBe('unauthenticated');
      for (const uid of ['stranger', 'pupil']) expect(await refusal(call(uid, op))).toBe('permission-denied');
    }
    expect(await refusal(call('aline', 'constructor'))).toBe('invalid-argument');
    await org().update({ status: 'suspended' });
    expect(await refusal(call('owner', 'load'))).toBe('ZPLT-WRK-022');
  });

  it('gives a task once, tells the person, and shows it on the page', async () => {
    const requestId = 'a'.repeat(20);
    const first = await call('paul', 'giveTask', { requestId, assigneeUid: 'aline', task: { title: 'Call Mr Fotso', due: TODAY } });
    const again = await call('paul', 'giveTask', { requestId, assigneeUid: 'aline', task: { title: 'Call Mr Fotso', due: TODAY } });
    expect(again.task.id).toBe(first.task.id);
    const page = await call('aline', 'load');
    expect(page).toMatchObject({ today: TODAY, manager: false, lead: false, missing: [], me: { name: 'Name aline', job: null, teams: [{ name: 'Shop', leadName: 'Name brice' }] } });
    expect(page.tasks).toHaveLength(1);
    expect(page.tasks[0]).toMatchObject({ title: 'Call Mr Fotso', byName: 'Name paul', state: 'todo', own: false });
    expect(await bell('aline')).toMatchObject([{ kind: 'work', title: 'A new task for you', body: 'Name paul: Call Mr Fotso', link: `/partner/org/${ORG}/work`, read: false }]);
    expect(await refusal(call('didier', 'giveTask', { requestId, task: { title: 'Mine' } }))).toBe('ZPLT-WRK-002');
  });

  it('lets staff write for themselves, a lead give to the team, a manager to all', async () => {
    expect(await refusal(give('aline', 'didier'))).toBe('ZPLT-WRK-001');
    expect(await refusal(give('brice', 'didier'))).toBe('ZPLT-WRK-001');
    expect(await refusal(give('paul', 'pupil'))).toBe('ZPLT-WRK-016');
    expect(await refusal(give('paul', 'stranger'))).toBe('ZPLT-WRK-016');
    await give('aline', 'aline', { title: 'Private' });
    await give('brice', 'aline', { title: 'From the lead' });
    await give('paul', 'didier', { title: 'From the manager' });
    const titles = async (uid: string) => (await call(uid, 'team')).tasks.map((task: Any) => task.title).sort();
    expect(await titles('paul')).toEqual(['From the lead', 'From the manager']);
    expect(await titles('brice')).toEqual(['From the lead']);
    expect((await call('brice', 'team')).people.map((person: Any) => person.uid)).toEqual(['aline', 'brice']);
    expect(await refusal(call('aline', 'team'))).toBe('ZPLT-WRK-001');
    expect((await bell('aline')).map((item) => item.body)).toEqual(['Name brice: From the lead']);
  });

  it('keeps a private task from managers in every way', async () => {
    const own = await give('aline', 'aline', { title: 'Private' });
    for (const uid of ['paul', 'owner', 'brice', 'didier']) {
      for (const [op, data] of [['editTask', { task: { title: 'Mine now' } }], ['moveTask', { state: 'done' }], ['comment', { text: 'Hello' }], ['cancelTask', {}]] as const) {
        expect(await refusal(call(uid, op, { taskId: own.id, ...data }))).toBe('ZPLT-WRK-002');
      }
    }
  });

  it('is moved by the person who has it; a blocked task tells the one who gave it', async () => {
    const task = await give('paul', 'aline', { due: TODAY });
    expect(await refusal(call('paul', 'moveTask', { taskId: task.id, state: 'done' }))).toBe('ZPLT-WRK-020');
    expect(await refusal(call('didier', 'moveTask', { taskId: task.id, state: 'done' }))).toBe('ZPLT-WRK-002');
    const { task: blocked } = await call('aline', 'moveTask', { taskId: task.id, revision: 1, state: 'blocked', reason: 'No key' });
    expect(await bell('paul')).toMatchObject([{ title: 'A task is blocked', body: 'Name aline, Count the till: No key', link: `/partner/org/${ORG}/work/team` }]);
    expect(await refusal(call('aline', 'moveTask', { taskId: task.id, revision: 1, state: 'done' }))).toBe('ZPLT-WRK-018');
    const { next } = await call('aline', 'moveTask', { taskId: task.id, revision: blocked.revision, state: 'done' });
    expect(next).toBeNull();
    expect((await call('aline', 'load')).tasks).toMatchObject([{ state: 'done', closedOn: TODAY }]);
    expect((await call('paul', 'team')).tasks).toEqual([]);
    const saved = await org().collection('workTasks').doc(task.id).get();
    expect(saved.get('expireAt').toMillis()).toBeGreaterThan(Date.now() + 360 * 86_400_000);
    await call('aline', 'moveTask', { taskId: task.id, state: 'todo' });
    expect((await org().collection('workTasks').doc(task.id).get()).get('expireAt')).toBeNull();
  });

  it('makes the next task of a repeating one, once', async () => {
    const task = await give('paul', 'aline', { due: TODAY, repeat: 'day' });
    const done = await Promise.allSettled([1, 2].map(() => call('aline', 'moveTask', { taskId: task.id, revision: 1, state: 'done' })));
    expect(done.filter((item) => item.status === 'fulfilled')).toHaveLength(1);
    await call('aline', 'moveTask', { taskId: task.id, state: 'todo' });
    await call('aline', 'moveTask', { taskId: task.id, state: 'done' });
    const open = (await call('aline', 'load')).tasks.filter((item: Any) => item.open);
    expect(open).toMatchObject([{ due: addDays(TODAY, 1), repeat: 'day', byUid: 'paul' }]);
  });

  it('is changed, handed on and cancelled by the giver, the lead or a manager', async () => {
    const task = await give('paul', 'aline');
    expect(await refusal(call('aline', 'editTask', { taskId: task.id, task: { title: 'Easier' } }))).toBe('ZPLT-WRK-001');
    expect(await refusal(call('aline', 'cancelTask', { taskId: task.id }))).toBe('ZPLT-WRK-001');
    expect(await refusal(call('brice', 'editTask', { taskId: task.id, assigneeUid: 'didier', task: { title: 'Count' } }))).toBe('ZPLT-WRK-001');
    // The lead takes it over: managers still see it.
    await call('brice', 'editTask', { taskId: task.id, assigneeUid: 'brice', task: { title: 'Count both tills' } });
    expect((await call('paul', 'team')).tasks).toMatchObject([{ title: 'Count both tills', assigneeUid: 'brice', byUid: 'brice', own: false, left: false }]);
    expect((await call('aline', 'load')).tasks).toEqual([]);
    await call('paul', 'cancelTask', { taskId: task.id });
    expect(await refusal(call('brice', 'moveTask', { taskId: task.id, state: 'todo' }))).toBe('ZPLT-WRK-008');
    const events = (await org().collection('auditLogs').get()).docs.map((doc) => doc.get('summary'));
    expect(events).toContain('Task "Count the till" given to Name aline');
    expect(events).toContain('Task "Count both tills" moved from Name aline to Name brice');
    expect(events).toContain('Task "Count both tills" of Name brice cancelled');
  });

  it('has comments, and tells the other person', async () => {
    const task = await give('paul', 'aline');
    await call('aline', 'comment', { taskId: task.id, text: 'Which till?' });
    const { task: saved } = await call('paul', 'comment', { taskId: task.id, text: 'Till 2' });
    expect(saved.comments.map((item: Any) => item.text)).toEqual(['Which till?', 'Till 2']);
    expect((await bell('paul')).map((item) => item.title)).toEqual(['A comment on a task']);
    expect((await bell('aline')).map((item) => item.title).sort()).toEqual(['A comment on a task', 'A new task for you']);
  });

  it('shows managers the tasks of somebody who left', async () => {
    const task = await give('paul', 'aline');
    await setRole('aline', 'org_staff', ORG, false);
    expect(await refusal(call('aline', 'load'))).toBe('permission-denied');
    expect((await call('paul', 'team')).tasks).toMatchObject([{ id: task.id, left: true }]);
    await call('paul', 'editTask', { taskId: task.id, assigneeUid: 'didier', task: { title: 'Count the till' } });
    expect((await call('didier', 'load')).tasks).toHaveLength(1);
  });

  it('keeps teams for managers', async () => {
    const [team] = (await call('paul', 'team')).teams;
    for (const uid of ['brice', 'aline']) {
      expect(await refusal(call(uid, 'saveTeam', { team: { name: 'New', leadUid: uid } }))).toBe('ZPLT-WRK-001');
      expect(await refusal(call(uid, 'deleteTeam', { teamId: team.id }))).toBe('ZPLT-WRK-001');
    }
    expect(await refusal(call('paul', 'saveTeam', { teamId: 'nothing', team: { name: 'New', leadUid: 'brice' } }))).toBe('ZPLT-WRK-002');
    await call('paul', 'saveTeam', { teamId: team.id, team: { name: 'Shop', leadUid: 'didier', memberUids: ['aline', 'brice'] } });
    expect(await refusal(call('brice', 'team'))).toBe('ZPLT-WRK-001');
    expect((await call('didier', 'load')).lead).toBe(true);
    await call('owner', 'deleteTeam', { teamId: team.id });
    expect((await call('didier', 'load')).lead).toBe(false);
  });

  it('brings in what waits in other applications', async () => {
    const due = Timestamp.fromMillis(Date.parse(`${addDays(TODAY, 2)}T12:00:00Z`));
    const assignment = { userId: 'aline', courseTitle: 'Customer Service', lessonId: null, lessonTitle: '', dueAt: due };
    await org().collection('courseAssignments').doc('a1').set({ ...assignment, courseId: 'service' });
    await org().collection('courseAssignments').doc('a2').set({ ...assignment, courseId: 'finished' });
    await org().collection('courseAssignments').doc('a3').set({ ...assignment, courseId: 'other', userId: 'didier' });
    await db().doc(`users/aline/courseProgress/${ORG}__finished`).set({ status: 'completed' });
    await org().collection('employees').doc('e1').set({
      name: 'Aline', userId: 'aline', email: '', jobTitle: 'Agent', type: 'employee', startDate: Timestamp.fromMillis(Date.now() - 86_400_000), endDate: null, manager: 'Brice',
      checklist: [{ id: 's1', text: 'Workplace rules read', byEmployee: true, done: false }, { id: 's2', text: 'Contract signed', byEmployee: false, done: true }],
    });
    const ticket = { organizationId: ORG, assigneeUid: 'aline', subject: 'Fridge', number: 'ZB-1' };
    await db().doc('supportTickets/t1').set({ ...ticket, status: 'open' });
    await db().doc('supportTickets/t2').set({ ...ticket, status: 'closed' });
    await db().doc('supportTickets/t3').set({ ...ticket, status: 'open', organizationId: OTHER });
    const tenant = getFirestore('zebron-pos').doc(`tenants/${ORG}`);
    await tenant.set({ inventory: true, name: 'Market' });
    await tenant.collection('requests').doc('r1').set({ type: 'purchase', status: 'submitted', waitingFor: ['aline'], number: 'REQ-1', requesterName: 'Paul', lines: [{ name: 'Printer' }] });
    await tenant.collection('requests').doc('r2').set({ type: 'service', status: 'approved', waitingFor: [], doer: { uid: 'aline' }, number: 'REQ-2', requesterName: 'Paul', neededBy: TODAY, lines: [{ name: 'New phone' }] });
    await tenant.collection('requests').doc('r3').set({ type: 'service', status: 'done', waitingFor: [], doer: { uid: 'aline' }, number: 'REQ-3', lines: [{ name: 'Old' }] });

    const page = await call('aline', 'load');
    expect(page.missing).toEqual([]);
    expect(page.lines.map((line: Any) => [line.kind, line.title, line.due, line.link])).toEqual([
      ['step', 'Workplace rules read', '', '/jobs/employment'],
      ['course', 'Customer Service', addDays(TODAY, 2), `/partner/org/${ORG}/courses/service`],
      ['approval', 'Printer', '', `/partner/org/${ORG}/inventory/requests/r1`],
      ['service', 'New phone', TODAY, `/partner/org/${ORG}/inventory/requests/r2`],
      ['support', 'Fridge', '', '/support/tickets/t1'],
    ]);
    expect(page.me.job).toMatchObject({ title: 'Agent', manager: 'Brice', contract: false, steps: 2, stepsDone: 1 });
    expect(JSON.stringify(page)).not.toContain('"pay"');
  });

  it('tells each person once about what became late yesterday', async () => {
    const write = (id: string, more: Record<string, unknown>, organizationId = ORG) =>
      org(organizationId).collection('workTasks').doc(id).set({ title: id, assigneeUid: 'aline', open: true, due: addDays(TODAY, -1), ...more });
    await Promise.all([
      write('One', {}), write('Two', {}), write('Older', { due: addDays(TODAY, -2) }), write('Closed', { open: false }), write('Today', { due: TODAY }),
      write('Gone', { assigneeUid: 'pupil' }), write('Autre', { assigneeUid: 'stranger' }, OTHER),
    ]);
    expect(await tellLate()).toBe(2);
    expect(await bell('aline')).toMatchObject([{ id: `work_late_${ORG}`, title: '2 tasks are late', body: 'One, Two' }]);
    expect(await bell('stranger')).toMatchObject([{ title: 'Une tâche est en retard', link: `/partner/org/${OTHER}/work` }]);
    expect(await bell('pupil')).toEqual([]);
  });
});
