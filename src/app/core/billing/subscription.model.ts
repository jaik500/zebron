import { LocalText, PriceCurrency } from '../pricing/pricing-core';

/** What functions/src/subscriptions.ts gives about a subscription (ZEB-PLT-ARC-010). Days are YYYY-MM-DD. */
export type SubscriptionStatus = 'waiting' | 'active' | 'late' | 'paused' | 'ended';
export type BillingPeriod = 'monthly' | 'yearly';

export interface SubscriptionInvoice {
  number: string;
  issuedOn: string;
  dueOn: string;
  from: string;
  to: string;
  lines: { text: LocalText; amount: number }[];
  currency: PriceCurrency;
  total: number;
  net: number;
  tax: number;
  taxRate: number | null;
  status: 'open' | 'paid' | 'cancelled';
  cancelReason: string | null;
  receiptNumber: string | null;
  seller: { name: string; address: string; taxId: string; email: string };
  customer: { name: string; contact: string; address: string; niu: string; rccm: string };
  packageName: LocalText;
}

export interface SubscriptionPayment {
  number: string;
  invoiceNumber: string;
  receivedOn: string;
  method: string;
  reference: string;
  amount: number;
  currency: PriceCurrency;
  from: string;
  to: string;
  status: 'valid' | 'cancelled';
  cancelReason: string | null;
  /** Administrators only. */
  recordedByName?: string | null;
  recordedAt?: number | null;
  note?: string;
}

export interface SubscriptionOverview {
  packageName: LocalText;
  period: BillingPeriod;
  currency: PriceCurrency;
  price: number;
  status: SubscriptionStatus;
  startDate: string;
  paidUntil: string | null;
  /** With an unpaid invoice: the last day before the applications are paused. */
  lastDayOn: string | null;
  pausedApplications: string[];
  howToPay: LocalText;
  invoices: SubscriptionInvoice[];
  payments: SubscriptionPayment[];
}

export const SUBSCRIPTION_STATUS: Record<SubscriptionStatus, { label: string; classes: string }> = {
  waiting: { label: 'Waiting for the first payment', classes: 'bg-sky-50 text-sky-800' },
  active: { label: 'Active', classes: 'bg-emerald-50 text-emerald-700' },
  late: { label: 'Payment late', classes: 'bg-amber-50 text-amber-800' },
  paused: { label: 'Paused, not paid', classes: 'bg-red-50 text-red-700' },
  ended: { label: 'Subscription ended', classes: 'bg-gray-100 text-gray-600' },
};

export const PAYMENT_METHODS: readonly { id: string; label: LocalText }[] = [
  { id: 'mtn-momo', label: { en: 'MTN Mobile Money', fr: 'MTN Mobile Money' } },
  { id: 'orange-money', label: { en: 'Orange Money', fr: 'Orange Money' } },
  { id: 'bank', label: { en: 'Bank transfer', fr: 'Virement bancaire' } },
  { id: 'cash', label: { en: 'Cash', fr: 'Espèces' } },
  { id: 'other', label: { en: 'Other', fr: 'Autre' } },
];

/** Same as money() in functions/src/subscriptions-core.ts: plain spaces, which a PDF can print. */
export function subscriptionMoney(amount: number, currency: PriceCurrency, language: string): string {
  const fr = language === 'fr';
  const [whole, cents] = amount.toFixed(currency === 'XAF' ? 0 : 2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, fr ? ' ' : ',');
  if (currency === 'XAF') return `${grouped} FCFA`;
  return fr ? `${grouped},${cents} $ US` : `$${grouped}.${cents}`;
}

/** "January 8, 2027" or "8 janvier 2027", the same on every device whatever its time zone. */
export function subscriptionDay(day: string, language: string): string {
  return new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
}
