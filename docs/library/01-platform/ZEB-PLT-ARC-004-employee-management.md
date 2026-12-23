---
id: ZEB-PLT-ARC-004
title: "Platform: Employee management after hiring (design)"
application: Platform
type: Architecture
version: 1.1
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2026-12-22
created: 2026-12-22
last_reviewed: 2026-12-22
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
| Offer, Hired | Status only | No offer letter, no record after hiring |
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
3. **Offer letter.** Optional: an offer letter from a template, sent from
   the application at the **Offer** step (this is an email, so it needs the
   owner's decision; today the only email after applying is the interview
   invitation).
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
4. **Offer letter by email (phase 3):** decide later.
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
  and when; progress shows on the Employees list.
- **Employee's own view:** **My employment** (`/jobs/employment`) for the person
  whose account is on the record (`userId`, from the application, or linked
  when the record's email is the person's verified sign-in email). Job,
  dates, contract, checklist; no pay; no email.
- **Retention:** `employeeRetentionCleanup`, daily, deletes records (with
  documents and files) whose `deleteAfter` has passed, and writes an audit
  entry.
- Error IDs ZPLT-EMP-001 to 006 (ZEB-PLT-ERR-001).
- Not done: phase 3 (offer letter, needs the owner's decision on email),
  phase 4 (payments), expiry reminders, electronic signatures.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-22 | Zebron platform team (written with Claude) | First draft, after Apply on Zebron, organization applications and interviews were built |
| 1.0 | 2026-12-22 | Zebron platform team (written with Claude) | Approved by the owner; decisions recorded in section 9 |
| 1.1 | 2026-12-22 | Zebron platform team (written with Claude) | Phase 2 built (section 10): documents, onboarding checklists, My employment, daily retention clean-up; checklist kept on the record. Owner approval needed |
