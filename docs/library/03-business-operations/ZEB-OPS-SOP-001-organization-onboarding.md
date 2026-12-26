---
id: ZEB-OPS-SOP-001
title: "SOP: Organization onboarding"
application: Business operations
type: Standard operating procedure
version: 1.4
status: Draft
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2026-12-06
created: 2026-12-05
last_reviewed: 2026-12-25
next_review: 2027-06-06
classification: Internal
language: en
---

# SOP: Organization onboarding

## 1. Purpose

Take an organization from its application on zebron.org to an active
organization whose owner has finished setup and whose team can sign in.

## 2. When to use it

- A new **Organization Application** is submitted (the Control Center
  **Overview** counts organization sign-ups; the contact mailbox gets a
  notification).
- An existing organization asks for another application, a transfer of
  ownership or a change, through **Contract & Billing** (these arrive in
  **Admin → Partner Requests**; steps 11–12).

## 3. Roles and permissions

| Role | Zebron role needed | Does |
| --- | --- | --- |
| Reviewer | Platform Administrator | Steps 1–8 and 11–12: reviews, approves or rejects, checks provisioning, follows up |
| Applicant / owner | Signed-in Zebron account; becomes **Owner** on approval | Submits the application (before step 1), completes onboarding (step 9), invites the team (step 10) |
| Second platform administrator | Platform Administrator | Reviews a rejection or an unusual case when asked (section 8) |

## 4. Before you start

- You are signed in to zebron.org with a platform administrator account and
  two-step verification.
- The Control Center badge is green (**System Operational**). If it is orange
  or red, finish ZEB-OPS-SOP-002 first.
- You know which applications Zebron currently offers to new organizations
  (applications switched **Off** in **Control Center → Applications** cannot be
  provisioned).

## 5. Steps

| # | Step | Role | Expected result | If it does not happen |
| --- | --- | --- | --- | --- |
| 1 | Open **Admin → Control Center → Overview** and click the organization sign-ups number, or go to `/admin/organizations/applications`. | Reviewer | The **Organization Applications** list, with the new application as **Submitted**. | Press the reload button on the list. If it is still missing, the applicant may have only saved a draft: ask them to choose **Submit Application**. |
| 2 | Open the application and press **Start Review**. | Reviewer | Status **Under Review**; the applicant sees "Under Review" on **View application status**. | Only a **Submitted** application can be reviewed. If the button fails, sign out and in again (your administrator access is on your sign-in) and retry. |
| 3 | Check the organization information: name, country, website or phone, the primary contact's name and email, and **which account sent the application**: that account becomes the owner. The page does not show the type of business, NIU or RCCM; ask by email if you need them. | Reviewer | Details are complete and plausible; the applicant is the person who should be owner. | Contact the applicant from the contact mailbox. If they cannot fix it, reject in step 5 with the reason. |
| 4 | Check the applications requested against what Zebron offers and what the organization's type of business needs. If the yellow box **Wanted: agree this with the applicant** is shown, note the package or applications they want, check on the Prices page that Zebron still offers them, and agree the price and details with the primary contact. | Reviewer | Each requested application is switched on platform-wide. You and the applicant agree on the package. | Note anything Zebron cannot provide yet in your reply to the applicant; it can be requested later from **Contract & Billing**. |
| 5 | To refuse: type a clear **Rejection Reason** and press **Reject Application**. | Reviewer | Status **Rejected**; the applicant sees the reason. Stop here. | The button stays grey until a reason is typed. |
| 6 | To accept: press **Approve Application**. | Reviewer | The application is approved and provisioning runs on its own: **Approved → Provisioning → Onboarding**. The organization is created, the account that applied becomes its **Owner**, and the **Requested Applications** are switched on with country, currency, time zone and language set from the country. What is in the **Wanted** box is **not** switched on. | If it stops at **Approved** or **Provisioning**, or shows an error, see section 7 (**Recover Provisioning**). |
| 7 | Open **Admin → Organizations** and find the new organization. | Reviewer | Its card shows the organization with status Onboarding and the owner. **View/Edit → Applications** lists the requested applications as active. | Use **Recover Provisioning** on the application (section 7). |
| 8 | Write to the owner from the contact mailbox: the application is approved; sign in at zebron.org, open **Partner Portal**, **Enter** the organization and finish the setup; if a package was agreed, name its applications and ask the owner to request each one in **Contract & Billing → Applications** (you approve them in step 12); link to the Knowledge Center articles "Completing organization onboarding" and "Inviting people and changing roles". | Reviewer | The owner has the email. | If it bounces, check the primary contact email in the application. |
| 9 | Complete onboarding: **Organization Profile**, **Owner Profile**, **Invite Team** (can be skipped), **Configuration**, then **Go to Partner Dashboard**. | Owner | Application status **Active**; the owner lands on the organization dashboard. | Owner follows ZEB-PLT-UM-001 §4. If a step will not save, they open a support ticket (**My Account → Help & Support**). |
| 10 | Invite the team from **Administration → Staff & Access Management → Invite member**. | Owner | Invited people accept and appear as members with their roles. | ZEB-PLT-UM-001 §6 lists the invitation messages and what each means. |
| 11 | About one week later, check the organization in **Admin → Organizations** and its **Contract & Billing** requests in **Admin → Partner Requests**. | Reviewer | The organization is Active, has members, and its owner has accepted the partner agreement. | If onboarding is not finished, write to the owner again and offer a call. |
| 12 | For later requests from the organization (another application, suspend, retire, transfer ownership): open **Admin → Partner Requests**, read the request and press the approve button, which says what it will do (for example **Approve & provision**, **Transfer ownership**), or reject it with a note. | Reviewer | The request shows approved and the change is made (application switched on, new owner…). The organization is emailed. | Terminations are acknowledged, not rejected. If the change did not apply, check **Admin → Organizations → View/Edit → Applications**. |

## 6. Done when

- The application shows **Active** in `/admin/organizations/applications`.
- The organization is Active in **Admin → Organizations**, with its owner and
  the requested applications.
- The owner has signed in, finished onboarding and invited at least one person.
- The organization appears on the owner's **Partner Portal** (/partner). The
  portal lists only organizations provisioned by this procedure (status
  Onboarding or Active, with an owner and an approval date). Company records
  that Zebron Jobs makes when a job is posted are not partner organizations
  and never appear there; to make such a company a partner, it applies through
  this procedure like any other organization.

## 7. Exceptions

| Situation | What to do |
| --- | --- |
| Provisioning failed or stopped (application stays **Approved** or **Provisioning**, or shows an error) | Open the application again and use **Recover Provisioning** (shown once the organization exists). It re-runs the missing steps and is safe to repeat. If it still fails, follow ZEB-OPS-SOP-002 and give the application ID. |
| The applicant wants to change the application after submitting | Only Zebron can change it. Reject with a reason asking them to submit a new one, or make the change with them on a call and note it in the contact mailbox. |
| The owner has left, or the wrong person applied and is the owner | After approval, use **Transfer ownership** (the owner requests it in **Contract & Billing**, or you approve it in **Admin → Partner Requests**). |
| The application claims a company seen on the job board (it came from **Claim its page** on a job, so the name matches an employer of jobs copied from other sites) | Check the applicant really represents that company: the primary contact's email is on the company's own domain, or the website or phone confirms it. If not, reject with the reason. After approval, the copied jobs stay as they are (they are not linked to the new organization); the organization posts its own jobs. |
| The organization is a duplicate of one that exists | Reject with the reason and tell them which organization to join (an owner there can invite them). |
| No agreement on the package | Approve without it if the organization still wants Zebron: nothing in the **Wanted** box is switched on. Otherwise reject with the reason. |
| An application they asked for is switched off platform-wide | Approve with what is available and tell them; they request the rest from **Contract & Billing** later. |
| The organization is in a country Zebron does not support yet | Approve if the applications they need work without local payment or tax rules; otherwise reject with the reason and keep their contact. |

## 8. Escalation

| When | Contact | How |
| --- | --- | --- |
| You are unsure whether to approve (identity, legal, unusual business) | A second platform administrator | Contact mailbox thread or call; record the decision in the rejection reason or the email to the owner |
| Provisioning fails twice | Zebron platform team | Follow ZEB-OPS-SOP-002 (Incident management) |
| The organization disputes a rejection | Zebron owner | Email with the application ID and the reason given |

## 9. Related documents

- ZEB-PLT-UM-001 Organization owner and administrator manual (what the owner sees)
- ZEB-PLT-UM-002 Platform administrator manual
- ZEB-OPS-TM-006 Training: configure the platform; ZEB-PLT-TM-001 Training for the owner
- ZEB-OPS-SOP-002 Incident management
- Knowledge Center: "Applying to bring your organization onto Zebron",
  "Completing organization onboarding", "Contract & Billing and requests to
  Zebron", "Using the Control Center"

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-05 | Zebron platform team (written with Claude) | First version, from the application review page and the Knowledge Center articles (edition 258) |
| 1.0 | 2026-12-06 | Zebron owner | Approved ("Yes, approve them") |
| 1.1 | 2026-12-13 | Zebron platform team (written with Claude) | §7: applications that claim a company seen on the job board (network plan 2d) |
| 1.2 | 2026-12-22 | Zebron platform team (written with Claude) | §6: the Partner Portal lists only organizations provisioned by this procedure; Zebron Jobs company records are not listed |
| 1.3 | 2026-12-23 | Zebron platform team (written with Claude) | Steps 3 and 6: the owner is the account that applied, not the primary contact; fields the review page does not show. Owner approval needed |
| 1.4 | 2026-12-25 | Zebron platform team (written with Claude) | Steps 4, 6 and 8 and §7: the package an applicant wants, agreed before its applications are requested. Owner approval needed |
