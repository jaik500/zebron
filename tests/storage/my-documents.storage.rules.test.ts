import fs from 'node:fs';

import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { ref, uploadBytes } from 'firebase/storage';
import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';

/**
 * storage.rules, users/{uid}/documents/{documentId}/{fileName} (My documents).
 *   npx firebase emulators:exec --only firestore,storage --project demo-zebron \
 *     "npx vitest run tests/storage/my-documents.storage.rules.test.ts"
 */
describe('Zebron Storage Rules - My documents', () => {
  let testEnv: RulesTestEnvironment;
  const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  const MB = 1024 * 1024;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'demo-zebron',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
      storage: { host: '127.0.0.1', port: 9199, rules: fs.readFileSync('storage.rules', 'utf8') },
    });
  });
  afterEach(() => testEnv.clearStorage());
  afterAll(() => testEnv.cleanup());

  const upload = (uid: string | null, name: string, size: number, contentType: string) => {
    const context = uid ? testEnv.authenticatedContext(uid) : testEnv.unauthenticatedContext();
    return uploadBytes(ref(context.storage(), `users/ada/documents/doc1/${name}`), new Uint8Array(size), { contentType });
  };

  it('lets the owner add PowerPoint files up to 30 MB', async () => {
    await assertSucceeds(upload('ada', 'a.pptx', 1000, PPTX));
    await assertSucceeds(upload('ada', 'b.ppt', 30 * MB, 'application/vnd.ms-powerpoint'));
    await assertFails(upload('ada', 'c.pptx', 30 * MB + 1, PPTX));
  });

  it('keeps other people and other types out, and a PowerPoint file cannot be replaced', async () => {
    await assertFails(upload('bob', 'a.pptx', 1000, PPTX));
    await assertFails(upload(null, 'a.pptx', 1000, PPTX));
    await assertFails(upload('ada', 'a.pptm', 1000, 'application/vnd.ms-powerpoint.presentation.macroEnabled.12'));
    await assertSucceeds(upload('ada', 'once.pptx', 1000, PPTX));
    await assertFails(upload('ada', 'once.pptx', 1000, PPTX));
    await assertSucceeds(upload('ada', 'a.pdf', 1000, 'application/pdf'));
  });
});
