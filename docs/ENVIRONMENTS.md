# Zebron environments

Zebron runs in separate environments so changes are tested before they reach
real organizations. Each is its own Firebase project: its own accounts,
databases, files, functions, secrets and website. Data and keys are never
shared between them.

| Environment | Where | Data | Payments | Who |
| --- | --- | --- | --- | --- |
| Development | A developer's computer (`ng serve`; Firebase emulators planned) | Disposable | Stripe test mode | Developers |
| Staging | Firebase project `zebron-staging` | Fictional demo organizations | Stripe test mode, Mobile Money sandboxes | Zebron team and selected testers |
| Production | Firebase project `zebron-2b49f`, zebron.org | Real organizations and customers | Live | Everyone |

A public demonstration site (for example demo.zebron.org) can come later, as
its own environment, so testers never break the demo.

## How the code knows its environment

- **Website (browser and server rendering):**
  - `src/app/core/environment/environments.ts` holds each environment's Firebase settings.
  - `active-environment.ts` says which one this build uses.
  - `scripts/set-environment.mjs` runs before every `npm run build` (npm `prebuild`) and sets it from `ZEBRON_ENV`: `production`, the default, or `staging`.
  - The staging App Hosting backend sets `ZEBRON_ENV=staging` in `apphosting.staging.yaml`.
  - Keep `active-environment.ts` at `'production'` in git.
- **Outside production the website:**
  - shows an amber **Staging: test data only** badge on every page (`app.ts`);
  - tells search engines not to index it (`X-Robots-Tag: noindex` in `server.ts`).
- **Allowed hosts:** server rendering only answers the hosts listed in `allowedHosts` in `src/server.ts` (others get "Header "host" … is not allowed", HTTP 400). Staging's are there; add any new address (for example a custom staging domain).
- **Cloud Functions:** `functions/src/environment.ts` decides from the project ID. Only `zebron-2b49f` is production; every other project, and the emulators, are not. A copy can never believe it is production by mistake.
- **Firebase CLI aliases** (`.firebaserc`): `production` (also `default`) and `staging`. Always name the project when deploying: `--project staging` or `--project production`.

## What staging does differently

- **Email:**
  - Every Resend send goes through `resendFetch()`.
  - Outside production it sends only to `@zebron.org` addresses and to addresses in `STAGING_EMAIL_ALLOWLIST` (comma separated, in `functions/.env.zebron-staging`, not in git).
  - Other recipients are dropped and logged.
  - Subjects start with `[STAGING]`.
  - Inbound email is forwarded only to allowed addresses.
- **Facebook:** `postToFacebookPage` refuses with "Posting to Facebook only works on the live Zebron, not in staging."
- **Stripe:** staging's `STRIPE_SECRET_KEY` must be a **test** key (`sk_test_` or `rk_test_`).
- **Scheduled jobs** run on staging's own data. Their emails follow the email rule above.

## Secrets in staging

Set each one in the staging project, never with production values for payments or social accounts:

```
npx.cmd firebase functions:secrets:set NAME --project staging
```

| Secret | Staging value |
| --- | --- |
| `STRIPE_SECRET_KEY` | A Stripe **test** key |
| `RESEND_API_KEY` | A Resend key (sending is limited as above) |
| `RESEND_WEBHOOK_SECRET` | Any value until inbound email is set up for staging |
| `GEMINI_API_KEY` | A key for the help assistant (or a separate one for staging) |
| `FACEBOOK_PAGE_TOKEN` | Any placeholder (posting is off in staging) |
| `USAJOBS_API_KEY`, `USAJOBS_USER_AGENT` | The same values as production, or placeholders if staging should not import jobs |

## Functions not deployed to staging

Staging leaves out the functions whose secrets it does not have: `postToFacebookPage` (never needed in staging), `receiveInboundEmail` (staging receives no mail), and the US job import (`syncUsajobsJobs`, `triggerUsajobsSync`, `verifyUsajobsCredentials`; the first two are there since 23 December 2026 from a memory test, with a placeholder key and the schedule paused). Deploy staging functions by name (all others), or set those secrets first; a plain `--only functions` deploy fails while they are missing.

## Releases

| Branch | Builds |
| --- | --- |
| `feature/*` | nothing (work in progress) |
| `master` | the **staging** website (backend `zebron` in zebron-staging) |
| `production` | **zebron.org** (backend `zebron-web` in zebron-2b49f) |

- Finished work is merged into `master`; staging rebuilds by itself.
- A release moves `production` up to `master`: `git push origin master:production` (fast-forward only).
- Functions and rules deploy by hand: `--project staging` first, then `--project production` at release.

## Setting up staging (state)

- [x] Project `zebron-staging`, web app, CLI alias
- [x] Firestore `(default)` in nam5 (the same as production)
- [x] Billing (Blaze) linked
- [x] Rules and indexes, Authentication (email and Google), Storage (us-east1) and its CORS
- [x] Secrets: STRIPE_SECRET_KEY (test), RESEND_API_KEY, GEMINI_API_KEY; the other four later
- [x] Functions (161; all but the five above). The four missing secrets hold the word placeholder
- [x] App Hosting backend `zebron` in us-east4, https://zebron--zebron-staging.us-east4.hosted.app, building from `master`; environment name `staging`
- [x] Fictional demo organizations: `node scripts/seed-staging-demo.mjs` (Douala Supermarket, Douala Beauty Salon, Bright Future Academy; 8 people; sign-ins in scripts/.staging-demo-accounts.local.json, not in git). Uses your gcloud sign-in; safe to run again. The clean organizations for the videos are separate: `--videos-shop`, `--videos-school`, written only with `--yes` (ZEB-OPS-ENV-001); the shop was created on 25 December 2026, the school not yet
- [x] Zebron POS: database `zebron-pos` (europe-west9, delete protection), Hosting site `zebron-pos-staging` (https://zebron-pos-staging.web.app, deployed from the zebron-pos folder), its domain in Authorized domains; the demo till on a site of its own, `zebron-pos-demo-staging` (https://zebron-pos-demo-staging.web.app, same build, target `pos-demo`, since 2 January 2027; on zebron.org `zebron-pos-demo`, https://zebron-pos-demo.web.app), and the copy functions `syncPosTenantOn…Write`
- [x] Branch `production` created (5 Dec 2026); the production backend builds from it and the staging backend from `master` (switched in the console)
