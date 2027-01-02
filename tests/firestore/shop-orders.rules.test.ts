/**
 * No browser touches shop orders (ZEB-PLT-ARC-012). Their documents are in the
 * till's database, whose rules are in the zebron-pos repository: this reads
 * them from the folder next to this project when it is there.
 * ZEBRON_POS_RULES names another copy of the file.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RulesTestEnvironment, assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, describe, it } from 'vitest';

const places = [process.env['ZEBRON_POS_RULES'] ?? '', join(process.cwd(), '../zebron-pos/firestore.rules'), 'C:/Lessons/withDNS/zebron-pos/firestore.rules'];
const rules = places.find((path) => path && existsSync(path)) ?? '';
const SHOP = 'tenants/org_kolaba/stores/shop';
const PATHS = [`${SHOP}/online/page`, `${SHOP}/online/state`, `${SHOP}/shopOrders/order1`, 'shopPages/kolaba-market', 'shopCustomers/mireille', 'shopTimers/order1'];

describe.skipIf(!rules)('shop orders and the rules of the till’s database', () => {
  let env: RulesTestEnvironment;
  const as = (uid: string, role?: string) => env.authenticatedContext(uid, role ? { zorg: { org_kolaba: role } } : {}).firestore();

  beforeAll(async () => {
    env = await initializeTestEnvironment({ projectId: 'zebron-shop-rules-test', firestore: { rules: readFileSync(rules, 'utf8'), host: '127.0.0.1', port: Number((process.env['FIRESTORE_EMULATOR_HOST'] ?? ':8080').split(':')[1]) } });
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'tenants/org_kolaba'), { active: true, shopOrders: true, name: 'Kolaba' });
      await setDoc(doc(context.firestore(), SHOP), { name: 'Shop' });
      for (const path of PATHS) await setDoc(doc(context.firestore(), path), { customerUid: 'mireille', organizationId: 'org_kolaba' });
    });
  });
  afterAll(() => env?.cleanup());

  it('the store itself opens for its manager (the rules are really loaded)', async () => {
    await assertSucceeds(getDoc(doc(as('owner', 'org_owner'), SHOP)));
  });

  it.each(PATHS)('%s is closed to everybody', async (path) => {
    for (const db of [env.unauthenticatedContext().firestore(), as('mireille'), as('cashier', 'org_staff'), as('owner', 'org_owner')]) {
      await assertFails(getDoc(doc(db, path)));
      await assertFails(setDoc(doc(db, path), { total: 1 }));
      await assertFails(getDocs(collection(db, path.slice(0, path.lastIndexOf('/')))));
    }
  });
});
