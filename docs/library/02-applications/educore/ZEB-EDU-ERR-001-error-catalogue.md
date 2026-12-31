---
id: ZEB-EDU-ERR-001
title: "Zebron EduCore: Error catalogue"
application: Zebron EduCore
type: Error catalogue
version: 0.7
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

# Zebron EduCore: Error catalogue

**On staging, and on zebron.org for Zebron's platform administrators only.** Every message of EduCore ends with its error ID, for example
"(ZEDU-PUP-002)". Messages are in English or French; the ID is the same.

Escalate to a developer when "Must never happen" did happen, or when the steps do
not help. Send the error ID, the time, the organization, the page, the device
and the browser. **Never the name or a picture of a pupil:** give the pupil's
number.

## Index

| Error ID | Problem | Severity |
| --- | --- | --- |
| ZEDU-ACC-001 | The application is not switched on | Medium |
| ZEDU-ACC-002 | No role, or the role does not allow this | Low |
| ZEDU-ACC-003 | Not an active member | Low |
| ZEDU-ACC-004 | Only an owner gives this role | Low |
| ZEDU-ACC-005 | On zebron.org, a preview for Zebron's administrators only | Low |
| ZEDU-SET-001 | Something is missing or wrong in a settings form | Low |
| ZEDU-SET-002 | No longer exists | Low |
| ZEDU-SET-003 | A limit is reached | Low |
| ZEDU-SET-004 | The name is already used | Low |
| ZEDU-SET-005 | The class was used | Low |
| ZEDU-SET-006 | A removed term has marks | Low |
| ZEDU-SET-007 | The highest mark cannot change now | Low |
| ZEDU-HOM-001 | Something is wrong on the page Arrange this page | Low |
| ZEDU-HOM-002 | The image of the school could not be saved | Low |
| ZEDU-PUP-001 | Something is wrong in the pupil form | Low |
| ZEDU-PUP-002 | The number is used | Low |
| ZEDU-PUP-003 | Already left | Low |
| ZEDU-PUP-004 | The class is full | Low |
| ZEDU-PUP-005 | A pupil with this name exists (warning) | Low |
| ZEDU-IMP-001 | The file has too many lines, or none | Low |
| ZEDU-FEE-001 | Something is wrong in a fee form | Low |
| ZEDU-FEE-002 | The class has no fee list | Low |
| ZEDU-FEE-003 | More than what is left | Low |
| ZEDU-FEE-004 | Already cancelled | Low |
| ZEDU-FEE-005 | The discount is too large | Low |
| ZEDU-MRK-001 | Something is wrong in a mark, or a reason is missing | Low |
| ZEDU-MRK-002 | The term is closed | Low |
| ZEDU-MRK-003 | Marks are missing | Low |
| ZEDU-MRK-004 | No marks at all | Low |
| ZEDU-MRK-005 | A pupil is no longer in the class | Low |
| ZEDU-MRK-006 | The term is not closed | Low |
| ZEDU-MRK-007 | The kinds of marks changed | Low |
| ZEDU-CRD-001 | A comment cannot be saved | Low |
| ZEDU-CRD-002 | Nothing new to publish | Low |

---

## ZEDU-ACC-001: The application is not switched on

| Field | Value |
| --- | --- |
| Severity | Medium |
| Message shown | "The school application is not switched on for this organization." |
| Where | Opening EduCore, or any action |

**Possible causes:** the organization has no EduCore, or its access has ended.

**What the person can do:** Ask the owner of the organization.

**Diagnostic steps (support):** Look at `tenants/{org}.educore` in the business data home and at the entitlement `organizations/{org}/applications/educore`. On zebron.org the answer is always no: EduCore is not released.

**Resolution:** On staging, approve the application. If the entitlement is on and the tenant is not, read the log of `syncEducoreTenantOnEntitlementWrite`.

**Must never happen:** Seeing pupils of an organization without the application.

## ZEDU-ACC-002: No role, or the role does not allow this

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Your role in this school does not allow this. / You have no role in a school of this organization. Ask the owner or the head to give you one, under Settings, People." |
| Where | Everywhere |

**Possible causes:** the role in the organization is confused with the role in the school; the role was just taken away.

**What the person can do:** Ask the owner or the head.

**Diagnostic steps (support):** Read `schools/{school}/staff/{uid}`. Do not give a role yourself: the school decides.

**Resolution:** The owner or head gives the role; the person reloads the page.

**Must never happen:** A teacher seeing pupils of a class that is not theirs. Escalate as a security event (ZEB-OPS-SOP-002).

## ZEDU-ACC-003: Not an active member

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This person is not an active member of your organization. Invite them first, under Organization Management." |
| Where | Settings → People |

**Possible causes:** the invitation was not accepted, or the person left.

**What the person can do:** Invite them, wait until they accept, then give the role.

**Diagnostic steps (support):** Look at the membership of the person.

**Resolution:** None in EduCore.

**Must never happen:** A role for somebody outside the organization.

## ZEDU-ACC-004: Only an owner gives this role

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Only an owner gives or takes away the roles owner, head and bursar." |
| Where | Settings → People |

**Possible causes:** a head changes somebody who is owner, head or bursar.

**What the person can do:** Ask an owner.

**Diagnostic steps (support):** None.

**Resolution:** By design.

**Must never happen:** A head making themself owner.

## ZEDU-ACC-005: A preview for Zebron's administrators only

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This application is a preview for Zebron's administrators only." |
| Where | Any action of EduCore on zebron.org |

**Possible causes:** somebody who is not a platform administrator called EduCore on zebron.org.

**What the person can do:** Nothing. EduCore is not offered yet.

**Diagnostic steps (support):** Check the role of the account under Admin → Users.

**Resolution:** By design, until EduCore is released.

**Must never happen:** A customer opening a school on zebron.org before the release.

## ZEDU-SET-001: Something is missing or wrong in a settings form

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | One sentence that says what, for example "The terms must be inside the school year." or "Two terms overlap." |
| Where | Settings, Classes, People |

**Possible causes:** a missing name, impossible dates, a coefficient outside 0.25 to 50, a scale that does not start at 0.

**What the person can do:** Correct what the message says.

**Diagnostic steps (support):** The checks are in `functions/src/educore/educore-core.ts`.

**Resolution:** None needed.

## ZEDU-SET-002: No longer exists

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This no longer exists. Reload the page." |
| Where | Everywhere |

**Possible causes:** somebody deleted the class a moment ago, or the page was open for long.

**What the person can do:** Reload the page.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

**Must never happen:** A pupil disappearing: pupils are never deleted.

## ZEDU-SET-003: A limit is reached

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "The limit is {max}." |
| Where | Settings, Classes, People |

**Possible causes:** too many classes, subjects, people, terms or lines (ZEB-EDU-ARC-001, section 8).

**What the person can do:** Remove what is not used.

**Diagnostic steps (support):** None.

**Resolution:** If a school really needs more, send the need to the platform team.

## ZEDU-SET-004: The name is already used

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "There is already one with this name." |
| Where | Years, classes, subjects |

**Possible causes:** two classes with one name in a year.

**What the person can do:** Choose another name.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

## ZEDU-SET-005: The class was used

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Pupils are or were in this class, so it stays." |
| Where | Deleting a class |

**Possible causes:** a pupil is or was in it.

**What the person can do:** Rename the class, or leave it.

**Diagnostic steps (support):** None.

**Resolution:** By design: the history of the pupils names it.

## ZEDU-SET-006: A removed term has marks

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Marks were entered in a term you removed, so it stays." |
| Where | Settings, Years and terms |

**Possible causes:** somebody removed a term in which a teacher already entered marks.

**What the person can do:** Keep the term. Its name and dates can be changed.

**Diagnostic steps (support):** None: the marks are the school's.

**Resolution:** None needed.

**Must never happen:** Marks that belong to no term.

## ZEDU-SET-007: The highest mark cannot change now

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Marks out of {max} were already entered this school year, so the highest mark stays." |
| Where | Settings, Marking scale |

**Possible causes:** marks exist in the current school year.

**What the person can do:** Keep the highest mark until the next school year. The pass mark, letters and words can change.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

**Must never happen:** A mark of 15 that was out of 20 and is now out of 100.

## ZEDU-PUP-001: Something is wrong in the pupil form

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | One sentence that says what, for example "The date of birth is not possible." |
| Where | Adding, changing, importing, marking as left |

**Possible causes:** a missing name, an impossible date or telephone number.

**What the person can do:** Correct what the message says.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

## ZEDU-PUP-002: The number is used

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "The number {number} is already used in this school. / The number {number} is twice in the file." |
| Where | Adding, changing, importing |

**Possible causes:** the number belongs to another pupil, also one who left.

**What the person can do:** Leave the number empty, or correct it.

**Diagnostic steps (support):** Read `pupilNumbers/{number}`.

**Resolution:** None needed.

**Must never happen:** Two pupils with the same number.

## ZEDU-PUP-003: Already left

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This pupil has already left." |
| Where | Marking as left |

**Possible causes:** somebody else did it a moment ago.

**What the person can do:** Reload the page.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

## ZEDU-PUP-004: The class is full

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This class already has {max} pupils, the most one class can have." |
| Where | Adding, moving, importing |

**Possible causes:** 200 pupils in the class; often the wrong class in a file.

**What the person can do:** Make a second class.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

## ZEDU-PUP-005: A pupil with this name exists (warning)

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "A pupil with this name is already in the school ({number})." |
| Where | Checking a file |

**Possible causes:** the pupil is already there, or two pupils share a name.

**What the person can do:** Take the line out of the file if it is the same child.

**Diagnostic steps (support):** None.

**Resolution:** None needed: the line is imported unless it is taken out.

## ZEDU-IMP-001: The file has too many lines, or none

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "A file has 1 to {max} pupils." |
| Where | Importing |

**Possible causes:** more than 1,000 lines, or an empty file.

**What the person can do:** Split the file.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

**Must never happen:** A half-imported group of lines.

## ZEDU-FEE-001: Something is wrong in a fee form

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | one of: "Choose at least one class.", "Give each line of the fee list a name.", "Give each line of the fee list the day it must be paid by.", "An amount is a whole number of FCFA, up to 10000000.", "Choose how the money was paid.", "Write why the payment is cancelled.", "Write why the pupil has a discount." |
| Where | Fees |

**Possible causes:** a field is empty, or an amount has decimals, is 0 or is too large.

**What the person can do:** Correct the field named in the message.

**Diagnostic steps (support):** None. Never record or cancel a payment for a school.

**Resolution:** None needed.

**Must never happen:** A payment without an amount, or a cancellation without a reason.

## ZEDU-FEE-002: The class has no fee list

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This class has no fee list yet." |
| Where | Fees of a pupil |

**Possible causes:** nobody wrote the fees of this class, or the pupil moved to a class without them.

**What the person can do:** The bursar or owner writes them under **Fees → Fee lists**.

**Diagnostic steps (support):** None. Never record or cancel a payment for a school.

**Resolution:** None needed.

**Must never happen:** Money recorded against nothing.

## ZEDU-FEE-003: More than what is left

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This is more than what is left to pay: {left} FCFA." |
| Where | Record a payment |

**Possible causes:** an extra zero, a discount not counted, or a colleague recorded a payment at the same moment.

**What the person can do:** Reload the page and look at the receipts, then correct the amount.

**Diagnostic steps (support):** None. Never record or cancel a payment for a school.

**Resolution:** None needed.

**Must never happen:** More paid than owed through this form.

## ZEDU-FEE-004: Already cancelled

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This payment is already cancelled." |
| Where | A receipt |

**Possible causes:** a colleague cancelled it, or the button was pressed on an old page.

**What the person can do:** Reload the page.

**Diagnostic steps (support):** None. Never record or cancel a payment for a school.

**Resolution:** None needed.

**Must never happen:** Money taken off twice.

## ZEDU-FEE-005: The discount is too large

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "The discount can be at most {most} FCFA: the fees less what is already paid." |
| Where | Give a discount |

**Possible causes:** the pupil already paid more than the discount leaves to pay.

**What the person can do:** Give a smaller discount, or cancel a payment recorded by mistake.

**Diagnostic steps (support):** None. Never record or cancel a payment for a school.

**Resolution:** None needed.

**Must never happen:** A discount larger than the fees.

## ZEDU-MRK-001: Something is wrong in a mark, or a reason is missing

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "A mark goes from 0 to {max}." · "There is no mark to save." · "Write why the term is opened again." |
| Where | Marks; Averages and ranks |

**Possible causes:** a mark is too high or is not a number; or no reason was written.

**What the person can do:** Correct what the message names. 12,5 and 12.5 are both accepted.

**Diagnostic steps (support):** None. Never enter or change a mark for a school.

**Resolution:** None needed.

**Must never happen:** A mark above the highest one.

## ZEDU-MRK-002: The term is closed

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This term is closed for this class. The head can open it again." |
| Where | Marks; Averages and ranks |

**Possible causes:** the head closed the term, perhaps while the page was open.

**What the person can do:** Ask the head. They open the term again under **Marks → Averages and ranks**, with a reason.

**Diagnostic steps (support):** Ask for the class and the term, no names. Never ask to open it for the school.

**Resolution:** None needed.

**Must never happen:** A mark that changes after closing.

## ZEDU-MRK-003: Marks are missing

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Marks still missing: {count}. Enter them, or say that they do not count." |
| Where | Close the term |

**Possible causes:** teachers have not finished.

**What the person can do:** Enter them, or tick **Close although marks are missing**.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

**Must never happen:** A term closed with missing marks without the head saying so.

## ZEDU-MRK-004: No marks at all

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "No mark was entered for this class in this term." |
| Where | Close the term |

**Possible causes:** the wrong class or term is chosen, or nobody entered marks.

**What the person can do:** Check the class and the term.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

## ZEDU-MRK-005: A pupil is no longer in the class

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "A pupil is not in this class any more. Reload the page." |
| Where | Marks |

**Possible causes:** the secretary moved the pupil or marked them as left while the page was open.

**What the person can do:** Note the marks not saved, reload the page and enter them again.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

**Must never happen:** Marks saved for a pupil of another class.

## ZEDU-MRK-006: The term is not closed

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This term is not closed for this class." |
| Where | Open the term again |

**Possible causes:** a colleague already opened it.

**What the person can do:** Reload the page.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

## ZEDU-MRK-007: The kinds of marks changed

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "The kinds of marks were changed under Settings. Reload the page." |
| Where | Marks |

**Possible causes:** the head changed **Marks of a term** while the page was open.

**What the person can do:** Note the marks not saved, reload the page and enter them again.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

## ZEDU-CRD-001: A comment cannot be saved

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "There is no comment to save." or "A pupil is not in the results of this term. Reload the page." |
| Where | Marks → Report cards, **Save** |

**Possible causes:** the term was opened and closed again while the page was open, and the pupil is no longer in the results.

**What the person can do:** Reload the page and write the comment again.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

## ZEDU-CRD-002: Nothing new to publish

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Nothing changed since the report cards were published." |
| Where | Marks → Report cards, **Publish** |

**Possible causes:** a colleague published a moment ago. A new version is made only after a correction or a new comment.

**What the person can do:** Reload the page and press **Print the class**.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

## ZEDU-HOM-001: Something is wrong on the page Arrange this page

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Choose at least one block.", "Choose who sees each block.", "Write the text of the note." or "A block is not known or is there twice. Reload the page." |
| Where | Home → Arrange this page, **Save** |

**Possible causes:** the page is empty; no role is ticked for a block; a note without text; or the page stayed open while Zebron was updated.

**What the person can do:** Open the block named in the message, complete it, or take it off the page. For the last message, reload the page.

**Diagnostic steps (support):** None.

**Resolution:** None needed.

**Must never happen:** A block shown to a role that may not see its content.

## ZEDU-HOM-002: The image of the school could not be saved

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "The picture could not be saved. Use a JPEG, PNG or WebP picture of at most 1 MB." |
| Where | Home → Arrange this page, **Image of the school** |

**Possible causes:** the file is not a picture, or is of another kind. Zebron makes photos smaller before sending them, so the size is rarely the cause.

**What the person can do:** Choose another picture. On an iPhone, take a new photo or save the picture as JPEG.

**Diagnostic steps (support):** None.

**Resolution:** None needed. The image before stays.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | First version, for step 1 |
| 0.2 | 2026-12-26 | Zebron platform team (written with Claude) | ZEDU-FEE-001 to 005 (fees) |
| 0.3 | 2026-12-26 | Zebron platform team (written with Claude) | ZEDU-SET-006, 007 and ZEDU-MRK-001 to 007 (marks) |
| 0.4 | 2026-12-27 | Zebron platform team (written with Claude) | ZEDU-ACC-005 (preview on zebron.org) |
| 0.5 | 2026-12-27 | Zebron platform team (written with Claude) | ZEDU-CRD-001 and 002 (report cards) |
| 0.6 | 2026-12-31 | Zebron platform team (written with Claude) | ZEDU-HOM-001 (school home) |
| 0.7 | 2026-12-31 | Zebron platform team (written with Claude) | ZEDU-HOM-002 (image of the school); ZEDU-HOM-001 without the shortcuts |
