import { afterAll, beforeAll, describe, it } from 'vitest';

import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage';

import fs from 'node:fs';

/**
 * storage.rules, organizations/{org}/inventory/{item}/{person}/{file}
 * (ZEB-INV-ARC-001): condition photos. Managers and above open all, a person
 * the ones of their own equipment; nobody writes from the browser.
 *
 *   npx firebase emulators:exec --only firestore,storage --project demo-zebron \
 *     "npx vitest run tests/storage/inventory-photos.storage.rules.test.ts"
 */
describe('Zebron Storage Rules - Inventory photos', () => {
  let testEnv: RulesTestEnvironment;
  const ORG = 'org-inventory-photos';
  const JPEG = new Uint8Array([0xff, 0xd8, 0xff]);
  const mine = `organizations/${ORG}/inventory/ci-1/person-uid/event-1.jpg`;
  const none = `organizations/${ORG}/inventory/ci-2/none/event-2.jpg`;
  const file = (uid: string | null, path: string) => ref((uid ? testEnv.authenticatedContext(uid) : testEnv.unauthenticatedContext()).storage(), path);

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'demo-zebron',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
      storage: { host: '127.0.0.1', port: 9199, rules: fs.readFileSync('storage.rules', 'utf8') },
    });
    await testEnv.withSecurityRulesDisabled(async (context) => {
      for (const [uid, role] of [['inv-manager', 'org_manager'], ['inv-staff', 'org_staff'], ['person-uid', 'org_member']]) {
        await setDoc(doc(context.firestore(), `organizationMemberships/${uid}_${ORG}`), { active: true, organizationId: ORG, userId: uid, role });
      }
      for (const path of [mine, none]) await uploadBytes(ref(context.storage(), path), JPEG, { contentType: 'image/jpeg' });
    });
  });
  afterAll(async () => {
    await testEnv.clearStorage();
    await testEnv.cleanup();
  });

  it('lets managers open every photo and a person their own', async () => {
    await assertSucceeds(getBytes(file('inv-manager', mine)));
    await assertSucceeds(getBytes(file('inv-manager', none)));
    await assertSucceeds(getBytes(file('person-uid', mine)));
  });
  it('refuses everyone else', async () => {
    await assertFails(getBytes(file('person-uid', none)));
    await assertFails(getBytes(file('inv-staff', mine)));
    await assertFails(getBytes(file('stranger', mine)));
    await assertFails(getBytes(file(null, mine)));
  });
  it('refuses writing and deleting, also for managers and the person', async () => {
    for (const uid of ['inv-manager', 'person-uid']) {
      await assertFails(uploadBytes(file(uid, `organizations/${ORG}/inventory/ci-1/${uid}/new.jpg`), JPEG, { contentType: 'image/jpeg' }));
      await assertFails(deleteObject(file(uid, mine)));
    }
  });
});
