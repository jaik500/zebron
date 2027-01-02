import { afterAll, beforeAll, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import fs from 'node:fs';

/** organizations/{org}/settings/branding: color, background, logo and home page design. */
describe('Zebron Firestore Security Rules - Organization branding', () => {
  let testEnv: RulesTestEnvironment;
  const branding = (uid: string) => doc(testEnv.authenticatedContext(uid).firestore(), 'organizations/a/settings/branding');
  const save = (uid: string, extra: Record<string, unknown> = {}) =>
    setDoc(branding(uid), {
      accent: 'teal',
      background: 'plain',
      logoUrl: null,
      logoPath: null,
      appIconUrl: null,
      appIconPath: null,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
      ...extra,
    });

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-branding-rules-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, 'organizations/a'), { name: 'a', status: 'active' });
      for (const role of ['owner', 'admin', 'manager', 'staff', 'member']) {
        await setDoc(doc(db, `organizationMemberships/${role}_a`), { userId: role, organizationId: 'a', active: true, role: `org_${role}` });
      }
    });
  });
  afterAll(async () => {
    await testEnv.clearFirestore();
    await testEnv.cleanup();
  });

  it('lets owners and administrators choose each home page design, or none', async () => {
    for (const homeDesign of ['cards', 'list', 'icons', 'side', 'banner', 'top']) await assertSucceeds(save('owner', { homeDesign }));
    await assertSucceeds(save('admin', { homeDesign: 'icons' }));
    await assertSucceeds(save('admin'));
  });

  it('refuses an unknown design and other fields', async () => {
    for (const extra of [{ homeDesign: 'other' }, { homeDesign: null }, { homeDesign: ['list'] }, { layout: 'list' }]) await assertFails(save('owner', extra));
  });

  it('refuses managers, staff and members, who can read it', async () => {
    for (const uid of ['manager', 'staff', 'member']) {
      await assertFails(save(uid, { homeDesign: 'list' }));
      await assertSucceeds(getDoc(branding(uid)));
    }
  });
});
