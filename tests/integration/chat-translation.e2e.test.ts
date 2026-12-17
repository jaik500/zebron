import { createRequire } from 'node:module';

import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

/**
 * Translating chat messages against the real functions and the Firestore
 * emulator. A stand-in replaces Google, so nothing is sent or charged.
 *
 * Run it with:
 *   npx firebase emulators:exec --only firestore,auth --project zebron-test
 *     "npx vitest run tests/integration/chat-translation.e2e.test.ts"
 */
const emulated = !!process.env['FIRESTORE_EMULATOR_HOST'];
const requireFromFunctions = createRequire(new URL('../../functions/package.json', import.meta.url));

describe.skipIf(!emulated)('translating a chat message', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let db: any;
  let functions: typeof import('../../functions/src/chat-translation');
  let actions: typeof import('../../functions/src/chat-message-actions');
  let policy: typeof import('../../functions/src/chat-translation-policy');
  let calls = 0;
  const google = async (text: string) => {
    calls += 1;
    return { text: `EN(${text})`, source: 'fr' };
  };
  const path = (id: string) => `communityConversations/c1/messages/${id}`;
  const ask = (uid: string | undefined, messageId = 'm1', provider = google, target = 'en') =>
    functions.translateMessage(uid, { conversationId: 'c1', messageId, target }, provider);
  const monthRef = () => db.doc(`translationUsage/${policy.quotaDay().slice(0, 7)}`);

  beforeAll(async () => {
    process.env['GCLOUD_PROJECT'] ??= 'zebron-test';
    functions = await import('../../functions/src/chat-translation');
    actions = await import('../../functions/src/chat-message-actions');
    policy = await import('../../functions/src/chat-translation-policy');
    db = requireFromFunctions('firebase-admin/firestore').getFirestore();
  });

  beforeEach(async () => {
    calls = 0;
    for (const name of ['communityConversations', 'translationUsage', 'translationUsageDaily']) {
      await db.recursiveDelete(db.collection(name));
    }
    await db.doc('communityConversations/c1').set({ participantIds: ['amina', 'ben'], unreadCounts: {} });
    await db.doc(path('m1')).set({ senderId: 'amina', content: 'Bonjour', type: 'text', status: 'sent', readBy: ['amina'], createdAt: new Date() });
    await db.doc(path('link')).set({ senderId: 'amina', content: 'https://zebron.org', type: 'text', status: 'sent', createdAt: new Date(0) });
  });

  it('translates once, and gives the other person the saved translation', async () => {
    expect(await ask('ben')).toEqual({ text: 'EN(Bonjour)', source: 'fr', target: 'en', same: false });
    expect((await ask('amina')).text).toBe('EN(Bonjour)');
    expect(calls).toBe(1);
    expect((await monthRef().get()).get('characters')).toBe(7);
    // Another language is another translation; French is what it was written in.
    expect((await ask('ben', 'm1', google, 'fr')).same).toBe(true);
    expect(calls).toBe(2);
  });

  it('refuses people outside the conversation, visitors, other languages and messages without words', async () => {
    await expect(ask('mallory')).rejects.toThrow("You aren't in this conversation.");
    await expect(ask(undefined)).rejects.toThrow('Sign in');
    await expect(ask('ben', 'm1', google, 'de')).rejects.toThrow('a language');
    await expect(ask('ben', 'none')).rejects.toThrow('no longer exists');
    await expect(ask('ben', 'link')).rejects.toThrow('nothing to translate');
    expect(calls).toBe(0);
  });

  it('stops before the free limit, sending nothing to Google', async () => {
    const limit = functions.translationMonthlyLimit();
    await monthRef().set({ characters: limit - 6 });
    await expect(ask('ben')).rejects.toThrow(policy.QUOTA_MONTH_MESSAGE);
    await monthRef().set({ characters: 0 });
    await db.doc(`translationUsageDaily/${policy.quotaDay()}_ben`).set({ characters: policy.DAILY_CHARACTERS_PER_PERSON });
    await expect(ask('ben')).rejects.toThrow(policy.QUOTA_DAY_MESSAGE);
    expect(calls).toBe(0);
    expect((await ask('amina')).text).toBe('EN(Bonjour)');
  });

  it('people translating at the same moment cannot pass the limit together', async () => {
    const limit = functions.translationMonthlyLimit();
    await Promise.all([1, 2, 3, 4].map((n) => db.doc(path(`p${n}`)).set({ senderId: 'amina', content: 'Bonjour', status: 'sent' })));
    await monthRef().set({ characters: limit - 14 });
    const results = await Promise.allSettled([1, 2, 3, 4].map((n) => ask('ben', `p${n}`)));
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(2);
    expect((await monthRef().get()).get('characters')).toBe(limit);
  });

  it('gives the characters back when Google refuses, but not after a time-out', async () => {
    const refuse = async () => { throw new functions.TranslationRefused('HTTP 403'); };
    await expect(ask('ben', 'm1', refuse)).rejects.toThrow('not available right now');
    expect((await monthRef().get()).get('characters')).toBe(0);
    const timeOut = async () => { throw new Error('timeout'); };
    await expect(ask('ben', 'm1', timeOut)).rejects.toThrow('not available right now');
    expect((await monthRef().get()).get('characters')).toBe(7);
  });

  it('deleting for everyone removes translations, even one still being made', async () => {
    const remove = () => (actions.deleteChatMessage as unknown as { run: (request: unknown) => Promise<unknown> })
      .run({ auth: { uid: 'amina' }, data: { conversationId: 'c1', messageId: 'm1', forEveryone: true } });
    const saved = async () => (await db.collection(`${path('m1')}/translations`).get()).size;

    await ask('ben');
    expect(await saved()).toBe(1);
    await remove();
    expect(await saved()).toBe(0);
    await expect(ask('ben')).rejects.toThrow('no longer exists');

    await db.doc(path('m1')).set({ senderId: 'amina', content: 'Bonjour', type: 'text', status: 'sent', readBy: ['amina'], createdAt: new Date() });
    const slow = async (text: string) => { await remove(); return google(text); };
    await expect(ask('ben', 'm1', slow)).rejects.toThrow('no longer exists');
    expect(await saved()).toBe(0);
  });
});
