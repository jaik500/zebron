---
id: ZEB-PLT-ARC-010
title: "Subscriptions paid by hand: invoices, receipts, reminders and pauses"
application: Platform
type: Architecture
version: 0.3
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2027-01-01
last_reviewed:
next_review:
classification: Internal
language: en
---

# Subscriptions paid by hand: invoices, receipts, reminders and pauses

**Status:** step 1 of the plan in ZEB-PLT-STR-004. The owner accepted it on 1 January 2027 ("Yes, start step 1"). Checked on staging the same day, then released to zebron.org on the owner's word ("Yes, release it", ZEB-PLT-RN-177). No subscription is started for a real customer before the open questions of §8 are answered.

## 1. What it does

1. A platform administrator starts a subscription for an organization, from the published prices. Zebron makes the invoice and emails it.
2. The organization pays outside Zebron. The administrator sees the money arrive and records it with its reference. Zebron makes the receipt and emails it.
3. Every morning Zebron sends the next invoices and reminders, and pauses the applications of a package that stays unpaid.

**Not in it:** any connection to MTN, Orange or another provider, a Pay button, sending money, and the money of shops and schools. Those are steps 2 and 3 of ZEB-PLT-STR-004.

## 2. Rules the owner accepted

| Rule | Detail |
| --- | --- |
| Reminders | 7 days before the payment day, and on the day |
| Late payment | 7 extra days, then the paid applications are paused. Data is never deleted |
| Who records a payment | Zebron platform administrators only, always with its reference |

## 3. Choices made while building

They follow from the rules or protect people. The owner can change them.

| Choice | Why |
| --- | --- |
| An organization without a subscription is never invoiced or paused | Existing organizations keep what they have |
| A renewal's payment day is the last paid day; its invoice is made 7 days before and is the first reminder | One email, not two on the same day |
| Periods are counted from the first day | A subscription started on the 31st does not drift to the 28th |
| Money that arrives after the pause starts a new period on the day it arrived | Nobody pays for days they could not use |
| Money that arrived in time but was recorded late keeps the normal period | The organization did nothing wrong |
| Only the full amount of an invoice is accepted | A part payment would need rules nobody has decided |
| The price is kept from the day the subscription starts | A new published price does not change an agreement. To change it, end the subscription and start another |
| A subscription does not switch applications on | That stays a decision in Partner Requests |
| Only applications the late payment switched off come back with the payment | One suspended for another reason stays off |
| Ending a subscription leaves the applications as they are | A person decides about them |
| A cancelled payment gives the full time again | The organization believed it had paid |

## 4. Data

No collection has a Firestore rule, so no browser reads or writes them (`tests/firestore/subscriptions.rules.test.ts`).

| Document | Content |
| --- | --- |
| `subscriptions/{organizationId}` | Package, applications, currency, price, period, first day, periods paid, `paidUntil`, the open invoice and its stage, `nextActionOn`, `pausedApplications`, `lastPayment` |
| `subscriptionInvoices/{number}` | Lines, total, tax, period, payment day, and the seller's and customer's details as they were. `status`: open, paid, cancelled |
| `subscriptionPayments/{number}` | The receipt: method, reference, day, amount, period, who recorded it. `status`: valid, cancelled. `before`: what to go back to |
| `subscriptionReferences/{hash}` | Which receipt used a reference with a payment method, for all organizations |
| `platformBilling/settings` | Seller's name, address, tax number, tax rates, how to pay |
| `platformBilling/counters` | Last number of each series and year |

Numbers are `ZB-INV-2027-0001` and `ZB-REC-2027-0001`, one series a year, given inside the same transaction as the document, so there is no gap and no double. Nothing is erased: a mistake is cancelled with a reason.

Days are written YYYY-MM-DD. Today is the day in Douala for FCFA and in New York for US dollars.

## 5. Functions

| Function | What |
| --- | --- |
| `subscriptionAction` | Platform administrators: `list`, `load`, `start`, `pay`, `cancelPayment`, `end`, `saveSettings` |
| `subscriptionDailyCheck` | 07:00 in Douala. One query on `nextActionOn`, one step per subscription and day: `invoice`, `remind`, `due`, `pause` |
| `getOrganizationContractOverview` | Gives managers and above their subscription, without administrators' notes or names |

The rules are in `functions/src/subscriptions-core.ts`, without Firestore, and the emails in `subscription-emails.ts`. A step is done once, and never earlier than the one before it: if the check did not run for some days, people still get the last reminder before a pause. A suspended organization is left alone until it is active again.

**Paying twice** is stopped three ways: the invoice must still be open, the reference must be new, and both are checked in the transaction that writes the receipt.

**Emails** go through `organizationEmailOutbox` in the same transaction, to the billing contact and the owners, in the organization's language.

## 6. Cost

One function run and one query a day when nothing is due. Contract & Billing reads one more document for an organization without a subscription.

## 7. Pages

- **Admin → Subscriptions** (`/admin/subscriptions`): the list, **New subscription**, **Seller and payment details**, one organization with **Record payment**.
- **Administration → Contract & Billing**: the **Subscription** card, with the invoices and receipts as PDF.

## 8. Before the first real customer

| Question | Who |
| --- | --- |
| May a United States company show and charge Cameroonian VAT (19.25%), and must it register for it? Until the answer, leave the tax empty | Accountant |
| Do the invoice and receipt hold everything Cameroonian and United States law asks for? | Accountant |
| Sections 6 and 8 of the partner agreement do not mention the 7 extra days and the pause. They should before the first invoice | Lawyer, then the owner |
| How long invoices and receipts must be kept after an organization leaves | Accountant |
| Refunds: nothing is built | Owner |

## 9. What step 2 would add

A provider's confirmed payment would call the same code as **Record payment**, with the provider's transaction number as its reference. Dates, invoices, receipts and pauses would not change.

## 10. Staging check, 1 January 2027

Done with two demo shops and a test seller: start, a wrong amount refused, the payment recorded, the same reference refused for another shop, the payment cancelled, the subscription ended, and the card in Contract & Billing in English and French on a phone. Both test subscriptions are ended.

**Not seen on staging:** the emails arriving, and the reminders and the pause, which need days to pass. The integration tests cover the reminders and the pause by moving the date.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2027-01-01 | Zebron platform team (written with Claude) | First version, with the build for staging |
| 0.2 | 2027-01-01 | Zebron platform team (written with Claude) | §10: staging check |
| 0.3 | 2027-01-01 | Zebron platform team (written with Claude) | Released to zebron.org (ZEB-PLT-RN-177) |
