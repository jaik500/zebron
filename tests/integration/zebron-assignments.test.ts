/**
 * Zebron courses assigned by an organization: team progress and the learning
 * figures against the Firestore emulator:
 *
 *   npx firebase emulators:exec --only firestore --project zebron-test \
 *     "npx vitest run tests/integration/zebron-assignments.test.ts"
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { Timestamp, getFirestore } from '../../functions/node_modules/firebase-admin/lib/firestore';
import { refreshOrganizationStats } from '../../functions/src/dashboard-stats';
import { courseAssignmentDone } from '../../functions/src/learner-notifications';
import { getTeamLearningProgress } from '../../functions/src/learning-progress';

type Any = any;
const ORG = 'org_zebron_assign';
const db = () => getFirestore();
const PEOPLE = ['marie', 'aline', 'didier', 'paul'];
const request = (data: Any) => ({ auth: { uid: 'marie', token: { email: 'marie@example.com', email_verified: true } }, data: { organizationId: ORG, ...data }, rawRequest: {} });
const assign = (uid: string, courseId: string, lessonId: string | null = null, dueAt: Timestamp | null = null) =>
  db().doc(`organizations/${ORG}/courseAssignments/${uid}__${courseId}${lessonId ? `__${lessonId}` : ''}`).set({ organizationId: ORG, userId: uid, userName: uid, courseId, courseTitle: courseId, lessonId, dueAt, required: true });
const progress = (uid: string, id: string, data: Any) => db().doc(`users/${uid}/courseProgress/${id}`).set({ organizationId: null, courseId: id, completedLessonIds: [], percent: 0, status: 'in_progress', finalExam: false, updatedAt: Timestamp.now(), ...data });

describe('Zebron courses assigned by an organization', () => {
  beforeEach(async () => {
    await Promise.all(['organizations', 'organizationMemberships', 'users', 'courses'].map((name) => db().recursiveDelete(db().collection(name))));
    await db().doc(`organizations/${ORG}`).set({ name: 'Market', status: 'active' });
    await db().doc(`organizations/${ORG}/applications/courses`).set({ status: 'active' });
    await db().doc(`organizations/${ORG}/courses/own`).set({ title: 'Own course', status: 'published' });
    await Promise.all(PEOPLE.map((uid) => db().doc(`organizationMemberships/${uid}_${ORG}`).set({ userId: uid, organizationId: ORG, active: true, role: uid === 'marie' ? 'org_manager' : 'org_member' })));
  });

  const team = async () => (await (getTeamLearningProgress as Any).run(request({}))) as Any;
  const statusOf = (report: Any, id: string) => report.assignments.find((row: Any) => row.id === id);

  it('follows a Zebron course from not started to passed', async () => {
    await assign('aline', 'zebron1');
    expect(statusOf(await team(), 'aline__zebron1')).toMatchObject({ status: 'not_started', percent: 0 });

    await progress('aline', 'zebron1', { percent: 40, finalExam: true });
    expect(statusOf(await team(), 'aline__zebron1')).toMatchObject({ status: 'in_progress', percent: 40 });

    await progress('aline', 'zebron1', { percent: 100, finalExam: true, status: 'completed' });
    expect(statusOf(await team(), 'aline__zebron1').status).toBe('in_progress');

    await db().doc('users/aline/courseExams/zebron1').set({ passed: true, passedAt: Timestamp.now() });
    const report = await team();
    expect(statusOf(report, 'aline__zebron1').status).toBe('completed');
    expect(statusOf(report, 'aline__zebron1').completedAt).toBeGreaterThan(0);
    expect(report.members.find((row: Any) => row.userId === 'aline')).toMatchObject({ assigned: 1, assignedDone: 1, coursesStarted: 0 });
    expect(await courseAssignmentDone('aline', ORG, 'zebron1', null)).toBe(true);
  });

  it('follows one lesson of a Zebron course', async () => {
    await assign('didier', 'zebron1', 'l1');
    await assign('didier', 'zebron1', 'l2');
    await progress('didier', 'zebron1', { completedLessonIds: ['l1'] });
    const report = await team();
    expect(statusOf(report, 'didier__zebron1__l1').status).toBe('completed');
    expect(statusOf(report, 'didier__zebron1__l2').status).toBe('in_progress');
  });

  it("keeps a person's other Zebron courses private and does not mix own courses", async () => {
    await assign('aline', 'own');
    await progress('aline', 'own', { percent: 100, status: 'completed' });
    await progress('paul', 'zebron2', { percent: 100, status: 'completed' });
    const report = await team();
    expect(statusOf(report, 'aline__own').status).toBe('not_started');
    expect(JSON.stringify(report)).not.toContain('zebron2');
  });

  it('counts them in the learning figures', async () => {
    const past = Timestamp.fromMillis(Date.now() - 86400000);
    await assign('aline', 'zebron1', null, past);
    await assign('didier', 'zebron1', null, past);
    await progress('aline', 'zebron1', { percent: 100, status: 'completed' });
    await (refreshOrganizationStats as Any).run(request({ appId: 'learning' }));
    const stats = (await db().doc(`organizations/${ORG}/stats/learning`).get()).data();
    expect(stats).toMatchObject({ assignments: 2, assignmentsCompleted: 1, overdueAssignments: 1, coursesStarted: 0 });
  });
});
