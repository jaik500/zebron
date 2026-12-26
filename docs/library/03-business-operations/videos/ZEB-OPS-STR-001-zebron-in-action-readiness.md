---
id: ZEB-OPS-STR-001
title: "Zebron in Action: readiness check for the first three videos"
application: Business operations
type: Strategy
version: 0.1
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-25
last_reviewed:
next_review:
classification: Internal
language: en
---

# Zebron in Action: readiness check

## 1. Purpose

What can honestly be filmed today for the video library "Zebron in Action", step by
step, before anyone records.

## 2. How this was checked

- **On 25 December 2026** zebron.org and staging were built from the same code
  (`master` and `production` at the same commit). So "in the code" also means "on
  zebron.org", for an organization that has the application switched on.
- Read: the code of the website, the functions and the till; the manuals; the
  knowledge articles; the release notes.
- **Looked at on staging** the same evening, in English, on a computer, signed in as the owner of
  Douala Supermarket. Nothing was changed. Section 3 lists what was seen and what was not.
- Still required: one rehearsal of the whole script before recording
  ([ZEB-OPS-SOP-003](ZEB-OPS-SOP-003-record-a-zebron-video.md), section 4).

**Marks:** ✔ works · ◐ works partly, read the note · **S** only on staging · ✖ does not
exist. No step of the three videos is "only on staging".

## 3. What was seen on staging

**Seen:** the dashboard; the menu of Assets and inventory; the stock list; the page of the oil, where
real till sales had lowered the stock; Reminders ("made every morning at 6", last made at 6:00
Cameroon time); My approvals; a purchase order with its delivery, PDF buttons and invoices; the
automatic rules; the equipment list; a laptop with its history (assigned, taken back, checked,
repaired); notifications; banners, invitations, roles, Application access and the audit log; the till,
its journal by cashier, its products and the close of the day.

**Not seen, because it would have changed the data or needs another person:** a sale from start to
finish, the payment and the printed receipt, a low product and its morning notification, the prepared
purchase request, an approval, saving a delivery, assigning and confirming, a ticket being answered.
Also not seen: the French pages, the phone pages, and the dashboard **Assets and stock** (none has been
made there yet).

**What must be fixed before filming at Douala Supermarket:**

| Seen | Why it matters |
| --- | --- |
| Marie is also a Zebron platform administrator on staging. Her dashboard says **Role: Platform Admin** | A shop owner never sees this. Film with an owner who is not one |
| The shop's logo is a picture of another company's brand | Never show another brand as the shop's logo |
| The dashboard shows an overdue "Test" training group; notifications, history and audit log are full of tests | It looks unprofessional and cannot be erased |
| The members list shows email addresses, and some help texts on that page read like notes for developers | Frame only the role menu; do not show the whole page |
| The till has no staging label | The "Fictional data" band is the only sign there. Never leave it out |

So the owner chose a **new, clean demonstration shop** on 25 December 2026, Supermarché Démo Akwa:
[ZEB-OPS-ENV-001](ZEB-OPS-ENV-001-video-demo-data.md), section 1. It was created on staging the same day, and its store, products, stock levels, rule and dashboard were entered on 26 December 2026.

## 4. Video 1: overview

| Step | State | Note |
| --- | --- | --- |
| Dashboard with application cards | ✔ | Each person sees the cards of their role |
| **Workspace** menu to move around | ✔ | |
| Groups and pages of Assets and inventory | ✔ | Since 24 December 2026 |
| A sale lowers the stock | ✔ | |
| Bell and **My approvals** | ✔ | |
| English and French, computer and phone | ◐ | Some words on the Dashboards pages are still in English on French pages |
| One sign-in for everything | ◐ | The till opens on its own page and asks for the same email and password. The script says "You sign in", not "once for everything" |

## 5. Video 2: a day in a shop

| Step asked for | State | Note |
| --- | --- | --- |
| Sign in, dashboard | ✔ | Record signed in already: never film a password |
| Zebron POS | ✔ | See the open points in section 8 |
| Customer sale, cash and mobile money | ✔ | Mobile money is **recorded**, not received or checked with the operator |
| Receipt | ✔ | Without the Epson printer, the browser's print window opens. A receipt on real 80 mm paper was not checked in the last release |
| Stock updated by the sale | ✔ | Products must be linked once (**Link POS products**). Offline sales lower it when the till is online again |
| Stock levels, minimum, **Low** | ✔ | On the Stock page, right after the sale |
| Automatic low-stock notification | ◐ | **It exists, but not at once.** Every morning at 6:00, Cameroon time, managers and above get one notification under the bell. Not on the phone's lock screen, not by email, SMS or WhatsApp |
| Automatic purchase request | ◐ | An administrator must add the rule. It prepares a **draft** in the same morning run. A product needs a cost price. It never orders |
| Purchase order | ✔ | Another person must approve the request. Zebron makes a PDF; it does not send it |
| Receiving | ✔ | The stock goes up at once |
| Reports | ◐ | The day's figures, the Z report, the till's journal, and the dashboard **Assets and stock** (figures made each morning). **There is no sales report over several days, and no sales figure on the Zebron dashboard** |
| Notifications | ✔ | Under the bell |
| Activity history | ◐ | In three places, not one: the product's page (**What happened at …**; a sale shows its receipt number, not the cashier), the till's **Journal** (cashier by name), and the **Audit Log** for the organization (administrators and owners; it does not list each sale) |

## 6. Video 3: an organization

| Step asked for | State | Note |
| --- | --- | --- |
| Dashboard | ✔ | With the organization's logo and color |
| People and roles | ✔ | Five roles. An invitation to an invented address cannot arrive, so its acceptance is not filmed |
| Permissions | ◐ | Role by role everywhere. Finer choices (**Application access**) only for Zebron POS and Assets & Inventory |
| Announcements | ✔ | **Dashboard Banners**, at the top of the dashboard. Not sent by email, SMS or automatic WhatsApp |
| Support or help desk requests | ✔ | **Report a problem** and support tickets are used in the script. The Help desk (services, response times) also works, and is kept for a later video |
| Asset: register, label, assign, return | ✔ | With confirmation by the person, and a history |

## 7. What was replaced or left out

| Asked for, or tempting | Decision |
| --- | --- |
| "Zebron alerts you the moment stock is low" | Replaced: the product shows **Low** at once; the notification comes the next morning. The story is told over an evening and the next day |
| "Zebron orders automatically" | Replaced: Zebron prepares a request, a person sends it, another approves it |
| Sales reports | Replaced by the close of the day and the journal |
| One activity history | Replaced by the item's own history, then the Audit Log |
| Order sent to the supplier by Zebron | Left out: Paul sends the PDF himself |
| Invited person accepting the invitation | Left out |
| Add-ons, automatic WhatsApp, SMS, online payment, free trial, discount | Left out: not available or not decided |
| Appointments | Left out. The staff feature map marks it as live, the project notes say "in progress", and it is in no published package. To settle before a video |
| Prices spoken aloud | Left out: the videos send people to zebron.org/pricing, so a price change does not make a video wrong |

## 8. Limits and open questions

**Before video 2 is published** (filming can start):

1. **Is Zebron POS now offered to customers?** On 23 December 2026 the owner asked staff not
   to offer it until inventory and QR codes were finished. Both are now released, and the
   packages with the till were on zebron.org/pricing on 24 December, then hidden by the owner
   on 25 December until the till is offered. Only **Organization** is public. The staff documents
   (ZEB-OPS-TM-001, `docs/ZEBRON-CONTEXT.md`) still say "do not offer".
2. **The legal check on data storage** (Law No. 2024/017) before the first real shop is still
   written down as open.
3. **How a new shop asks for the package.** The registration form with a choice of package was being
   tested on 25 December 2026 (draft release note ZEB-PLT-RN-113). Until it is on zebron.org, the
   scripts say "write to us".

**The prices** (checked on 25 December 2026, for the description under a video only; Till and Shop are hidden, so do not use them for now):

| Package | Cameroon, VAT included | United States |
| --- | --- | --- |
| Till (hidden) | 7,500 FCFA a month or 75,000 a year | Not offered |
| Shop (hidden) | 15,000 FCFA a month or 150,000 a year | Not offered |
| Organization, up to 25 staff | 25,000 FCFA a month or 250,000 a year | $49 a month or $490 a year |

In Cameroon, plus 25,000 FCFA once for setup and training.

## 9. Related documents

- Scripts: ZEB-OPS-COM-005, ZEB-OPS-COM-006, ZEB-OPS-COM-007
- ZEB-OPS-ENV-001 Demo data, ZEB-OPS-SOP-003 Recording guide, ZEB-OPS-STR-002 Later videos
- Manuals: ZEB-POS-UM-001, ZEB-INV-UM-001, ZEB-PLT-UM-001

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-25 | Zebron platform team (written with Claude) | First draft |
