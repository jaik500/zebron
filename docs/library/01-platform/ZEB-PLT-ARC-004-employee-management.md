---
id: ZEB-PLT-ARC-004
title: "Platform: Employee management after hiring (design)"
application: Platform
type: Architecture
version: 1.4
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2027-01-01
created: 2026-12-22
last_reviewed: 2026-12-23
next_review: 2027-06-22
classification: Internal
language: en
---

# Employee management after hiring: design

**Approved by the owner on 22 December 2026** (decisions in section 9). Phases 1 (employee record) and 2 (documents and onboarding) are built and on staging; see section 7 and section 10. The only part
that exists is the **Hired** status on an application (Apply on Zebron,
December 2026). This document proposes what happens after someone is
hired: an employee record, onboarding, contracts and documents and,
later, payments. It follows the owner's request of 22 December 2026
("do 2, 3, 4 and 5 if possible", where 5 was employee management after
hiring).

## 1. Where hiring stands today

| Step | Built | Where |
| --- | --- | --- |
| Post a job (Zebron or an organization) | Yes | Admin → Jobs; Companies → Manage jobs |
| Apply on Zebron (CV, cover letter) | Yes | `/jobs/:id/apply`, `jobApplications` |
| Review, status, staff notes | Yes | Admin → Jobs → Applications; Manage jobs → Applications |
| Interviews (one email, calendar) | Yes | Same pages; My applications for the candidate |
| Offer letter | Yes (phase 3) | Offer letter on Offer and Hired applications; sent by the organization itself |
| Employee record, onboarding, contracts | Yes (phases 1 and 2) | Companies → Manage jobs → Employees; My jobs → My employment |

## 2. Goals

1. When an application is marked **Hired**, the reviewer can create an
   **employee record** in one step, with what the application already
   holds (name, email, phone, city, CV).
2. Each organization sees **its own employees** only. Zebron, as an
   employer, uses exactly the same feature as any organization.
3. Contracts and other employment documents are kept with the employee,
   privately.
4. A simple **onboarding checklist** per employee.
5. Later, if the owner chooses: payments to contractors and staff, linked
   to Contract & Billing and the POS where it makes sense.

Not goals for the first phases: payroll tax calculation, leave accruals
by law, time tracking, performance reviews. Those differ by country and
should come only with real demand and country profiles (ZEB-PLT-ARC-003).

## 3. How Zebron is represented

Zebron's own jobs today have no `organizationId` and are reviewed by
platform administrators. For employees that does not work well: employees
belong to an employer, and role checks are organization roles.

**Proposal:** create one internal organization, **Zebron (internal)**,
provisioned like any other, with the owner as `org_owner` and staff as
`org_admin` or `org_manager`. Zebron's future platform jobs are posted
from it (Companies → Manage jobs), so its applications, interviews and
employees follow the same path as everyone else's. Existing Zebron jobs
(for example the Douala Operations & Business Development Assistant) keep
working as they are; their applications stay in Admin → Jobs →
Applications, and an employee created from one goes to Zebron (internal).

## 4. Data model (proposal)

All under the organization, so rules and deletion follow the existing
organization pattern.

| Path | Holds |
| --- | --- |
| `organizations/{orgId}/employees/{employeeId}` | name, email, phone, city, `userId` (when the person has a Zebron account), job title, type (`employee`, `contractor`, `intern`, `volunteer`), start date, end date, status (`onboarding`, `active`, `ended`), manager, pay summary (amount, currency, period; optional), `applicationId` it came from, timestamps |
| `organizations/{orgId}/employees/{employeeId}/documents/{docId}` | contract, ID copy, signed policies: name, type, Storage path, uploaded by, date. Files in Storage under `organizations/{orgId}/employees/{employeeId}/` |
| `organizations/{orgId}/employees/{employeeId}` field `checklist` | onboarding items: id, text, byEmployee, done, done by, date (copied from the organization template). Built as a list on the record rather than a subcollection: one read for the list and its progress |
| `organizations/{orgId}/settings/onboarding` | the organization's checklist template |

The application keeps a pointer (`employeeId`) so the same person is not
created twice.

## 5. Who can do what

| Action | Owner | Admin | Manager | Employee (self) |
| --- | --- | --- | --- | --- |
| See the employee list | Yes | Yes | Yes | No |
| Create from a Hired application, edit | Yes | Yes | Yes | No |
| See and upload documents, pay | Yes | Yes | Sees contracts, certificates and other documents; not pay or ID documents; uploads nothing | Their own contract only |
| End employment | Yes | Yes | No | No |
| Onboarding checklist | Yes (and the template) | Yes (and the template) | Ticks steps | Sees their items; ticks steps marked "employee does this" |

Writes go through one callable (`employeeAction`), checked with
`loadOrganizationCaller`, as for job applications; rules give browsers read
access only where the table says so. This keeps the rules small (compiled
size limit) and puts validation in one place. Every change is written to
the organization's audit log.

## 6. Privacy

- Employee records hold personal data: only the roles above see them; no
  public page, no search index, no knowledge article with real data.
- ID documents and pay are the most sensitive: owner and admin only, and
  files open through short-lived links from the callable.
- When employment ends, records are kept for the organization's legal
  period (proposal: 5 years, a setting in the country profile), then
  deleted by a scheduled job. The person can ask for a copy through
  support.
- The candidate's application (CV) is linked, not copied, so there is one
  copy of the file.

## 7. Phases

1. **Employee record.** "Create employee" on Hired applications; employee
   list page under the organization (`/companies/:key/employees` or the
   organization's Administration); edit, end employment. Zebron (internal)
   organization created.
2. **Documents and onboarding.** Contract and document uploads; checklist
   template and per-employee checklist; the employee sees their contract
   and checklist on their account.
3. **Offer letter.** An offer letter generated from a template at the
   **Offer** step; the organization prints or downloads it and sends it
   itself (decision 4). Built: section 11.
4. **Payments (later).** Recording payments to contractors and staff, then
   possibly paying through the providers Zebron already uses. Needs a
   separate design and the owner's decision.

## 8. Cost

Phase 1 and 2 add reads only when an owner, admin or manager opens the
employee pages (one query per organization page view), and a few writes per
hire. One scheduled job: the retention clean-up, daily, one query on `deleteAfter` (usually empty).

## 9. Decisions (owner, 22 December 2026)

1. **Zebron (internal):** yes. Zebron's own hires go to an internal
   organization, created through the normal organization application and
   named in `platformConfig/employer` (`scripts/set-zebron-employer.mjs`).
2. **Pay and ID documents:** owners and administrators only; managers see
   the rest of the record.
3. **Retention:** 5 years after employment ends (`deleteAfter` on the
   record). The clean-up job comes with phase 2.
4. **Offer letter (phase 3), decided 23 December 2026:** Zebron generates
   the letter; an owner, administrator or manager sends it to the candidate
   themselves. Zebron sends no email, notification or message about it.
   **Changed 1 January 2027 (owner):** Zebron may email the letter when a
   person presses **Send by email** and confirms (section 12). Nothing is sent
   by itself, and a change of status still sends the candidate nothing.
5. **Start:** phase 1 now.

## 10. Phase 2 as built (22 December 2026)

- **Documents:** `documents` subcollection on the record (type contract, id,
  pay, certificate, other; name, date, optional expiry, file details). Files in
  Storage under `organizations/{orgId}/employees/{employeeId}/documents/{type}/`,
  PDF or pictures up to 10 MB. The browser uploads (storage.rules: owners and
  administrators), then `employeeAction` `addDocument` checks and records the
  file; replace = new file, old one deleted. Files open in the browser through
  Storage, so storage.rules decide: owners and administrators all types,
  managers all but pay and ID, the employee their own contract.
- **Onboarding:** template in `organizations/{orgId}/settings/onboarding` (up to
  30 steps, each may be marked "employee does this"; a default until the
  organization saves its own), copied onto each new record; ticks record who
  and when; progress shows on the Employees list. Zebron ticks two steps,
  known by their wording: "Zebron account connected" follows the link between
  record and account (worked out when read, not stored), and "Training
  assigned" is stored when a course is assigned to the person, or when a
  record is made or linked for somebody who already has one.
- **Employee's own view:** **My employment** (`/jobs/employment`) for the person
  whose account is on the record (`userId`, from the application, or linked
  when the record's email is the person's verified sign-in email). Job,
  dates, contract, checklist; no pay; no email.
- **Retention:** `employeeRetentionCleanup`, daily, deletes records (with
  documents and files) whose `deleteAfter` has passed, and writes an audit
  entry.
- Error IDs ZPLT-EMP-001 to 006 (ZEB-PLT-ERR-001).
- Not done: phase 4 (payments), expiry reminders, electronic signatures.

## 11. Phase 3 as built (23 December 2026)

- **Where:** **Offer letter** on an application at Offer or Hired (Manage
  jobs → Applications for organizations; Admin → Jobs → Applications for
  Zebron's own jobs). It opens a window with the form, a live preview and the
  actions.
- **Form:** language (English or French), candidate name, job title, type,
  start date, pay (amount, FCFA or USD, per hour, month or year; optional),
  place of work, manager, reply-by date, extra terms, signatory name and title,
  employer name and address. Prefilled from the job, the application and the
  organization (name, address, logo from the company page, default language);
  start date today + 14 days, reply by today + 7 days.
- **Output:** **Print or save as PDF** (a standalone page printed by the
  browser) and **Download for Word (.doc)**. The letter shows the employer's
  name, logo and address, an acceptance block, and never claims legal review;
  the window says it is a template to check against local labour law.
- **Sending by hand** (section 12 adds Send by email): **Copy email address**, **Open my email** (a mailto
  with the subject only), **Mark as sent** (date, optional note; records who)
  and **Not sent after all**.
- **Storage:** `jobOfferLetters/{applicationId}`, server-only (no Firestore
  rule, so every browser is refused; rules test in
  `tests/firestore/job-applications.rules.test.ts`). One current version:
  saving replaces it, raises `revision` and clears the sent record. A small
  summary (revision, language, sent date and name) sits on the application's
  `jobApplicationReviews` document for the list.
- **Access (in `jobApplicationAction`):** owners and administrators (and
  platform administrators for Zebron's jobs) write and edit letters, since
  they set pay. Managers open, print, download and mark as sent; they see pay
  only inside the saved letter, and get no draft before an owner or
  administrator has saved one. Candidates and other organizations cannot
  read letters. Every save and sent mark is in the audit log.
- **Create employee:** on a Hired application with a letter, the employee
  form takes the letter's job title, type, start date and manager, and the
  pay when the person may see pay (owners and administrators).
- Error IDs ZPLT-OFR-001 to 004 (ZEB-PLT-ERR-001).
- Not done: the letter is not copied into the employee's documents
  automatically (upload the signed copy as a Contract document); no
  electronic signature.

## 12. Send by email as built (released on 1 January 2027)

- **What the person does:** **Send by email** in the offer letter window. Zebron
  shows the candidate's address in large letters, the sender, where replies go,
  the message and the PDF. **Send the letter** sends it and records it as sent.
- **Senders:**

| Sender | When | Replies go to |
| --- | --- | --- |
| A departmental mailbox (HR, RH, recruitment... chosen first) | The organization has the Mailbox and the person may use that mailbox | `{mailbox}.{slug}@zebron.org` |
| The organization | It has the Mailbox | `{slug}@zebron.org` |
| The organization, without the Mailbox | The person's own email address is confirmed | The person's sign-in address |
| Zebron | Zebron's own jobs, platform administrators | `contact@zebron.org` |

  Every email leaves from `noreply@zebron.org` with the sender's name.
  Employees have no Zebron address, and an organization's own domain is not
  supported.
- **Recipient:** always the address on the application. The browser sends the
  address it showed only so that a change is noticed.
- **The email** is short, in the letter's language, and never mentions the pay.
  The letter is attached as a PDF, made on the server from the saved revision
  with jsPDF (no outside service). Characters Times cannot show are refused
  (ZPLT-OFR-006). The logo is used when it is a PNG or JPEG in Zebron's storage.
- **Limits a day:** 3 emails per letter, 20 letters per organization, and the
  free email allowance less 10 kept for sign-in emails.
- **Records:** `jobOfferLetters/{id}/emails/{requestId}` keeps each email exactly
  as sent, PDF included, server-only. The letter lists the last 10. Saving a new
  revision keeps them. It is not copied to the mailbox's **Sent**, whose staff may
  not see pay. The audit log says who sent which revision from which sender.
- **Never twice:** one request number per confirmation, kept by Zebron and given
  to Resend as the Idempotency-Key with the same content.
- **Returned emails:** Resend calls `receiveInboundEmail` for `email.bounced`,
  `email.failed` and `email.suppressed`; the letter shows **Not delivered** and the
  sender gets a notification. These three events must be switched on for the
  webhook in the Resend dashboard, or nothing is shown.
- **Staging:** an address that is not allowed gets no email; the window says so
  and the record says **Test, no email left**.
- **Cost:** sending is one function run, about 10 reads and 8 writes, and 1 email of
  the allowance (a reply is another). Nothing runs in between.
- **Retention:** kept as long as the letter; no automatic deletion yet (to decide,
  ZEB-PLT-SEC-002). Resend keeps its copy for 30 days.
- Error IDs ZPLT-OFR-005 to 007 (ZEB-PLT-ERR-001).

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-22 | Zebron platform team (written with Claude) | First draft, after Apply on Zebron, organization applications and interviews were built |
| 1.0 | 2026-12-22 | Zebron platform team (written with Claude) | Approved by the owner; decisions recorded in section 9 |
| 1.1 | 2026-12-22 | Zebron platform team (written with Claude) | Phase 2 built (section 10): documents, onboarding checklists, My employment, daily retention clean-up; checklist kept on the record. Approved by the Zebron owner on 1 January 2027 |
| 1.2 | 2026-12-23 | Zebron platform team (written with Claude) | Decision 4 recorded (letter generated, sent manually, no email); phase 3 built (section 11): offer letters. Approved by the Zebron owner on 1 January 2027 |
| 1.3 | 2026-12-31 | Zebron platform team (written with Claude) | Onboarding: the account and training steps tick themselves; Assign training? (asked by the owner on 31 December 2026). Approved by the Zebron owner on 1 January 2027 |
| 1.4 | 2027-01-01 | Zebron platform team (written with Claude) | Decision 4 changed by the owner: Send by email (section 12). Released on 1 January 2027 (ZEB-PLT-RN-172). Approved by the Zebron owner on 1 January 2027 |
