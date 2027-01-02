---
id: ZEB-OPS-STR-003
title: "Open checks: what Zebron has skipped or postponed"
application: Business operations
type: Strategy
version: 0.10
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2027-01-02
last_reviewed: 2027-01-02
next_review:
classification: Internal
language: en
---

# Open checks: what Zebron has skipped or postponed

One list of the checks that only a person outside the code can do (lawyer, accountant, teacher, French speaker, tester, owner), and of the features that wait on purpose.

- **Open** = nobody has done it, as far as the documents show. **Waiting** = the owner chose to wait. **In progress** = started.
- **"No record found"** means that we found nothing written. It does not mean that nobody did it.
- An item is closed only when the owner says so, or when a document records it. It then moves to section 7. Numbers are never used again.
- **Urgency** and section 1 are suggestions. The other columns are facts from the sources.
- This list gives no legal, tax or academic opinion. The GitHub repository is public: no quiz questions or answers, no names of people outside, no secrets.

**Count on 2 January 2027**

| Kind | Open items |
| --- | --- |
| Legal (lawyer) | 14 |
| Accountant | 4 |
| Academic and language (teacher, specialist, French speaker) | 6 |
| Real-world test | 9 |
| Owner: approval, decision or information | 7 |
| **Total** | **40** |
| Features postponed on purpose (section 6) | 19 |

An item that needs two people is counted once, under the first one named.

## 1. What to do first

These five are **suggestions**. The facts behind them are in the items named.

| | What | Why first | What the owner does |
| --- | --- | --- | --- |
| 1 | Prizes of the weekly quiz (**C01**) | It concerns something people already use | Say what was checked about prizes by chance, so that it is written down. If nothing was, switch **Prizes on** off in **Admin → Pick a Number → Settings** for the next quizzes, until it is |
| 2 | Letter about shops' data (**C10**) | No real shop can start before the answer, and the answer takes time | Choose a lawyer in Cameroon and send the letter ZEB-POS-COM-001 |
| 3 | The till on real equipment (**C12**) | It needs nobody else, and a fault found now is cheaper than in a shop | Half a day with two devices, the receipt printer, and the internet switched off |
| 4 | One meeting with an accountant (**C11**, **C15**, **C07**) | One meeting answers the questions for the pilot shop, for subscriptions and for the foreign company tax | Choose the accountant and take the questions of these three items |
| 5 | The health courses (**C03**) | Learners may rely on them for work with patients | Ask a nurse or nursing teacher to read the nursing assistant, home health aide and nursing exam material |

## 2. Already on zebron.org: the check comes after

| No. | What is open | Application | Who | What it blocks | Urgency | State | Last checked | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C01 | **Legal.** Rules on prizes by chance, in Cameroon and in the owner's country. The switch asks an administrator to confirm that they were checked; no record of what was found | Quiz of the Week | Owner first, then a lawyer if needed | Every prize, and the future prize seasons | Now | Open. On 1 January 2027 the owner confirmed that prizes are on. The setting was not read again for this list | 2 Jan 2027 | [STR-002 §16.2](../01-platform/ZEB-PLT-STR-002-pick-a-number-quiz-game.md), [STR-004 §7.5](../01-platform/ZEB-PLT-STR-004-mobile-money.md), memory note `zebron-weekly-quiz` |
| C02 | **Academic.** A teacher checks the questions of each quiz before it opens, and reads the texts members see | Quiz of the Week | Teacher | Each new quiz | Before each quiz | Open. No record found in the documents; the names typed under **Checked by** on zebron.org were not looked at. 20 new drafts (100 questions) are on zebron.org, not checked by a teacher, as reported by the session that made them | 2 Jan 2027 | [RN-146](../01-platform/release-notes/ZEB-PLT-RN-146-2026-12-27.md), [RN-180](../01-platform/release-notes/ZEB-PLT-RN-180-2027-01-01.md) |
| C03 | **Academic.** A specialist reads the courses and Test Center questions. Health first (nursing assistant, home health aide, nursing exam practice), then the others | Courses, Test Center | Nurse or nursing teacher; then a specialist per subject | Nothing technically: they are published | Now for health; later for the rest | Open. No record found of such a check | 2 Jan 2027 | `scripts/cna-program`, `scripts/home-health-aide-program`, `scripts/nursing-question-bank`, [RN-081](../01-platform/release-notes/ZEB-PLT-RN-081-2026-12-22.md), [RN-087](../01-platform/release-notes/ZEB-PLT-RN-087-2026-12-23.md) |
| C04 | **Legal.** New Terms of Use and Privacy Policy, the Community Standards, the minimum age, and the duty to report crimes against children. Today's pages carry other texts; no record found of a lawyer's review. The program uses 13 years; the draft privacy policy says [16] | Whole platform | Lawyer (Cameroon and United States), then the owner | Publishing the new texts; their French version | Soon | Open. Drafts ready. The Community Standards are in effect since 7 December 2026 without a lawyer's review | 2 Jan 2027 | [POL-001](../01-platform/ZEB-PLT-POL-001-terms-of-use.md), [SEC-004](../01-platform/ZEB-PLT-SEC-004-privacy-policy.md), [RCN-POL-001](../02-applications/rondconnect/ZEB-RCN-POL-001-community-standards.md), [SOP-002](../01-platform/ZEB-PLT-SOP-002-trust-safety-and-moderation.md) |
| C05 | **Legal.** Children's data law in Cameroon and the United States for games without an account; whether a short notice for children is wanted | Zebron Kids | Lawyer, then the owner | Any account or online score for children | Medium | Open. The games are live and keep progress on the device only | 2 Jan 2027 | [Kids plan §11](../../KIDS-GAMES-PLAN.md) |
| C06 | **Academic.** A teacher and a few children read the six stories; people from the three areas confirm names and customs in booklet 2 | Zebron Stories | Teacher, children, people from the areas | Nothing today; selling or printing them later | Medium | Open. The owner chose to release first | 2 Jan 2027 | [RN-134](../01-platform/release-notes/ZEB-PLT-RN-134-2026-12-26.md), [RN-138](../01-platform/release-notes/ZEB-PLT-RN-138-2026-12-26.md) |
| C07 | **Accountant.** Cameroon's tax on foreign digital companies, which our reading says can depend on the number of accounts in Cameroon, even before the first payment; and United States taxes, not studied | Whole platform | Accountant | Nothing known today | Medium: count the accounts in Cameroon now and then | Open | 2 Jan 2027 | [STR-004 §7.3](../01-platform/ZEB-PLT-STR-004-mobile-money.md) |
| C08 | **Academic.** A French speaker reads the French courses, the stories and the main pages. A human check of machine drafts was recommended | Courses, Stories, whole site | French speaker | Nothing technically: they are published | Medium | Open. No record found, except the riddles, which are done (section 7) | 2 Jan 2027 | [French courses proposal](../../FRENCH-COURSES-PROPOSAL.md), [RN-081](../01-platform/release-notes/ZEB-PLT-RN-081-2026-12-22.md) |
| C09 | **Legal.** The United States rule on consumer reviews, and the position in Cameroon | Reviews of courses, sellers and services | Lawyer | Nothing today | Low: add it to another letter | Open. Live since December 2026 | 2 Jan 2027 | [ARC-006](../01-platform/ZEB-PLT-ARC-006-shared-reviews-and-feedback.md) |
| C34 | **Test.** Recent pages on a real phone: many release notes say "not tried on a real phone". Also the appointment reminder, the sound of **Listen** in the stories, and **Administration → Your data**: start an export, close the card while it runs, open it again | Whole site, Appointments, Stories | Owner or tester, one iPhone and one Android | Nothing | Medium | Open. The demo till was tried on a real tablet on 2 January 2027 | 2 Jan 2027 | [RN-158](../01-platform/release-notes/ZEB-PLT-RN-158-2026-12-31.md), [RN-137](../01-platform/release-notes/ZEB-PLT-RN-137-2026-12-26.md), [RN-187](../01-platform/release-notes/ZEB-PLT-RN-187-2027-01-02.md) |
| C35 | **Test.** The pages signed in as manager, staff and member, and an approval by a second person. Automatic tests cover them; no person has tried them | Assets & Inventory | Tester with three accounts | Nothing | Before the first customer uses it | Open. ZEB-OPS-SOP-007 tries stock and counts as a manager only | 2 Jan 2027 | [RN-100](../01-platform/release-notes/ZEB-PLT-RN-100-2026-12-23.md), [RN-102](../01-platform/release-notes/ZEB-PLT-RN-102-2026-12-23.md), [RN-103](../01-platform/release-notes/ZEB-PLT-RN-103-2026-12-23.md) |

## 3. Before the first pilot shop

| No. | What is open | Application | Who | What it blocks | Urgency | State | Last checked | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C10 | **Legal.** May shops' data be kept as today (Law No. 2024/017)? Nine questions; 1, 2, 3 and 7 are the most urgent | Zebron POS | Lawyer in Cameroon; the owner sends the letter | The first real shop | Now | Open. Letter written 2 January 2027, in the owner's **My documents**, not sent | 2 Jan 2027 | ZEB-POS-COM-001, branch `claude/pilot-shop-list` |
| C11 | **Accountant.** The VAT rate, which products are exempt, what a receipt must show, and electronic invoicing with the tax office | Zebron POS | Accountant in Cameroon | The first real sale | Now | Open. Agreed already: a new receipt series when a till is replaced (section 7) | 2 Jan 2027 | [POS manual](../02-applications/pos/ZEB-POS-UM-001-user-manual.md), [Cameroon plan](../../CAMEROON-PLATFORM-PLAN.md) |
| C12 | **Test.** Two physical devices, a real receipt printer, opening the till without internet after a restart, and **Report a problem** on a shop's device | Zebron POS | Owner or tester | The first real shop | Now | Open. The step-by-step test is written: ZEB-OPS-SOP-007 | 2 Jan 2027 | [RN-151](../01-platform/release-notes/ZEB-PLT-RN-151-2026-12-31.md), [RN-161](../01-platform/release-notes/ZEB-PLT-RN-161-2026-12-31.md) |
| C13 | **Owner.** Choose the shop, the price of the pilot, and a short written agreement | Zebron POS | Owner | The first real shop | After C10 to C12 | Open. The one-page list is written | 2 Jan 2027 | ZEB-OPS-SOP-006, branch `claude/pilot-shop-list` |
| C14 | **Legal.** The data processing agreement with organizations and the record of what Zebron stores | Whole platform | Lawyer in Cameroon | An organization accepting the agreement; its French version | With C10 | Open. Drafts ready | 2 Jan 2027 | [SEC-003](../01-platform/ZEB-PLT-SEC-003-data-processing-agreement.md), [SEC-002](../01-platform/ZEB-PLT-SEC-002-record-of-processing.md) |

## 4. Before the first paying customer

| No. | What is open | Application | Who | What it blocks | Urgency | State | Last checked | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C15 | **Accountant.** May a United States company show and charge Cameroon's VAT? Do our invoice and receipt show everything needed? How long are they kept? | Subscriptions | Accountant | The first subscription of a real customer | Before the first sale | Open. Until the answer, the tax stays empty | 2 Jan 2027 | [ARC-010 §8](../01-platform/ZEB-PLT-ARC-010-subscriptions.md) |
| C16 | **Legal.** The Zebron Partner Agreement, which is a template; and its sections 6 and 8, which do not mention the 7 extra days and the pause | Contract & Billing | Lawyer, then the owner | The first invoice | Before the first sale | Open | 2 Jan 2027 | `functions/src/contract-terms.ts`, [ARC-010 §8](../01-platform/ZEB-PLT-ARC-010-subscriptions.md) |
| C17 | **Owner.** The seller's legal name and details in **Admin → Subscriptions → Seller and payment details**, and a rule for refunds | Subscriptions | Owner | The first invoice | Before the first sale | Open | 2 Jan 2027 | [RN-177](../01-platform/release-notes/ZEB-PLT-RN-177-2027-01-01.md) |
| C18 | **Test.** See the emails arrive, then the reminders and the pause | Subscriptions | Tester, on staging | Trust in the first real subscription | Look on 25 January and 9 February 2027 | In progress: a test subscription runs on staging | 2 Jan 2027 | [RN-177](../01-platform/release-notes/ZEB-PLT-RN-177-2027-01-01.md), memory note `zebron-mobile-money` |
| C19 | **Legal.** Licences, a United States company holding a merchant wallet, and the new regional payment rules (points marked L) | Mobile Money | Lawyer; the provider for some points | Automatic payments and payouts | After a provider's written answer | Open. No provider asked yet | 2 Jan 2027 | [STR-004 §7](../01-platform/ZEB-PLT-STR-004-mobile-money.md) |

## 5. Before other next steps

| No. | What is open | Application | Who | What it blocks | Urgency | State | Last checked | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C20 | **Academic.** A person checks all 320 questions, in English and French: the first 240 and 80 new ones | Risk It or Keep It | The owner chose to do it personally | Opening the game to players | When the owner wants the game | In progress; the owner has not said that the questions are checked. The game is on zebron.org since 2 January 2027 (ZEB-PLT-RN-190), **closed**, with all 320 questions loaded: nobody can play until the name of a real checker is entered | 2 Jan 2027 | [STR-003](../01-platform/ZEB-PLT-STR-003-zebron-games.md), branch `release/risk-it`, memory note `zebron-risk-it` |
| C21 | **Academic.** A French speaker reads the French text aloud | Video "Three mistakes we made" | French speaker | Recording the video | Before recording | Open. The owner approved the script | 2 Jan 2027 | `docs/course-videos/building-zebron-episode-1.md`, branch `claude/episode-1-merge` |
| C22 | **Legal.** Pupils' data: 14 questions | Zebron EduCore | Lawyer in Cameroon; the owner sends the letter | The first real pupil, parents' access, recognizable pupils in photos, discipline records | When a school shows interest | Waiting, by the owner's decision of 1 January 2027. Not sent | 2 Jan 2027 | [EDU-COM-001](../02-applications/educore/ZEB-EDU-COM-001-questions-for-the-lawyer.md) |
| C23 | **Legal.** Is the name EduCore free to use? Other school products have it | Zebron EduCore | Owner, then a lawyer if needed | Printing, registering or advertising the name | Before advertising | Open | 2 Jan 2027 | [EDU-STR-001](../02-applications/educore/ZEB-EDU-STR-001-educore-plan.md) |
| C24 | **Owner.** A blank French-speaking and a blank English-speaking report card from real schools | Zebron EduCore | Owner | The official heading of report cards | With the first school | Open | 2 Jan 2027 | [EDU-ARC-001](../02-applications/educore/ZEB-EDU-ARC-001-educore-design.md) |
| C25 | **Test.** Fee receipts, report cards and portal invitations printed on real paper | Zebron EduCore | Tester | Nothing today | With the first school | Open | 2 Jan 2027 | [RN-144](../01-platform/release-notes/ZEB-PLT-RN-144-2026-12-27.md), [RN-174](../01-platform/release-notes/ZEB-PLT-RN-174-2027-01-01.md) |
| C26 | **Legal.** The 33 partnership templates (ZEB-OPS-AGR-001 to 029, ZEB-OPS-COM-001 to 004) | Partnerships | Lawyers, United States and Cameroon | Sending any of them for signature; their French version | Before the first partner or sponsor | Open. Ask first for the one that is needed | 2 Jan 2027 | [Register](../REGISTER.md), [RN-028](../01-platform/release-notes/ZEB-PLT-RN-028-2026-12-07.md) |
| C27 | **Legal.** The check before the rewards campaign; also the start date, and the last tests by hand on staging | RondConnect rewards | Lawyer in Cameroon, then the owner | Switching the campaign on | When the owner wants the campaign | Open. Released with the campaign off | 2 Jan 2027 | [Rewards proposal](../../CAMEROON-LAUNCH-REWARDS-PROPOSAL.md) |
| C28 | **Legal.** What a shop must show when it sells online, and removing customers' details after 90 days. For the accountant: VAT on the delivery fee, and how long an order is kept | Shop orders and delivery | Lawyer, accountant | Real customers' orders | After the pilot shops | Open. Question 9 of the letter in C10 covers the 90 days | 2 Jan 2027 | [STR-005 §8](../01-platform/ZEB-PLT-STR-005-shop-orders-and-delivery.md) |
| C29 | **Legal.** Rules for company devices, and what employees must be told | Zebron's own staff | Lawyer in Cameroon | Handing over the first device | Before the first device | Open | 2 Jan 2027 | [SOP-004](ZEB-OPS-SOP-004-set-up-company-device.md), [SOP-005](ZEB-OPS-SOP-005-employee-leaves.md) |
| C30 | **Accountant.** Are 10 years right for stock, purchase and equipment records? | Assets & Inventory | Accountant | The yearly clean-up | Low | Open | 2 Jan 2027 | [INV-ARC-001 §16](../02-applications/assets-inventory/ZEB-INV-ARC-001-assets-and-inventory.md) |
| C31 | **Owner.** Approve the newest versions of eight documents: UM-001 (1.54 to 1.66), UM-002 (1.46 to 1.60), UM-003 (1.114 to 1.120), POS-UM-001 (1.20 to 1.22), INV-UM-001 (1.8 to 1.10), TM-001 (1.57 to 1.71), TM-003 (1.89 to 1.107), TM-005 (1.44 to 1.53) | Manuals and staff training | Owner | Using the newest versions for training | This month | Open | 2 Jan 2027 | [Register](../REGISTER.md) |
| C32 | **Owner.** Read and approve the drafts: policy framework (GOV-POL-001), moderation (PLT-SOP-002), onboarding (OPS-SOP-001), company devices (SOP-004, SOP-005), first pilot shop (SOP-006), and the video documents (COM-005 to 007, SOP-003, ENV-001, STR-001, STR-002) | Procedures and videos | Owner | Using them as rules; recording the videos | SOP-006 first, with C13 | Open | 2 Jan 2027 | [Register](../REGISTER.md) |
| C33 | **Owner.** Decisions never taken: separate databases (ARC-002), switches and delegation (ARC-005 §12, 1 to 4), Mobile Money (STR-004, six questions), Zebron Games (STR-003 §12, what is left) | Several | Owner | Only the work named | When the subject comes up | Open | 2 Jan 2027 | [ARC-002](../01-platform/ZEB-PLT-ARC-002-separate-application-databases.md), [ARC-005](../01-platform/ZEB-PLT-ARC-005-access-switches-and-delegation.md), [STR-004](../01-platform/ZEB-PLT-STR-004-mobile-money.md), [STR-003](../01-platform/ZEB-PLT-STR-003-zebron-games.md) |
| C36 | **Test.** Import a question file saved by real Excel and by Google Sheets | Quiz of the Week | Owner or tester | Nothing | Low | Open | 2 Jan 2027 | [RN-179](../01-platform/release-notes/ZEB-PLT-RN-179-2027-01-01.md) |
| C37 | **Owner.** Try the smaller blog pictures as a signed-in blog editor | Blog | Owner or blog editor | Releasing that change | Low | Waiting on branch `Jaik/blog-picture-upload` | 2 Jan 2027 | Memory note `zebron-cost-performance` |
| C38 | **Test.** Shop orders tried by two people on their own phones: the alert when an order arrives and when it is answered, the printed QR code, and a slow connection in Cameroon | Shop orders and delivery | Owner and a tester, on staging | Real customers' orders | Before the first pilot shop | Open. Tried in a computer's browser at phone size, and by a script with invented people | 2 Jan 2027 | [PLT-ARC-012 §7](../01-platform/ZEB-PLT-ARC-012-shop-orders.md) |
| C39 | **Test.** Employees and My work in the demo: signed in as a manager and as staff only, on a real phone, and one morning after 7:00 without a message from the demo. The demo school of EduCore: signed in as a manager and as staff only, on a real phone, and a head, bursar or teacher says whether the example is like a real school | Demo space | Owner or tester, on staging | Nothing technically; its release to zebron.org also waits for the owner's word | Before the release | Open. Tried in a computer's browser as an owner; automatic tests cover the rest | 2 Jan 2027 | [ARC-011 §16](../01-platform/ZEB-PLT-ARC-011-demo-space.md) |
| C40 | **Test.** Sign in to the demo till on zebron.org and make one sale; print its receipt on a real receipt printer | Demo space, Zebron POS | Owner or tester, in a demo switched on or started again after 2 January 2027 | Nothing | This week: customers can already open it | Open. Part of the test ZEB-OPS-SOP-007. Done on staging, with the receipt read in the page and not printed | 2 Jan 2027 | [RN-188](../01-platform/release-notes/ZEB-PLT-RN-188-2027-01-02.md) |

## 6. Features postponed on purpose

Nothing here is forgotten or broken. Each one starts again when its condition is met **and** the owner says so.

| No. | Feature | Starts again when | Source |
| --- | --- | --- | --- |
| P01 | Offering Zebron POS to customers, and showing the **Till** and **Shop** prices | C10 to C13 are done. Stock and QR codes, the earlier condition, are live | `docs/ZEBRON-CONTEXT.md` §12, memory note `zebron-pricing` |
| P02 | Till: cashier shifts and screen lock with a PIN | During the pilot shops | [POS-ARC-001](../02-applications/pos/ZEB-POS-ARC-001-till-security.md) |
| P03 | Till: **My reports**, equipment link, photo, French emails for problem reports | During the pilots, and if they ask | [POS-ARC-004](../02-applications/pos/ZEB-POS-ARC-004-report-a-problem.md) |
| P04 | Till: best products and profit, then figures in Zebron's dashboards | The owner's word | [POS-ARC-003](../02-applications/pos/ZEB-POS-ARC-003-sales-performance.md) |
| P05 | Till: sending and keeping the day's figures (file, WhatsApp button, email, drive) | Its condition, phase 1 of till security, is met since 31 December 2026. The owner's word | ZEB-POS-ARC-002, branch `claude/episode-1-merge` |
| P06 | Shop orders: the till part, delivery, real customers. The shop page and orders are built, on staging only, with an invented shop | Two pilot shops ask for it, and C28 | [STR-005](../01-platform/ZEB-PLT-STR-005-shop-orders-and-delivery.md) |
| P07 | A page to find shops and products; later, independent riders | About five shops in one town take orders; riders need a new decision | [STR-005](../01-platform/ZEB-PLT-STR-005-shop-orders-and-delivery.md) |
| P08 | Demos of the other applications. Employees, My work and the school of EduCore are on staging only since 2 January 2027 and wait for the owner's word. The demo till was released on 2 January 2027; **Zebron POS** was ticked in the Control Center the same day on the owner's word, so customers get it in their demo | The owner's word; EduCore with the first school and C22 | [ARC-011](../01-platform/ZEB-PLT-ARC-011-demo-space.md) |
| P09 | Automatic Mobile Money; payouts last | A provider's written yes, C15, C16 and C19 | [STR-004](../01-platform/ZEB-PLT-STR-004-mobile-money.md) |
| P10 | EduCore for real schools, with export and deletion of a school's data, which must be built first | A school is interested, and C22 | [EDU-ARC-002](../02-applications/educore/ZEB-EDU-ARC-002-school-home-and-portals.md) |
| P11 | EduCore: attendance and timetable, reporting a concern, awards, online payment | A school asks; some also need C22 or P09 | [EDU-ARC-002](../02-applications/educore/ZEB-EDU-ARC-002-school-home-and-portals.md) |
| P12 | EduCore: discipline records | C22, and a school asks | [EDU-ARC-003](../02-applications/educore/ZEB-EDU-ARC-003-discipline-records.md) |
| P13 | Zebron Library, offline books and drives. Selling books or stories also needs a lawyer: copyright, and who owns texts made with AI | 3 to 5 pilot shops use the till daily | [ARC-007](../01-platform/ZEB-PLT-ARC-007-library-and-drives.md), memory note `zebron-stories-idea` |
| P14 | Public **About us** page | The owner's word | [ARC-008](../01-platform/ZEB-PLT-ARC-008-about-pages.md) |
| P15 | My work: customer service, then objectives, then performance | The owner's word; performance also needs a lawyer's answer | [ARC-009](../01-platform/ZEB-PLT-ARC-009-my-work.md) |
| P16 | Employee payments, and application access by role for the other applications | The owner's word | [ARC-004](../01-platform/ZEB-PLT-ARC-004-employee-management.md), [ARC-005](../01-platform/ZEB-PLT-ARC-005-access-switches-and-delegation.md) |
| P17 | Games: question bank, live games, the number game, prize seasons | The owner's word; prizes also need C01 | [STR-002](../01-platform/ZEB-PLT-STR-002-pick-a-number-quiz-game.md), [STR-003](../01-platform/ZEB-PLT-STR-003-zebron-games.md) |
| P18 | Recording the **Zebron in Action** videos | The owner's word | [OPS-STR-001](videos/ZEB-OPS-STR-001-zebron-in-action-readiness.md) |
| P19 | Small ones: suggested translations of product names; phone and walk-in bookings entered by staff; paid add-ons (WhatsApp, SMS) | The owner's word | [INV-ARC-001 §15.11](../02-applications/assets-inventory/ZEB-INV-ARC-001-assets-and-inventory.md), memory notes `zebron-appointments-staff`, `zebron-pricing` |

Technical work still open (security, speed, calls) is not repeated here: see `docs/ZEBRON-CONTEXT.md` §12.

## 7. Done

| What | Record |
| --- | --- |
| The accountant agreed to a new receipt series when a till is replaced | Told by the owner, 28 December 2026 ([POS-ARC-001 §9](../02-applications/pos/ZEB-POS-ARC-001-till-security.md)) |
| The 60 riddles of Zebron Kids were checked | Confirmed by the owner, 2 January 2027 ([RN-184](../01-platform/release-notes/ZEB-PLT-RN-184-2027-01-02.md)) |
| The demo till was tried on a real tablet | By the owner, 2 January 2027 ([ARC-011](../01-platform/ZEB-PLT-ARC-011-demo-space.md)) |

## 8. Keeping this list true

- This is a rule of `CLAUDE.md` since 2 January 2027, for every person and AI assistant.
- A new skipped check gets the next number, in the same change as the work that skipped it.
- Before telling the owner that something waits, look at its source again and change **Last checked**.
- When the owner says that an item is done, move it to section 7 with the date and what they said.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2027-01-02 | Zebron platform team (written with Claude) | First list, asked for by the owner, from the documents, release notes, memory notes and unmerged branches |
| 0.2 | 2027-01-02 | Zebron platform team (written with Claude) | The owner accepted the rule in `CLAUDE.md` ("Yes, add the rule") |
| 0.3 | 2027-01-02 | Zebron platform team (written with Claude) | C31, P06 and P08 follow the demo till release and the shop orders on staging. On `master`, on the owner's word |
| 0.4 | 2027-01-02 | Zebron platform team (written with Claude) | C38: shop orders on real phones |
| 0.5 | 2027-01-02 | Zebron platform team (written with Claude) | C39: Employees and My work in the demo; C31 and P08 follow |
| 0.6 | 2027-01-02 | Zebron platform team (written with Claude) | C39 and P08: the demo school of EduCore |
| 0.7 | 2027-01-02 | Zebron platform team (written with Claude) | C40: a first sale on the live demo till; P08: Zebron POS ticked for demos on the owner's word |
| 0.8 | 2027-01-02 | Zebron platform team (written with Claude) | C34: an export with the card Your data closed (ZEB-PLT-RN-189) |
| 0.9 | 2027-01-02 | Zebron platform team (written with Claude) | C20: 320 questions; the game is on zebron.org, closed (ZEB-PLT-RN-190). C02: 20 quiz drafts to check |
| 0.10 | 2027-01-02 | Zebron platform team (written with Claude) | C12, C35 and C40 name the half-day test of the till and the stock (ZEB-OPS-SOP-007). None is closed |
