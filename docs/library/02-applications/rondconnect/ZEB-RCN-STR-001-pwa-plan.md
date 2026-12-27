---
id: ZEB-RCN-STR-001
title: "RondConnect: an exceptionally optimized PWA (plan)"
application: Platform
type: Strategy
version: 1.2
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2026-12-22
created: 2026-12-22
last_reviewed:
next_review:
classification: Internal
language: en
---

# RondConnect: an exceptionally optimized PWA (plan)

**Approved 22 December 2026; phase 1 in progress.** Measurements are from the code and the
production build of 22 December 2026 (commit `c093e95`).

## 1. Purpose

Decide how RondConnect becomes an app people install and use every day,
including on cheap Android phones and slow, expensive mobile data in
Cameroon, without building separate iPhone and Android apps now.

## 2. Scope

RondConnect (`/community`: feed, groups, Messages, members, notifications)
and what it shares with the rest of Zebron (app shell, sign-in, service
worker). Not in scope: native apps (section 9 says when to reconsider),
other Zebron applications except where they share the code.

## 3. Intended audience

The owner (decisions in section 10) and developers (the work in section 7).

## 4. Summary

Zebron is **already a PWA**, and a good one: installable, an offline app
shell, offline Firestore data, offline posting in RondConnect, push
notifications for Messages, comments and RondConnect notifications, photos
shrunk before upload. The plan is therefore not "build a PWA" but close six
gaps that matter most on a slow phone in Cameroon:

1. The first visit downloads too much code (530 KB compressed, 2.2 MB unpacked).
2. Feed photos are downloaded at full size (1280 px) on small screens.
3. Nothing saves data on purpose: no Data saver, videos and photos load anyway.
4. The first visit after a quiet spell waits for the server to start.
5. Nobody measures speed on real phones.
6. Getting people to install (and so to receive notifications on iPhone) is left to chance.

Each phase has a target that can be measured. Phases 1 to 3 need no new
paid services; phase 4 has a small monthly cost (section 8).

## 5. What already exists

| Capability | How | Where |
| --- | --- | --- |
| Install | Web app manifest (name, icons, standalone, shortcuts), **Install the Zebron app** menu item, iPhone instructions | `public/manifest.webmanifest`, `core/services/pwa.service.ts` |
| App shell offline | Angular service worker: app code prefetched, page code stored when first opened, fonts kept 60 days | `ngsw-config.json` |
| Data offline | Firestore persistent cache (IndexedDB, all tabs); cleared on sign-out | `core/services/firebase-config.ts` |
| RondConnect offline | Post, react, comment and save while offline; sent on reconnect | knowledge article `dev-community-offline` |
| Updates | "A new version of Zebron is ready", missing-code recovery | `pwa.service.ts` |
| Push | Firebase Cloud Messaging: Messages, RondConnect notifications, comments, support, bookings; categories people can turn off | `functions/src/push-notifications.ts`, `features/notifications/push-notification.service.ts` |
| Photos | Shrunk in the browser to at most 1280 px, WebP; long browser caching | `community-post-image.service.ts` |
| Installed-app feel | Bottom navigation bar, pull to refresh, compact footer | `app-nav-bar`, `pull-to-refresh` |

## 6. Gaps, measured

| # | Gap | Measured | Why it matters |
| --- | --- | --- | --- |
| G1 | Startup code | Initial total 2.21 MB raw, **530 KB** compressed (budget warns at 1.8 MB raw). Firestore alone about 570 KB raw. RondConnect's own page code: 146 KB raw, 31 KB compressed | On a 3G connection (about 400 kbit/s real) 530 KB is about 10 s before RondConnect can start, on the **first** visit. Returning visitors get it from the service worker |
| G2 | Photo size | One stored size, 1280 px WebP (often 150–400 KB). The feed shows it 360–600 px wide on phones. No smaller version | A feed of 10 photos can cost 2–3 MB of data; a 480 px version is about 4–6 times smaller |
| G3 | Data saving | No check of the browser's Save-Data setting or connection type; no Data saver choice | People on prepaid data stop opening apps that eat it |
| G4 | Cold start | `apphosting.yaml` `minInstances: 0` | The first visitor after a quiet spell waits a few extra seconds for the server |
| G5 | Measurement | No real-user speed measurement (no Web Vitals) | Without numbers we can't tell whether a change helped people in Douala |
| G6 | Install and iPhone push | Install item exists but nothing invites at the right moment; iPhone push only works once installed | Installed people come back more and get notifications |
| G7 | Offline first open | A page never opened on the device doesn't open offline; the feed shows only posts already read | Acceptable; worth one improvement (phase 3) |
| G8 | App stores | Not listed | Some people look for apps only in the Play Store |

## 7. The plan

### Phase 1: measure (1 week)

**Built (22 December 2026).** `WebVitalsService` (src/app/core/performance) measures LCP, INP, CLS, FCP and TTFB on 1 page load in 4 (`VITALS_SAMPLE_RATE`), loading the `web-vitals` library only on those, when the page is idle. When the page is hidden it sends one record to `POST /api/vitals` (src/server.ts), which checks it (`cleanVitalsRecord`) and writes one structured log line (`message: webvitals`). No Firestore writes, no personal data: route group without ids, country setting, language, connection type, device memory, installed or not, first or returning visit. `node scripts/web-vitals-report.mjs [--prod] [--days N] [--route /community]` prints the 75th percentile and share of good visits overall and by country, connection, first or returning visit, installed, device memory and page. Decision 5 (where numbers are kept) taken: server logs, no new service.

**Baseline (Lighthouse, slow 4G phone, zebron.org home, 22 December 2026):** performance score 23, first content 7.8 s, LCP 15.0 s, blocking time 750 ms, CLS 0.29, **2.7 MB downloaded** (2.1 MB JavaScript, 317 KB styles). RondConnect (`/community`) sends signed-out visitors to sign-in, so it has no separate signed-out number. **Cause found:** zebron.org sent every file uncompressed (no gzip or Brotli). Fixed in `src/server.ts` with the `compression` middleware, which brings the code to about 530 KB; the remaining startup size is phase 2. CLS 0.3–0.6 on several pages (Market, Jobs, RondConnect) is also to fix in phase 2. Every release now records these numbers (ZEB-PLT-SOP-001 step 17).

As planned:


- Record Core Web Vitals (LCP, INP, CLS) and the connection type from real
  visits with the small `web-vitals` library, sampled, with no personal data.
- One Lighthouse run per release on a throttled "slow 4G, low-end phone"
  profile for `/community`, kept in the release note.
- **Target set from it:** for example "LCP under 2.5 s for 75 % of visits in
  Cameroon".

### Phase 2: lighter first visit (2–3 weeks)

**Started 22 December 2026. Done so far:**

- **No Firebase sign-in frame:** `firebase-config.ts` starts Auth with `initializeAuth` and the same saved sign-in as before (IndexedDB, localStorage, sessionStorage) but without the popup and redirect resolver, which loaded `firebaseapp.com/__/auth/iframe.js` (about 94 KB) on every page. Zebron signs in with email and password only; a popup or redirect sign-in added later must pass `browserPopupRedirectResolver` to that call.
- **No header jump on server-rendered pages:** the app shell (`app.ts`) starts from the address the visit opened (`startUrl`). Before, it read `router.url`, which is `/` until the first navigation ends, so it removed the server-rendered header and added it back (layout shift on /cm, blog, jobs).
- **No footer jump:** `<main>` is at least one screen tall (`min-h-dvh`), so the footer starts below the first screen instead of being pushed down when the page fills in.
- **Budget:** startup code warns above 2.25 MB and fails above 2.4 MB (it is 2.21 MB raw, 531 KB compressed), so it can't grow unnoticed.
- **Measured on a local build:** home layout shift 0.29 → 0.025; /cm 0.161 → 0.021; FAQ 0.007; Jobs 0.002; no sign-in frame. Staging numbers: see the revision history.
- **Home page (/) rendered on the server** (27 December 2026): visitors in Cameroon, French readers and signed-in people still wait for the app, so nobody sees the wrong page first. Until then it was built in the browser on purpose, because of the visitors in Cameroon.

**What the startup code is (esbuild stats, 1.8 MB raw):** Firestore 371 KB plus re2js 146 KB and WebChannel 50 KB; Angular Material 213 KB (form field 57 KB through the form-field defaults in app.config, button, menu, dialog, tooltip, snack bar); Angular core, router and common; Firebase Auth 75 KB; Storage 33 KB; app.routes.ts 45 KB; hot-toast 37 KB. **Next steps** (each needs a refactor): load Storage only when a page uploads or shows a file (about 19 files use it); move dialogs and snack bars out of the shell; split the route table's inline data; replace the Material Icons font (125 KB, the legacy Google Fonts font cannot be subset) with Material Symbols limited to the icons Zebron uses. That last one is risky because some icon names come from data. Firestore stays at startup (sign-in and most pages need it at once).

As planned:


- **Load RondConnect's feed before the rest:** check what `/community`
  imports at startup and move anything not needed for the first screen behind
  `@defer` or lazy routes (as already done for the assistant and the call panel).
- **Firestore later where possible:** the first RondConnect screen for a
  signed-out visitor can be server-rendered HTML that needs no Firestore
  until they act. Signed-in feeds still need it.
- **Budget:** lower the warning to the measured value minus 10 % so new code
  can't grow it silently (`angular.json` budgets).
- **Server:** decide `minInstances: 1` (section 8).
- **Target:** first visit under 400 KB compressed; RondConnect usable in
  under 5 s on slow 4G.

### Phase 3: data saving and photos (2–3 weeks)

- **Two photo sizes:** at upload, also store a 480 px WebP (about 30–60 KB).
  The feed uses `srcset` so phones download the small one and computers the
  large one; opening a photo loads the full one. Existing photos keep one size
  (or a one-time job creates the small ones).
- **Data saver** (Settings → RondConnect, on by default when the browser
  says Save-Data or the connection is 2G/3G): photos show a light preview and
  load on tap, videos never autoplay, fewer posts per page.
- **Offline feed:** keep the newest 20 posts of the person's feed and their
  groups ready (already in the Firestore cache once read; add a light
  prefetch when on Wi-Fi), and show "Saved posts you can read offline".
- **Target:** a 10-post feed under 500 KB on a phone with Data saver on.

### Phase 4: install and notifications (2 weeks)

- **Invite at the right moment:** after a person's second visit, or after
  they post or get a reply: "Install Zebron: open it from your home screen and
  get notified of replies." Never on the first screen; easy to dismiss for 30 days.
- **iPhone:** the invite shows the Share → Add to Home Screen steps, and the
  notification settings explain that iPhone notifications need the installed app.
- **Notifications that bring people back:** a reply to my post, a mention, a
  new post in my group (grouped, at most one an hour per group), Messages.
  Everything off-able per category (already built).
- **Target:** installs and notification opt-ins counted per country (phase 1
  numbers).

### Phase 5: Play Store listing (optional, 1–2 weeks)

- Publish the same PWA in Google Play as a **Trusted Web Activity** (a thin
  Android wrapper, made with Bubblewrap or PWABuilder): no new code, updates
  still come from zebron.org, needs a Play developer account (one-time fee)
  and a `/.well-known/assetlinks.json` file.
- Apple's App Store does not accept a plain wrapper; an iPhone app would be
  native work (section 9).

## 7a. Owner's additions (22 December 2026)

Five improvements from the owner, folded into the phases above. Notes say what the web allows today.

| # | Addition | Where it goes | Notes |
| --- | --- | --- | --- |
| A | **Data Saver as a platform capability** (Zebron Data Management: network detection, preferences, bandwidth, media loading policies, sync policies, usage monitoring), part of the Zebron Ecosystem Foundation (ZEB-PLT-ARC-003) | Phase 3: build one `DataSaverService` in `core/`, with the preference in the person's settings and a setting in the settings register; RondConnect first, then Learning, Market and blog declare their own media policy | Network detection is partial: Android Chrome reports connection type and Save-Data; iPhone Safari reports neither, so there the person's own choice decides |
| B | **Adaptive media quality**: 320 px thumbnails, 480 px previews, 1280 px large, original on demand | Phase 3: create the sizes at upload (photos are already redrawn in the browser), `srcset` and `sizes` so the browser picks; Data Saver caps the size | Zebron keeps no originals today (photos are reduced to 1280 px before upload). Keeping originals costs storage for every photo; propose 1280 px as the largest and originals only for chosen cases (for example Market listings). Existing photos keep one size unless a one-time job makes the others |
| C | **Smart synchronization**: order text posts, comments and reactions, messages, notifications, images, videos; large uploads can wait for Wi-Fi | Phase 3 | Firestore sends its own queued writes (text, reactions, comments) in order and they are small; the order to control is Zebron's upload queue (photos, videos, files). "Wait for Wi-Fi" works where the browser reports Wi-Fi (Android Chrome); elsewhere "Upload large files only when I choose" |
| D | **Measure data used**: bytes per feed session, image size and count, video, Firestore reads, sync data | Phase 1b (next): add to the speed record from the browser's Resource Timing | Zebron's own files are measured exactly. Photos from Firebase Storage are cross-origin without a Timing-Allow-Origin header, so the browser hides their size: count them and estimate from the stored size. Firestore reads can be counted from documents received (an estimate; cached documents cost nothing) |
| E | **Low-end device testing, mandatory for every RondConnect release**: entry-level Android, limited RAM, slow 3G, intermittent connection, costly data | Release SOP (ZEB-PLT-SOP-001), now | Lighthouse already simulates a mid-range phone on slow 4G. Add: Chrome DevTools "Slow 3G" and offline toggling, the real-visit report filtered to Cameroon and 1–2 GB devices, and at least one real entry-level Android phone (about 2 GB RAM) kept for testing |

## 8. Costs

| Item | Cost |
| --- | --- |
| Phases 1–4 | Development time only. Web Vitals sampling adds a few writes a day; the small photo version adds about 15 % storage per photo |
| `minInstances: 1` | A steady monthly charge for one always-on server instance (check the current App Hosting price before deciding) |
| Play Store | One-time Google Play developer registration |

## 9. When to build native apps

Reconsider when at least one is true: Zebron needs device features the web
can't use (contacts, Bluetooth, background location), iPhone notifications
without installing become essential, or the App Store listing itself is
needed for partners. The PWA keeps its value then: native apps would use the
same Firebase backend, rules and functions.

## 10. Decisions for the owner

1. ~~Approve the plan and the order of phases.~~ Approved 22 December 2026.
2. `minInstances: 1` on production (cost against faster first visits).
3. Data saver **on by default** on slow connections in Cameroon?
4. Play Store listing (phase 5): yes or later?
5. ~~Where speed numbers are kept.~~ Server logs (phase 1).

## 11. Risks

- **Over-optimizing before measuring:** phase 1 first.
- **Stale offline data:** posts read offline may be old; the offline notice
  already says so.
- **Storage limits on cheap phones:** keep the offline feed small (20 posts)
  and never store videos offline.
- **iPhone limits** change with iOS versions; re-check each year.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-22 | Zebron platform team (written with Claude) | First draft, from the owner's request and measurements of commit `c093e95` |
| 1.0 | 2026-12-22 | Zebron owner | Approved ("Approve, start phase 1") |
| 1.0 | 2026-12-22 | Zebron platform team (written with Claude) | Phase 1 built: speed from real visits, report script; decision 5 taken (server logs) |
| 1.1 | 2026-12-22 | Zebron owner, written up with Claude | Section 7a: the owner's five additions (platform Data Saver, adaptive media, smart sync, data-use measurement, low-end device testing) |
| 1.2 | 2026-12-22 | Zebron platform team (written with Claude) | Phase 2 started: no Firebase sign-in frame, no header or footer jump, size budget; startup code breakdown and next steps |
| 1.2 | 2026-12-22 | Zebron platform team (written with Claude) | Staging (commit `2c81492`), Lighthouse slow 4G phone, /cm: score 37 → 44, LCP 5.9 → 5.5 s, CLS 0.055 → 0.02 (0.161 earlier the same day), 1,187 → 1,038 KB, no sign-in frame. Home: Lighthouse could not finish on the test computer (CPU busy); local build CLS 0.29 → 0.025 |
| 1.2 | 2026-12-27 | Zebron platform team (written with Claude) | Phase 2: Zebron's own icon file (ZEB-PLT-RN-142); home page rendered on the server. Loading the database code later was measured and set aside: 216 files use it, and the stories page would show its text about 0.2 s sooner at most |
