import { describe, expect, it } from 'vitest';

import { SubscriptionInvoice, SubscriptionPayment, subscriptionDay, subscriptionMoney } from '../../src/app/core/billing/subscription.model';
import { subscriptionPaper } from '../../src/app/core/billing/subscription-pdf';
import { SubscriptionEmailKind, buildSubscriptionEmail } from '../../functions/src/subscription-emails';
import {
  SubscriptionClock, addMonths, afterPayment, applicationsToPause, documentNumber, includedTax, money, nextStep, paidApplications, periodDays, readDay,
  referenceKey, shownStatus, stageWhenSent, todayFor,
} from '../../functions/src/subscriptions-core';

/** Subscriptions paid by hand (ZEB-PLT-ARC-010). Amounts are test amounts. */
const clock = (change: Partial<SubscriptionClock> = {}): SubscriptionClock => ({
  status: 'active', period: 'monthly', startDate: '2027-01-31', periods: 1, paidUntil: '2027-02-27', open: null, ...change,
});

describe('days and periods', () => {
  it('reads only real days', () => {
    expect(readDay('2028-02-29')).toBe('2028-02-29');
    for (const wrong of ['2027-02-29', '2027-13-01', '27-01-01', '', null, 5]) expect(readDay(wrong)).toBe('');
  });

  it('counts periods from the first day, so the 31st does not drift', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2027-12-15', 1)).toBe('2028-01-15');
    expect(periodDays('2027-01-31', 'monthly', 1)).toEqual({ from: '2027-01-31', to: '2027-02-27' });
    expect(periodDays('2027-01-31', 'monthly', 2)).toEqual({ from: '2027-02-28', to: '2027-03-30' });
    expect(periodDays('2027-01-31', 'monthly', 3)).toEqual({ from: '2027-03-31', to: '2027-04-29' });
    expect(periodDays('2028-02-29', 'yearly', 1)).toEqual({ from: '2028-02-29', to: '2029-02-27' });
  });

  it('leaves no gap and no overlap between periods', () => {
    for (const start of ['2027-01-28', '2027-01-29', '2027-01-30', '2027-01-31', '2027-08-31']) {
      for (let number = 1; number < 30; number++) {
        const next = new Date(Date.parse(`${periodDays(start, 'monthly', number).to}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
        expect(periodDays(start, 'monthly', number + 1).from).toBe(next);
      }
    }
  });

  it('uses the day in Douala for francs and in New York for dollars', () => {
    const late = new Date('2027-01-01T23:30:00Z');
    expect(todayFor('XAF', late)).toBe('2027-01-02');
    expect(todayFor('USD', late)).toBe('2027-01-01');
  });
});

describe('what happens next', () => {
  const open = (stage: 'issued' | 'reminded' | 'due') => clock({ open: { number: 'X', dueOn: '2027-02-27', stage } });

  it('sends the invoice 7 days before the last paid day', () => {
    expect(nextStep(clock())).toEqual({ kind: 'invoice', on: '2027-02-20' });
  });

  it('reminds 7 days before and on the day, then pauses after 7 extra days', () => {
    expect(nextStep(open('issued'))).toEqual({ kind: 'remind', on: '2027-02-20' });
    expect(nextStep(open('reminded'))).toEqual({ kind: 'due', on: '2027-02-27' });
    // 28 February to 6 March are the 7 extra days.
    expect(nextStep(open('due'))).toEqual({ kind: 'pause', on: '2027-03-07' });
  });

  it('does nothing once paused or ended', () => {
    expect(nextStep({ ...open('due'), status: 'paused' })).toBeNull();
    expect(nextStep(clock({ status: 'ended' }))).toBeNull();
  });

  it('does not remind twice when the invoice itself is sent near the day', () => {
    expect(stageWhenSent('2027-02-10', '2027-02-27')).toBe('issued');
    expect(stageWhenSent('2027-02-20', '2027-02-27')).toBe('reminded');
    expect(stageWhenSent('2027-02-27', '2027-02-27')).toBe('due');
  });

  it('says where a subscription stands', () => {
    expect(shownStatus(clock({ paidUntil: null, periods: 0, open: { number: 'X', dueOn: '2027-01-31', stage: 'due' } }), '2027-01-31')).toBe('waiting');
    expect(shownStatus(open('due'), '2027-02-27')).toBe('active');
    expect(shownStatus(open('due'), '2027-02-28')).toBe('late');
    expect(shownStatus({ ...open('due'), status: 'paused' }, '2027-03-10')).toBe('paused');
  });
});

describe('a payment', () => {
  const unpaid = clock({ open: { number: 'X', dueOn: '2027-02-27', stage: 'due' } });

  it('adds the next period, also during the extra days', () => {
    const { clock: paid, from, to } = afterPayment(unpaid, '2027-03-05');
    expect({ from, to }).toEqual({ from: '2027-02-28', to: '2027-03-30' });
    expect(paid).toMatchObject({ status: 'active', periods: 2, paidUntil: '2027-03-30', open: null, startDate: '2027-01-31' });
  });

  it('starts a new period on the day the money arrived when the applications were paused', () => {
    const { clock: paid, from, to } = afterPayment({ ...unpaid, status: 'paused' }, '2027-04-10');
    expect({ from, to }).toEqual({ from: '2027-04-10', to: '2027-05-09' });
    expect(paid).toMatchObject({ status: 'active', startDate: '2027-04-10', periods: 1 });
  });

  it('keeps the period when the money arrived in time but was recorded after the pause', () => {
    expect(afterPayment({ ...unpaid, status: 'paused' }, '2027-03-06').from).toBe('2027-02-28');
    expect(afterPayment({ ...unpaid, status: 'paused' }, '2027-03-07').from).toBe('2027-03-07');
  });

  it('recognizes the same reference typed differently', () => {
    expect(referenceKey('mtn-momo', 'ab 12-34')).toBe(referenceKey('mtn-momo', 'AB1234'));
    expect(referenceKey('bank', 'AB1234')).not.toBe(referenceKey('mtn-momo', 'AB1234'));
  });
});

describe('amounts', () => {
  it('finds the tax inside a price, always adding up', () => {
    expect(includedTax(119_250, 19.25, 'XAF')).toEqual({ net: 100_000, tax: 19_250 });
    expect(includedTax(49, null, 'USD')).toEqual({ net: 49, tax: 0 });
    for (const total of [1, 999, 7_777, 25_001]) {
      const { net, tax } = includedTax(total, 19.25, 'XAF');
      expect(net + tax).toBe(total);
      expect(Number.isInteger(net)).toBe(true);
    }
    const dollars = includedTax(10.99, 7, 'USD');
    expect(Math.round((dollars.net + dollars.tax) * 100)).toBe(1099);
  });

  it('writes amounts and numbers', () => {
    expect(money(1_250_000, 'XAF', 'fr')).toBe('1 250 000 FCFA');
    expect(money(1_234.5, 'USD', 'en')).toBe('$1,234.50');
    expect(money(1_234.5, 'USD', 'fr')).toBe('1 234,50 $ US');
    expect(documentNumber('REC', '2027', 7)).toBe('ZB-REC-2027-0007');
  });
});

describe('what is paused', () => {
  it('is only what the package pays for, and only when it is on', () => {
    expect(paidApplications(['learning', 'mailbox', 'courses'])).toEqual(['courses', 'test-center', 'mailbox']);
    expect(applicationsToPause(['learning', 'mailbox'], (id) => (id === 'mailbox' ? 'suspended' : 'active'))).toEqual(['courses', 'test-center']);
  });

  it('keeps Test Center while Courses, paid otherwise, needs it', () => {
    expect(applicationsToPause(['test-center'], () => 'active')).toEqual([]);
    expect(applicationsToPause(['test-center'], (id) => (id === 'courses' ? 'suspended' : 'active'))).toEqual(['test-center']);
  });
});

describe('emails', () => {
  const email = (kind: SubscriptionEmailKind, language: 'en' | 'fr') =>
    buildSubscriptionEmail({
      kind, language, organizationName: 'A & B <Shop>', packageName: { en: 'Test package', fr: 'Forfait test' }, currency: 'XAF', total: 11_100, invoiceNumber: 'ZB-INV-2027-0001',
      dueOn: '2027-02-27', receiptNumber: 'ZB-REC-2027-0001', paidUntil: '2027-03-30', reason: 'Wrong number', howToPay: { en: 'Pay here', fr: 'Payez ici' }, link: 'https://example.test/x',
    });

  it('say the number, the last day and that data is kept, in both languages', () => {
    for (const kind of ['invoice', 'reminder', 'due'] as const) {
      expect(email(kind, 'en').text).toMatch(/ZB-INV-2027-0001[\s\S]*February 27, 2027[\s\S]*Pay here[\s\S]*March 6, 2027[\s\S]*never deleted/);
      expect(email(kind, 'fr').text).toMatch(/ZB-INV-2027-0001[\s\S]*27 février 2027[\s\S]*Payez ici[\s\S]*6 mars 2027[\s\S]*jamais supprimées/);
    }
    expect(email('paused', 'en').text).toContain('All your data is kept');
    expect(email('receipt', 'fr').text).toContain("payé jusqu'au 30 mars 2027");
    expect(email('payment-cancelled', 'en').text).toContain('Reason: Wrong number');
  });

  it('never let a name become HTML', () => {
    expect(email('invoice', 'en').html).toContain('A &amp; B &lt;Shop&gt;');
    expect(email('invoice', 'en').html).not.toContain('<Shop>');
  });
});

describe('invoice and receipt PDFs', () => {
  const invoice: SubscriptionInvoice = {
    number: 'ZB-INV-2027-0001', issuedOn: '2027-01-01', dueOn: '2027-01-05', from: '2027-01-05', to: '2027-02-04', lines: [{ text: { en: 'Test pack, one month', fr: 'Formule test, un mois' }, amount: 11_925 }],
    currency: 'XAF', total: 11_925, net: 10_000, tax: 1_925, taxRate: 19.25, status: 'paid', cancelReason: null, receiptNumber: 'ZB-REC-2027-0001',
    seller: { name: 'Test Seller', address: 'Street 1\nTown', taxId: 'T1', email: '' }, customer: { name: 'Test shop', contact: '', address: '', niu: 'M000', rccm: '' }, packageName: { en: 'Test pack', fr: 'Formule test' },
  };
  const payment: SubscriptionPayment = {
    number: 'ZB-REC-2027-0001', invoiceNumber: invoice.number, receivedOn: '2027-01-04', method: 'bank', reference: 'V 12', amount: 11_925, currency: 'XAF', from: '2027-01-05', to: '2027-02-04', status: 'valid', cancelReason: null,
  };
  const how = { en: 'Pay here', fr: 'Payez ici' };

  it('name the seller, the customer, the tax and the period, in both languages', () => {
    const receipt = subscriptionPaper(invoice, payment, how, 'fr');
    expect(receipt.title).toBe('Reçu ZB-REC-2027-0001');
    expect(receipt.parties.map((party) => party.lines)).toEqual([['Test Seller', 'Street 1', 'Town', 'Numéro fiscal: T1'], ['Test shop', 'NIU: M000']]);
    expect(receipt.totals).toEqual([['Montant hors taxe', '10 000 FCFA'], ['TVA 19,25 %', '1 925 FCFA'], ['Total payé', '11 925 FCFA']]);
    expect(receipt.facts.map(([, value]) => value)).toContain('du 5 janvier 2027 au 4 février 2027');
    expect(receipt.note).toBe('');
  });

  it('say how to pay only while the invoice is open, and no tax line without a rate', () => {
    const open = subscriptionPaper({ ...invoice, status: 'open', taxRate: null }, null, how, 'en');
    expect(open.note).toBe('Pay here');
    expect(open.totals).toEqual([['Total to pay', '11,925 FCFA']]);
  });

  it('mark what was cancelled', () => {
    expect(subscriptionPaper(invoice, { ...payment, status: 'cancelled', cancelReason: 'Wrong shop' }, how, 'en').cancelled).toBe('CANCELLED: Wrong shop');
    expect(subscriptionPaper(invoice, payment, how, 'en').cancelled).toBe('');
  });

  it('write days in the language of the reader', () => {
    expect(subscriptionDay('2027-01-08', 'en')).toBe('January 8, 2027');
    expect(subscriptionDay('2027-01-08', 'fr')).toBe('8 janvier 2027');
  });

  it('write amounts as the emails do', () => {
    for (const [amount, currency] of [[1_250_000, 'XAF'], [49, 'USD'], [1_234.5, 'USD']] as const) {
      for (const language of ['en', 'fr'] as const) expect(subscriptionMoney(amount, currency, language)).toBe(money(amount, currency, language));
    }
  });
});
