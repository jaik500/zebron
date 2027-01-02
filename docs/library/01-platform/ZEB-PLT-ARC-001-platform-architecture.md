---
id: ZEB-PLT-ARC-001
title: Platform Architecture
application: Platform
type: Architecture
version: 1.2
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2027-01-01
created: 2026-12-05
last_reviewed: 2027-01-01
next_review: 2027-12-05
classification: Internal
language: en
---

# Platform Architecture

## 1. Purpose

Describe how Zebron is built: its parts, where they run, how data and access
flow between them, and the decisions behind that design. New work and new
applications (starting with Zebron POS) must fit this architecture, or this
document changes first.

## 2. Scope

The Zebron platform, its applications, environments and external services.
It describes the design. Details that change often are kept elsewhere:
the list of collections and functions is in `docs/ZEBRON-CONTEXT.md`, and
deployment steps are in ZEB-PLT-SOP-001.

## 3. Intended audience

Developers, AI assistants working on the code, and Zebron platform
administrators. After reading it they should know where a new feature
belongs, which project, database and codebase it uses, and how access is
enforced.

## 4. Summary

- **Three levels:** the Zebron Platform (shared services), Zebron
  Applications (products such as Courses, Test Center, Community, POS,
  Appointments) and Organizations (tenants that subscribe to applications).
- **One platform project per environment** (`zebron-2b49f` production,
  `zebron-staging` staging) owns identity, organizations, roles,
  entitlements and notifications.
- **Hybrid hosting for business applications** (approved 5 December 2026):
  each application gets its **own Firestore database, website and functions
  codebase** inside the platform project. Rules read tenant and role from
  the sign-in token. Zebron POS is the first one (on staging).
- **Access is enforced on the server**: Firestore and Storage rules, and the
  callable Cloud Functions. Route guards only steer navigation.
- **The website** is Angular 21 with server rendering on Firebase App
  Hosting. It is installable and works offline (service worker).

## 5. Body

### 5.1 Three levels

| Level | What | Responsible for |
| --- | --- | --- |
| 1. Zebron Platform | Shared services | Accounts and sign-in, organizations, users and roles, application catalogue and entitlements, subscriptions and billing, notifications, audit, platform administration, configuration, integrations |
| 2. Zebron Applications | Products | Learning (Courses, Test Center, Virtual Classroom, Training Groups), Community, Knowledge Center, Mailbox, Jobs and training, Tax & Pay, Appointments, POS (planned); later candidates: inventory, HR, accounting, CRM |
| 3. Organizations | Customers (tenants) | Subscribe to applications, configure them, manage their members |

### 5.2 Components

```mermaid
flowchart LR
  B[Browser / installed app] -->|HTTPS| AH[App Hosting: Angular SSR<br/>src/server.ts]
  B -->|Firebase SDK| AUTH[Firebase Auth]
  B -->|SDK, checked by rules| FS[(Firestore default database)]
  B -->|SDK, checked by rules| ST[(Cloud Storage)]
  B -->|callable| CF[Cloud Functions v2<br/>codebase default]
  AH -->|admin SDK| FS
  CF --> FS
  CF --> ST
  CF --> RS[Resend email]
  CF --> GM[Google Gemini]
  CF --> SP[Stripe]
  CF --> FB[Facebook Page]
  CF --> UJ[USAJOBS]
  POS[Zebron POS website<br/>own repository zebron-pos] -->|SDK| AUTH
  POS -->|SDK, own rules| PDB[(Firestore database zebron-pos<br/>europe-west9)]
  CF -.->|entitlement copy| PDB
```

| Component | Technology | Where | Responsible for |
| --- | --- | --- | --- |
| Website | Angular 21 (standalone, signals), Angular Material, Tailwind CSS 4 | Firebase App Hosting (Cloud Run, us-east4): backend `zebron-web` (production), `zebron` (staging) | All pages; server rendering for the public pages (home, `/cm`, `/resources`, `/jobs`, `/blog`, `/courses/catalog`, `/bootcamps` and their detail pages), the most visited kept ready in memory for up to 5 minutes; security headers; `sitemap.xml`; compact JSON endpoints (`/api/jobs/list/<country>`, `/api/directory`, `/api/home`, `/api/admin/jobs`) |
| Sign-in | Firebase Authentication (email and password, Google) | Platform project | One Zebron account for every application |
| Platform database | Cloud Firestore `(default)`, nam5 | Platform project | Users, organizations, memberships, content, learning, community, support, settings |
| Files | Cloud Storage | Platform project (production bucket `zebron-2b49f.firebasestorage.app`; staging us-east1) | Uploads, documents, backups; CORS for in-browser reading |
| Server logic | Cloud Functions v2, Node 24, TypeScript (`functions/src`), us-central1, at most 10 instances per function | Platform project, codebase `default` | Trusted writes (exams, progress, cross-organization changes), email, AI, payments, claims, audit triggers, scheduled jobs |
| Application databases | Named Firestore databases: `zebron-pos` (europe-west9, Paris; staging now, production at the POS release) | Platform project, region chosen per application | Each application's own data, with its own rules and indexes |

### 5.3 Identity, tenants and access

- **Platform role** on `users/{uid}` (`platformRole: "platform-admin"`;
  others Operator, Support, Auditor, Standard user).
- **Organization role** on `organizationMemberships/{uid}_{orgId}`.
  Ranks, each including the ones below: `org_member` < `org_staff` <
  `org_manager` < `org_admin` < `org_owner`. The document ID must be
  `userId_organizationId`.
- **Custom claims** on the sign-in token: `zv` (synced), `zpa` (platform
  admin), `zorg: { orgId: role }`. Functions keep them in step with the
  documents (`syncClaimsOnUserWrite`, `syncClaimsOnMembershipWrite`,
  `syncMyClaims`). Reducing access revokes refresh tokens; an open session
  may keep old access for up to an hour.
- **Entitlements**: `organizations/{id}/applications/{appId}` says which
  applications an organization has; provisioning policies are in
  `functions/src/application-provisioning-policy.ts`. Platform-wide, each
  application is **On**, **Maintenance** or **Off** (Control Center).
- **Enforcement**: Firestore and Storage rules check the token first and
  fall back to the membership document. Callable functions check roles on
  the server. Route guards (`authGuard`, `partnerOrganizationGuard`,
  `applicationAccessGuard`, `partnerRoleGuard`, `featureGuard`) are for
  navigation only.
- **Rules size** is a hard limit (256,000 bytes compiled). The main rules
  file is close to it. This is one reason new business applications get
  their own database and rules file.

### 5.4 Hosting decision for business applications

Three options were weighed for Zebron POS and later applications:

| | A. Shared database | B. Own database per application, same project | C. Own project per application |
| --- | --- | --- | --- |
| Sign-in | One account | One account | Separate, or token exchange to build |
| Roles in rules | From the token | From the token | Copied or minted per project |
| Rules | Not possible: main file at its size limit | Own rules file | Own rules |
| Isolation | Paths only | Separate database | Separate project |
| Region | The main database's | Its own | Its own |
| Operations | Simplest | One project to run | Billing, secrets, monitoring and admins duplicated |

**Decision (approved 5 December 2026): a hybrid built on B.**

1. One platform project owns identity, organizations, roles, the catalogue,
   entitlements, subscriptions and notifications.
2. Each application gets its own Firestore database in that project
   (`zebron-pos`, later others; IDs need at least 4 characters), with its own rules and indexes, in the region that suits
   it. Rules check tenant and role from the token (`zorg[orgId]`) without
   reading the platform database. A platform function copies whether an
   organization has the application switched on into the application's
   database.
3. Each application is its own website and its own functions codebase
   (`firebase.json` already uses a codebase list). Its functions run with
   their own service account, limited to their own database.
4. Its own address also protects offline data. For example, Zebron's
   sign-out clean-up can never touch unsent POS sales, and the POS can allow
   a receipt printer in its own security policy.
5. Option C stays open. An application that later needs hard isolation can
   move to its own project, with sign-in by custom tokens.

**Zebron POS today (on staging):** the POS app (repository `zebron-pos`)
signs in with Zebron accounts, takes roles from the `zorg` claim and keeps
its data in the `zebron-pos` database (europe-west9) under
`tenants/{orgId}/stores/{storeId}/`, with its own rules. Platform functions
(`pos-tenants.ts`) copy `tenants/{orgId}.active` from the organization and
its `pos` entitlement. Its website is `zebron-pos-staging.web.app`. In
production the database, website and button are not set up yet. The POS has
no functions codebase of its own yet.

### 5.5 Environments

| Environment | Firebase project | Website | Builds from | Data |
| --- | --- | --- | --- | --- |
| Development | Live projects via `ng serve` (emulators for tests) | http://localhost:4200 | Working copy | As the project it points to |
| Staging | `zebron-staging` | https://zebron--zebron-staging.us-east4.hosted.app | `master` | Fictional demo organizations |
| Production | `zebron-2b49f` | https://zebron.org | `production` | Real |

- The website build picks its Firebase project from `ZEBRON_ENV`
  (`scripts/set-environment.mjs`, run as npm `prebuild`). It refuses to build
  when that does not match the project it is built in.
- Functions treat only project `zebron-2b49f` as production
  (`functions/src/environment.ts`). Elsewhere: email only to `@zebron.org`
  and an allowlist with a `[STAGING]` subject, no Facebook posts, Stripe
  test keys.
- Outside production the website shows a **Staging: test data only** badge
  and sends `X-Robots-Tag: noindex`.
- Details: `docs/ENVIRONMENTS.md`. Releases: ZEB-PLT-SOP-001.

### 5.6 Offline and installable app

- Angular service worker (production builds): the app shell and code are
  stored on the device.
- Firestore persistent local cache, deleted at sign-out.
- Community writes queue offline (`PendingWritesService`, an IndexedDB
  outbox for photos).
- Documents can be kept on the device (Cache Storage).
- A new release reaches an open app as "A new version is ready".

### 5.7 External services

| Service | Used for | Called from | Secret (name only) |
| --- | --- | --- | --- |
| Resend | Outbound email; inbound email webhook | Functions (`resendFetch`) | `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET` |
| Google Gemini | Help assistant, admin AI tools, document quizzes | Functions | `GEMINI_API_KEY` |
| Stripe | Donations (no subscriptions yet) | Functions | `STRIPE_SECRET_KEY` |
| Facebook Page | Posting blog posts (production only) | Functions | `FACEBOOK_PAGE_TOKEN` |
| USAJOBS | US job imports (production only) | Functions | `USAJOBS_API_KEY`, `USAJOBS_USER_AGENT` |
| GitHub | Source code; App Hosting builds from it | App Hosting via Developer Connect | — |

Secrets live in Secret Manager in each project, set by the owner. They
never appear in code or documents.

### 5.8 Design rules

- Writes that need trust go through callable functions, not the browser.
- Every change updates the knowledge articles (`guide-articles.ts`) and any
  formal document it makes wrong (ZEB-GOV-STD-001).
- Firestore rules: edit `firestore.rules`, build `firestore.deploy.rules`;
  keep them short and put long validation in functions.
- User-facing text goes through the `t` pipe, with French.
- New business applications follow 5.4. Don't add their collections to the
  default database.

## 6. Roles and responsibilities

| Role | Responsibility |
| --- | --- |
| Zebron owner | Approves architecture decisions and this document; approves releases |
| Zebron platform team (developers, AI assistants) | Build within this architecture; propose changes to it here first; keep it current |
| Platform administrators | Run the platform: applications On/Maintenance/Off, organizations, settings |

## 7. Limits and open questions

- Zebron POS is on staging only; its production database, website and
  release are still to do, and it has no functions codebase of its own yet.
- **Data residency:** the platform database is in the United States (nam5)
  and the POS database in Paris (europe-west9); Google has no Cameroon
  region. Cameroon's personal data law (Law No. 2024/017) may require
  authorization to transfer personal data abroad. A legal assessment is
  needed before real Cameroonian customers go live, and before any HR
  application. Principle adopted: every organization has a country, every
  application a data classification, and every database an approved region.
- Single sign-on between Zebron addresses is not built; on its own address a
  person signs in once per device.
- Mobile Money provider, SMS provider and subscriptions are not chosen or
  built yet (Stripe is used for donations only).
- No Firebase emulator setup for running the whole app locally; `ng serve`
  uses a live project.
- Maintenance mode is recorded but does not block visitors yet.
- The older architecture notes (`docs/architecture.md`, `docs/architecture_v2.md`)
  were archived on 5 December 2026 when this document was approved.

## 8. Related documents

- ZEB-PLT-STR-001 Strategy and roadmap (`docs/CAMEROON-PLATFORM-PLAN.md`)
- ZEB-PLT-ENV-001 Environments (`docs/ENVIRONMENTS.md`)
- ZEB-PLT-SOP-001 Software release and deployment
- ZEB-PLT-SEC-001 Scaling and security runbook (`docs/SCALING-AND-SECURITY-RUNBOOK.md`)
- `docs/ZEBRON-CONTEXT.md`: collections, functions and conventions in detail
- Knowledge articles "Zebron platform overview for the team" (`zebron-platform-overview`), "Zebron POS on the platform (developer)" (`dev-zebron-pos`)

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-05 | Zebron platform team | First draft, from ZEBRON-CONTEXT.md and the approved hosting decision |
| 1.0 | 2026-12-05 | Zebron platform team | Approved by the Zebron owner |
| 1.1 | 2026-12-05 | Zebron platform team | POS database `zebron-pos` in europe-west9 and POS on staging; data residency limit and principle |
| 1.2 | 2027-01-01 | Zebron platform team (written with Claude) | Website: pages drawn by the server and kept ready, job list per country. Approved by the Zebron owner on 1 January 2027 |
