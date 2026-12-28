/**
 * aboutPageAction (functions/src/about-page.ts) against the Firestore emulator:
 *
 *   npx firebase emulators:exec --only firestore --project zebron-test \
 *     "npx vitest run tests/integration/about-page.test.ts"
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const files = vi.hoisted(() => new Map<string, { bytes: Buffer; created: number }>());
vi.mock('../../functions/node_modules/firebase-admin/lib/esm/storage/index.js', () => {
  const file = (name: string) => ({
    name,
    get metadata() { return { timeCreated: new Date(files.get(name)!.created).toISOString() }; },
    save: async (bytes: Buffer) => void files.set(name, { bytes, created: Date.now() }),
    delete: async () => void files.delete(name),
    download: async () => [files.get(name)!.bytes],
  });
  const under = (prefix: string) => [...files.keys()].filter((name) => name.startsWith(prefix));
  return {
    getStorage: () => ({ bucket: () => ({
      file, getFiles: async ({ prefix }: { prefix: string }) => [under(prefix).map(file)],
      deleteFiles: async ({ prefix }: { prefix: string }) => under(prefix).forEach((name) => files.delete(name)),
    }) }),
  };
});

import { getFirestore } from '../../functions/node_modules/firebase-admin/lib/firestore';
import { aboutPageAction } from '../../functions/src/about-page';

type Any = any;
const ORG = 'org_about';
const call = (uid: string | null, op: string, data: Record<string, unknown> = {}, organizationId = ORG): Promise<Any> =>
  (aboutPageAction as Any).run({ auth: uid ? { uid, token: { name: uid } } : undefined, data: { organizationId, op, ...data }, rawRequest: {} });
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: Any) {
    return String(error?.details?.id ?? error?.code ?? error);
  }
  throw new Error('Expected a refusal');
}
const db = () => getFirestore();
const org = () => db().doc(`organizations/${ORG}`);
const view = async () => (await org().collection('aboutViews').doc('staff').get()).data() as Any;
const shown = async () => ((await view()).tabs as Any[]).flatMap((tab) => tab.sections.map((section: Any) => section.id));
const section = (page: Any, id: string) => page.sections.find((item: Any) => item.id === id);
const content = (en: string, more = {}) => ({ title: { en: 'Title', fr: 'Titre' }, text: { en, fr: '' }, ...more });
const save = (uid: string, page: Any, id: string, text: string, more = {}, publish = false) =>
  call(uid, 'saveSection', { sectionId: id, revision: section(page, id).revision, content: content(text, more), publish });
const JPEG = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 1]).toString('base64')}`;

describe('aboutPageAction', () => {
  let page: Any;
  beforeEach(async () => {
    files.clear();
    await Promise.all(['organizations', 'organizationMemberships', 'users'].map((name) => db().recursiveDelete(db().collection(name))));
    await getFirestore('zebron-pos').recursiveDelete(getFirestore('zebron-pos').doc(`tenants/${ORG}`));
    await org().set({ name: 'School', status: 'active' });
    for (const [uid, role] of [['owner', 'org_owner'], ['admin', 'org_admin'], ['manager', 'org_manager'], ['head', 'org_staff'], ['pupil', 'org_member']]) {
      await db().doc(`organizationMemberships/${uid}_${ORG}`).set({ userId: uid, organizationId: ORG, active: true, role });
      await db().doc(`users/${uid}`).set({ displayName: `Name ${uid}` });
    }
    page = await call('owner', 'start', { template: 'school' });
  });

  it('is for owners, administrators and the editors they name', async () => {
    for (const op of ['load', 'start', 'publish', 'versions', 'addPhoto', 'people', 'setEditors']) {
      expect(await refusal(call(null, op))).toBe('unauthenticated');
      expect(await refusal(call('stranger', op))).toBe('permission-denied');
      for (const uid of ['manager', 'head', 'pupil']) expect(await refusal(call(uid, op))).toBe('ZPLT-ABT-001');
    }
    // By name, without owners and administrators, who may write already.
    const { people } = await call('admin', 'people');
    expect(people).toContainEqual({ uid: 'head', name: 'Name head' });
    expect(people.map((person: { uid: string }) => person.uid)).not.toContain('owner');
    expect((await call('admin', 'setEditors', { uids: ['head'] })).setup.editors).toEqual([{ uid: 'head', name: 'Name head' }]);
    expect((await view()).editors).toEqual(['head']);
    const loaded = await call('head', 'load');
    expect(loaded.mayNameEditors).toBe(false);
    await save('head', loaded, 'mission', 'Written by the head', {}, true);
    expect(await shown()).toEqual(['mission']);
    for (const op of ['people', 'setEditors']) expect(await refusal(call('head', op, { uids: ['head', 'pupil'] }))).toBe('ZPLT-ABT-001');
    expect(await refusal(call('owner', 'setEditors', { uids: ['stranger'] }))).toBe('ZPLT-ABT-018');
    await db().doc(`organizationMemberships/head_${ORG}`).update({ active: false });
    expect(await refusal(call('head', 'load'))).toBe('permission-denied');
  });

  it('starts once: a second start changes nothing', async () => {
    await save('owner', page, 'mission', 'Mine', {}, true);
    const again = await call('admin', 'start', { template: 'organization' });
    expect(again.setup.template).toBe('school');
    expect(section(again, 'mission').published.text.en).toBe('Mine');
  });

  it('keeps a draft away from staff until it is published', async () => {
    page = await save('owner', page, 'mission', 'Draft');
    expect(await shown()).toEqual([]);
    page = await call('owner', 'publish');
    expect(await shown()).toEqual(['mission']);
    page = await save('owner', page, 'mission', 'Later');
    expect(JSON.stringify(await view())).not.toContain('Later');
  });

  it('refuses a save on top of someone else’s, and not after a mere move', async () => {
    await save('admin', page, 'mission', 'First');
    expect(await refusal(save('owner', page, 'mission', 'Second'))).toBe('ZPLT-ABT-002');
    await call('admin', 'arrangeSection', { sectionId: 'vision', move: 'down' });
    await save('owner', page, 'vision', 'Fine');
  });

  it('takes a hidden, restricted or deleted section off at once, and brings it back', async () => {
    await save('owner', page, 'mission', 'Text', {}, true);
    for (const [off, on] of [[{ hidden: true }, { hidden: false }], [{ audience: 'editors' }, { audience: 'staff' }]]) {
      await call('owner', 'arrangeSection', { sectionId: 'mission', ...off });
      expect(await shown()).toEqual([]);
      await call('owner', 'arrangeSection', { sectionId: 'mission', ...on });
      expect(await shown()).toEqual(['mission']);
    }
    await call('owner', 'deleteSection', { sectionId: 'mission' });
    expect(await shown()).toEqual([]);
    expect(await refusal(call('owner', 'deleteSection', { sectionId: 'mission' }))).toBe('ZPLT-ABT-003');
    await call('owner', 'restoreSection', { sectionId: 'mission' });
    expect(await shown()).toEqual(['mission']);
  });

  it('switches the whole page off and on, by owners and administrators only', async () => {
    const flag = async () => (await org().get()).get('aboutPage');
    expect(await flag()).toBe('on');
    // The kind chosen at the start names the page everywhere; an older page gets it when an editor opens it.
    const kind = async () => (await org().get()).get('aboutPageKind');
    const chosen = page.setup.template;
    expect(await kind()).toBe(chosen);
    await org().update({ aboutPageKind: null });
    await call('owner', 'load');
    expect(await kind()).toBe(chosen);
    await call('owner', 'setEditors', { uids: ['head'] });
    page = await save('owner', page, 'mission', 'Text', {}, true);
    for (const uid of ['head', 'manager']) expect(await refusal(call(uid, 'switchPage', { on: false }))).toBe('ZPLT-ABT-001');
    await call('admin', 'switchPage', { on: false });
    expect(await flag()).toBe('off');
    expect(await view()).toMatchObject({ off: true, tabs: [] });
    // The editors go on: what they publish shows once the page is on again.
    page = await save('head', page, 'vision', 'Later', {}, true);
    expect(await shown()).toEqual([]);
    await call('owner', 'switchPage', { on: true });
    expect(await flag()).toBe('on');
    expect(await shown()).toEqual(['mission', 'vision']);
  });

  it('adds, orders and removes tabs and sections of its own', async () => {
    page = await call('owner', 'addTab', { title: { en: 'Sport', fr: '' } });
    const tab = page.setup.tabs.at(-1).id;
    page = await call('owner', 'addSection', { tabId: tab, title: { en: 'Football', fr: '' }, kind: 'text' });
    page = await call('owner', 'addSection', { tabId: tab, title: { en: 'Dance', fr: '' }, kind: 'text' });
    const [football, dance] = page.sections.filter((item: Any) => item.tab === tab).map((item: Any) => item.id);
    page = await save('owner', page, football, 'F', {}, true);
    page = await save('owner', page, dance, 'D', {}, true);
    await call('owner', 'arrangeSection', { sectionId: dance, move: 'up' });
    expect(await shown()).toEqual([dance, football]);
    expect(await refusal(call('owner', 'deleteTab', { tabId: tab }))).toBe('ZPLT-ABT-015');
    for (const id of [football, dance]) await call('owner', 'deleteSection', { sectionId: id });
    page = await call('owner', 'deleteTab', { tabId: tab });
    expect(page.setup.tabs).toHaveLength(4);
    page = await call('owner', 'restoreSection', { sectionId: dance });
    expect(section(page, dance).tab).toBe('who');
  });

  it('keeps every version of the rules, unchanged, and none of a draft or of the same text', async () => {
    page = await save('owner', page, 'uniform', 'Blue', {}, true);
    page = await save('owner', page, 'uniform', 'Blue', {}, true);
    page = await save('owner', page, 'uniform', 'Green');
    page = await save('owner', page, 'uniform', 'Red', {}, true);
    const { versions } = await call('owner', 'versions', { sectionId: 'uniform' });
    expect(versions.map((item: Any) => [item.version, item.content.text.en])).toEqual([[2, 'Red'], [1, 'Blue']]);
    page = await save('owner', page, 'mission', 'Text', {}, true);
    expect((await call('owner', 'versions', { sectionId: 'mission' })).versions).toEqual([]);
  });

  it('keeps photos in use and removes the others', async () => {
    const add = async (id = 'photos') => (await call('owner', 'addPhoto', { sectionId: id, photo: JPEG })).file as string;
    const [one, two] = [await add(), await add()];
    const path = (file: string) => `organizations/${ORG}/about/staff/${file}`;
    const photos = (...list: string[]) => ({ photos: list.map((file) => ({ file, width: 4, height: 3, caption: { en: 'The yard', fr: '' } })) });
    page = await save('owner', page, 'photos', '', photos(one), true);
    page = await save('owner', page, 'photos', '', photos(two));
    expect(files.has(path(one))).toBe(true); // still on the published page
    page = await call('owner', 'publish');
    expect([files.has(path(one)), files.has(path(two))]).toEqual([false, true]);
    // Sent and never saved: goes after a day.
    const lost = await add();
    files.get(path(lost))!.created -= 2 * 86_400_000;
    page = await save('owner', page, 'photos', 'x', photos(two));
    expect(files.has(path(lost))).toBe(false);
    expect(await refusal(call('owner', 'addPhoto', { sectionId: 'photos', photo: 'data:image/svg+xml;base64,PHN2Zz4=' }))).toBe('ZPLT-ABT-019');
    expect(await refusal(call('owner', 'addPhoto', { sectionId: 'none', photo: JPEG }))).toBe('ZPLT-ABT-003');
  });

  it('removes a section for good after 30 days, with its versions and photos', async () => {
    const { file } = await call('owner', 'addPhoto', { sectionId: 'uniform', photo: JPEG });
    await save('owner', page, 'uniform', 'Blue', { photos: [{ file, width: 1, height: 1 }] }, true);
    await call('owner', 'deleteSection', { sectionId: 'uniform' });
    expect(section(await call('owner', 'load'), 'uniform')).toBeTruthy();
    await org().collection('aboutSections').doc('uniform').update({ deletedAt: Date.now() - 31 * 86_400_000 });
    expect(section(await call('owner', 'load'), 'uniform')).toBeUndefined();
    expect([files.size, (await org().collection('aboutVersions').get()).size]).toEqual([0, 0]);
  });

  it('lets a plain member read only with a role in a school, and only photos on the page', async () => {
    const [shownPhoto, draftPhoto] = [(await call('owner', 'addPhoto', { sectionId: 'photos', photo: JPEG })).file, (await call('owner', 'addPhoto', { sectionId: 'photos', photo: JPEG })).file];
    await save('owner', page, 'photos', '', { photos: [{ file: shownPhoto, width: 1, height: 1 }] }, true);
    expect(await refusal(call('pupil', 'read'))).toBe('ZPLT-ABT-021');
    const tenant = getFirestore('zebron-pos').doc(`tenants/${ORG}`);
    await tenant.set({ educore: true });
    await tenant.collection('schools').doc('s1').set({ name: 'S' });
    expect(await refusal(call('pupil', 'read'))).toBe('ZPLT-ABT-021');
    await tenant.collection('schools').doc('s1').collection('staff').doc('pupil').set({ roles: ['teacher'] });
    expect((await call('pupil', 'read')).view.tabs).toHaveLength(1);
    expect((await call('pupil', 'photo', { file: shownPhoto })).photo).toBe(JPEG);
    expect(await refusal(call('pupil', 'photo', { file: draftPhoto }))).toBe('ZPLT-ABT-003');
    expect(await refusal(call('pupil', 'load'))).toBe('ZPLT-ABT-001');
  });

  it('is closed for a suspended organization, and never touches another one', async () => {
    await org().update({ status: 'suspended' });
    expect(await refusal(call('owner', 'load'))).toBe('ZPLT-ABT-020');
    expect(await refusal(call('owner', 'load', {}, 'org_other'))).toBe('permission-denied');
  });

  it('records who did what, without the text', async () => {
    await save('owner', page, 'mission', 'PRIVATE TEXT', {}, true);
    const log = (await org().collection('auditLogs').get()).docs.map((doc) => doc.data());
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ action: 'published', entityType: 'about_page', actorId: 'owner' });
    expect(JSON.stringify(log)).not.toContain('PRIVATE');
  });
});
