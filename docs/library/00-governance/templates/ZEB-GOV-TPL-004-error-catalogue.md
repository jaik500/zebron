---
id: ZEB-<AREA>-ERR-001
title: <Application>: Error catalogue
application: <Zebron POS | Appointments | Platform>
type: Error catalogue
version: 0.1
status: Draft
owner: <team or role>
approved_by:
approved_on:
created: <YYYY-MM-DD>
last_reviewed:
next_review:
classification: Internal
language: en
---

<!--
Template ZEB-GOV-TPL-004: error catalogue (and troubleshooting handbook).
One entry per error ID. The ID is shown in the application's message, so a
person can read it to support. Rules: ZEB-GOV-STD-001 §11.
Severity: Critical (money, sales or data at risk, or many organizations
stopped), High (one organization cannot do its main work), Medium (workaround
exists), Low (cosmetic or rare).
The user-facing part of each entry ("What the person sees" and "What the
person can do") may be copied into Public manuals; the rest stays internal.
-->

# <Application>: Error catalogue

## Index

| Error ID | Problem | Severity |
| --- | --- | --- |
| <ZPOS-SYNC-001> | <Sales are not being sent> | <High> |

---

## <ZPOS-SYNC-001>: <Sales are not being sent>

| Field | Value |
| --- | --- |
| Application | <Zebron POS> |
| Severity | <High> |
| Message shown | "<exact text, including (ZPOS-SYNC-001)>" |
| Where | <page or screen> |
| Since | <version or date> |

**What the person sees:** <symptom in their words>.

**What the person can do:**
1. <first thing to try, safe for anyone>

**Possible causes:**
- <cause 1>
- <cause 2>

**Diagnostic steps (support):**
1. <check, and where: screen, Firestore document, function log, console page>
2. <check>

**Resolution:**
1. <fix for each cause>

**Must never happen:** <for example: a sale is sent twice, or deleted before it is sent>.

**Escalation:** <when to involve a developer, and what to send: error ID, time,
organization, device, screenshot>.

**Related:** <knowledge article slugs, SOPs, other error IDs>.

---

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | <YYYY-MM-DD> | <author> | First draft |
