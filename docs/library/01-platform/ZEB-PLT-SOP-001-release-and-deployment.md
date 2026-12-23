---
id: ZEB-PLT-SOP-001
title: "SOP: Software release and deployment"
application: Platform
type: Standard operating procedure
version: 1.2
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2026-12-22
created: 2026-12-05
last_reviewed: 2026-12-05
next_review: 2027-06-05
classification: Internal
language: en
---

# SOP: Software release and deployment

## 1. Purpose

Move a change to the Zebron platform safely from a developer's computer to
staging and then to production (zebron.org). People must not lose data or
access along the way, and every release must be possible to roll back.

## 2. When to use it

- Every change to the Zebron website, Cloud Functions, Firestore or Storage
  rules, or indexes.
- Not for content alone (articles, resources, blog posts written in the
  admin pages). Knowledge articles from `guide-articles.ts` are code: they
  follow this SOP and are imported after the release (step 16).

## 3. Roles and permissions

| Role | Access needed | Does |
| --- | --- | --- |
| Developer (person or AI assistant) | GitHub write access; `firebase` and `gcloud` signed in with deploy rights on `zebron-staging` | Steps 1–10: build, test, deploy to staging, check staging |
| Tester | A staging demo account (`scripts/.staging-demo-accounts.local.json`, not in git) | Step 9: tries the change on staging as the people it affects |
| Release approver (Zebron owner) | None in the tools; approves in words | Step 11: says **release** |
| Release operator (usually the developer) | Deploy rights on `zebron-2b49f` | Steps 12–16 |
| Platform administrator | Platform admin in production | Step 16: imports the knowledge articles |

An AI assistant never releases to production, and never moves the
`production` branch, without the approver's approval.

**Standing approval (Zebron owner, 23 December 2026):** "when any functionality
passes stage testing, deploy them to prod". A change that passed its tests **and**
was checked on staging (steps 1 to 10) may be released without asking again. A
change that failed, or that could not be checked on staging, is held, and the owner
is told why. The owner can withdraw this at any time.

## 4. Before you start

- The change is on a `feature/*` branch or committed on `master` locally,
  with its knowledge articles updated and `GUIDE_EDITION` bumped (CLAUDE.md).
- Formal documents the change makes wrong are updated (ZEB-GOV-STD-001 §13).
- You know which **functions**, **rules** and **indexes** the change touches.
  The website deploys itself from a branch; these do not.
- Commands run from the project root (where `firebase.json` is), in Git Bash.

## 5. Steps

### Prepare and test

| # | Step | Role | Expected result | If it does not happen |
| --- | --- | --- | --- | --- |
| 1 | Run the type check: `npx tsc -p tsconfig.app.json --noEmit`. Run the tests for what changed (`npx vitest run <file>`), always including `tests/unit/guide-articles.test.ts` when articles changed. Run `npm test` with the emulator for rules or function changes. | Developer | No errors; tests pass | Fix before going on. Never push a change that does not compile: `master` builds staging at once |
| 2 | If functions changed: `cd functions && rm -rf lib && npm run build && cd ..` | Developer | `functions/lib` rebuilt with no errors | Fix the TypeScript errors. Don't chain `cd functions` if you are already there: the build is skipped and an old `lib` is deployed |
| 3 | If Firestore rules changed: `npm run rules:build` | Developer | `firestore.deploy.rules` regenerated; `tests/unit/firestore-rules-build.test.ts` passes | Shorten the rules (compiled limit 256,000 bytes) or move the check into a function |

### Staging

| # | Step | Role | Expected result | If it does not happen |
| --- | --- | --- | --- | --- |
| 4 | Deploy changed functions to staging by name: `FUNCTIONS_DISCOVERY_TIMEOUT=60 npx.cmd firebase deploy --only functions:NAME1,functions:NAME2 --project staging` | Developer | "Deploy complete!" | 429 quota or first-time Eventarc errors: wait a minute and deploy the failed ones again. Missing secret: see Exceptions |
| 5 | Deploy changed rules and indexes to staging: `npx.cmd firebase deploy --only firestore:rules,firestore:indexes,storage --project staging` | Developer | "Deploy complete!" | When the CLI offers to delete indexes or functions that exist only online, answer **No** unless you removed them on purpose |
| 6 | Commit on `master` (merge the feature branch) and `git push origin master` | Developer | GitHub shows the commit on `master` | Resolve merge conflicts. In `guide-articles.ts` keep both sides' articles and take the higher edition |
| 7 | Wait for the staging build: Firebase console → project **zebron-staging** → App Hosting → backend **zebron** → Rollouts | Developer | A new rollout of your commit, finished (about 5–10 minutes) | Build failed: open the build log, fix, push again. Log says "Zebron environment: production": the backend lost `ZEBRON_ENV=staging` (`apphosting.staging.yaml` and the backend's environment name `staging`) |
| 8 | Open https://zebron--zebron-staging.us-east4.hosted.app and reload until the new version shows ("A new version is ready" → reload) | Developer | The amber **Staging: test data only** badge, and the change | A new page shows 404: the installed app is the old one. Reload, or clear site data |
| 9 | Test the change on staging as the people it affects (demo organizations: Douala Supermarket, Douala Beauty Salon, Bright Future Academy) | Tester | It works for each role; no new errors in the browser console | Fix on `master` and go back to step 1. Never test on production |
| 10 | Confirm `production` did **not** build: zebron-2b49f → App Hosting → **zebron-web** → Rollouts shows no new rollout | Developer | Latest production rollout unchanged | zebron-web follows the wrong branch: see Exceptions, "A push to master changed zebron.org" |

### Release to production

| # | Step | Role | Expected result | If it does not happen |
| --- | --- | --- | --- | --- |
| 11 | Ask the approver for the release, saying what will change, which functions and rules deploy, and what was tested | Developer → Approver | The approver says to release, or the standing approval (§3) covers it | Not covered and no approval: stop. The change stays on staging |
| 12 | Deploy the same functions to production: `… --only functions:NAME1,… --project production` | Release operator | "Deploy complete!" | As step 4 |
| 13 | Deploy the same rules and indexes: `… --only firestore:rules,firestore:indexes,storage --project production` | Release operator | "Deploy complete!" | As step 5. If the change moves a write from the browser to a function, deploy these rules **after** step 15 (see Exceptions) |
| 14 | Move production to master: `git push origin master:production` | Release operator | Fast-forward; GitHub shows `production` at the same commit as `master` | "non-fast-forward": `production` has commits `master` lacks (for example after a rollback). Stop and ask; never force-push without the approver |
| 15 | Wait for the production build (zebron-2b49f → App Hosting → zebron-web → Rollouts), then open https://zebron.org | Release operator | Rollout finished; the change is live; **no** staging badge | Build failed or the site is broken: roll back (Exceptions) and tell the approver |
| 16 | Import the knowledge articles in production: **Admin → Knowledge Center → Import guide** (/admin/knowledge/import-guide) → **Import** | Platform administrator | "Imported" with the new guide edition; the help assistant uses them within about 5 minutes | Import errors: fix the article in `guide-articles.ts` and release again |
| 17 | Measure speed on a slow phone: `npx -y lighthouse@12 https://zebron.org/ --only-categories=performance --form-factor=mobile --throttling-method=simulate --quiet --chrome-flags="--headless=new"` (and any page the release changed). For the last 7 days of real visits: `node scripts/web-vitals-report.mjs --prod` in PowerShell. **Releases that change RondConnect** (mandatory, ZEB-RCN-STR-001 7a E), on staging: an entry-level Android phone (about 2 GB RAM), Chrome DevTools "Slow 3G", the connection turned off and on while posting, and the report filtered to Cameroon | Release operator | Score, LCP and bytes downloaded, to put in the release notes; no big step back from the last release | LCP or bytes clearly worse: find the cause (a new library at startup, a large image) and fix it in the next release |
| 18 | Write the release notes (template ZEB-GOV-TPL-005), including the speed numbers from step 17, and add them to the register | Release operator | Notes list what changed, what was deployed, the speed and the rollback build | — |

## 6. Done when

- zebron.org runs the released commit (`production` = `master`), with
  functions, rules and indexes deployed to both projects.
- The articles are imported in production.
- The speed is measured and the release notes are written.

## 7. Exceptions

| Situation | What to do |
| --- | --- |
| **Deploying to staging fails with "In non-interactive mode but have no value for the secret NAME"** | Deploy functions by name and leave out the ones that need it. Staging never has `postToFacebookPage`, `receiveInboundEmail`, `syncUsajobsJobs`, `triggerUsajobsSync` or `verifyUsajobsCredentials`. A plain `--only functions` deploy fails. Secrets are set by the owner: `npx.cmd firebase functions:secrets:set NAME --project staging`. |
| **A push to master changed zebron.org** (the live branch was not saved) | 1. Check each backend's branch with the App Hosting API (`GET …/projects/<project>/locations/us-east4/backends/<backend>/traffic`, field `rolloutPolicy.codebaseBranch`). It must be `production` for zebron-web and `master` for staging's `zebron`. 2. With the approver's OK, set it with a `PATCH` to the same address with `?updateMask=rolloutPolicy.codebaseBranch`. The console's Settings → Deployment change must be **saved**; on 5 December 2026 an unsaved change sent a `master` push to zebron.org. 3. Roll production back (next row). 4. Changing the branch starts no build; the next push to that branch does. |
| **Production is broken after a release** | Roll back without a rebuild. Every build is kept. Use App Hosting → zebron-web → Rollouts → roll back, or the API: `POST …/backends/zebron-web/rollouts?rolloutId=<name>` with `{"build": "…/builds/<build id>"}`; list builds with their commit at `…/backends/zebron-web/builds`. Then move `production` to that build's commit (approver's OK), so the next release starts from it. Functions: deploy the previous version from the earlier commit. Rules: `git checkout <commit> -- firestore.rules storage.rules`, then deploy. |
| **The change moves a write from the browser to a function** | Order matters: 1. deploy the function; 2. release the website and wait for the rollout; 3. deploy the rules that block the browser write. Rules first would break the feature until the new website is live. |
| **Rules deploy says "409 Release … already exists"** | Misleading. Run again with `--debug`. The real error is usually "Total size of compiled executables must be smaller than 256000 bytes": shorten the rules. |
| **Staging shows "Header host … is not allowed" (HTTP 400)** | The address is missing from `allowedHosts` in `src/server.ts`. Add it and release. |
| **A new page shows 404 after a release** | The installed app (service worker) is the old version. Reload, or wait for "A new version is ready". |
| **Urgent fix needed in production** | Still goes through staging (steps 1–10), shortened to the affected test. The approver may approve by message. Never edit production directly. |

## 8. Escalation

| When | Contact | How |
| --- | --- | --- |
| Production broken after a release, or a deploy fails half-way | Release approver (Zebron owner) | At once, with what is broken and the rollback build |
| Branches or rollouts look wrong (a push built the wrong site) | Release approver | Before any further push. Don't push again until both live branches are checked |
| Data may have been lost or exposed | Zebron owner | At once; follow ZEB-OPS-SOP-002 Incident management (planned) |

## 9. Related documents

- `docs/ENVIRONMENTS.md` (ZEB-PLT-ENV-001): projects, addresses, staging differences, secrets
- ZEB-PLT-ARC-001 Platform Architecture
- ZEB-GOV-TPL-005 Release notes template
- Knowledge articles "Deploying Zebron" (`dev-deployment`), "Staging environment (developer)" (`dev-staging-environment`), "Testing changes on staging before they go live" (`staging-testing-before-release`)
- `CLAUDE.md`: knowledge articles, Firestore rules size

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-05 | Zebron platform team | First draft, from the release process set up with staging on 5 December 2026 |
| 1.0 | 2026-12-05 | Zebron platform team | Approved by the Zebron owner |
| 1.1 | 2026-12-22 | Zebron platform team (written with Claude) | Step 17: speed on a slow phone (Lighthouse) and from real visits, in the release notes (ZEB-RCN-STR-001 phase 1). Owner approval needed |
| 1.1 | 2026-12-22 | Zebron owner | Approved 1.1 ("Where do i approve. if it is here, then I approve!") |
| 1.2 | 2026-12-23 | Zebron owner (written with Claude) | §3 and step 11: standing approval to release what passed staging ("when any functionality passes stage testing, deploy them to prod") |
