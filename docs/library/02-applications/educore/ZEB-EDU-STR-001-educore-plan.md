---
id: ZEB-EDU-STR-001
title: "Zebron EduCore: school management application (plan)"
application: Zebron EduCore
type: Strategy or roadmap
version: 0.10
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-26
last_reviewed: 2026-12-26
next_review:
classification: Internal
language: en
---

# Zebron EduCore: school management application (plan)

**Status:** on 26 December 2026 the owner decided to build a real application ("Lets build a real school systems") and to settle the personal data question when a customer is found. Building happens on staging with invented pupils. Steps 1 (Foundation) and 2 (Fees) of section 7 are built and checked on staging; step 3 (Marks) is built (design: ZEB-EDU-ARC-001). There is also a clickable preview: `preview/educore-preview.html`. The owner likes it ("I like the preview"): its look and flow are the model.

## 1. The goal

A school collects its fees, enters its marks and prints its report cards in Zebron, in French or English, without a separate system.

**It succeeds when**, in a pilot school:

- the bursar can say who still owes money, and how much, in under a minute;
- the report cards of a class are ready the day the last mark is entered;
- no teacher sees the money, and no school sees another school.

## 2. Start small

The owner's full idea has 16 modules. The first version has three. This order is our judgment; the visits in section 6 must confirm it.

| Version | What the school gets | Starts when |
| --- | --- | --- |
| **Preview** | A page to click through, with an invented school | Ready |
| **1. Core** | Pupils, classes and school years; fees, instalments, payments and receipts; marks, averages, ranks and report cards | Now, on staging (section 7) |
| **After version 1: school home** | A first page that each school arranges itself (ZEB-EDU-ARC-002, phase A) | Accepted 31 December 2026; on staging and, for platform administrators only, on zebron.org |
| **Then: achievements and activities** | Awards, scholarships, clubs, responsibilities, competitions (section 10) | Report cards and phase 1 of the About page (ZEB-PLT-ARC-008) are finished |
| **2. School life** | Attendance, timetables, admissions, promotion to the next class | Pilot schools have finished one full term with version 1 |
| **3. Parents** | Access to report cards, balances and announcements (ZEB-EDU-ARC-002) | The lawyer has answered, and a pilot school works with EduCore. Sign-in with Google or email first |
| **4. More** | Discipline (accepted plan ZEB-EDU-ARC-003, not built) and welfare, library, transport, boarding, online payment, group overview | Schools ask and pay for it |

**Left out of version 1 on purpose:** health and discipline records, payroll, online payment, and automatic SMS and WhatsApp messages. The parent and student portals were left out too, and built on 1 January 2027 on the owner's word (ZEB-EDU-ARC-002, section 14).

## 3. What Zebron already has

| Need | Today in Zebron |
| --- | --- |
| Each school separate from the others | Organizations |
| Staff, roles, employee records, hiring | Live |
| Computers, desks, stock, purchases, suppliers | Assets & Inventory, live |
| Online courses and tests | Live |
| Announcements and support requests | Dashboard banners and support tickets, live |
| French and English | Live |

EduCore adds pupils, fees and marks. It must not copy what is in this table.

## 4. Main choices

| Question | Choice | Why |
| --- | --- | --- |
| One school or a group? | Both. One organization holds one or more schools, and every record names its school | Adding it later would mean moving every record |
| Do pupils have Zebron accounts? | Only from 16 years, if the school switches it on and a guardian agrees. Otherwise a pupil is a record | Young children have no email address, and less personal data is safer |
| Grades | Settings, never fixed in the code: marks out of 20 or letters, coefficients, weight of tests, pass mark, terms | Anglophone, Francophone and technical schools differ |
| Payments | The bursar records money already received. A mistake is cancelled with a reason, never deleted | Zebron does not hold money, and the history must be trusted |
| Published report cards | Fixed once published. A correction makes a new version | A parent and the school must hold the same document |
| Roles | Five: owner, head, bursar, registrar, teacher | Sixteen roles are too many to explain. More only when a school needs one |
| Where the data lives | The organization's business data home, under `tenants/{organizationId}`, as for Zebron POS and Assets & Inventory | It is already separate for each organization, exported and deleted with it, and adds no rules to the main database, whose rules are close to their size limit |
| How changes are saved | Browsers read; only one Cloud Function writes, as in Assets & Inventory | Totals, receipt numbers and ranks cannot be changed from a browser |
| Bad connection | Marks and payments are kept on the device and sent later | To be confirmed by the visits |

## 5. Risks

| Risk | What we do |
| --- | --- |
| **Children's personal data**, Cameroon Law No. 2024/017 | Invented pupils only, until a customer is found. **Then a Cameroonian lawyer's opinion comes before the first real pupil is entered.** From the first day: schools apart, access by role, few personal fields, export and delete |
| A wrong average or rank | Automatic tests with real calculation rules from the pilot schools; one term side by side with the school's own method |
| Schools need something different | Visits while we build. Grades, terms and fees are settings |
| Too much at once: the till, the library and the videos are also waiting | One step of section 7 at a time, each finished and tested before the next |
| The name | **Several other school systems are already called EduCore**, one of them bilingual and sold in Arab countries (web search, 26 December 2026). Have the name checked before printing it, registering it or advertising it. Until then write "Zebron EduCore", and keep the name in one place in the code |

## 6. Showing the preview to schools

Visit 3 to 5 schools: at least one Anglophone, one Francophone and one with a primary section.

**Ten minutes, on a phone or a laptop**

1. Say it first: "This is a preview. It is not on sale yet. I want your opinion before we build it."
2. **Fees:** choose Blaise, record 50,000 FCFA, show the receipt and the new balance.
3. **Marks:** change one mark. Then move the slider for the weight of the tests.
4. **Report card:** show the new average and rank. Change the language.
5. **Head:** show the money received, the money still to pay and the missing mark.
6. Hand over the phone and stay silent. Write down where the person hesitates.

**Then ask**

- What takes the most time at the end of a term?
- How do you calculate averages and ranks? Who checks them?
- How do you know who has not finished paying?
- What have you tried before, and what was wrong with it?
- Would you use this for one class next term? What would you pay, and would you rather pay per term or per year?

**Ask for:** a blank report card and a blank fee list. Never take a list with real pupils' names.

**Do not promise** a date, a price, online payment, automatic SMS or WhatsApp messages, or that it works without internet.

## 7. Building version 1

Each step is built, tested by the automatic tests, checked on staging in French and English and at phone size, and documented before the next begins.

| Step | What is built | Done when |
| --- | --- | --- |
| **1. Foundation** | EduCore as a Zebron application that can be switched on for an organization; the five roles; schools, school years, terms, classes, subjects and coefficients; pupils, one by one and from a spreadsheet | A test school has 2 classes and 40 invented pupils. A teacher sees only their classes, and another organization sees nothing: rules tests prove it |
| **2. Fees** | Fee lists by class, instalments, discounts; payments, receipts to print, cancelling with a reason; who still owes | The day's payments equal the day's receipts. Two people paying at the same moment never get the same receipt number |
| **3. Marks** | Tests and exams by subject, weights, averages, ranks with ties, missing marks; closing a term | The results equal a calculation made by hand, for a Francophone and an Anglophone example |
| **4. Report cards** | Comments, publishing, printing a class at once, French and English | A published report card does not change when a mark is changed later |
| **5. School home and guides** | The school home in place of the head's overview (ZEB-EDU-ARC-002); manual, help articles, training guides with pictures; export and deletion | A person who does not know EduCore follows the training guide from a new school to printed report cards |

**On zebron.org:** EduCore is not listed, offered or switched on for anyone until the owner says so. This is an exception to the standing approval to release what passed staging.

**Before the first real school**

1. The lawyer has answered on children's data.
2. The name is checked.
3. One class uses it for one term, side by side with the school's own method.

## 8. Price

Nothing is decided. The first idea was 15,000, 35,000 and 65,000 FCFA a month, by size of school. Test it in the visits, together with a price per term or per pupil. Do not publish any price before the pilots.

## 9. Decisions for the owner

| # | Question | Answer |
| --- | --- | --- |
| 1 | Build now, before the pilot shops? | **Yes** (owner, 26 December 2026) |
| 2 | Settle personal data when a customer is found? | **Yes** (owner, 26 December 2026). Staging uses invented pupils until then |
| 3 | The name | **EduCore** (owner, 26 December 2026). To be checked: others use it |
| 4 | Is version 1 limited to pupils, fees, and marks with report cards? | Open. Recommended: yes |
| 5 | Which schools do we visit first? | Open. Recommended: schools the owner knows personally |

## 10. Achievements and activities of a pupil

Accepted by the owner on 27 December 2026 ("Yes, add them"). Not built.

**The goal:** the pupil's page shows what the pupil achieved and takes part in, from year to year, also after a change of class.

| What | What the school records |
| --- | --- |
| Awards | Name, date, who gave it, a note, a photo of the certificate |
| Scholarships | Who pays, the amount, the school year, the conditions, from when to when |
| Clubs and activities | The club, the pupil's role, from when to when |
| Responsibilities | Class prefect, library helper and others, from when to when |
| Competitions and events | Name, date, result |
| Other | Types the school names itself |

**Rules**

- **Scholarships and fees:** the scholarship takes its amount off the pupil's fees of that year. It uses the discount that exists, so the same money never comes off twice. To design: a pupil with a scholarship and another discount, and a scholarship that ends during the year.
- **Clubs:** the school creates a club with a teacher in charge, a day and a number of places. Pupils have no Zebron account, so the office or the teacher in charge enrols them. A full club refuses, or keeps a waiting list. Asking to join comes when parents or pupils have accounts.
- **Printing:** a summary of the pupil's achievements, and certificates of the school. Later the awards of the term on the report card.
- A mistake is corrected or withdrawn with a reason; the history says by whom.

| Who | Awards, clubs, responsibilities, competitions | Scholarships |
| --- | --- | --- |
| Owner, head | Read and write | Read; the owner writes |
| Registrar | Read and write | Nothing |
| Bursar | Read | Read and write |
| Teacher | Read, for the pupils of their classes; write, for the clubs they are in charge of | Nothing |

A scholarship says something about a family's situation, so it follows the rights of the fees.

**Not included:** health, handicap, religion and discipline. They are far more sensitive. They wait for the lawyer's opinion and a decision of their own. An award never appears on a public page with a pupil's name.

**The order**

1. Awards and scholarships, with responsibilities and competitions, on the pupil's page.
2. Clubs, with their lists.
3. Certificates and the summary to print.

**Done when:** a pupil who changes class keeps everything; a teacher sees the awards and never the scholarship; a scholarship changes what is left to pay by exactly its amount; a club never has more pupils than places, also when two people enrol at the same moment.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | First draft, from the owner's 16-module idea, with a clickable preview |
| 0.2 | 2026-12-26 | Zebron platform team (written with Claude) | Step 1 written: design ZEB-EDU-ARC-001 |
| 0.3 | 2026-12-26 | Zebron platform team (written with Claude) | Step 2 (fees) started, on the owner's word ("Yes, start fees"): ZEB-EDU-ARC-001 section 11 |
| 0.4 | 2026-12-26 | Zebron platform team (written with Claude) | Step 3 (marks) built, on the owner's word ("Yes, start marks"): ZEB-EDU-ARC-001 section 12 |
| 0.5 | 2026-12-27 | Zebron platform team (written with Claude) | Step 4 (report cards) built, on the owner's word ("Yes, start"): ZEB-EDU-ARC-001 section 13 |
| 0.6 | 2026-12-27 | Zebron platform team (written with Claude) | Section 10: awards, scholarships, clubs and other achievements of a pupil, accepted by the owner |
| 0.7 | 2026-12-31 | Zebron platform team (written with Claude) | Order accepted by the owner: school home, awards and scholarships, calendar and announcements, a pilot school, then parents (ZEB-EDU-ARC-002) |
| 0.8 | 2026-12-31 | Zebron platform team (written with Claude) | The school home is on staging |
| 0.9 | 2027-01-01 | Zebron platform team (written with Claude) | Parent and student portals built (ZEB-EDU-ARC-002, 1.3) |
| 0.10 | 2027-01-01 | Zebron platform team (written with Claude) | Discipline has its own plan, ZEB-EDU-ARC-003, accepted by the owner. Nothing built |
