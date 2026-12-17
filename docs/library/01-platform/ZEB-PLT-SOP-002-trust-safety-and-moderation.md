---
id: ZEB-PLT-SOP-002
title: "SOP: Trust, safety and moderation"
application: Platform
type: SOP
version: 0.2
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-07
last_reviewed:
next_review:
classification: Internal
language: en
---

# SOP: Trust, safety and moderation

**Draft.** It describes how reports are handled today and how the procedure
grows as enforcement tools are built (ZEB-GOV-POL-001 section 8). Steps
marked **[to be built]** cannot be done in Zebron yet; until they are, do
them as the "Today" line says.

## 1. Purpose

Handle reports and policy violations on Zebron the same way every time:
quickly for serious harm, fairly, with a record of every decision, and with a
way to appeal.

## 2. When to use it

- A member reports a post or comment (RondConnect, or an organization's
  community).
- Someone writes to the contact page about content, an account, a scam, a
  threat or an impersonation.
- A moderator or administrator notices a violation themselves.
- A member appeals a decision.

For an outage, a data leak or a security breach, use the incident management
SOP (ZEB-OPS-SOP-002) instead; a leak of personal data found while moderating
becomes an incident.

## 3. Roles and permissions

| Role | Scope | Can do today |
| --- | --- | --- |
| Platform administrator | Public RondConnect, and every scope | Moderation page: hide, remove or dismiss reported posts; remove and restore posts; directory rebuild; Network Exclusion Rule (**Add to separated members** on a member's profile; its audit record is [to be built]) |
| Organization manager or above | Their organization's community | Moderation page for their organization's reports |
| Community moderator | A joinable community [to be built, plan 1d] | Their community's reports |
| Owner | Everything | Decides level 5 (permanent closure), appeals of level 4 and 5, and anything involving the law or the police |

Nobody moderates a case they are personally involved in; pass it to another
moderator or the owner.

## 4. Before you start

- Open the moderation page: /admin/community/moderation as a platform
  administrator, or /partner/org/{organization}/community/moderation as an
  organization's manager.
- Have the policies at hand: Terms of Use (ZEB-PLT-POL-001) and RondConnect
  Community Standards (ZEB-RCN-POL-001), and the version in force when the
  content was posted.

## 5. Steps

### 5.1 Triage (within 24 hours of the report)

Sort every report into one of three priorities:

| Priority | Examples | Act within |
| --- | --- | --- |
| **Critical** | Sexual content involving a minor; a credible threat to someone's life; someone in immediate danger; non-consensual intimate images; a large ongoing scam | At once (same hour where possible) |
| **High** | Harassment of a person, impersonation, fraud, publishing private information, sexually explicit content | 24 hours |
| **Normal** | Spam, misleading information, copyright, off-topic or low-quality content | 72 hours |

The report reasons in RondConnect today are spam, harassment, inappropriate,
misinformation and other; read the details and the content itself, not only
the reason.

### 5.2 Critical cases

1. Hide or remove the content at once (moderation page: **Hide** or
   **Remove**).
2. Do not copy, download or forward sexual content involving a minor. Record
   only the post's identifier, the account and the time.
3. Tell the owner immediately. The owner decides on reporting to the
   authorities [Cameroon: to be confirmed with the lawyer; United States:
   NCMEC CyberTipline for child sexual abuse material] and on closing the
   account.
4. Restrict the account. **[to be built]** Today: the owner disables the
   account in Firebase Authentication and notes why.

### 5.3 Investigate

1. Read the reported content in context (the whole post, the thread, earlier
   posts by the same person).
2. Identify the rule: which policy, which section, which version.
3. Check the person's history: earlier warnings and decisions. **[to be
   built: violation history.]** Today: search the moderation page and your
   notes.
4. Consider severity, intent, harm, repetition and evidence. When unsure,
   ask a second moderator.

### 5.4 Decide and act

| Level | Enforcement | Typical case | How today |
| --- | --- | --- | --- |
| 0 | No violation | Disagreement, criticism | **Dismiss** the report |
| 1 | Warning | First minor violation | Message the person through RondConnect chat from the Zebron account [to be built: a formal warning notice] |
| 2 | Content restriction | Repeated spam, misleading content | **Hide** (only the author and moderators see it) or **Remove** |
| 3 | Temporary feature restriction | Repeated harassment | [to be built: restrict posting, messaging or selling for a set time] |
| 4 | Temporary suspension | Serious or repeated violations | [to be built] Today: the owner disables the account and re-enables it on the end date |
| 5 | Permanent closure | Severe fraud, exploitation, repeated serious violations | Owner only. Disable the account; delete data as the Privacy Policy states, keeping what the law requires |

These are guidelines, not automatic penalties. A first violation can go
straight to a higher level when the harm is serious.

### 5.5 Record the decision

Every decision is recorded: the content or account, the report, the rule
and policy version, the level and action, who decided, when and why.
**[to be built: an enforcement record in Firestore, written by the server,
shown in the Control Center.]** Today: the moderation page keeps the
report's status; write the rule and the reason in the admin log [location to
be agreed].

### 5.6 Tell the person

For levels 1 to 5, tell the person what was decided, which rule it was
under, and how to appeal. Do not reveal who reported them.

### 5.7 Appeals

1. The person writes through the contact page [to be built: an appeal link in
   the notice] within 30 days.
2. A different moderator from the one who decided reviews it; the owner
   reviews appeals of levels 4 and 5.
3. Uphold, change or reverse; **Restore** a removed post if reversed.
4. Tell the person the outcome and record it with the original decision.

## 6. Done when

- The report is dismissed or acted on, and its status shows it.
- The decision is recorded with the rule, the level and the reason.
- The person is told (levels 1 to 5), and any appeal is answered.

## 7. Exceptions

- **Legal requests** (police, courts): pass to the owner; do not reply or
  hand over data yourself.
- **Organization communities:** the organization's managers moderate their own
  community; platform administrators step in only for platform-wide
  violations (sections 4 and 5 of the Community Standards, fraud, threats).
- **Public figures and news:** criticism of public figures is allowed;
  threats and private information are not.
- **Network Exclusion Rule:** marking a member as a Separated member is an
  administrative visibility setting, not a penalty; it is recorded the same
  way but is not a violation.

## 8. Escalation

| Situation | To whom |
| --- | --- |
| Critical case | Owner, at once |
| Level 4 or 5, or a moderator disagrees | Owner |
| Possible legal liability, police, court order | Owner, then the lawyer |
| Personal data leaked | Incident management (ZEB-OPS-SOP-002) |

## 9. Related documents

- ZEB-GOV-POL-001 Governance and User Policy Framework
- ZEB-PLT-POL-001 Terms of Use (draft)
- ZEB-RCN-POL-001 RondConnect Community Standards (draft)
- ZEB-PLT-SEC-004 Privacy Policy (draft)
- ZEB-OPS-SOP-002 Incident management
- ZEB-PLT-UM-002 Platform administrator manual (moderation page)

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-07 | Zebron platform team (written with Claude) | First draft |
| 0.2 | 2026-12-17 | Zebron platform team (written with Claude) | Separated members (Restricted Network before) exists on the profile page |
