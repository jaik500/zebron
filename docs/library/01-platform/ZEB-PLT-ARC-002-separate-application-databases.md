---
id: ZEB-PLT-ARC-002
title: "Platform: Separate application databases (design, Community first)"
application: Platform
type: Architecture
version: 0.1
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

# Separate application databases: design

**Draft for the owner's decision.** Nothing in this document is built. It
answers the owner's proposal of 7 December 2026 ("Give major applications
such as RondConnect, Learning, POS, and Job Board independently managed
security rules") with what the change involves in Zebron's code today, and
proposes how to do it, Community (RondConnect) first.

## 1. Why

All of Zebron's web data lives in one Firestore database, `(default)`, with
one rules file. Firestore limits a database's compiled rules to 256,000
bytes. On 7 December 2026 the rules compiled to 255,601 bytes; a rewrite
that keeps the same meaning (shared length checks, `let`, long conditions in
functions) brought them to 232,669 bytes, about 23,000 bytes (9%) of room.
That room will be used up as RondConnect, Learning and Business Operations
grow. Each Firestore database has its own rules and its own 256,000-byte
limit, so separate databases remove the ceiling for good.

Zebron POS already works this way (each organization's till opens its own
database, shared `zebron-pos` by default), so the pattern is proven in this
project.

## 2. Proposed databases

| Database | Holds | Phase |
| --- | --- | --- |
| `(default)` (platform) | users, organizations, organizationMemberships, organizationInvitations, userClaims, policies, policyAcceptances, platformConfig, systemSettings, featureConfigurations, systemHealth, operationalEvents, audit logs, mail; Knowledge Center and Blog until reviewed | stays |
| `community` | communityPosts (and their comments, reactions, votes), communityTopics, communityReports, communityNotifications, communityConversations (and messages), communityChatCalls, chatSettings, userFollows, communityProfiles, peopleDirectory/directoryMeta, community polls | 1 |
| `learning` | courses, lessons, progress, career paths and projects, quizzes, quizTopics, quizQuestions, quizAttempts, quizResults, testPrograms, certificates | 3 |
| `resources` | resources, categories, locations, submissions, resourceReports, bootcamps | 2 |
| `jobs` | jobs, saved jobs, job alerts | 2 |

Learning and the Test Center stay together: course exams use the quiz
collections. The platform database keeps the name `(default)`: renaming it
would move everything at once, and the free daily quota is used there
(section 8).

## 3. The hard part: rules cannot read another database

A rule's `get()` and `exists()` can only read documents in its own database.
Today the Community rules decide almost everything with helpers that read
platform documents. Each needs a replacement that the `community` database
can check on its own.

| Check today | What it reads now | Replacement |
| --- | --- | --- |
| `isPlatformAdmin()` | the `zpa` claim on the sign-in token; without claims, `users/{uid}` | Claim only. Already on the token for synced accounts (`functions/src/user-claims.ts`). Accounts without `zv` claims would no longer get the document fallback: run `syncMyClaims` for every account before cut-over |
| `isOrganizationMember(id)`, `organizationRankOf(id)`, `isOrganizationAdmin(id)`, `isOrganizationManagerOrAbove(id)` | the `zorg` claim; without it, `organizationMemberships/{uid}_{id}` | Claim first, as today. The fallback (people in so many organizations that `zorg` does not fit in 800 bytes) needs a copy: `community/orgRoles/{uid}_{orgId}` written by the existing membership trigger |
| `isOrganizationOperational(id)` / `organizationStatus(id)` | `organizations/{id}` status | A copy, `community/orgStatus/{orgId}` `{status}`, written by a trigger on `organizations/{id}`. Not a claim: a suspended organization must stop at once for everyone, without waiting for tokens |
| `canSeeCommunityScope(id)`, `canModerateCommunityScope(id)` | combine the three above | Unchanged code, using the replacements |
| `canStartChatWith(otherId)` | `chatSettings`, `userFollows` | Nothing: both move to `community` |
| Polls on posts (`polls/{pollId}` with `contextType == "community"`) | `polls` | Community polls move to `community`; course and live-session polls stay with Learning. The poll rules are split accordingly |
| `isAuthenticated()`, `request.auth.uid` | token | Nothing |

Limits to accept:

- **Claims are at most 1,000 bytes** (Zebron keeps `zorg` under 800) and are
  refreshed when the token is. Zebron already revokes refresh tokens when
  access is reduced and the app refreshes the token on `userClaims/{uid}`,
  so a removal applies within the hour at most, at once while the app is
  open. This is the behaviour today for claim holders; it would become the
  behaviour for everyone.
- **Copies can lag** by the trigger's delay (seconds). A suspended
  organization's members could post for a few seconds after suspension.
- The helpers are **duplicated** in two rules files. A unit test compares the
  shared part so the two never drift.

## 4. What else changes

**App (Angular).** `src/app/core/services/firebase-config.ts` opens one
Firestore instance. A second, `communityFirestore`, opened with
`getFirestore(app, 'community')` (same offline cache settings), is used by
the Community services: about 22 files under `src/app` read or write
Community collections. Nothing may use a single transaction or batch across
both databases; today's code is to be checked for that (likely only
counters and notifications).

**Functions.** Twelve files touch Community data:
`chat-message-actions`, `community-post-view`, `community-ranking`,
`community-ranking-scheduler`, `community-scope-migration`, `follow-counts`,
`member-activity`, `organization-messages`, `people-directory`,
`people-directory-policy`, `push-notifications`, `usage-meter`. Admin SDK
calls switch to `getFirestore('community')`; Firestore triggers gain
`database: 'community'`. New triggers keep `orgStatus` and `orgRoles` in
step.

**Indexes.** The 27 Community indexes (22 on communityPosts, 3 on
communityNotifications, 1 each on conversations and calls) move to a
`community` entry in `firebase.json` with its own indexes file, deployed and
built before the website moves.

**firebase.json.** `firestore` becomes a list: one entry per database, each
with its own `rules` and `indexes`, so a Community deploy cannot overwrite
the platform rules. `scripts/build-rules.mjs` compacts each source file.

**Rules tests.** The 28 test files run against the right database; the
Community tests also check the copies (`orgStatus`, `orgRoles`) and the
claims-only path.

**Backups and exports.** The scheduled backups and the Control Center's
backup page add the new database.

## 5. Migration and cut-over (Community)

1. **Build behind a switch.** The app reads a setting
   (`platformConfig/databases.community`, default `"(default)"`), so the
   same build works before and after.
2. **Claims for everyone.** Run `syncMyClaims` for all accounts; check
   that every account has `zv`.
3. **Create the database** `community` in the same region; deploy its
   rules, indexes, and the copy triggers; backfill `orgStatus` and
   `orgRoles`.
4. **Copy the data** with a script (Admin SDK, batches of 500): posts and
   their subcollections, topics, reports, notifications, conversations and
   messages, calls, chatSettings, userFollows, profiles, directory,
   community polls. Check counts per collection.
5. **Cut-over (planned, short).** Announce a few minutes of read-only
   RondConnect; turn writes off with the setting; copy what changed since
   step 4; flip the setting to `community`; check posting, messaging, calls
   and notifications on production.
6. **Keep the old data read-only for 30 days**, then delete it after the
   owner confirms.

Staging first, end to end, before production.

## 6. Rollback

Until the old data is deleted: flip the setting back to `"(default)"` and
copy back what was written in `community` since the cut-over (same script,
other direction). The rules for both databases stay deployed throughout.

## 7. Phases

| Phase | Work | Rough size |
| --- | --- | --- |
| 0 | Done: rules rewrite, 23,000 bytes of room (7 December 2026) | done |
| 1 | Community: sections 3 to 6 | 1 to 2 weeks |
| 2 | Resources and Jobs (few links to organizations; simpler) | about 1 week each |
| 3 | Learning and Test Center (organization courses, exams, certificates) | 2 weeks |
| Later | Business Operations data when it needs rules (Partnerships uses functions only, so it needs none today); Knowledge Center and Blog after review | — |

## 8. Cost

Each database is billed by use (reads, writes, storage), at the same prices.
Firestore's free daily quota (50,000 reads, 20,000 writes, 1 GiB) covers
one database per project, in practice `(default)`, so Community traffic
moved out of it is billed from the first read (to check against Google's
pricing page before phase 1). At Zebron's current traffic this is a few dollars a
month at most; to be confirmed with the Usage page after phase 1 on
staging. Rules reads of the copies (`orgStatus`, `orgRoles`) replace today's
reads of `organizations` and memberships, so they add nothing.

## 9. Decisions for the owner

1. Approve phase 1 (Community) as described, or ask for changes.
2. Accept that access is checked from the sign-in token for everyone
   (section 3), with removals applying within the hour at most.
3. Choose a time for the short RondConnect read-only window.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-07 | Zebron platform team (written with Claude) | First draft, from the owner's proposal of 7 December 2026 and the code as of commit `65883b3` |
