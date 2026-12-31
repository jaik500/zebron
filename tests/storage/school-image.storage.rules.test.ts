import { afterAll, beforeAll, describe, it } from 'vitest';

import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';
import { deleteObject, getBytes, listAll, ref, uploadBytes } from 'firebase/storage';

import fs from 'node:fs';

/**
 * storage.rules, organizations/{org}/schools/{file} (ZEB-EDU-ARC-001): the image
 * on the home of a school. Every member of the organization opens it,
 * never another organization's; nobody writes or lists it from the browser.
 *
 *   npx firebase emulators:exec --only firestore,storage --project demo-zebron \
 *     "npx vitest run tests/storage/school-image.storage.rules.test.ts"
 */
describe('Zebron Storage Rules - Image of a school', () => {
  let testEnv: RulesTestEnvironment;
  const JPEG = new Uint8Array([0xff, 0xd8, 0xff]);
  const mine = 'organizations/shop-a/schools/one.jpg';
  const theirs = 'organizations/shop-b/schools/two.jpg';
  /** The role is on the sign-in token, no membership is read. */
  const file = (role: string | null, path: string) =>
    ref((role ? testEnv.authenticatedContext(`till-${role}`, { zv: 1, zorg: { 'shop-a': role } }) : testEnv.unauthenticatedContext()).storage(), path);

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'demo-zebron',
      firestore: { host: '127.0.0.1', port: Number(process.env['FIRESTORE_EMULATOR_HOST']?.split(':')[1] ?? 8080), rules: fs.readFileSync('firestore.rules', 'utf8') },
      storage: { host: '127.0.0.1', port: Number(process.env['FIREBASE_STORAGE_EMULATOR_HOST']?.split(':')[1] ?? 9199), rules: fs.readFileSync('storage.rules', 'utf8') },
    });
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'organizationMemberships/old-token_shop-a'), { active: true, organizationId: 'shop-a', userId: 'old-token', role: 'org_staff' });
      for (const path of [mine, theirs]) await uploadBytes(ref(context.storage(), path), JPEG, { contentType: 'image/jpeg' });
    });
  });
  afterAll(async () => {
    await testEnv.clearStorage();
    await testEnv.cleanup();
  });

  it('every member opens the image of their school, a teacher too', async () => {
    for (const role of ['org_member', 'org_staff', 'org_manager', 'org_admin', 'org_owner']) await assertSucceeds(getBytes(file(role, mine)));
    await assertSucceeds(getBytes(ref(testEnv.authenticatedContext('old-token').storage(), mine)));
  });
  it('nobody else opens it', async () => {
    for (const role of ['org_member', 'org_owner']) await assertFails(getBytes(file(role, theirs)));
    await assertFails(getBytes(file(null, mine)));
  });
  it('nobody adds, replaces, removes or lists them from the browser', async () => {
    for (const role of ['org_staff', 'org_owner']) {
      await assertFails(uploadBytes(file(role, 'organizations/shop-a/schools/new.jpg'), JPEG, { contentType: 'image/jpeg' }));
      await assertFails(uploadBytes(file(role, mine), JPEG, { contentType: 'image/jpeg' }));
      await assertFails(deleteObject(file(role, mine)));
      await assertFails(listAll(file(role, 'organizations/shop-a/schools')));
    }
  });
});
