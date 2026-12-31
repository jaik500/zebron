/**
 * The two onboarding steps Zebron ticks itself (functions/src/employees-onboarding.ts)
 * against the Firestore emulator:
 *
 *   npx firebase emulators:exec --only firestore --project zebron-test \
 *     "npx vitest run tests/integration/onboarding-steps.test.ts"
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { Timestamp, getFirestore } from '../../functions/node_modules/firebase-admin/lib/firestore';
import { employeeAction } from '../../functions/src/employees';
import { trainingWasAssigned } from '../../functions/src/employees-onboarding';
import { DEFAULT_ONBOARDING_STEPS, checklistFromTemplate } from '../../functions/src/employees-core';

type Any = any;
const ORG = 'org_onboarding';
const db = () => getFirestore();
const employees = () => db().collection(`organizations/${ORG}/employees`);
const BY = { uid: 'marie', name: 'Marie' };
const call = (uid: string, action: string, data: Record<string, unknown> = {}): Promise<Any> =>
  (employeeAction as Any).run({ auth: { uid, token: { name: uid, email: `${uid}@example.com`, email_verified: true } }, data: { organizationId: ORG, action, ...data }, rawRequest: {} });
const record = (id: string, data: Record<string, unknown> = {}) =>
  employees().doc(id).set({ organizationId: ORG, name: id, email: '', userId: null, jobTitle: 'Clerk', startDate: Timestamp.now(), endDate: null, checklist: checklistFromTemplate(DEFAULT_ONBOARDING_STEPS), ...data });
const assign = (uid: string) => db().doc(`organizations/${ORG}/courseAssignments/${uid}__c1`).set({ organizationId: ORG, userId: uid, courseId: 'c1', assignedBy: BY.uid, assignedByName: BY.name });
const stored = async (id: string, step: string) => ((await employees().doc(id).get()).get('checklist') as Any[]).find((item) => item.id === step);
const listed = async (id: string) => (await call('marie', 'list')).employees.find((employee: Any) => employee.id === id);
const nobody = async () => '';

describe('onboarding steps Zebron ticks', () => {
  beforeEach(async () => {
    await Promise.all(['organizations', 'organizationMemberships'].map((name) => db().recursiveDelete(db().collection(name))));
    await db().doc(`organizations/${ORG}`).set({ name: 'Market', status: 'active' });
    await db().doc(`organizationMemberships/marie_${ORG}`).set({ userId: 'marie', organizationId: ORG, active: true, role: 'org_manager' });
  });

  it('shows the account step done when the record is linked, on old wording too', async () => {
    const old = checklistFromTemplate(DEFAULT_ONBOARDING_STEPS).map((item) => (item.id === 'account' ? { ...item, text: 'Zebron account created and linked' } : item));
    await record('linked', { userId: 'aline', checklist: old });
    await record('alone');
    const linked = await listed('linked');
    expect(linked.checklist.find((item: Any) => item.id === 'account')).toMatchObject({ text: 'Zebron account connected', auto: 'account', done: true });
    expect(linked.progress).toEqual({ done: 1, total: 6 });
    expect((await listed('alone')).progress).toEqual({ done: 0, total: 6 });
  });

  it('says whether the organization can assign courses', async () => {
    expect((await call('marie', 'list')).hasCourses).toBe(false);
    await db().doc(`organizations/${ORG}/applications/courses`).set({ status: 'active' });
    expect((await call('marie', 'list')).hasCourses).toBe(true);
  });

  it('ticks the training step of the person who gets a course, and nobody else', async () => {
    await record('aline', { userId: 'aline' });
    await record('didier', { userId: 'didier' });
    await record('gone', { userId: 'aline', endDate: Timestamp.fromMillis(Date.now() - 5 * 86400000) });
    await trainingWasAssigned(ORG, 'aline', BY, nobody);
    expect(await stored('aline', 'training')).toMatchObject({ done: true, doneBy: 'marie', doneByName: 'Marie' });
    expect((await stored('aline', 'contract')).done).toBe(false);
    expect((await stored('didier', 'training')).done).toBe(false);
    expect((await stored('gone', 'training')).done).toBe(false);
  });

  it('links a record by its confirmed email when a course is assigned', async () => {
    await record('byhand', { email: 'brice@example.com' });
    await record('taken', { email: 'brice@example.com', userId: 'someone' });
    await assign('brice');
    await trainingWasAssigned(ORG, 'brice', BY, nobody);
    expect((await employees().doc('byhand').get()).get('userId')).toBeNull();
    await trainingWasAssigned(ORG, 'brice', BY, async () => 'brice@example.com');
    expect((await employees().doc('byhand').get()).get('userId')).toBe('brice');
    expect((await stored('byhand', 'training')).done).toBe(true);
    expect((await employees().doc('taken').get()).get('userId')).toBe('someone');
  });

  it('counts a course assigned before the record was linked', async () => {
    await record('byhand', { email: 'aline@example.com' });
    await assign('aline');
    const mine = (await call('aline', 'mine')).records[0];
    expect(mine.checklist.filter((item: Any) => item.done).map((item: Any) => item.id)).toEqual(['account', 'training']);
  });

  it('leaves a step the organization wrote itself, and lets a manager untick', async () => {
    await record('own', { userId: 'aline', checklist: [{ id: 'training', text: 'Uniform given', byEmployee: false, done: false }] });
    await record('usual', { userId: 'aline' });
    await trainingWasAssigned(ORG, 'aline', BY, nobody);
    expect((await stored('own', 'training')).done).toBe(false);
    const result = await call('marie', 'tick', { employeeId: 'usual', stepId: 'training', done: false });
    expect(result.checklist.find((item: Any) => item.id === 'training').done).toBe(false);
    expect(result.checklist.find((item: Any) => item.id === 'account').done).toBe(true);
  });
});
