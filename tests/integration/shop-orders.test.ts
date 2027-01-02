/**
 * Shop orders (ZEB-PLT-ARC-012, parts A and B) with the real functions against
 * the Firestore emulator. Invented shop and people.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/shop-orders.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { deleteApp, getApps } from '../../functions/node_modules/firebase-admin/lib/app';
import { Timestamp, getFirestore } from '../../functions/node_modules/firebase-admin/lib/firestore';
import { syncPosTenant } from '../../functions/src/pos-tenants';
import { runShopAction } from '../../functions/src/shop-orders/shop-action';
import { forgetShopCustomer, runTimers } from '../../functions/src/shop-orders/shop-orders';

const ORG = 'org_kolaba';
const OTHER = 'org_other';
type Result = Record<string, any>;
const DAY = 86_400_000;

const call = (uid: string | null, op: string, data: Record<string, unknown> = {}, token: object = {}) =>
  runShopAction({ auth: uid ? { uid, token: { name: uid, ...token } } : undefined, data: { op, organizationId: ORG, storeId: 'shop', ...data }, rawRequest: {} } as any) as Promise<Result>;
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: any) {
    return String(error?.details?.id ?? error?.code ?? error);
  }
  throw new Error('Expected a refusal');
}
const pos = () => getFirestore('zebron-pos');
const store = (org = ORG) => pos().doc(`tenants/${org}/stores/shop`);
const product = (id: string) => store().collection('products').doc(id);
const saved = async (path: string) => (await pos().doc(path).get()).data() as Result;
const orderId = (name: string) => `${name}0000000000000000000000`.slice(0, 22);
const savedOrder = (name: string) => saved(`tenants/${ORG}/stores/shop/shopOrders/${orderId(name)}`);
const state = () => saved(`tenants/${ORG}/stores/shop/online/state`);
const bell = async (uid: string) => (await getFirestore().collection(`users/${uid}/notifications`).get()).docs.map((line) => line.data()) as Result[];

/** Open day and night, so the tests pass at any hour. */
const ALWAYS = Array.from({ length: 7 }, () => ({ from: '00:00', to: '23:59' }));
const SETTINGS = {
  receive: true, paused: false, name: 'Kolaba Market', phone: '+237 600 00 00 00', city: 'Douala', district: 'Akwa', hours: ALWAYS, pickup: true,
  areas: [{ name: 'Bonapriso', fee: 1000, minimum: 3000 }], products: ['rice', 'oil', 'last'], allowedGoods: true,
};
const save = (change: object = {}) => call('manager', 'save', { settings: { ...SETTINGS, ...change } });
const DELIVERY = {
  lines: [{ productId: 'rice', qty: 1 }, { productId: 'oil', qty: 2 }], way: 'delivery', pay: 'cash', area: 'Bonapriso', landmark: 'Blue gate behind the pharmacy', phone: '600 11 22 33',
  note: 'Ring twice', total: 7100, language: 'en', adult: true,
};
const PICKUP = { ...DELIVERY, lines: [{ productId: 'last', qty: 1 }], way: 'pickup', total: 450 };
const send = (uid: string, name: string, change: object = {}) => call(uid, 'send', { ...DELIVERY, orderId: orderId(name), ...change });
const answer = (name: string, step: string, more: object = {}, uid = 'manager') => call(uid, 'answer', { orderId: orderId(name), step, ...more });

describe('shop orders', () => {
  beforeAll(() => {
    // Every test empties the database: only ever the emulator started for this run.
    if (!process.env['FIREBASE_EMULATOR_HUB']) throw new Error('Run this through firebase emulators:exec.');
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });
  beforeEach(async () => {
    const db = getFirestore();
    // The project these tests really run in, whatever --project said.
    const project = (db as unknown as { projectId: string }).projectId;
    // The emulator empties a database in one call, much faster than document by document.
    await Promise.all(['(default)', 'zebron-pos'].map((database) =>
      fetch(`http://${process.env['FIRESTORE_EMULATOR_HOST']}/emulator/v1/projects/${project}/databases/${database}/documents`, { method: 'DELETE' }).then((answer) => {
        if (!answer.ok) throw new Error(`The emulator did not empty ${database}: ${answer.status}`);
      })));
    await Promise.all([
      ...[ORG, OTHER].flatMap((org) => [
        db.doc(`organizations/${org}`).set({ name: org, status: 'active', active: true, country: 'CM' }),
        db.doc(`organizations/${org}/applications/pos`).set({ status: 'active' }),
      ]),
      ...['owner', 'manager', 'staff', 'member'].map((role) => db.doc(`organizationMemberships/${role}_${ORG}`).set({ userId: role, organizationId: ORG, role: `org_${role}`, active: true })),
      db.doc(`organizationMemberships/stranger_${OTHER}`).set({ userId: 'stranger', organizationId: OTHER, role: 'org_owner', active: true }),
      ...['mireille', 'paul'].map((uid) => db.doc(`users/${uid}`).set({ displayName: `${uid} Exemple` })),
      db.doc('users/zebron').set({ platformRole: 'platform-admin' }),
    ]);
    for (const org of [ORG, OTHER]) {
      await syncPosTenant(org);
      await store(org).set({ name: 'Akwa shop' });
    }
    const at = Timestamp.now();
    await Promise.all([
      product('rice').set({ name: 'Riz 5 kg', nameFr: 'Riz 5 kg', nameEn: 'Rice, 5 kg', price: 3500, unit: 'unit', stock: 20, active: true, updatedAt: at }),
      product('oil').set({ name: 'Huile 1 L', nameFr: 'Huile 1 L', nameEn: 'Oil, 1 L', price: 1300, unit: 'unit', stock: 20, active: true, updatedAt: at }),
      product('last').set({ name: 'Savon', nameFr: 'Savon', nameEn: 'Soap', price: 450, unit: 'unit', stock: 1, active: true, updatedAt: at }),
      product('beer').set({ name: 'Bière 65 cl', price: 800, unit: 'unit', stock: 20, active: true, updatedAt: at }),
      product('tomato').set({ name: 'Tomates', price: 800, unit: 'kg', stock: 20, active: true, updatedAt: at }),
    ]);
    await call('zebron', 'allow', { on: true });
  });

  describe('the shop', () => {
    it('is off until a Zebron administrator switches it on, and never for a demo', async () => {
      await call('zebron', 'allow', { on: false });
      expect(await refusal(save())).toBe('ZORD-ACC-003');
      expect(await refusal(call('owner', 'allow', { on: true }))).toBe('permission-denied');
      await call('zebron', 'allow', { on: true });
      await save();
      await call('zebron', 'allow', { on: false });
      expect(await refusal(call(null, 'page', { address: 'kolaba-market' }))).toBe('ZORD-ACC-001');
      expect(await refusal(send('mireille', 'a'))).toBe('ZORD-ACC-001');
      expect(await call('zebron', 'setup')).toMatchObject({ canAllow: true, allowed: false });
      await pos().doc('tenants/demo_org_kolaba').set({ active: true });
      expect(await refusal(call('zebron', 'allow', { organizationId: 'demo_org_kolaba', on: true }))).toBe('ZORD-ACC-004');
    });

    it('is set up by its managers only', async () => {
      for (const uid of ['staff', 'member', 'stranger', 'mireille']) expect(await refusal(call(uid, 'save', { settings: SETTINGS })), uid).toBe('permission-denied');
      expect(await refusal(call('zebron', 'orders'))).toBe('ZORD-ACC-002');
      expect(await refusal(call(null, 'save', { settings: SETTINGS }))).toBe('unauthenticated');
      // The organization's own limit: only administrators change the till.
      await pos().doc(`tenants/${ORG}`).update({ access: { pos: { see: 2, open: 2, edit: 4, delete: 4 } } });
      expect(await refusal(save())).toBe('ZORD-ACC-002');
    });

    it('shows its products, never the stock number', async () => {
      expect(await refusal(save({ products: ['rice', 'beer'] }))).toBe('ZORD-SET-011');
      expect(await refusal(save({ products: ['tomato'] }))).toBe('ZORD-SET-011');
      await save();
      const page = await call(null, 'page', { address: 'kolaba-market' });
      expect(page).toMatchObject({ name: 'Kolaba Market', organizationId: ORG, storeId: 'shop', pickup: true, areas: SETTINGS.areas });
      expect(page.goods).toEqual([
        { i: 'rice', f: 'Riz 5 kg', e: 'Rice, 5 kg', p: 3500, a: 1 }, { i: 'oil', f: 'Huile 1 L', e: 'Oil, 1 L', p: 1300, a: 1 }, { i: 'last', f: 'Savon', e: 'Soap', p: 450, a: 1 },
      ]);
      expect(JSON.stringify(page)).not.toMatch(/stock|savedBy|manager/);
      const listed = await call('manager', 'products');
      expect(Object.fromEntries(listed.products.map((entry: Result) => [entry.id, entry.why]))).toMatchObject({ rice: '', beer: 'kind', tomato: 'weight' });
    });

    it('keeps its address, and another shop of the same name gets its own', async () => {
      await save();
      await save({ name: 'Kolaba Market Akwa' });
      expect((await saved(`tenants/${ORG}/stores/shop/online/page`)).address).toBe('kolaba-market');
      await call('zebron', 'allow', { organizationId: OTHER, on: true });
      await store(OTHER).collection('products').doc('rice').set({ name: 'Riz', price: 1, unit: 'unit', stock: 1, active: true });
      const other = await call('stranger', 'save', { organizationId: OTHER, settings: { ...SETTINGS, products: ['rice'] } });
      expect(other.settings.address).toBe('kolaba-market-2');
    });

    it('copies only what changed after 5 minutes: a price, a product sold out, one set aside, one taken away', async () => {
      await save();
      const page = pos().doc(`tenants/${ORG}/stores/shop/online/page`);
      await send('mireille', 'a', PICKUP);
      await product('rice').update({ price: 3600, updatedAt: Timestamp.now() });
      // Still the first copy: under 5 minutes old.
      expect((await call(null, 'page', { address: 'kolaba-market' })).goods[0].p).toBe(3500);
      await page.update({ copiedAt: Date.now() - 6 * 60_000 });
      let goods = (await call(null, 'page', { address: 'kolaba-market' })).goods;
      expect(goods.map((good: Result) => [good.i, good.p, good.a])).toEqual([['rice', 3600, 1], ['oil', 1300, 1], ['last', 450, 0]]);
      await product('oil').update({ active: false, updatedAt: Timestamp.now() });
      await answer('a', 'refuse', { reason: 'busy' });
      await page.update({ copiedAt: Date.now() - 6 * 60_000 });
      goods = (await call(null, 'page', { address: 'kolaba-market' })).goods;
      expect(goods.map((good: Result) => [good.i, good.a])).toEqual([['rice', 1], ['last', 1]]);
    });
  });

  describe('sending', () => {
    beforeEach(() => save());

    it('makes one order with the till’s prices, its number, and a word to the shop', async () => {
      const { order } = await send('mireille', 'a');
      expect(order).toMatchObject({ no: '0001', status: 'sent', goods: 6100, fee: 1000, total: 7100, code: '', shop: { name: 'Kolaba Market' } });
      expect(await savedOrder('a')).toMatchObject({ customerUid: 'mireille', customer: { name: 'mireille Exemple', phone: '600112233', landmark: 'Blue gate behind the pharmacy' } });
      expect((await state()).aside).toEqual({ rice: 1, oil: 2 });
      expect((await bell('manager'))[0]).toMatchObject({ kind: 'orders', title: 'New order 0001', link: `/partner/org/${ORG}/shop-orders?store=shop` });
      expect(await bell('staff')).toEqual([]);
      expect(JSON.stringify(await bell('manager'))).not.toMatch(/mireille|600112233|Blue gate/);
    });

    it('the same order sent twice, also at the same moment, is one order', async () => {
      const [first, second] = await Promise.all([send('mireille', 'a', PICKUP), send('mireille', 'a', PICKUP)]);
      expect(second.order.no).toBe(first.order.no);
      // It was the last piece: sending again still answers with the order.
      expect((await send('mireille', 'a', PICKUP)).order.no).toBe('0001');
      expect(await state()).toMatchObject({ lastNo: 1, aside: { last: 1 } });
      expect((await store().collection('shopOrders').get()).size).toBe(1);
      expect(await refusal(send('paul', 'a', PICKUP))).toBe('ZORD-ORD-016');
    });

    it('two phones order the last piece: one gets it', async () => {
      const results = await Promise.allSettled([send('mireille', 'a', PICKUP), send('paul', 'b', PICKUP)]);
      expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
      const refused = results.find((result) => result.status === 'rejected') as PromiseRejectedResult;
      expect(refused.reason.details).toMatchObject({ id: 'ZORD-ORD-002', missing: [{ productId: 'last', none: true }] });
      expect((await state()).aside).toEqual({ last: 1 });
    });

    it('a price changed at the till: nothing is ordered, and the new total is said', async () => {
      await product('rice').update({ price: 4000 });
      const failed = await send('mireille', 'a').catch((error) => error);
      expect(failed.details).toMatchObject({ id: 'ZORD-ORD-003', total: 7600 });
      expect(await savedOrder('a')).toBeUndefined();
      expect((await send('mireille', 'a', { total: 7600 })).order.total).toBe(7600);
    });

    it('a shop that is paused, closed or stopped takes nothing', async () => {
      await call('manager', 'pause', { paused: true });
      expect(await refusal(send('mireille', 'a'))).toBe('ZORD-ORD-001');
      await call('manager', 'pause', { paused: false });
      await pos().doc(`tenants/${ORG}/stores/shop/online/page`).update({ hours: Array(7).fill(null) });
      expect(await refusal(send('mireille', 'a'))).toBe('ZORD-ORD-001');
      await pos().doc(`tenants/${ORG}/stores/shop/online/page`).update({ hours: ALWAYS });
      await pos().doc(`tenants/${ORG}`).update({ active: false });
      expect(await refusal(send('mireille', 'a'))).toBe('ZORD-ACC-001');
    });

    it('needs an account and 18 years, said once', async () => {
      expect(await refusal(call(null, 'send', { ...DELIVERY, orderId: orderId('a') }))).toBe('unauthenticated');
      expect(await refusal(send('mireille', 'a', { adult: false }))).toBe('ZORD-ACC-005');
      await send('mireille', 'a');
      await send('mireille', 'b', { adult: false });
      await getFirestore().doc('serviceSellers/paul').set({ birthDate: Timestamp.fromMillis(Date.now() - 17 * 365 * DAY) });
      expect(await refusal(send('paul', 'c'))).toBe('ZORD-ACC-006');
    });

    it('stops at 3 open orders, at 10 a day, and for a blocked customer', async () => {
      for (const name of ['a', 'b', 'c']) await send('mireille', name);
      expect(await refusal(send('mireille', 'd'))).toBe('ZORD-ORD-004');
      await call('mireille', 'cancel', { orderId: orderId('a') });
      await call('manager', 'block', { orderId: orderId('b') });
      expect(await refusal(send('mireille', 'd'))).toBe('ZORD-ORD-005');
      await call('manager', 'block', { uid: 'mireille', on: false });
      await send('mireille', 'd');
      for (const name of ['e', 'f', 'g', 'h', 'i', 'j']) {
        await call('mireille', 'cancel', { orderId: orderId(name === 'e' ? 'd' : String.fromCharCode(name.charCodeAt(0) - 1)) });
        await send('mireille', name);
      }
      await call('mireille', 'cancel', { orderId: orderId('j') });
      expect(await refusal(send('mireille', 'k'))).toBe('ZORD-ORD-017');
    });
  });

  describe('an order on its way', () => {
    beforeEach(() => save());

    it('delivery, from the first step to the code', async () => {
      await send('mireille', 'a');
      expect(await refusal(answer('a', 'accept'))).toBe('ZORD-ORD-018');
      await answer('a', 'accept', { minutes: 40 });
      const followed = (await call('mireille', 'order', { orderId: orderId('a') })).order;
      expect(followed.code).toMatch(/^\d{4}$/);
      expect(followed.readyAt).toBeGreaterThan(Date.now() + 39 * 60_000);
      expect(JSON.stringify(followed.history)).not.toContain('manager');
      const atShop = (await call('manager', 'orders')).orders[0];
      expect(atShop.customer.phone).toBe('600112233');
      expect(atShop.code).toBeUndefined();
      expect(await refusal(answer('a', 'leave', { courier: 'Serge' }))).toBe('ZORD-ORD-014');
      await answer('a', 'ready');
      expect(await refusal(answer('a', 'leave'))).toBe('ZORD-ORD-019');
      await answer('a', 'leave', { courier: 'Serge' });
      expect(await refusal(answer('a', 'done', { code: followed.code === '0000' ? '0001' : '0000' }))).toBe('ZORD-ORD-020');
      await answer('a', 'done', { code: followed.code });
      // Pressed twice: nothing happens twice.
      await answer('a', 'done', { code: followed.code });
      expect((await savedOrder('a')).history.map((step: Result) => step.status)).toEqual(['sent', 'accepted', 'ready', 'on_the_way', 'delivered']);
      expect((await state()).aside).toEqual({});
      expect((await call('mireille', 'mine')).orders[0]).toMatchObject({ no: '0001', status: 'delivered', shop: 'Kolaba Market' });
      expect((await call('manager', 'orders')).orders).toEqual([]);
      expect((await call('manager', 'orders', { ended: true })).orders).toHaveLength(1);
      expect(await bell('mireille')).toMatchObject([{ kind: 'orders', title: 'Order 0001 finished', link: `/orders/${orderId('a')}` }]);
    });

    it('pickup', async () => {
      await send('paul', 'a', PICKUP);
      await answer('a', 'accept', { minutes: 20 });
      await answer('a', 'ready');
      const { code } = (await call('paul', 'order', { orderId: orderId('a') })).order;
      await answer('a', 'done', { code });
      expect((await savedOrder('a')).status).toBe('picked_up');
    });

    it('a refusal says why, and frees the products', async () => {
      await send('mireille', 'a', PICKUP);
      expect(await refusal(answer('a', 'refuse'))).toBe('ZORD-ORD-013');
      expect(await refusal(answer('a', 'refuse', { reason: 'other' }))).toBe('ZORD-ORD-013');
      await answer('a', 'refuse', { reason: 'missing', words: 'No soap until Monday' });
      expect((await bell('mireille'))[0]).toMatchObject({ title: 'Order 0001 refused', body: 'Kolaba Market: No soap until Monday' });
      expect((await send('paul', 'b', PICKUP)).order.no).toBe('0002');
    });

    it('the customer cancels until the shop accepts; the shop until the end', async () => {
      await send('mireille', 'a');
      await send('mireille', 'b');
      expect((await call('mireille', 'cancel', { orderId: orderId('a') })).order.status).toBe('cancelled');
      await call('mireille', 'cancel', { orderId: orderId('a') });
      await answer('b', 'accept', { minutes: 30 });
      expect(await refusal(call('mireille', 'cancel', { orderId: orderId('b') }))).toBe('ZORD-ORD-015');
      await answer('b', 'cancel', { reason: 'not_accepted' });
      expect((await state()).aside).toEqual({});
      expect(await refusal(answer('b', 'ready'))).toBe('ZORD-ORD-014');
    });

    it('accepted and cancelled at the same moment: one of them wins', async () => {
      await send('mireille', 'a');
      await Promise.allSettled([answer('a', 'accept', { minutes: 30 }), call('mireille', 'cancel', { orderId: orderId('a') })]);
      const order = await savedOrder('a');
      expect(order.history).toHaveLength(2);
      expect((await state()).aside).toEqual(order.status === 'cancelled' ? {} : { rice: 1, oil: 2 });
    });

    it('nobody else sees it or moves it', async () => {
      await send('mireille', 'a');
      for (const uid of ['paul', 'manager', 'stranger']) expect(await refusal(call(uid, 'order', { orderId: orderId('a') })), uid).toBe('ZORD-ORD-016');
      expect(await refusal(call('paul', 'cancel', { orderId: orderId('a') }))).toBe('ZORD-ORD-016');
      for (const uid of ['paul', 'stranger', 'staff', 'mireille']) {
        expect(await refusal(answer('a', 'accept', { minutes: 20 }, uid)), uid).toBe('permission-denied');
        expect(await refusal(call(uid, 'orders')), uid).toBe('permission-denied');
      }
      // The manager of another shop, with that shop's own address.
      await call('zebron', 'allow', { organizationId: OTHER, on: true });
      expect(await refusal(call('stranger', 'answer', { organizationId: OTHER, orderId: orderId('a'), step: 'accept', minutes: 20 }))).toBe('ZORD-ORD-016');
      expect((await call('paul', 'mine')).orders).toEqual([]);
    });
  });

  describe('by itself', () => {
    beforeEach(() => save());

    it('15 minutes without an answer: cancelled, both are told, and the products are free', async () => {
      await send('mireille', 'a', PICKUP);
      expect(await runTimers(Date.now() + 14 * 60_000)).toBe(0);
      expect(await runTimers(Date.now() + 16 * 60_000)).toBe(1);
      expect(await savedOrder('a')).toMatchObject({ status: 'cancelled', reason: 'no_answer', open: false });
      expect((await bell('mireille'))[0].body).toContain('did not answer');
      expect((await bell('manager'))[0].title).toBe('Order 0001 cancelled');
      expect((await state()).aside).toEqual({});
      expect(await runTimers(Date.now() + 16 * 60_000)).toBe(0);
    });

    it('nobody accepts an order whose time is over, also before the timer runs', async () => {
      await send('mireille', 'a');
      await pos().doc(`tenants/${ORG}/stores/shop/shopOrders/${orderId('a')}`).update({ answerBy: Date.now() - 1000 });
      expect(await refusal(answer('a', 'accept', { minutes: 20 }))).toBe('ZORD-ORD-021');
      expect((await call('mireille', 'order', { orderId: orderId('a') })).order).toMatchObject({ status: 'cancelled', reason: 'no_answer' });
    });

    it('an accepted order nobody ends is cancelled after 7 days', async () => {
      await send('mireille', 'a');
      await answer('a', 'accept', { minutes: 20 });
      await runTimers(Date.now() + 6 * DAY);
      expect((await savedOrder('a')).status).toBe('accepted');
      await runTimers(Date.now() + 8 * DAY);
      expect(await savedOrder('a')).toMatchObject({ status: 'cancelled', reason: 'unfinished' });
    });

    it('90 days after the end the customer is gone from the order, its figures stay', async () => {
      await send('mireille', 'a');
      await answer('a', 'refuse', { reason: 'far' });
      await runTimers(Date.now() + 89 * DAY);
      expect((await savedOrder('a')).customer.phone).toBe('600112233');
      await runTimers(Date.now() + 91 * DAY);
      const order = await savedOrder('a');
      expect(order).toMatchObject({ customerUid: '', customer: null, total: 7100, area: 'Bonapriso' });
      expect(JSON.stringify(order)).not.toMatch(/mireille|600112233|Blue gate|Ring twice/);
      expect((await call('mireille', 'mine')).orders).toEqual([]);
      expect((await pos().collection('shopTimers').get()).size).toBe(0);
    });

    it('a deleted account leaves no details, and its open order is cancelled', async () => {
      await send('mireille', 'a');
      await call('manager', 'block', { orderId: orderId('a') });
      await forgetShopCustomer('mireille');
      expect(await savedOrder('a')).toMatchObject({ status: 'cancelled', customer: null, customerUid: '' });
      expect(await state()).toMatchObject({ aside: {}, blocked: {} });
      expect(await saved('shopCustomers/mireille')).toBeUndefined();
    });

    it('a shop whose data was deleted leaves no timer', async () => {
      await send('mireille', 'a');
      await pos().recursiveDelete(pos().doc(`tenants/${ORG}`));
      await runTimers(Date.now() + 16 * 60_000);
      expect((await pos().collection('shopTimers').get()).size).toBe(0);
      expect((await call('mireille', 'mine')).orders).toEqual([]);
    });
  });
});
