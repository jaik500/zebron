---
id: ZEB-EDU-UM-001
title: "Zebron EduCore: User manual"
application: Zebron EduCore
type: User manual
version: 0.4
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

> **Staging only, with invented pupils.** EduCore is not on zebron.org and is
> not offered to any school. This manual becomes Public when the owner releases it.

## 1. Who this manual is for

People who run a school in Zebron EduCore. French: `ZEB-EDU-UM-001-user-manual.fr.md`.

| Role | What you can do | Read |
| --- | --- | --- |
| **School owner** | Everything, and give every role | All |
| **Head** | Settings, classes, pupils; give the roles registrar and teacher; see the fees | All |
| **Registrar** | Add, import, move and change pupils | Chapters 5 and 6 |
| **Bursar** | Set the fees, record payments, give receipts; see the pupils and their parents' contacts | Chapters 5 and 8 |
| **Teacher** | See the pupils of your own classes | Chapter 5 |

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

## 3. Settings

| Page | What you change |
| --- | --- |
| **School** | Name, town, main language, start of the pupil numbers |
| **Years and terms** | Years, their 1 to 6 terms, and the current year |
| **Subjects** | Names in French and English, usual coefficient, **Still taught** |
| **Marking scale** | Numbers or letters, highest mark, pass mark, the letter and word of each range. Marks come later and will use it |
| **People** | Roles, and the classes and subjects of each teacher (chapter 7) |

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

## 9. When something goes wrong

Every message ends with an error ID, for example (ZEDU-PUP-002). Do what the
message says. If it does not help, write to support with the ID, the page and
the time. Do not send names or pictures of pupils.

## 10. Not there yet

The money of the whole school on one page, reminders to parents, marks, report cards, attendance, a page for parents, moving a whole class,
working without a connection, and exporting or deleting the school's data
yourself.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | First version, for step 1 (staging only) |
| 0.2 | 2026-12-26 | Zebron platform team (written with Claude) | Pictures from staging; classes shown by level (chapter 4) |
| 0.3 | 2026-12-26 | Zebron platform team (written with Claude) | Chapter 8: fees, payments and receipts (staging only) |
| 0.4 | 2026-12-26 | Zebron platform team (written with Claude) | Chapter 8: pictures from staging |
