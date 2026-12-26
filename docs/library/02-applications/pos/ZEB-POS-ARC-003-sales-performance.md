---
id: ZEB-POS-ARC-003
title: "Sales performance: the shop's key figures over time (design)"
application: Zebron POS
type: Architecture
version: 0.2
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2026-12-26
created: 2026-12-26
last_reviewed: 2026-12-26
next_review:
classification: Internal
language: en
---

# Sales performance: the shop's key figures over time (design)

**Status:** approved by the Zebron owner on 26 December 2026, with every recommendation of §10. Phase 1 was released on 26 December 2026 (ZEB-PLT-RN-128), after a check on staging where a closed day of Douala Supermarket gave the same totals as its Z report and the Journal. Phases 2 and 3 are not built. A clickable preview with invented figures is in `preview/sales-performance-preview.html`.

## 1. The goal

A manager or owner opens one page and sees how the shop is doing, and whether that is better or worse than before, over periods of equal length.

**It succeeds when:** the page answers "are we selling more than last month, and than last year?" on a phone in a few seconds; its figures agree with the Z reports; and opening it does not read every sale again.

## 2. What works today

Read in the code on 26 December 2026.

| Subject | Today |
| --- | --- |
| Z report (**Close the day**) | One till, one day |
| **Journal** | One day, all tills, by till and cashier, with a file |
| **Mobile money checks** | Checks payments one by one; no totals over time |
| A week, a month, a year | Nothing |
| A comparison | Nothing for shops. Zebron's own Management dashboard compares periods, for Zebron's administrators only |

## 3. The recommendation

**A page named Performance in the till's ⋮ menu, for managers and above.** Widgets in Zebron can follow and use the same stored figures.

| Choice | For | Against |
| --- | --- | --- |
| **A page in the till (recommended)** | Next to the Journal and the Z report; managers already know the place; opens in any phone's browser; can be released with the till alone, plus one function | The person signs in to the till's address |
| Widgets in Zebron, on the shared dashboards | Next to the organization's other figures | A second place to build, explain and test before anyone has used the first |
| Both at once | Complete | Twice the work, for shops that do not use it yet |

The page works on the owner's own phone, away from the shop. Approved devices (ZEB-POS-ARC-001) limit **selling**, and must not block this page.

## 4. What the page shows

### 4.1 Figures

| Figure | Where it comes from | Notes |
| --- | --- | --- |
| Sales total | Sales | Before refunds, as "TOTAL SALES" on the Z report. "Sales less refunds" is shown under it |
| Number of sales | Sales | |
| Average sale | Sales total ÷ number of sales | |
| Payment mix | Payments of the sales | Cash, MTN MoMo, Orange Money: amount and share. A disputed payment still counts, as on the Z report |
| Refunds | Refunds | Counted on the day and the till where the money was given back, as on the Z report |
| Cancelled sales | Till events | Number and value |
| Removed lines | Till events | Lines removed and quantities lowered: number and value |
| Cash differences | Day closes | Missing and extra shown apart, so that they do not hide each other. Days not closed are counted too |

Under the figures: a chart of the period beside the earlier one; the same figures by store, till or cashier; and a list by day (by month for a year).

### 4.2 Best products and profit

| Wish | Does the data exist? |
| --- | --- |
| Best products | **Yes.** Every sale keeps its products, quantities and amounts |
| Profit, from now on | **Partly.** A product has a cost only when its deliveries are recorded with a cost in Assets & Inventory. Products without one must be shown as "cost unknown", never as pure profit |
| Profit on past sales | **No.** A sale does not keep what the product cost that day. Using today's cost for old sales would give wrong profits |

Phase 1 already stores product totals, and the cost known when each sale is counted, so that phase 2 starts with history instead of reading every sale a second time.

### 4.3 Periods and comparison

| Choice | The period | Previous period | Last year |
| --- | --- | --- | --- |
| Today | Today, up to the last full hour | Yesterday, up to the same hour | The same date, up to the same hour |
| 7 days, 30 days | Ending today | The 7 or 30 days just before | The same dates |
| This month | From the 1st to today | From the 1st of last month, the same number of days | The same dates |
| Last month | The whole month | The whole month before | The same month |
| This year | From 1 January to today | Not shown apart: it is last year | From 1 January, the same number of days |
| Custom dates | As chosen, up to 366 days | The same number of days just before | The same dates |

- **A period still in progress** is compared with the same number of elapsed days. When it includes today, both sides stop at the last full hour. The page says "Up to 14:00", and the Journal has the day to the minute.
- **Months of different lengths** (30 days against 31) are compared by their average per day, and the page says so.
- **No earlier data:** a dash and the reason, for example "No figures before 14 September 2026". If only part of the earlier period has figures, there is no percentage either.
- **A store or till newer than the earlier period:** its sales count, and the page says when it started, because part of the growth comes from it.
- **Zero earlier:** the change is shown as an amount, not as a percentage.
- 29 February is compared with 28 February.
- An arrow and words say up or down. Color only helps: up is good for sales, and not good for refunds, cancelled sales and missing cash.

### 4.4 Filters and file

- **Store, till, cashier.** A manager's role covers the whole organization, so all its stores can be chosen.
- With a cashier chosen, cash differences show "Counted per till, not per cashier": the drawer is counted for a till. Shifts (ZEB-POS-ARC-001, phase 2) can change that later.
- A refund belongs to the manager who made it, not to the cashier of the sale.
- **Export** saves the figures shown, by day, store, till and cashier, with both comparison periods, as a CSV file that opens in Excel in French and English.

## 5. How the figures are stored

### 5.1 The idea

Each sale is read **once** by the server, when it arrives, and added to small totals. The page reads only the totals.

| Record, under each store | Holds | Size |
| --- | --- | --- |
| `salesMonths/{yyyy-mm}` | For each day, till and cashier: the figures of §4.1 | About 25 KB for a shop with 2 tills; about 200 KB for 10 tills and 20 cashiers |
| `salesDays/{yyyy-mm-dd}` | The day by hour (to compare a day in progress) and by product (phase 2) | About 20 to 60 KB |
| `salesFigures/state` | How far the counting has come, and the first day with figures | Tiny |

The totals are kept as one compact text value per record, so that the database does not index each number.

### 5.2 Adding what is new

An action `salesFigures` in the existing function `inventoryAction`, which the till already uses for refunds:

1. Checks the role and the organization's limits for Zebron POS, as for refunds.
2. Reads the sales, refunds, till events and day closes that **arrived** since last time. All four already carry the server's time of arrival (`createdAt`, `at`, `at`, `closedAt`).
3. Adds each one to the day it was **made**, in the organization's time zone (saved today from its country; no new setting), and moves the mark forward, in one transaction. A run that stops halfway or runs twice therefore never counts anything twice.
4. Returns the totals of the chosen period and of its comparisons.

It counts at most once an hour for each store, when someone opens the page. The existing morning job does the same for stores with new sales, so that the page opens fast. **There is no function run for each sale, and no extra write at the till.**

The page counts up to an hour only from five minutes after it, so that the last sales have time to arrive.

### 5.3 Corrections

| Event | What happens |
| --- | --- |
| An offline till sends its sales days later | They arrive now, and are added to the day they were made. That day, week and month correct themselves |
| A sale is sent twice | The database keeps one copy, so it is counted once |
| Sales arrive after the day was closed | The page counts them; the Z report never changes. The list by day marks that day "Sales arrived after the close", with the amount |
| A refund | Counted on the day the money was given back. Earlier days do not change |
| A till is still offline | Its sales cannot be known. The page says: "Sales made offline are added once their till has sent them" |
| A till's clock is wrong | Its sales fall on the wrong day, as in the Journal today |
| Something was missed | Once a week the job compares the number of sales of recent days with the totals (a count, not a reading of sales), and counts a day again if they differ. There is no recount by hand |

### 5.4 Existing days

The first run starts from the store's first sale and works in groups of 400, over several runs if needed. It is the same code as every day, not a separate script. Until it ends, the page says "Adding up the older sales. The first time takes a few minutes…" and shows no figures yet.

### 5.5 Shared with the day copies

The accepted plan ZEB-POS-ARC-002 (on its own branch, not merged yet) sends the day's report.

- The **day's** file, WhatsApp text and email come from the saved Z report, as that plan says. This page does not change it.
- The **monthly summary** of that plan reads `salesMonths` from here. It is not calculated a second time.
- Both use one shared definition of each figure, taken from `day-close.ts`, with a test that a closed day gives the same totals in both when no sale arrived late.

## 6. Cost and speed

For a shop with 300 sales a day:

| | Reading every sale | This design |
| --- | --- | --- |
| Opening 30 days with both comparisons | About 27,000 reads, **each time** | About 6 to 10 reads |
| Opening a year with last year | About 220,000 reads | About 25 reads |
| Counting | None | About 10,000 reads a month, once for each sale |
| Cost of products, for phase 2 (only with Assets & Inventory on) | None | About 6,000 reads a month: once a day for each product sold |

- One function run for each opening. The page keeps the answer for 5 minutes, so changing a filter, the chart or the language asks for nothing.
- The page loads only when it is opened, and its charts use no outside library, so the till itself starts as fast as before.
- It needs internet. Without it, the page says so, and selling is not affected.

## 7. Access, privacy and data

| Subject | Design |
| --- | --- |
| Who sees it | Managers, administrators and owners, checked by the function. **Application access** limits for Zebron POS apply. Cashiers see neither the menu entry nor the data |
| Database rules | **No change.** Browsers have no access to the stored totals; only the function reads them. No rules or index release is needed |
| Rules size | 0 bytes added, on the platform and in the POS database |
| Names of cashiers | Shown to managers, as in the Journal today. Shops should tell their staff that results are shown by person |
| Data export | The three new records are added to the organization's data export |
| Data deletion | They are added to the lists in `organization-data-deletion-policy.ts` and go with the till's data. The totals are kept as long as the sales |
| Audit log | Each file saved is recorded, as sensitive figures leave Zebron |
| Errors | One new message, for dates that cannot be used: `ZINV-SAL-001` (ZEB-INV-ERR-001) |

## 8. The phases

### Phase 1: the page

Everything in §4 except best products and profit, in French and English.

**Done when**

- For a closed day, the page, the Journal and the Z report give the same totals.
- Tests cover: a late sale, a sale sent twice, a refund on another day, a run cut off halfway, a first run over old sales, months of different lengths, 29 February, a day in progress, no earlier data, and a cashier refused by the function.
- Checked on staging with Douala Supermarket, at 375 px and on a computer, in both languages.
- The help article, training guide, manual (en, fr) and pictures are done.

**Release:** the function from the Zebron repository, then the till with hosting only. The EduCore rules on the `main` branch of zebron-pos are not released with it.

### Phase 2: best products and profit

- Best and slowest products by amount and quantity.
- Profit only for products with a known cost, always with the share of sales it covers.

### Phase 3: in Zebron

- Widgets on the shared dashboards, from the same function.
- The monthly summary by email, with phase 2 of ZEB-POS-ARC-002.

## 9. Risks

| Risk | What we do |
| --- | --- |
| The page and the Z report differ, and trust is lost | One definition of each figure, the mark on days with late sales, and the weekly check |
| A percentage misleads after a short or closed period | No percentage without a complete earlier period; the dates compared are always written |
| A holiday falls on different days | The page compares dates, not events. The training guide explains it |
| People take the page for accounts | It says "Sales figures, not accounts"; the accountant uses the Z reports |
| Results by cashier are used unfairly | The training guide says that hours worked and the till's place change the figures |
| A very large shop fills a monthly record | At half of the size limit, a warning is logged ("A month of sales figures is large"), long before anything stops |

## 10. Decisions for the owner

One approval covers all of them, unless the owner wants something changed.

| No. | Question | Recommended |
| --- | --- | --- |
| 1 | Where does it live? | A page in the till first; Zebron widgets later |
| 2 | Who sees it? | Managers, administrators and owners, for all the stores of the organization |
| 3 | Is the main figure the sales before refunds, as on the Z report? | Yes, with "less refunds" under it |
| 4 | Up to which moment? | The last full hour; the Journal has the minute |
| 5 | Best products and profit in phase 2? | Yes, with their data collected from phase 1 |
| 6 | Show results by cashier? | Yes, for managers only |
| 7 | When to build? | On approval. It does not touch what till security changes |

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | First draft for the owner's decision |
| 0.2 | 2026-12-26 | Zebron platform team (written with Claude) | Approved by the Zebron owner ("Approve it"). Phase 1 built and released. Corrected as built: §5.3 (no recount by hand), §5.4, §6 (product costs), §7 (one new error), §9 (size of a month) |
