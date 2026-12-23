import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Management dashboard rollups (insightsDaily, firestore.rules): written only
 * by the web server (Admin SDK); only platform administrators read them.
 */
describe('Zebron Firestore Security Rules - Management dashboard rollups', () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'insightsDaily/2026-12-22'), { day: '2026-12-22', d: { CM: { visits: 3 } } });
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  const guest = () => testEnv.unauthenticatedContext().firestore();
  const member = () => testEnv.authenticatedContext('member', { zv: 1 }).firestore();
  const orgAdmin = () => testEnv.authenticatedContext('org-admin', { zv: 1, zorg: { acme: 'org_owner' } }).firestore();
  const admin = () => testEnv.authenticatedContext('platform-admin', { zv: 1, zpa: true }).firestore();

  it('lets only platform administrators read', async () => {
    await assertFails(getDoc(doc(guest(), 'insightsDaily/2026-12-22')));
    await assertFails(getDoc(doc(member(), 'insightsDaily/2026-12-22')));
    await assertFails(getDocs(collection(orgAdmin(), 'insightsDaily')));
    await assertSucceeds(getDoc(doc(admin(), 'insightsDaily/2026-12-22')));
    await assertSucceeds(getDocs(collection(admin(), 'insightsDaily')));
  });

  it('lets no browser write, not even a platform administrator', async () => {
    await assertFails(setDoc(doc(guest(), 'insightsDaily/2026-12-23'), { d: { US: { visits: 999 } } }));
    await assertFails(setDoc(doc(member(), 'insightsDaily/2026-12-22'), { d: { US: { visits: 999 } } }, { merge: true }));
    await assertFails(setDoc(doc(admin(), 'insightsDaily/2026-12-22'), { d: {} }));
    await assertFails(deleteDoc(doc(admin(), 'insightsDaily/2026-12-22')));
  });

  it('keeps dashboard layouts to their owner', async () => {
    const path = 'users/platform-admin/preferences/insightsDashboards';
    const layout = { dashboards: [{ id: 'main', name: 'Top management', widgets: [] }], defaultId: 'main', updatedAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(admin(), path), layout));
    await assertSucceeds(getDoc(doc(admin(), path)));
    await assertFails(getDoc(doc(member(), path)));
    await assertFails(setDoc(doc(member(), path), layout));
    await assertFails(setDoc(doc(admin(), path), { ...layout, extra: true }));
    await assertFails(setDoc(doc(admin(), path), { ...layout, defaultId: '' }));
    await assertFails(setDoc(doc(admin(), path), { ...layout, dashboards: Array.from({ length: 11 }, () => ({})) }));
    await assertFails(setDoc(doc(admin(), path), { ...layout, updatedAt: 1 }));
  });

  it('keeps any dashboard area layouts (dashboards_<area>) to their owner', async () => {
    const path = 'users/member/preferences/dashboards_example';
    const layout = { dashboards: [{ id: 'main', name: 'My overview', widgets: [] }], defaultId: 'main', updatedAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(member(), path), layout));
    await assertSucceeds(getDoc(doc(member(), path)));
    await assertFails(getDoc(doc(orgAdmin(), path)));
    await assertFails(setDoc(doc(orgAdmin(), path), layout));
    await assertFails(setDoc(doc(member(), path), { ...layout, extra: true }));
    await assertFails(setDoc(doc(member(), path), { ...layout, dashboards: Array.from({ length: 11 }, () => ({})) }));
    await assertFails(setDoc(doc(member(), 'users/member/preferences/dashboards_Bad-Key'), layout));
    await assertFails(setDoc(doc(member(), 'users/member/preferences/dashboards_'), layout));
  });
});
