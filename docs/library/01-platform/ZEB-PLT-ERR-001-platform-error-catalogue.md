---
id: ZEB-PLT-ERR-001
title: "Zebron platform: Error catalogue"
application: Platform
type: Error catalogue
version: 0.1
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

---

## ZPLT-INS-001: The Management dashboard cannot load its numbers

| Field | Value |
| --- | --- |
| Application | Platform (Admin → Management dashboard) |
| Severity | Low (no visitor is affected; visits keep being counted) |
| Message shown | "The management dashboard is not available right now (ZPLT-INS-001)." |
| Where | /admin/insights, and "Not available" on the Admin dashboard's Visitors this week and Speed cards |
| Since | 2026-12-22 (guide edition 366) |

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

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-22 | Zebron platform team (written with Claude) | First draft: ZPLT-INS-001 |
