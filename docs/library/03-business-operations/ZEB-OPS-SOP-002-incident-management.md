---
id: ZEB-OPS-SOP-002
title: "SOP: Incident management"
application: Business operations
type: Standard operating procedure
version: 1.3
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2027-01-01
created: 2026-12-05
last_reviewed: 2026-12-06
next_review: 2027-06-06
classification: Internal
language: en
---

# SOP: Incident management

## 1. Purpose

Restore Zebron (zebron.org and Zebron POS) quickly and safely when something
stops working for users, keep the people affected informed, and learn from it
so it does not happen again.

## 2. When to use it

An **incident** is anything that stops or seriously degrades Zebron for users,
or puts data or money at risk. For example:

- zebron.org or the POS does not load, or sign-in fails for everyone
- the Control Center badge is orange (**System Unstable**) and users notice
- a release broke a page or a feature in production
- emails stop (invitations, notifications), or the help assistant stops
  answering
- a security event: an account probing (many **Denied** actions), a leaked
  key, data visible to the wrong organization
- data lost or damaged, or the weekly backup shows **Problem**

A single person's problem (one account, one browser) is a support ticket, not
an incident: handle it in **Admin → Support**.

**Severity**

| Level | Meaning | Examples | Respond |
| --- | --- | --- | --- |
| **SEV-1** | Zebron or the POS is down, data is exposed or lost, or money is at risk | Site down; wrong organization sees data; leaked live key | At once, any time |
| **SEV-2** | An important feature is broken for many users, with no workaround | Sign-in failing for some; emails not sent; a release broke Contract & Billing | Within 2 hours |
| **SEV-3** | A feature is degraded or there is a workaround | Assistant writes no summary; one page slow; backup "Needs attention" | Next working day |

## 3. Roles and permissions

| Role | Zebron role needed | Does |
| --- | --- | --- |
| Incident lead | Platform Administrator (with Firebase / Google Cloud access for SEV-1/2) | Steps 1–12: assesses, decides, fixes or rolls back, communicates |
| Release approver | Zebron owner | Approves a rollback or emergency release to production (ZEB-PLT-SOP-001); is told of every SEV-1 and SEV-2 |
| Developer | Repository and Firebase access | Investigates and fixes when the cause is in the code |
| Support | Platform Administrator, Support or Operator | Answers tickets and messages from affected organizations |

## 4. Before you start

- You can sign in to zebron.org as a platform administrator, and to the
  Firebase console (project **zebron-2b49f**) and Google Cloud for SEV-1/2.
- You know where the quick links are: **Control Center → Maintenance**
  (Firebase, Resend, Cloudflare, Stripe, Gemini…).
- Keep notes as you go (time, what you saw, what you did): they become the
  incident record (step 12).

## 5. Steps

| # | Step | Role | Expected result | If it does not happen |
| --- | --- | --- | --- | --- |
| 1 | **Confirm it.** Open zebron.org (and https://zebron-pos-app.web.app for the POS) in a private window; try the reported page with a test account. Open **Admin → Control Center** and read the badge and **Overview**. | Incident lead | You can reproduce it, or you see it in the Control Center. | Can't reproduce: ask the reporter for the page address, account, time and a screenshot; treat it as a support ticket until it is confirmed. |
| 2 | **Set the severity** (section 2) and start the notes with the time it began. For SEV-1 and SEV-2, tell the release approver now. | Incident lead | Severity recorded; approver informed. | Approver unreachable: carry on; a rollback to the last good build is always allowed for SEV-1 (step 6). |
| 3 | **Check for a recent change.** Was there a release in the last hours? Look at App Hosting → zebron-web → **Rollouts** (zebron-2b49f) and the latest release note (ZEB-PLT-RN-NNN). | Incident lead | You know whether a release, rules or functions deploy happened just before. | — |
| 4 | **Check the outside services.** status.firebase.google.com; the Resend dashboard (emails); Gemini (AI Studio); Cloudflare (domain). See the Knowledge Center article "Outside services Zebron depends on". | Incident lead | Either an outside service is down (wait and inform, step 8) or it is ours. | — |
| 5 | **Look at the evidence.** Control Center → **Operational Monitoring** (health checks, operational events, **Audit Trail**: red failures, orange **Denied**); Firebase console → Functions → **Logs**; Cloud Run logs for zebron-web; the browser console on the broken page. | Incident lead / Developer | You have the error message and which part fails (website, a function, rules, an index, a service). | Use the Knowledge Center troubleshooting articles ("Troubleshooting access and roles", "Troubleshooting pages and data"); many errors map to "not deployed" or "index still building". |
| 6 | **Contain it.** Choose the fastest safe action: **roll back** the website to the last good build (App Hosting → Rollouts, no rebuild; ZEB-PLT-SOP-001, Exceptions); redeploy the previous functions or rules from the earlier commit; set one application to **Maintenance** or **Off** in **Control Center → Applications**; suspend an organization or one application; or disable an account (Firebase → Authentication → Users). | Incident lead (rollback with the approver's OK, except SEV-1) | Users are no longer harmed. | Rollback fails: tell the approver, keep the application in Maintenance, and continue with step 7. |
| 7 | **Security incidents also:** rotate any leaked key (`firebase functions:secrets:set NAME`, then redeploy the functions that use it); disable the account involved; check the Audit Trail and the organization's Audit Log for what was read or changed; keep the evidence (do not delete logs or records). | Incident lead | The key no longer works; the account is blocked; you know what was touched. | Personal data was exposed: tell the Zebron owner at once (legal duties may apply, including in Cameroon). |
| 8 | **Inform the people affected.** For SEV-1/2: a short email from the contact mailbox (Support) to affected organization owners: what is wrong, what still works, when you will write again. Answer related tickets with the same message. | Support | Owners know; tickets are linked to the incident. | — |
| 9 | **Fix the cause.** The developer fixes it on master; test on staging (https://zebron--zebron-staging.us-east4.hosted.app); release to production following ZEB-PLT-SOP-001 with the approver's OK. | Developer / Release approver | The fix is live; production is on a tested commit. | Fix not ready: stay on the rollback; keep users informed. |
| 10 | **Restore data if needed.** A recent mistake: point-in-time recovery (Google Cloud console → Firestore → Disaster recovery, any minute in the last 7 days; for the main database from 23 December 2026 on). Shop or equipment data (database `zebron-pos`): the same, or a Sunday backup kept 8 weeks, restored into a new database. Larger loss in the main database: import a backup (**Admin → Backups**, `gcloud firestore import gs://<project>-firestore-exports/platform-backups/<backup>/firestore`), on a copy project first if you can. | Incident lead with the approver | Data is back as it was. | Stop and ask the approver before overwriting anything you can't get back. |
| 11 | **Confirm recovery.** Repeat step 1; the badge is green; set applications back **On**; resolve the operational events. Write to the same owners that it is fixed. | Incident lead | Everything works; owners informed; tickets resolved. | — |
| 12 | **Write the incident record** within 3 working days for SEV-1/2: what happened, timeline, impact (who, how long), cause, what fixed it, and what will stop it happening again. Update the affected documents (manuals, this SOP, the release note) and add a troubleshooting article if it can recur. | Incident lead | Record stored with the release notes; follow-up tasks agreed with the approver. | — |

## 6. Done when

- Users can use the affected part of Zebron again, confirmed by a test with a
  real (test) account.
- Owners who were told about the incident have been told it is over.
- For SEV-1/2, the incident record is written and its follow-ups are agreed.

## 7. Exceptions

| Situation | What to do |
| --- | --- |
| The cause is an outside service (Firebase, Resend, Gemini, Cloudflare) | You can't fix it: inform users (step 8), watch its status page, and confirm recovery when it returns (step 11). |
| Emails stopped | Resend dashboard: is the key valid, the domain verified, the free plan (100 a day, 3,000 a month) used up? See **Admin → Usage and costs**. Actions still succeed when emails fail. |
| The help assistant writes no summary | Gemini key, credit or model retired (402/404 in the logs). Pick a newer model in Admin → Configuration → Help assistant; no deploy needed. |
| "Missing or insufficient permissions" after a release | Rules or indexes not deployed with the release: deploy them from the released commit. |
| The weekly backup shows **Problem** | Press **Back up now**; if it fails again, check the backup's error and the function logs. Not urgent unless data is also lost (then SEV-1). |
| **Full database export: Failed** (backups "Needs attention", "With problems") | The one-time export setup is missing. `403 The caller does not have permission`: grant the functions account `roles/datastore.importExportAdmin`. `400 Bucket ... is in location us-east1`: create the bucket `<project>-firestore-exports` in us-central1 and give the Firestore service agent `roles/storage.admin` on it. Commands: Admin → Backups → Set up Google Cloud protection. Then **Back up now**; the export should show **ready**. |
| Maintenance mode | Closes every page to visitors within about 2 minutes, with your message; administrators, sign-in and support stay open. It does not stop Zebron POS or background work. For one application, use **Control Center → Applications** (Maintenance or Off). |
| The POS (zebron-pos-app.web.app) is down but zebron.org works | Tills keep selling offline and send sales later. Check the POS hosting and the `zebron-pos` database; roll back the POS hosting release in the Firebase console (Hosting → zebron-pos-app → release history). |

## 8. Escalation

| When | Contact | How |
| --- | --- | --- |
| Every SEV-1 and SEV-2 | Release approver (Zebron owner) | At once, by phone or WhatsApp, then email with the notes |
| Personal data exposed, a key leaked, or money at risk | Zebron owner | At once; the owner decides on telling customers and authorities |
| Cause in Google Cloud / Firebase itself | Google Cloud support | Console → Support, with the project ID and times |
| Not resolved within 4 hours (SEV-1) or 1 working day (SEV-2) | Zebron owner | Agree whether to keep the rollback, switch the application off, or bring in outside help |

## 9. Related documents

- ZEB-PLT-SOP-001 Software release and deployment (rollback)
- ZEB-PLT-UM-002 Platform administrator manual
- ZEB-PLT-SEC-001 Scaling and security runbook (`docs/SCALING-AND-SECURITY-RUNBOOK.md`, §8 Rolling back)
- ZEB-PLT-ARC-001 Platform architecture
- Knowledge Center: "Troubleshooting access and roles", "Troubleshooting pages
  and data", "Outside services Zebron depends on", "Backups: back up and
  download everything", "Fixing Security tab warnings"

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-05 | Zebron platform team (written with Claude) | First version, from the release SOP, the security runbook and the Knowledge Center articles (edition 258) |
| 1.0 | 2026-12-06 | Zebron owner | Approved ("Yes, approve them") |
| 1.1 | 2026-12-22 | Zebron platform team (written with Claude) | Step 10 and troubleshooting: full database export bucket, setup and errors. Owner approval needed |
| 1.1 | 2026-12-22 | Zebron owner | Approved 1.1 ("Where do i approve. if it is here, then I approve!") |
| 1.2 | 2026-12-23 | Zebron platform team (written with Claude) | Maintenance mode closes pages to visitors. Approved by the Zebron owner on 1 January 2027 |
| 1.3 | 2026-12-23 | Zebron platform team (written with Claude) | Step 10: recovery of the shop and equipment database. Approved by the Zebron owner on 1 January 2027 |
