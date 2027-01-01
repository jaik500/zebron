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
 * submitJobApplication and jobApplicationAction; the applicant reads their
 * own; platform admins read all. Staff notes (jobApplicationReviews) are
 * not readable from any browser.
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

  it('lets applicants list their own applications (My applications) but no one else\'s', async () => {
    await assertSucceeds(getDocs(query(collection(as(APPLICANT), 'jobApplications'), where('userId', '==', APPLICANT))));
    await assertFails(getDocs(query(collection(as(OTHER), 'jobApplications'), where('userId', '==', APPLICANT))));
  });

  it('lets nobody write from the browser, not even platform admins (jobApplicationAction does)', async () => {
    await assertFails(setDoc(doc(as(OTHER), `jobApplications/job-1_${OTHER}`), { jobId: 'job-1', userId: OTHER, status: 'new' }));
    await assertFails(updateDoc(doc(as(APPLICANT), `jobApplications/${ID}`), { status: 'hired' }));
    await assertFails(updateDoc(doc(as(APPLICANT), `jobApplications/${ID}`), { interview: null }));
    await assertFails(deleteDoc(doc(as(APPLICANT), `jobApplications/${ID}`)));
    await assertFails(updateDoc(doc(admin(), `jobApplications/${ID}`), { status: 'shortlisted' }));
    await assertSucceeds(getDocs(query(collection(admin(), 'jobApplications'), where('jobId', '==', 'job-1'))));
  });

  it('keeps staff notes out of every browser, the candidate\'s included', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), `jobApplicationReviews/${ID}`), { notes: 'Strong', organizationId: 'org-1' });
    });
    await assertFails(getDoc(doc(as(APPLICANT), `jobApplicationReviews/${ID}`)));
    await assertFails(getDoc(doc(as('manager-1', { zv: 1, zorg: { 'org-1': 'org_manager' } }), `jobApplicationReviews/${ID}`)));
    await assertFails(setDoc(doc(admin(), `jobApplicationReviews/${ID}`), { notes: 'x' }));
  });

  it('keeps offer letters out of every browser: the candidate, the organization, other organizations, platform admins', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), `jobOfferLetters/${ID}`), { organizationId: 'org-1', revision: 1, pay: { amount: 150000 } });
    });
    const owner = as('owner-1', { zv: 1, zorg: { 'org-1': 'org_owner' } });
    const manager = as('manager-1', { zv: 1, zorg: { 'org-1': 'org_manager' } });
    const otherOrg = as('owner-2', { zv: 1, zorg: { 'org-2': 'org_owner' } });
    for (const db of [as(APPLICANT), owner, manager, otherOrg, admin()]) {
      await assertFails(getDoc(doc(db, `jobOfferLetters/${ID}`)));
      await assertFails(getDocs(query(collection(db, 'jobOfferLetters'), where('organizationId', '==', 'org-1'))));
      await assertFails(setDoc(doc(db, `jobOfferLetters/${ID}`), { revision: 2 }));
      // The exact copies of emailed letters, and the way back from a returned email.
      await assertFails(getDoc(doc(db, `jobOfferLetters/${ID}/emails/one`)));
      await assertFails(getDocs(collection(db, `jobOfferLetters/${ID}/emails`)));
      await assertFails(getDoc(doc(db, 'offerLetterDeliveries/re_1')));
    }
    await assertFails(deleteDoc(doc(owner, `jobOfferLetters/${ID}`)));
  });
});
