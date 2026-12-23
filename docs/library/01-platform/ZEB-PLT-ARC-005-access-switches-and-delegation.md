---
id: ZEB-PLT-ARC-005
title: "Platform: Access switches and delegation (design)"
application: Platform
type: Architecture
version: 1.4
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-22
last_reviewed: 2026-12-23
next_review:
classification: Internal
language: en
---

# Access switches and delegation: design

**Application access (section 4.1, decision 5) is approved** by the Zebron owner
(23 December 2026, "Approve it"); it is built after phase 3 of Assets & Inventory.
**The rest is a draft for the owner's approval** (decisions 1 to 4). This document answers the owner's request
of 22 December 2026: let administrators easily delegate tasks and roles to
others with simple configuration, and let them narrow what a role (for
example managers) may do, for a while, per module or application, "without
changing the backend rules". It is the **policy** part (section 6) of the
configuration foundation, ZEB-PLT-ARC-003, and keeps that document's rule:
**permissions are enforced on the server; screens only show or hide.**

## 1. Goal

An organization's owner or administrator should be able to say, in a few
clicks and without asking Zebron:

- "Managers can't see job applications" (for everyone with that role);
- "Paul can't use Point of Sale until 15 January" (for one person, with an
  end date);
- "Grace manages our jobs" (one task given to one person, without making
  her an administrator).

Zebron's own platform administrators should, later, be able to give a staff
member some Admin pages (Support, Jobs) without full platform rights.

## 2. The one constraint that shapes the design

A switch that only hides buttons is **not** control. Zebron runs in the
browser; anyone signed in can call Firestore and Cloud Functions directly
with their own token. If the server rules still allow a manager to read job
applications, hiding the page stops honest people, not a determined one.

So the configuration is simple, **but the server reads it too**: the same
switches that hide a page also make Cloud Functions and the most sensitive
Firestore rules refuse. "Without changing the backend rules" holds in the
sense the owner meant: once this is built, changing who may do what is a
setting, never a code change or a redeploy.

## 3. Principles

1. **Roles set the ceiling.** Owner, admin, manager, staff and member keep
   their meaning and their limits in the rules. Nothing in configuration
   can give a person more than their role's ceiling, except an explicit,
   bounded delegation (section 5).
2. **Switches only narrow.** A role switch or a person switch can only take
   capabilities away.
3. **You can't pass on what you don't have.** A delegation is limited to
   capabilities the person giving it holds, and never owner-only powers.
4. **Everything can be time-limited.** Each switch and delegation may have
   an end date; it then lifts itself.
5. **Every change is recorded** in the organization's audit log (who, what,
   for whom, until when), and shown to the person affected.
6. **One list of capabilities** is shared by the screens, the Cloud
   Functions and the rules, so they cannot disagree.

## 4. Capabilities

A **capability** is a named thing a person may do, grouped by application.
The list lives in code (shared by app and functions), like the settings
register of ARC-003. First list (phase 1):

| Capability | Meaning | Default ceiling |
| --- | --- | --- |
| `members.invite` | Invite people, change roles below one's own | admin |
| `members.view` | See the members list | manager |
| `branding.edit` | Logo, colours, page texts | admin |
| `billing.view` | Contract & Billing | owner |
| `banners.manage` | Dashboard banners | manager |
| `jobs.manage` | Post, edit, close the organization's jobs | admin |
| `jobs.applications` | See applications and CVs, set status, schedule interviews | manager |
| `mailbox.use` | Organization mailbox | manager |
| `learning.admin` | Courses, training groups, learning reports | manager |
| `pos.use` | Point of Sale: sell | staff |
| `pos.manage` | Point of Sale: products, prices, reports | manager |
| `appointments.manage` | Bookings, services, staff hours | manager |
| `audit.view` | Audit log | admin |
| `moderation` | Community moderation for the organization | manager |

Owner-only capabilities (`billing.*`, transfer ownership, close the
organization) can never be switched off for the owner nor delegated.

An application the organization hasn't switched on gives no capability,
whatever the role (unchanged: `organizations/{id}/applications/{appId}`).

### 4.1 Access to each application (owner's request, 23 December 2026)

The owner asked that partner administrators control access to the applications in
their workspace: whether the card is seen, whether it opens, and who may add,
edit and delete. Each application therefore gets the same four capabilities:

| Capability | Meaning |
| --- | --- |
| `<app>.see` | The card on the dashboard and the line in the Workspace menu |
| `<app>.open` | Open the application and read what the role may read |
| `<app>.edit` | Add and change records |
| `<app>.delete` | Delete, archive or retire records |

For each one, the administrator chooses **the lowest role that has it**: Member,
Staff, Manager, Administrator or Owner. Rules:

- Each needs the one before it: without **see** there is no **open**, without
  **open** no **edit**, without **edit** no **delete**.
- A choice can only make access stricter than today's role rules, never wider
  (section 3, principle 1). Choices wider than that are greyed out, with the reason.
- Nothing changes until an administrator changes it: the starting values are
  today's rules.
- Where an application has no such action (stock movements and sales are never
  deleted, only corrected), the choice is not shown.
- Named people are exceptions to the role (person switches, section 5).

**Where it is enforced.** `see` only changes the screens: it is tidiness, not
security. `open`, `edit` and `delete` are refused by the server. Applications
that write through Cloud Functions (Assets & Inventory, reviews) check it there.
Applications the browser writes to directly need rules: Zebron POS in its own
database, which has its own rules limit; Community, Learning, Knowledge Center and
Blog in the main database, where little room is left (section 10). So the work
goes one application at a time, and a choice appears on the screen only when the
server enforces it for that application.

**Order proposed:** 1. Assets & Inventory and Zebron POS, where money and stock are
at stake; 2. Knowledge Center and Blog; 3. Learning and Community.

**The till without internet:** a till that is offline keeps the last access it knew,
so a restriction reaches it when it is online again.

### 4.2 Application access as built (first two applications)

Built for Zebron POS and Assets & Inventory; on zebron.org since 23 December 2026 (ZEB-PLT-RN-100).

- **Where it is saved:** `organizations/{org}/applications/{app}.access = { see, open, edit, delete }`,
  role ranks 1 (member) to 5 (owner), not in `organizationAccess`: the screens already load this
  record, so there is no extra read and no new rule. Only `updateApplicationAccess` writes it.
- **Defaults:** POS 1, 2, 3, 3; Assets & Inventory 1, 2, 3, 4. A saved level lower than the default is ignored.
- **Enforcement:** `pos-tenants.ts` copies the levels to `tenants/{org}.access` in the `zebron-pos`
  database, a document its rules and `inventoryAction` already read.
- **What a limited person can do:** below **open**, what every member has (own equipment and
  requests); below **edit**, what staff have, also for reading; below **delete**, no retiring,
  disposing or losing. The owner is never limited. People below **edit** are not asked to approve purchases.
- **Sales are never lost:** sending a sale (sale, stock, movement, receipt number) still needs only
  the role, because a till may hold sales made without internet before the limit. The till itself
  closes, and all reading and managing is refused.
- **Owner only:** an administrator can't choose or undo "Only the owner".

## 5. The three settings

Stored in one document per organization, `organizationAccess/{orgId}`
(written only by a Cloud Function, `updateOrganizationAccess`):

```text
roleOff:    { "org_manager": ["jobs.applications", "mailbox.use"] }
personOff:  { "<uid>": [{ cap: "pos.use", until: <timestamp|null> }] }
delegated:  { "<uid>": [{ cap: "jobs.manage", until: <timestamp|null>, by: "<uid>" }] }
updatedAt, updatedBy
```

- **Role switches** (`roleOff`): a capability is off for everyone with that
  role.
- **Person switches** (`personOff`): off for one person, optionally until a
  date.
- **Delegation** (`delegated`): one person gets one capability above their
  role. Allowed only when the giver holds it, it isn't owner-only, and the
  receiver is at least `org_staff` (members can't hold management tasks).

**Effective capabilities** of a person = (role's defaults) − (role
switches) − (person switches) + (delegations), each with its end date
respected. One function computes this, `effectiveCapabilities()`, used by
both the app and Cloud Functions.

## 6. How the server reads it

### 6.1 Cloud Functions (most actions)

Most sensitive organization actions already go through callables
(`companyJobAction`, invitations, contract requests, POS, appointments).
`loadOrganizationCaller` gains a capability check:
`requireCapability(caller, "jobs.applications")`. It reads
`organizationAccess/{orgId}` once per call (cached in the function instance
for 60 seconds). This is the main enforcement and costs one read per call.

### 6.2 Firestore rules (what the browser reads directly)

Reading `organizationAccess` in rules on every request would cost reads and
rules size (the compiled rules are close to Firebase's limit, ARC-002). So
the switches that matter for direct reads are **copied onto the sign-in
token**, like roles already are (`zorg`):

```text
zoff = { "<orgId>": "ja,mb" }   // short codes of capabilities switched off for this person
zdel = { "<orgId>": "jm" }      // short codes delegated to this person
```

- Codes are two letters (`ja` = jobs.applications), so a person in several
  organizations stays within the 1000-byte claims limit; when it doesn't
  fit, the rules fall back to reading the document (as for `zorg`).
- The claims function (`user-claims.ts`) recomputes them when the access
  document or a membership changes, and the app refreshes the token at once
  (as today for role changes, through `userClaims/{uid}`).
- End dates: a scheduled function (hourly) removes expired entries, which
  recomputes the claims. A switch can therefore last up to an hour longer
  than its end date; the screens already honour the date exactly.
- Rules use one helper, `capOff(orgId, code)`, only where the browser reads
  sensitive data directly (for example job applications, mailbox messages,
  audit log). Elsewhere the callable check is enough.

### 6.3 Screens

`AccessService.can(orgId, capability)` reads the same effective
capabilities, hides menu items and pages, and shows a short note on the
page instead of an error ("Your organization's administrator has turned this
off for your role.").

## 7. What the owner or administrator sees

**Administration → Roles & access** (new tab next to Staff & Access
Management):

1. **By role:** a table, capabilities down the side, roles across. Each cell
   is a switch, on by default up to the role's ceiling; cells above the
   ceiling are greyed out with the reason.
2. **By person:** pick a member, see their effective access, switch things
   off for them, optionally **until** a date, or **delegate** a task (only
   tasks you hold; owner-only ones aren't offered).
3. **Changes** list: the latest changes from the audit log, with who and
   when.

The affected person sees, on their profile's **My access** card, what was
switched off or delegated to them, and until when.

## 8. Zebron staff (phase 3)

The same model for the platform: today a person is either a platform
administrator (`zpa`) or not. Phase 3 adds staff capabilities
(`admin.support`, `admin.jobs`, `admin.resources`, `admin.users`,
`admin.backups`...), a `zstaff` claim with their codes, and an
**Admin → Staff access** page for platform administrators. The Admin pages
and their callables check the capability instead of `zpa` alone. Full
platform administrators keep everything.

## 9. Phases

| Phase | What | Size |
| --- | --- | --- |
| 1 | Capability list; `organizationAccess` with role and person switches and end dates; `updateOrganizationAccess`; `requireCapability` in the organization callables; **Roles & access** tab (by role, by person); My access card; audit entries; docs | 2–3 weeks |
| 2 | Delegation (`delegated`), token codes `zoff`/`zdel`, rule helper `capOff` for directly-read data (job applications, mailbox, audit log); hourly expiry | 1–2 weeks |
| 3 | Zebron staff capabilities and Admin → Staff access | 1–2 weeks |

Each phase's documentation lists exactly which actions it covers, so nobody
relies on a switch that isn't enforced yet.

## 10. Cost

- One extra Firestore read per organization callable (cached 60 s per
  instance), and a write per settings change. No extra reads for direct
  browser reads once phase 2 puts codes on the token.
- Rules: one small helper and a handful of calls; within the remaining room
  (14,893 bytes compiled, measured on 23 December 2026, ZEB-PLT-ARC-006 §11).
- Claims: a few bytes per organization.

## 11. Risks

| Risk | How it's handled |
| --- | --- |
| A switch shown as "off" isn't enforced everywhere | Section 9: each phase lists what it covers; the screens say "Hidden here; also blocked on the server" only for covered capabilities |
| Token not refreshed after a change | `userClaims/{uid}` listener refreshes it at once; revoke refresh tokens when access is reduced (as today) |
| Claims grow past 1000 bytes | Two-letter codes; fallback to a document read, as for `zorg` |
| Administrators lock themselves out | Switches can't apply to the person changing them or to the owner; the owner can always undo |
| Too many settings | A fixed, short capability list; new capabilities only with a feature |

## 12. Decisions for the owner

1. Approve the capability list in section 4 (and its default ceilings), or
   change it.
2. Should **delegation** (section 5) be offered from phase 1, or after role
   and person switches have been used for a while (recommended: phase 2)?
3. May **administrators** change switches, or only the **owner**?
   Recommended: owners and administrators, with administrators unable to
   change switches about other administrators.
4. Start phase 3 (Zebron staff) only when there is a second Zebron staff
   member.
5. Application access (section 4.1): approve the four levels, chosen as the
   lowest role for each application, starting with Assets & Inventory and Zebron
   POS. **Decided (23 December 2026): approved**, built first, before the other
   switches, after phase 3 of Assets & Inventory.

## 13. What is built

Application access for Zebron POS and Assets & Inventory (section 4.2). Nothing else yet. Related, already built: organization roles and their ranks
(`functions/src/organization-caller.ts`, rules helpers
`isOrganizationAdmin`, `isOrganizationManagerOrAbove`), roles on the sign-in
token (`functions/src/user-claims.ts`, claims `zv`, `zpa`, `zorg`), and
organization applications (`organizations/{id}/applications/{appId}`).

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-22 | Zebron platform team (written with Claude) | First draft, from the owner's request for simple delegation and access switches |
| 1.1 | 2026-12-23 | Zebron platform team (written with Claude) | §4.1 and decision 5: see, open, edit and delete for each application, by lowest role, from the owner's request; room left in the rules corrected |
| 1.2 | 2026-12-23 | Zebron owner (written with Claude) | Decision 5 approved ("Approve it"): application access by lowest role. Decisions 1 to 4 stay open |
| 1.3 | 2026-12-23 | Zebron platform team (written with Claude) | §4.2: application access as built; levels saved on the application's own record; sales always accepted |
| 1.4 | 2026-12-23 | Zebron platform team (written with Claude) | What ZEB-PLT-RN-100 released is no longer marked as being tested. Owner approval needed |
