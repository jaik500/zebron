import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';

import { doc, setDoc } from 'firebase/firestore';
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage';

import fs from 'node:fs';

/**
 * storage.rules, organizations/{org}/employees/{employee}/documents/{type}/{file}
 * (ZEB-PLT-ARC-004, phase 2). Owners and administrators upload, open and
 * delete every type; managers open all but pay and ID; the employee opens
 * their own contract; everyone else nothing.
 *
 * Needs the Firestore and Storage emulators (the rules read memberships and the record):
 *   npx firebase emulators:exec --only firestore,storage --project demo-zebron \
 *     "npx vitest run tests/storage/employee-documents.storage.rules.test.ts"
 */
describe('Zebron Storage Rules - Employee documents', () => {
  let testEnv: RulesTestEnvironment;

  const ORG = 'org-douala';
  const EMP = 'emp-1';
  const OWNER = 'owner-uid';
  const ADMIN = 'admin-uid';
  const MANAGER = 'manager-uid';
  const STAFF = 'staff-uid';
  const EMPLOYEE = 'employee-uid';
  const STRANGER = 'stranger-uid';

  const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
  const folder = `organizations/${ORG}/employees/${EMP}/documents`;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'demo-zebron',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
      storage: { host: '127.0.0.1', port: 9199, rules: fs.readFileSync('storage.rules', 'utf8') },
    });
  });

  afterEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.clearStorage();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  async function seed(): Promise<void> {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      const roles: Record<string, string> = { [OWNER]: 'org_owner', [ADMIN]: 'org_admin', [MANAGER]: 'org_manager', [STAFF]: 'org_staff' };
      for (const uid of [OWNER, ADMIN, MANAGER, STAFF, EMPLOYEE, STRANGER]) {
        await setDoc(doc(db, `users/${uid}`), { platformRole: 'user' });
      }
      for (const [uid, role] of Object.entries(roles)) {
        await setDoc(doc(db, `organizationMemberships/${uid}_${ORG}`), { active: true, role, organizationId: ORG, userId: uid });
      }
      await setDoc(doc(db, `organizations/${ORG}/employees/${EMP}`), { name: 'Aïcha', userId: EMPLOYEE });
      const storage = context.storage();
      for (const type of ['contract', 'id', 'pay', 'certificate']) {
        await uploadBytes(ref(storage, `${folder}/${type}/a.pdf`), PDF, { contentType: 'application/pdf' });
      }
    });
  }

  const storage = (uid: string) => testEnv.authenticatedContext(uid).storage();
  const upload = (uid: string, path: string, contentType = 'application/pdf') => uploadBytes(ref(storage(uid), path), PDF, { contentType });

  it('lets owners and administrators upload, open and delete every type', async () => {
    await seed();
    for (const uid of [OWNER, ADMIN]) {
      await assertSucceeds(getBytes(ref(storage(uid), `${folder}/id/a.pdf`)));
      await assertSucceeds(getBytes(ref(storage(uid), `${folder}/pay/a.pdf`)));
      await assertSucceeds(upload(uid, `${folder}/contract/${uid}.pdf`));
      await assertSucceeds(upload(uid, `${folder}/id/${uid}.jpg`, 'image/jpeg'));
    }
    await assertSucceeds(deleteObject(ref(storage(ADMIN), `${folder}/certificate/a.pdf`)));
  });

  it('lets managers open all but pay and ID documents, and change nothing', async () => {
    await seed();
    await assertSucceeds(getBytes(ref(storage(MANAGER), `${folder}/contract/a.pdf`)));
    await assertSucceeds(getBytes(ref(storage(MANAGER), `${folder}/certificate/a.pdf`)));
    await assertFails(getBytes(ref(storage(MANAGER), `${folder}/id/a.pdf`)));
    await assertFails(getBytes(ref(storage(MANAGER), `${folder}/pay/a.pdf`)));
    await assertFails(upload(MANAGER, `${folder}/contract/m.pdf`));
    await assertFails(deleteObject(ref(storage(MANAGER), `${folder}/contract/a.pdf`)));
  });

  it('lets the employee open their own contract only', async () => {
    await seed();
    await assertSucceeds(getBytes(ref(storage(EMPLOYEE), `${folder}/contract/a.pdf`)));
    await assertFails(getBytes(ref(storage(EMPLOYEE), `${folder}/certificate/a.pdf`)));
    await assertFails(getBytes(ref(storage(EMPLOYEE), `${folder}/pay/a.pdf`)));
    await assertFails(upload(EMPLOYEE, `${folder}/contract/mine.pdf`));
  });

  it('keeps staff and strangers out', async () => {
    await seed();
    for (const uid of [STAFF, STRANGER]) {
      await assertFails(getBytes(ref(storage(uid), `${folder}/contract/a.pdf`)));
      await assertFails(upload(uid, `${folder}/contract/x.pdf`));
    }
  });

  it('takes PDF and pictures up to 10 MB in a known type folder only', async () => {
    await seed();
    await assertFails(upload(OWNER, `${folder}/contract/page.html`, 'text/html'));
    await assertFails(upload(OWNER, `${folder}/contract/letter.docx`, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'));
    await assertFails(upload(OWNER, `${folder}/secret/a.pdf`));
    await assertFails(
      uploadBytes(ref(storage(OWNER), `${folder}/contract/big.pdf`), new Uint8Array(10 * 1024 * 1024 + 1), { contentType: 'application/pdf' }),
    );
  });

  it('never overwrites a file in place', async () => {
    await seed();
    await assertFails(upload(OWNER, `${folder}/contract/a.pdf`));
  });
});
