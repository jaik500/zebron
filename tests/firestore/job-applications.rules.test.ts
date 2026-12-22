import { afterAll, afterEach, beforeAll, beforeEach, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';

import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Apply on Zebron (firestore.rules, jobApplications): written only by
 * submitJobApplication; the applicant reads their own; platform admins read
 * all and change the status and notes only.
 */
describe('Zebron Firestore Security Rules - job applications', () => {
  let testEnv: RulesTestEnvironment;

  const APPLICANT = 'applicant-1';
  const OTHER = 'applicant-2';
  const ID = `job-1_${APPLICANT}`;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: {
        host: '127.0.0.1',
        port: 8080,
        rules: fs.readFileSync('firestore.rules', 'utf8'),
      },
    });
  });

  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), `jobApplications/${ID}`), {
        jobId: 'job-1',
        jobTitle: 'Assistant',
        userId: APPLICANT,
        name: 'Ada',
        email: 'ada@example.com',
        status: 'new',
        notes: '',
      });
    });
  });

  afterEach(async () => {
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  const as = (uid: string, claims: Record<string, unknown> = {}) => testEnv.authenticatedContext(uid, claims).firestore();
  const admin = () => as('admin-1', { zv: 1, zpa: true, zorg: {} });

  it('lets applicants read their own application, and check for one they have not sent', async () => {
    await assertSucceeds(getDoc(doc(as(APPLICANT), `jobApplications/${ID}`)));
    await assertSucceeds(getDoc(doc(as(OTHER), `jobApplications/job-1_${OTHER}`)));
  });

  it("keeps other people's applications private", async () => {
    await assertFails(getDoc(doc(as(OTHER), `jobApplications/${ID}`)));
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), `jobApplications/${ID}`)));
    await assertFails(getDocs(query(collection(as(OTHER), 'jobApplications'), where('jobId', '==', 'job-1'))));
  });

  it('lets nobody write from the browser except admins changing status and notes', async () => {
    await assertFails(setDoc(doc(as(OTHER), `jobApplications/job-1_${OTHER}`), { jobId: 'job-1', userId: OTHER, status: 'new' }));
    await assertFails(updateDoc(doc(as(APPLICANT), `jobApplications/${ID}`), { status: 'hired' }));
    await assertFails(deleteDoc(doc(as(APPLICANT), `jobApplications/${ID}`)));
    await assertSucceeds(updateDoc(doc(admin(), `jobApplications/${ID}`), { status: 'shortlisted', notes: 'Call on Monday' }));
    await assertFails(updateDoc(doc(admin(), `jobApplications/${ID}`), { status: 'maybe' }));
    await assertFails(updateDoc(doc(admin(), `jobApplications/${ID}`), { email: 'other@example.com' }));
    await assertSucceeds(getDocs(query(collection(admin(), 'jobApplications'), where('jobId', '==', 'job-1'))));
  });
});
