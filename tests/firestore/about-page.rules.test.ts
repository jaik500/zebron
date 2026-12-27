import { afterAll, beforeAll, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import fs from 'node:fs';

/**
 * organizations/{org}/aboutViews/staff (ZEB-PLT-ARC-008): staff and above read
 * the page; drafts, versions and editors stay with aboutPageAction; nobody writes.
 */
describe('Zebron Firestore Security Rules - About page', () => {
  let testEnv: RulesTestEnvironment;
  const person = (uid: string | null) => (uid ? testEnv.authenticatedContext(uid) : testEnv.unauthenticatedContext()).firestore();

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-about-rules-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      for (const [org, status] of [['a', 'active'], ['b', 'active'], ['off', 'suspended']]) {
        await setDoc(doc(db, `organizations/${org}`), { name: org, status });
        for (const id of ['aboutViews/staff', 'aboutViews/setup', 'aboutSections/mission', 'aboutVersions/v1']) await setDoc(doc(db, `organizations/${org}/${id}`), { tabs: [] });
      }
      for (const [uid, org, role] of [['owner', 'a', 'org_owner'], ['staff', 'a', 'org_staff'], ['member', 'a', 'org_member'], ['other', 'b', 'org_owner'], ['late', 'off', 'org_owner']]) {
        await setDoc(doc(db, `organizationMemberships/${uid}_${org}`), { userId: uid, organizationId: org, active: true, role });
      }
    });
  });
  afterAll(async () => {
    await testEnv.clearFirestore();
    await testEnv.cleanup();
  });

  it('lets staff of the organization read the page', async () => {
    for (const uid of ['owner', 'staff']) await assertSucceeds(getDoc(doc(person(uid), 'organizations/a/aboutViews/staff')));
  });
  it('refuses visitors, plain members, other organizations and a suspended one', async () => {
    for (const uid of [null, 'member', 'other']) await assertFails(getDoc(doc(person(uid), 'organizations/a/aboutViews/staff')));
    await assertFails(getDoc(doc(person('late'), 'organizations/off/aboutViews/staff')));
  });
  it('shows nobody the drafts, versions or editors, and lets nobody write', async () => {
    for (const path of ['aboutViews/setup', 'aboutSections/mission', 'aboutVersions/v1']) await assertFails(getDoc(doc(person('owner'), `organizations/a/${path}`)));
    await assertFails(getDocs(collection(person('owner'), 'organizations/a/aboutViews')));
    for (const path of ['aboutViews/staff', 'aboutSections/mission']) await assertFails(setDoc(doc(person('owner'), `organizations/a/${path}`), { tabs: [] }));
  });
});
