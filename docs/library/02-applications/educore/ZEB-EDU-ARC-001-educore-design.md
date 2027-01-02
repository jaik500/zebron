---
id: ZEB-EDU-ARC-001
title: "Zebron EduCore (design)"
application: Zebron EduCore
type: Architecture
version: 0.17
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-26
last_reviewed:
next_review:
classification: Internal
language: en
---

# Zebron EduCore: design

**Offered on staging only, with invented pupils. On zebron.org it is a preview
for Zebron's platform administrators (section 7).** This design covers step 1
("Foundation") of the plan ZEB-EDU-STR-001 and gives the data a shape that the
later steps (fees, marks, report cards) fit into.

## 1. What step 1 does

- An organization with EduCore holds one or more **schools**.
- A school has school years with terms, subjects with coefficients, classes
  and a marking scale. All of it is typed by the school; the code only holds
  starting values that the school changes.
- People of the organization get one or more of five **roles in a school**.
- **Pupils** are added one by one or from a spreadsheet, changed, moved to
  another class, and marked as left. Pupils have no Zebron account.

Not in step 1: fees, marks, report cards, attendance, parents, working
without a connection, moving a whole class to the next year, and export or
deletion of EduCore data by the organization (section 9).

## 2. Roles

### 2.1 Beside Zebron's organization roles

A role in EduCore is **separate** from the person's role in the organization
(member, staff, manager, administrator, owner), and is given **per school**.

| Rule | Why |
| --- | --- |
| The organization's owner is an EduCore owner in every school, without being listed | Somebody must be able to begin, and nobody can lock the owner out |
| No other organization role gives anything in EduCore. An administrator of the organization who has no EduCore role sees no pupil | The person who looks after accounts does not need children's records |
| Only active members of the organization can have an EduCore role; an ordinary "member" is enough | A teacher should not get the staff rights of the other applications |
| Someone may have several roles in a school | In a small school the secretary also takes the money, and the head also teaches |
| Zebron's platform administrators have no access without a role | As in Assets & Inventory |
| **Application access** (Administration) does not list EduCore | It works by organization role, which does not decide here |

When somebody leaves the organization, their sign-in stops naming it, so the
rules refuse them at once or, at the latest, when their sign-in renews (an
hour). The callable refuses at once. Their line stays under **People**, marked
"No longer in the organization", until an owner or head removes it: **remove
it, because it would work again if the person came back.**

### 2.2 What each role may do

| | Owner | Head | Registrar | Bursar | Teacher |
| --- | --- | --- | --- | --- | --- |
| Add a school | organization's owner | – | – | – | – |
| School details, years, terms, subjects, classes, marking scale | ✔ | ✔ | – | – | – |
| Give the roles owner, head, bursar | ✔ | – | – | – | – |
| Give the roles registrar, teacher, and link teachers to classes and subjects | ✔ | ✔ | – | – | – |
| See the pupils | all | all | all | all | their classes |
| See birth date, sex, and the parent's name and telephone | ✔ | ✔ | ✔ | ✔ | – |
| Add, change, import, move pupils, mark as left | ✔ | ✔ | ✔ | – | – |
| Fee lists, payments, receipts, discounts (step 2, section 11) | ✔ | see | – | ✔ | – |
| Enter marks (step 3, section 12) | ✔ | ✔ | – | – | their classes and subjects |
| Averages and ranks; close a term and open it again | ✔ | ✔ | – | – | – |

## 3. Where the data lives

**The plan's choice holds:** the organization's business data home, under
`tenants/{organizationId}` in the database `zebron-pos` (or the
organization's own database), as for Zebron POS and Assets & Inventory.
Checked on 26 December 2026:

| Question | Finding |
| --- | --- |
| Rules size | The rules of that database are 12 KB of text; EduCore adds about 3 KB. The limit is 256 KB. The main database, which is close to its limit, gets no new rule |
| Reads per request | A rule for a pupil reads two documents (the organization's switch and the person's roles). The limit is 10 |
| Keeping organizations apart | The path names the organization, and the rules need the organization in the sign-in token |
| Export and deletion | **The existing code had to change.** The deletion of Assets & Inventory data took every collection of the organization except `stores`, and the deletion of POS data took the whole document. Both would have deleted the pupils. They now leave `schools` alone, and the export of Assets & Inventory leaves it out (integration tests) |
| Place | Paris (`europe-west9`). Whether children's data of Cameroon may be there is a question for the lawyer |

### 3.1 Everything is under one collection

`tenants/{org}/schools/{school}` holds all of a school, so every record names
its school by its address, and exporting or deleting a school is one path.

| Document | Fields |
| --- | --- |
| `tenants/{org}` | `educore`: switched on (copied by `syncPosTenant`) |
| `schools/{school}` | `name`, `town`, `language`, `numberPrefix`, `nextNumber`, `currentYearId`, `scale`, `pupilCount`, `memberUids` (who has a role: used to list a person's schools) |
| `…/years/{year}` | `name`, `startsOn`, `endsOn`, `terms[]`: `id`, `en`, `fr`, `startsOn`, `endsOn` |
| `…/subjects/{subject}` | `en`, `fr`, `coefficient` (usual value), `active` |
| `…/classes/{class}` | `yearId`, `name`, `sortName`, `subjects[]`: `subjectId`, `coefficient`; `pupilCount` |
| `…/staff/{uid}` | `name`, `roles[]`, `teaching[]`: `classId`, `subjectIds[]`; `classIds[]` and `markKeys[]` (from `teaching`, for the rules) |
| `…/pupils/{pupil}` | `number`, `lastName`, `firstName`, `sortName`, `search[]`, `status` (`active`, `left`), `classId` (empty once left), `yearId`, `enrolments[]`: `yearId`, `classId`, `className`, `from`, `to`; `leftOn`, `leftReason` |
| `…/pupilDetails/{pupil}` | `birthDate`, `sex`, `guardianName`, `guardianPhone`: apart, because a rule opens or closes a whole document and teachers do not need these |
| `…/pupilNumbers/{number}` | `pupilId`. Keeps numbers unique; browsers cannot read it |

**Marking scale** (`scale`): `kind` (`numbers` or `letters`), `max`, `pass`,
and `bands[]` (`from`, `letter`, `en`, `fr`), for example "from 16: Very
good". The starting values are marks out of 20 with a pass mark of 10.

**Coefficients** are on the class, because the same subject weighs
differently from one class to another. The subject only holds the usual value.

**Personal data is kept small:** no address, health, discipline, religion or
photo. The reason for leaving is chosen from a short list, not typed. The audit log of
the organization names a pupil by school number, never by name.

### 3.2 How the later steps fit

| Step | Will add |
| --- | --- |
| Report cards | Done: section 13 |
| Overview of the head | Nothing new to store: read from what is there |

`enrolments` says which class a pupil was in at any date, so a term's results stay
with the class of that term after a move.

## 4. How changes are saved

One callable, `educoreAction` (`functions/src/educore/`), with `organizationId`
and `op`; browsers never write. Each call reads the person's membership, the organization's
switch and the person's roles.

| `op` | Who |
| --- | --- |
| `createSchool` (the school with its first school year, subjects and scale, in one step) | the organization's owner |
| `saveSchool`, `saveScale`, `saveYear`, `setYear`, `saveSubject`, `saveClass`, `deleteClass` | owner, head |
| `people` (who can be given a role), `saveStaff`, `removeStaff` | owner, head (for registrar and teacher only) |
| `savePupil`, `movePupil`, `leavePupil`, `checkPupils`, `importPupils` | owner, head, registrar |
| `saveFees`, `recordPayment`, `cancelPayment`, `saveDiscount` | owner, bursar |
| `saveHome`, `sumResults` (section 14) | owner, head |
| `sumFees` (section 14) | owner, head, bursar |

- Adding a pupil reserves the number, writes the pupil and raises the counts in **one
  transaction**, so two people never give the same number.
- `requestId` and `importId` come from the browser: sent twice after a lost
  connection, nothing is added twice.
- Import: `checkPupils` reads the whole file and answers with the problems of
  each line; nothing is saved. `importPupils` then saves 200 lines at a time,
  each group completely or not at all, and checks again.
- Moving a pupil who had left brings them back.

## 5. Rules

In `firestore.rules` of the `zebron-pos` repository, under
`tenants/{org}/schools/{school}`: `write: if false` everywhere, and

| Collection | Read |
| --- | --- |
| school, `years`, `subjects` | anyone with a role in the school |
| `classes` | owner, head, registrar, bursar; a teacher: their classes |
| `pupils` | owner, head, registrar, bursar; a teacher: pupils whose `classId` is one of theirs |
| `pupilDetails` | owner, head, registrar, bursar |
| `staff` | owner, head; everyone their own |
| `classFees`, `pupilAccounts`, `payments` | owner, head, bursar |
| `marks` | owner, head; a teacher: where `key` (class and subject) is in their `markKeys` |
| `classTerms` | owner, head; a teacher: their classes |
| `classResults` | owner, head |
| `summaries/results_…` | owner, head; one at a time, no list |
| `summaries/fees_…` | owner, head, bursar; one at a time, no list |
| `pupilNumbers` | nobody |

A teacher who loses a class loses its pupils at once: the rule reads the
roles as they are now, not as they were at sign-in.

## 6. Screens

`/partner/org/{org}/educore`. The look is the preview's: a dark band with the
school's initial, name and year, and tabs with a red line under the open one.

| Page | Address | Who |
| --- | --- | --- |
| Set up a school | shown when there is none | the organization's owner |
| Home of the school (section 14) | `` | all roles, each their blocks |
| Arrange the home | `arrange` | owner, head |
| Pupils: class, search, left | `pupils` | all roles; a teacher chooses among their classes |
| Pupil: details, class history, change, move, left | `pupil/{id}` | as above |
| Import | `import` | owner, head, registrar |
| Classes, by level in school order (the level is read from the name, not stored) | `classes`, `classes/{id}` | all roles |
| Fees: who owes, payments of a day, fee lists, a pupil's fees, a receipt | `fees`, `fees/day`, `fees/lists`, `fees/pupil/{id}`, `fees/receipt/{id}` | owner, bursar; the head reads |
| Marks: a class in one subject and term | `marks` | owner, head; a teacher in their subjects |
| Averages and ranks, closing a term | `marks/results` | owner, head |
| Settings: school, years and terms, subjects, marking scale and marks of a term, people | `settings` | owner, head |

French and English, from 375 px wide.

## 7. The application in Zebron

- Registry entry `educore`, category learning. **It is offered only on
  staging:** the web registry has it enabled when the build is not production, and the
  provisioning policy is enabled only in the project `zebron-staging`.
  Removing those two conditions is the release switch.
- **Preview on zebron.org** (the owner's decision, 27 December 2026):
  `adminPreview` in both the registry and the policy lets a platform
  administrator, and nobody else, see it, request it for an organization,
  approve that request and open it. `educoreAction` refuses everyone else in
  production (ZEDU-ACC-005), so nobody else can open a school or write. The
  person also needs a role in the school, as on staging: use an organization
  they own. A note at the top of every page says that it is a preview and that
  only invented pupils may be entered. The rules are the same as on staging:
  a person given a role in the school could read it with their own tools,
  so give roles to nobody but platform administrators there.
- It has no price and is not in the list of applications that can have one.
- The displayed name is in `src/app/core/config/educore-name.ts` and
  `functions/src/educore/educore-name.ts` (a test keeps them the same). Error
  messages do not use the name. Documents and help articles do.

## 8. Limits

| What | Limit |
| --- | --- |
| Schools per organization | 10 |
| People with a role in a school | 200 |
| Classes in a school year | 100 |
| Subjects in a school; in one class | 80; 30 |
| Classes linked to one teacher | 40 |
| Pupils in one class | 200 |
| Lines in one import file | 1,000 |
| Lines in one fee list; one amount | 12; 10,000,000 FCFA |
| Kinds of marks in a term | 6 |

Cost of the usual actions: opening EduCore 4 to 6 reads, a class list one read per
pupil, adding a pupil 7 reads and 5 writes. Lists are read when opened,
never listened to.

## 9. Not done, and known limits

1. **Export and deletion of EduCore data** by the organization come with step
   5. Until then Zebron would have to do it by hand. It must exist before a real pupil.
2. A pupil's record cannot be deleted from the screen, only marked as left.
3. Changing the pass mark, a coefficient or the marks of a term changes the
   averages of every open term. Closed terms keep theirs (section 12).
4. EduCore pages do not follow the dark mode yet.
5. No connection, no EduCore: the visits decide whether marks must work offline.

## 10. Tests

| Test | Proves |
| --- | --- |
| `tests/rules/educore.rules.test.ts` (zebron-pos repository) | A teacher reads only their classes and pupils, and no contact details; another organization reads nothing; nobody writes |
| `tests/integration/educore-action.test.ts` | Who may do what; numbers stay unique; import adds nothing twice; deletion of the other applications leaves the school |
| `tests/unit/educore-marks.test.ts` | Averages and ranks against sums done by hand, for a Francophone and an Anglophone class; ties, rounding, absent, missing; the web and server copies are the same code |
| `tests/unit/educore.test.ts` | Checks of each form and file; French for every message; the name in one place; not on production |

**On staging, 26 December 2026** (Collège Démo Kolaba, invented pupils): the owner
opened the school, added classes, gave four roles, imported 40 pupils (a file with
faulty lines reported each one), moved a pupil, marked one as left and brought them
back. The teacher saw only their class, no contact details, and was refused another
class, one of its pupils, the settings and the import. The organization's
administrator, without a role, saw nothing. Seen in English and French at 375 px;
the pupils' list and a pupil also at computer width. Not tried there: signing in as
head, registrar or bursar, and opening a second school.

## 11. Fees (step 2)

### 11.1 Data

| Document | Fields |
| --- | --- |
| `…/classFees/{class}` | `yearId`, `lines[]`: `id`, `en`, `fr`, `amount`, `dueOn`. Apart from the class, which teachers read |
| `…/pupilAccounts/{pupil}_{year}` | `paid`, `discount`, `discountReason`, `classId` (to list a class), `active`. Made by the first payment or discount |
| `…/payments/{requestId}` | `receipt`, the pupil's number and name, class, `amount`, `method`, `reference`, `left` (after this payment), `day`, who recorded it; `cancelledOn`, `cancelReason`, who cancelled |
| school | `nextReceipt`: the counter of the receipts (CDK-R00001), one for all years |

### 11.2 Decisions

| Question | Choice | Why |
| --- | --- | --- |
| Where is the balance? | Nowhere: it is the fee list of the class, less the discount, less what was paid | A corrected fee list or a change of class is right at once, for everybody |
| Instalments | Lines of the fee list, each with an amount and a last day. Payments fill them in that order; a line is late the day after | One idea instead of two, and schools name the parts as they like |
| Discount | One amount per pupil and year, with a reason. It comes off the last lines | Scholarships, brothers and sisters, staff |
| Can more be paid than is owed? | No. If a fee list is lowered later, the screen says "Paid too much" | Catches an extra zero |
| Mistakes | Cancelled with a reason, by the owner or the bursar; never changed or deleted. The number is not used again | The history must be trusted |
| Day of a payment | The day it is recorded, in Cameroon. It cannot be typed | Yesterday's money cannot be changed today |
| Money of a day | Receipts given that day, less receipts cancelled that day (also older ones) | A day already counted never changes |
| A pupil changes class | Owes the fees of the new class; what they paid stays | |
| A pupil leaves | Not in the list of their class any more; their page still takes a payment | |
| Names on a payment | Copied, so the receipt always reads as it was given | |

Two people paying at the same moment: the payment, the account and the counter are
written in one transaction, so there are never two equal numbers and never more
paid than owed. The same request sent twice makes one payment. The audit log names
the receipt and the pupil's number, never the name or a reason.

Cost: a class costs one read per pupil and one per account; a day one read per
receipt; a payment 6 reads and 3 writes.

### 11.3 Checked on staging

**26 December 2026**, as the bursar, with invented pupils: one fee list for two
classes; payments in cash, by MTN MoMo and by bank, each with its own receipt; a
payment above what is left refused; a wrong payment cancelled with a reason; a
discount refused without a reason; the money of the day right after the cancelled
receipt; the settings refused. Seen in English and French at 375 px and 1280 px.
The head saw every page and could only read and print. The teacher had no tab Fees,
and all five fees pages were refused by their address (ZEDU-ACC-002). Not tried
there by hand: the fees as registrar (covered by the rules tests), and a receipt on
paper.

Usual names of the parts (registration, instalments) are kept in both languages
(`FEE_NAMES`, `feeNames` in `educore-model.ts`); any other name is shown as typed.

### 11.4 Not done

- Money for the whole school (step 5, the head's overview), a list of debts of
  pupils who left, and reminders to parents.
- Debts of an earlier year are on the pupil's page, under that year, and are not
  added to the new year.
- FCFA only. No file to export. No opening balance for a school that starts in
  the middle of a year: record what was already paid as one payment.

## 12. Marks (step 3)

### 12.1 Data

| Document | Fields |
| --- | --- |
| school | `markParts[]`: `id`, `en`, `fr`, `weight`: what a teacher enters in a term, 1 to 6 kinds. Starts with Tests 30 and Exam 70, as in the preview |
| `…/marks/{class}_{term}_{subject}` | `yearId`, `classId`, `termId`, `subjectId`, `key` ("class_subject"), `marks`: by pupil, then by kind: a number or `"abs"`; who saved last |
| `…/classTerms/{class}_{term}` | `closed`, when and by whom; when it was opened again, by whom and why |
| `…/classResults/{class}_{term}` | Only while a term is closed: averages, ranks, names, coefficients, scale and kinds of marks of that day |

### 12.2 Decisions

| Question | Choice | Why |
| --- | --- | --- |
| Average of a subject | The kinds of marks by their weight, on two decimals | Tests and an exam, or sequences that count the same, with one setting |
| General average | The rounded subject averages by their coefficient, on two decimals | A parent can check it with the numbers on the paper |
| Rounding | Halves go up, counted in hundredths | 10.905 is 10.91, never 10.90 because of the computer |
| Ranks | 1, 2, 2, 4 | Two equal averages share a rank |
| An empty mark | Missing: the subject has no average yet and the pupil is "Not final" | A forgotten mark must not look like a zero |
| A zero | Typed as 0 | |
| Absent with a good reason (**Abs.**) | Does not count; if every mark is Abs., the subject does not count | Schools may do otherwise: to ask during the visits |
| Where are the averages? | Nowhere while the term is open: worked out when read | Never out of date |
| Closing | By class and term, by the owner or the head. Marks missing: only after saying that they do not count | |
| After closing | No mark can change. The copy keeps the coefficients of the day | Report cards (step 4) are made from it |
| A correction | The term is opened again with a reason, the copy goes, and closing makes a new one | The history says who and why |
| Two people at once | Only changed marks are sent and merged. Closing and saving exclude each other in a transaction | |
| Highest mark | Cannot change in a year that has marks (ZEDU-SET-007) | 15 would mean something else |

The audit log names the class, the subject, and how many marks were entered or
changed: never a pupil, a mark or the reason.

The calculation is `educore-results.ts`, the same code on the server and in the web.

Cost: opening the marks of a class costs one read per pupil and two; saving one read
per changed pupil and five, and one write; the results one read per pupil and per subject;
closed results two reads.

### 12.3 After an update from step 2

`markKeys` is written when a teacher's roles or a class's subjects are saved. A
teacher linked before step 3 sees "Your role in this school does not allow this"
under Marks until the head opens them under **Settings → People** and saves.

### 12.4 Not done, and known limits

- **Marks do not follow a pupil who changes class** in the middle of a term. The new
  class starts without them; the head enters what should count.
- Remarks, report cards and printing: section 13. The rules of real schools (absence,
  ranking a pupil without some subjects, sequences) must be compared with a blank
  Francophone and a blank Anglophone report card first.
- No yearly average, no import of marks from a spreadsheet, no work without a connection.
- A teacher does not see the averages of the other subjects or the ranks.

### 12.5 Checked on staging

As head, with invented marks for the 20 pupils of 6e A in six subjects:

- a comma, a mark above 20 (refused), **Abs.**, the Enter key, and the question before leaving unsaved marks;
- one general average recomputed apart from the page (13.28), and a real tie: 2, 2, 4;
- closing with a mark missing (refused, then accepted with the box), marks locked, opening again without a reason (refused) and with one;
- the highest mark refused once marks exist; phone and computer size; French.

As teacher of Mathematics in 6e A: only this class and subject in the lists, also when the
address names another subject; marks entered and saved in an open term, and still there after
a reload; every field locked in the closed term; no tab for averages and ranks, and their
page by its address answers ZEDU-ACC-002.

Seen once and not reproduced in six more tries: the list was still empty 3.5 seconds after
changing the term (usually under half a second). To watch on a slow connection.

Found and corrected: the phone's bottom menu covered **Save** after scrolling (the bar
now uses `--zb-app-nav-offset`), and "Subject" was shown as "Objet" in French, because
the French texts of all applications share one list. A test now compares EduCore's
French with what is shown.

## 13. Report cards (step 4)

### 13.1 Data

| Document | Fields |
| --- | --- |
| `…/marks/{class}_{term}_{subject}` | Also `remarks`: by pupil, 60 characters at most |
| `…/cardNotes/{class}_{term}` | `comments`: the head's words by pupil, 200 characters at most |
| `…/classTerms/{class}_{term}` | Also `cards`: `version`, `on`, `byName`, `count`; and `cardsPending`: something changed since |
| `…/reportCards/{class}_{term}_{pupil}_{version}` | Everything the paper shows, copied: school, class, pupil, scale, marks, averages, ranks, remarks, comment, version and the one it replaces. `key` is "class_term_version" |

Only the owner and the head read `cardNotes` and `reportCards`. Writes go through
`educoreAction`: `saveMarks` (remarks), `saveComments`, `publishCards`.

### 13.2 Decisions

| Question | Choice | Why |
| --- | --- | --- |
| From what is a card made? | From `classResults`, so only while the term is closed | The numbers are final |
| After publishing | A card is never written again | Parent and school hold the same document |
| A correction | Open again, correct, close, publish: version n+1 for the **whole class** | One mark changes the ranks and the class average of everybody |
| Earlier versions | Kept, on the page of the pupil | The history can be shown |
| Publishing twice without a change | Refused (ZEDU-CRD-002) | No version that says nothing |
| Comments when a term is opened again | Kept | Nobody writes 60 comments twice |
| No remark from the teacher | The word of the marking scale | No empty column |
| Preview | The server makes the same cards without saving; the paper says "Preview, not published" | What is seen is what is published |
| Language | That of the school first, chosen again when printing; the paper has its own words in both | The parents' language, not that of the person who prints |
| Points | Average by coefficient, and their sum | Total points over total coefficients is the general average: a parent can check |
| Paper | One A4 page for each pupil, up to 30 subjects; smaller type from 15 and from 21 | Handed out one by one |

The audit log names the class, the term, the version and the number of cards: never a
pupil, a remark or a comment.

Cost: publishing reads the results, the comments, one document per subject and two per
pupil, and writes one card per pupil. Printing reads one card per pupil.

### 13.3 Not done, and known limits

- The layout is Zebron's own. Absences, conduct, subjects in groups, the logo and the
  official heading wait for a blank Francophone and a blank Anglophone report card.
- No average of the year, and nothing is sent to parents.
- Deleting a school's data (step 5) must also delete `cardNotes` and `reportCards`.

### 13.4 Checked on staging

As head, with the 20 invented pupils of 6e A:

- remarks saved with and without a mark, cut at 60 characters, marks untouched; comments saved, kept when the term was opened again;
- nothing to publish while the term is open; a preview marked "not published"; version 1 for 20 pupils, after which **Publish** is gone;
- totals by hand: 212.45 points over 16 is 13.28, as on the page of averages;
- one French mark corrected: version 2 for the class (223.65 over 16 is 13.98, rank 4 became 1); version 1, opened from the page of the pupil, was the same word for word;
- the paper in French and in English; at A4 width the tallest of the 20 cards takes 185 mm of the 277 available, and nothing else of the page is printed. With invented cards printed to PDF: one page each, up to 30 subjects;
- the school's name stays under Zebron's header at every position, phone and computer.

Not repeated by signing in as a teacher, registrar or bursar: the rules tests and the server tests cover that they see no report card.

Found and corrected: on a phone the paper made the whole page slide sideways; now only its table does.

## 14. School home (ZEB-EDU-ARC-002, phase A)

On staging since 31 December 2026, and on zebron.org since the same day, for platform administrators only (ZEB-PLT-RN-165). The second version of the page (snapshots, image, examples; 14.5) is on staging since the same day. The first page of a school, made of blocks
that the owner and the head choose, put in order, size, name and give to roles.

### 14.1 Data

| Document | Content |
| --- | --- |
| the school: `home` | `widgets` (at most 20: `id`, `type`, `size`, `roles`, `lines`, `title`, and `text` for the blocks in `TEXT_LIMITS`) and `known`: the kinds of blocks that existed at that moment. Missing: the starting page Balanced |
| the school: `image` | File name of the image the school uploaded, in Storage under `organizations/{org}/schools/`; empty: the drawing. Written by `saveImage` |
| the school: `teacherCount`, `about` | Teachers, kept by `saveStaff` and `removeStaff`; motto, first photo and school rules (`about.rules`, `about.rulesSection`) of About our school, copied by `aboutPageAction` when that page changes and by `createSchool`. `saveHome` brings both up to date |
| `…/summaries/results_{year}_{term}` | For each closed class: average, highest, lowest, ranked, passed, and the sum of the averages in hundredths |
| `…/summaries/fees_{year}` | To receive, received, left, late, pupils, who still owe, pupils without a fee list, and when it was worked out |

### 14.2 Decisions

| Question | Answer | Why |
| --- | --- | --- |
| Can arranging give access? | No. `WIDGET_ROLES` is the most a block can be shown to; the server cuts the rest, the page checks again, and each block reads with the person's own rights | The layout is not a security setting |
| Where is the layout? | On the school, which is read when EduCore opens | No extra read |
| Average of the school | Each pupil counts once, closed classes only, "closed 5 of 18" beside it | A small class would weigh as much as a large one |
| Results summary | Written in the transaction that closes or opens a term. A term closed before gets its summary at the next closing, or when the owner or head looks | Never different from `classResults` |
| Fees summary | Worked out when somebody looks, at most once an hour, from `pupils`, `classFees` and `pupilAccounts`. Same sums as **Who owes** (a test compares) | One read per pupil and account: 1,000 pupils are about 2,000 reads |
| New blocks by Zebron | Never appear by themselves; the owner and head see **New blocks** | The page is the school's |
| A block without data | The owner and head see what to do first; for the others it is not shown | No empty frames |
| The image | The school's own (about 200 KB, made smaller on the device, kept by the browser because each file has a new name); else, from 768 px wide only, the first photo of About our school; else a drawing in the code, without any download | Data on phones |
| Who opens the image | Every member of the organization (`storage.rules`); written only by the function | Teachers may be plain members |

Each block reads only when it comes into view, and fails alone, with **Try again**.

### 14.3 Not done, and known limits

- One layout for each school, not one for each person.
- Notes are on the school's document: anyone with a role in the school could read them, also when the block is not shown to them. The page says so.
- The fees can be one hour old; the page shows the time.
- Classes are counted for the office only: a teacher's list holds their own.
- A school without its own image shows the first photo of About our school on a wide screen and the drawn school on a phone.
- A school opened before the home existed shows its number of teachers and its motto only after the first **Save** of the page.
- Not tried on staging: the registrar's sign-in, a payment made on the same day, and closing a term with the home open.

**On staging, 31 December 2026** (Collège Démo Kolaba, invented pupils):

| Who | What was checked |
| --- | --- |
| Owner | English and French, 375 px and 1,280 px, no sideways scroll. Results equal the page Averages and ranks (12.63; 13.98; 11.31; 20 of 20). Fees equal Who owes, class by class (left 4,165,000; late 2,820,000). Ready-made page, note in two languages, order, a role taken off, See the page as, Save |
| Head | Sees all blocks of the layout; changed the order and saved |
| Bursar | Sees the fees; not Pupils by level (taken off for this role), not Progress of the term; no button; the address `arrange` answers ZEDU-ACC-002 |
| Teacher | Note, My classes (their own), shortcuts and numbers; no money; `arrange` and `fees` answer ZEDU-ACC-002 |

The page opened in about 3.5 seconds in a visible browser. In a hidden browser pane it took about 20 seconds, and a second Zebron tab once held the browser's Firestore storage, so that every page stayed on loading: test with one visible tab.

### 14.4 Release order

`storage.rules`, the rules of `summaries` (zebron-pos) and the functions go before the web app; otherwise the blocks Results and Fees show an error.

### 14.5 Second version: snapshots, after the owner's pictures

- Each block is a snapshot with **View …** to the page behind it. The block Shortcuts is gone: `savedWidgets` drops it from pages saved before.
- New: Today at school (`isSchoolDay`, `nextSchoolDay`: Monday to Friday inside a term, no public holidays), Next dates (`nextDates`: terms only), Parents and pupils, Announcements, Clubs and activities, School library.
- What Zebron had not built carried the mark **Coming soon** with examples. Since 1 January 2027 these blocks show real content (sections 15 and 16) and `soon` is gone.
- **In the owner's pictures and not on the page:** attendance and programmes (Zebron holds neither; the page shows levels), and the menu entries Discipline and Reports. Clubs and communication are under **School life**.
- Size `l` is 8 of 12 columns. The first page fills whole rows for the owner and the head (a test checks it).

**Second version on staging, 31 December 2026** (Collège Démo Kolaba, invented pupils):

| Who | What was checked |
| --- | --- |
| Owner | 375 px in English and French, 1,440 px in English, no sideways scroll. **Balanced** chosen and saved over a page of the first version. Image: a file that is not a picture refused, a picture saved and still there after a reload, then removed |
| Teacher | Own class with **Enter marks**; no money, no results, no button to arrange; 375 px in both languages, 1,440 px in English |
| Bursar | Fees and money of today; no results, no progress of the term; the address `arrange` answers ZEDU-ACC-002 |

Not tried with this version: the head and the registrar (the same role table as before, covered by the server tests).

Found and corrected, and seen on staging as teacher the same day: words broke in a narrow block **The school in numbers**, and a teacher saw a gap beside it on a wide screen. The tiles now fill the width and keep at least 8.5 rem each.

## 15. School life (ZEB-EDU-ARC-002, phase B, and clubs and library of phase F)

| Record | Content | Who reads | Who writes |
| --- | --- | --- | --- |
| `calendar/{year}` | `week` (seven days from Monday), `daysOff`, `events` | Everyone with a role | owner, head, registrar |
| `announcements/{id}` | Title and text in two languages, days, `roles`, `classIds`, `parents`, `pupils`, `audience` | By `audience`; the office all | the same |
| `clubs/{id}`, `clubMembers/{club}` | The club; its pupils by ID only | Club: everyone. Members: nobody (function) | the same; members also by the person in charge |
| `library/{id}` | Title, shelf, place, copies, address or a PDF in Storage | Everyone with a role | the same |

- **`audience`** holds role names, or the class IDs when an announcement is for the teachers of some classes. The rules compare it with the reader's own roles and classes, so that a teacher cannot list what is meant for others.
- **One document for a year's calendar.** The home, the calendar and the portal read it once. Limits: 200 events, 80 days off.
- **The public holidays** are worked out in the web (`publicHolidays`, Easter by calculation). The Muslim feasts are left to the school.
- Nothing is sent: no email, SMS or push message.
- The home reads each record once per visit (`once` in `EducoreService`), and counts clubs and books with count queries.

## 16. The portals (ZEB-EDU-ARC-002, phases C and E)

### 16.1 How a family gets in

1. The office adds a record `guardians/{id}` for the pupil and makes an invitation. The code has 12 characters without look-alikes; only its hash is stored, in `portalInvitations`. 14 days, once.
2. The person signs in with any Zebron account and types the code and the pupil number at `/my-school`. Five wrong tries in an hour stop the account for an hour. The link then **waits**.
3. The office compares the account's name and address with the person and confirms. Only then does the link open.

States: invited, waiting, active, stopped.

### 16.2 Decisions

- **A family never reads Firestore.** The callable `educorePortal` checks at every call: the account, the link, the switch of the portal, the pupil (90 days after leaving), and for a pupil the age (16) and the agreement. It answers only the fields a family may have.
- **What is never in an answer:** a name of another pupil, the average of a class with fewer than 10 ranked pupils, and rank, highest and lowest unless the school shows them.
- **Report cards are shown per class and term** (`classTerms.shownToParents` holds the version), apart from publishing.
- **Pupils never get the fees.** They do get the agreement of a guardian, given in the portal or on paper.
- **Limiting and stopping** is for the owner and the head; confirming is also for the registrar.
- **Staff looking at a family's page** (`previewPortal`) is written in the audit log. "See as a parent" uses an invented child and reads no pupil.
- The portal keeps nothing on the device and asks again at every page, so an old balance is never shown as new.

### 16.3 Not done, and known limits

- Sign-in with Google (decision 5): not in Zebron yet. Email and password only.
- Attendance and timetable (phase D), reporting a concern (phase S), payment (phase G), messages to the office, notices of something new.
- Harassment: only the card "Worried about a child?" with the school's contacts, no form.
- On zebron.org the function refuses everyone but platform administrators, as the rest of EduCore.
- Before the first real pupil: the lawyer's answers, and export and deletion of a school.
- On staging since 1 January 2027. Checked there on Collège Démo Kolaba as owner, registrar, teacher, bursar, parent and pupil (the last two with the owner's own account); every role saw and could do only what its row in the table of roles allows. On zebron.org since the same day, for platform administrators only.
- Not checked: printing the invitation on paper, and a pupil's page on a real phone.

### 16.4 Release order

Rules of zebron-pos (calendar, announcements, clubs, library), then the functions `educoreAction` and `educorePortal`, then the web app.

### 16.5 Tests

`tests/unit/educore-life.test.ts` (lists and school days equal on both sides, French, what a family sees), `tests/integration/educore-portal.test.ts` (the whole way of a parent and a pupil on the emulator), `tests/rules/educore-life.rules.test.ts` in zebron-pos.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | First version, for step 1 |
| 0.2 | 2026-12-26 | Zebron platform team (written with Claude) | A school opens with its first school year; classes by level; what was checked on staging |
| 0.3 | 2026-12-26 | Zebron platform team (written with Claude) | Section 11: fees, payments and receipts (step 2) |
| 0.4 | 2026-12-26 | Zebron platform team (written with Claude) | Fees: what was checked on staging; usual names in both languages |
| 0.5 | 2026-12-26 | Zebron platform team (written with Claude) | Fees checked on staging as head and as teacher |
| 0.6 | 2026-12-26 | Zebron platform team (written with Claude) | Section 12: marks, averages, ranks and closing a term (step 3) |
| 0.7 | 2026-12-26 | Zebron platform team (written with Claude) | Marks: what was checked on staging as head |
| 0.8 | 2026-12-26 | Zebron platform team (written with Claude) | Marks: what was checked on staging as teacher |
| 0.9 | 2026-12-27 | Zebron platform team (written with Claude) | Preview on zebron.org for platform administrators only (section 7) |
| 0.10 | 2026-12-27 | Zebron platform team (written with Claude) | Section 13: remarks, comments, publishing and printing report cards (step 4); checked on staging |
| 0.11 | 2026-12-31 | Zebron platform team (written with Claude) | Section 14: the school home, arranged by each school; pupils move to the address `pupils` (in the code, not on staging) |
| 0.12 | 2026-12-31 | Zebron platform team (written with Claude) | Section 14: the school home is on staging; what was checked as owner, head, bursar and teacher |
| 0.13 | 2026-12-31 | Zebron platform team (written with Claude) | Section 14.5: the page as snapshots, image of the school, labelled examples for what is not built (in the code, not on staging yet) |
| 0.14 | 2026-12-31 | Zebron platform team (written with Claude) | Section 14.5: the second version is on staging; what was checked as owner, teacher and bursar |
| 0.15 | 2027-01-01 | Zebron platform team (written with Claude) | Sections 15 (school life) and 16 (portals); the blocks marked Coming soon are built. Not on staging yet |
| 0.16 | 2027-01-01 | Zebron platform team (written with Claude) | Sections 15 and 16: checked on staging with each role; on zebron.org for platform administrators only. An open portal or access is called **Now open** |
| 0.17 | 2027-01-02 | Zebron platform team (written with Claude) | School record: `about` also holds the published school rules; the home shows no rules or welcome written by Zebron |
