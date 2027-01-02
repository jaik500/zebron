---
id: ZEB-EDU-ARC-002
title: "Zebron EduCore: school home, parent portal and student portal (plan)"
application: Zebron EduCore
type: Architecture
version: 1.6
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2026-12-31
created: 2026-12-31
last_reviewed: 2026-12-31
next_review: 2027-12-31
classification: Internal
language: en
---

# Zebron EduCore: school home, parent portal and student portal (plan)

**Status:** accepted by the owner on 31 December 2026, all ten decisions of section 14. Phase A (school home) is on staging and, for platform administrators only, on zebron.org: ZEB-EDU-ARC-001, section 14. Phases B, C and E, with clubs and library, are built and in the same two places since 1 January 2027 (ZEB-EDU-ARC-001, sections 15 and 16). Attendance, timetable, reporting a concern and payment are not built.

## 1. Purpose

On 31 December 2026 the owner showed three design pictures: a school home, a parent portal and a student portal. This plan says what of them exists, what is missing, in which order to build it, and what must be settled first because it concerns children.

The owner added the same day: **"The home page should be fully configurable, different schools should be able to determine which widgets will be displayed there based on their processes."** Section 5 answers this.

## 2. Scope

**Covered:** the three pictures, block by block; phases; phone design; access of parents and pupils; children's privacy; reporting harassment; cost and tests.

**Not covered:** the detailed screens of each phase, prices, and the choice of a Mobile Money provider. Reporting harassment gets a design of its own; section 9 sets its conditions.

**Readers:** the owner, for the decisions; the people who build, for sections 4 to 12.

## 3. Summary

- **The pictures are a good direction, but too much for one release.** Fewer than half of the blocks can use data EduCore has today; the rest are new modules.
- **Start with the school home** (phase A). It is also the "head's overview" still missing from version 1 (step 5 of ZEB-EDU-STR-001).
- **Each school arranges its own home** from widgets: show, hide, order, size, and who sees each one.
- **Then the calendar and announcements** (phase B). Attendance needs the calendar, because it must know which days are school days.
- **Then parents, reading only** (phase C): published report cards, fees, announcements.
- **Parents are not members of the organization.** They get a separate, closed door that shows their own children and nothing else.
- **No real parent or pupil before the lawyer has answered**, and before a school's data can be exported and deleted.
- **"Report harassment" is not a button to add quickly.** A report that nobody reads, or that the accused person reads, does more harm than no button.

## 4. What exists, block by block

**Exists**: the data is there; only the display is new. **Small**: a small addition to something that exists. **New**: a new module.

Checked in the code on 31 December 2026: EduCore has **no** attendance, timetable, calendar, announcements, clubs, library, assignments, messages, or parent or pupil accounts.

### 4.1 School home

| Block in the picture | State | Data it needs | Phase |
| --- | --- | --- | --- |
| Tabs Pupils, Classes, Marks, Fees, Settings, About our school | Exists | – | – |
| Tab **Home** | Small | A new first page. Pupils, today the first page, moves to its own address | A |
| School name, year, term | Exists | School and year | A |
| Welcome, motto, school photo | Small | They are on the page About our school. A small copy is needed, because that page can be large (up to 900 KB) | A |
| Open or closed, hours, next school day | New | Today the hours and calendar are free text, which a computer cannot read. Needs hours by weekday and days off. In phase A: only the term, from its dates | B |
| Count of pupils and classes | Exists | Already read when EduCore opens | A |
| Count of teachers | Small | A counter on the school: people with the role Teacher, not all employees | A |
| Count of programs | New | EduCore has no "program". **Leave it out**, or count the levels | – |
| Count of clubs | New | Clubs | F |
| Buttons Parent portal, Student portal | Replace | Staff get a **preview**, not a button (section 7.6) | C, E |
| Announcements | New | Zebron has banners for a whole organization. They have no audience by class or by parent, so EduCore needs its own | B |
| Upcoming events | New | Calendar | B |
| Academic snapshot | Small | The results of closed terms exist, but are large: one full list for each class. Needs a small summary, written when a term is closed | A |
| Fees at a glance (not in the picture, useful to an owner) | Small | Accounts and fee lists exist; needs a summary | A |
| Clubs | New | Clubs with places and a teacher in charge (accepted in ZEB-EDU-STR-001, section 10) | F |
| Discipline and conduct | Exists as text | The rules are on About our school: the first lines of the published section School rules, and a link to all of them. Zebron writes no rule in the name of a school. Records about a pupil's conduct: planned for later, not built (ZEB-EDU-ARC-003) | A |
| School library | New | The organization library (ZEB-PLT-ARC-007), not built | F |
| Search, bell, language | Exists | Zebron's own | – |

### 4.2 Parent portal

| Block | State | Data it needs | Phase |
| --- | --- | --- | --- |
| Sign-in and "My children" | New | Links between a parent's account and pupils (section 7). Today a pupil has one parent's name and telephone, as text | C |
| Photos of the children | New | **Leave out**: initials instead (section 8) | – |
| Average; download the report card | Small | Published report cards exist. Showing them to parents is a new, separate step for the head | C |
| Rank | Exists | On the report card. The school decides (section 8) | C |
| Recent results by subject | Exists | From the published report card only, never from marks still being entered | C |
| Fees, paid, balance, instalments, receipts | Exists | Fee list, account, payments | C |
| Attendance | New | Attendance | D |
| Pay fees | New | A Mobile Money provider, and a rule for failed payments. Until then: how to pay at the school | G |
| Announcements, calendar | New | Phase B, with the audience "parents" | C |
| Book an appointment | Small to new | Zebron has Appointments, for bookings by guests. To be connected later | F |
| Message the school | New | Who answers, and when? At first: the school's telephone and WhatsApp button | F |
| Booklist | Small | A list by class, or a file | F |
| Report harassment or a concern | New | Section 9 | S |

### 4.3 Student portal

| Block | State | Data it needs | Phase |
| --- | --- | --- | --- |
| Sign-in of a pupil | New | Accounts of minors: the lawyer, and an age (section 7.5) | E |
| Class, average, marks by subject | Exists | The same published report card as the parents | E |
| Rank | Exists | The school decides | E |
| Attendance, today's timetable | New | Phase D | E |
| Assignments | New | Work given by a teacher, with a date. Zebron's online courses are something else | F |
| Library, clubs, booklist | New | As above | F |
| Announcements | New | Phase B, with the audience "pupils" | E |
| Messages | New | **Not recommended**: private messages between adults and minors need supervision first | – |
| Report harassment | New | Section 9 | S |

### 4.4 Mistakes in the pictures to avoid

| In the picture | Why it is wrong | The rule we build |
| --- | --- | --- |
| "School is currently OPEN" on Sunday 27 December, next school day Monday 28 December | It is a Sunday, in the Christmas holidays. The year EduCore proposes has no school from 19 December to 3 January | Open or closed is worked out from hours, days off and terms. Without them, nothing is shown |
| "Sun, Jan 25, 2027" | It is a Monday | Weekdays are always worked out from the date, never typed |
| First-term exams on 18 January and the second term from 2 February, while first-term averages and ranks are shown | Results cannot come before the exams. In EduCore's usual year the first term ends on 18 December | Averages appear only for a closed term. The calendar warns when an event does not fit the terms |
| "Next due: first installment, due Oct 15, 2026", in late December | It is overdue | "Late since 16 October", in the words of **Who owes**, with only what is still missing of that part |
| 5 class averages for 18 classes | It looks like the whole school | "5 of 18 classes closed", and a link to all |
| School average and pass rate, without saying of whom | The same problem | "Closed classes only: 98 pupils". Each pupil counts once, so a big class weighs more than a small one |
| Rank written "1 / 20" beside an average "13.98 / 20" | It reads like a mark of 1 out of 20 | "1st of 20 pupils" |
| "Highest average 13.98" on the home | It is one identifiable child's average | Owner and head only (section 8) |

The ministry's official dates change each year. Press reports for 2026–2027 give different term ends from EduCore's usual year, so **the school must check and type its own dates**.

## 5. A home each school arranges itself

### 5.1 What the school can do

The owner and the head press **Arrange this page**.

1. **Choose:** a list of all widgets, each with one sentence and a small example. Tick to show, untick to hide.
2. **Order and size:** up and down buttons (they work on a phone) and dragging on a computer. Small, medium or full width. On a phone every widget takes the full width, in the same order.
3. **Settings of a widget:** its title in French and English, how many lines, which classes or which term.
4. **Who sees it:** all roles that may, or only some of them.
5. **See as:** head, bursar, registrar or teacher, before saving.
6. **Save**, or **Back to the starting layout**.

**Changed by the owner on 31 December 2026:** no shortcuts; every block is a snapshot with a link, the first page follows the pictures, what is not built is shown as a marked example, and each school uploads its image (ZEB-EDU-ARC-001, 14.5).

**The school's own widgets:** a **note** (for example "Our steps at the end of a term") and **shortcuts** to the pages this school uses most. So a school whose day begins with fees puts money first; a school that only makes report cards never sees a franc.

### 5.2 The rules

| Rule | Why |
| --- | --- |
| **Arranging never gives access.** Each widget has a fixed list of roles that may see it at most; the school can only make it smaller. The access rules of the data stay as they are | A bursar must not see averages because somebody ticked a box |
| Three starting layouts: **Balanced**, **Fees first**, **Results first** | Nobody starts from an empty page |
| A widget without data does not show to staff. The owner and head see one line: what is missing and where to add it | No empty boxes, and they know what to do |
| A new widget made by Zebron appears in the list, marked **New**. It never appears on a school's home by itself | The school's page stays the school's |
| 12 widgets at most | Speed and cost, as on Zebron's other dashboards |
| One layout for each school, not for each person | One page to explain and to support. A personal layout can come later if schools ask |
| Each school of an organization has its own | A primary school and a college work differently |
| The same way of arranging serves the portals: the school chooses which blocks parents and pupils see | Not every school wants to show ranks or fees |

### 5.3 The first widgets (phase A)

| Widget | Shows | May be seen by, at most |
| --- | --- | --- |
| Welcome | Name, motto, photo, and today's place in the year: "First term", or "Holidays. The second term begins on Monday 4 January" | Everyone with a role |
| The school in numbers | Pupils, classes, teachers | Everyone with a role |
| My classes | A teacher's own classes, and **Enter marks** | Teachers |
| Progress of the term | For each class: open, closed, report cards published | Owner, head |
| Results | Average, pass rate, class averages; closed classes only | Owner, head |
| Money of today | Receipts of the day, by way of paying | Owner, head, bursar |
| Fees of the year | To receive, received, left, late | Owner, head, bursar |
| Pupils by level | Number of pupils in each level | Owner, head, registrar, bursar |
| Our rules | Link to About our school | Everyone with a role |
| Note; shortcuts | What the school writes | Everyone with a role |

Later phases add theirs: open or closed, events and announcements (B), waiting parents (C), absences today (D), clubs (F).

### 5.4 How it is built

- Zebron's dashboards already have a grid, a frame for widgets and a way to arrange them (`src/app/shared/dashboards/`). **We reuse the display, not the storage or the roles**: they follow the organization's roles, and EduCore has its own.
- The layout is a small field, `home`, on the school's record. That record is already read when EduCore opens, so **arranging costs no extra read**.
- It is saved by `educoreAction`, new operation `saveHome` (owner, head). The server checks widget names, roles, sizes and lengths.
- Everyone with a role can technically read the layout, including notes and shortcuts. The page says so where they are written.
- Widgets load one by one, those on the screen first. A widget that fails shows **Try again**; the others stay.

## 6. The phases

The suggested order holds, with four changes:

1. **The school home replaces step 5's overview**, so that it is not built twice.
2. **Export and deletion of a school's data come before parents**, not after.
3. **Reporting harassment is a phase of its own (S)**, before pupils get accounts.
4. **Attendance can change places with the parent portal.** It needs no parents and no sign-in, so it fills the time if the lawyer's answer takes long.

| Phase | What people get | Needs first | Size |
| --- | --- | --- | --- |
| **A. School home** | Section 5, with data that exists | Nothing | Medium: like fees (step 2). One page, 10 widgets, 2 summaries |
| **B. Calendar and announcements** | Hours, days off, events; "open or closed"; announcements for staff, by role or class | A | Medium: 2 new kinds of record, 3 pages |
| **Gate** | Export and deletion of a school; the lawyer's answers; a sign-in for parents chosen | – | Small to medium, plus waiting |
| **C. Parent portal, reading only** | Published report cards, fees and receipts, announcements and calendar | B and the gate | Large: more than marks (step 3). Links, invitations, a new function, 6 phone pages |
| **D. Attendance and timetable** | The register of each class, taken on a phone; the week of each class and teacher; both shown to parents | B | Large: two modules. Attendance first |
| **S. Reporting a concern** | Section 9 | Its own approved design, and a school with trained contacts | Medium to build, large to prepare |
| **E. Student portal** | The parent's pages for the pupil, plus the timetable | C, D, S and the pupils' age decided | Medium: most pages exist by then |
| **F. More** | Awards and scholarships, clubs, booklist, assignments, library, appointments, messages to the office | Each on its own, when a school asks | Each small to large |
| **G. Online payment** | Paying from the parent portal | C, and a Mobile Money provider | Large. Follows the platform's Mobile Money work |

Sizes compare with EduCore steps already built. They are rough.

**Two earlier decisions this touches:**

- ZEB-EDU-STR-001 planned attendance after a pilot term, and parents after a sign-in without email was chosen. **Recommended:** build A and B now, then let a pilot school use the core before the large phases.
- The owner accepted awards and scholarships on 27 December 2026 as the next step after report cards. They need no parents either. **Recommended:** right after A, or while waiting at the gate.

**Each phase is done when** it is tested, checked on staging as every role, in French and English, at 375 px, with its manual, help articles and training guides. EduCore stays closed to customers until the owner says so.

## 7. Who gets in, and how

### 7.1 Parents are not members of the organization

A member of an organization can read things meant for its people, such as its record and its banners, and the member list would fill with hundreds of parents. So parents and pupils get **no** organization role and **no** EduCore role.

They open a separate page (proposed address `/my-school`). One new Cloud Function, `educorePortal`, answers. At every call it checks the link between this account and this child, and sends only the fields the page shows. **No access rule is opened for parents.** What the function does not send cannot leak.

### 7.2 Linking a parent to a child

1. The registrar opens the pupil, adds a guardian (name, relation, telephone) and prints an **invitation**: a code that works once, for 14 days, for this guardian and this child.
2. The school gives it to the parent in person, after checking who they are.
3. The parent signs in to Zebron and types the code and the pupil's number.
4. The link is **waiting**. The registrar sees the account's name and email address and presses **Confirm**; several at once are possible.
5. Only now does the parent see the child.

A code found in a school bag is therefore not enough. Wrong codes are limited to 5 an hour. Codes are stored scrambled, so nobody can read them afterwards.

**Sign-in:** today Zebron has email with password only. **Sign-in with Google does not exist yet** (version 0.1 of this plan said that it did): it must be built and set up before phase C. Many parents use neither. **Accepted:** begin with Google and email, and count how many parents in the pilot cannot use them. A code by SMS costs money for each message and is lost when a telephone number changes hands. The paper report card stays for everybody.

### 7.3 Families

| Situation | What happens |
| --- | --- |
| Several guardians | Each has their own link and account, up to 4 for a child. Never a shared password |
| Separated parents | Neither sees that the other is linked, nor their name, telephone or payments. A receipt shows the amount and date, not who paid |
| A court or the school limits one parent | Only the owner or head can limit or stop a link. Zebron keeps who did it, when, and "document seen on", never the family's story. **Zebron never decides who is right** |
| Different rights | For each link: report cards yes or no, fees yes or no |
| Several children | One account, one list |
| Several schools, also of different organizations | One account. The parent chooses the child; each school's data stays apart, and no school learns about the other |
| A teacher who is also a parent | Two separate doors with the same account. The portal shows only their own child |

### 7.4 Taking access away

- **Stop access** works at the next click, because the link is checked at every call.
- A pupil who leaves: guardians keep reading for 90 days, to save the report cards. Then the link ends.
- New telephone or lost account: stop the old link, give a new invitation.
- Once a year, at the new school year, the office sees the list of links and confirms them.
- Every link made, limited or stopped is in the audit log, with the pupil's number and never a name.

### 7.5 Do pupils get accounts?

Not at first. Parents see the same information, and Zebron's draft privacy policy says that it is not meant for children under 16 (the lawyer must confirm the age).

**Recommended:** from 16 years, only when the school switches the student portal on **and** a guardian has agreed. The guardian can withdraw. The account gives the school's pages only: no public profile, no Community, no search by others. Younger pupils: only after a pilot and a new decision.

When a pupil becomes an adult, the parents' access needs the pupil's agreement; the lawyer says at what age.

### 7.6 Staff looking at a portal

There is no "Parent portal" tab. Under **Settings → Portals**, the owner and head press **See as a parent**. It opens with an **invented child**, a band "Preview", and buttons that do nothing. To check a real case, they open the pupil and press **What the parent sees**. Only the owner and head can, who may see that pupil's data anyway, and it is logged. Nobody ever signs in as a parent.

## 8. Privacy of children

| Subject | Rule |
| --- | --- |
| Photos of pupils | None. Initials instead. Later only if a school needs them, off by default, with a guardian's written consent that can be withdrawn, and never on a public page |
| Photo on the student portal's banner | None: a picture of the building, or none |
| Rank | Owner and head: yes. Parents and pupils: the school decides; **off at first in the portal's summary**. Never the names or ranks of other pupils |
| Lowest and highest average | Owner and head only. In a small class they point to one child |
| Class average | Parents may see it from 10 ranked pupils |
| The report card | The parent opens **the same document as on paper**. Today it prints rank, highest and lowest average, so each needs an on-off setting for the school **before** phase C. Published cards never change |
| Marks | Parents see a report card only after the head presses **Show to parents**. Publishing for printing does not do it |
| Unpaid fees | Zebron does not hide a report card because fees are unpaid, unless the lawyer says that this is allowed and the owner decides it |
| Notifications | "New message from the school". Never a name, mark, balance or absence on a locked screen |
| Shared telephones | Nothing about a child is kept on the device. **Sign out** is always visible |
| Not collected | Health, religion, handicap, discipline, home address |
| Who looked | The school's audit log counts what staff changed. Reading by parents is not followed, except the date of the last visit |

**What the lawyer must confirm before the first real pupil**

Reviews by law firms and the press describe Law No. 2024/017 of 23 December 2024 as follows. We have not read the official text, so these are questions, not answers.

1. Is a **prior authorization** of the data protection authority needed for minors' data, and how is it obtained today? Reviews say yes.
2. The period to comply reportedly ended on **23 June 2026**. What applies now?
3. A minor is reportedly under 18, with a parent's consent where consent is the basis. Is consent needed for the school's ordinary records, for the portal, and for photos? In what form?
4. May the data be kept in Paris (`europe-west9`) and handled by functions in the United States (`us-central1`)?
5. Who is responsible, the school or Zebron, and what must their contract say?
6. The age for a pupil's own account, and the age when parents lose their automatic right to look.
7. Rights of separated parents, and what a school may ask to see.
8. How long pupils' records, fees and report cards must be kept, and when they must be deleted.
9. May a school hold back a report card because of unpaid fees?
10. Reports of harassment: is there a duty to tell the authorities, within what time, and may a report be anonymous?

Sources: [Techhive Advisory](https://techhiveadvisory.africa/insights/operationalising-cameroons-data-protection-law-a-review-of-key-provisions-and-impacts), [LEX Africa](https://lexafrica.com/2025/10/cameroon-data-protection-law-compliance/), [DLA Piper](https://www.dlapiperdataprotection.com/index.html?c=CM&t=law), [CIO Mag](https://cio-mag.com/protection-des-donnees-au-cameroun-la-course-contre-la-montre-avant-juin-2026/).

## 9. Reporting harassment or a concern

The pictures show a red button and "The school will take it seriously". **Zebron cannot promise that for a school.** This part gets its own design document, approved by the owner and read by a child protection specialist, before anything is built.

### 9.1 What that design must answer

| Question | Starting position |
| --- | --- |
| **Who receives it?** | At least **two safety contacts** named by the school, if possible a woman and a man. Not an email address, and not "the school" |
| **What if the accused person receives the reports?** | Before writing, the person sees the names of the contacts and removes anyone who must not see it. A removed contact is not told that a report exists |
| **What if it is the head or the owner?** | They have no automatic access. Today the organization's owner can read everything in EduCore, so reports must live **outside** that rule. If no contact is left, nothing is sent: the page gives contacts outside the school |
| **Urgent danger** | The first screen, before any form: "Is somebody in danger now? Do not write here. Call." It works without signing in and gives numbers checked for each country. For Cameroon the press names the children's line 116, run by the ministry MINPROFF; it must be called and confirmed before we show it |
| **Confidential or anonymous?** | Two different things, explained in plain words. **Confidential:** the contacts know who writes and tell only those who must act. **Anonymous:** nobody at the school knows. Signed in, we cannot honestly promise it fully, because technical traces exist. First version: confidential only, and it says so |
| **What do we say?** | "Your report was sent to Mrs. A and Mr. B." "Mrs. A opened it on Tuesday." Never "you are safe", "it stays secret" or "you will get an answer today" |
| **Follow-up** | Sent, opened, being handled, closed with a reason. Not opened after one school day: both contacts are reminded and the writer sees the outside contacts again. In the holidays the page says that the school is closed |
| **Who reads it?** | Only the contacts still on that report. Every opening is recorded in the report itself. It appears nowhere else: not on the pupil's page, the home, the bell, or the ordinary audit log. Zebron's support cannot open it in the application; the few people who run the database technically could, and the text must not hide that |
| **A pupil's report and the parents** | Parents are **not** told automatically: the problem may be at home. The contact decides, under the school's procedure |
| **Traces on a shared telephone** | A neutral page title, a button to leave quickly, no notification with content |
| **Photos and files** | None in the first version. Pictures of a minor could be illegal to hold |
| **False reports** | A report is not proof. No automatic measure against anybody |
| **How long is it kept?** | Proposal: until the end of the school year after the case is closed; longer only for an open legal case. The lawyer decides |

### 9.2 Conditions for a school

The function stays off until the school has named two contacts, has a written procedure, and has confirmed that the contacts were trained. If fewer than two are left, it switches itself off and says so to the owner.

**Until then**, the parent portal has a quiet card, **"Worried about a child?"**: whom to speak to at the school, and the outside numbers. No form, no promise.

## 10. Design for phones

Parents and pupils: designed at **375 px first**, computers second.

**Parent, first screen, from top to bottom**

1. The child's name and class. With several children, a choice.
2. What needs attention: "45,000 FCFA late since 16 October", or "New report card". Nothing if nothing.
3. Three large buttons: **Report card**, **Fees**, **Messages from the school**.
4. The next two dates of the calendar.

At the bottom, four entries: **Home**, **Results**, **Fees**, **More**. Under More: calendar, contacts of the school, worried about a child, my account, language, sign out. The 12 menu lines of the picture do not fit a telephone.

**Pupil:** the same, with **Today** (timetable) in place of Fees. Pupils do not see fees.

**School home:** every widget is full width, in the school's order. On a phone, Welcome is one line without a photo.

| Low data | How |
| --- | --- |
| Portal home | One answer of less than 10 KB. No picture |
| Report card | Shown as text; print or save as PDF on the telephone. No file from us |
| Lists | 10 lines, then **More** |
| Refreshing | On opening and on demand; no permanent listening |
| Bad connection | The page says so and offers **Try again**. It never shows an old balance as if it were new |

French and English for every word, date and amount. What a school writes in one language is shown in that language. Announcements have a field for each. Buttons at least 44 px high, readable without colors.

## 11. How it is built

### 11.1 New data

In `tenants/{org}/schools/{school}`, the organization's business data home, as today.

| Record | Holds | Phase |
| --- | --- | --- |
| School: `home`, `teacherCount` | The layout; a counter | A |
| `summaries/results_{year}_{term}` | For each closed class: average, highest, lowest, ranked, passed. Written in the same step as closing or opening a term again | A |
| `summaries/fees_{year}` | To receive, received, left, late, and the time it was worked out | A |
| `calendar/{year}` | Hours by weekday, days off, events. One record for a year | B |
| `announcements/{id}` | Both languages, audience (roles, classes; later parents, pupils), from, until, important | B |
| `guardians/{id}` | Pupil, name, relation, telephone, account, state, rights | C |
| `invitations/{scrambled code}` | Guardian, last day, used or not | C |
| `portalPeople/{uid}`, outside the organizations | Only where this person's links are. No name, no mark | C |
| `classTerms`: `shownToParents` | Which published version parents see | C |
| `attendance/{class}_{day}` | Only absent, late and excused pupils, and who took the register | D |
| `attendanceTotals/{class}_{term}` | Counts for each pupil | D |
| `timetables/{class}` | The week | D |

"Attendance 96%" must be defined: days present divided by days **on which the register was taken**. Without a register there is no percentage.

The motto, one photo and the school rules (50 lines at most) are copied when About our school is published, to the organization's record in the business data home, which EduCore already reads. That page belongs to the organization, so several schools share it for now. Parents see the photo only if the school marks it for them.

### 11.2 Rules and limits

| Limit | Situation |
| --- | --- |
| Size of the main database's rules (256,000 bytes compiled; about 23,000 left when last measured) | **Nothing is added** |
| Size of the business database's rules (in the `zebron-pos` repository) | 23 KB of text today. A, B and D add about 2 KB. No danger |
| 1,000 checks for one request | Portals use none, as the function reads. For announcements to staff, the query asks for the person's roles, so that the rule stays short. A rules test covers a teacher with 40 classes |
| 10 record reads by the rules for one request | Two today; the new rules need the same two |
| Summaries | `results` for owner and head; `fees` for owner, head and bursar: two separate rules, never one record with both |
| `guardians`, `invitations`, `portalPeople` | No rule: closed to every browser. Staff see guardians through `educoreAction` |
| Production | `educorePortal` refuses everybody except platform administrators until release, like `educoreAction` |

### 11.3 Reads and cost

Estimated for a school of 450 pupils and 18 classes.

| Page | Reads | Note |
| --- | --- | --- |
| EduCore opens (today) | 4 to 6, and one for each class | – |
| School home, head | About 25 more | Two summaries, 18 class states, today's receipts |
| School home, teacher | 0 to 5 more | – |
| Working out the fees summary | About 900 | One for each pupil and account. **At most once an hour**, when somebody opens the widget; it shows the time. "Money of today" is always exact |
| Results without a summary, for comparison | 18, but several hundred KB | Why the summary exists |
| Parent home, two children | About 20 | One call of a function |
| 600 parents, twice a week | About 100,000 a month | Well under one US dollar a month at Firestore's usual prices; to be measured in the pilot |
| Taking a register | 1 write, and 1 for the totals | One record for a class, not one for each pupil |

A function that has not run for a while starts slowly, by some seconds. We measure it in the pilot before paying to keep one awake.

Notifications on the telephone are free. No SMS and no automatic WhatsApp. Emails only for account matters, because their daily number is limited.

## 12. Tests

| Phase | What must be proved |
| --- | --- |
| A | A layout never shows a widget to a role that may not see it, also when the saved layout was changed by hand. The school average equals a sum done by hand, with classes of different sizes. Closing and opening a term again updates the summary. The fees summary equals the sum of **Who owes** |
| B | Open or closed: Sunday, a day off, holidays, before and after hours, always in Cameroon's time. An event on 25 January 2027 says Monday. A teacher does not receive another class's announcement |
| C | A parent reads their child and **nothing** of a classmate, another school or another organization, also with a guessed address. Stopped links are refused at the next call. A code works once. Separated parents never see each other. Marks not published, and cards not yet shown to parents, never leave the server |
| D | No percentage without registers. Two teachers taking the same register. A lost connection |
| S | A removed contact, the head and the owner learn nothing. The reminder and switching off with one contact |
| E | A pupil below the age, or without a guardian's agreement, gets no access. Withdrawing works at once |
| All | French and English for every text, 375 px, a slow connection, invented pupils only |

## 13. Roles, risks and open questions

| Role | Does |
| --- | --- |
| Zebron's owner | Decides section 14; speaks to the lawyer and the first school |
| The lawyer | Answers section 8 |
| Child protection specialist | Reads the design of phase S |
| Pilot school | Tries the home and later the invitation of parents, first with one class |
| Zebron platform team | Builds, tests, writes the guides |

| Risk | What we do |
| --- | --- |
| Too much before a first school uses EduCore | A and B only, then a pilot |
| A parent sees another child | Section 7, and tests that try it |
| Schools hide everything or fill the page | Starting layouts, 12 widgets at most, **Back to the starting layout** |
| The office has too much work with invitations | Printing for a whole class, confirming several at once |
| Few parents can sign in | Count it in the pilot; paper stays |
| A harassment report is lost | Phase S only with its conditions |

**Open:** the wording and page addresses; whether head and bursar need different starting layouts; attendance by day or by lesson (ask the schools); what happens to `portalPeople` when an organization has its own database.

**Documentation:** no knowledge article, manual or training guide changes with this plan, because nothing changes for users. Each phase brings its own. When the owner accepts the order, ZEB-EDU-STR-001 (sections 2 and 7) is updated.

## 14. Decisions of the owner

**Accepted on 31 December 2026, all ten as recommended ("yes to all").** The questions of decision 4 are ready to send in ZEB-EDU-COM-001. Putting a phase on staging and on zebron.org is asked each time.

| # | Question | Accepted |
| --- | --- | --- |
| 1 | Build phase A (school home) first, in place of the "head's overview"? | **Yes.** It uses data that exists and concerns no parent or pupil account |
| 2 | Who arranges the home? | **The owner and the head**, one layout for each school, with a choice of roles for each widget. A role never sees more than today |
| 3 | What comes after A? | **Awards and scholarships** (already accepted), **then B**. After that, a pilot school before the large phases |
| 4 | Put the questions of section 8 to the lawyer now? | **Yes.** The waiting time is outside our hands, and the law's period to comply has reportedly ended |
| 5 | How do parents sign in? | **Google and email first.** Google still has to be built (section 7). Count in the pilot who cannot, then decide on SMS |
| 6 | Who links a parent to a child? | **The registrar**, with a paper code given in person **and** a confirmation. Only the owner or head limits a parent |
| 7 | Pupils' accounts? | **Not now.** Later from 16 years, with the agreement of the school and a guardian |
| 8 | Photos of pupils, rank, lowest average? | **No photos. Rank: the school decides, off at first. Lowest and highest: owner and head only** |
| 9 | Reporting harassment? | **A design of its own, no button until then.** Meanwhile a card with contacts |
| 10 | Private messages between pupils and staff? | **No** |

**Changed by the owner on 1 January 2027** ("finish the other functionalities of educore home", "complete parent portal and student portal"):

- **Decision 3, the order:** B, C, E and, of F, clubs and library are built now, before awards and a pilot school.
- **Decision 7, pupils' accounts:** the student portal is built now. The conditions stay: from 16 years, switched on by the school, with the agreement of a guardian.
- **What does not change:** the gate of section 6. Until the lawyer has answered and a school can be exported and deleted, only invented pupils are used and no family gets in. Decisions 8, 9 and 10 hold.
- **Still open of decision 5:** Google. It needs building and a setting by the owner in the Firebase console.
- **Left out, because nothing holds the data:** attendance and timetable (phase D).

How it is built: ZEB-EDU-ARC-001, sections 15 and 16.

## 15. Related documents

- ZEB-EDU-STR-001: plan of EduCore (order of versions, awards and clubs)
- ZEB-EDU-ARC-001: design of what is built
- ZEB-EDU-UM-001: user manual
- ZEB-EDU-COM-001: questions for the lawyer, French and English
- ZEB-PLT-ARC-008: About our school
- ZEB-PLT-ARC-007: library
- ZEB-PLT-SEC-002, ZEB-PLT-SEC-004: record of processing, privacy policy (drafts)
- ZEB-PLT-SOP-002: trust, safety and moderation

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-31 | Zebron platform team (written with Claude) | First draft, from the owner's three pictures and the wish for a home each school arranges itself |
| 1.0 | 2026-12-31 | Zebron platform team (written with Claude) | The owner accepted all ten decisions ("yes to all"). Phase A built in the code. Section 7 corrected: Zebron has no sign-in with Google yet |
| 1.1 | 2026-12-31 | Zebron platform team (written with Claude) | Phase A is on staging, on the owner's word ("Yes, staging"). No decision changed |
| 1.2 | 2026-12-31 | Zebron platform team (written with Claude) | Owner's change: snapshots with a link instead of shortcuts, image of the school, examples for what is not built |
| 1.3 | 2027-01-01 | Zebron platform team (written with Claude) | Owner's change: phases B, C, E and clubs and library built before awards and the pilot; the gate before real families stays. Not on staging yet |
| 1.4 | 2027-01-01 | Zebron platform team (written with Claude) | The portals, announcements, calendar, clubs and library are on staging and, for platform administrators only, on zebron.org. No decision changed |
| 1.5 | 2027-01-01 | Zebron platform team (written with Claude) | Section 4.1: discipline records have their own accepted plan, ZEB-EDU-ARC-003. No decision changed |
| 1.6 | 2027-01-02 | Zebron platform team (written with Claude) | Owner's request: the rules on the home are the published ones of About our school. No decision changed |
