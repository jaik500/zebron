/**
 * Till security (ZEB-POS-ARC-001, phase 1): one approved device per till,
 * "Can use the till", late sales and the changeover of existing shops, with
 * the real functions and script against the Firestore emulator.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/till-devices.test.ts"
 */
import { execFileSync } from 'node:child_process';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { deleteApp, getApps } from '../../functions/node_modules/firebase-admin/lib/app';
import { getFirestore } from '../../functions/node_modules/firebase-admin/lib/firestore';
import { inventoryAction } from '../../functions/src/inventory/inventory-action';
import { syncPosTenant, syncTillPerson } from '../../functions/src/pos-tenants';

const ORG = 'org_till';
const A = 'device-aaaaaaaaaaaa';
const B = 'device-bbbbbbbbbbbb';
type Result = Record<string, any>;

const call = (uid: string, op: string, data: Record<string, unknown> = {}) =>
  (inventoryAction as any).run({ auth: { uid, token: { name: uid } }, data: { organizationId: ORG, op, storeId: 'shop', ...data }, rawRequest: {} }) as Promise<Result>;
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: any) {
    return String(error?.details?.id ?? error?.code ?? error);
  }
  throw new Error('Expected a refusal');
}
const pos = () => getFirestore('zebron-pos');
const tenant = () => pos().doc(`tenants/${ORG}`);
const shop = (id = 'shop') => tenant().collection('stores').doc(id);
const data = async (path: string) => (await shop().collection(path.split('/')[0]).doc(path.split('/')[1]).get()).data() as Result;
const member = (uid: string) => getFirestore().doc(`organizationMemberships/${uid}_${ORG}`);
const approve = (deviceId: string, extra: object = {}, uid = 'manager') => call(uid, 'approveTill', { deviceId, till: 'C1', name: deviceId === A ? 'Counter' : 'Tablet', ...extra });

describe('till security', () => {
  beforeAll(() => {
    // Every test empties the database: only ever the emulator started for this run.
    if (!process.env['FIREBASE_EMULATOR_HUB']) throw new Error('Run this through firebase emulators:exec.');
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });
  beforeEach(async () => {
    const db = getFirestore();
    for (const database of [db, pos()]) await Promise.all((await database.listCollections()).map((collection) => database.recursiveDelete(collection)));
    await Promise.all([
      db.doc(`organizations/${ORG}`).set({ name: 'Shop', status: 'active', active: true, country: 'CM' }),
      db.doc(`organizations/${ORG}/applications/pos`).set({ status: 'active' }),
      ...['owner', 'admin', 'manager', 'staff', 'member'].map((role) => member(role).set({ userId: role, organizationId: ORG, role: `org_${role}`, active: true })),
    ]);
    await syncPosTenant(ORG);
    await shop().set({ name: 'Akwa shop' });
  });

  it('a new organization checks its devices and lets no staff in until they are chosen', async () => {
    expect((await tenant().get()).data()).toMatchObject({ tillStaff: {}, tillCheckOff: [] });
    expect(await refusal(approve(A, {}, 'staff'))).toBe('ZINV-ACC-003');
    expect(await approve(A)).toEqual({ till: 'C1', series: 'C1' });
    expect(await data(`tillDevices/${A}`)).toMatchObject({ till: 'C1', series: 'C1', state: 'active', name: 'Counter', approvedBy: 'manager' });
    expect(await data('registers/C1')).toMatchObject({ till: 'C1', series: 'C1', deviceId: A, lastSeq: 0 });
    expect(await refusal(approve(B, { till: 'c 1' }))).toBe('ZPOS-DEV-010');
    expect(await refusal(approve(B, { name: ' ' }))).toBe('ZPOS-DEV-011');
    expect(await refusal(approve('short'))).toBe('ZPOS-DEV-014');
  });

  it('a till moves only when asked, takes a new series, and a device that comes back keeps its own', async () => {
    await approve(A);
    await shop().collection('registers').doc('C1').update({ lastSeq: 7 });
    expect(await refusal(approve(B))).toBe('ZPOS-DEV-012');
    expect((await approve(B, { move: true }))['series']).toBe('C1B');
    expect((await data(`tillDevices/${A}`))['state']).toBe('replaced');
    expect(await data('registers/C1B')).toEqual({ till: 'C1', lastSeq: 0 });
    await shop().collection('registers').doc('C1B').update({ lastSeq: 3 });
    // The names C1 and C1B stay with their till.
    expect(await refusal(approve(A, { till: 'C1B' }))).toBe('ZPOS-DEV-013');
    expect((await approve(A, { move: true }))['series']).toBe('C1');
    expect(await data('registers/C1')).toMatchObject({ lastSeq: 7, deviceId: A });
    expect((await approve(B, { move: true }))['series']).toBe('C1B');
    expect((await data('registers/C1B'))['lastSeq']).toBe(3);
  });

  it('two managers at the same moment: one device gets the till', async () => {
    const results = await Promise.allSettled([approve(A), approve(B)]);
    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    const active = await shop().collection('tillDevices').where('state', '==', 'active').get();
    expect(active.size).toBe(1);
  });

  it('a device has one till: taking another frees the first', async () => {
    await approve(A);
    await approve(A, { till: 'C2' });
    expect((await data('registers/C1'))['deviceId']).toBe('');
    expect(await data(`tillDevices/${A}`)).toMatchObject({ till: 'C2', allSeries: { C1: 'C1', C2: 'C2' } });
    expect((await approve(B))['series']).toBe('C1B');
  });

  it('a till from before keeps its numbers only on the device that made them', async () => {
    await shop().collection('registers').doc('C1').set({ lastSeq: 40, lastReceiptNo: 'SHP-C1-000040' });
    expect((await approve(B))['series']).toBe('C1B');
    await shop().collection('registers').doc('C2').set({ lastSeq: 12 });
    expect((await approve(A, { till: 'C2', usedBefore: true }))['series']).toBe('C2');
    expect((await data('registers/C2'))['lastSeq']).toBe(12);
  });

  it('a blocked device gives no refund, and its till can go to another without "move"', async () => {
    await approve(A);
    await shop().collection('sales').doc('s1').set({
      receiptNo: 'SHP-C1-000001', register: 'C1', cashierId: 'staff', totals: { total: 1000, vatRate: 19.25 }, payments: [],
      lines: [{ productId: 'p', name: 'p', unit: 'unit', qty: 1, unitPrice: 1000, total: 1000, taxable: true }],
    });
    await shop().collection('products').doc('p').set({ name: 'p', stock: 4, unit: 'unit', price: 1000, active: true });
    const refund = (extra: object) => call('manager', 'refundSale', { requestId: 'f1', saleId: 's1', method: 'cash', register: 'C1', reason: 'Size', lines: [{ index: 0, qty: 1 }], ...extra });
    expect(await refusal(refund({}))).toBe('ZPOS-DEV-017');
    expect(await refusal(refund({ deviceId: A, register: 'C2' }))).toBe('ZPOS-DEV-017');
    await call('manager', 'blockTill', { deviceId: A });
    expect(await refusal(refund({ deviceId: A }))).toBe('ZPOS-DEV-017');
    expect((await approve(B))['series']).toBe('C1B');
    expect((await data(`tillDevices/${A}`))['state']).toBe('blocked');
    expect((await refund({ deviceId: B }))['refund']).toMatchObject({ total: 1000 });
  });

  it('a late sale is accepted once, by a manager, with a note', async () => {
    await shop().collection('sales').doc('late').set({ receiptNo: 'SHP-C1-000009', review: true, reviewWhy: 'device', totals: { total: 500 } });
    expect(await refusal(call('staff', 'acceptSale', { saleId: 'late' }))).toBe('ZINV-ACC-003');
    await call('manager', 'acceptSale', { saleId: 'late', note: 'Sold offline' });
    expect(await data('sales/late')).toMatchObject({ review: false, reviewed: { by: 'manager', note: 'Sold offline' }, totals: { total: 500 } });
    expect(await refusal(call('manager', 'acceptSale', { saleId: 'late' }))).toBe('ZPOS-DEV-016');
  });

  it('checking is switched per store, by an administrator, once a device is approved', async () => {
    await shop('two').set({ name: 'Two' });
    await tenant().update({ tillCheckOff: ['shop', 'two'] });
    expect(await refusal(call('manager', 'checkTills', { on: true }))).toBe('ZINV-ACC-003');
    expect(await refusal(call('admin', 'checkTills', { on: true }))).toBe('ZPOS-DEV-015');
    await approve(A);
    await call('admin', 'checkTills', { on: true });
    expect((await tenant().get()).get('tillCheckOff')).toEqual(['two']);
    await call('owner', 'checkTills', { on: false });
    expect((await tenant().get()).get('tillCheckOff')).toEqual(['two', 'shop']);
  });

  it('follows "Can use the till" of each person', async () => {
    const listed = async () => (await tenant().get()).get('tillStaff');
    const change = async (values: object) => {
      await member('staff').update(values as Record<string, unknown>);
      await syncTillPerson('staff', ORG);
      return listed();
    };
    expect(await change({ canUseTill: true })).toEqual({ staff: true });
    expect(await change({ active: false })).toEqual({ staff: false });
    expect(await change({ active: true, canUseTill: false })).toEqual({ staff: false });
    await member('staff').update({ canUseTill: true });
    await syncPosTenant(ORG);
    expect(await listed()).toEqual({ staff: true });
    expect(await change({ role: 'org_manager' })).toEqual({});
  });

  it('existing shops keep selling: the script gives staff the till and leaves their stores unchecked', async () => {
    await tenant().set({ active: true, name: 'Shop', dataHome: 'zebron-pos' });
    // Ready to open tomorrow, nothing sold yet: it must open without a manager too.
    await shop('new').set({ name: 'New' });
    await member('off').set({ userId: 'off', organizationId: ORG, role: 'org_staff', active: true, canUseTill: false });
    // Before the script nothing is written behind its back.
    await syncTillPerson('staff', ORG);
    await syncPosTenant(ORG);
    expect((await tenant().get()).get('tillStaff')).toBeUndefined();

    const run = (...args: string[]) => execFileSync(process.execPath, ['scripts/migrate-till-security.mjs', 'zebron-test', ...args], { encoding: 'utf8' });
    run();
    expect((await tenant().get()).get('tillStaff')).toBeUndefined();
    run('--apply');
    expect((await tenant().get()).data()).toMatchObject({ tillStaff: { staff: true, off: false }, tillCheckOff: ['new', 'shop'] });
    expect((await member('staff').get()).get('canUseTill')).toBe(true);
    expect((await member('member').get()).get('canUseTill')).toBeUndefined();
    // Again: nothing changes, also not a store switched on in between.
    await tenant().update({ tillCheckOff: [] });
    run('--apply');
    expect((await tenant().get()).get('tillCheckOff')).toEqual([]);
  });
});
