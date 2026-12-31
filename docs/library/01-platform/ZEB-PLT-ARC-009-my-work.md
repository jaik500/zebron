---
id: ZEB-PLT-ARC-009
title: "My work: tasks, customer service, objectives and performance (plan)"
application: Platform
type: Architecture
version: 0.6
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-27
last_reviewed:
next_review:
classification: Internal
language: en
---

# My work: tasks, customer service, objectives and performance (plan)

**Status:** on 27 December 2026 the owner chose **phase 1 first** ("My work and tasks"). It is on zebron.org since 31 December 2026 (ZEB-PLT-RN-156); what differs from the plan is in section 13. The other phases are not built. The decisions are in section 11. Drawings of the screens: `preview/my-work-preview.html`.

## 1. The goal

The owner asked on 27 December 2026 where employees see their tasks, objectives, performance and corporate profile, and what the workspace of a customer service agent should be.

An employee signs in and sees on one page what to do today. A customer service agent finds their requests there and answers them without being a manager.

**It succeeds when:**

- an employee knows within 10 seconds what is late and what comes next;
- a manager gives a task in under a minute, on a phone;
- an agent answers customers without seeing pay, contracts or settings;
- nobody sees another person's performance unless they lead that person.

## 2. What exists today

| Wanted | Today | What is missing |
| --- | --- | --- |
| Tasks | Courses in **My learning**, onboarding steps in **My employment**, services and approvals in Assets & Inventory | One list. A manager cannot give an ordinary task |
| Objectives | Nothing | Everything |
| Performance | Sales performance at the till, for managers | Anything the employee sees |
| Corporate profile | **My jobs → My employment**: job title, manager, dates, contract. **About us**: team and rules | A link from the dashboard. It sits under jobs, where few look |
| Customer requests | **Administration → Support Tickets**, for managers and above | Staff cannot answer. A manager can take a ticket, but not give it to a colleague |
| Customers from outside | The organization's mailbox. Only members can open a ticket with an organization | An email does not become a request with an owner, a state and a due time |
| Response times | In Assets & Inventory, for managers | Any use without that application |

**Two facts that shape the design**

- The manager on an employee record is **a typed name**, not a link to a person. Zebron does not know today who leads whom.
- ZEB-PLT-ARC-004 left performance reviews out on purpose, because the rules differ by country. Section 7 therefore stays small.

## 3. The page My work

It opens from a card at the top of the organization's dashboard. Staff and above see it. Somebody who works for two organizations has one page in each.

| Tab | Shows | Phase |
| --- | --- | --- |
| **Today** | Late, today and this week, from every application. One line each: what, from where, due when | 1 |
| **Requests** | The customer service workspace (section 5), only for people in a support team | 2 |
| **Objectives** | My objectives and how far they are | 3 |
| **Results** | My figures and my manager's comments | 4 |
| **My profile** | Job title, manager, start date, contract, onboarding, certificates, link to About us | 1 |

- A line from another application opens that application. It is finished there, not here, so there is one truth.
- An empty tab does not show.
- A manager also has **My team**: who has what, what is late, and **Give a task**.

## 4. Tasks (phase 1)

A task has a title, a short text, one person who does it, who gave it, a due day, a priority and up to 5 files. It can repeat every day, week or month, for example "Count the till at closing".

**States:** To do → Doing → Done. **Blocked** needs a reason and tells the person who gave it.

| Person | May |
| --- | --- |
| Staff | Make tasks for themselves; change the state of their own; comment |
| Team lead | The same, and give tasks to their team |
| Manager and above | Give tasks to anyone in the organization, move them, cancel them |

**What comes in from other applications**

| From | Line in Today |
| --- | --- |
| Learning | A course or lesson with a due date |
| Employees | An onboarding step marked **You do this** |
| Support | A request given to me |
| Assets & Inventory | A service I must do, an approval that waits for me |
| EduCore, till | Later, when somebody asks |

**Not planned:** projects, sub-tasks, time sheets, tracking of what a person does on the screen.

## 5. Customer service (phase 2)

### 5.1 Who does what

| Person | May |
| --- | --- |
| **Support agent** (staff, named by an administrator) | See the team's requests, take one, answer, write an internal note, solve, escalate |
| **Team lead** | The same, and give a request to somebody, change the priority, see the team's late requests |
| **Manager and above** | Everything, as today |

An agent gets no other right: no pay, no contracts, no settings, no till.

### 5.2 The workspace

1. **My requests:** waiting for me, then waiting for the customer. The most urgent is at the top.
2. **New:** nobody has taken it yet. **Take** gives it to me.
3. **The request:** the conversation; the customer's earlier requests; articles of the Knowledge Center that fit; ready-made answers in English and French.
4. **Escalate:** choose the team lead, a manager or Zebron Support, and say why. The customer is told that somebody else continues.
5. **My day:** answered, solved, late.

### 5.3 How a request travels

| Step | Who | Usual time |
| --- | --- | --- |
| 1. It arrives in **New** | Customer | |
| 2. Taken, or given by the lead | Agent or lead | 15 minutes |
| 3. First answer | Agent | 1 opening hour when urgent, 4 otherwise |
| 4. Solved or escalated | Agent | 1 opening day |
| 5. The customer confirms, or it closes after 7 days | Customer | |
| 6. One question: "Did we help you?" | Customer | |

The times are a start. Each organization sets its own, with its opening hours. The way of counting exists already in Assets & Inventory and would be shared, not written again.

### 5.4 Customers who are not members

| Way in | What happens | When |
| --- | --- | --- |
| Email to the shared Support mailbox | **Make a request** turns it into one; answers go out by email | Phase 2 |
| A form on the company page, without an account | Becomes a request, with the protection the public Help page has | Phase 2b |
| WhatsApp, telephone | The agent types the request in for the customer | Phase 2 |
| WhatsApp connected to Zebron | Costs money for each conversation and needs a provider | Later, separate decision |

## 6. Objectives (phase 3)

- 3 to 5 for a quarter, for one person or a team. A person proposes or the manager does; both agree.
- An objective has a sentence, a measure, a start, a target and a last day: "Answer 90% of requests in time, from 70%, by 31 March".
- The figure is typed by hand, or comes from Zebron when it already counts it: requests answered in time, courses finished, tasks done in time.
- States: On track, At risk, Reached, Not reached. A change needs a sentence.
- Visible to the person, their lead, and managers above.

## 7. Performance (phase 4)

**Results** show a person their own figures for this month and the one before, and the comments of their manager after a talk.

**For a support agent:** requests solved, first answer in time, solved without opening again, customers who said yes. Never one of them alone: speed without quality teaches people to answer badly.

**Rules**

1. **The person sees everything that is written about them**, and can answer it.
2. No ranking of colleagues, and no automatic mark. Zebron never proposes a sanction, a bonus or a dismissal.
3. Figures of fewer than 10 requests are shown as numbers, not as a percentage.
4. A comment cannot be changed after a week; a correction is added below it.
5. Kept for 24 months, then deleted. When somebody leaves: 6 months.
6. The organization confirms, before switching it on, that its staff were told. Each country has its own law on this; in Cameroon also Law No. 2024/017 on personal data. **A lawyer looks at it before the first real organization uses phase 4.**

## 8. How it is built

### 8.1 Data

| Document | Holds | Read by |
| --- | --- | --- |
| `organizations/{id}/workTasks/{task}` | A task | Through the function |
| `organizations/{id}/workViews/{uid}` | The finished list **Today** of one person | That person, directly |
| `organizations/{id}/workTeams/{team}` | Name, kind (support or other), lead, members | Through the function |
| `organizations/{id}/objectives/{objective}` | Phase 3 | Through the function |
| `organizations/{id}/workResults/{uid}` | Phase 4 | Through the function |
| `supportTickets/{ticket}` | As today, plus the team and who it was given to | Through the function, as today |

- **One read opens My work.** The server rewrites a person's list when something in it changes. The applications keep their own data.
- One Cloud Function, `workAction`, makes every change, checks the role and writes the audit log.
- `firestore.rules` gets one short rule (a person reads their own list). Its compiled size is limited (see `CLAUDE.md`).
- **Teams say who leads whom.** The typed manager's name on the employee record stays as it is and is not used for rights.
- The support agent is a member of a support team, not a new organization role: the five roles and their rules do not change. This is a narrow case of the delegation in ZEB-PLT-ARC-005.
- The support functions check for managers in several places today. They get one shared check: manager and above, or agent of that organization's support team. Each function is tested for both.

### 8.2 Notifications

The bell shows a new task, a request given to me and a task that is late, at most one summary a day for late ones. No email for each task.

### 8.3 Cost

For 20 employees with 10 changes a day each: about 200 function runs, 600 writes and 400 reads a day. That costs a few cents a month at most. This is an estimate, to be measured on staging.

## 9. The phases

Each phase is tested on staging and documented with pictures in English and French. It is released only when the owner says so.

| Phase | What people get | Done when |
| --- | --- | --- |
| **1. My work and tasks** | The card and page, Today, tasks, repeating tasks, teams, My team, My profile | A cashier and a manager of the test supermarket use it for one invented week, on phones |
| **2. Customer service** | Support team, New and My requests, give to a colleague, escalate, ready-made answers, email into a request, response times, "Did we help you?" | An agent who is not a manager solves 10 test requests and can open nothing else |
| **2b. Form for customers** | A public form on the company page | A visitor without an account gets an answer |
| **3. Objectives** | Section 6 | One quarter is played through with invented people |
| **4. Performance** | Section 7 | After the lawyer's answer, and with real figures from phases 1 to 3 |

**If customer service is urgent,** phase 2 can come first. It then needs teams from phase 1, and the list **Requests** opens from the dashboard until **Today** exists.

Zebron itself is the first real user: its own support requests are answered today only by platform administrators, who can do far more than answer. The same support team would separate the two. That needs its own check, because Zebron's queue is outside the organizations (ZEB-PLT-ARC-005, section 8).

## 10. Risks

| Risk | What we do |
| --- | --- |
| Employees feel watched | Section 7, rules 1 and 2; no tracking of time or screens |
| One more list nobody opens | Work from the applications arrives by itself; the card is first on the dashboard |
| The list is not up to date | It is rewritten at each change and checked every night |
| An agent sees too much | Rights come only from the support team; tests try every other page |
| Several agents answer the same customer | A taken request shows its name; the second answer is refused with a message |
| Customers' data in requests | Same protection as today; what an agent opened is in the audit log |
| Too much at once | Four phases, each useful alone |

## 11. Decisions for the owner

| # | Question | Recommendation |
| --- | --- | --- |
| 1 | Which phase first? | Phase 1, then 2. Phase 2 first if you want agents working soon |
| 2 | Who sees My work? | Staff and above. Pupils and learners keep My learning |
| 3 | May staff give tasks to each other? | No. They make their own; leads and managers give them |
| 4 | Is **Support agent** a team, or a new role? | A team: less to change, and safer |
| 5 | May agents see all requests of the organization? | Only those of their support team. An administrator can keep a kind of request, for example pay, for managers |
| 6 | Is there a price? | Phase 1 is part of Organization. Customer service could become a paid add-on later; decide after the first users |
| 7 | How do colleagues compare? | They do not. Each sees only their own results |
| 8 | When does performance start? | After the lawyer's answer, and never before phases 1 to 3 have run |

## 12. Tests

- Access: a member, another organization, an agent, a lead and a manager each see only their part. An agent tries pay, contracts, settings, the till and another team's requests, and is refused.
- Somebody who leaves the team or the organization loses the requests at once; their open tasks go back to the lead.
- Two agents take the same request at the same moment: one gets it.
- A task finished in another application leaves **Today** by itself.
- Repeating tasks around the end of a month and of a year, in the organization's time zone.
- Both languages, dark mode, 320 and 375 px wide.

## 13. As built (phase 1, 27 December 2026)

The owner chose the order. For the other decisions phase 1 needs (2, 3, 4 and 7), the recommendations of section 11 were followed.

| Subject | How it is |
| --- | --- |
| Code | Pages `src/app/features/work/`; function `workAction` (`functions/src/work.ts`, rules of tasks and teams in `work-core.ts`) |
| The list Today | Put together by the function each time the page opens, instead of a second copy in `workViews`: nothing can be out of date, and `firestore.rules` does not grow. The page needs one function run instead of one read |
| A source that fails | Its name shows on the page; the rest of the list opens |
| Private tasks | A task somebody writes for themselves is seen by nobody else, also not by the owner. My team says so |
| Who says how far a task is | Only the person who has it. Others can change, move or cancel it |
| Files on a task | **Not built.** Later, if people ask |
| Support requests | Requests assigned to a person show in Today. Answering them as staff comes with phase 2 |
| Appointments | The person's own confirmed appointments that have not ended, today and the next 7 days (since 31 December 2026) |
| Training group assignments | Not in Today yet: only courses and lessons |
| Late tasks | One notification at 7:00, only on the first morning after the day has passed |
| Audit log | Tasks given to others, moved and cancelled, and every change of a team. Not: progress and comments |
| Closed tasks | Deleted after one year |

**Tests:** `tests/unit/work-core.test.ts`, `tests/unit/work-model.test.ts`, `tests/integration/work.test.ts`.

**Checked on staging, 31 December 2026** (Douala Supermarket, phone size, English and French): owner (tasks, a team, My profile), manager (Today, blocked, comment, doing, done, the next day of a daily task, notifications, the reminder of late tasks) and ordinary staff (only their own tasks; My team is refused with ZPLT-WRK-001). A team lead who is not a manager is covered by the server tests only.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-27 | Zebron platform team (written with Claude) | First version, for the owner's decision |
| 0.2 | 2026-12-27 | Zebron platform team (written with Claude) | The owner chose phase 1 first; section 13: phase 1 as built (staging only) |
| 0.3 | 2026-12-31 | Zebron platform team (written with Claude) | Section 13: checks on staging |
| 0.4 | 2026-12-31 | Zebron platform team (written with Claude) | Phase 1 released on zebron.org (ZEB-PLT-RN-156) |
| 0.5 | 2026-12-31 | Zebron platform team (written with Claude) | Section 13: appointments are a source of Today (staging only) |
| 0.6 | 2026-12-31 | Zebron platform team (written with Claude) | Section 13: appointments in Today are on zebron.org (ZEB-PLT-RN-158) |
