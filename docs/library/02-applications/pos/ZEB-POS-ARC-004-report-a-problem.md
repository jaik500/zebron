---
id: ZEB-POS-ARC-004
title: "Report a problem from the till (plan)"
application: Zebron POS
type: Architecture
version: 0.4
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-26
last_reviewed: 2026-12-31
next_review:
classification: Internal
language: en
---

# Report a problem from the till (plan)

**Status:** the owner accepted the eight decisions in §8 on 26 December 2026. Phase 1 is built and live since 31 December 2026 (ZEB-PLT-RN-161). §2 describes the situation before it. Phase 2 is not built.

## 1. The goal

A cashier with a problem tells the right person in under a minute, without leaving the till, without losing the sale in progress, and also when the internet is down.

**It succeeds when:** the shop's managers get a ticket that says which till, who, when and what; one report never becomes two tickets; and Zebron hears of it only when a manager decides so.

## 2. What works today

Read in the code of Zebron and of the till on 26 December 2026, not tested on a till.

| Subject | Today |
| --- | --- |
| Reporting from the till | Not possible. A cashier must open zebron.org and sign in there |
| A ticket to one's own organization | Works for any active member (`createSupportTicket`, `handledBy: "organization"`). The till already calls functions in the same way |
| Where managers see it, **without** Assets and inventory | **Administration → Support Tickets → Requests from members** (`/partner/org/{organization}/support`). The page does not depend on Assets and inventory. Its Help desk (services, response times) is an extra, not needed here |
| How managers are told | An email and a line under the bell on zebron.org for every manager, administrator and owner (up to 25 emails), and a phone notification for those who turned it on. **Nothing appears on the till.** Emails are in English only |
| Passing a ticket to Zebron | A manager can, with **Send to Zebron Support** on the ticket and a note. **Not for a ticket they opened themselves:** the server then sees them only as the person who asked. In a small shop the manager is often the cashier, so this must be fixed |
| Sending the same report twice | **Makes two tickets.** The function has no request ID; stock movements have one |
| Subject and category | A subject of 4 to 150 characters and a text of at least 10. The eight categories have none for a printer or a scanner; "Billing" means contracts with Zebron, not a customer's payment |
| Linking equipment | A ticket can hold up to 10 items, only with Assets and inventory on. A till has no link to its equipment record. If a link is refused, **the whole ticket is refused** |
| Limits | 20 tickets a day for each person, all tickets together. None for a shop |
| The sale in progress | Kept when the cashier opens another page of the till; **lost if the page is reloaded** |
| Error IDs and app version | The till shows neither. The error catalogue (ZEB-POS-ERR-001) is not written |

## 3. The main choices

| Question | Choice | Why |
| --- | --- | --- |
| Who receives it? | The shop's managers, on the page they already have | Most problems (paper, cable, price) are solved in the shop. No second list to follow |
| A new ticket system for the till? | No, the existing tickets with small additions | Replies, notifications and passing on to Zebron already work |
| How is a second ticket avoided? | The till gives each report an ID once, and the server uses it as the ticket's own ID | A repeat finds the first ticket and gets its number back |
| What if the cashier has left when the internet returns? | The report waits for them. Another person signed in on that till sees it and can press **Send now**; the ticket names both | Nobody "writes" a ticket without knowing it, and nothing stays stuck |
| Who chooses the linked equipment? | The server, from the till's name. If it cannot, the ticket is sent without the link | The cashier has nothing to choose, and a link never blocks a report |

## 4. The design

**For the person at the till**

1. **⋮ → Report a problem**, also on the **Unsent sales** page. It opens over the current page: the sale stays as it is, and nothing reloads.
2. **What is wrong?** Printer · Scanner · Payment · Product or price · The till · Something else.
3. **Can you still sell?** Yes · No. "No" makes the ticket high priority.
4. A sentence, optional except for "Something else", with: "Do not write a customer's name, number or payment details."
5. **What will be sent** shows everything the till adds, then **Send**.
6. "Sent. Ticket ZB-…" or "No internet. Kept on this till; it is sent when the internet returns." Both add, when the till cannot sell: "**Call your manager now.**"

**What the till adds:** shop, till name, person, time on the till, app version, language, online or offline, number of unsent and of refused sales, and the ID and time of the last error. Never the sale in progress, a receipt, a customer, an amount, a payment number or the full text of an error.

**What the manager gets**

| Choice at the till | Ticket category | Subject, for example |
| --- | --- | --- |
| Printer, Scanner, Payment, The till | Something isn't working | "Till C1, Akwa shop: printer" |
| Product or price | Content or data | "Till C1, Akwa shop: product or price" |
| Something else | Something else | "Till C1, Akwa shop: other problem" |

The till builds the subject and the text, so both always meet the rules above. No category is added.

**A manager at the till** also chooses who answers: **My shop** or **Zebron Support**. Zebron already allows this for managers. A cashier never has this choice.

**Limits.** At most 10 reports an hour for each shop, besides the 20 tickets a day for each person. At most 10 reports wait on one till. After a report, the same choice within 10 minutes first shows "Already reported: ZB-…". A report over a limit stays on the till, with "Call your manager".

**What it cannot do.** It needs a person signed in and a till that opens. Otherwise the manual gives the other ways: the manager, or Help & Support on a phone.

## 5. How it works (for developers)

- **Function:** `createSupportTicket` gets two optional fields, so today's callers do not change: `requestId` and `till` (store ID, till name, version, error ID, counts; each checked for type and length).
- **No second ticket:** the document ID is a hash of the organization and `requestId`, written with `create`. The membership check comes first, then the look for an existing ticket, then the limits, so a repeat is never refused or counted. It does not depend on who sends. If the function stops between saving and notifying, the ticket is on the page but its email is missing; accepted.
- **Shop limit:** the hourly counter of `form-guard.ts`, by organization and store.
- **Equipment:** a manager links a till once to an item (**Settings → Tills**, from ZEB-POS-ARC-001). The item ID is kept with `registers/{till}`, in a part browsers cannot write; the function reads it, and drops the link if it cannot be used.
- **Passing on:** `escalateTicket` and `canEscalate` also accept the requester when they are a manager of the ticket's organization.
- **Waiting reports:** their own IndexedDB database, never the sales journal's. Sent at start, when the connection returns, and with longer pauses after a failure; sales go first. A refused report stays visible with the reason. Sent ones are removed after 30 days.
- **Last error:** the till keeps only the ID and time. The first version gives IDs to the errors that matter: sale refused, journal not written, printer not reached, no connection to a function.
- **Rules:** none change. Tickets are read and written by functions only.

**Cost of one report,** estimated from the code for a shop of 10 people with 3 managers: one function run, about 40 reads, about 20 writes (most count the emails sent) and 4 emails (one to the cashier). Half of the reads are the member list, read twice today; reading it once saves 10. A linked item adds about 8 reads. Nothing is read while the till is idle. `listMySupportTickets` can read up to 400 tickets, so the till never uses it.

## 6. The phases

**Phase 1, before the pilot shops** (after phase 1 of till security): §4 in French and English, waiting offline, no second ticket, the limits, passing on one's own ticket, app version and first error IDs. Without equipment links and photos.

**Phase 2, during the pilots:** the equipment link; and **My reports** on the till: the status and last answer of the person's last five reports from this till, read only when opened.

**Phase 3, if the pilots ask for it:** one photo, made smaller on the till, with a warning about customers and payment screens; ticket emails in French.

**Order of release:** Zebron's function first, then the till. If phase 1 of till security is late, this can go first: the till's name and shop are enough. Two devices may then carry the same name.

## 7. How it is tested

- **Automatic:** the same report sent twice, twice at once, and by two people gives one ticket; a repeat works at the limit; a person outside the organization is refused; a cashier cannot send to Zebron; a manager can pass on their own ticket and a cashier cannot; today's ticket forms still work. In phase 2: an unusable equipment link still gives a ticket.
- **On staging, with Douala Supermarket,** computer and phone, French and English: report with three articles in the sale, then finish it; report offline, restart, reconnect; cut the connection just after **Send**; change cashier while a report waits; read the ticket for anything about a customer or payment.
- **With Assets and inventory off:** the manager gets the email and finds the ticket.
- **Speed:** opening the till and making a sale take as long as before.
- **Documentation in the same change:** ZEB-POS-UM-001, ZEB-PLT-UM-001, ZEB-POS-ERR-001 (created), knowledge articles, and training for cashiers, managers and support, with pictures.

| Risk | What we do |
| --- | --- |
| Managers do not see it, because nothing appears on the till | Email and bell from the start; the setup of each pilot shop includes turning on phone notifications |
| A cashier waits for an answer instead of calling | The message after sending says to call when they cannot sell |
| Someone writes a customer's details | The warning; the till itself never adds any |

## 8. Decisions of the owner (accepted 26 December 2026)

| No. | Question | Decision |
| --- | --- | --- |
| 1 | Do reports go to the shop's managers first, and to Zebron only when a manager passes them on? | Yes |
| 2 | May a manager at the till send straight to Zebron? | Yes, managers and above only |
| 3 | Are the six choices right, with the question "Can you still sell?"? | Yes; adjust them after the pilots |
| 4 | When the cashier has left, may the next person send the waiting report, with both names on it? | Yes |
| 5 | Are the limits right: 10 reports an hour for each shop, 20 tickets a day for each person? | Yes |
| 6 | Do the equipment link, answers on the till and photos come after the first version? | Yes, in phases 2 and 3 |
| 7 | Keep the order: till security phase 1 first, then this? | Yes; if security is late, build this first |
| 8 | Ticket emails are in English only. Is that acceptable for the pilots? | Yes, for the pilots; what the cashier writes stays in their language |

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | First draft for the owner's decision |
| 0.2 | 2026-12-26 | Zebron platform team (written with Claude) | The owner accepted the eight decisions in §8 |
| 0.3 | 2026-12-31 | Zebron platform team (written with Claude) | Phase 1 built, on staging. The version sent is the name of the till's build; an error older than 24 hours is not sent; "Something else" is never treated as already reported |
| 0.4 | 2026-12-31 | Zebron platform team (written with Claude) | Phase 1 released (ZEB-PLT-RN-161) |
