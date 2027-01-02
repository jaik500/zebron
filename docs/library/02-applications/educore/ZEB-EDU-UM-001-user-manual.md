---
id: ZEB-EDU-UM-001
title: "Zebron EduCore: User manual"
application: Zebron EduCore
type: User manual
version: 0.19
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

# Zebron EduCore: User manual

> **Not offered to any school yet.** EduCore runs on staging and, on zebron.org, as a preview for
> Zebron's platform administrators only, with invented pupils. This manual becomes Public when the owner releases it.

## 1. Who this manual is for

People who run a school in Zebron EduCore. French: `ZEB-EDU-UM-001-user-manual.fr.md`.

| Role | What you can do | Read |
| --- | --- | --- |
| **School owner** | Everything, and give every role | All |
| **Head** | Settings, classes, pupils; give the roles registrar and teacher; marks, averages, closing a term and report cards; see the fees | All |
| **Registrar** | Add, import, move and change pupils; invite and confirm parents; write announcements, calendar, clubs and library | Chapters 5, 6, 11, 12 and 13 |
| **Bursar** | Set the fees, record payments, give receipts; see the pupils and their parents' contacts | Chapters 5, 8, 11 and 12 |
| **Teacher** | See the pupils of your own classes; enter the marks of your subjects | Chapters 5, 9, 11 and 12 |
| **Parent, pupil** | Read one child's page at /my-school. No role in the school | Chapter 13 |

A role in EduCore is separate from the role in the organization. An
administrator of the organization without a role in the school sees no pupil.
Only the owner of the organization is always owner of every school.

## 2. Open a school

1. An owner or administrator requests EduCore: **Contract & Billing → Applications**. Zebron approves it.
2. The **owner of the organization** opens **Zebron EduCore** and fills in **Open your school**: name, town, main language, and the start of the pupil numbers (CDK gives CDK-0001).
3. Press **Open the school**.

![The form Open your school: name, town, main language and start of the pupil numbers](/images/guide/educore/open-school.en.png)

The school starts with a school year of three terms, six subjects and marks out
of 20. All of it can be changed.

**Another school:** **Settings → School → Add another school** (owner of the
organization, 10 at most). Choose the school at the top right.

The band with the school's name, the school year and your role stays at the top while you scroll.

**Practise first in the demo** (staging only). In **Administration → Demo**, an owner or administrator
presses **Switch on**, then **Zebron EduCore**. "Example College (Demo)" is invented: two classes, 20 pupils
with plant names, fees, about 30 payments, a closed first term, and a second term that has begun.

| You try | Where |
| --- | --- |
| Record a payment, and print the receipt (it says DEMO-…) | **Fees → Who owes → Late** |
| Enter marks of the second term | **Marks** |
| Publish the report cards of Form 5 A. Those of Form 1 A are already published | **Marks → Report cards** |
| See what a parent sees | **Settings → Portals → See as a parent** |
| Confirm a parent who waits | **Pupils → Links to confirm** |

Everyone who may open the demo has a role there by itself: managers and administrators are head, bursar
and registrar; staff are the teacher of Form 1 A. **Start again** puts everything back. Never type a real
pupil there.

## 3. Settings

| Page | What you change |
| --- | --- |
| **School** | Name, town, main language, start of the pupil numbers |
| **Years and terms** | Years, their 1 to 6 terms, and the current year |
| **Subjects** | Names in French and English, usual coefficient, **Still taught** |
| **Marking scale** | Numbers or letters, highest mark, pass mark, the letter and word of each range. Below it, **Marks of a term**: what teachers enter, and how much each counts (chapter 9) |
| **People** | Roles, and the classes and subjects of each teacher (chapter 7) |
| **Portals** | Whether parents and pupils may read their page, and what it shows (chapter 13) |

**Mission, vision and rules of the school:** press **About our school**, in the
row of tabs or under **Settings → School**. The page belongs to the
organization: its owner, its administrators and the people they name write it,
and all staff read it. How to write it: ZEB-PLT-UM-001, chapter 5.

**A new school year:** press **New school year**, check the dates, **Save**. Add
its classes under **Classes** (choose the new year). Then press **Make it the
current year** twice. Pupils stay in their old class until you move them one by
one; moving a whole class is not built yet.

## 4. Classes

The levels are in school order. A level with several classes opens a list of them:
**Form 5** shows 5A, 5B and 5C. A level with one class opens it directly. Zebron
reads the level from the name, so write **Form 5 A**, **6e B** or **Tle C**.

![The page Classes: 6e A, 5e B, and Form 5 open with its classes 5A, 5B and 5C](/images/guide/educore/class-levels.en.png)

1. **Classes**: write the name and press **Add**.
2. Tick the subjects taught in the class and give each its **coefficient**.
3. Press **Save**.

![The class 6e A: its subjects ticked, each with its coefficient, and the teacher's name under Mathematics](/images/guide/educore/class-subjects.en.png)

**Delete the class** (press twice) works only when no pupil has ever been in it.

## 5. Pupils

**Find:** choose a class, **All classes** or **Pupils who left**, and type the
start of a name or number. A teacher sees only their own classes, and only the
name and number of each pupil.

![The page Pupils: class, search, Add a pupil, Import a list, and the pupils with their number and class](/images/guide/educore/pupils-list.en.png)

**Add:** **Add a pupil**. Only the name and class are required. Left empty, the
number is the next one of the school.

**Change:** open the pupil, correct, **Save**.

**Move to another class:** open the pupil, choose the class, **Move**. The
history keeps both classes with their dates.

**The pupil leaves the school:** last day, reason, **Mark as left**. Nothing is
erased. To undo it, open the pupil in **Pupils who left** and press **Bring back**.

EduCore keeps few personal details: name, number, date of birth, sex, one parent
and their telephone. Never write about health or discipline.

## 6. Import a list

1. **Pupils → Import a list → Download the template.**
2. One line per pupil: Name, First name, Class, Number, Date of birth, Sex, Parent, Parent's telephone. Only the name is required.
3. Save as CSV (UTF-8) and choose the file.
4. Read the check. Nothing is saved yet. Lines with a problem are left out. Lines to look at are imported unless you take them out of the file.
5. **Import.**

![The page Import a list after choosing a file: 40 pupils are ready to import, and nothing is saved yet](/images/guide/educore/import-check.en.png)

At most 1,000 pupils in a file. After a lost connection, press **Import** again:
nobody is added twice. Choosing the same file a second time, however, adds the
pupils again.

## 7. People and roles

1. The person must be an active member of the organization (**Organization Management**).
2. **Settings → People → Add a person**, tick the roles.
3. For a teacher, tick the classes and subjects. No subject ticked means the whole class.
4. **Save.**

![The role Teacher ticked, then the class 6e A and the subject Mathematics](/images/guide/educore/teacher-classes.en.png)

Only an owner gives or takes away the roles owner, head and bursar. When
somebody leaves, press **Take away every role** twice: their role would work
again if they came back.

## 8. Fees

For the owner and the bursar. The head sees everything here and changes nothing.
Registrars and teachers see no money.

**Write the fees of a class**

1. **Fees → Fee lists**, press the class.
2. One line for each part the parents pay: what for, the amount, and the last day to pay. Usual names (Registration, First instalment) are proposed and shown in both languages. **Add a line** for the next one.
3. Under **Also for these classes**, tick those that pay the same. Their own list is replaced.
4. **Save.**

Changing a fee list changes at once what every pupil of the class owes. What they paid stays.

**Record a payment**

1. **Fees → Who owes**, choose the class, press the pupil. Or open the pupil and press **Fees and payments**.
2. Write the amount received and how it was paid. For mobile money or the bank, add the transaction or slip number.
3. Press **Record and make the receipt**, then **Print**.

![A pupil’s fees: 80,000 FCFA left, each part with its last day, and the form Record a payment](/images/guide/educore/fees-pupil.en.png)

![Receipt CDK-R00001: the pupil, the class, how it was paid, 30,000 FCFA received and 80,000 FCFA left to pay](/images/guide/educore/fees-receipt.en.png)

Zebron does not take the payment: record only money the school has received. The
receipt carries the day it is recorded. More than what is left to pay is refused.

**A mistake:** open the receipt, **Cancel this payment**, write why. The receipt
stays, marked as cancelled, and the pupil owes the money again. Then record the
right payment. This cannot be undone.

**Who still owes:** **Fees → Who owes**. Choose **Still owe** or **Late**. A pupil
is late the day after the date of an instalment that is not fully paid.

![The page Who owes for 6e A: the totals paid, left and late, then each pupil with what is left to pay](/images/guide/educore/fees-owing.en.png)

**The money of the day:** **Fees → Payments of a day**. The total is the receipts
given that day less those cancelled that day, by way of paying. Compare the cash
with the cash box every evening.

![The money of the day, 215,000 FCFA, by way of paying, then the receipts; a cancelled one is marked](/images/guide/educore/fees-day.en.png)

**A discount:** on the pupil's fees, **Give a discount**: the amount for the whole
year and why. It comes off the last instalments. Write 0 to take it away.

A pupil who **changes class** owes the fees of the new class. A pupil who **left**
is no longer under **Who owes**: open them under **Pupils → Pupils who left**.

## 9. Marks

Teachers enter the marks of the subjects they teach. The owner and the head can
enter any mark, and see the averages and ranks. Registrars and bursars see no marks.

**Before the first marks** (owner or head): **Settings → Marking scale**.

1. Check the highest mark and the pass mark. The highest mark cannot change once a mark is entered in the school year.
2. Under **Marks of a term**, write what teachers enter and how much each counts: Tests 30 and Exam 70, or Sequence 1 and Sequence 2 that count 1 each. **Save.**

**Enter marks** (teacher)

1. **Marks**: choose the class, the term and the subject.
2. Type the marks. 12,5 and 12.5 are the same. The Enter key goes to the next pupil.
3. Press **Save**. Only what you changed is saved, so a colleague can work at the same time.

| What you do | What it means |
| --- | --- |
| Leave it empty | The mark is still missing. The pupil has no average in this subject yet |
| Type 0 | A zero. It counts |
| Press **Abs.** | Absent with a good reason. It does not count |

![The page Marks for 6e A in Mathematics: each pupil with a field for Tests and one for Exam, the button Abs., the average, and Save at the bottom](/images/guide/educore/marks-enter.en.png)

**Averages and ranks** (owner or head): **Marks → Averages and ranks** shows the
class average, the highest and lowest, how many reached the pass mark, the marks
still missing by subject, then each pupil by rank. Press a pupil to see the subjects.
"Not final" means that marks are missing. Two equal averages share a rank, and the
next rank is skipped: 1, 2, 2, 4.

![Averages and ranks of 6e A: the class average 12.61, one mark still missing in Sport, then the first pupil with the average and rank of each subject](/images/guide/educore/marks-results.en.png)

How it is worked out: the average of a subject uses what you set under **Marks of a
term**; the general average uses the coefficients of the class. Both have two decimals.

**Close the term** (owner or head), when every mark is in: same page, **Close the
term**. The results are final and nobody can change a mark. If marks are missing, tick
**Close although marks are missing**: they do not count.

![The end of the page: the last pupils by rank, the box Close although marks are missing, and the button Close the term](/images/guide/educore/marks-close.en.png)

**Correct a mark after closing:** write why, press **Open the term again**, correct the
mark, and close the term again.

**A pupil who changes class** in the middle of a term does not take their marks along:
the head enters in the new class what should count.

## 10. Report cards

Only the owner and the head see report cards.

**Remarks** (teacher, before the term is closed): in **Marks**, tick **Show the remarks for
the report cards** and write up to 60 characters for each pupil. **Save.** Without a remark, the
card shows the word of the marking scale, for example "Good".

**Make the report cards** (owner or head)

1. Close the term for the class (chapter 9).
2. **Marks → Report cards**: write a comment beside each pupil if you wish, and **Save**.
3. **Preview**: read a few cards. "Preview, not published" is on the paper; do not hand it out.
4. **Publish**. The page says the version, the day and who published.
5. **Print the class**: choose French or English, then **Print**. One A4 page for each pupil. **Save as PDF** in the print window keeps a file.

![The page Report cards for 6e A: the version already published, the buttons Preview, Publish and Print the class, then a comment beside each pupil](/images/guide/educore/cards-comments.en.png)

![A report card on paper: marks, averages, coefficients, points and ranks of each subject, then the general average](/images/guide/educore/cards-paper.en.png)

**Correct a mark after publishing.** A published report card never changes. Open the term
again, correct, close, then **Publish** once more: the whole class gets version 2, and its foot
says which version it replaces. Print it and hand it out again. The comments are kept.

**One pupil:** the pupil's page lists every report card, also earlier versions, under
**Report cards**. Press one to print it alone.

## 11. Home of the school

**Home** is the first page. Each school decides what is on it, so two schools can have different pages, and each role sees its own blocks.

![The home of a demo school on a phone: a drawn school with its name, the welcome and motto, and Today at school](/images/guide/educore/home-school.en.png)

| Block | Who can see it at most |
| --- | --- |
| Welcome to the school (image, name, motto, your words), Today at school, The school in numbers, Parents and pupils, Announcements, Next dates, Clubs and activities, Discipline and conduct, School library, Note of the school | Everyone with a role |
| My classes | Teachers |
| Progress of the term, Results of the term | Owner, head |
| Money of today, Fees of the school year | Owner, head, bursar |
| Pupils by level | Owner, head, bursar, registrar |

**Announcements, next dates, clubs and library** show what is entered under **School life** (chapter 12). **Parents and pupils** says whether the two portals are open (chapter 13). When a portal is open, its card can be pressed: the owner and the head see what a family sees, with an invented child; the registrar gets to the links to confirm. When it is switched off, **Settings** on the card opens its settings (owner, head).

**The image of the school** (owner, head): on **Arrange this page**, press **Choose a picture** under **Image of the school**. It is made smaller on your device and saved at once, for everyone. A wide photo of the building or the gate is best. **Do not use a photo that shows pupils.** Without an image, Zebron shows a drawn school with the name of yours. **Remove** brings the drawing back.

**Arrange the page** (owner, head)

![Arrange this page: Image of the school with Choose a picture, three ready-made pages, then the blocks with arrows for the order and a cross to take one off](/images/guide/educore/home-arrange.en.png)

1. Press **Arrange this page**.
2. To begin again, choose **Balanced**, **Fees first** or **Results first**.
3. Under **Blocks you can add**, press **Add**. Take one away with the cross. The page holds 20 blocks at most.
4. Change the order with the arrows, or drag on a computer.
5. Press the name of a block to change its title, its size, its number of lines and **Who sees it**.
6. Under **See the page as**, choose a role and look. The numbers are those you see yourself.
7. Press **Save**. Everyone has the new page the next time they open EduCore.

A block never shows anybody more than their role allows. You can show it to fewer roles, not to more.

**Note of the school** is your own text, for example "Before closing the term: 1. all marks, 2. remarks, 3. tell the head". **Never write about a pupil in it.**

**Your own words.** Open a block on the page Arrange to write the welcome or a word about the hours (Today at school). Without a welcome of your own, the block shows only the name and the motto. The hours of each day are set in the calendar (chapter 12).

**The school rules** on **Discipline and conduct** come from the page **About our school**, section **School rules**: what is published there shows here, in the same order, the first five lines at once. **View all rules** opens that section. To write or change them (owner or administrator of the organization, and the people they name as editors):

1. While there are no rules, press **Open** on the block. Later: **About our school → Edit → School rules**.
2. Write one rule on each line. To change the order, move the lines; to take a rule away, delete its line. **Start from an example** puts four short rules in the box, in English and French: change them as you like.
3. Press **Publish**. **Save as draft** does not change the home page.

A head who is not an administrator of the organization asks to be named under **Who may edit this page**. Parents and pupils do not see the rules in their portal.

![The block Discipline and conduct on a phone, with the school's own rules and View all rules](/images/guide/educore/home-rules.en.png)

![Writing the school rules: one on each line, with Start from an example](/images/guide/educore/rules-write.en.png)

**View …** at the top right of a block opens the page with all the details.

![The home of a demo school on a phone: No school today: New Year’s Day with the next school day, the school in numbers, and the two portals marked Now open](/images/guide/educore/home-snapshots.en.png)

![The home of a teacher on a phone: My classes with Enter marks, the announcements and the next dates](/images/guide/educore/home-teacher.en.png)

**What the numbers mean**

- **Results of the term** counts only classes that have closed the term, and says how many. Each pupil counts once in the average of the school.
- **Fees of the school year** gives the same sums as **Who owes**, for all classes. It is worked out at most once an hour and shows the time.
- **Progress of the term** says for each class: term still open, closed, or report cards published. Press a class to open it.
- **Today at school** follows the hours and days off of the calendar. Until they are entered, it counts Monday to Friday inside a term.
- **Next dates** shows terms, days off and events.
- **Fees of the school year**: the percentage is what is paid of all that is to be received.
- The motto and the school rules come from **About our school**.

When Zebron makes a new block, the owner and the head see **New blocks** beside the button. It is not on your page until you add it.

## 12. School life

Four pages: **Announcements**, **Calendar**, **Clubs** and **Library**. Everyone with a role reads them; the owner, the head and the registrar write them.

**Announcements.** Press **New announcement**. One language is enough. Give the days it is shown, who reads it (roles, parents, pupils) and, if it is not for the whole school, the classes. Press **Publish**. It disappears by itself after the last day. Zebron sends no message. **Never write the name of a pupil.**

**Calendar.** Tick the days the school is open, give the hours and press **Save the hours**. **Add the public holidays** adds those of Cameroon with a date known in advance; add the Muslim feasts with **New day off** when their day is announced. **New event** takes a name, a day or several, an hour, a place and a kind. Untick **Parents and pupils see it too** for the staff only. An event on a day without school gives a warning, and can be saved.

![School life, Calendar: New event, New day off and Add the public holidays, then the dates of the school year in order](/images/guide/educore/life-calendar.en.png)

**Clubs.** Name, kind, when, place, places and the person in charge. Under **Pupils of the club**, type a pupil number to add a pupil. The person in charge can do it too. A pupil who leaves the school leaves the clubs.

**Library.** A title, its shelf, author, where it stands, copies, an internet address or a PDF of at most 5 MB. Put only what your school may share. Lending is not recorded.

## 13. Parents and pupils: the portals

A parent reads the report cards, fees, receipts, announcements, dates, clubs and library of their own child at **/my-school**. A pupil from 16 years reads the same without the fees. They change nothing.

**Open a portal** (owner, head): **Settings → Portals**. Write how families reach the school (required), how fees are paid, and whom to speak to when worried about a child. Choose whether the rank and the highest and lowest average are shown; both are off at first. Tick the portal and press **Save**. **See as a parent** shows the page with an invented child.

**Invite a parent** (owner, head, registrar)

1. On the pupil's page, under **Family portal**: **Add a parent or guardian**. Four at most.
2. **Make the invitation**, then **Print**. The code is shown only once and works once, for 14 days.
3. Give the paper **in person**, after checking who the parent is.
4. The parent signs in at **/my-school** and types the code and the pupil number.
5. **Pupils → Links to confirm**: compare the name and the email address, tick, and press **Confirm**. Before this the parent sees nothing.

![The paper invitation: three numbered steps, the code, the pupil number, and the day until which it works](/images/guide/educore/portal-invitation.en.png)

**Report cards** appear after **Show to parents** under **Marks → Report cards** (owner, head). After a new version, press it again. The average of the class appears only from 10 ranked pupils.

**The account of a pupil:** switch the student portal on, then **Give the pupil an account** on the page of a pupil from 16 years. A parent or guardian agrees in the parent portal, or on a signed paper that the office ticks. When the agreement is taken back, the account closes at once.

**Limit or end an access** (owner, head): untick **Report cards** or **Fees** for one parent, or press **Stop access**. Ask for the decision of a court before you limit a parent. After a pupil has left, the family can read for 90 days.

![My school on a phone: the child, a late payment and a new report card, whether there is school today, the last average and what is left to pay](/images/guide/educore/portal-home.en.png)

**What the parent sees** (owner, head), on the pupil's page, is written in the audit log each time.

**In the demo** no invitation can be made: "This is the demo: nothing is sent from here. Open your own
organization to do this. (ZPLT-DEM-001)"

![A pupil of the demo school: what is left to pay, what is late, and the three parts of the fees](/images/guide/demo/school-fees.en.png)

## 14. When something goes wrong

Every message ends with an error ID, for example (ZEDU-PUP-002). Do what the
message says. If it does not help, write to support with the ID, the page and
the time. Do not send names or pictures of pupils.

## 15. Not there yet

Reminders to parents, signing in with Google, paying online, messages between parents and the school, a form to report
harassment, absences and conduct on report cards, the average of the year, attendance, the timetable, lending of books, moving a whole class,
working without a connection, and exporting or deleting the school's data
yourself.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | First version, for step 1 (staging only) |
| 0.2 | 2026-12-26 | Zebron platform team (written with Claude) | Pictures from staging; classes shown by level (chapter 4) |
| 0.3 | 2026-12-26 | Zebron platform team (written with Claude) | Chapter 8: fees, payments and receipts (staging only) |
| 0.4 | 2026-12-26 | Zebron platform team (written with Claude) | Chapter 8: pictures from staging |
| 0.5 | 2026-12-26 | Zebron platform team (written with Claude) | Chapter 9: marks, averages, ranks and closing a term (staging only) |
| 0.6 | 2026-12-26 | Zebron platform team (written with Claude) | Chapter 9: pictures from staging |
| 0.7 | 2026-12-27 | Zebron platform team (written with Claude) | Chapter 10: report cards; the school's name stays at the top; pictures from staging |
| 0.8 | 2026-12-27 | Zebron platform team (written with Claude) | Chapter 3: the page About our school, with mission, vision, team and rules (staging only) |
| 0.9 | 2026-12-27 | Zebron platform team (written with Claude) | Chapter 3: the page About our school is on zebron.org for every organization (ZEB-PLT-RN-149) |
| 0.10 | 2026-12-31 | Zebron platform team (written with Claude) | Chapter 11: the home of the school and how to arrange it (not on staging yet; no pictures yet) |
| 0.11 | 2026-12-31 | Zebron platform team (written with Claude) | Chapter 11: on staging, with pictures; the picture of the pupils' list taken again (the menu starts with Home) |
| 0.12 | 2026-12-31 | Zebron platform team (written with Claude) | Chapter 11: snapshots with a link instead of shortcuts, image of the school, new blocks, Coming soon. New pictures to be taken on staging |
| 0.13 | 2026-12-31 | Zebron platform team (written with Claude) | Chapter 11: the new page is on staging; four pictures |
| 0.14 | 2027-01-01 | Zebron platform team (written with Claude) | Chapters 12 (school life) and 13 (parent and student portals); chapter 11 without "Coming soon". Not on staging yet; pictures follow |
| 0.15 | 2027-01-01 | Zebron platform team (written with Claude) | Chapters 11 to 13: checked on staging with each role; pictures of the home, the teacher’s home, the calendar, the invitation and My school |
| 0.16 | 2027-01-01 | Zebron platform team (written with Claude) | Chapter 11: the card of an open portal on the home can be pressed |
| 0.17 | 2027-01-02 | Zebron platform team (written with Claude) | Chapters 2 and 13: practising in the demo (staging only) |
| 0.18 | 2027-01-02 | Zebron platform team (written with Claude) | Chapter 13: the message as on screen; picture of the demo school |
| 0.19 | 2027-01-02 | Zebron platform team (written with Claude) | Chapter 11: the rules on the home come from About our school; no welcome or rules written by Zebron; two pictures |
