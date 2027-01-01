---
id: ZEB-OPS-TM-006
title: "Zebron staff training: Configure the platform from start to finish"
application: Business operations
type: Training workbook
version: 1.0
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2027-01-01
created: 2026-12-23
last_reviewed: 2026-12-25
next_review: 2027-06-23
classification: Internal
language: en
---

# Zebron staff training: Configure the platform from start to finish

## 1. Who this is for

Zebron employees who configure the platform, including someone who has never
done it. French:
[ZEB-OPS-TM-006 (fr)](ZEB-OPS-TM-006-configure-the-platform.fr.md).

**Afterwards you can:** check that Zebron is healthy, find and change the
platform settings, bring an organization from its application to ready for use,
add or stop its applications, check each change, undo it, and say which changes
need the Zebron owner first.

**Time:** about 2 h 20 in nine parts of 10 to 20 minutes, then a 45-minute
exercise. Take one part at a time.

The organization's side of the same work is
[ZEB-PLT-TM-001](../../01-platform/ZEB-PLT-TM-001-configure-your-organization.md).
Read it too: owners will ask you about it.

## 2. What you need first

- An account with the role **Platform Administrator** on **staging**. No other
  role opens the admin area, not even Platform Operator, Support or Auditor.
- The amber label **Staging: test data only** at the bottom left of the page. If
  you do not see it, you are not on staging: stop.
- Modules 11 and 15 of [TM-003](ZEB-OPS-TM-003-application-modules.md).
- A computer. Some admin pages ask **OK / Cancel** and then for a reason in a
  small browser window: do not block those windows.

The admin pages are in English only.

## 3. The order, and why

| Part | What you configure | Why here | Time |
| --- | --- | --- | --- |
| 1 | Health and security | Never change settings on a platform that is unwell | 10 min |
| 2 | Countries and the help assistant | Visitors meet them first; emergency numbers matter most | 20 min |
| 3 | Resources: categories, types, topics, locations | A listing cannot be filed before its category exists | 15 min |
| 4 | Knowledge articles | The assistant answers from them | 10 min |
| 5 | People and roles | Colleagues need access before they can help | 10 min |
| 6 | An organization, from application to active | It relies on the parts before | 20 min |
| 7 | An organization's applications | The organization must exist first | 20 min |
| 8 | Switches, home page look, policies, agreement | They touch everyone: last, and with approval | 20 min |
| 9 | Limits, checks and backups | They keep the rest running | 15 min |

## 4. Risky settings: ask the Zebron owner first

Get a written yes from the Zebron owner **before** you do any of these on the live
site.

| Setting | Why it is risky | Can it be undone? |
| --- | --- | --- |
| **Control Center → Applications**: Maintenance, Disable, Hide navigation | It applies to every organization and visitor | Yes: **Enable**, **Show navigation** |
| **Policies**: publish a version, require it | Everyone may have to accept before they continue | A published version **cannot** be edited. A requirement can be stopped |
| **Partner agreement**: **Save new version** | Every owner is asked to accept it | No. Only a newer version replaces it |
| **Users**: give Platform Administrator, or **Delete** | Full access to everything; or the account is gone | Role: yes. Deletion: **no** |
| **Organizations**: **Suspend**, **Archive**, **Delete** | People lose access | Suspend, Archive: yes. Delete: **no** |
| **Transfer ownership** request | The owner changes | Only with another transfer |
| **Help assistant**: switched off, AI model, limits | Everyone's help changes, and the cost | Yes |
| **Emergency numbers** | People in danger rely on them | Yes: **Use the default** |
| **Home page look** | Every visitor sees it | Yes: go back to the previous look |
| **Tax years** (Tax & Pay Admin) | Wrong results for people | Yes: activate the previous year |

---

## Part 1. Is the platform healthy? (10 minutes)

| Do | You should see | If not |
| --- | --- | --- |
| **Admin → Settings → Control Center**: look at the badge | **System Operational** (green) | **System Unstable**: open **Operational Monitoring** and follow [SOP-002](../ZEB-OPS-SOP-002-incident-management.md). Change nothing else |
| **Overview** | What waits: requests, sign-ups, tickets, applications that are off | Click a number to open its page |
| **Security → Re-check** | Seven checks | "Two-step verification" stays at *Look at this*: there is no screen for it yet. **How to fix** explains each check |
| **Settings** tab | One card for every admin page, by application | Use it to find any page of this guide |

**Who sees it:** only platform administrators. Looking changes nothing.

## Part 2. Countries and the help assistant (20 minutes)

### Country profiles

**Where:** Control Center → **Settings → Country profiles**
(`/admin/configuration/countries`). Choose **United States** or **Cameroon**.

| Setting | What it changes | Who sees it |
| --- | --- | --- |
| **Where Zebron works (assistant)** | How the assistant describes Zebron in that country | People who ask the assistant |
| **Emergency numbers** (at most 6, labels in English and French) | "Need help now?" and the assistant's urgent help | Every visitor of that country |
| **Local helpline** | "Dial …" on Resources | The same |
| **More urgent help** | Extra hotlines in urgent answers | People who ask the assistant |

1. Check the number on an official page.
2. Change it and press **Save**. You read "Saved (version N). It applies
   everywhere within about 5 minutes."
3. **Check:** after 5 minutes, open Resources with that country chosen in the
   menu at the top.
4. **Undo:** **Use the default**, or save the old value again.

> "This value isn't valid: numbers use digits only (2 to 15), and every row needs
> both labels." Remove spaces and signs, and fill in both languages.

### Help assistant

**Where:** Control Center → **Settings → Help Assistant**
(`/admin/configuration/help-assistant`).

| Setting | What it changes |
| --- | --- |
| **Show the assistant** | The help button on every page |
| **AI answers** | Whether the assistant writes answers with AI |
| **Model**, **Questions per person per hour**, **Sources per answer**, **Answer length** | Quality and cost |
| **Assistant name**, **Welcome message**, **Suggested questions** (at most 6) | What people read first |
| **Extra guidance** | How it answers. Never write a secret here |
| **Sources** | Zebron articles, organization articles, partner guides, directory |

1. Change one thing and press **Save changes** (or **Discard**). It applies in
   about a minute.
2. **Check:** type a question under **Try it** and press **Ask**. Then ask the
   same question with the button on a normal page.
3. **Undo:** put the old value back. **Reset to standard** resets every setting,
   not only yours.

## Part 3. Resources (15 minutes)

**Where:** Admin → **Resources**. Follow this order.

| Step | Page | Fields | Check | Undo |
| --- | --- | --- | --- | --- |
| 1 | **Categories** | Name, slug (written for you), description, icon, sort order, **Check resources every (days)** (7 to 730, or empty), **Active category** | It appears on Resources | Switch it off |
| 2 | **Types** | Name, slug, description, sort order, active | You can choose it in a resource | Switch it off |
| 3 | **Topics** | **Add topic**, categories, keywords, **Open a page instead**, introduction, tips, links, order arrows | The topic opens the right listings | Hide it |
| 4 | **Locations** | Address, city, county, state, ZIP, country, coordinates | You can choose it in a listing | Correct it |

**Who sees it:** every visitor. Switch off rather than delete: listings may still
use the category. **Draft with AI** writes a topic for you: read every word before
you save.

## Part 4. Knowledge articles (10 minutes)

**Where:** Admin → **Knowledge → Import guide**
(`/admin/knowledge/import-guide`). Do this after each release.

1. **Check** shows what an import would do. It saves nothing.
2. For new articles choose **Publish** or **Drafts**.
3. **Import**.

**Who sees it:** each article says who may read it (members, managers, Zebron
staff, developers). **Check:** after about 5 minutes the assistant answers from
the new article. **Undo:** the old text is kept as a version of the article.

> An article taken out of the guide is not removed by the import. Unpublish it by
> hand.

## Part 5. People and roles (10 minutes)

**Where:** Admin → **Users**.

| Action | How | What happens |
| --- | --- | --- |
| Add a person | **Add User**: display name, email, password (at least 6 characters), role | They can sign in |
| Change a role | **Edit → Role** | It applies at their next sign-in; old access can last up to an hour |
| Lost password | **Reset Password** | They receive an email |
| Delete | **Delete** | The account is gone. Always the owner's approval |

- The **Email address** of an existing account is locked. The page says "Email
  changes will be handled through Firebase Authentication.": ask a developer.
- Only **Platform Administrator** opens the admin area. The other platform roles
  exist but open nothing there today.
- You cannot remove your own administrator access, and the last administrator
  cannot be demoted.
- A role inside an organization is not set here: use the organization's
  Administration → **Staff & Access Management**, or Admin → Organizations →
  **View/Edit → Members**.

## Part 6. An organization, from application to active (20 minutes)

The full rules are in [SOP-001](../ZEB-OPS-SOP-001-organization-onboarding.md).

| Step | Who | Page | What to do | What the others then see | Complete when |
| --- | --- | --- | --- | --- | --- |
| 1 | Applicant | /organizations/apply | Fills in the form, **Submit Application** | It appears under **App requests** | **Submitted** |
| 2 | You | Admin → Organizations & requests → **App requests** | Open it, **Start Review** | The applicant sees **Under Review** | **Under Review** |
| 3 | You | The same | Check the name, country, contact and applications, and the yellow box **Wanted: agree this with the applicant** when there is one | Nothing yet | You know who they are and which package they want |
| 4 | You | The same | **Approve Application**, or a reason and **Reject Application** | The organization is in the applicant's **Partner Portal** | **Onboarding** (4 seconds in our test) |
| 5 | Owner | Partner Portal → **Enter** | The four onboarding steps, then **Submit** | The full dashboard opens | **Active** |
| 6 | You | Admin → **Organizations → View/Edit** | Look at **Applications** | — | Each requested one is **Active** |
| 7 | Owner | Contract & Billing | **Read agreement**, then **Accept** | "Not accepted yet" disappears | The version is accepted |
| 8 | You | Contact mailbox | Send the owner their training guide | The owner has it | They answer |

**Know this before you approve**

- **The yellow box "Wanted"** shows the package or applications the applicant wants, as
  offered on the Prices page that day. Approving does not switch these on. Agree the details with them;
  after approval the owner requests each application in **Contract & Billing** and
  you approve it (part 7).

![The yellow box on the application: the Organization package is wanted](/images/guide/organizations/review-wanted.en.png)

- **The owner is the account that sent the application**, not the person written
  under **Primary Contact**. If they differ, ask first. Afterwards only a transfer
  of ownership changes it.
- The review page does not show **Type of business**, **NIU** or **RCCM**. Ask the
  applicant by email if you need them.
- The form offers only Community, Learning, Knowledge Center and Mailbox.
  Everything else is requested later (part 7).
- **Create Organization** in Admin → Organizations makes a **record only**. It has
  no owner, no applications and no Partner Portal. A customer always applies.
- If it stops at **Approved** or **Provisioning**, press **Recover Provisioning**.
  It is safe to repeat.

**After onboarding, only you can change** the organization's name, description,
website, phone, email and address: Admin → **Organizations → View/Edit → Update
organization**. The owner's own page is read-only.

**Undo:** before approval, reject with a reason. After it, **Archive** (part 7).

## Part 7. An organization's applications (20 minutes)

### Add one

| Step | Who | Page | What to do | Complete when |
| --- | --- | --- | --- | --- |
| 1 | Organization | Contract & Billing | **Request → Send request** | "Request sent to Zebron. You will get an email when it is handled." |
| 2 | You | Admin → **Partner requests → Requests** | Read it: "Add application: Appointments", **With Zebron** | You agree |
| 3 | You | The same | **Approve & provision** | "*Name*: Appointments is now active." |
| 4 | You | Organizations → **View/Edit → Applications** | Look | **Active**, and its card is on their dashboard |

To refuse, write a note first: **Reject** needs it, and the organization reads it.

> **Do not offer Zebron POS to customers yet** (decision of the Zebron owner).
> **Assets & Inventory** is on zebron.org since 23 December 2026.

### Online booking

An organization requests **Appointments**, or you add it: Admin → **Online booking
→ Add online booking**. The organization then sets its page, hours, staff and
services. **Check:** its booking page opens without an account. The
**Time zone** starts with the organization's country (Cameroon: Africa/Douala).
Booking pages saved before 23 December 2026 keep the zone they had: ask the owner to
look.

### Stop one application, or everything

| Goal | Where | What members see | Undo |
| --- | --- | --- | --- |
| Stop one application | Organizations → View/Edit → **Applications → Suspend**, with a reason | The application stops. The owners receive your reason by email | **Resume** |
| Stop the organization | Its line → **Suspend** → OK → reason | "*Name* is suspended". Owners and administrators read your reason | **Reactivate** |
| Close it | Its line → **Archive** → OK → reason | It is closed; the data is kept | **Restore** |
| Erase it | **Delete** | **Permanent.** Never without the Zebron owner | None |

> "A reason is required for this operation." The reason matters: people read it,
> and it is recorded.

## Part 8. Settings that touch everyone (20 minutes)

**Everything in this part needs the owner's yes on the live site.**

### Application switches and maintenance mode

> **These switches really close pages to visitors**, within about 2 minutes. On
> zebron.org, use them only with the owner's agreement. Practice on **staging**
> with the article "Training: close Zebron or one application, and open it again".

**One application:** Control Center → **Applications**, open its card with the arrow.

| Button | What it does | Who still gets in | Undo |
| --- | --- | --- | --- |
| **Maintenance** | Its pages say "This part of Zebron is under maintenance. Please try again later." | Platform administrators | **Enable** |
| **Disable** | Its pages say "This part of Zebron is not available at the moment." The data is kept | Nobody | **Enable** |
| **Hide navigation** | It works, but leaves the menus | Everyone with the address | **Show navigation** |

**All of Zebron:** Control Center → **Maintenance**: write the message (at most 500
characters, in English and French), then **Enable Maintenance**. Visitors see "Zebron
is under maintenance" and your message. Signing in, support, contact and the legal
pages stay open. **Disable Maintenance** opens Zebron again.

- Changes arrive within about 2 minutes. **Check in a private window**: as an
  administrator you are let through.
- "This application cannot be disabled while these applications are enabled.": switch
  those off first.
- Zebron POS is not stopped. Market, Services, Companies and Rewards have no switch.
- **New Users** is only shown. There is no button for it.

### Home page look

Admin → **Settings → Home page look**: **Create a look** or **Copy and edit**,
**Save look**, then **Use this look**. **Check:** open the home page in a private
window. **Undo:** press **Use this look** on the previous one.

### Policies

Admin → **Settings → Policies** (Terms of Use, Privacy Policy, RondConnect
Community Standards). The new text must already be on its page.

1. **Publish a version**. **Material** asks everyone to accept again; **Minor** is
   only recorded.
2. Fill in **Version** (two numbers, for example 1.1), the page and **What
   changed**. People asked to accept read that text.
3. **Require version … from everyone** makes acceptance compulsory. **Stop
   requiring it** ends that.

Messages: "A version is two numbers, for example 1.0 or 2.3." · "The new version
must be later than …" · "The page must be on Zebron, for example /terms."

### Partner agreement

Admin → **Partner requests → Partner agreement → Save new version**. Every owner
then sees "Please review and accept the agreement". There is no undo.

## Part 9. Limits, checks and backups (15 minutes)

| Setting | Where | What it does | How to check |
| --- | --- | --- | --- |
| **Daily email share per organization** (0 = no limit) | Usage, costs & backups → **Usage and costs** | Limits only optional emails (booking reminders and notices). Confirmations and invitations always leave | Save, open the page again |
| **Measure storage** | The same | Measures now instead of tonight | New figures |
| **Back up now**, **Keep forever** | **Backups** | One more copy beside the weekly one | It appears in the list, finished |
| AI tools, limits, model, prices | Settings → **AI checks** → **Save settings** | What AI may do, and its estimated cost | "AI settings saved." |
| **Run now** | The same | Checks listings and links; also runs every Monday | The results' date |
| **Manage mailboxes** | Support & mailbox → **Contact mailbox** | Zebron's own addresses and copies | Send a test from an @zebron.org address |
| **Test Connection**, **Sync** | Jobs & employees → **Jobs** | Jobs from other sites | The number of jobs |
| Tax years: **Set Active** | **Tax & Pay Admin** | The year the calculator uses | Open the calculator |
| Rewards | **Rewards** | The points campaign (Cameroon) | Open /rewards |

---

## 5. Exercise: from nothing to ready (45 minutes, staging)

Use the invented name **Training Test Boutique** and your initials. Tick each line
only when you have seen the result.

1. ☐ Part 1: the badge is green. Write down the seven security results.
2. ☐ Send an application at /organizations/apply: Cameroon, Shop or boutique,
   Community, Learning, Knowledge Center, Mailbox.
3. ☐ As administrator: **Start Review**, check, **Approve Application**.
4. ☐ As owner: enter the Partner Portal and finish the four steps. Skip the
   invitations.
5. ☐ Administration → **Appearance**: choose **Blue**, **Save**. The pages turn
   blue.
6. ☐ Invite `training-member@zebron-training.test` as **Member**. Read the expiry
   date.
7. ☐ Contract & Billing: **Request** Appointments.
8. ☐ As administrator: **Approve & provision**.
9. ☐ Set up booking: name, address, time zone **Africa/Douala**, one person, one
   service called "Fitting", **Save**. Open the booking page in a private window.
10. ☐ Publish one article and one banner. See the banner on the dashboard.
11. ☐ Open the **Audit Log** and find your approval.
12. ☐ View/Edit → **Applications → Suspend** Appointments with a reason, open it as
    the owner, then **Resume**.
13. ☐ **Archive** the organization with the reason "End of training".

**You are done when** the organization went from Submitted to Active, its booking
page opened without an account, and it is now archived.

> **Tried on staging on 23 December 2026:** steps 2 to 11 worked. Steps 12 and 13
> were not tried: the test browser cannot answer the OK / Cancel windows. The
> invitation was created but not accepted (it needs a second account). Staging does
> not send email outside @zebron.org.

## 6. Common mistakes

| Mistake | What happens | Do instead |
| --- | --- | --- |
| Using **Create Organization** for a customer | They never see a Partner Portal | Ask them to apply |
| Not looking at which account applied | The wrong person is owner | Compare the account and the contact |
| Changing an emergency number from memory | People in danger call a wrong number | Official page first |
| **Reset to standard** to undo one change | All assistant settings are lost | Put the one value back |
| Checking a closed application while signed in as administrator | You are let in and think it is open | Use a private window |
| Giving Platform Administrator "for one day" | Full access to every organization | Work beside the person |
| Deleting instead of archiving | The data is gone | **Archive** |

## 7. One-page checklist

**Before**

- ☐ I know if I am on staging or live
- ☐ The badge is green
- ☐ The owner said yes in writing for risky settings

**Platform**

- ☐ Emergency numbers of both countries checked on official pages
- ☐ The assistant answers a test question
- ☐ Categories, types, topics and locations are ready
- ☐ The guide is imported
- ☐ Only the right people are Platform Administrator
- ☐ Email share, AI limits and the last backup looked at

**Each organization**

- ☐ The account that applied is the future owner
- ☐ Reviewed and approved
- ☐ Its applications are **Active**
- ☐ Onboarding finished
- ☐ Agreement accepted by the owner
- ☐ Training guide sent
- ☐ Looked at again after one week

**After each change**

- ☐ Seen as a visitor or member sees it
- ☐ I know how to undo it

## 8. Check yourself

1. A customer says "I am the owner, my assistant only filled in the form." What do
   you check?
2. An owner wants to correct the organization's phone number. Who can do it, and
   where?
3. You used **Create Organization** and the customer sees nothing. Why?
4. Name four settings you never change without the Zebron owner.
5. You approved Appointments. How do you know it is really ready?

**Answers**

1. Which account sent the application: it becomes the owner. If it was the
   assistant's, ask for a new application from the right account, or plan a
   transfer of ownership.
2. Only a platform administrator: Admin → Organizations → View/Edit → Update
   organization.
3. It only makes a record. The Partner Portal needs an approved application.
4. Any four of section 4.
5. The card is on the dashboard, the organization has filled in its booking page,
   and that page opens without an account.

## 9. Known limits on 23 December 2026

- An organization's type of business, currency, time zone and language cannot be
  changed on any page people can reach. Ask a developer.
- The onboarding choices **Default Member Role**, **Allow Self Registration**,
  **Administrator Notifications** and the two colors are saved, but we found
  nothing that uses them. The color that counts is in **Appearance**.

## 10. Related documents

- [ZEB-PLT-UM-002](../../01-platform/ZEB-PLT-UM-002-platform-admin-manual.md)
  Platform administrator manual
- [ZEB-PLT-TM-001](../../01-platform/ZEB-PLT-TM-001-configure-your-organization.md)
  Configure your organization
- [ZEB-OPS-SOP-001](../ZEB-OPS-SOP-001-organization-onboarding.md) Organization
  onboarding
- [ZEB-OPS-TM-002](ZEB-OPS-TM-002-training-plan.md) Training plan by role

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Zebron platform team (written with Claude) | First draft, tried on staging. Approved by the Zebron owner on 1 January 2027 |
| 0.2 | 2026-12-23 | Zebron platform team (written with Claude) | Part 8: the switches work on zebron.org too (ZEB-PLT-RN-093). Approved by the Zebron owner on 1 January 2027 |
| 0.3 | 2026-12-23 | Zebron platform team (written with Claude) | Booking starts with the country's time zone; sent invitations can be managed. Approved by the Zebron owner on 1 January 2027 |
| 0.4 | 2026-12-23 | Zebron platform team (written with Claude) | What ZEB-PLT-RN-097 released is no longer marked as being tested. Approved by the Zebron owner on 1 January 2027 |
| 0.5 | 2026-12-25 | Zebron platform team (written with Claude) | Part 6: the package an applicant wants. Approved by the Zebron owner on 1 January 2027 |
| 1.0 | 2027-01-01 | Zebron platform team (written with Claude) | Approved by the Zebron owner |
