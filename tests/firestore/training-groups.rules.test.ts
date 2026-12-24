import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, serverTimestamp, setDoc, Timestamp, updateDoc } from 'firebase/firestore';
import fs from 'node:fs';

/** Training groups: who may archive an ended group (firestore.rules, trainingGroups). */
describe('Training group rules', () => {
  let testEnv: RulesTestEnvironment;
  const ORG = 'org-groups-test';
  const group = (id: string) => `organizations/${ORG}/trainingGroups/${id}`;
  const as = (uid: string) => testEnv.authenticatedContext(uid).firestore();
  const change = (uid: string, id: string, data: object) => updateDoc(doc(as(uid), group(id)), { ...data, updatedAt: serverTimestamp(), updatedBy: uid });

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-groups',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
  });
  afterAll(async () => testEnv.cleanup());

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, `organizations/${ORG}`), { name: 'Org', status: 'active', active: true });
      await setDoc(doc(db, `organizations/${ORG}/applications/training-groups`), { status: 'active' });
      for (const role of ['owner', 'admin', 'manager', 'member']) {
        await setDoc(doc(db, `organizationMemberships/${role}_${ORG}`), { userId: role, organizationId: ORG, role: `org_${role}`, active: true });
      }
      const base = {
        organizationId: ORG, name: 'Bootcamp', type: 'cohort', capacity: 0, deliveryMode: 'online', leadIds: ['manager'], instructorIds: [],
        manualStatus: null, memberCount: 0, createdAt: Timestamp.now(), createdBy: 'owner', updatedAt: Timestamp.now(), updatedBy: 'owner',
      };
      const day = 86_400_000;
      await setDoc(doc(db, group('ended')), { ...base, endDate: Timestamp.fromMillis(Date.now() - 5 * day) });
      await setDoc(doc(db, group('running')), { ...base, endDate: Timestamp.fromMillis(Date.now() + 5 * day) });
    });
  });

  it('owners and administrators archive a group and take it back', async () => {
    await assertSucceeds(change('owner', 'ended', { archived: true }));
    await assertSucceeds(change('admin', 'ended', { archived: false }));
    await assertSucceeds(change('admin', 'ended', { reopened: true, archived: false }));
    await assertFails(change('owner', 'ended', { archived: 'yes' }));
  });

  it('a manager who leads the group, and a member, cannot', async () => {
    await assertFails(change('manager', 'ended', { archived: true }));
    await assertFails(change('manager', 'running', { archived: true }));
    await assertFails(change('member', 'ended', { archived: true }));
    // Ordinary edits by the lead still work.
    await assertSucceeds(change('manager', 'running', { name: 'Bootcamp 2', archived: false }));
  });
});
