import { afterAll, beforeAll, describe, it } from 'vitest';

import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteObject, getBytes, listAll, ref, uploadBytes } from 'firebase/storage';

import fs from 'node:fs';

/**
 * storage.rules, shopPictures/{org}/{file} (ZEB-PLT-ARC-012): the public copies
 * of product pictures. Everybody opens one; only the functions write or list.
 *
 *   npx firebase emulators:exec --only firestore,storage --project demo-zebron \
 *     "npx vitest run tests/storage/shop-pictures.storage.rules.test.ts"
 */
describe('Zebron Storage Rules - Pictures of a shop that takes orders', () => {
  let testEnv: RulesTestEnvironment;
  const JPEG = new Uint8Array([0xff, 0xd8, 0xff]);
  const shown = 'shopPictures/shop-a/one.jpg';
  const original = 'organizations/shop-a/products/one.jpg';
  const visitor = () => testEnv.unauthenticatedContext().storage();
  const owner = () => testEnv.authenticatedContext('owner', { zv: 1, zorg: { 'shop-a': 'org_owner' } }).storage();

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'demo-zebron',
      firestore: { host: '127.0.0.1', port: Number(process.env['FIRESTORE_EMULATOR_HOST']?.split(':')[1] ?? 8080), rules: fs.readFileSync('firestore.rules', 'utf8') },
      storage: { host: '127.0.0.1', port: Number(process.env['FIREBASE_STORAGE_EMULATOR_HOST']?.split(':')[1] ?? 9199), rules: fs.readFileSync('storage.rules', 'utf8') },
    });
    await testEnv.withSecurityRulesDisabled(async (context) => {
      for (const path of [shown, original]) await uploadBytes(ref(context.storage(), path), JPEG, { contentType: 'image/jpeg' });
    });
  });
  afterAll(async () => {
    await testEnv.clearStorage();
    await testEnv.cleanup();
  });

  it('everybody opens a picture that is shown, and not the original', async () => {
    await assertSucceeds(getBytes(ref(visitor(), shown)));
    await assertSucceeds(getBytes(ref(owner(), shown)));
    await assertFails(getBytes(ref(visitor(), original)));
  });
  it('nobody lists, adds, replaces or removes them from the browser', async () => {
    for (const storage of [visitor(), owner()]) {
      await assertFails(listAll(ref(storage, 'shopPictures/shop-a')));
      await assertFails(uploadBytes(ref(storage, 'shopPictures/shop-a/new.jpg'), JPEG, { contentType: 'image/jpeg' }));
      await assertFails(uploadBytes(ref(storage, shown), JPEG, { contentType: 'image/jpeg' }));
      await assertFails(deleteObject(ref(storage, shown)));
    }
  });
});
