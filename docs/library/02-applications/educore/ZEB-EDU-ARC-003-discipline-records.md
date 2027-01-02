---
id: ZEB-EDU-ARC-003
title: "Zebron EduCore: discipline records (plan)"
application: Zebron EduCore
type: Architecture
version: 1.0
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2027-01-01
created: 2027-01-01
last_reviewed: 2027-01-01
next_review:
classification: Internal
language: en
---

# Zebron EduCore: discipline records (plan)

**Status:** the owner accepted all nine decisions as recommended (section 12). **Nothing is built**, and nothing will be before the lawyer has answered and a school asks for it. EduCore keeps no discipline record today, and its pages tell staff not to write about discipline.

## 1. Summary

A school can note what happened, what it decided and whether the parents were told. Few people see it, every record has an end date, and nothing is decided by the computer.

**Accepted:** its questions are added to those for the lawyer, and it is built only when the lawyer has answered **and** a school asks for it. Section 12 has the decisions.

## 2. What it is for, and what it is not

**It succeeds when:**

- a teacher reports an incident on a phone in under a minute;
- the head can say what is still waiting for a decision;
- a parent who comes to the school gets a clear answer: what, when, what was decided, by whom;
- a wrong or old record disappears, and does not follow a child for years.

| Not included | Why | Where instead |
| --- | --- | --- |
| Harassment, abuse, violence at home, or a complaint about an adult | The head or the owner could be the person concerned, and both can read discipline records | A design of its own (ZEB-EDU-ARC-002, section 9). Until then, the school's own procedure, outside Zebron |
| Health, handicap, religion, family situation | Very sensitive, and not needed to describe an incident | Not in EduCore |
| Absences and lateness | They need a register, which is not built | Attendance (ZEB-EDU-ARC-002, phase D) |
| Points, scores, "problem pupils" lists, automatic punishments | A number hides the story, and a computer must not judge a child | Never |
| Photos, films and other files | They would show minors, often several | Not in the first version |
| Discipline of staff | Another subject, with other rules | Not in EduCore |

## 3. What the law and schools' practice say

We are not lawyers. The left column says how sure we are.

| How sure | Finding | What it means for the plan |
| --- | --- | --- |
| Read in the text published by Laval University | The education law No. 98/004 of 14 April 1998, article 35, forbids physical punishment and every other form of violence in schools. Press articles say that it still happens | Zebron **never** offers it as a measure. A school that types it as its own measure is refused (section 5) |
| Articles only | Law No. 2024/017 on personal data: a minor is under 18, collect only what is necessary, a right to see, correct, erase and object, a longest time of keeping, and protection against decisions made only by a computer | Sections 4, 6 and 7 follow these ideas |
| Articles only | The lists of "sensitive" data we read name health, religion and origin. They do **not** name discipline. They do not say either that it is free | A question for the lawyer. We treat it as sensitive anyway |
| One example, from a public school, 2018–2019 | A yearly report card with boxes for absences, lateness, days of exclusion, warning and reprimand for conduct | Schools may expect this on the report card (section 8) |
| **Not found** | The official rules on the discipline council, the permitted measures and the length of an exclusion | Ask the lawyer and the pilot schools. Nothing about them is fixed in the code |

Sources: [Law 98/004](https://axl.cefan.ulaval.ca/afrique/cameroun-loi-1998.htm); [Journal du Cameroun](https://fr.journalducameroun.com/cameroun-nalova-lyonga-menace-de-sanctionner-ceux-qui-fouettent-encore-les-eleves/) and [Cameroon Tribune](https://cameroon-tribune.cm/article.html/54457/fr.html/details_2) on physical punishment; [Tech Hive Advisory](https://techhiveadvisory.africa/insights/operationalising-cameroons-data-protection-law-a-review-of-key-provisions-and-impacts) on the data law; [example of a report card](https://fr.scribd.com/document/993356710/2E), known from a search result only.

## 4. What is recorded

One record for **one pupil**. When three pupils are involved, there are three records, so the family of one never sees the others.

| Field | How it is filled in |
| --- | --- |
| Pupil, class, school year, term | Chosen; the rest follows |
| Date, and part of the day | Chosen: morning, break, afternoon, outside the school |
| What happened | One entry of the school's list (section 5) |
| In a few words | Up to 300 characters, optional. The page says: "Write only what you saw. No other pupil's name, nothing about health, religion or the family." |
| Reported by | The signed-in person, always |
| The pupil's side | Up to 300 characters. Asked before a decision; the head can write "not heard" with a reason |
| Measure, and its dates | One entry of the school's list |
| Decided by, and when | The signed-in person, always |
| Parents told | No, in person, by telephone, by letter; the date |

### 4.1 The steps

| Step | Who | What others see |
| --- | --- | --- |
| **Reported** | Any teacher of the class, or the office | The head sees "1 to look at". The parents see nothing |
| **Decided: a measure** | Head, or a discipline officer within their limit (section 6) | It is in the pupil's history |
| **Decided: no measure** | The same | It leaves the history at once and is deleted after 30 days |
| **Corrected** | Head | The old text stays visible to owner and head until the record is deleted, with the reason |
| **Cancelled** | Head, with a reason | It leaves the history and is deleted after 30 days |

A report is not proof. Until a decision, it is written nowhere except in the list of the people who decide, and it is never counted.

## 5. Each school's own lists

The owner and head change both lists under **Settings → Discipline**. The starting lists are our proposal, to be tested with schools.

- **What happened:** repeated disturbance of lessons, work not done repeatedly, telephone use against the rules, uniform, insult, fight, damage, cheating, leaving without permission, other.
- **Measures:** talk with the pupil, talk with the parents, extra school work, useful work at the school, written warning, reprimand, temporary exclusion (with dates), sent to the discipline council.

**Rules for the lists**

- Every entry has a name in French and English, and a level: **light** or **serious**. The level decides who may decide (section 6) and how long it is kept (section 7).
- A measure whose name contains a word for physical punishment is refused, with the reason. This is a reminder, not a guarantee: no list of words is complete.
- Leaving the school for good stays what it is today: the registrar marks the pupil as left, with a reason from the short list. EduCore does not write "expelled" on a pupil who moves to another school.

## 6. Who may do what

A school may have a person in charge of discipline. That is **a right the head gives to a person**, not a sixth role: EduCore keeps its five roles.

| | Owner | Head | Discipline officer | Teacher | Registrar, bursar | Parent, pupil |
| --- | --- | --- | --- | --- | --- | --- |
| Report an incident | ✔ | ✔ | ✔ | pupils of their classes | ✔ | – |
| See what is waiting | ✔ | ✔ | ✔ | own reports: waiting or dealt with | own reports | – |
| See a pupil's history | ✔ | ✔ | ✔, if the head gave all classes; otherwise their classes | – | – | only what the school shows (section 8) |
| Decide a light measure | – | ✔ | ✔ | – | – | – |
| Decide a serious measure | – | ✔ | – | – | – | – |
| Correct, cancel, show to parents | – | ✔ | – | – | – | – |
| Change the lists | ✔ | ✔ | – | – | – | – |

- The owner reads but does not decide: the decision belongs to the person who runs the school. An owner who is also the head has both roles.
- A teacher sees that their report was dealt with, not the measure. The head tells them what they need to know.
- Nobody decides on their own child. Zebron cannot know this; the page reminds the head.
- **Function off at first.** The owner switches it on for the school, after reading a page with these rules.

## 7. How long it is kept

A proposal. **The lawyer decides the real periods.**

| Record | Deleted |
| --- | --- |
| No measure, or cancelled | After 30 days |
| Light | At the end of the school year |
| Serious | At the end of the **next** school year |
| Pupil who left | 90 days after leaving, or earlier by the rules above |

- Zebron deletes by itself. The head sees what will go 14 days before, and can keep a record for a complaint or a legal case, with a reason, for 6 months at a time.
- A family may ask to see, correct or delete a record. The head prints all records of one pupil on one page, which never names another pupil.
- Deleted records stay in Zebron's backups until those expire. The text for families must say so.

## 8. Parents and report card

| Way | What they get | When built |
| --- | --- | --- |
| **Letter to print**, French or English | What, when, the measure, the appointment, the school's signature. Written by the school, prepared by Zebron | First version |
| **Parent portal** | Only records the head has pressed **Show to parents** for, one by one. Never the reporter's name. The telephone shows "New message from the school", nothing more | Later |
| **Student portal** | The same as the parents, if the school wants it | Later |
| **Report card** | At most one line, **Conduct**, with words the head chooses (for example Good, Fair, To improve). **Never an incident or a number of incidents.** Warnings or days of exclusion only if a pilot school shows that it must print them | Later |

- Conduct never changes an average or a rank by itself. If a school gives a **mark** for conduct, that is a subject with a coefficient, and EduCore can do it today.
- A published report card never changes, so a cancelled record could stay on paper. That is one more reason to print no incident.
- Separated parents: the rights of each link to the child apply (ZEB-EDU-ARC-002, section 7.3).

## 9. How it is built

It follows EduCore's design (ZEB-EDU-ARC-001): browsers read, only `educoreAction` writes.

| Record, in `tenants/{org}/schools/{school}` | Holds | Who reads it |
| --- | --- | --- |
| `incidents/{id}` | The fields of section 4, the state, `deleteOn` | Owner, head, discipline officer for their classes |
| `incidentReports/{id}` | For the reporter only: pupil, date, "waiting" or "dealt with" | The reporter |
| School: `discipline` | On or off, and the two lists | Everyone with a role |
| `staff/{uid}`: `discipline` | All classes, or named classes | As today |

| Subject | Choice |
| --- | --- |
| New operations | `reportIncident`, `decideIncident`, `correctIncident`, `cancelIncident`, `showIncident`, `saveDiscipline`. The server checks the right each time |
| The pupil's record | **Nothing is added to it**, not even a count: teachers, registrar and bursar read it |
| Access rules | Two short rules in the business database. **Nothing in the main database**, whose rules are near their limit |
| Deletion | One task a day reads only the records whose `deleteOn` has passed |
| Audit log | "A discipline record was decided", with the record's number. Never the pupil, the incident or the measure |
| Help assistant, search, home page | Never fed with incidents. The home shows the head "2 to look at", without names |
| Export and deletion of a school | Includes both records, from the first day |
| Zebron's support | No page to open them. The few people who run the database technically could, and the text for schools must say so |
| Cost | The list of what waits is read only when it is opened, 20 lines at a time. Small: a few reads for each visit |
| Bad connection | The report stays on the page and can be sent again; sent twice, it is saved once. It is **not** kept on a shared telephone |

## 10. The steps

| Step | What the school gets | Needs first | Size |
| --- | --- | --- | --- |
| **0. Ask** | Lawyer's answers; 3 schools show how they do it on paper, without real names | The owner | Waiting time |
| **1. Record and decide** | Report, decide, history, lists, letter to print, automatic deletion | Step 0, a school that asks for it, and export and deletion of a school | Medium: like fees |
| **2. Parents** | Show to parents in the portal | Step 1 used for one term; the parent portal open to real families | Small |
| **3. Report card** | The line Conduct | Step 1; a real report card of the pilot school | Small |

As for every part of EduCore, putting a step on staging and on zebron.org is asked each time. Until the lawyer has answered, only invented pupils are used.

**Done when:** it is tested, checked on staging as every role, in French and English and at 375 px, with manual, help articles and training guides for the head, the discipline officer and the teacher.

**What the tests must prove**

- A teacher, registrar or bursar never receives an incident, also with a guessed address; nor does another school or organization.
- A discipline officer loses access at the next click when the head takes the right away, and cannot decide a serious measure.
- "No measure" and cancelled records leave the history at once, and every record is deleted on its day.
- The letter and the page for a family never show another pupil or the reporter.
- Two people deciding at the same moment: one decision, and the second person is told.

## 11. Risks

| Risk | What we do |
| --- | --- |
| A child is marked for years | End dates, no scores, nothing on the pupil's record |
| A false or angry report | It counts for nothing before a decision; the pupil is heard; "no measure" is as easy to press as a measure |
| Staff write about health or other pupils | Short text, a reminder at the field, the head corrects. It cannot be fully prevented |
| An abuse case is written here as "discipline" | The first line of the form says: "Is a child in danger, or is an adult concerned? Do not write it here", and names the person chosen by the school |
| A school uses it to threaten families over fees | The bursar sees nothing of it, and fees are not on the page |
| Work nobody asked for | Step 1 only when a school asks |

## 12. Decisions of the owner

**All nine accepted as recommended ("Yes to all").**

| # | Question | Accepted |
| --- | --- | --- |
| 1 | Should EduCore have discipline records at all? | **Yes, later.** Schools already keep them on paper, and the example report card shows them |
| 2 | When do we build? | **After the lawyer's answers, and when a school asks.** Until then the school keeps paper |
| 3 | Add questions 11 to 14 to the letter for the lawyer? | **Yes.** They are written in ZEB-EDU-COM-001; you send them with the others |
| 4 | Who decides? | **The head.** A discipline officer only for light measures |
| 5 | Do teachers see a pupil's history? | **No.** They report, and see that it was dealt with |
| 6 | How long is it kept? | **Light: this school year. Serious: until the end of the next one** |
| 7 | What do parents see? | **A printed letter first.** In the portal only what the head shows |
| 8 | The report card? | **At most one line, Conduct.** Never incidents |
| 9 | Scores or automatic punishments? | **Never** |

## 13. Related documents

- ZEB-EDU-STR-001: plan of EduCore
- ZEB-EDU-ARC-001: design of what is built
- ZEB-EDU-ARC-002: school home and portals; reporting a concern (section 9). Its line "records about a pupil's conduct are not planned" was changed with decision 1
- ZEB-EDU-COM-001: questions for the lawyer

**Documentation:** no knowledge article, manual or training guide changes with this plan, because nothing changes for users.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2027-01-01 | Zebron platform team (written with Claude) | First draft, on the owner's word ("write a plan") |
| 1.0 | 2027-01-01 | Zebron platform team (written with Claude) | The owner accepted all nine decisions ("Yes to all"). Nothing built |
