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
- **Not done yet:** trying the steps on the screen on staging. Nobody was signed in
  there. Earlier releases tried most of them on staging, as their release notes say. The
  rehearsal in [ZEB-OPS-SOP-003](ZEB-OPS-SOP-003-record-a-zebron-video.md), section 4, is
  therefore required before recording.

**Marks:** ✔ works · ◐ works partly, read the note · **S** only on staging · ✖ does not
exist. No step of the three videos is "only on staging".

## 3. Video 1: overview

| Step | State | Note |
| --- | --- | --- |
| Dashboard with application cards | ✔ | Each person sees the cards of their role |
| **Workspace** menu to move around | ✔ | |
| Groups and pages of Assets and inventory | ✔ | Since 24 December 2026 |
| A sale lowers the stock | ✔ | |
| Bell and **My approvals** | ✔ | |
| English and French, computer and phone | ◐ | Some words on the Dashboards pages are still in English on French pages |
| One sign-in for everything | ◐ | The till opens on its own page and asks for the same email and password. The script says "You sign in", not "once for everything" |

## 4. Video 2: a day in a shop

| Step asked for | State | Note |
| --- | --- | --- |
| Sign in, dashboard | ✔ | Record signed in already: never film a password |
| Zebron POS | ✔ | See the two open points in section 6 |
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
| Activity history | ◐ | In three places, not one: the item's page (**What happened at …**), the till's **Journal**, and the **Audit Log** for the organization (administrators and owners) |

## 5. Video 3: an organization

| Step asked for | State | Note |
| --- | --- | --- |
| Dashboard | ✔ | With the organization's logo and color |
| People and roles | ✔ | Five roles. An invitation to an invented address cannot arrive, so its acceptance is not filmed |
| Permissions | ◐ | Role by role everywhere. Finer choices (**Application access**) only for Zebron POS and Assets & Inventory |
| Announcements | ✔ | **Dashboard Banners**, at the top of the dashboard. Not sent by email, SMS or automatic WhatsApp |
| Support or help desk requests | ✔ | **Report a problem** and support tickets are used in the script. The Help desk (services, response times) also works, and is kept for a later video |
| Asset: register, label, assign, return | ✔ | With confirmation by the person, and a history |

## 6. What was replaced or left out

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

## 7. Limits and open questions

**Before video 2 is published** (filming can start):

1. **Is Zebron POS now offered to customers?** On 23 December 2026 the owner asked staff not
   to offer it until inventory and QR codes were finished. Both are now released, and the
   packages with the till are on zebron.org/pricing since 24 December. The staff documents
   (ZEB-OPS-TM-001, `docs/ZEBRON-CONTEXT.md`) still say "do not offer".
2. **The legal check on data storage** (Law No. 2024/017) before the first real shop is still
   written down as open.
3. **How a new shop asks for the package.** The registration form did not offer the till or
   the inventory when this was written. The scripts therefore say "write to us".

**The published prices** (checked on 25 December 2026, for the description under a video only):

| Package | Cameroon, VAT included | United States |
| --- | --- | --- |
| Till | 7,500 FCFA a month or 75,000 a year | Not offered |
| Shop | 15,000 FCFA a month or 150,000 a year | Not offered |
| Organization, up to 25 staff | 25,000 FCFA a month or 250,000 a year | $49 a month or $490 a year |

In Cameroon, plus 25,000 FCFA once for setup and training.

## 8. Related documents

- Scripts: ZEB-OPS-COM-005, ZEB-OPS-COM-006, ZEB-OPS-COM-007
- ZEB-OPS-ENV-001 Demo data, ZEB-OPS-SOP-003 Recording guide, ZEB-OPS-STR-002 Later videos
- Manuals: ZEB-POS-UM-001, ZEB-INV-UM-001, ZEB-PLT-UM-001

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-25 | Zebron platform team (written with Claude) | First draft |
