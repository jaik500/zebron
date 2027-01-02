# Zebron: context for working on the platform

Give this file to an AI assistant (or a new developer) at the start of any
work on Zebron. It explains what Zebron is, how it is built, where things
live, the rules every change follows, and how we work together.

- **Last updated:** 31 December 2026 (guide edition 521)
- **Also in the Knowledge Center** as "Zebron platform overview for the team" (support and developers), and introduced on the Internal Blog in "How Zebron works: one page for the whole team" (`scripts/seed-blog-zebron-context.mjs`).
- **Keep it current:** when a change makes anything here wrong (a new
  application, folder, collection, function, rule or way of working), update
  this file and that article in the same change, as with the other
  knowledge articles.

---

## 1. What Zebron is

Zebron (https://zebron.org) is a multi-tenant platform for learning, careers
and community services. It has two sides:

- **Zebron's public platform**, run by Zebron staff ("platform
  administrators"): resources directory, job board, training search, Zebron
  courses, programs and certifications, Test Center quizzes, Coding Lab,
  career paths and skills, RondConnect (the public Community, label only:
  routes and code still say community; organization communities keep the
  name Community), blog, Knowledge Center, Tax &
  Pay calculator, donations, support and the help assistant.
- **Partner organizations** (tenants): businesses, schools and bootcamps that
  apply to join, are approved and provisioned by Zebron, and then run their
  own space at `/partner/org/<organizationId>`. Each organization gets the
  applications it signs up for (see section 4) and manages its own members,
  content, training groups, mailbox, contract and audit log.
  The Partner Portal (`/partner`) lists only these: `isPartnerOrganization()`
  (`core/organizations/partner-organization-filter.ts`) needs `active`,
  status `onboarding` or `active`, `ownerUserId` and `approvedAt`. The
  `organizations` collection also holds **employer records** that Admin →
  Jobs makes when a job is posted or imported (`findOrCreateOrganization`:
  no status, owner or approval; reused only when the company number matches,
  so an empty number makes a new record each time, hence duplicates such as
  two Apave on production). They carry company pages and jobs, are not
  partners and are left out of the portal; platform administrators still open
  any organization from Admin → Organizations.

Users are people with a Zebron account. A person can belong to several
organizations, with one role in each.

## 2. Tech stack

| Part | Technology |
| --- | --- |
| Web app | Angular 21 (standalone components, signals, OnPush, native control flow), Angular Material, Tailwind CSS 4, @ngrx/signals in some stores; font Inter (Google Fonts, set in `styles.scss` mat.theme typography) |
| Rendering and hosting | Angular SSR (`src/server.ts`, Express 5) on **Firebase App Hosting**, backend `zebron-web` (Cloud Run, us-east4). Most routes render on the client; the public SEO pages render on the server with resolvers preloading their data: `resources/:slug`, `jobs/:id`, `bootcamps`, `blog`, `blog/:postId`, `courses/catalog`, `courses/:courseId`, `tax-calculator` and `pricing` (`app.routes.server.ts`; titles, canonical and JSON-LD via `SeoService`). `/sitemap.xml` lists resources, blog posts, courses and jobs. Site search: `/search` (`SiteSearchService`). |
| Backend | **Cloud Functions v2**, Node 24, firebase-admin 14, firebase-functions 7, region us-central1, TypeScript in `functions/src`, compiled to `functions/lib` |
| Database | Cloud Firestore (default database, nam5) with `firestore.rules` and `firestore.indexes.json` |
| Files | Cloud Storage with `storage.rules` |
| Auth | Firebase Auth: email/password (no Google button on the site); **Forgot your password?** on `/login` (`core/services/password-reset.ts`) gives the same answer with or without an account |
| Email | Resend: outbound mail and an inbound webhook (`receiveInboundEmail`) |
| AI | Google Gemini (`GEMINI_API_KEY`): help assistant and admin AI tools |
| Translation | Google Cloud Translation (API enabled per project, no key): chat messages on request, `translateChatMessage`; stops below the free 500,000 characters a month |
| Payments | Stripe (live mode), donations only (no subscriptions yet) |
| Code editor | CodeMirror 6 (Coding Lab); Python via Pyodide from jsDelivr |
| Tests | Vitest; Firestore rules tests with `@firebase/rules-unit-testing` against the emulator on port 8080 |

Firebase projects: **zebron-2b49f** (production) and **zebron-staging**
(staging; see section 10). The local app (`ng serve`, http://localhost:4200)
talks to the **live** production project unless built for staging. New rules
and functions must be deployed before they work locally.
Architecture: `docs/library/01-platform/ZEB-PLT-ARC-001-platform-architecture.md`. Proposed, not built: separate application databases (ZEB-PLT-ARC-002). Approved and partly built: the configuration and automation foundation (ZEB-PLT-ARC-003): settings register and resolver, country profiles (Admin → Configuration → Country profiles). ARC-002 waits for the owner's decision. Shared reviews and feedback for courses, Market, services and applications (ZEB-PLT-ARC-006) is a draft design; phase 1 (courses) is built and on zebron.org since ZEB-PLT-RN-097. The later phases (Market, services, applications) wait for the owner.

## 3. Repository layout

Project root: `C:\Lessons\withDNS\zebron` (Windows; commands run in Git Bash,
branch `master`).

```
src/
  server.ts                 SSR server: security headers, CSP (report-only), sitemap.xml (1 h cache), /api/jobs/open (every compact open job, 5 min cache) and, made from it, /api/jobs/list/<country> and /api/jobs/excerpts/<country> (the job board, src/server/job-lists.ts), /api/directory (published resources, categories, places, resource types, bootcamps for /resources and /bootcamps, 5 min cache), /api/market (active Market items for /market, 5 min cache), /api/home and /api/home/cameroon (numbers and newest lines of the home page and of /cm, 5 min cache, src/server/home-feed.ts), ready copies of the public list pages (src/server/page-cache.ts), /api/admin/jobs (compact admin job list, platform admins), /api/insights and /api/admin/insights (Management dashboard, src/server/insights-*.ts), /api/pricing (published prices, 1 min cache, src/server/pricing.ts), link previews for /blog, /courses and /market items
  app/
    app.routes.ts           all routes (large, lazy-loaded)
    app.routes.server.ts    which routes render on the server
    app.config.ts           providers, dialog defaults
    core/
      services/             auth, firebase-config, settings, feature-config, maintenance,
                            system-health, audit, logger, partner-access, claims-sync, ...
      guards/               auth, admin, feature, partner-organization, partner-role,
                            partner-admin, application-access, test-center-organization
      repositories/         Firestore repositories (organizations, memberships, resources, ...)
      models/               data models
      i18n/                 I18nService, `t` pipe, French text in i18n/fr
      config/               application inventory and manifests (generated)
    features/               one folder per area: admin, partner, courses, test-center,
                            coding-lab, community, knowledge, blog, jobs, careers, live,
                            training-groups, support, dashboards, resources, home, auth, ...
    shared/                 shared components, dashboards engine, polls, directives
  styles/                   global SCSS (_zebron-material.scss, _new-input-fields.scss,
                            _appearance*.scss: dark mode and colors)
public/                     static files served as-is (coding-lab workers and sandbox, images)
functions/src/              all Cloud Functions (index.ts exports them)
tests/
  unit/                     Vitest unit tests
  integration/              function tests
  firestore/                security rules tests (need the emulator)
scripts/                    content seed scripts (programs, courses, question banks, blog,
                            resources: seed-resources-*.mjs with scripts/lib/seed-resources.mjs
                            (seed-resources-cameroon-*.mjs: Cameroon, /cm/ressources);
                            export-resources-registry.mjs writes docs/RESOURCES-REGISTRY.md)
                            programs: seed-*-program.mjs with scripts/lib/seed-program.mjs
                            (GCLOUD_PROJECT=zebron-staging uses your gcloud sign-in)
docs/                       architecture notes, runbooks, this file,
                            RESOURCES-REGISTRY.md (every resource listing; check before adding)
                            DATA-TENANCY-PLAN.md (regions, own databases, privacy; low-cost path decided 6 Dec 2026)
                            library/: formal documents (ZEB-GOV-STD-001 governance standard,
                            templates, REGISTER.md of every document)
firestore.rules             Firestore security rules: edit this one (readable, with comments)
firestore.deploy.rules      generated compact copy that is deployed (npm run rules:build)
storage.rules               Storage security rules
firebase.json, .firebaserc, apphosting.yaml
CLAUDE.md                   instructions for AI assistants
.cursor/rules/              Cursor rules (coding style; knowledge articles)
```

## 4. Applications

Each organization is provisioned with applications (entitlements in
`organizations/{id}/applications/{appId}`; policies in
`functions/src/application-provisioning-policy.ts`):

`core`, `configuration`, `community`, `test-center`, `courses`,
`virtual-classroom`, `training-groups`, `blog`, `knowledge`, `mailbox`,
`business-operations`, `resources`, `jobs-training`, `tax-pay`, `content`,
`cyber-range`.

- `core` and `configuration` change only with the whole organization.
- `content` now covers only **AI & content checks** (`/admin/ai-content`).
  The old admin Content & Operations pages (`/admin/content-operations`)
  were removed on 4 Dec 2026; their Firestore collections (`contentItems`,
  `contentMilestones`, `contentCaptures`, `contentIdeas`; no rules, so
  unreachable) were left in place for the owner to decide about.
- **Learning** is the umbrella for Courses, Test Center, Virtual Classroom
  and Training Groups. Learning needs Courses, Virtual Classroom, Test Center
  and Training Groups off before it can be switched off; Test Center can't be
  suspended while Courses is active (course exams run on it).
- Platform-wide, each application can be **On**, **Maintenance** or **Off**
  (Control Center → Applications, `FeatureConfigService`, `featureGuard`).
- Organizations request application changes (Contract & Billing); platform
  admins approve them in Admin → Partner Requests.

## 5. Roles and access

**Platform roles** (on `users/{uid}`): `platformRole: "platform-admin"`
(legacy `role: "admin"` is honoured only while `platformRole` is absent).
Other platform roles in the admin UI: Operator, Support, Auditor, Standard
User. Users can never set their own role or platformRole (rules check this).

**Organization roles** (`organizationMemberships/{uid}_{orgId}`, with `role`
and `active`), each including the ones below it:

| Rank | Role | Adds |
| --- | --- | --- |
| 1 | `org_member` | Uses the organization's applications |
| 2 | `org_staff` | Writes Test Center questions and Knowledge Center articles, schedules live sessions |
| 3 | `org_manager` | Administration page: invites, roles below their own, banners, mailbox, contract, org tickets, Community moderation, training groups they lead, publishing |
| 4 | `org_admin` | Organization setup, configuration, audit log, application requests |
| 5 | `org_owner` | Approves requests, accepts the partner agreement, transfers ownership, terminates the contract |

People manage only roles strictly below their own, never themselves.

**Roles on the sign-in token (custom claims):** `zv: 1` (synced), `zpa`
(platform admin), `zorg: { orgId: role }`. Kept in sync by
`syncClaimsOnUserWrite`, `syncClaimsOnMembershipWrite` and `syncMyClaims`.
Rules check the token first and fall back to the membership document when a
role is missing from it. Reducing access revokes refresh tokens; an open
session may keep old access for up to an hour.

**Membership ID rule:** the membership document ID must equal
`userId + "_" + organizationId` (enforced on create and update for
everyone). Rules and functions look memberships up by this ID alone.

**Where access is enforced:** Firestore and Storage rules, and the callable
functions. Route guards only control navigation; never rely on them for
security.

## 6. Data model (main collections)

- `users/{uid}` (+ subcollections: notifications, preferences, courseProgress,
  courseExams, certifications, courseAnnotations, codeLabProjects, codeLabExercises,
  careerPlans, savedJobs, jobAlerts, flashcards, communityBookmarks, documents,
  documentAnnotations)
- `countryProfiles/{countryCode}`: a country's changes to its settings (ZEB-PLT-ARC-003): `settings`, `version`, `updatedAt`, `updatedBy`; public read, written only by updateCountryProfile. Defaults and the resolver: `core/configuration/settings-register.ts`
- `pricing/draft`, `pricing/published`: the prices of /pricing; no rule, so only `pricingAction` and the web server touch them. Entered in Admin → Prices (/admin/pricing); nothing is shown or linked until published. Never put prices in code, seeds or articles
- Subscriptions paid by hand (ZEB-PLT-ARC-010; no real customer yet), all server-only: `subscriptions/{orgId}`, `subscriptionInvoices/{number}`,
  `subscriptionPayments/{number}` (receipts), `subscriptionReferences/{hash}`, `platformBilling/{settings|counters}`. An organization
  without a subscription is never invoiced or paused. Never write a payment outside `subscriptionAction`
- `communityProfiles/{uid}`: public profile fields only
- `connections/{uidA_uidB}` (sorted uids): two-way connections, status
  pending | accepted | ignored | withdrawn, requesterId, recipientId,
  people (name, photo, headline of both); read by the two members, written
  only by `connectionAction`
- `communityProfiles/{uid}/recommendations/{authorId}`: written
  recommendations (relationship, text, status pending | shown | hidden);
  members read shown ones, the member and author read theirs; written only
  by `recommendationAction`
- `companyPages/{organizationId}`: public copy of an active organization
  (company pages, /companies); written only by functions
- `companyFollows/{uid}_{slug}`: a member follows a company (written by the
  member); `companyStats/{slug}.followers`: read by all, written only by
  `companyFollowCount`. Posts made as a company carry
  `communityPosts.company` = {id, name, slug, logoUrl}
- `serviceListings/{id}`: services marketplace (/services, plan 3a); read
  by all when published, by the seller always; `serviceSellers/{uid}`: the
  seller's birth date and country (seller only). Both written only by
  `serviceListingAction`; `serviceReports/{listingId}_{uid}`: reports
  (platform admins read; written by `reportServiceListing`)
- `marketItems/{id}`: Market, goods for sale (/market, plan 6a); read by
  all when active or sold, by the seller always; written only by
  `marketItemAction` (photos in Storage `marketItems/{uid}/{id}/`, public);
  `marketReports/{itemId}_{uid}` (platform admins read; written by
  `reportMarketItem`); sellers' age and accepted prohibited items list on
  `serviceSellers/{uid}` (shared with Services); saved items in
  `users/{uid}/preferences/market`
- Rewards (RondConnect campaign, `functions/src/rewards.ts`): `rewardProgram/current`
  (read by all), `rewardMembers/{uid}` + `ledger/{day}` (the member and platform
  admins read; functions write), server-only `rewardPayoutNumbers`,
  `rewardInviteCodes`, `rewardEvents`
- Weekly quiz (`functions/src/weekly-quiz*.ts`), all server-only: `pickSettings`,
  `pickWeekly/{id}` (+ private, entries, numbers, opens), `pickPlayers`, `pickNames`,
  `pickPrizePoints`, `pickTotals`, `pickReports`, `pickAudit`
- Risk It or Keep It (`functions/src/ladder*.ts`, on zebron.org, closed until the questions are checked), all server-only:
  `ladderSettings`, `ladderBank` (the questions; **never in the code, which is
  public**), `ladderPlayers`, `ladderWeeks/{week}/ladderPlaces` (90 days),
  `ladderStats`, `ladderReports`; nickname and age in `pickPlayers`
- `organizations/{id}` (+ applications, announcements, auditLogs,
  knowledgeArticles, inboundMessages, sentMessages, mailboxes, mailboxUsage,
  contract, stats, groups, trainingGroups)
- `organizationMemberships/{uid}_{orgId}`, `organizationInvitations`,
  `organizationApplicationRequests`, `organizationServiceRequests`,
  `contractTerms`
- Test Center: `testPrograms`, `quizzes`, `quizTopics`, `quizQuestions`,
  `quizAttempts`, `quizResults`. Zebron content has `scope: "platform"` and
  `organizationId: null`.
- Courses and certifications: courses, `certificates/{code}` (public
  verification at /verify)
- Community: `communityPosts`, `communityReports`, `communityTopics`,
  `communityConversations` (direct messages), `polls`;
  `communities/{id}` and `communityMembers/{id}_{uid}` hold both the
  official communities and member-made groups (`kind: "group"`, missing =
  community); a private group's posts have `organizationId: "group:<id>"`
  (members only, `canSeeCommunityScope`); server-only `groupLimits/{uid}`,
  `groupInvites`, `groupReports`
- Knowledge: `knowledgeArticles`, `knowledgeArticleVersions`
- Support: `supportTickets` (+ messages; functions only), `contactMessages`,
  `platformMailboxes`
- Platform: `systemSettings` (public read, platform-admin write),
  `featureConfigurations`, `siteReviews` (home page reviews), `categories`, `locations`, `resources`,
  `resourceTypes`, `resourceReports` (Report a problem; written by functions, platform
  admins read), `jobs`, `jobApplications` (Apply on Zebron; written by
  `submitJobApplication` and `jobApplicationAction` (review, interviews; one
  interview email), CVs in Storage `jobApplications/{uid}/{jobId}/`; staff
  notes in `jobApplicationReviews`, no browser access; offer letters in
  `jobOfferLetters/{applicationId}` (phase 3; server-only, written by owners and
  admins through `jobApplicationAction`; emailed as a PDF only when a person presses
  **Send by email** and confirms, function `offerLetterEmail`, exact copies in its
  `emails` subcollection, `offerLetterDeliveries` finds a letter from a returned
  email; ZEB-PLT-ARC-004 §12); a Hired application links
  to its employee record), `organizations/{id}/employees` (employee records,
  ZEB-PLT-ARC-004; only through `employeeAction`, no browser access; pay for
  owners and admins only; phase 2: `documents` subcollection with files in
  Storage `organizations/{id}/employees/{employeeId}/documents/{type}/`
  (storage.rules: pay and ID documents owners and admins only, managers the
  rest, the employee their own contract), the onboarding `checklist` on the
  record from the template `organizations/{id}/settings/onboarding`, the
  employee's own view at /jobs/employment (`employeeAction` `mine`), and the
  daily `employeeRetentionCleanup` 5 years after employment ends), `platformConfig/employer` (Zebron (internal), set by
  `scripts/set-zebron-employer.mjs`), `bootcamps`, `taxPayConfigurations`,
  `userClaims/{uid}`, `aiUsage`, `aiUsageDaily`, `insightsDaily/{yyyy-mm-dd}` (Management dashboard rollups; platform admins read, only the web server writes), `platformBackups` (Admin → Backups;
  files in Storage under `platform-backups/`; the managed Firestore export in
  the separate bucket `<project>-firestore-exports`, us-central1, because a nam5
  database cannot export to the us-east1 default bucket)

Server-only collections (no browser access): supportTickets, counters,
organizationServiceRequests, contractTerms, organizations/{id}/contract,
assistantUsage. Read-only for browsers (functions write them): course
progress, course exams, certifications, certificates, exam records, stats.

## 7. Cloud Functions

All exported from `functions/src/index.ts`. Callables check the caller's
role on the server (`requirePlatformAdministrator` and similar helpers).

- **Users and claims:** createUser, updateUser, deleteUser, resetUserPassword
  (platform admins); syncMyClaims; syncClaimsOnUserWrite / OnMembershipWrite
- **Organizations:** provisionOrganization, suspend/reactivate/archive/
  restoreOrganization, onboarding steps, repair functions,
  setOrganizationApplicationStatus
- **Invitations:** create, list (managers and above), resend, cancel, accept,
  preview, expire; creating, resending and cancelling only for roles below your
  own (`organization-invitation-roles.ts`)
- **Contract:** getOrganizationContractOverview, submit/respond/review/
  listOrganizationServiceRequests, acceptOrganizationContractTerms,
  updateContractTerms, cancelOrganizationContractTermination,
  updateOrganizationBillingContact, getOrganizationAccessStatus
- **Email:** sendOrganizationCommunication, lookupCommunicationRecipients,
  sendOrganizationMailboxEmail, sendContactReply, sendNewContactMessage,
  submitContactMessage, receiveInboundEmail (Resend webhook, signature checked),
  getMailAttachmentUrl (fresh Resend link for a received attachment; mail-attachments.ts)
- **Support:** createSupportTicket (guests allowed; reports from a till carry `requestId` and `till`, till-report.ts), list…SupportTickets,
  getSupportTicket, addSupportTicketMessage, updateSupportTicket,
  askSupportAssistant (Gemini; emergency numbers and service area from the country profile; sources from the person's country rank first, assistant-country.ts)
- **Configuration:** updateCountryProfile (platform administrators; country-profiles.ts), pricingAction (platform administrators; pricing.ts, `pricing-core.ts` is a copy of `src/app/core/pricing/pricing-core.ts`)
- **Learning:** startCourseExam, submitCourseExam, completeCourseLesson,
  startQuizExam, submitQuizExam, certification enroll/start/submit,
  getTeamLearningProgress, training group functions (members, courses,
  assignments, enrollment, requests, summaries)
- **Community:** recordCommunityPostView, trending scores, castPollVote,
  For you interest profile (feedProfileOnReaction / OnComment / OnSave write
  `users/{uid}/feedProfile/main`),
  backfillCommunityPostScope; people directory: syncPeopleDirectory
  (writes `communityProfiles/{uid}.directory`) and rebuildPeopleDirectory
  (platform admins); company pages: companyPageOnOrganization,
  companyPageOnBranding and rebuildCompanyPages (platform admins); Messages: getOrganizationMessaging,
  startOrganizationConversation, setOrganizationMessagingMode,
  deleteChatMessage and forwardChatMessage (`chat-message-actions.ts`);
  connections: connectionAction (`connections.ts`); written
  recommendations: recommendationAction (`recommendations.ts`); company
  followers: companyFollowCount (trigger, `company-follows.ts`); company
  jobs posted by owners and administrators: companyJobAction
  (`company-jobs.ts`, checks in `company-jobs-policy.ts`); services
  marketplace: serviceListingAction (`service-listings.ts`; sellers 15+ in
  Cameroon, 18+ elsewhere; under 18 remote only), reportServiceListing and
  moderateServiceListing (Admin → Services); Market: marketItemAction
  (`market-items.ts`, checks in `market-items-policy.ts`; sellers 18+,
  30 listed items, 30-day listings), reportMarketItem, moderateMarketItem
  (Admin → Market) and the daily expireMarketItems; communities and
  member-made groups: joinCommunity (invite links), leaveCommunity,
  manageCommunityMember, saveCommunity, seedCommunities
  (`communities.ts`), saveGroup, getGroupAllowance, groupInvite,
  reportGroup, adminGroupAction (Admin → Groups) (`member-groups.ts`,
  checks in `member-groups-policy.ts`)
- **Rewards:** rewardsAction (join with a Cameroon Mobile Money number,
  attachInvite, activeDay), rewardsAdminAction (Admin → Rewards) and the
  nightly computeRewardPoints (01:30 Douala), rules in `rewards-policy.ts`;
  `recordCommunityPostView` keeps `authorId` on view records for it
- **Risk It or Keep It:** ladderAction (members, /community/risk-it),
  ladderAdminAction (/admin/risk-it); closed until the checker's name is given
- **Weekly quiz:** weeklyQuizAction (members), weeklyQuizAdminAction (Admin →
  Pick a Number), weeklyQuizTick (every 10 minutes, one read when idle);
  3 to 20 questions of 2 to 6 choices, corrected (`editQuiz`, `version`) until
  the first answers, past questions used again; several quizzes at once, some
  with a sponsor who receives totals only (`/community/quiz/all`);
  prizes are a setting that starts off (ZEB-PLT-STR-002)
- **AI tools:** aiAssist, draftTopicContent (platform admins; monthly and
  daily limits in settings)
- **Jobs:** syncUsajobsJobs, triggerUsajobsSync, verifyUsajobsCredentials (callable, platform admins; Admin → Jobs → ⋮ → Job providers). USAJOBS imports only IT, healthcare, finance/accounting and management series (one search per field, `usajobs-sectors.ts`) at entry, mid or senior level (`usajobs-levels.ts`: no executive pay plans, no GS-15-only, no director/chief titles); listings that stop qualifying are closed on the next sync. The sync reads and saves 100 listings at a time and runs with 512 MiB (memory rules: `docs/SCALING-AND-SECURITY-RUNBOOK.md`)
- **Audit triggers:** audit…Changes for organizations, memberships,
  invitations, applications, contracts, quizzes, emails and more
- **Scheduled:** processContractTerminations (daily 02:15 ET),
  closeResolvedSupportTickets (03:30 ET), summarizeEndedTrainingGroups,
  email outbox processing, publishScheduledBlogPosts,
  processBusinessComplianceStatuses, employeeRetentionCleanup (04:40 ET)
- **Payments:** createDonationCheckout (Stripe); subscriptionAction (platform administrators: start, record a payment, cancel, end) and
  subscriptionDailyCheck (07:00 Douala: invoice 7 days before, reminder on the day, pause after 7 extra days), rules in `subscriptions-core.ts`
- **Resources:** reportResourceProblem (anyone, 10 an hour per visitor),
  closeResourceReport (platform admins); weeklyContentChecks,
  runContentChecksNow (links, due for review, duplicates)
- **Zebron POS:** syncPosTenantOnEntitlementWrite, syncPosTenantOnOrganizationWrite
  (`pos-tenants.ts`): copy whether an organization may use the POS into
  `tenants/{orgId}` of the `zebron-pos` database. The POS app itself is the
  separate private repository https://github.com/jaik500/zebron-pos (folder
  `zebron-pos` next to this one) (see the `dev-zebron-pos` article).
  **Report a problem** (ZEB-POS-ARC-004, phase 1, live since 31 December 2026): **⋮ → Report
  a problem** on the till makes a ticket for the shop's managers or Zebron Support; kept in the till's own
  IndexedDB `zebron-pos-reports` without internet; one report is always one ticket.
  **Approved tills** (live since 28 December 2026, on zebron.org since 31 December, ZEB-POS-ARC-001): a till sells
  only on its approved device (`tillDevices`), and Staff only with
  `organizationMemberships.canUseTill` (copied to `tenants/{orgId}.tillStaff`);
  stores in `tillCheckOff` are not checked. Release order: rules, functions, till app,
  `scripts/migrate-till-security.mjs`, website
- **Backups:** startPlatformBackup, refreshPlatformBackup (platform admins),
  runPlatformBackup (trigger on platformBackups), scheduledPlatformBackup
  (Mondays 03:15 ET; keeps the newest 8). See `functions/src/platform-backups.ts`

Secrets (Secret Manager, `firebase functions:secrets:set NAME`):
`RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `GEMINI_API_KEY`,
`STRIPE_SECRET_KEY`. Global cap: 10 instances per function
(`functions/src/global-options.ts`).

## 8. Key subsystems

- **Zebron Stories:** six stories for children of about 7 to 12 at `/stories`
  and `/cm/histoires`, with two PDF booklets per language and drawings (SVG); no account, no
  database reads. Written in `content/stories`, generated by
  `scripts/build-stories.mjs`; code `features/stories`; found by title in the
  site search; **Listen** uses the device's own voice; on or off with
  `storiesOpen()` in `stories.ts`.
- **Zebron Kids (educational games):** free games for children at `/kids`
  (site language) and `/cm/jeux` (French first): Count the fruit and First
  letter (ages 4–7), Cameroon tour and Market sums in FCFA (8–12), and a
  jigsaw puzzle with a map of the 10 regions for both (`puzzle.ts`,
  `cameroon-map.ts`, `kids-puzzle.component.ts`,
  drawings in `public/images/puzzle`) and riddles for both (`riddles.ts`). Children's privacy rule: no
  accounts, no typing in the games, no server calls (the search box of the
  landing page filters in the browser; `HeaderSearchComponent`, shared with
  Zebron Stories), no ads or trackers, the help
  assistant hidden on these pages (`isKidsRoute` in `app.ts`); the best
  score of each game stays in `localStorage` (`zebron.kids.progress`).
  Code `features/kids` (logic in `kids-games.ts`, tests
  `tests/unit/kids-games.test.ts`); landing pages render on the server and
  are in the sitemap. Plan, game ideas and the owner's open questions
  (COPPA, Cameroon Law No. 2024/017): `docs/KIDS-GAMES-PLAN.md`.
- **Control Center** (`/admin/configuration/<tab>`): Overview, Applications
  (kill switch), Settings, Operational Monitoring (health, events, audit
  trail), Security checks, Maintenance (maintenance mode and quick links).
  The header badge is green (operational), orange (health check found a
  problem) or red (maintenance mode on). Maintenance mode is stored as the
  system settings `system.maintenance.enabled` and
  `system.maintenance.message`; `/api/site-status`
  (`src/server/site-status.ts`, cached one minute) carries it and the
  application switches to every visitor, and whether prices are published;
  `core/site-status` shows the notice
  (pages only: Firestore, functions and POS are not blocked).
- **System settings:** `SettingsService` only saves keys listed in
  `DEFAULT_SETTINGS` (`core/services/settings.service.ts`). Add a new
  setting there first, or saving fails with "Unknown system setting".
- **My documents (reader):** signed-in people upload their own PDF, EPUB,
  Word (.docx), text and markdown files at **/courses/documents** and read
  them in the browser on any device (pdf.js, a built-in EPUB reader, mammoth
  for Word), with reading themes, text size or zoom, and the place they
  stopped remembered. Files in Storage `users/{uid}/documents/{id}/{file}`,
  details in `users/{uid}/documents/{id}`, both owner-only; 50 MB per file,
  100 files and 500 MB per person. PowerPoint files (30 MB) are turned into a
  PDF by `convertPresentation` and the private Cloud Run service
  `services/office-converter` (LibreOffice); only the PDF is kept. Highlights and notes use the lesson
  toolbar and painter (`users/{uid}/documentAnnotations`, via
  `AnnotationStore`); read aloud uses the browser's voices sentence by
  sentence. **Keep on this device** stores a document and its highlights
  in Cache Storage (`OfflineDocumentsService`) for reading offline.
  **Quiz me** (reader button) sends the part being read to
  `createDocumentQuiz` (AI engine task `document-quiz`, open to learners
  with `learnerDailyLimit` / `learnerMonthlyLimit`); questions live in
  `users/{uid}/documentQuizzes` (readable only once graded, written only by
  functions) and graded ones show on My learning.
  Untrusted HTML goes through an allowlist sanitizer
  (`reader-html.ts`). Code: `features/documents`. Needs CORS on the
  Storage bucket (`storage.cors.json`; staging: `storage.cors.staging.json`; also used by the till for product pictures).
- **Installable app (PWA):** `public/manifest.webmanifest`, `public/icons/`,
  and the Angular service worker (`ngsw-config.json`, production builds only,
  registered in app.config.ts). The app code and the client shell
  (`index.csr.html`) are stored on the device, so Zebron opens offline:
  shared code (`main`, `chunk-*`) up front, page chunks (`namedChunks`)
  when first opened. Firestore keeps data on the device
  (`persistentLocalCache` in firebase-config.ts), deleted at sign-out
  (`AuthService.protectOfflineData`: flag, reload, delete before Firestore
  opens). When the browser's storage fails at the start, Firebase says
  "nobody" although the sign-in is saved: `AuthService` reloads the page
  once, and reads a refused own profile once more. Storage uploads set `cacheControl` so the browser caches images.
  Community works offline: writes go through `PendingWritesService`
  (`settleWrite`: wait 4 s, then treat as queued; "Waiting to send"),
  posts with photos wait in the `zebron-outbox` IndexedDB queue
  (`CommunityOutboxService`), post reactions use a batch offline, and
  reads use `readDocs` (cache when offline or after 6 s). Article
  `dev-community-offline`. `PwaService` keeps the install
  prompt (header menu "Install the Zebron app") and shows "A new version is
  ready" (`AppStatusComponent`). server.ts sends `no-cache` for the service
  worker files. To turn it off, ship Angular's safety worker; never just
  delete the service worker.
  The home page "e" can wear a seasonal decoration chosen in Admin → Home
  page look (system setting `home.brandMark`, built-in gallery in
  `core/config/brand-marks.ts`, SVGs in `public/images/brand/`); admins
  can build looks there (`homeLooks/{id}` + Storage `home-looks/`). A look
  can also colour the e (`letter`: sparkler gold, paper-cut red and gold)
  and turn the home circle into a Christmas ornament.
  The top bar has a small back arrow on every page reached from another
  page (`BackNavigationService`; pages adjust it with `useBackButton`), on
  computers (`lg` up) only. On phones and tablets (installed app and
  browser) a navigation bar (`app-nav-bar`: Back, Forward, Home, Refresh, ⋯ share this page and language;
  76 px, light frosted glass about 35% opaque, labelled buttons, nearly solid
  under reduced transparency; for signed-in members on /community, /jobs and
  /companies it becomes the network bar: Back, Home (feed), Network, Jobs,
  Messages, Me, ⋯, from `app-nav-bar/network-nav.ts`, with badges from
  `NetworkBadgesService`, which pages fill so the bar reads nothing) slides up on any scroll (page or panel) and hides 5 s later, and pulling the page down
  at the top refreshes it (`app-pull-to-refresh`); and on
  phones and tablets signed-in people pick the language in the bottom bar's ⋯
  menu (not the ☰ menu).
- **Coding Lab:** learner code runs in Web Workers inside a sandboxed iframe
  (`public/coding-lab/sandbox.html`, opaque origin) started by
  `CodeRunnerService`. Learner code must never run on Zebron's own origin.
  Bump `?v=` in `SANDBOX_URL` when the sandbox page changes. Web pages
  (language `web`: HTML, CSS and JavaScript tabs) show in a sandboxed
  preview iframe (`public/coding-lab/preview.html`, `PREVIEW_URL`;
  `web-code.ts` builds the page and adds endless-loop guards).
- **Highlights, notes and bookmarks in lessons:** learners highlight lesson
  text in four colours (yellow important concept, green key definition, blue
  example, pink review later), add notes, copy, bookmark lessons and see it
  all in **My notes** (per course, in the lesson) and on **My learning** (all
  courses, with links). Private, in `users/{uid}/courseAnnotations`, keyed by
  `progressId(course)`. Highlights store their words plus surrounding text,
  not positions, so they survive lesson edits. Code:
  `features/courses/annotations`; text sections opt in with
  `zbHighlightLayer`. Never in quick checks, exams or code exercises.
- **What to learn next:** when a course is finished, its summary page suggests the next course in the same program, similar courses (shared skills, topic, program, level) and, on Zebron's own pages only, matching bootcamps from the bootcamp directory. Pure logic in `features/courses/next-steps.ts` (unit tests), UI in `course-summary.component.ts`; no new data.
- **Home page reviews:** signed-in people rate Zebron (1–5 stars) and write
  one review each at the bottom of the home page; platform admins approve,
  reject (with a note) or delete them at **/admin/reviews**. Only approved
  reviews are public, shown in a carousel with the average rating. Edits go
  back for approval. Code: `features/home/reviews`,
  `features/admin/pages/reviews`; data `siteReviews/{uid}`, written only by
  `reviewAction` and `moderateReview`.
- **Course reviews and private feedback** (phase 1 of ZEB-PLT-ARC-006): stars,
  tags and text from learners who did half the lessons; a private note to the
  course team, without the name, from the first lesson; replies, reports,
  held reviews. Published at once when the checks pass; averages from 3
  reviews. Organization managers: Manage courses → Reviews and feedback;
  platform admins: /admin/reviews. Code: `shared/reviews`,
  `functions/src/reviews.ts` and `reviews-policy.ts`; data `reviews`,
  `reviewStats`, `reviewPrivate`, `reviewReports`, and `rating` on the course
  (scripts that replace a course must keep it).
- **Reviews of Market sellers and services** (phase 2, live since 31 December
  2026): same functions and component (`app-reviews`); who may review and the
  proof (a buyer named by the seller, or a message about the item or service
  that got an answer) in `functions/src/review-items.ts`. Data: private
  `marketSales/{itemId}`; stars in `serviceListings.rating`,
  `reviewSummaries/marketSellers` (read by `/api/market`) and
  `companyStats/{slug}.rating`. Later phases (applications, organizations)
  wait for the owner.
- **Bot protection on public forms (free, no reCAPTCHA):** contact form and
  support tickets: honeypot field, forms sent within 3 s are quietly dropped,
  hourly limits per account or hashed network address (contact 5, guest
  tickets 3). `functions/src/form-guard.ts`; counters in `formSubmissionLimits`
  (server-only; add a TTL policy on `expireAt`).
- **Retiring programs and certifications:** Manage courses → Program filter →
  Retire program (archives its courses, optionally the certifications using
  them) or Delete program (type the name). Certifications tab → ⋮ → Retire or
  Delete; retired ones under Retired with Bring back. Retire = `status:
  "archived"`; earned credentials keep verifying.
- **Exams:** all graded work (course final exams, Test Center exams,
  certification exams) is marked on the server; the browser never receives
  answers during an exam. Lesson progress is written by
  `completeCourseLesson`.
- **Knowledge Center and help assistant:** platform articles come from
  `src/app/features/admin/pages/knowledge/guide-import/guide-articles.ts`
  (`GUIDE_ARTICLES`, `GUIDE_EDITION`), imported at
  `/admin/knowledge/import-guide`. Each article has an audience (`user`,
  `admin`, `support`, `developer`, `all`) that decides who can read it and
  who the assistant may answer with it. Published articles reach the
  assistant within about 5 minutes. Links in sources reach the chat
  (`functions/src/assistant-links.ts`); the window only links addresses
  found in the answer's sources (`text-format.ts`, `collectLinks`). Article
  `dev-help-assistant`.
- **Email:** Resend. Organization mailboxes and departmental mailboxes,
  Zebron's contact mailbox, an outbox processed on a schedule, daily send
  limits.
- **French:** English text is the translation key (`{{ 'Text' | t }}`);
  French lives in `core/i18n/fr`. Missing French falls back to English.
  One English word with two French words: a `##note` on the key (`'Apply##for'` is Postuler; never shown).
  Every page but Platform admin (/admin) is translated. `node
  scripts/i18n-untranslated.mjs` lists untranslated text;
  `tests/unit/i18n-coverage.test.ts` stops new gaps. Seeded programs
  can be bilingual: French twin courses (`language`, `translations`,
  `translationOf`), a language badge in the catalog and a Lire en français /
  Read in English link (article `dev-bilingual-programs`; programs
  `scripts/seed-sales-bd-program.mjs`, `scripts/seed-marketing-program.mjs`,
  `scripts/seed-customer-service-program.mjs`; the last one writes each course
  once for both languages, with glossaries and vocabulary questions,
  `scripts/lib/vocabulary-guide.mjs`).
  Course authoring has no language yet: `docs/FRENCH-COURSES-PROPOSAL.md`. Article `dev-adding-french`.
- **Home page designs of an organization:** /partner/org/:id/dashboard in six arrangements (`branding/home-designs.ts`), chosen by owners and admins in Administration → Appearance, stored as `homeDesign` on `settings/branding` (no extra read). The page's parts are `ng-template`s placed by `@switch (design())` in `partner-admin.component.ts`: a new part goes in every design (`tests/unit/home-designs.test.ts`; article `dev-home-page-designs`). Mockups: `docs/library/01-platform/preview/organization-home-designs.html`.
- **Dashboards:** one shared dashboard engine in `shared/dashboards` (widget and data-source registries, card, grid, builder, chart pieces in `charts/`; articles `dev-dashboard-engine`, `dev-shared-dashboards`). Organization dashboards: `organizations/{id}/dashboards`, page /partner/org/:id/dashboards (`features/dashboards`). Personal dashboard areas: each person arranges their own dashboards from one application's widgets (`PersonalArea` in `personal-dashboards.ts`, `<app-personal-dashboards>`), layouts in `users/{uid}/preferences/dashboards_<area>` (one rule in the preferences match); a data source may give a `shareKey` so widgets on the same scope share one load, and a page may set `DashboardContext.filters` (period, country) that widget settings follow ("Same as the page"). First personal area: the Management dashboard (`insights`, which keeps its `insightsDashboards` document).
- **Management dashboard (/admin/insights, platform admins):** anonymous visit counts and speed without cookies or Google Analytics. `InsightsService` (core/insights, started in app.ts) sends one small beacon per hidden page to `POST /api/insights` (no id, no account; localStorage keeps only the last visit date); `/api/vitals` records also feed it. `src/server/insights-collector.ts` adds them up in memory and writes `insightsDaily/{yyyy-mm-dd}` (UTC, map `d` per country US/CM/OT, not indexed) with `FieldValue.increment` at most once a minute per instance. `GET /api/admin/insights` (`src/server/insights-routes.ts`) reads the day documents (cached) plus cached `count()` outcomes. It also counts channels (utm_source or referrer reduced to a name) and landing page groups, and gives comparisons with the previous period and last year, a 6-month view, 2 or 3 years, quarters or months compared (`view=compare`) and the records behind an outcome (`view=records`). The page is the `insights` personal dashboard area of the shared dashboard engine: widgets `insights.*` in `features/admin/pages/insights/insights-widgets.ts` (`INSIGHTS_AREA`), data sources in `insights-dashboard-setup.ts`, layouts in `users/{uid}/preferences/insightsDashboards` (owner only); each distinct period and country is loaded once. Opened from the Management dashboard tile on the Admin dashboard. Article `dev-management-dashboard`.

## 9. Conventions

- **Documentation:** every change updates the knowledge articles (CLAUDE.md) and any formal document in `docs/library/` it makes wrong, following ZEB-GOV-STD-001 (IDs, templates, Draft/Approved/Archived, review dates, error IDs shown in messages). See `docs/library/REGISTER.md`. The training kit for Zebron employees (ZEB-OPS-TM-001 to 005, en and fr) is in `docs/library/03-business-operations/training/`: when a feature is added, changed or released, update its row in the feature map (✔ released, **S** staging only) and its module.
- Follow `.cursor/rules/cursor.mdc`: standalone components (don't set
  `standalone: true`), signals and `computed()`, `input()`/`output()`,
  `inject()`, OnPush, native control flow, class/style bindings (no
  ngClass/ngStyle), no `@HostBinding`/`@HostListener`, AXE and WCAG AA.
- Pages sit under the fixed global header (`mt-16`). Page headers use the
  Zebron gradient `bg-gradient-to-r from-brand via-brand-via to-brand-end`.
- **Colors on new pages: named colors, never fixed ones.** Write `text-brand`,
  `bg-brand`, `bg-brand-soft`, `border-brand-line`, `text-navy`, `bg-canvas`,
  not `text-[#007979]`, so dark mode, a person's color and an organization's
  color work (names and light values: `src/styles/_appearance-tokens.scss`;
  dark and color values: `src/styles/_appearance.scss`). Tailwind's grays,
  `bg-white` and status colors change by themselves; `text-white` doesn't. White
  or navy that must not change (photos, colored bands, amber badges):
  `always-white`, `always-navy`. Component styles: `var(--text-color-brand)`.
  Only areas in `CONVERTED_PATHS` (`core/appearance/appearance.ts`, and the
  same list in `src/index.html`) follow the choice: RondConnect, Market,
  Companies, Services, Rewards, Notifications, Profile, Learning (Courses, Test
  Center, Coding Lab, documents, career paths) and the public apps (Jobs,
  Resources, Blog, Knowledge, Support, legal pages, sign-in, ...). The home page,
  Admin, booking and organization pages are fully light; older ones still have
  fixed colors. To convert an area:
  `node scripts/convert-colors.mjs <folder>`, then the steps in the
  `dev-dark-mode` article (order: `docs/DARK-MODE-PLAN.md`). A converted page
  may open only converted dialogs and shared parts.
- Tailwind 4 only generates classes that appear literally in source: write
  full class names, never build them from strings. Angular class bindings
  can't contain `[` or `#` (`[class.text-[#164E55]]` breaks); use
  `[style.color]` for those.
- Phones: `grid-cols-1` base, `min-w-0` on flex children, 768 px cut-off.
- Page width and side margins: `.zb-page` (`src/styles/_page-layout.scss`): 8 px sides on phones, 24 px tablets, 32 px computers, max 1280 px. No `px-*`/`max-w-*` beside it. Cards: `p-4 sm:p-6`.
- Dropdowns: Material dropdowns styled in `_zebron-material.scss`, plain `<select>` in `src/styles/_select.scss` (base-select; Firefox falls back; `block` on a select is handled there). Filters: shared `zb-select` (label, counts, dots, clear, search over 8 options).
- Menus: every `mat-menu` styled in `_zebron-material.scss` (rounded panel, icon tiles; items with `!text-rose-700` get a red tile). Delete goes last, after a divider.
- Facebook and sharing: Page link in `core/config/social-links.ts` (footer); `app-share-menu` on public pages; default preview picture `public/og-image.png`; `server.ts` serves link previews for `/blog/:postId` and `/courses/:courseId` to link-preview robots; `postToFacebookPage` (secret `FACEBOOK_PAGE_TOKEN`) posts from Blog → Manage. Article `sharing-on-facebook`.
- Show matching / Filter out: `shared/list-filter/` (`ListFilter` per page via `providers`, `[zbFilterValue]` adds a filter button after a value and leaves right-click alone, `<zb-filter-chips>`). On in Admin → Resources, Manage courses, /resources, /jobs. Article `list-filters-show-matching`.
- Page view choices on phones: `shared/page-view/page-view-options.service.ts` (`PageViewOptionsService.offer()` in a page constructor) puts the page's views (e.g. Cards / List) in a View dropdown at the top of the bottom bar's ⋯ menu. Used by the public Knowledge Center (`zebron:knowledge-view`) and the Job board (which also has List / Cards in its own ⋮ menu beside the search box, at every width, with My jobs). Article `knowledge-center-views`.
- Global header height: 64px (`h-16`) on phones and tablets, 56px (`lg:h-14`) on large screens. Pages still offset by 64px (`mt-16`), so `app.ts` pulls `<main>` up 8px on large screens (`lg:-mt-2`). New full-height pages: use `h-[calc(100dvh-4rem)]` below lg and `lg:h-[calc(100dvh-3.5rem)]`.
- Installable organization apps: `shared/app-install/` (`installable-apps.ts` shared with `server.ts`, which serves `/apps/{orgId}/{appKey}/manifest.webmanifest`; `AppInstallService.use()/install()`; help dialog). Partner Dashboard first (⋮ → Install app). App icon `appIconUrl/appIconPath` on the branding doc, made from the logo. Article `installing-organization-apps`.
- Admin → Learning activity (`/admin/learning-activity`, platform admins): live `onSnapshot` on the `courseProgress` collection group, `quizResults` and `certificates` (newest 1000/500/300); summary numbers, period/organization filters, list-filter, CSV. Rules: `{path=**}/courseProgress` list and `certificates` list for platform admins; index override `courseProgress.updatedAt`. Article `admin-learning-activity`.
- Community post formatting and looks: posts use the same parser plus `++underline++`. Only posts with `formatted: true` (set by `CommunityPostService` when the text uses marks or links) are read for marks; older posts show as typed. Use `plainPostText` / `postExcerpt` (`community/post-text.ts`) wherever a post's text is shown plain. Big text colours and occasion cards (`textStyle`): `post-attachments/big-text-styles.ts`, drawings `big-text-art.ts`. Rules accept both fields on create and author edit. Articles `community-overview`, `community-photos-and-resources`.
- Community post photos and resources: `features/community/components/post-attachments/` (up to 4 photos in Storage `communityPosts/{uid}/{postId}/`, shrunk in the browser; one `resource` card: Zebron resource, course or https link). Photo editor before posting (crop, rotate, flip, brightness, contrast; loaded on first use): `photo-edit.ts` (pure) and `photo-editor-dialog.component.ts`; always drawn from the original file and never a larger file than the unedited photo. Rules `validPostAttachments()` (firestore) and the `communityPosts` storage match. Article `community-photos-and-resources`.
- Community messages: start chats with `NewChatService` (pencil → New message dialog; profile and Members "Message" → `/community/chat?to={uid}`). `chatSettings/{uid}` (allowFrom everyone|following|nobody, blocked list) checked by firestore.rules on conversation create (`canStartChatWith`) and message create (`notBlockedByOtherParticipant`); blocked callers can't create `communityChatCalls`. Voice and video calls: WebRTC with Firestore signalling (`communityChatCalls`, `ChatCallService`); the call panel sits in the app shell so calls ring on every page; STUN only (article `dev-community-calls`). Each message's menu (Copy text, Forward, Delete for me, Delete for everyone) goes through `deleteChatMessage` / `forwardChatMessage`; messages gain `forwarded`, `hiddenFor` and `status: "deleted"`. **Translate** on a message: `functions/src/chat-translation.ts`, saved in `messages/{id}/translations/{lang}` (server only), counted in `translationUsage` / `translationUsageDaily`. New posts start with the topic General: `community/general-topic.ts` adds it to the topics in memory (fixed id `general`, no document needed); a topic created with the slug `general` is saved under that id. Message text is stored as typed; links (web, email, phone) and formatting (bold, italic, crossed out, code, lists, quotes) are read when shown by `shared/text-format/text-format.ts` (pure; no look-behind, for older iPhones; never HTML; shared with RondConnect posts) and drawn by `FormattedTextComponent`; tests `tests/unit/text-format.test.ts`. Article `community-messages`.
- Organization Messages: `/partner/org/{id}/community/chat`; mode per organization (`organizations/{id}/settings/messaging`: everyone | staff (default) | off) set by org admins via `setOrganizationMessagingMode`; people list and conversation creation through `getOrganizationMessaging` / `startOrganizationConversation` (functions/src/organization-messages.ts). Conversations carry `organizationId`; browsers can't create them; `ChatService` filters by scope.
- Community follow counts: callable `getFollowCounts` (functions/src/follow-counts.ts) returns a member's Followers/Following numbers, their number of connections and the viewer's own connection with them; the rules keep the lists private.
- **Separated members** (screens; `networkRestricted` in code, "Restricted Network" before): two members on the list don't reach each other in public RondConnect. Rules `canReach()`, functions `separatedFrom()`, app `unreachableIds()` + `CommunityPostService.visiblePosts()`; new features that link members or list their content must use them. Not in organization communities. Article `dev-separated-members`.
- Connections: callable `connectionAction` ({action: request|accept|ignore|withdraw|remove, userId}; `functions/src/connections.ts`, decisions in `connections-policy.ts`) checks Messages blocks, separated members, 50 pending invitations sent and a 3-week wait after an ignored or withdrawn invitation, and writes `communityNotifications` type `connection`. App: `ConnectionService`, `app-connect-button`, My network `/community/network`. Indexes: connections (userIds CONTAINS, status, updatedAt desc) and (requesterId, status). Article `dev-rondconnect-connections`.
- Member-made groups (/community/groups): stored with communities
  (`kind: "group"`, Public or Private, fixed at creation). Private groups'
  posts use the scope `group:<id>` so the existing scope rules keep them to
  members (rules tests `tests/firestore/member-groups.rules.test.ts`);
  `CommunityPostService.postScope()` gives it in the app. Creators: complete
  profile, 16+, limit 3 / 10 verified / custom (`groupLimits`). Group pages
  reuse the community page at /community/groups/:id. Article
  `dev-rondconnect-groups`.
- Written recommendations: callable `recommendationAction` (write | accept | hide | show | delete; `functions/src/recommendations.ts`, checks in `recommendations-policy.ts`): only connections write (one per author, 20–1,000 characters, a relationship), a new or changed one waits for the member (pending), notifications type `recommendation`. App: `RecommendationService`, `app-profile-recommendations` on the profile. Article `dev-rondconnect-recommendations`. Article `dev-community-follows`.
- Company follows and posts (network plan 2b): members write `companyFollows/{uid}_{slug}` themselves (rules: own id, fields userId, slug, createdAt); the trigger `companyFollowCount` (`functions/src/company-follows.ts`) counts them with one count query per change into `companyStats/{slug}.followers` (read by everyone). Owners and administrators post as the company with `communityPosts.company` = {id, name, slug, logoUrl}; the rules (`isCompanyPost`) check it matches `companyPages/{id}` (listed), that the post is public (no organizationId or communityId) and that the author is an organization admin. The composer offers **Post as** from the `zorg` claim (`company-posters.ts`, no reads) plus one `companyPages` read per administered organization. `CompanyFollowService` (`features/companies/company-page.service.ts`). Index: communityPosts (company.slug, organizationId, status, moderationStatus, createdAt desc). Article `dev-company-pages`.
- Rewards (RondConnect campaign, /rewards, /rewards/me, /admin/rewards): points are worked out only by the nightly `computeRewardPoints` from records Zebron already keeps (posts and their reactions/comments, post views, courseProgress, quizResults, rewardEvents for company pages) plus `activeDays` (one `activeDay` call a day per device, from `RewardsService` in app.ts). Invitation links are `/rewards?ref=CODE`. Payouts are manual (Admin → Rewards, CSV). Plan and what is built: `docs/CAMEROON-LAUNCH-REWARDS-PROPOSAL.md`. Test campaign on staging: `node scripts/staging-rewards-test.mjs`. Article `dev-rondconnect-rewards`.
- Market (network plan 6a, /market): goods for sale, contact through Messages, no payment or delivery. The grid filters the one `/api/market` download in the browser (city first, categories, word starts, price, condition, delivery; 24 at a time); item pages take the list's copy at once and read the document behind it. **Is this still available?** and **Make an offer** open `/community/chat?to=&text=&send=1`, which sends at once (`NewChatService.pendingSend`). Photos shrunk in the browser to 1080 px WebP (about 150 KB) and adjusted (square crop with zoom, or the whole photo on white) in the photo editor of Community posts, `listing` mode. Code `features/market`, Admin → Market `features/admin/pages/market`. Indexes: marketItems (status, listedAt desc), (sellerId, updatedAt desc), (status, expiresAt), (status, endedAt). Article `dev-market`.
- Company directory (network plan 2c): /companies loads up to 200 listed `companyPages` in one query and filters in the browser (`features/companies/company-directory.ts`, tested in `tests/unit/company-directory.test.ts`): it opens on the visitor's `CountryService` country when that has companies, the **Country** menu lists the countries present plus **Every country** (visitor's first). Past 200 companies this needs a country query instead.
- Organization application, package wanted (25 December 2026): `wantedPackage` and `wantedApplications` (POS, Assets & Inventory) on `organizationApplicationRequests` are a wish for the reviewer (`core/pricing/package-wish.ts`); no function reads them. The form offers POS only while a published package contains it (Till and Shop are hidden on zebron.org since 25 December 2026, owner). Never put them in `requestedApplications`, which approval provisions. Article `dev-pricing-page`.
- Claiming a company page (network plan 2d): a job with no `organizationId` shows **Is this your company? Claim its page**, a link to `/organizations/apply?name=<employer>`; the application form fills in the name from `?name=` (new applications only). **Company not found** links to the same form. Nothing links copied jobs to the organization once approved.
- Mailbox reading (`shared/mail-popups.ts`): HTML email in a sandboxed frame (links open in a new tab), full screen, Important stars (`contactMessages.starred`, `outboundMessages.starred`), received attachments opened via `getMailAttachmentUrl`; composer with formatting toolbar, attachments (≤ 5 files, 7 MB; `functions/src/mail-content.ts`, sanitize-html) and drafts (`mailDrafts`, owner only). Article `dev-mailbox-reading`.
- Community member Activity on profiles: `member-activity.component.ts` (Posts via the public feed query; Comments via callable `getMemberCommunityComments`, public posts only, collection-group index on comments authorId+status+createdAt). Post page scrolls to `#comment-{id}`. Article `community-member-activity`.
- Business Operations → Partnerships (/admin/business, Zebron only, platform admins): templates in `docs/library/03-business-operations/partnerships` (ZEB-OPS-AGR-001…029, ZEB-OPS-COM-001…004; built into `features/business/partnerships/partnership-templates.generated.ts` by `node scripts/build-partnership-templates.mjs`), generator (`partnership-template.engine.ts`: `[Label]` placeholders, `<!-- if key=value -->` options), agreement records `partnershipAgreements/{id}` (no Firestore rules, server only: callables in `functions/src/partnerships.ts`, checks in `partnerships-policy.ts`; restricted ones only for uids in `accessUids`) and signed files in Storage `partnership-agreements/{id}/` (rules read the record). Tests: tests/firestore/partnership-agreements.rules.test.ts, tests/storage/ (needs firestore,storage emulators), tests/unit/partnership-templates.test.ts. E-signatures: later phase. Article `dev-business-operations-partnerships`.
- Appointments application (in progress, steps 1–2 done): `functions/src/appointments/` (`slots.ts` pure engine; `appointments.ts` callables for setup, public booking page, availability, guest booking, guest manage link (get/cancel/reschedule), hourly `sendAppointmentReminders`; `appointment-emails.ts` EN/FR emails via organizationEmailOutbox, optional emails limited by Resend's 100/day). Frontend `features/appointments/booking/` at `/book/:slug` and `/book/:slug/manage/:appointmentId?t=` (no Zebron footer/assistant; Zebron's header only for signed-in people, `app.ts`; `booking-footer.component.ts` links guests to Zebron; `getBookingPage` returns the `website` of the booking settings only, checked by `business-website.ts` when saved). Data under `organizations/{id}/appointment*` and `appointmentSlugs/{slug}`, server-only (no rules). Standalone businesses go live instantly; Zebron reviews later and suspends spam (suspension hides the booking page). Businesses get it through /organizations/apply (no separate /apps entry: it would duplicate the organization application). Settings page `/partner/org/:id/appointments/settings` (managers; dashboard gear + Administration → Application settings); Staff tab: the Name field lists the organization's staff with their sign-in emails (`getAppointmentSetup` with `people: true`, `appointments/staff-people.ts`, read on the first click), Admin → Online booking `/admin/appointments` (getAppointmentsOverview; search, status, activity, sort and ListFilter chips; **Add online booking** uses setOrganizationApplicationStatus action "add", which now provisions any application for platform admins). Services have location (in person/phone/video link) and an optional booking question. /apps card "Book an appointment with Zebron" → `/book/zebron` (Zebron org must have Appointments with address `zebron`). Bookings list `/partner/org/:id/appointments` (staff+; staff see own via staff `email`; listAppointments, updateAppointmentStatus: confirm/decline/cancel/arrived/completed/no_show/undo). WhatsApp option (no API, wa.me links): settings `confirmationChannel` email|whatsapp|both, `whatsappNumber`, `phoneCountryCode`; WhatsApp bookings have `contactBy:"whatsapp"` (no customer emails, no email reminder); staff callable `getAppointmentWhatsAppMessage` returns a wa.me link with a fresh manage link; booking page "Save to WhatsApp". Staff reminder: `remindStaffOfAppointments` (every 5 minutes, `appointments/staff-reminders.ts`) writes the bell line `users/{uid}/notifications/bookings_booking-{id}` with `startsAt` and `timeZone` 15 to 20 minutes before a confirmed booking, only to a person with an active Staff role or higher; `features/appointments/reminder` shows it as a small notice from the listener the bell already has. Staff's own bookings are read with the index staffId + startAt; My work lists them too. Next: calendar view, New booking (walk-ins), time off, customers. Articles `appointments-overview`, `my-appointments`, `training-my-appointments-staff`, `training-appointments-managers`.
- The ☰ menu has blocks that open and close (organization, **Zebron pages**, account): rules in `shared/components/zebron-header/header-menu-blocks.ts`, choices kept in localStorage `zebron:menu-blocks`.
- The top bar has no RondConnect button and no light/dark button (removed 17 December 2026 to keep it light): RondConnect is in the bottom bar's ⋯ menu, ☰, All apps and the site footer; Mode is in the bottom bar's ⋯ menu and, for visitors on computers, in the site footer (`app-appearance-button`).
- Notifications in the app: one bell, in the top bar (`zebron-header`), and one page, /notifications (each notification shows its application; filters: All, then the applications that have something; settings behind the gear). `features/notifications/notification-center.service.ts` merges two live lists: `communityNotifications` (RondConnect) and `users/{uid}/notifications` (learning, Assets & Inventory and its help desk, and, kept by `sendPush`, jobs, support and bookings); pure parts in `notification-list.ts` (`sourceOf`) and `functions/src/notification-list-core.ts`. Don't add another bell to a page.
- Phone notifications (web push, FCM, free): `functions/src/push-notifications.ts` (`sendPush`, device and settings callables, `pushOnChatMessage`); data `users/{uid}/pushDevices`, `users/{uid}/preferences/alerts` (`push` categories messages/support/bookings, optional `whatsappNumber`); app `features/notifications/push-notification.service.ts` + settings card on /notifications; shown by ngsw-worker (`notification.data.onActionClick`). Needs `PUSH_VAPID_KEY` in firebase-config.ts. Categories: messages, support, bookings, learning (notifyLearner), community (pushOnCommunityComment writes comment/reply bell notifications; pushOnCommunityNotification pushes them), jobs (sendJobAlerts), admin (pushToPlatformAdmins: support inbox, partner requests, pushOnContactMessage). Support tickets show **Reply on WhatsApp** when the requester saved a number; `shared/whatsapp/whatsapp-share.ts` powers **Share invite on WhatsApp** (organization invitations, training group approvals) and **WhatsApp** on announcements. Contact form: optional WhatsApp number (`contactMessages.whatsapp`), **Reply on WhatsApp** in Admin → Contact.
- Organization Management (/partner/org/:id/settings, organization-management.component): the header has **Search this page** instead of the dashboard button (phones: search icon top right toggles it, hidden by default, autofocus). `pageSearchIndex` lists sections and links under the same role checks as the template, application settings and loaded members; a result opens/scrolls the section or fills the member filters.
- One back arrow per screen: the global one (top bar on computers, bottom bar on phones and tablets), class `zb-global-back`, shown only in the installed app (`styles.scss` hides it unless `<html class="zb-installed">`, set in `index.html`, kept live by `AppInstallService`). Page-header back arrows (`zb-back-nav`) are retired and hidden everywhere; don't add new ones. Knowledge Center articles have an **All articles** button to their list (the owner's request, 26 December 2026), and the job page a **My jobs** button to /jobs/my (31 December 2026): links to a page, not back arrows. In-page steps keep their own Back/Previous buttons.
- Usage and costs by organization: `functions/src/usage-record.ts` (`recordUsage`) + `usage-meter.ts` (getUsageOverview, saveUsageSettings, daily measureStorageUsage); data `usageByOrganization/{org|zebron}_{YYYY-MM}`, `usageStorage/{key}`, `platformSettings/usage` (emailDailySharePerOrganization, applied to optional booking emails). Emails counted via `recordEmailUsage(..., organizationId, kind)`; AI via help assistant and ai-engine. Page `/admin/usage` (admin dashboard card, Control Center Overview tile). Article `usage-and-costs`.
- Firestore list rules must be provable from the query's filters: keep them to tests like `request.auth.uid in resource.data.participantIds` (no `is list` type checks), or the whole query is refused. Community chat's `communityConversations` list rule was fixed this way (28 Nov 2026).
- Firestore rules budget: besides 256 KiB of text, the *compiled* rules must stay under 256,000 bytes. A deploy over it fails with a misleading 409 "Release … cloud.firestore already exists"; `firebase deploy --only firestore:rules --debug` shows the real 400 "Total size of compiled executables" (260,202 bytes on 28 Nov 2026). Fixed by sharing `reactionCountsMatchTransition()` (was copied 3×), one `validBrandFile()`, compact post attachments, and lighter checks on two admin-only documents (help assistant text fields, home-look placement). Measured 23 December 2026 after the reviews change: 241,107 bytes compiled, 14,893 free, about 1.59 compiled bytes per byte of `firestore.deploy.rules`. Keep new rules compact; move heavy validation to Cloud Functions.
- Text on phones: `src/styles/_mobile-type.scss` makes text larger below 768 px everywhere (text-xs 13 px, text-sm 15 px, body and form fields 16 px). Use `text-xs`/`text-sm`, not `text-[11px]`.
- Page titles via `PageTitleService` (route data `header`, or
  `setTitle()`; set data-dependent titles in an `effect()`).
- Detail pages opened from a list must not wait on Firestore for data the
  list already read: the list hands it over (`ResourceService.remember`,
  `CategoryService.rememberCategory`, `LocationService.remember`, the job
  board's `JobStore.jobs`) and the resolver returns it at once in the
  browser; a partial copy shows with a skeleton while the full document
  loads behind it (`JobStore.loadPublicJob(id, preview)`; blog posts,
  courses, community posts and companies the same way). Public lists every
  visitor reads come from a server.ts endpoint with a 5-minute copy
  (`/api/jobs/list/<country>`, `/api/directory` via `DirectoryService`, `/api/market`
  via `MarketService`, `/api/home` for the home page); the blog
  feed and /companies are kept 5 minutes of a visit. A thin bar
  (`zb-nav-progress`, app.ts) shows when a navigation takes over 150 ms.
  Article `dev-detail-page-loading`.
- The rendered HTML of `/`, `/cm`, `/resources`, `/jobs`, `/blog`, `/courses/catalog`, `/kids`,
  `/cm/jeux`, `/stories`, `/cm/histoires` and `/tax-calculator` is kept in
  each server's memory per visitor country (`src/server/page-cache.ts`: 1
  minute, then once more while it is made again, never over 5 minutes).
  Nothing on these pages may depend on a cookie or the language header
  while the server renders. Never add a page for signed-in people.
- `/resources` and `/jobs` are drawn by the server with their list
  (`forServerPage`, core/performance/drawn-by-server.ts). Pages the browser
  builds show the top bar and grey lines until the app starts (`#zb-start` in
  index.html).
- Keep the startup code small (`tests/unit/startup-code.test.ts`): route data
  loaders go through `resolveWithPage()`, `firebaseStorage` comes from
  `core/services/firebase-storage.ts`, large libraries through `await import()`
  (developer article `dev-installable-app`, Startup code).
- Endless CSS animations run only from 1024 px up: on phones they keep the
  processor busy for as long as the page is open.
- New user-facing text goes through the `t` pipe, with French added.
- Logging through `LoggerService`; audit records through `AuditService`
  (browser) or audit triggers (server).
- Writes that need trust (exams, progress, cross-organization changes,
  email) go through callable functions, not the browser.

## 10. Build, test and deploy

**Environments:** production is `zebron-2b49f` (zebron.org); staging is `zebron-staging` (fictional data, an amber "Staging" badge, email only to @zebron.org and an allowlist, no Facebook posts, Stripe test mode). The build picks its Firebase project from `ZEBRON_ENV` (`src/app/core/environment/`); functions know production only by project ID (`functions/src/environment.ts`). Branches: `master` builds the staging website, `production` builds zebron.org (a release is `git push origin master:production`). Deploy functions and rules with `--project staging` first, then `--project production`. See docs/ENVIRONMENTS.md.

```
ng serve                       # local app at http://localhost:4200 (live Firebase)
ng build                       # production build (also `npm run build`)
cd functions && rm -rf lib && npm run build && cd ..
```

### Tests (Vitest)

All tests are in `tests/` (config: `vitest.config.ts`; one file at a time).

| Kind | Folder | Needs the Firestore emulator | Command |
| --- | --- | --- | --- |
| Unit | `tests/unit` | No | `npm run test:unit` |
| Integration (functions code) | `tests/integration` | Yes | `npm run test:integration` |
| Security rules | `tests/firestore` | Yes | `npm run test:firestore` |
| Everything | `tests/` | Yes | `npm test` |

- **Setup once:** Node 24, **Java JDK 21** (the emulator runs on Java),
  `npm install` in the root **and** in `functions/` (integration tests import
  `functions/src`).
- **Simplest full run:** `npx firebase emulators:exec --only firestore "npm test"`
  (starts and stops the emulator). Or keep
  `npx firebase emulators:start --only firestore` running in one terminal
  and run `npm test` in another.
- The emulator listens on **127.0.0.1:8080**. Tests never touch the live
  database: `vitest.config.ts` sets `FIRESTORE_EMULATOR_HOST` and project
  `zebron-test`; rules tests use `zebron-rules-test`.
- One file: `npx vitest run <path>`; by name: `-t "text"`; watch mode:
  `npx vitest tests/unit`.
- `ECONNREFUSED 127.0.0.1:8080` means the emulator isn't running.
- Full guide and troubleshooting: knowledge article "Running the tests
  (Vitest and the Firestore emulator)" (`dev-testing`).

| What | How it deploys |
| --- | --- |
| Website | **Automatically** (App Hosting): a push to `master` updates staging; moving `production` updates zebron.org |
| Firestore rules, indexes, Storage rules | `firebase deploy --only firestore:rules,firestore:indexes,storage` |
| Cloud Functions | `FUNCTIONS_DISCOVERY_TIMEOUT=60 firebase deploy --only functions` (build first; firebase.json has no predeploy build) |

- Run firebase commands from the project root.
- When moving a write from the browser to a function: deploy the function,
  then push the app and wait for the rollout, then deploy the rules that
  block the browser write.
- When the CLI offers to delete functions or indexes that exist only online,
  answer **No** unless you removed them on purpose.
- Roll back the website in App Hosting → Rollouts; roll back rules with
  `git checkout HEAD~1 -- firestore.rules storage.rules` and deploy.
- Firestore rules: edit `firestore.rules`, then `npm run rules:build` and commit `firestore.deploy.rules` too (the deploy rebuilds it anyway). The compact copy has a 200 KiB budget (Firestore's limit is 256 KiB of text and 250 KB compiled); keep new rules short and prefer callable functions over long field checks. See the "Firestore rules size" developer article.

More: the release SOP `docs/library/01-platform/ZEB-PLT-SOP-001-release-and-deployment.md`,
`docs/SCALING-AND-SECURITY-RUNBOOK.md` and the "Deploying Zebron"
knowledge article.

## 11. How we work together

> **RULE: Whenever anything in the Zebron platform is created or changed, the Knowledge Center articles must be created or updated in the same piece of work.** No change is finished until its knowledge articles are.
> **The training guide is written at the same time, for everyone the change affects** (employees, customers, administrators, or all): CLAUDE.md, "Every change updates the training guides".

**Every change updates the knowledge articles.** A change isn't finished
until `guide-articles.ts` describes it: update the affected articles (or add
one), choose the audience carefully, bump `GUIDE_EDITION`, then publish with
Admin → Knowledge Center → **Import guide** → **Import**. Full steps in
`CLAUDE.md`. Also update this file when the change affects it.

**Working with an AI assistant in a Claude chat:**

- Connect the project folder in the Claude desktop app (**+ → Add folder**,
  `C:\Lessons\withDNS\zebron`) so the assistant can read and write files.
- The assistant reads and edits files but usually can't run `ng build`,
  `npm test`, the Firestore emulator or deploys on your computer. You run
  them and paste the output; the assistant fixes what fails.
- Files more than 7 folders deep below the project root can't be copied
  through the bridge (for example the Control Center tab components); ask
  for another approach or connect that folder directly.
- The assistant says what it changed, what it couldn't test and what you
  need to run or deploy. Nothing is committed, pushed or deployed unless you
  ask, because pushing to `master` deploys the website.
- Changes that touch security (rules, roles, functions) come with rules
  tests when possible.

**Before asking for help, it helps to give:** the page address, what you
clicked, what you expected, and the console or terminal output (a
screenshot is fine).

## 12. Known issues and backlog

- Shop orders (ZEB-PLT-ARC-012, plan ZEB-PLT-STR-005), **staging only, off for
  every organization**: a shop's page (`/shop/{address}`), orders (`/orders`), and
  the manager's page (`/partner/org/{id}/shop-orders`). One callable
  `shopAction`, `shopOrdersTick` every 5 minutes, `src/server/shop.ts` for
  `/api/shop/{address}`; data in `zebron-pos`, read and written by functions only.
  A Zebron administrator switches it on for an organization
  (`tenants/{org}.shopOrders`). Not built: orders in the till and the sale made from
  an order (C), the delivery person's page (D). Before zebron.org: the lawyer and the
  accountant, the privacy policy, and `shopOrdersOpen()` in three places.
- Demo space (ZEB-PLT-ARC-011, phase 1 on zebron.org since 1 January 2027, off until opened in the Control Center):
  an organization's own demo with invented data. Its id is `demo_` + the real
  id; `isDemoOrganization(id)` (`functions/src/demo/demo-core.ts`,
  `src/app/core/demo/demo-page.ts`) needs no read. `demoSpaceAction` and
  `demoSpaceDaily` (`functions/src/demo/`); state in `demoSpaces/{org}`,
  switch in `platformConfig/demoSpace`. A new application adds its example set
  to `DEMO_SETS`. **Any new feature that lists, counts, charges, emails or
  publishes organizations must leave demos out.** The till (phase 2)
  has its own web address (`zebron-pos-demo.web.app`, on staging
  `zebron-pos-demo-staging.web.app`), refuses real organizations, and the real
  till refuses demos. Customers get it when Zebron POS is ticked in the Control Center.
  Employees and My work (`demo-work.ts`, sets marked `everywhere`) are on
  staging only too; `offeredSets()` keeps them from zebron.org. The school
  (`demo-educore.ts`) is on staging only too; `joinDemoSchool` gives everyone
  who may enter a role in it, and invitations of parents are refused in demos.
- Organization configuration (found 23 Dec 2026, not fixed): the page
  `/partner/dashboard/settings` (Country and business, Members, Notifications)
  has no link and its address opens the organization chooser; the onboarding
  choices default role, self-registration, administrator notifications and
  colors are saved but unused; the organization profile is read-only for owners
  after onboarding; sent invitations have no list, resend or cancel page; the
  application review does not show type of business, NIU or RCCM; a new booking
  page starts in America/New_York even for a Cameroon organization.
- Admin → Jobs reuses the employer record of the same name (slug) when the company
  number is empty, never a customer's organization (ZEB-PLT-RN-101). The archived
  duplicates made before, and the test organizations, were deleted from production
  on 23 December 2026. Bright Future Academy stays there as the owner's test
  organization: it is not a customer.

**Primary direction (5 Dec 2026): Zebron as a Cameroon-focused, multi-tenant
business software platform.** Businesses are Zebron organizations and
subscribe to independent applications (Zebron POS first, then Appointments;
Inventory, HR, Accounting, CRM only on demand) that share the platform's
accounts, organizations, roles, catalogue, subscriptions and notifications.
Cameroon-first standards: French, FCFA, Africa/Douala, +237, Mobile Money,
offline where it matters. Hosting (approved 5 Dec 2026): one platform project; each
application with its own Firestore database, website address and functions
codebase (POS stays its own Angular app, signing in with Zebron accounts).
Zebron POS runs in production since 5 December 2026: https://zebron-pos-app.web.app
(staging: zebron-pos-staging.web.app), database `zebron-pos` (europe-west9).
Not offered to customers yet (owner, 23 December 2026): inventory and QR code
generation come first, and the legal check on data storage before the first real
shop (RN-004).
Vision, standards, the architecture comparison and the roadmap are in
`docs/CAMEROON-PLATFORM-PLAN.md`.
Proposed (6 Dec 2026, awaiting the owner's decisions): grow the public
Community into a country-first professional network (profiles, communities,
company pages), then a freelance services marketplace, reviews, payments and
products: `docs/PROFESSIONAL-NETWORK-PLAN.md`.
**Zebron EduCore** (school management; steps 1 to 4, with fees, marks and report cards, in the code since 27 December 2026, **offered on
staging only, invented pupils only**; on zebron.org since 27 December 2026 a preview that only platform administrators see and use):
schools, years and terms, subjects with coefficients, classes, marking scale, five roles per
school, pupils one by one or from CSV, fees and receipts, marks with averages, ranks and closing a term, report cards published in fixed versions and printed by class. The first page is a home that each school arranges from blocks (`home/`, field `home` of the school, sums in `summaries`; motto and school rules are copied from the organization's About page to the field `about`, and no block holds words written by Zebron in the name of a school; on staging and, for platform administrators only, on zebron.org since 31 December 2026). In the same two places since 1 January 2027: **School life** (calendar, announcements, clubs, library; `life/`) and the **parent and student portals** (`portal/`, route `/my-school`, any account; callable `educorePortal`, which is the only way a family reads anything; pupils from 16 years with a guardian's agreement). Pages `src/app/features/educore/`
(`/partner/org/{org}/educore`); one callable `educoreAction` (`functions/src/educore/`)
makes every write. Data in `tenants/{orgId}/schools/{school}` of the business data home,
rules and indexes in the **zebron-pos repository**. Roles are in `staff/{uid}` of the school;
the organization role gives nothing, except to the owner. The displayed name is in
`core/config/educore-name.ts` and `functions/src/educore/educore-name.ts`. In
production the web registry and the provisioning policy keep it switched off, `adminPreview` opens it
to platform administrators, `educoreAction` refuses everyone else, and `stagingOnly` keeps its help
articles out. Before the first real pupil: the lawyer's opinion on Law No. 2024/017, and export and
deletion. Plan ZEB-EDU-STR-001, design ZEB-EDU-ARC-001, school home and portals ZEB-EDU-ARC-002 (accepted; attendance, timetable, reporting a concern and payment not built), discipline records ZEB-EDU-ARC-003 (accepted plan, not built).
**My work** (phase 1, live since 31 December 2026): staff and above see what they have to do at `/partner/org/{org}/work`; managers and
team leads give tasks at `/work/team`; `/work/me` is the person's job. Pages `src/app/features/work/`; one callable
`workAction` reads and writes `organizations/{org}/workTasks` and `workTeams` (no access rule) and gathers courses,
onboarding, support tickets and inventory work when the page opens; `tellLateWork` runs at 7:00. Plan ZEB-PLT-ARC-009.
**About us / About our school** (phase 1, live since 27 December 2026): every organization's page for mission, vision, team and
rules at `/partner/org/{org}/about` (`/edit` to write). Pages `src/app/features/about/`; one callable
`aboutPageAction` makes every write. Staff read one document, `organizations/{org}/aboutViews/staff`; drafts
(`aboutSections`), rule versions (`aboutVersions`) and tabs and editors (`aboutViews/setup`) have no access rule.
Photos: Storage `organizations/{org}/about/staff/`. The public page is phase 2. Plan ZEB-PLT-ARC-008.
**Zebron Assets & Inventory** (phases 1 and 2 on zebron.org since 23 Dec 2026,
switched on per organization by Zebron; phase 1b since ZEB-PLT-RN-097; phase 3 since ZEB-PLT-RN-100; phase 4 since ZEB-PLT-RN-102; phase 5 since ZEB-PLT-RN-103), one paid application: light asset management
with a configuration database (equipment, software, licences, services,
networks and contracts as CIs, typed relationships, dependency map and
impact), QR and Code 128 tags with scanning, support tickets linked to CIs,
a stock ledger shared with POS in the business data home (`tenants/{orgId}`
in `zebron-pos`), counts on phones, requests, approval rules and purchase
orders, and a help desk; phases 1, 1b and 2 to 5:
`docs/library/02-applications/assets-inventory/ZEB-INV-ARC-001-assets-and-inventory.md`
(document area `INV`, error IDs `ZINV-…`). Order decided by the owner on
23 December 2026: phase 1, then 2, then 1b, before employee payments.
Phase 1 in the code: application `assets-inventory`; pages
`src/app/features/inventory/` (`/partner/org/{org}/inventory`, and `/t/{org}/{tag}`
for QR links), lazy, following light and dark mode; one callable `inventoryAction`
(`functions/src/inventory/`) makes every write, browsers only read. Data in the
business data home, `tenants/{orgId}` of the `zebron-pos` database (collections
`cis`, `cis/*/events`, `relationships`, `relationshipLog`, `types`, `items` (catalogue),
`tags`, `printJobs`, `returns`, `settings/inventory`, shared `stores`); its rules
and indexes are in the **zebron-pos repository**. The flag `inventory` on the
tenant is copied from the entitlement by `syncInventoryTenantOnEntitlementWrite`.
Condition photos: `organizations/{org}/inventory/…` (storage.rules). Deleting an
organization's POS data keeps its inventory. An organization that leaves exports and
deletes its inventory under Administration → Your data (`organization-data-inventory.ts`,
ZEB-INV-ARC-001 13.4); a collection added **inside** a document must be named in
`INVENTORY_NESTED`.
Phase 2 in the code (on zebron.org since ZEB-PLT-RN-096): stock, transfers and counts in
`src/app/features/inventory/stock/` and `functions/src/inventory/` (`stock-core`,
`inventory-stock`, `inventory-counts`, `inventory-daily`; scheduled
`refreshInventorySummaries`). One ledger with POS: `stores/{s}/products.stock` and
`stockMovements`; the till writes sales, `inventoryAction` everything else (also till
refunds, `stores/{s}/refunds`). Collections added: `transfers`, `counts`, `summaries`,
`signals`, and for the till's Performance page (ZEB-POS-ARC-003) `salesMonths`,
`salesDays` and `salesFigures` under each store, written and read by functions only. Counts work offline on phones (IndexedDB, erased at sign-out). Release
order for production: `zebron-pos` rules and indexes, functions, platform web, POS
website. Deleting an organization's POS data keeps `products` and `stockMovements`
when it has (or had) inventory.
Product pictures and names (ZEB-PLT-RN-118; design: ZEB-INV-ARC-001, 15.11): `name` stays the main name
(French first) for older tills, `nameFr` / `nameEn` beside it; a picture is a file
`organizations/{org}/products/{photo}` of at most 60 KB, its file name in `photo` on the
catalogue item and on every linked till product. Only `inventoryAction` writes it
(`saveStockItem`, `saveProductPhoto`); staff of the organization read it. Each till keeps
the pictures in Cache Storage. The bucket's CORS list needs the tills' addresses
(`storage.cors.json`; staging: `storage.cors.staging.json`). Not built: proposed translations of names.
Phase 1b in the code (on zebron.org since ZEB-PLT-RN-097): map, impact and tickets. The
browser follows the links (`src/app/features/inventory/graph/graph-model.ts`, pure,
with caps); tickets hold `ciIds` and `ciLinks`, items hold the counters `tickets`,
counted again by `functions/src/inventory/ticket-links.ts` whenever a linked ticket
changes. No rules changed; one index on `supportTickets`. See ZEB-INV-ARC-001, 15.6.
**Application access by role** (ZEB-PLT-RN-100, design ZEB-PLT-ARC-005 §4.2): owners and
administrators choose the lowest role that may see, open, change and delete in Zebron POS and
Assets & Inventory (**Administration → Application access**, callable `updateApplicationAccess`,
`organizations/{org}/applications/{app}.access` copied to `tenants/{org}.access`).
Phase 3 (on zebron.org since ZEB-PLT-RN-100): purchase
requests, approval rules by amount with personal limits, purchase orders (PDF made in
the browser, never sent by Zebron), deliveries and suppliers.
`src/app/features/inventory/purchasing/`; `functions/src/inventory/purchase-core.ts`
(pure) and `inventory-purchasing.ts`, operations of `inventoryAction`. Collections
`requests`, `purchaseOrders`, `receipts`, `suppliers/*/prices`, `settings/approvals`.
Four indexes and short rules in the zebron-pos repository; nothing changed in the main
database. Limits and release order: ZEB-INV-ARC-001, 15.7.
Phase 4 (on zebron.org since ZEB-PLT-RN-102): morning reminders, maintenance, automatic
rules ("when … then …", they only tell people or prepare a draft), book value, dashboard
figures, supplier invoices compared with orders, saved pictures of the map (baselines)
and the public "Found this item?" page at `/t/{org}/{tag}` (off until the owner switches
it on). `src/app/features/inventory/care/`; `functions/src/inventory/`: `care-core`,
`automation-core`, `invoice-core`, `baseline-core` (pure), `inventory-reminders`,
`inventory-automation`, `inventory-value`, `inventory-invoices`, `inventory-baselines`,
`inventory-graph`, `found-item` (public callable `reportFoundItem`). Collections `daily`,
`supplierInvoices`, `baselines`, `foundReports`, `settings/automation`. See 15.8.
Phase 5 (on zebron.org since ZEB-PLT-RN-103), on screen **Help desk**: services people ask
for (a `requests` document of type `service`), response times of tickets, problems that
group tickets, planned changes with impact, approval and a picture before and after.
`src/app/features/inventory/service-desk/`; `functions/src/inventory/service-desk-core.ts`
(pure) and `inventory-service-desk.ts`; `support-tickets.ts` calls `measureTicket` after a
ticket changes (never throws, does nothing without the application). Collections
`problems`, `changes`, `ticketTimes`, `serviceOffers`, `settings/serviceDesk`. See 15.10.

From the security and quality review of 21 November 2026. Fixed that day:
the membership ID check (cross-organization access), the Coding Lab sandbox,
maintenance settings missing from `DEFAULT_SETTINGS`, and the Control Center
status badge. Still open:

| Priority | Issue | Where |
| --- | --- | --- |
| High | Firestore rules are close to Firebase's compiled-size limit (256,000 bytes; on 23 November 2026 a deploy went 918 bytes over and the rules were trimmed back under it). New rules must be small or go through a function; see CLAUDE.md | firestore.rules |
| Medium | App Check is initialized but not enforced on public callables (support tickets, contact form). They have a honeypot, a minimum fill time and per-email and per-network limits, and guest confirmations repeat none of the guest's text (fixed 22 Dec 2026) | `createSupportTicket`, `submitContactMessage` |
| Medium | Messages calls use STUN only, no TURN relay: calls fail between some networks (strict firewalls, some mobile networks). Needs a TURN provider and a callable issuing short-lived credentials | chat-call.service.ts |
| Medium | Startup code is about 2.0 MB, 466 KB compressed (warning at 2.05 MB, error at 2.4 MB): about 435 KB is Firestore, needed by AuthService and the home page (its `re2js` is replaced by our stand-in `tools/re2js`, see the README there; `tests/unit/re2js-stand-in.test.ts` warns when a Firebase update uses more of it); About and the help assistant already load later. `minInstances: 0` gives cold starts (`minInstances: 1` costs a steady monthly amount) | angular.json, apphosting.yaml |
| Low | `xlsx@0.18.5` has known vulnerabilities in reading files; Zebron only writes business report exports with it (loaded on demand), so they don't apply, but a maintained library would be better | business-report-export.service.ts, package.json |
| Low | CSP is report-only and allows inline scripts | src/server.ts |
| Low | functions lint: TypeScript 6 with @typescript-eslint 5 and ESLint 8 | functions/package.json |
| Low | NG8102 warnings in career-path-manage.component.ts | features/careers |

Remove items from this table as they are fixed.
