---
id: ZEB-PLT-ARC-003
title: "Platform: Configuration and automation foundation (design)"
application: Platform
type: Architecture
version: 1.2
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2027-01-01
created: 2026-12-22
last_reviewed: 2026-12-22
next_review: 2027-06-22
classification: Internal
language: en
---

# Configuration and automation foundation: design

**Approved by the owner on 22 December 2026** ("Approve, start phase 1"),
with the name Zebron Ecosystem Foundation (ZEF). Phase 1 is partly built:
see section 13. This document answers the owner's proposal of 22 December 2026 for a "Zebron
Configuration & Automation Ecosystem" (working name **Zebron Ecosystem
Foundation**, ZEF). It keeps that proposal's goals and principles and sets an
order of work that fits Zebron's code, costs and security model as they are
today (commit `278b8bd`).

## 1. Goal

Zebron should adapt to new countries, industries and organizations mostly by
**configuration**, not by rewriting applications. A new country (Ghana, for
example) should mostly mean a new **country profile**. A new kind of
organization should start from a **suggested set of applications and
settings**, not from a separate version of the code.

The proposal's principles are adopted:

1. **Configuration over customization**, for the variations Zebron supports.
2. **Automation over manual work**, where a process repeats.
3. **Modular applications** that share platform services.
4. **Country adaptability** through country profiles.
5. **Extensibility** without destabilizing what exists.

Three ideas stay separate:

| Idea | Question it answers | Where it lives |
| --- | --- | --- |
| Configuration | What is available? | Configuration register and resolver (section 4) |
| Policy | What is allowed? | Firestore rules and Cloud Functions (section 6) |
| Automation | What should happen? | Automation steps, later Automation Studio (section 7) |

And one rule above the others: **configuration never replaces proper
application design.** Stable business logic stays in code; configuration
controls the variations Zebron has chosen to support.

## 2. What Zebron already has

The foundation starts from existing pieces, not from nothing:

| Piece | Where | What it does today |
| --- | --- | --- |
| Country list | `src/app/core/country/country.ts` (`ZEBRON_COUNTRIES`) | US and Cameroon: name, currency, time zone, default language, phone code |
| Organization country | `organizations/{id}.country` (`functions/src/organization-country.ts`) | The country an organization operates in |
| Application catalogue | `src/app/core/registries/application-catalog.ts`, `application.registry.ts`, `ApplicationRegistryService` | Applications Zebron offers, with category, availability and provisioning |
| Organization applications | `organizations/{id}/applications/{applicationId}` | Which applications an organization has, with a status (`selected`, `active`, `suspended`...); the rules read it (for example Test Center, mailbox) |
| Platform settings | `platformConfig/helpAssistant`, `aiEngineConfig/settings`, `rewardProgram/current`, `contentChecks/latest` | One document per feature, each with its own admin page and rule |
| Change history | Audit log | Who changed what, for administrator actions |
| Events | Firestore triggers on Cloud Functions | Functions run when documents are created or changed |

What is missing is the **shared shape**: settings are spread across separate
documents and constants, each feature resolves its own defaults, and country
knowledge is partly hard-coded. The help assistant showed the cost on
22 December 2026: asked about jobs in Douala, it answered that Zebron focuses
on Washington DC, Maryland and Virginia, because its description of Zebron is
written into its code.

## 3. Limits the design must respect

1. **Firestore rules size.** Compiled rules must stay under 256,000 bytes;
   about 23,000 bytes are left (ZEB-PLT-ARC-002). A request may evaluate at
   most 1,000 expressions, and organization dashboards are close to it. The
   foundation must add very little to the rules.
2. **Reads cost money and time.** Every Firestore read is billed, and pages
   must stay quick on phones in Cameroon. Configuration must cost **one read
   per page**, not one per layer.
3. **Security lives on the server.** Anything in the browser can be changed
   by the person using it. Only Firestore rules and Cloud Functions can
   refuse an action.
4. **Small team.** Zebron is built by its owner with an AI assistant. Every
   layer added must be maintained, documented (knowledge articles, manuals)
   and tested.

## 4. Configuration register and resolver (phase 1)

### 4.1 Layers

```
Zebron platform  →  Country  →  Industry template  →  Organization  →  User preferences
```

- **Platform:** global defaults and security baselines.
- **Country:** languages, currency, time zone, phone format, emergency and
  help numbers, payment methods offered, applications and features available
  there, how jobs are filtered, how the assistant describes Zebron.
- **Industry template:** suggested applications and settings, applied
  **once** when an organization is set up (section 5). Not a live layer.
- **Organization:** applications switched on, features, branding, language,
  policies chosen within what the country and platform allow.
- **User preferences:** language, mode (light or dark), notifications. Already
  exist; they stay where they are.

### 4.2 Three behaviors per setting

| Behavior | Meaning | Example |
| --- | --- | --- |
| Inherited | Taken from the layer above unless changed | Currency from the country |
| Overridable | An authorized administrator may change it at their layer | An organization's default language |
| Mandatory | Lower layers cannot change it | Platform security baseline; a feature not offered in a country |

Each setting declares its behavior once, in code, beside its default.

### 4.3 Where settings live

- **Defaults in code:** `src/app/core/configuration/` (shared with
  functions through a small copied module, as `country.ts` is today), typed,
  reviewed and tested. A new setting is added with its default, behavior and
  who may change it.
- **Changes in Firestore:**
  - `platformConfig/{area}`: platform changes (the existing
    `helpAssistant` document becomes one of these areas).
  - `countryProfiles/{countryCode}`: changes to a country's defaults.
  - `organizations/{organizationId}/configuration/current`: the
    organization's own changes.
- **Resolved result:** `organizations/{organizationId}/configuration/effective`,
  written by a Cloud Function whenever a layer above changes. Pages read this
  **one** document. Visitors and members outside an organization read the
  country profile, kept in the browser for the visit.

Rules: one short `match` per collection: platform administrators write
platform and country documents; organization owners and admins write
`configuration/current` through a callable function that checks mandatory
settings; nobody writes `effective` but the function. Estimated rules cost:
under 1,500 bytes.

### 4.4 The resolver

```ts
// One way for every application to get its settings.
const settings = configuration.effective();          // browser, signal
const settings = await resolveConfiguration(orgId);  // Cloud Functions
```

Applications never combine layers themselves. The resolver applies
inherited, overridable and mandatory rules and returns typed settings.

### 4.5 First users of the register

Chosen because they fix real problems now:

1. **Help assistant:** its description of Zebron, emergency numbers and area
   wording come from the country profile (fixes the Douala answer).
2. **Emergency and help numbers** shown on Resources and in crisis answers:
   911, 988 and 211 in the United States; Cameroon's own numbers there.
3. **Job board country filter** and **currency** formats.
4. **Organization applications and features**: on/off by country and by
   organization (section 4.6).

### 4.6 Applications and features

The existing application catalogue gains:

- **availability by country** (an application may be offered in Cameroon
  before the United States);
- **features** inside an application, each with a default, a behavior
  (section 4.2) and the countries it is offered in.

Three things stay distinct: an application being **offered** (catalogue,
country), being **switched on** for an organization (organization
applications), and a person being **allowed** to use it (roles, section 6).

### 4.7 Change history

Every change to `platformConfig`, `countryProfiles` or an organization's
configuration records: the setting, previous and new value, who, when, and a
version number, in the existing audit log. Rolling back is writing the
previous value again. An approval step (save, review, publish) is added in a
later phase, first for country profiles.

## 5. Industry templates

Templates are **suggestions** applied when an organization is set up
(organization application review and provisioning, ZEB-OPS-SOP-001):
education, retail, healthcare, hospitality, technology, logistics,
agriculture, professional services. Each lists suggested applications and
starting settings. After setup, the organization's own settings are the
truth; changing a template later does not change existing organizations.
There is no separate code per industry.

## 6. Policy: what is allowed

**Permissions stay in Firestore rules and Cloud Functions.** The rules
already check membership, roles and whether an organization has an
application switched on. The foundation adds:

- a **browser helper** (`canUse(applicationId, feature)`) that reads the
  effective configuration and the person's role to **show or hide** buttons
  and pages. It never protects data; the server still checks.
- for checks the rules cannot afford (size or expression limits), **callable
  Cloud Functions** that read the effective configuration and refuse when a
  feature is off or a role is missing.

The detailed design for narrowing roles, switching tasks off per role or
person and delegating tasks is ZEB-PLT-ARC-005 (access switches and
delegation).

There is no separate policy engine service: it would duplicate the rules,
and anything only the browser checks can be bypassed.

## 7. Automation

### 7.1 Now: shared steps in code

The first automations are written as Cloud Functions built from **shared
steps**: notify a person, create a task, issue a certificate, add to a
group, email, record in the audit log. Candidates:

1. Course completed: certificate, achievement, notification, next course.
2. Organization approved: provisioning, welcome email, starting settings
   from its industry template.
3. Member joins an organization: default access, welcome, onboarding tasks.
4. Job application submitted: notify the employer, confirm to the applicant.
5. Order placed (Market, later Commerce): notify seller and buyer.

Each runs from the Firestore trigger that already exists for that document.

### 7.2 Events

Firestore triggers are Zebron's event system. A separate event log
(`ZebronEvent` documents) would double the writes for every action. It is
added **only** where several applications must react to the same thing
reliably and in order, starting with **course completed**. Event names and
formats are versioned (`course.completed` v1) from the start.

### 7.3 Later: Automation Studio

When the shared steps from 7.1 are stable and administrators ask for their
own automations, Automation Studio lets platform and organization
administrators combine them: a trigger, conditions, then actions chosen from
the steps Zebron provides. Developers still write the steps; administrators
assemble them. Studio automations run in Cloud Functions with limits per
organization (runs per day, actions per run) to keep costs and mistakes
contained.

## 8. Outside developers and extensions

**Design for it, do not build it yet.**

Decisions taken now so that it stays possible:

- application, feature and event names never change once published;
- event and configuration formats carry a version;
- organization data stays separated in every collection;
- shared steps (section 7.1) have clear inputs and outputs.

Opening Zebron to outside applications needs security review of their code,
a sandbox, a review and support process and legal terms. It is planned only
when paying organizations ask for it.

## 9. Phases

| Phase | What | Result | Depends on |
| --- | --- | --- | --- |
| 1 | Configuration register and resolver; country profiles (US, CM); assistant, emergency numbers, job country and currency read from them | A new country is mostly a profile | Owner approval of this document |
| 2 | Applications and features by country and organization; `canUse` helper | Organizations see only what they may use | 1 |
| 3 | Change history with versions in the audit log | Every settings change can be traced and undone | 1 |
| 4 | Shared automation steps; the five automations of 7.1 | Repeated processes run themselves | 1 |
| 5 | Industry templates in organization setup | New organizations start well configured | 2 |
| 6 | Event log where needed (course completed first) | Applications react to each other without being tied together | 4 |
| 7 | Approval step for country and platform changes | Changes are reviewed before publishing | 3 |
| 8 | Automation Studio | Administrators build their own automations | 4, 6 |
| 9 | Outside developers | Third-party applications and integrations | Demand from paying organizations |

Each phase is released on its own, with its knowledge articles and manuals.

## 10. Cost

- **Reads:** one `effective` document per organization page view (often
  served from the Firestore cache), one country profile per visit for
  others. Roughly what the separate settings documents cost today.
- **Writes and function runs:** only when settings change (rare).
- **Rules:** under 1,500 bytes for phase 1.
- **Automation:** one function run per trigger, as today; the event log
  (phase 6) adds one write per event where used.

## 11. Risks

| Risk | Mitigation |
| --- | --- |
| Settings for everything, hard to understand | Only supported variations become settings (section 1); each new setting needs a default, behavior and a reason |
| A wrong country change affects many organizations | Change history (phase 3), then approval (phase 7); rollback by restoring the previous value |
| The effective document is out of date | Recomputed by the function on every layer change; a nightly check compares and repairs |
| Rules size | Writes go through a callable function; the rules only check who may read |

## 12. Decisions for the owner

1. Approve the principles and the separation of configuration, policy and
   automation (section 1).
2. Approve that permissions stay in the rules and functions, with no
   separate policy engine (section 6).
3. Approve the order of phases (section 9), starting with phase 1.
4. Confirm: design for outside developers now, build it only on demand
   (section 8).
5. Name: keep **Zebron Ecosystem Foundation (ZEF)** as the name for this
   work, or choose another.

## 13. What is built

Phase 1, first part (22 December 2026):

| Part | Where |
| --- | --- |
| Settings register and resolver | `src/app/core/configuration/settings-register.ts` (copy for functions: `functions/src/settings-register.ts`; `tests/unit/settings-register.test.ts` keeps them equal) |
| Settings | `assistant.serviceArea`, `safety.emergencyNumbers`, `safety.localHelpLine`, `safety.moreHelp`, all set per country (inherited by organizations) |
| Country profiles | Defaults for US and CM in the register; changes in `countryProfiles/{code}` (anyone may read; only `updateCountryProfile` writes, for platform administrators, with an audit log entry holding the previous and new values and a version) |
| Admin page | **Admin → Configuration → Country profiles** (`/admin/configuration/countries`) |
| Browser | `ConfigurationService` (core/configuration): code defaults at once, the country's saved changes read once per visit |
| First users | Resources shows the visitor's country's emergency numbers and local helpline; the help assistant describes Zebron by country and gives that country's emergency numbers first (`countrySettings()`, functions/src/country-profiles.ts, kept 5 minutes) |

Not built yet, and why: the **organization layer** (`configuration/current`
and the `effective` document, section 4.3) waits for the first setting an
organization may change; today every setting is set per country, so pages
read the country profile directly. It comes with phase 2 (applications and
features by organization).

Cameroon's emergency numbers come from official government travel advice
(Canada: police 117, firefighters 118, medical help 119; France: gendarmerie
113). Cameroon has no national crisis or 211-style line in the defaults;
add one in Country profiles when an official number is confirmed.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-22 | Zebron platform team (written with Claude) | First draft, from the owner's proposal of 22 December 2026 and the code as of commit `278b8bd` |
| 1.0 | 2026-12-22 | Zebron owner | Approved ("Approve, start phase 1") |
| 1.1 | 2026-12-22 | Zebron platform team (written with Claude) | §13: what phase 1 built (register, resolver, country profiles, first users); organization layer moved to phase 2 |
| 1.2 | 2026-12-22 | Zebron platform team (written with Claude) | §6: points to ZEB-PLT-ARC-005 for the access switches and delegation design. Approved by the Zebron owner on 1 January 2027 |
