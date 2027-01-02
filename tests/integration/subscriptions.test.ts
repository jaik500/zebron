import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { emptyPriceSets, emptyPricing } from '../../functions/src/pricing-core';
import { addDays, todayFor } from '../../functions/src/subscriptions-core';

/**
 * subscriptionAction and the daily check (functions/src/subscriptions.ts)
 * against the Firestore emulator:
 *
 *   npx firebase emulators:exec --only firestore --project zebron-test \
 *     "npx vitest run tests/integration/subscriptions.test.ts"
 *
 * Amounts are test amounts.
 */
interface Callable {
  run(request: unknown): Promise<unknown>;
}
type Result = { subscription: Record<string, any> };

const ORG = 'org-a';
const today = todayFor('XAF');
const at = (day: string) => new Date(`${day}T08:00:00Z`);

describe('subscriptions', () => {
  let db: import('../../functions/node_modules/firebase-admin/lib/firestore').Firestore;
  let action: Callable;
  let overview: Callable;
  let check: (now: Date) => Promise<Record<string, number>>;

  const request = (uid: string | null, data: unknown) => ({ data, auth: uid ? { uid, token: { email: `${uid}@example.test`, name: uid } } : undefined });
  const call = (data: Record<string, unknown>, uid: string | null = 'admin') => action.run(request(uid, { organizationId: ORG, ...data })) as Promise<Result>;
  const refusal = async (promise: Promise<unknown>) => {
    try {
      await promise;
    } catch (error) {
      return error as { code: string; message: string };
    }
    throw new Error('Expected a refusal');
  };
  const start = (change: Record<string, unknown> = {}) => call({ action: 'start', itemId: 'pack', currency: 'XAF', period: 'monthly', startDate: today, withSetup: false, ...change });
  const pay = (invoiceNumber: string, change: Record<string, unknown> = {}) =>
    call({ action: 'pay', invoiceNumber, method: 'mtn-momo', reference: 'TX 1001', receivedOn: today, amount: 11_925, ...change });
  const emails = async () => (await db.collection('organizationEmailOutbox').get()).docs.map((item) => `${item.get('type')} ${item.get('recipientEmail')}`).sort();
  const statusOf = async (id: string) => (await db.doc(`organizations/${ORG}/applications/${id}`).get()).get('status');
  /** Runs the check every day up to a day, like the schedule does. */
  const runUntil = async (from: string, until: string) => {
    const done: string[] = [];
    for (let day = from; day <= until; day = addDays(day, 1)) {
      for (const [kind, count] of Object.entries(await check(at(day)))) if (count) done.push(`${day} ${kind}`);
    }
    return done;
  };

  beforeAll(async () => {
    const module = (await import('../../functions/src/subscriptions')) as unknown as { subscriptionAction: Callable; runSubscriptionCheck: typeof check };
    action = module.subscriptionAction;
    check = module.runSubscriptionCheck;
    overview = ((await import('../../functions/src/organization-contracts')) as unknown as { getOrganizationContractOverview: Callable }).getOrganizationContractOverview;
    db = (await import('../../functions/node_modules/firebase-admin/lib/firestore')).getFirestore();
  });

  beforeEach(async () => {
    const names = ['subscriptions', 'subscriptionInvoices', 'subscriptionPayments', 'subscriptionReferences', 'platformBilling', 'pricing', 'auditLogs', 'users', 'organizations', 'organizationMemberships', 'organizationEmailOutbox', 'organizationServiceRequests'];
    await Promise.all(names.map((name) => db.recursiveDelete(db.collection(name))));
    const prices = emptyPriceSets();
    prices.XAF = { ...prices.XAF, monthly: 11_925, setup: 5_000 };
    const none = { en: [], fr: [] };
    const blank = { en: '', fr: '' };
    const item = { id: 'pack', kind: 'package', applications: ['mailbox', 'blog'], name: { en: 'Test pack', fr: 'Forfait test' }, description: { en: 'T', fr: 'T' }, unit: blank, included: none, limits: none, free: none, prices, hidden: false, notYet: false };
    await Promise.all([
      db.doc('users/admin').set({ platformRole: 'platform-admin' }),
      db.doc('users/owner').set({ email: 'owner@example.test' }),
      db.doc('users/member').set({}),
      db.doc(`organizationMemberships/owner_${ORG}`).set({ userId: 'owner', organizationId: ORG, role: 'org_owner', active: true }),
      db.doc(`organizationMemberships/member_${ORG}`).set({ userId: 'member', organizationId: ORG, role: 'org_member', active: true }),
      db.doc(`organizations/${ORG}`).set({ name: 'Test shop', status: 'active', active: true, currency: 'XAF', defaultLanguage: 'fr', taxIds: { niu: 'M000', rccm: null } }),
      db.doc(`organizations/${ORG}/contract/current`).set({ billingContact: { name: 'Bill', email: 'billing@example.test', address: 'Douala' } }),
      db.doc(`organizations/${ORG}/applications/mailbox`).set({ status: 'active' }),
      db.doc(`organizations/${ORG}/applications/blog`).set({ status: 'suspended', suspendedBy: 'admin' }),
      db.doc(`organizations/${ORG}/applications/community`).set({ status: 'active' }),
      db.doc('pricing/published').set({ published: true, content: { ...emptyPricing(), items: [item] } }),
      db.doc('platformBilling/settings').set({ legalName: 'Test Seller', address: 'Somewhere', taxId: 'T1', email: '', taxRate: { XAF: 19.25, USD: null }, howToPay: { en: 'Pay here', fr: 'Payez ici' } }),
    ]);
  });

  it('is for platform administrators only, also not for an owner', async () => {
    for (const name of ['list', 'load', 'start', 'pay', 'cancelPayment', 'end', 'saveSettings']) {
      expect((await refusal(call({ action: name }, null))).code).toBe('unauthenticated');
      expect((await refusal(call({ action: name }, 'owner'))).code).toBe('permission-denied');
    }
    expect((await db.collection('subscriptions').get()).size).toBe(0);
  });

  it('starts with an invoice that shows the tax, and emails the billing contact and the owner', async () => {
    const { subscription } = await start({ withSetup: true });
    expect(subscription).toMatchObject({ status: 'waiting', paidUntil: null, price: 11_925 });
    expect(subscription['invoices']).toHaveLength(1);
    expect(subscription['invoices'][0]).toMatchObject({
      number: `ZB-INV-${today.slice(0, 4)}-0001`, total: 16_925, net: 14_193, tax: 2_732, status: 'open', dueOn: today, seller: { name: 'Test Seller' }, customer: { name: 'Test shop', niu: 'M000' },
    });
    expect(await emails()).toEqual(['subscription_invoice billing@example.test', 'subscription_invoice owner@example.test']);
    expect((await refusal(start())).message).toContain('ZPLT-BIL-006');
  });

  it('refuses what is not sold, a wrong day and missing seller details, and writes nothing', async () => {
    expect((await refusal(start({ itemId: 'other' }))).message).toContain('ZPLT-BIL-004');
    expect((await refusal(start({ period: 'yearly' }))).message).toContain('ZPLT-BIL-004');
    expect((await refusal(start({ startDate: '2020-01-01' }))).message).toContain('ZPLT-BIL-005');
    await db.doc('platformBilling/settings').delete();
    expect((await refusal(start())).message).toContain('ZPLT-BIL-007');
    expect((await db.collection('subscriptionInvoices').get()).size).toBe(0);
    expect(await emails()).toEqual([]);
  });

  it('records a payment once, whoever presses twice', async () => {
    const number = (await start()).subscription['invoices'][0].number as string;
    expect((await refusal(pay(number, { amount: 11_924 }))).message).toContain('ZPLT-BIL-013');
    expect((await refusal(pay(number, { reference: '-' }))).message).toContain('ZPLT-BIL-009');
    expect((await refusal(pay(number, { receivedOn: addDays(today, 1) }))).message).toContain('ZPLT-BIL-012');

    const results = await Promise.allSettled([pay(number), pay(number)]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect((await db.collection('subscriptionPayments').get()).size).toBe(1);
    const { subscription } = await call({ action: 'load' });
    expect(subscription).toMatchObject({ status: 'active', next: { kind: 'invoice' } });
    expect(subscription['invoices'][0]).toMatchObject({ status: 'paid', receiptNumber: `ZB-REC-${today.slice(0, 4)}-0001` });
    expect((await emails()).filter((line) => line.startsWith('subscription_receipt'))).toHaveLength(2);
  });

  it('refuses a reference already used, for any organization', async () => {
    const number = (await start()).subscription['invoices'][0].number as string;
    const paid = (await pay(number)).subscription;
    await check(at(addDays(paid['paidUntil'], -7)));
    const next = (await call({ action: 'load' })).subscription['invoices'][0].number as string;
    expect(next).not.toBe(number);
    expect((await refusal(pay(next, { reference: 'tx-1001' }))).message).toContain('ZPLT-BIL-011');
  });

  it('follows the days: invoice 7 days before, the day itself, 7 extra days, pause, and back on with the payment', async () => {
    const number = (await start()).subscription['invoices'][0].number as string;
    const until = (await pay(number)).subscription['paidUntil'] as string;
    expect(await runUntil(today, addDays(until, 7))).toEqual([`${addDays(until, -7)} invoice`, `${until} due`]);
    expect(await statusOf('mailbox')).toBe('active');

    expect(await runUntil(addDays(until, 8), addDays(until, 20))).toEqual([`${addDays(until, 8)} pause`]);
    expect(await statusOf('mailbox')).toBe('suspended');
    expect(await statusOf('community')).toBe('active');
    expect((await db.doc(`subscriptions/${ORG}`).get()).get('pausedApplications')).toEqual(['mailbox']);

    const open = (await call({ action: 'load' })).subscription['invoices'][0].number as string;
    const after = (await pay(open, { reference: 'TX 2' })).subscription;
    expect(after['status']).toBe('active');
    expect(await statusOf('mailbox')).toBe('active');
    // Suspended by a person, for another reason: a payment does not bring it back.
    expect(await statusOf('blog')).toBe('suspended');
  });

  it('asks nothing of a suspended organization, and never touches one without a subscription', async () => {
    expect(await check(at(today))).toEqual({ invoice: 0, remind: 0, due: 0, pause: 0 });
    await start();
    await db.doc(`organizations/${ORG}`).update({ status: 'suspended' });
    expect(await runUntil(today, addDays(today, 30))).toEqual([]);
    expect(await statusOf('mailbox')).toBe('active');
  });

  it('cancels a payment recorded by mistake without erasing it, and gives the time again', async () => {
    const number = (await start()).subscription['invoices'][0].number as string;
    const receipt = (await pay(number)).subscription['payments'][0].number as string;
    expect((await refusal(call({ action: 'cancelPayment', receiptNumber: receipt, reason: '' }))).message).toContain('ZPLT-BIL-014');
    const { subscription } = await call({ action: 'cancelPayment', receiptNumber: receipt, reason: 'Recorded for the wrong shop' });
    expect(subscription).toMatchObject({ status: 'waiting', paidUntil: null, lastPayment: null });
    expect(subscription['payments'][0]).toMatchObject({ number: receipt, status: 'cancelled', cancelReason: 'Recorded for the wrong shop' });
    expect(subscription['invoices'][0]).toMatchObject({ number, status: 'open', receiptNumber: null });
    expect((await refusal(call({ action: 'cancelPayment', receiptNumber: receipt, reason: 'Again please' }))).message).toContain('ZPLT-BIL-015');
    // The reference can be used again, and the next receipt has its own number.
    expect((await pay(number)).subscription['payments'][0].number).not.toBe(receipt);
  });

  it('ends without touching the applications, and can start again', async () => {
    await start();
    const { subscription } = await call({ action: 'end', reason: 'Moves to another package' });
    expect(subscription).toMatchObject({ status: 'ended', next: null });
    expect(subscription['invoices'][0]).toMatchObject({ status: 'cancelled' });
    expect(await statusOf('mailbox')).toBe('active');
    expect((await start()).subscription['invoices']).toHaveLength(2);
  });

  it('shows managers and above their invoices, without who recorded the payment', async () => {
    const number = (await start()).subscription['invoices'][0].number as string;
    await pay(number, { note: 'Private note' });
    const seen = (await overview.run(request('owner', { organizationId: ORG }))) as Result;
    expect(seen.subscription).toMatchObject({ status: 'active', howToPay: { en: 'Pay here' } });
    expect(JSON.stringify(seen.subscription)).not.toMatch(/Private note|recordedBy|lastPayment/);
    expect((await refusal(overview.run(request('member', { organizationId: ORG })))).code).toBe('permission-denied');
  });

  it('checks the seller details', async () => {
    const settings = { legalName: 'S', address: 'A', taxId: '', email: '', taxRate: { XAF: 19.25, USD: null }, howToPay: { en: 'x', fr: '' } };
    expect((await refusal(call({ action: 'saveSettings', settings }))).message).toContain('ZPLT-BIL-019');
    expect((await refusal(call({ action: 'saveSettings', settings: { ...settings, howToPay: {}, taxRate: { XAF: 190, USD: null } } }))).message).toContain('ZPLT-BIL-020');
    await call({ action: 'saveSettings', settings: { ...settings, howToPay: { en: 'x', fr: 'y' } } });
    expect((await db.doc('platformBilling/settings').get()).get('howToPay')).toEqual({ en: 'x', fr: 'y' });
  });
});
