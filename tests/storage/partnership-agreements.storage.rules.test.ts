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
 * storage.rules, partnership-agreements/{agreementId}/{file}: the signed
 * file of a Business Operations → Partnerships agreement. Same people as
 * the Firestore record: platform administrators, and for a restricted
 * agreement only those named in accessUids.
 *
 * Needs the Firestore and Storage emulators (the rules read the record):
 *   npx firebase emulators:exec --only firestore,storage --project demo-zebron \
 *     "npx vitest run tests/storage/partnership-agreements.storage.rules.test.ts"
 */
describe('Zebron Storage Rules - Partnership agreement files', () => {
  let testEnv: RulesTestEnvironment;

  const ADMIN_NAMED = 'admin-named-uid';
  const ADMIN_OTHER = 'admin-other-uid';
  const MEMBER = 'member-uid';

  const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'demo-zebron',
      firestore: {
        host: '127.0.0.1',
        port: 8080,
        rules: fs.readFileSync('firestore.rules', 'utf8'),
      },
      storage: {
        host: '127.0.0.1',
        port: 9199,
        rules: fs.readFileSync('storage.rules', 'utf8'),
      },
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
      await setDoc(doc(db, `users/${ADMIN_NAMED}`), { platformRole: 'platform-admin' });
      await setDoc(doc(db, `users/${ADMIN_OTHER}`), { platformRole: 'platform-admin' });
      await setDoc(doc(db, `users/${MEMBER}`), { platformRole: 'user' });
      await setDoc(doc(db, 'partnershipAgreements/open'), { id: 'open', restricted: false, accessUids: [] });
      await setDoc(doc(db, 'partnershipAgreements/secret'), {
        id: 'secret',
        restricted: true,
        accessUids: [ADMIN_NAMED],
      });

      const storage = context.storage();
      await uploadBytes(ref(storage, 'partnership-agreements/open/signed.pdf'), PDF, { contentType: 'application/pdf' });
      await uploadBytes(ref(storage, 'partnership-agreements/secret/signed.pdf'), PDF, { contentType: 'application/pdf' });
    });
  }

  function storage(uid: string) {
    return testEnv.authenticatedContext(uid).storage();
  }

  it('lets administrators upload and read the file of an agreement that is not restricted', async () => {
    await seed();

    await assertSucceeds(getBytes(ref(storage(ADMIN_OTHER), 'partnership-agreements/open/signed.pdf')));
    await assertSucceeds(
      uploadBytes(ref(storage(ADMIN_OTHER), 'partnership-agreements/open/v2.pdf'), PDF, { contentType: 'application/pdf' }),
    );
  });

  it('keeps members out', async () => {
    await seed();

    await assertFails(getBytes(ref(storage(MEMBER), 'partnership-agreements/open/signed.pdf')));
    await assertFails(
      uploadBytes(ref(storage(MEMBER), 'partnership-agreements/open/x.pdf'), PDF, { contentType: 'application/pdf' }),
    );
  });

  it('shows the file of a restricted agreement only to the administrators named on it', async () => {
    await seed();

    await assertSucceeds(getBytes(ref(storage(ADMIN_NAMED), 'partnership-agreements/secret/signed.pdf')));
    await assertFails(getBytes(ref(storage(ADMIN_OTHER), 'partnership-agreements/secret/signed.pdf')));
    await assertFails(deleteObject(ref(storage(ADMIN_OTHER), 'partnership-agreements/secret/signed.pdf')));
    await assertFails(
      uploadBytes(ref(storage(ADMIN_OTHER), 'partnership-agreements/secret/v2.pdf'), PDF, { contentType: 'application/pdf' }),
    );
  });

  it('needs the agreement record first, and a PDF, image or Word file', async () => {
    await seed();

    await assertFails(
      uploadBytes(ref(storage(ADMIN_OTHER), 'partnership-agreements/no-record/signed.pdf'), PDF, {
        contentType: 'application/pdf',
      }),
    );
    await assertFails(
      uploadBytes(ref(storage(ADMIN_OTHER), 'partnership-agreements/open/script.html'), PDF, { contentType: 'text/html' }),
    );
  });
});
