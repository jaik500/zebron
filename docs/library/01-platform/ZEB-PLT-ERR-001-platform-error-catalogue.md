---
id: ZEB-PLT-ERR-001
title: "Zebron platform: Error catalogue"
application: Platform
type: Error catalogue
version: 0.23
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-22
last_reviewed: 2027-01-02
next_review: 2027-06-22
classification: Internal
language: en
---

<!--
Template ZEB-GOV-TPL-004. One entry per error ID (ZPLT-<AREA>-<NNN>).
Rules: ZEB-GOV-STD-001 §11. Add platform errors here as they get IDs.
-->

# Zebron platform: Error catalogue

## Index

| Error ID | Problem | Severity |
| --- | --- | --- |
| ZPLT-ACC-001 | Access can’t be changed for this application yet | Low |
| ZPLT-ACC-002 | A line has no role | Low |
| ZPLT-ACC-003 | Wider than Zebron’s role rules | Low |
| ZPLT-ACC-004 | The lines are out of order | Low |
| ZPLT-ACC-005 | Not an owner or administrator | Low |
| ZPLT-ACC-006 | Kept for the owner by someone else | Low |
| ZPLT-ACC-007 | The application is not switched on | Low |
| ZPLT-ACC-008 | Changing what is kept for the owner | Low |
| ZPLT-BIL-001 | Organization not found | Low |
| ZPLT-BIL-002 | Organization not active | Low |
| ZPLT-BIL-003 | Currency or period missing | Low |
| ZPLT-BIL-004 | No published price | Low |
| ZPLT-BIL-005 | First day out of range | Low |
| ZPLT-BIL-006 | Already subscribed | Low |
| ZPLT-BIL-007 | Seller details missing | Low |
| ZPLT-BIL-008 | Method missing | Low |
| ZPLT-BIL-009 | Reference missing | Low |
| ZPLT-BIL-010 | Invoice not open | Medium |
| ZPLT-BIL-011 | Reference already used | Medium |
| ZPLT-BIL-012 | Payment day wrong | Low |
| ZPLT-BIL-013 | Amount differs | Medium |
| ZPLT-BIL-014 | Reason missing | Low |
| ZPLT-BIL-015 | Payment cannot be cancelled | Low |
| ZPLT-BIL-016 | No running subscription | Low |
| ZPLT-BIL-017 | Seller name or address missing | Low |
| ZPLT-BIL-018 | Billing email wrong | Low |
| ZPLT-BIL-019 | How to pay in one language | Low |
| ZPLT-BIL-020 | Tax rate wrong | Low |
| ZPLT-DOC-001 | A PowerPoint file is over 30 MB | Low |
| ZPLT-DOC-002 | The PDF of a presentation is over 50 MB | Low |
| ZPLT-DOC-003 | A presentation has a password | Low |
| ZPLT-DOC-004 | A presentation cannot be read | Low |
| ZPLT-DOC-005 | A presentation takes too long to convert | Low |
| ZPLT-DOC-006 | 30 presentations converted in one day | Low |
| ZPLT-DOC-007 | The conversion to PDF did not work | Medium |
| ZPLT-INS-001 | The Management dashboard cannot load its numbers | Low |
| ZPLT-WRK-001 to 022 | My work: what cannot be done with a task or a team, and why | Low |
| ZPLT-ABT-001 to 021 | About us / About our school: what cannot be done, and why | Low |
| ZPLT-QUZ-001 to 025 | Quiz of the Week: what a member cannot do, and why | Low |
| ZPLT-QUZ-030 to 058 | Admin → Pick a Number: what an administrator cannot do, and why | Low |
| ZPLT-RSK-001 to 024 | Risk It or Keep It: what a player or administrator cannot do, and why | Low |
| ZORD-ACC-001 to 006, ZORD-SET-001 to 013, ZORD-ORD-001 to 021 | Shop orders: what a customer or a shop cannot do, and why | Low |
| ZPLT-EMP-001 | An employee document's file did not finish uploading | Low |
| ZPLT-EMP-002 | An employee document is not a PDF or picture, or is over 10 MB | Low |
| ZPLT-EMP-003 | Employee documents or the onboarding checklist cannot be loaded | Medium |
| ZPLT-EMP-004 | An employee document could not be saved | Medium |
| ZPLT-EMP-005 | An employee document cannot be opened | Medium |
| ZPLT-EMP-006 | My employment cannot load | Low |
| ZPLT-OFR-001 | An offer letter's details are missing or out of range | Low |
| ZPLT-OFR-002 | Someone other than an owner or administrator tries to write a letter | Low |
| ZPLT-OFR-003 | The application is not at Offer, or there is no letter yet | Low |
| ZPLT-OFR-004 | An offer letter could not be loaded or saved | Medium |
| ZPLT-OFR-005 | An offer letter may not be emailed now (limit, sender or address) | Low |
| ZPLT-OFR-006 | The PDF cannot show a character of the letter | Low |
| ZPLT-OFR-007 | The email was not sent, or the letter changed meanwhile | Medium |
| ZPLT-REV-001 | Reviews could not be loaded | Low |
| ZPLT-REV-002 | A review or private feedback could not be sent or deleted | Medium |
| ZPLT-REV-003 | A report of a review could not be sent | Medium |
| ZPLT-REV-004 | A reply or a decision on a review could not be saved | Low |

---

## ZPLT-INS-001: The Management dashboard cannot load its numbers

| Field | Value |
| --- | --- |
| Application | Platform (Admin → Management dashboard) |
| Severity | Low (no visitor is affected; visits keep being counted) |
| Message shown | "The management dashboard is not available right now (ZPLT-INS-001)." |
| Where | /admin/insights |
| Since | 2026-12-22 (guide edition 367) |

**What the person sees:** the page shows the message in a red box instead of
the numbers.

**What the person can do:**
1. Wait a minute and press **Refresh**.
2. Sign out and in again if it also says "Sign in again."

**Possible causes:**
- The web server could not read `insightsDaily` documents or run its count
  queries (Firestore unavailable, quota, permissions of the App Hosting
  service account).
- A new server version is starting.

**Diagnostic steps (support):**
1. Cloud Logging for the App Hosting backend `zebron-web`: search for
   "Insights report failed" and "Insights write failed".
2. Firestore console: check that `insightsDaily/<today>` exists and its
   `updatedAt` is recent (written at most once a minute per server instance
   while there are visitors).
3. "Insights count failed" in the logs means one outcome count failed (shown
   as —), often an index still building after a release (Firestore → Indexes).

**Resolution:**
1. Firestore outage: wait; counts kept in server memory are written when it
   comes back.
2. Permissions: give the App Hosting compute service account Firestore access
   (Cloud Datastore User).
3. Missing index: deploy `firestore.indexes.json`.

**Must never happen:** a visitor's page fails or slows because of counting;
personal data (account, IP address) stored in `insightsDaily`.

**Escalation:** a developer, with the error ID, the time, the period and
country chosen, and the log lines.

**Related:** articles `management-dashboard`, `dev-management-dashboard`;
ZEB-PLT-UM-002 §15.

---

## ZPLT-EMP-001: An employee document's file did not finish uploading

| Field | Value |
| --- | --- |
| Application | Platform (Employees, My employment) |
| Severity | Low |
| Message shown | "The file didn't finish uploading. Choose it again (ZPLT-EMP-001)." |
| Where | Employees page → an employee → Documents → Add document / Replace |
| Since | 2026-12-22 (employee management phase 2) |

**What the person sees:** the document form stays open with the message under it.

**What the person can do:**
1. Choose the file again and press **Save document**.
2. Check the connection; on a slow connection wait for **Uploading…** to finish.

**Possible causes:**
- The connection dropped during the upload, so the file is not in Storage.
- The browser sent a path outside the employee's folder (an old page after a release: reload).

**Diagnostic steps (support):**
1. Firebase console → Storage: look under `organizations/<org>/employees/<employee>/documents/<type>/`.
2. Cloud Logging for `employeeAction`: the call and its arguments' path.

**Resolution:**
1. Reload the page and upload again.

**Must never happen:** a manager or another person opens pay or ID documents, or an employee sees anyone else's record.

**Escalation:** a developer, with the error ID, the time, the organization and the employee.

**Related:** articles `employee-records`, `dev-employee-records`, `my-employment`; ZEB-PLT-ARC-004.

---

## ZPLT-EMP-002: An employee document is not a PDF or picture, or is over 10 MB

| Field | Value |
| --- | --- |
| Application | Platform (Employees, My employment) |
| Severity | Low |
| Message shown | "Choose a PDF or a picture (JPEG, PNG or WebP) (ZPLT-EMP-002)." or "This file is larger than 10 MB (ZPLT-EMP-002)." |
| Where | Employees page → Documents → Add document |
| Since | 2026-12-22 (employee management phase 2) |

**What the person sees:** the message under the file field; nothing is uploaded (or the upload is removed again).

**What the person can do:**
1. Save the document as PDF, or take a photo (JPEG or PNG).
2. Make it smaller than 10 MB (fewer pages, lower photo quality).

**Possible causes:**
- The file is Word, HEIC or another type.
- The file is too large.

**Diagnostic steps (support):**
1. None needed: the limit is in `storage.rules` (EMPLOYEE DOCUMENTS) and `functions/src/employees-core.ts`.

**Resolution:**
1. Explain the limit. Changing it needs a change to both files.

**Must never happen:** a manager or another person opens pay or ID documents, or an employee sees anyone else's record.

**Escalation:** a developer, with the error ID, the time, the organization and the employee.

**Related:** articles `employee-records`, `dev-employee-records`, `my-employment`; ZEB-PLT-ARC-004.

---

## ZPLT-EMP-003: Employee documents or the onboarding checklist cannot be loaded

| Field | Value |
| --- | --- |
| Application | Platform (Employees, My employment) |
| Severity | Medium |
| Message shown | "The documents could not be loaded. Try again (ZPLT-EMP-003)." or "The onboarding checklist could not be loaded. Try again (ZPLT-EMP-003)." |
| Where | Employees page (an employee's record, or Onboarding checklist) |
| Since | 2026-12-22 (employee management phase 2) |

**What the person sees:** a red line where the documents or the steps should be.

**What the person can do:**
1. Reload the page.
2. Sign out and in again if your role was just changed.

**Possible causes:**
- `employeeAction` failed or is not deployed (actions `documents`, `template`).
- The person lost their role in the organization.

**Diagnostic steps (support):**
1. Cloud Logging for `employeeAction`: errors at that time.
2. Check the person's `organizationMemberships/<uid>_<org>` document (active, role).

**Resolution:**
1. Deploy functions (`employeeAction`), or restore the role.

**Must never happen:** a manager or another person opens pay or ID documents, or an employee sees anyone else's record.

**Escalation:** a developer, with the error ID, the time, the organization and the employee.

**Related:** articles `employee-records`, `dev-employee-records`, `my-employment`; ZEB-PLT-ARC-004.

---

## ZPLT-EMP-004: An employee document could not be saved

| Field | Value |
| --- | --- |
| Application | Platform (Employees, My employment) |
| Severity | Medium |
| Message shown | "The document could not be saved. Try again (ZPLT-EMP-004)." |
| Where | Employees page → Documents → Save document |
| Since | 2026-12-22 (employee management phase 2) |

**What the person sees:** the form stays open with the message.

**What the person can do:**
1. Try again.
2. Owners and administrators only can add documents: check the role.

**Possible causes:**
- Storage refused the upload (`storage/unauthorized`): the person is a manager, or their sign-in token is old after a role change.
- Storage rules not deployed.

**Diagnostic steps (support):**
1. Browser console: the Storage error code.
2. Firebase console → Storage → Rules: the EMPLOYEE DOCUMENTS block is there.

**Resolution:**
1. Deploy `storage.rules`; ask the person to sign out and in again.

**Must never happen:** a manager or another person opens pay or ID documents, or an employee sees anyone else's record.

**Escalation:** a developer, with the error ID, the time, the organization and the employee.

**Related:** articles `employee-records`, `dev-employee-records`, `my-employment`; ZEB-PLT-ARC-004.

---

## ZPLT-EMP-005: An employee document cannot be opened

| Field | Value |
| --- | --- |
| Application | Platform (Employees, My employment) |
| Severity | Medium |
| Message shown | "This file could not be opened (ZPLT-EMP-005)." |
| Where | Employees page → Documents → View / Download; My employment → Contract |
| Since | 2026-12-22 (employee management phase 2) |

**What the person sees:** a red message; the file does not open.

**What the person can do:**
1. Reload and try again.
2. A manager cannot open pay or ID documents (they are not listed for managers).

**Possible causes:**
- The file was deleted from Storage but its record stayed.
- The bucket's CORS does not allow the site address (`getBlob` reads the file in the browser).
- The employee's record is not linked to their account (`userId`).

**Diagnostic steps (support):**
1. Firebase console → Storage: the file at the document's `storagePath`.
2. `storage.cors.json` includes the site address.

**Resolution:**
1. Remove the document and upload it again; fix CORS (`gcloud storage buckets update ... --cors-file=storage.cors.json`).

**Must never happen:** a manager or another person opens pay or ID documents, or an employee sees anyone else's record.

**Escalation:** a developer, with the error ID, the time, the organization and the employee.

**Related:** articles `employee-records`, `dev-employee-records`, `my-employment`; ZEB-PLT-ARC-004.

---

## ZPLT-EMP-006: My employment cannot load

| Field | Value |
| --- | --- |
| Application | Platform (Employees, My employment) |
| Severity | Low |
| Message shown | "Your employment details could not be loaded. Try again (ZPLT-EMP-006)." |
| Where | /jobs/employment (My jobs → My employment) |
| Since | 2026-12-22 (employee management phase 2) |

**What the person sees:** the message instead of the records.

**What the person can do:**
1. Reload the page.
2. Sign out and in again.

**Possible causes:**
- `employeeAction` action `mine` failed: usually a missing collection-group index on `employees.userId` or `employees.email` after a release (FAILED_PRECONDITION in the logs).

**Diagnostic steps (support):**
1. Cloud Logging for `employeeAction`.
2. Firestore → Indexes → Single field: exemptions for `employees` (userId, email, deleteAfter).

**Resolution:**
1. Deploy `firestore.indexes.json` and wait for the indexes to build.

**Must never happen:** a manager or another person opens pay or ID documents, or an employee sees anyone else's record.

**Escalation:** a developer, with the error ID, the time, the organization and the employee.

**Related:** articles `employee-records`, `dev-employee-records`, `my-employment`; ZEB-PLT-ARC-004.

---

## ZPLT-OFR-001: An offer letter's details are missing or out of range

| Field | Value |
| --- | --- |
| Application | Platform (Jobs, offer letters) |
| Severity | Low |
| Message shown | One of: "Choose English or French for the letter.", "Give the candidate's name.", "Give the job title.", "Choose a start date within the coming year.", "Choose a reply-by date from today on.", "Check the pay amount.", "Give the name of the person who signs the letter.", "Give the employer's name.", "Choose the date the letter was sent.", each with (ZPLT-OFR-001) |
| Where | Offer letter window on an application (Manage jobs → Applications; Admin → Jobs → Applications) |
| Since | 2026-12-23 (employee management phase 3) |

**What the person sees:** the message above the form; nothing is saved.

**What the person can do:**
1. Correct the field the message names and save again.

**Possible causes:**
- A required field is empty, the start date is more than a month in the past or a year ahead, the reply-by date is in the past, or the pay amount is zero.

**Diagnostic steps (support):**
1. None usually needed: `saveOfferLetter` in `functions/src/offer-letters.ts` (checks in `offer-letters-core.ts`).

**Resolution:**
1. The person corrects the field.

**Must never happen:** a candidate, a manager writing the letter, or another organization reading or changing an offer letter; Zebron emailing the letter without a person pressing **Send by email** and confirming.

**Related:** articles `offer-letters`, `dev-offer-letters`; ZEB-PLT-ARC-004 §11.

---

## ZPLT-OFR-002: Someone other than an owner or administrator tries to write a letter

| Field | Value |
| --- | --- |
| Application | Platform (Jobs, offer letters) |
| Severity | Low |
| Message shown | "Only the organization's owners and administrators can write offer letters (ZPLT-OFR-002)." |
| Where | Offer letter window on an application (Manage jobs → Applications; Admin → Jobs → Applications) |
| Since | 2026-12-23 (employee management phase 3) |

**What the person sees:** the message; the letter is unchanged.

**What the person can do:**
1. Ask an owner or administrator of the organization to write or change the letter.

**Possible causes:**
- A manager called the save action (the window hides Edit letter from managers, so this means an old page or a changed role).

**Diagnostic steps (support):**
1. Check the person's role on the organization (Administration → People).

**Resolution:**
1. Working as designed; change the person's role only if the owner wants them to see and set pay.

**Must never happen:** a candidate, a manager writing the letter, or another organization reading or changing an offer letter; Zebron emailing the letter without a person pressing **Send by email** and confirming.

**Related:** articles `offer-letters`, `dev-offer-letters`; ZEB-PLT-ARC-004 §11.

---

## ZPLT-OFR-003: The application is not at Offer, or there is no letter yet

| Field | Value |
| --- | --- |
| Application | Platform (Jobs, offer letters) |
| Severity | Low |
| Message shown | "Set the application to Offer first (ZPLT-OFR-003)." or "There is no offer letter for this application yet (ZPLT-OFR-003)." |
| Where | Offer letter window on an application (Manage jobs → Applications; Admin → Jobs → Applications) |
| Since | 2026-12-23 (employee management phase 3) |

**What the person sees:** the message; nothing is saved.

**What the person can do:**
1. Set the application's status to Offer (or Hired) and try again.
2. To mark a letter as sent, write and save the letter first.

**Possible causes:**
- The status was changed back (for example to Interview) while the window was open.
- Mark as sent on an application without a saved letter.

**Diagnostic steps (support):**
1. Check the application's status on the Applications page.

**Resolution:**
1. The person sets the status, or saves the letter first.

**Must never happen:** a candidate, a manager writing the letter, or another organization reading or changing an offer letter; Zebron emailing the letter without a person pressing **Send by email** and confirming.

**Related:** articles `offer-letters`, `dev-offer-letters`; ZEB-PLT-ARC-004 §11.

---

## ZPLT-OFR-004: An offer letter could not be loaded or saved

| Field | Value |
| --- | --- |
| Application | Platform (Jobs, offer letters) |
| Severity | Medium |
| Message shown | "The offer letter could not be loaded. Try again (ZPLT-OFR-004)." or "The offer letter could not be saved. Try again (ZPLT-OFR-004)." |
| Where | Offer letter window on an application (Manage jobs → Applications; Admin → Jobs → Applications) |
| Since | 2026-12-23 (employee management phase 3) |

**What the person sees:** the message in the window.

**What the person can do:**
1. Try again.
2. Reload the page.
3. Check the connection.

**Possible causes:**
- Network failure, or `jobApplicationAction` failed (actions offerLetter, saveOfferLetter, markOfferSent, clearOfferSent).

**Diagnostic steps (support):**
1. Cloud Logging for `jobApplicationAction`.
2. Firestore: `jobOfferLetters/{applicationId}` (server-only).

**Resolution:**
1. Redeploy `jobApplicationAction` if it is missing; otherwise fix the logged error.

**Must never happen:** a candidate, a manager writing the letter, or another organization reading or changing an offer letter; Zebron emailing the letter without a person pressing **Send by email** and confirming.

**Related:** articles `offer-letters`, `dev-offer-letters`; ZEB-PLT-ARC-004 §11.

---

## ZPLT-OFR-005: An offer letter may not be emailed now

| Field | Value |
| --- | --- |
| Application | Platform (Jobs, offer letters) |
| Severity | Low |
| Message shown | One of: "This letter was already emailed 3 times today...", "Your organization already emailed 20 offer letters today...", "Zebron's emails for today are used up...", "Too many offer letters were emailed today...", "The email address on the application is not valid...", "You can't send from this mailbox...", "The organization must be active to send email", "Zebron emailed this letter, so it stays marked as sent", each ending (ZPLT-OFR-005). |
| Where | **Send by email** in the offer letter window |
| Since | 2027-01-01 |

**What the person sees:** the message in the window. Nothing was sent.

**What the person can do:**
1. Send the letter another way (print, WhatsApp, own email), then **Mark as sent**.
2. Or try again tomorrow: the limits start again at midnight UTC.
3. For a mailbox: choose another sender, or ask an owner to add you to it.

**Possible causes:**
- A daily limit is reached.
- The person is not assigned to that mailbox, or it is turned off.
- The candidate typed a wrong address.

**Diagnostic steps (support):**
1. Admin → Usage and costs: emails used today.
2. `organizations/{id}/mailboxUsage/{day}` (`offerLetters`), `jobOfferLetters/{applicationId}` (`emailDay`, `emailCount`).

**Resolution:**
1. None usually needed. If the allowance is often used up, the owner decides about a paid email plan.

**Must never happen:** a letter sent without a person's confirmation, to another address than the one on the application, or twice for one confirmation.

**Related:** articles `offer-letters`, `dev-offer-letters`; ZEB-PLT-ARC-004 §12.

---

## ZPLT-OFR-006: The PDF cannot show a character of the letter

| Field | Value |
| --- | --- |
| Application | Platform (Jobs, offer letters) |
| Severity | Low |
| Message shown | "The PDF can't show a character of this letter. Change it, or use Print or save as PDF and send the letter yourself (ZPLT-OFR-006)." followed by the character in brackets. |
| Where | **Send by email** in the offer letter window |
| Since | 2027-01-01 |

**What the person sees:** the message, with the character. Nothing was sent.

**What the person can do:**
1. Change that character in the letter and save.
2. Or use **Print or save as PDF** (it shows every character) and send it yourself.

**Possible causes:**
- A letter outside English and French, for example ɛ or ŋ in a name, or an emoji.

**Diagnostic steps (support):**
1. Read the character in brackets at the end of the message.

**Resolution:**
1. None: a limit of the PDF's font (`functions/src/offer-letter-pdf.ts`).

**Must never happen:** a letter sent without a person's confirmation, to another address than the one on the application, or twice for one confirmation.

**Related:** articles `offer-letters`, `dev-offer-letters`; ZEB-PLT-ARC-004 §12.

---

## ZPLT-OFR-007: The email was not sent, or the letter changed meanwhile

| Field | Value |
| --- | --- |
| Application | Platform (Jobs, offer letters) |
| Severity | Medium |
| Message shown | "The email could not be sent. Press Send again, or send the letter yourself", "The letter or the address changed meanwhile. Close this window, open the letter again and check it" or "This letter is being sent. Wait a moment, then open it again", each ending (ZPLT-OFR-007). |
| Where | **Send by email** in the offer letter window |
| Since | 2027-01-01 |

**What the person sees:** the message in the window. The letter is not marked as sent.

**What the person can do:**
1. Press **Send the letter** again: it is never sent twice.
2. If the letter changed, close the window, open the letter and check it.

**Possible causes:**
- Resend is down or refused the email.
- Somebody saved a new revision while the window was open.
- The connection was lost.

**Diagnostic steps (support):**
1. Cloud Logging for `offerLetterEmail`.
2. The Resend dashboard.
3. `jobOfferLetters/{applicationId}/emails` (`status`).

**Resolution:**
1. Fix the logged error; if Resend is down, wait and send the letter by hand.

**Must never happen:** a letter sent without a person's confirmation, to another address than the one on the application, or twice for one confirmation.

**Related:** articles `offer-letters`, `dev-offer-letters`; ZEB-PLT-ARC-004 §12.

---

## ZPLT-REV-001: Reviews could not be loaded

| Field | Value |
| --- | --- |
| Application | Platform (Courses, reviews) |
| Severity | Low |
| Message shown | "The reviews could not be loaded (ZPLT-REV-001)." |
| Where | Course page; Manage courses → Reviews and feedback; Admin → Reviews |
| Since | 2026-12-23 (shared reviews phase 1) |

**What the person sees:** the message in place of the reviews or under the form; what they typed stays.

**What the person can do:**
1. Try again.
2. Reload the page.
3. Check the connection.

**Possible causes:**
- Network failure, a missing Firestore index on `reviews` or `reviewPrivate`, or rules older than the site.

**Diagnostic steps (support):**
1. Browser console: "failed-precondition" means an index is missing or building; "permission-denied" means the rules are not deployed.

**Resolution:**
1. Deploy the indexes or rules, or `reviewAction` and `moderateReview` for the two lists.

**Must never happen:** a review or note stored without its totals, or shown to people outside the organization it belongs to.

**Related:** articles `course-reviews`, `dev-shared-reviews-design`; ZEB-PLT-ARC-006.

---

## ZPLT-REV-002: A review or private feedback could not be sent or deleted

| Field | Value |
| --- | --- |
| Application | Platform (Courses, reviews) |
| Severity | Medium |
| Message shown | "Your review could not be sent. Check your connection and try again (ZPLT-REV-002)." or "Your review could not be deleted. Try again (ZPLT-REV-002)." |
| Where | Course page and Course summary, the review form |
| Since | 2026-12-23 (shared reviews phase 1) |

**What the person sees:** the message in place of the reviews or under the form; what they typed stays.

**What the person can do:**
1. Try again.
2. Reload the page.
3. Check the connection.

**Possible causes:**
- Network failure, or `reviewAction` failed (save, delete). Refusals with a reason show their own words instead.

**Diagnostic steps (support):**
1. Cloud Logging for `reviewAction`.

**Resolution:**
1. Redeploy `reviewAction` if it is missing; otherwise fix the logged error.

**Must never happen:** a review or note stored without its totals, or shown to people outside the organization it belongs to.

**Related:** articles `course-reviews`, `dev-shared-reviews-design`; ZEB-PLT-ARC-006.

---

## ZPLT-REV-003: A report of a review could not be sent

| Field | Value |
| --- | --- |
| Application | Platform (Courses, reviews) |
| Severity | Medium |
| Message shown | "Your report could not be sent. Try again (ZPLT-REV-003)." |
| Where | Course page, Report under a review |
| Since | 2026-12-23 (shared reviews phase 1) |

**What the person sees:** the message in place of the reviews or under the form; what they typed stays.

**What the person can do:**
1. Try again.
2. Reload the page.
3. Check the connection.

**Possible causes:**
- Network failure, or `reviewAction` failed (report).

**Diagnostic steps (support):**
1. Cloud Logging for `reviewAction`.

**Resolution:**
1. Redeploy or fix `reviewAction`. If the report was about a young person, open the review on Admin → Reviews yourself.

**Must never happen:** a review or note stored without its totals, or shown to people outside the organization it belongs to.

**Related:** articles `course-reviews`, `dev-shared-reviews-design`; ZEB-PLT-ARC-006.

---

## ZPLT-REV-004: A reply or a decision on a review could not be saved

| Field | Value |
| --- | --- |
| Application | Platform (Courses, reviews) |
| Severity | Low |
| Message shown | "The review could not be updated. Try again (ZPLT-REV-004)." or "The feedback could not be updated. Try again (ZPLT-REV-004)." |
| Where | Manage courses → Reviews and feedback; Admin → Reviews |
| Since | 2026-12-23 (shared reviews phase 1) |

**What the person sees:** the message in place of the reviews or under the form; what they typed stays.

**What the person can do:**
1. Try again.
2. Reload the page.
3. Check the connection.

**Possible causes:**
- Network failure, or `reviewAction` (reply) or `moderateReview` failed.

**Diagnostic steps (support):**
1. Cloud Logging for `reviewAction` and `moderateReview`.

**Resolution:**
1. Redeploy the function if it is missing; otherwise fix the logged error.

**Must never happen:** a review or note stored without its totals, or shown to people outside the organization it belongs to.

**Related:** articles `course-reviews`, `dev-shared-reviews-design`; ZEB-PLT-ARC-006.

---

## ZPLT-ACC-001 to 008: Application access could not be saved

| Field | Value |
| --- | --- |
| Application | Platform (Administration → Application access) |
| Severity | Low (the access in force does not change) |
| Where | `updateApplicationAccess` |

| Error ID | Message shown | Cause |
| --- | --- | --- |
| ZPLT-ACC-001 | "Access can't be changed for this application yet." | The application is not in `APPLICATION_ACCESS_DEFAULTS`. |
| ZPLT-ACC-002 | "Choose a role for each line." | A level is missing or not a role. |
| ZPLT-ACC-003 | "You can make access stricter than Zebron's role rules, not wider." | A role lower than the default was sent; the page does not offer it. |
| ZPLT-ACC-004 | "Each line needs the same role as the line above it, or a higher one." | Sent without the page, which keeps the order itself. |
| ZPLT-ACC-005 | "Only owners and administrators can change who may use an application." | The role is too low. |
| ZPLT-ACC-006 | "Only the owner can keep an application for the owner alone." | An administrator chose **Only the owner**. |
| ZPLT-ACC-007 | "This application is not switched on for your organization." | The entitlement is missing or not active. |
| ZPLT-ACC-008 | "Only the owner can change what is kept for the owner." | An administrator changed a line set to **Only the owner**. |

**What the person can do:** Choose other roles and save again, or ask the owner (005, 006, 008).

**Diagnostic steps (support):** Cloud Logging for `updateApplicationAccess`; the saved levels are in `organizations/{org}/applications/{app}.access`.

**Must never happen:** the owner kept out of an application, or access wider than Zebron's role rules.

**Related:** article `application-access`; ZEB-PLT-ARC-005 §4.1.

---

## ZPLT-BIL-001 to 020: Subscriptions and payments

| Field | Value |
| --- | --- |
| Application | Platform (Admin → Subscriptions) |
| Severity | Low: nothing is written when a message is shown. Medium for 010, 011 and 013, where a payment may be recorded twice or wrongly |
| Where | `subscriptionAction` |

| Error ID | Message shown | Cause |
| --- | --- | --- |
| ZPLT-BIL-001 | "The organization could not be found." | The organization was deleted, or the address is wrong. |
| ZPLT-BIL-002 | "This organization is suspended or archived. Reactivate it first." | A subscription needs an active organization. |
| ZPLT-BIL-003 | "Choose the currency, and monthly or yearly." | A choice is missing. |
| ZPLT-BIL-004 | "This package has no published price for that currency and period. Check Admin → Prices." | Hidden, not published, on request, free, or not available yet. |
| ZPLT-BIL-005 | "Choose a start day from 27 days ago to one year ahead." | The first day is missing or too far. |
| ZPLT-BIL-006 | "This organization already has a subscription. End it before you start another." | One subscription per organization. |
| ZPLT-BIL-007 | "Fill in Seller and payment details first: they are printed on every invoice." | No legal name or address is saved. |
| ZPLT-BIL-008 | "Choose how the money arrived." | The method is missing. |
| ZPLT-BIL-009 | "Write the payment's reference: the transaction number, or the number of your cash receipt." | Fewer than 3 letters or digits. |
| ZPLT-BIL-010 | "This invoice is not waiting for a payment. Reload the page: it may already be paid." | Paid or cancelled meanwhile, often by a colleague. |
| ZPLT-BIL-011 | "This reference was already used for receipt ZB-REC-…. Nothing was recorded." | The same payment was recorded before, perhaps for another organization. |
| ZPLT-BIL-012 | "Choose the day the money arrived: today or earlier." | A day ahead, or more than a year ago. |
| ZPLT-BIL-013 | "The amount must be the full amount of the invoice. Nothing was recorded." | Part payments are not accepted. |
| ZPLT-BIL-014 | "Write the reason. The organization will see it." | Fewer than 5 characters. |
| ZPLT-BIL-015 | "Only the latest payment of a running subscription can be cancelled." | An older payment, or one cancelled already. |
| ZPLT-BIL-016 | "This organization has no running subscription." | It ended already. |
| ZPLT-BIL-017 | "Write the company's legal name and address." | Seller details incomplete. |
| ZPLT-BIL-018 | "The billing email address is not complete." | Not an email address. |
| ZPLT-BIL-019 | "Write how to pay in English and in French, or leave both empty." | One language is missing. |
| ZPLT-BIL-020 | "A tax rate is a percentage above 0 and under 100, or empty when no tax is charged." | The rate is 0, negative or too high. |

**What the person can do:** Correct the form and try again. For 010, reload and read the payments already there. For 011, open the receipt named in the message before typing anything else: the money was probably counted already.

**Diagnostic steps (support):** Cloud Logging for `subscriptionAction` and `subscriptionDailyCheck` ("Subscription check failed."); `auditLogs` with `entityType: "subscription"`.

**Must never happen:** one payment with two receipts, a receipt erased, data deleted because of a late payment, or an organization without a subscription paused.

**Related:** articles `admin-subscriptions` and `dev-subscriptions`; ZEB-PLT-ARC-010.

---

## ZPLT-DOC-001 to 007: A PowerPoint file could not be added to My documents

| Field | Value |
| --- | --- |
| Application | Platform (Courses → My documents) |
| Severity | Low; 007 Medium when it happens to several people |
| Where | `checkUpload` (001), `convertPresentation` and the Cloud Run service `office-converter` |

| Error ID | Message shown | Cause |
| --- | --- | --- |
| ZPLT-DOC-001 | "Too large: PowerPoint files can be up to 30 MB. Save it as a PDF and add the PDF." | The file is over the limit of the converter. |
| ZPLT-DOC-002 | "The PDF would be over 50 MB. Compress the pictures in PowerPoint and try again." | Many large pictures. |
| ZPLT-DOC-003 | "This presentation has a password. Remove it in PowerPoint and try again." | A protected .pptx. |
| ZPLT-DOC-004 | "This presentation could not be converted. Save it as a PDF and add the PDF." | A damaged file, a protected .ppt, or another type renamed to .pptx. |
| ZPLT-DOC-005 | "This presentation took too long to convert. Save it as a PDF and add the PDF." | More than 110 seconds: very long or complex slides. |
| ZPLT-DOC-006 | "You have converted 30 presentations today, the most allowed. Try again tomorrow, or add a PDF." | The daily limit of one person (days change at midnight UTC). |
| ZPLT-DOC-007 | "The conversion to PDF did not work. Check My documents, then try again." | The converter did not answer or failed, or the connection was lost. The PDF may still have been saved. |

**What the person can do:** Save the presentation as a PDF in PowerPoint or Google Slides and add the PDF.

**Diagnostic steps (support):** Cloud Logging for `convertPresentation` and for the Cloud Run service `office-converter` ("Not converted" with its reason). "The office converter answered 403" means the functions' identity lost the right to call it; 404 means the service is not deployed: run `services/office-converter/deploy.mjs` again.

**Must never happen:** a PowerPoint file kept after its conversion, or the converter open to anyone but the functions.

**Related:** articles `my-documents` and `dev-documents-reader`.

---

## ZPLT-WRK-001 to 022: My work

| Field | Value |
| --- | --- |
| Application | Platform (dashboard card **My work**) |
| Severity | Low |
| Where | /partner/org/{id}/work, /work/team and /work/me |
| Since | 2026-12-27 (staging only) |

| Error ID | Message shown | What to do |
| --- | --- | --- |
| ZPLT-WRK-001 | "Only managers and team leads can do this." | Correct for staff who lead no team |
| ZPLT-WRK-002 | "This task or team no longer exists, or it is not yours. Reload the page." | Reload: it was cancelled, deleted, or belongs to somebody else |
| ZPLT-WRK-003 | "Say in a few words what has to be done." | Write at least two letters |
| ZPLT-WRK-004 | "Choose a day within the next three years." | Choose another day |
| ZPLT-WRK-005 | "This day has already passed. Choose today or later." | Choose today or later |
| ZPLT-WRK-006 | "A task that repeats needs a first day." | Choose a day, or **Does not repeat** |
| ZPLT-WRK-007 | "Choose what happened with this task." | Reload: an old page is open |
| ZPLT-WRK-008 | "This task was cancelled." | Give a new task |
| ZPLT-WRK-009 | "Say what stops you, so somebody can help." | Write the reason |
| ZPLT-WRK-010 | "Write something first." | Write the comment first |
| ZPLT-WRK-011 | "This task has {max} comments already. Talk to each other, or start a new task." | Start a new task |
| ZPLT-WRK-012 | "Give the team a name." | Write a name of at least two letters |
| ZPLT-WRK-013 | "Choose who leads the team. Only people with the Staff role or higher can." | Choose a lead from the list |
| ZPLT-WRK-014 | "A team has at most {max} people besides its lead." | Make a second team |
| ZPLT-WRK-015 | "Somebody on the list no longer has the Staff role. Reload the page." | Reload: a role changed in the meantime |
| ZPLT-WRK-016 | "This person does not have the Staff role any more. Choose somebody else." | Choose somebody else, or give the person the Staff role |
| ZPLT-WRK-017 | "This person already has {max} open tasks. Finish or cancel some first." | Finish or cancel old tasks |
| ZPLT-WRK-018 | "Somebody changed this task in the meantime. Look at it again, then repeat your change." | Look at the task again and repeat the change |
| ZPLT-WRK-019 | "This task is closed. Open it again first." | The person who has it opens it again with the circle |
| ZPLT-WRK-020 | "Only the person who has the task can say how far it is." | Ask the person, or cancel the task |
| ZPLT-WRK-021 | "An organization has at most {max} teams." | Delete a team no longer used |
| ZPLT-WRK-022 | "This organization is not active." | The organization is suspended: see Admin → Organizations |

---

## ZPLT-ABT-001 to 021: the page About us / About our school

| Field | Value |
| --- | --- |
| Application | Platform (dashboard card **About us** or **About our school**; EduCore) |
| Severity | Low |
| Where | /partner/org/{id}/about and /about/edit |
| Since | 2026-12-27 (staging only) |

| Error ID | Message shown | What to do |
| --- | --- | --- |
| ZPLT-ABT-001 | "You cannot change this page. Ask the owner or an administrator of your organization." | An owner or administrator names the person under **Who may edit this page** |
| ZPLT-ABT-002 | "Someone else changed this section in the meantime. Copy your text, reload the page, and make your change again." | Copy the text, reload, make the change again |
| ZPLT-ABT-003 | "This no longer exists. Reload the page." | Reload: someone deleted it, or an old page is open |
| ZPLT-ABT-004 | "Something in this form is not valid. Reload the page and try again." | Reload: an old page is open |
| ZPLT-ABT-005 | "This text is too long: {letters} letters, and at most {max} are allowed." | Shorten the text or divide it into two sections |
| ZPLT-ABT-006 | "Write a name first." | Write a name in French or English |
| ZPLT-ABT-007 | "A photo is missing. Add it again." | Add the photo again |
| ZPLT-ABT-008 | "A section holds at most {max} photos." | Use a second section for more photos |
| ZPLT-ABT-009 | "The team holds at most {max} people." | Take off people who left |
| ZPLT-ABT-010 | "Every person needs a name." | Write the name of each person |
| ZPLT-ABT-011 | "The page holds at most {max} tabs." | Delete an empty tab |
| ZPLT-ABT-012 | "A tab holds at most {max} sections." | Use another tab |
| ZPLT-ABT-013 | "The page holds at most {max} photos." | Remove photos no longer needed |
| ZPLT-ABT-014 | "The page is too large to publish. Shorten its largest sections: {sections}." | Shorten the sections named in the message |
| ZPLT-ABT-015 | "This tab still has sections. Move or delete them first." | Move or delete the sections of the tab |
| ZPLT-ABT-016 | "The page needs at least one tab." | Add another tab first |
| ZPLT-ABT-017 | "At most {max} people can be named." | Remove an editor who no longer writes |
| ZPLT-ABT-018 | "Only people of your organization can be named." | Invite the person to the organization first |
| ZPLT-ABT-019 | "The photo could not be saved. Use a JPEG, PNG or WebP picture of at most 1 MB." | Choose another picture; if it repeats, look at the function's log |
| ZPLT-ABT-020 | "This organization is not active." | The organization is suspended: see Admin → Organizations |
| ZPLT-ABT-021 | "This page is for the staff of the organization." | Correct for members who are not staff |

---

## ZPLT-RSK-001 to 024: Risk It or Keep It

| Field | Value |
| --- | --- |
| Application | Platform (RondConnect → Quizzes → Risk It or Keep It; Admin → Risk It or Keep It) |
| Severity | Low |
| Where | /community/risk-it, /admin/risk-it |
| Since | 2027-01-02 (staging only) |

| Error ID | Message shown | What to do |
| --- | --- | --- |
| ZPLT-RSK-001 | "Sign in to play." | Sign in |
| ZPLT-RSK-002 | "Unknown action." | Reload: an old page is open |
| ZPLT-RSK-003 | "The game is not open at the moment." | Correct while the game is closed in Admin |
| ZPLT-RSK-004 | "This game is for people of 15 and over." | Correct. Support does not change an age |
| ZPLT-RSK-005 | "Say whether you are 15 or older." | Choose one of the two lines |
| ZPLT-RSK-006 | "You have played your 3 games of today. Come back tomorrow." | The new day begins at midnight, Cameroon time |
| ZPLT-RSK-007 | "This game has moved on. Reload the page to see where it stands." | The game is open on another page or phone, or the time was over. The page reloads by itself |
| ZPLT-RSK-008 | "Choose one of the answers." | Choose an answer |
| ZPLT-RSK-009 | "This was not found." | Reload, then report again |
| ZPLT-RSK-010 | "Say in a few words what is wrong." | Write at least 5 letters |
| ZPLT-RSK-020 | "Write the name of the person who checked the questions." | At least 3 letters |
| ZPLT-RSK-021 | "This question was not found." | The list has changed: reload |
| ZPLT-RSK-022 | "This report was not found." | Somebody has already closed it: reload |
| ZPLT-RSK-023 | "Each round needs at least 10 questions in use." | Load more questions, or use withdrawn ones again after a correction |
| ZPLT-RSK-024 | The questions cannot be loaded; the page lists each problem | Correct the lines named in the spreadsheet and load it again. Nothing was changed |

**Diagnostic steps (support):** Cloud Logging for `ladderAction` and `ladderAdminAction`.

**Must never happen:** a right answer sent to the phone before the question is over; points from a question answered after its time; a real name in the ranking; the questions in the code, which is public.

**Related:** articles `rondconnect-risk-it`, `admin-risk-it` and `dev-risk-it`.

---

## ZPLT-QUZ-001 to 058: the quizzes

| Field | Value |
| --- | --- |
| Application | Platform (RondConnect → Quiz of the Week; My points; Admin → Pick a Number) |
| Severity | Low |
| Where | /community/quiz, /rewards/me, /admin/quiz; 025 also when an administrator deletes an account |
| Since | 2026-12-27 |

| Error ID | Message shown | What to do |
| --- | --- | --- |
| ZPLT-QUZ-001 | "This quiz was not found." | Reload; open the quiz from /community/quiz |
| ZPLT-QUZ-002 | "Sign in to take part in the quiz." | Sign in |
| ZPLT-QUZ-003 | "Unknown quiz action." | Reload: an old page is open |
| ZPLT-QUZ-004 | "Answer all the questions first." | Answer every question, then send |
| ZPLT-QUZ-005 | "Your answers are already in. Each person answers once." | Nothing: the answers are received |
| ZPLT-QUZ-006 | "This quiz is closed. Answers are no longer accepted." | Wait for the next quiz |
| ZPLT-QUZ-007 | "You have seen the answers of this quiz, so you cannot take part in it." | Nothing: whoever has seen the answers does not play |
| ZPLT-QUZ-008 | "Say whether you are 15 or older, and whether you live in Cameroon." | Answer both questions above the button |
| ZPLT-QUZ-009 | "Zebron has no details of yours from the rewards. Fill in the form." | Fill in the form |
| ZPLT-QUZ-010 | Choose another nickname. (or the rule the nickname breaks) | 3 to 20 letters or digits, 5 digits at most, another word |
| ZPLT-QUZ-011 | "This number is already used by another account." | Use the person's own number; otherwise support |
| ZPLT-QUZ-012 | "You can pick a number from the day you turn 15. Your badge stays." | Come back at 15 |
| ZPLT-QUZ-013 | The field that is missing or wrong, for example the number or the date of birth | Correct the field it names |
| ZPLT-QUZ-014 | "You can change your nickname once in 30 days." | Wait 30 days after the last change |
| ZPLT-QUZ-015 | "This nickname is already taken." | Choose another nickname |
| ZPLT-QUZ-016 | "Numbers cannot be picked now." | Look at the dates on the quiz page |
| ZPLT-QUZ-017 | "Only people with every answer right who can win a prize pick a number." | Nothing: the badge stays |
| ZPLT-QUZ-018 | "Your account is being checked. Write to Zebron support." | Write to support; an administrator looks under Prizes → One member |
| ZPLT-QUZ-019 | "Give your details for the prize first." | Fill in Your details for the prize |
| ZPLT-QUZ-020 | "Pick one of the numbers shown." | Choose a number on the page |
| ZPLT-QUZ-021 | "Just taken. Pick another one." | Choose another number |
| ZPLT-QUZ-022 | You do not have that many prize points. (or the smallest amount) | Enter a smaller or larger amount |
| ZPLT-QUZ-023 | "Choose the question you want to report." | Report from the button under the question |
| ZPLT-QUZ-024 | "Say in a few words what is wrong." | Write at least a few words |
| ZPLT-QUZ-025 | "This member still has … prize points. Settle them first in Admin → Pick a Number → Prizes." | Prizes → One member → Pay everything or Points given up, then delete |
| ZPLT-QUZ-030 | "Write the reason in a few words." | Write the reason |
| ZPLT-QUZ-031 | "Choose a member." | Search the member again |
| ZPLT-QUZ-032 | The setting that is out of its limits | Stay within the limits shown; 7 days in all |
| ZPLT-QUZ-033 | "Before prizes are turned on, confirm that the rules on prizes by chance were checked." | Only after the owner's decision: tick the confirmation |
| ZPLT-QUZ-034 | "This quiz is no longer a draft. Take it back to a draft first." | Back to draft, if it has not opened |
| ZPLT-QUZ-035 | "Only the people who prepare this quiz can change it." | Ask the person who prepares it |
| ZPLT-QUZ-036 | "Choose an opening time that is not in the past." | Choose a later time |
| ZPLT-QUZ-037 | "The quiz is not complete." | Complete the points listed |
| ZPLT-QUZ-038 | "Another quiz is not finished at that time. Choose a later opening." | Two Quizzes of the Week never overlap: open after the end of the other one |
| ZPLT-QUZ-039 | "Only a quiz that has not opened can go back to a draft." | Nothing: it has opened |
| ZPLT-QUZ-040 | "Only a quiz that has not closed can be cancelled." | Nothing: it has closed |
| ZPLT-QUZ-041 | "Add 1 to 48 hours." | Enter 1 to 48 |
| ZPLT-QUZ-042 | "Only a quiz that is open can stay open longer." | Only while it is open |
| ZPLT-QUZ-043 | "Two people already prepare this quiz." | Ask one of the two |
| ZPLT-QUZ-044 | "A question can be withdrawn while the quiz is open and until the check is over." | Too late to withdraw; write to the members if needed |
| ZPLT-QUZ-045 | "This win was not found, or it is already cancelled." | Reload |
| ZPLT-QUZ-046 | "This request was not found, or it is already answered." | Reload |
| ZPLT-QUZ-047 | "Say how it was paid, and give the reference of the payment." | Fill in both |
| ZPLT-QUZ-048 | "Someone else has to answer your own request." | Ask another administrator |
| ZPLT-QUZ-049 | "This member is under 18: pay in airtime or data only." | Pay in airtime or data |
| ZPLT-QUZ-050 | "No player has this nickname or account." | Check the nickname, or use the account ID |
| ZPLT-QUZ-051 | "This member has no prize points to settle." | Nothing to settle |
| ZPLT-QUZ-052 | "This report was not found." | Reload |
| ZPLT-QUZ-053 | "This quiz was corrected a moment ago. Read the questions again, then send your answers." | The page shows the corrected questions. Answer them and send; nothing was sent before |
| ZPLT-QUZ-054 | "Only a finished or cancelled quiz can be used again." | Wait until the quiz has finished |
| ZPLT-QUZ-055 | "Only a quiz that is scheduled or open can be corrected." | A draft is changed directly; a closed quiz cannot be changed |
| ZPLT-QUZ-056 | "Someone has already sent answers, so the questions can no longer be changed. You can withdraw a wrong question." | **Withdraw this question**, or cancel the quiz |
| ZPLT-QUZ-057 | "Too many quizzes are open at that time. Choose another time, or raise the number in Settings." | Choose another time, or **Settings** → **Quizzes open at the same time** (1 to 5) |
| ZPLT-QUZ-058 | "The sponsor's site must be a full address that starts with https://.", "This logo cannot be used. Choose a PNG, JPEG or WebP picture." or the limits of the hours | The site must start with https://, the logo must be PNG, JPEG or WebP, and the hours 1 to 168 |

**Diagnostic steps (support):** Cloud Logging for `weeklyQuizAction`, `weeklyQuizAdminAction` and `weeklyQuizTick`. A quiz that stays on **Being counted** for more than 20 minutes: press **Do what is due now** in Admin → Pick a Number, then read the log of `weeklyQuizTick`.

**Must never happen:** a right answer, a score or a total shown before the quiz closes; two people with the same number; a real name in the list of winners.

**Related:** articles `rondconnect-weekly-quiz`, `admin-weekly-quiz` and `dev-weekly-quiz`.

---

## ZPLT-DEM-001 to 007: the demo space

| Field | Value |
| --- | --- |
| Application | Platform (**Administration → Demo**, and every page of a demo) |
| Severity | Low; ZPLT-DEM-003 is Medium |
| Where | /partner/org/{id}/settings, /partner/org/demo_{id}/… |
| Since | 2027-01-01 (staging only) |

| Error ID | Message shown | What to do |
| --- | --- | --- |
| ZPLT-DEM-001 | "This is the demo: nothing is sent from here. Open your own organization to do this." | Correct: email, invitations (also of parents and pupils in EduCore), jobs for the public job board and requests to Zebron do not leave a demo. **Go to my organization** |
| ZPLT-DEM-002 | "The demo is being prepared. Wait a moment and try again." | Somebody else just switched it on or started it again. Wait a minute. After ten minutes it can be started anew |
| ZPLT-DEM-003 | "The demo could not be prepared. Your own data is not affected. Try again in a few minutes." | Try **Switch on** again; it begins from the start. If it repeats, the log of `demoSpaceAction` ("Demo space: filling failed") names the step of the example |
| ZPLT-DEM-004 | "The demo is not available yet." | Admin → Control Center → Applications → **Demo space** is off, or no application is ticked |
| ZPLT-DEM-005 | "Only the owner and administrators can change the demo." | Correct for everyone else. Ask the owner |
| ZPLT-DEM-006 | "Finish setting up your organization first." | The organization is not active yet: finish the set-up |
| ZPLT-DEM-007 | "Open your own organization to change its demo." | The demo itself was open: go to the real organization, **Administration → Demo** |

---

## ZORD-ACC, ZORD-SET and ZORD-ORD: shop orders

| Field | Value |
| --- | --- |
| Application | Platform (shop orders, ZEB-PLT-ARC-012) |
| Severity | Low: nothing was ordered or changed when one of these is shown |
| Where | /shop/{address}, /orders, /partner/org/{id}/shop-orders |
| Since | 2027-01-02 (**staging only**) |

| Error ID | Message shown | What to do |
| --- | --- | --- |
| ZORD-ACC-001 | "This shop does not take orders on Zebron." | The shop is off, or the link is wrong. On zebron.org: always, shop orders are not released |
| ZORD-ACC-002 | "Only managers, administrators and owners of the shop can do this." | Correct. The organization may also have limited Zebron POS (Administration → application access) |
| ZORD-ACC-003 | "Online orders are not switched on for this organization. Ask Zebron Support." | A Zebron administrator opens the organization's Online orders page and presses **Switch on** |
| ZORD-ACC-004 | "Online orders need Zebron POS switched on, in a real organization without a database of its own." | Switch Zebron POS on first. A demo space and an organization with its own database cannot take orders |
| ZORD-ACC-005 | "Confirm that you are 18 or older." | Tick **I am 18 or older** in the basket |
| ZORD-ACC-006 | "You must be 18 or older to order." | The date of birth in the profile says under 18. Correct |
| ZORD-ORD-001 | "The shop is closed now…" or "The shop takes no orders at the moment…" | Nothing was ordered. Order during opening hours, or call the shop |
| ZORD-ORD-002 | "Some products are no longer available in this quantity. Nothing was ordered: check your basket." | The basket shows which: take fewer, or remove them. Stock waiting in other open orders counts as taken |
| ZORD-ORD-003 | "A price changed while you were choosing. Nothing was ordered: look at the new total, then send again." | Send again if the new total is fine |
| ZORD-ORD-004 | "You already have 3 open orders. Wait until one is finished." | Counted in all shops together |
| ZORD-ORD-005 | "This shop does not take orders from you on Zebron…" | The shop blocked this customer. Only the shop can undo it: Online orders → Finished orders → **Unblock** |
| ZORD-ORD-006 | "Write your telephone number: the shop calls it about your order." | 8 to 15 digits |
| ZORD-ORD-007 | "This shop has no pickup now. Choose delivery." | The shop changed its settings: choose again |
| ZORD-ORD-008 | "This shop does not deliver to this district. Choose another one, or pickup." | As above |
| ZORD-ORD-009 | "Your basket is empty or cannot be read. Choose the products again." | Choose the products again |
| ZORD-ORD-010 | "An order has at most 30 products, and at most 50 of each. Call the shop for more." | Call the shop |
| ZORD-ORD-011 | "Write a landmark, so that the delivery person finds you." | Write one |
| ZORD-ORD-012 | "The smallest order for {district} is {minimum} FCFA, without the delivery." | Add products, or choose pickup |
| ZORD-ORD-013 | "Say why: the customer reads it." | Choose a reason; **Another reason** needs words |
| ZORD-ORD-014 | "This order has changed meanwhile. Look at it again." | The customer cancelled, or another manager answered. The list is already up to date |
| ZORD-ORD-015 | "The shop has already answered: call it to cancel your order." | After Accepted only the shop can cancel |
| ZORD-ORD-016 | "This order was not found." | Another account is signed in, or the details were removed after 90 days |
| ZORD-ORD-017 | "You sent 10 orders in the last 24 hours. Call the shop instead." | Correct |
| ZORD-ORD-018 | "Say in how many minutes the order is ready (5 or more)." | 5 to 1,440 |
| ZORD-ORD-019 | "Write the first name of the person who delivers." | Write it |
| ZORD-ORD-020 | "This is not the customer's code. They find it in My orders." | Ask the customer to open **My orders** and read the four digits again |
| ZORD-ORD-021 | "Nobody answered this order within 15 minutes of opening hours, so it was cancelled. The customer knows." | Too late: call the customer if the shop still wants to deliver; they order again |
| ZORD-SET-001 | "Write the name of the shop." | Write it, then **Save** |
| ZORD-SET-002 | "Write the shop's telephone number: customers call it about their order." | 8 to 15 digits |
| ZORD-SET-003 | "Write the town of the shop." | Write it |
| ZORD-SET-004 | "Check the opening hours: at least one day, and each closing time after its opening time." | A shop open past midnight writes 23:59 at first |
| ZORD-SET-005 | "Each district needs a name, a fee and a smallest order, in whole francs (0 is allowed)." | Fill in the three boxes |
| ZORD-SET-006 | "Write each district once, 30 at most." | Remove the second one |
| ZORD-SET-007 | "Choose pickup at the shop, or add at least one district you deliver to." | Do one of the two |
| ZORD-SET-008 | "Choose 300 products at most." | Take some off the list |
| ZORD-SET-009 | "Choose at least one product before you receive orders." | Choose products |
| ZORD-SET-010 | "Confirm that none of the chosen products is alcohol, tobacco or a medicine." | Tick the sentence under the products. It is asked again after each change |
| ZORD-SET-011 | "These products cannot be ordered online at first (…): {names}. Take them off the list." | Correct for alcohol, tobacco, medicines and products by weight. If a word is misread, note the product's name for the Zebron team |
| ZORD-SET-012 | "No free address was found for this name. Write the name of the shop with its district." | Fifty shops already have this name: add the district |
| ZORD-SET-013 | "Save the settings of the shop first." | Press **Save** once, then pause |

Without an error ID: "The connection was lost, and we do not know whether the
shop has your order." The customer presses **Send** again: the order has the
same number inside, so it never becomes two orders.

---

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-22 | Zebron platform team (written with Claude) | First draft: ZPLT-INS-001 |
| 0.2 | 2026-12-22 | Zebron platform team (written with Claude) | ZPLT-EMP-001 to 006 (employee documents, onboarding, My employment) |
| 0.3 | 2026-12-23 | Zebron platform team (written with Claude) | ZPLT-OFR-001 to 004 (offer letters) |
| 0.4 | 2026-12-23 | Zebron platform team (written with Claude) | ZPLT-REV-001 to 004 (course reviews) |
| 0.5 | 2026-12-23 | Zebron platform team (written with Claude) | ZPLT-ACC-001 to 008 (application access by role) |
| 0.6 | 2026-12-26 | Zebron platform team (written with Claude) | ZPLT-DOC-001 to 007 (PowerPoint files in My documents) |
| 0.7 | 2026-12-27 | Zebron platform team (written with Claude) | ZPLT-QUZ-001 to 052 (weekly quiz) |
| 0.8 | 2026-12-27 | Zebron platform team (written with Claude) | ZPLT-ABT-001 to 021: the page About us / About our school (staging only) |
| 0.9 | 2026-12-27 | Zebron platform team (written with Claude) | About us / About our school is on zebron.org (ZEB-PLT-RN-149) |
| 0.10 | 2026-12-27 | Zebron platform team (written with Claude) | ZPLT-WRK-001 to 022: My work (staging only) |
| 0.11 | 2026-12-31 | Zebron platform team (written with Claude) | ZPLT-WRK-001 to 022: My work is released on zebron.org |
| 0.12 | 2026-12-31 | Zebron platform team (written with Claude) | ZPLT-QUZ-053 to 056, and the words of 004 and 017: quizzes with other numbers of questions, corrections, past quizzes |
| 0.13 | 2027-01-01 | Zebron platform team (written with Claude) | ZPLT-OFR-005 to 007: offer letters by email (released on 1 January 2027, ZEB-PLT-RN-172). Owner approval needed |
| 0.14 | 2027-01-01 | Zebron platform team (written with Claude) | ZPLT-BIL-001 to 020: subscriptions and payments (staging only) |
| 0.15 | 2027-01-01 | Zebron platform team (written with Claude) | Subscriptions are on zebron.org since 1 January 2027 |
| 0.16 | 2027-01-01 | Zebron platform team (written with Claude) | ZPLT-QUZ-057 and 058: several quizzes and sponsors (staging only) |
| 0.17 | 2027-01-01 | Zebron platform team (written with Claude) | ZPLT-QUZ-057 and 058 are on zebron.org (ZEB-PLT-RN-180) |
| 0.18 | 2027-01-01 | Zebron platform team (written with Claude) | ZPLT-DEM-001 to 007: the demo space (staging only) |
| 0.19 | 2027-01-01 | Zebron platform team (written with Claude) | ZPLT-DEM-001 to 007 are on zebron.org |
| 0.20 | 2027-01-02 | Zebron platform team (written with Claude) | ZPLT-RSK-001 to 024: Risk It or Keep It (closed until its questions are checked) |
| 0.21 | 2027-01-02 | Zebron platform team (written with Claude) | ZORD-ACC, ZORD-SET and ZORD-ORD: shop orders (staging only) |
| 0.22 | 2027-01-02 | Zebron platform team (written with Claude) | ZPLT-DEM-001: also when posting a job from a demo |
| 0.23 | 2027-01-02 | Zebron platform team (written with Claude) | ZPLT-DEM-001: also for the invitation of a parent in the demo school (staging only) |
