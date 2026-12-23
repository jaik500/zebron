---
id: ZEB-PLT-ERR-001
title: "Zebron platform: Error catalogue"
application: Platform
type: Error catalogue
version: 0.2
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-22
last_reviewed: 2026-12-22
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
| ZPLT-INS-001 | The Management dashboard cannot load its numbers | Low |
| ZPLT-EMP-001 | An employee document's file did not finish uploading | Low |
| ZPLT-EMP-002 | An employee document is not a PDF or picture, or is over 10 MB | Low |
| ZPLT-EMP-003 | Employee documents or the onboarding checklist cannot be loaded | Medium |
| ZPLT-EMP-004 | An employee document could not be saved | Medium |
| ZPLT-EMP-005 | An employee document cannot be opened | Medium |
| ZPLT-EMP-006 | My employment cannot load | Low |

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

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-22 | Zebron platform team (written with Claude) | First draft: ZPLT-INS-001 |
| 0.2 | 2026-12-22 | Zebron platform team (written with Claude) | ZPLT-EMP-001 to 006 (employee documents, onboarding, My employment) |
