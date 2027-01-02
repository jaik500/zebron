---
id: ZEB-PLT-UM-002
title: "Zebron: Platform administrator manual"
application: Platform
type: User manual
version: 1.60
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2027-01-01
created: 2026-12-05
last_reviewed: 2027-01-02
next_review: 2027-06-06
classification: Internal
language: en
---

# Zebron: Platform administrator manual

## 1. Who this manual is for

Zebron's own platform administrators: the people who run zebron.org for every
organization. It covers the admin area, the daily and weekly routine, and each
admin tool. For what organization owners see, read ZEB-PLT-UM-001. For
step-by-step procedures, see ZEB-OPS-SOP-001 (onboarding) and ZEB-OPS-SOP-002
(incidents).

Platform administrators can see and change data for every organization. Act
only for a support, review or operational reason, and remember every admin
change is recorded in the audit trail.

## 2. Getting into the admin area

- Sign in at zebron.org with your platform administrator account. On the home
  page you see a gold **Admin** button next to Profile; nobody else sees it, and
  every admin page checks access again.
- The **admin dashboard** shows one teal card per tool. **Read more** shows a
  card's full description. Click the **star** to pin a card to the top (gold
  border), and use the search box to find a tool.
- Your badge says **Platform Admin** in every organization, whatever your role
  there.
- Use a long, unique password. Two-step verification has no setup screen yet
  (see §5, Security).

## 3. Your routine

**Every day**

1. **Admin → Control Center → Overview**: what is waiting (partner requests,
   organization sign-ups, resource submissions, support tickets) and what is
   wrong (critical events, applications off, suspended organizations). Click a
   number to go to it.
2. **Admin → Support**: work **Needs a reply** and **Unassigned** first;
   urgent tickets sort to the top (§6).
3. **Admin → Partner Requests** and new **Organization Applications**
   (ZEB-OPS-SOP-001). A yellow box, **Wanted: agree this with the applicant**,
   shows the package or applications they want. The form offers what Admin →
   Prices publishes: hide the till packages and Zebron POS leaves the form too.
   Approving does not switch these on: the owner requests them in Contract & Billing once the
   details are agreed.
4. **Contact Mailbox** (§7).
5. **Reviews** held, reported or waiting for the home page (§10), community reports (§11),
   resource problem reports (§12), reported services (§11).

**Every week**

- Firebase console → Functions → Logs for errors; budget alerts and App Check
  metrics.
- **Control Center → Security**: fix anything marked **Fix now** or **Look at
  this** (§5).
- **Control Center → Overview → Backups** tile shows **Healthy** (§14).
- **Admin → Usage and costs**: emails against the free plan, AI cost (§15).

**After every platform change**

- Publish the updated guide articles: **Admin → Knowledge Center → Import
  guide** → **Check** → **Import** (§13).
- Test on staging before the release (§17).

## 4. The Control Center

**Admin → Control Center** (`/admin/configuration`). Each tab has its own
address that you can bookmark.

**The status badge** (right of the header)

| Colour | Label | Meaning |
| --- | --- | --- |
| Green | System Operational | Maintenance mode off, last health check passed |
| Orange | System Unstable | Last health check found a problem |
| Red | Maintenance Active | Maintenance mode is on |
| Grey, pulsing | Checking Status | First health check running |

**Tabs**

- **Overview**: live counts of what needs attention; the **Backups** tile.
- **Applications** (kill switch): set an application **On**, **Maintenance**
  or **Off** for everyone. An application can't be switched off while another
  switched-on application needs it (Learning needs Courses, Virtual Classroom,
  Test Center and Training Groups off first; Test Center stays on while Courses
  is on). **Hide navigation** keeps it working but removes it from menus.
  At the bottom, **Demo space**: **Customers may use the demo
  space**, and the applications with examples. Both are off at the start, and
  both are needed: with no application ticked, the card says "The demo is still
  closed: tick at least one application with examples." Then owners and administrators find **Administration →
  Demo**. Switched off here, nobody can start a demo; demos already on stay
  open. The card also counts the demos. Demos are not in Admin → Organizations,
  nor in the numbers of organizations and use. **Zebron POS** is in the list
  too, unticked at first: the till of the demos opens at
  https://zebron-pos-demo.web.app. Ticking it does not offer the real till to
  anybody. **Employees** and **My work**
  are in the list on staging only too. **Zebron EduCore** is in the list on staging only too: on zebron.org
  EduCore is for platform administrators, so its examples are left out. A demo already on
  gets a new application at its next **Start again**.
- **Settings**: one card for every admin page, grouped by application. Search
  or filter.
- **Operational Monitoring**: system health, operational events (acknowledge
  and resolve), application readiness and the **Audit Trail**.
- **Security**: live security checks (§5).
- **Maintenance**: maintenance mode and its message, the **Environments** box
  (links to production, staging, staging POS and both Firebase consoles), and
  **quick links** to outside services (**Add link**, pencil to edit, × to
  remove).

**Country profiles** (`/admin/configuration/countries`, also a card under
Settings): what changes by country. Pick a country, change a setting and
**Save**; **Use the default** removes your change. Each save gets a version
and is recorded in the audit log with the old and new values. Changes reach
everyone within about 5 minutes.

| Setting | Used by |
| --- | --- |
| Where Zebron works (assistant) | How the help assistant describes Zebron to people in that country |
| Emergency numbers | The "Need help now?" line on Resources and the assistant's urgent help; most urgent first, labels in English and French |
| Local helpline | "Dial …" on Resources (211 in the United States); leave empty when there is none |
| More urgent help | Extra hotlines added to the assistant's urgent help |

Check a number on an official page before saving it: people in danger rely
on it.

**Prices** (`/admin/pricing`, also a card on the admin dashboard): the packages
and application prices of the public page `/pricing`. The Zebron owner decides
every price; enter nothing else on zebron.org.

1. **Add a package** (one or more applications), **Add an application** or **Add an add-on** (an optional
   extra, in its own section; a **Single price** needs what it is for, such as
   once or per message). Tick **Not available yet** for what Zebron cannot
   deliver today, such as automatic WhatsApp messages and SMS. Fill in the texts in English and
   French, and the prices in FCFA and in US dollars. Nothing is converted;
   0 means free. **On request** replaces the amounts of a country. A country with
   neither does not see the item. Under **For the whole page**, **The Zebron
   basics** lists what every package contains, shown once under the packages, and the
   **Tax note** of each country is shown beside its amounts.
2. The arrows change the order, the eye hides a price, the bin deletes it.
   A hidden price keeps its amounts and shows the note **Not visible to the public, not offered yet.**
   Visitors stop seeing it after the next **Publish**. To offer it again, press the
   eye, then **Publish**.
3. **Save draft**, then **Preview** in both languages and both currencies.
4. Correct the list **To do before publishing**, then **Publish**. Visitors see
   the prices, and the links to them, within about 2 minutes.
5. **Take off the site** hides the prices and the links again. The draft stays.

![The amounts of one country in Admin → Prices](/images/guide/pricing/admin-amounts.en.png)

Until the first **Publish**, `/pricing` says "Prices are being prepared" and
nothing links to it. Publishing charges nobody and changes no contract, and the
software does not enforce the limits you write. Each publication is in the audit
log.

> **What visitors see.** In maintenance mode, every page shows "Zebron is under
> maintenance" and your message, except signing in, the admin area, support,
> contact and the legal pages. An application in **Maintenance** or **Off**
> shows a notice in place of its pages. Changes arrive within about 2 minutes.
> Platform administrators pass in both kinds of maintenance, so check in a
> private window. **Off** closes the pages to administrators too. Zebron POS
> and background work are not stopped; Market, Services, Companies and Rewards
> have no switch.

## 5. Security checks

**Control Center → Security** runs seven checks each time you open it or click
**Re-check**:

| Check | If it warns |
| --- | --- |
| Your sign-in (email verified) | No verify-email screen yet; a developer confirms the address |
| Two-step verification | Stays at **Look at this** until an enrolment screen exists; meanwhile use strong passwords and 2-step on Google Cloud/Firebase console accounts |
| Administrator access on your token | Sign out and in; then check **Admin → Users** shows platform-admin; then ask a developer to check the claims |
| Audit trail recording | Make a harmless change and look for it in **Monitoring → Audit Trail** |
| Refused or failed actions (7 days) | Open the Audit Trail: **Denied** (orange) and failures (red). Five or more refusals from one account is **Fix now**: look the account up, disable it in the Firebase console if you don't recognise the activity, tell its organization |
| Open security events | **Monitoring → Operational Events**: **Acknowledge**, investigate, **Resolve** |
| App Check | Not yet enforced; see the scaling and security runbook (ZEB-PLT-SEC-001) |

## 6. Users, organizations and partner requests

**Users** (**Admin → Users**)

Edit an account and pick its **Role**: Standard User, Platform Administrator,
Operator, Support or Auditor. A removed administrator loses access when their
sign-in refreshes (up to an hour).

- You can't remove your own administrator access, and the last platform
  administrator can't be demoted.
- The email address of an existing account is locked on this page. A developer
  changes it.
- Only **Platform Administrator** opens the admin area today; Operator, Support
  and Auditor do not.

**Organization applications** (`/admin/organizations/applications`)

**Start Review** → check → **Approve Application** (provisioning runs on its
own) or **Reject Application** with a reason. **Recover Provisioning** re-runs
a stopped provisioning. The account that sent the application becomes the owner. Full procedure: ZEB-OPS-SOP-001.

**Organizations** (**Admin → Organizations**)

On a phone, **Create organization** and **View** (List, Cards, Split) are in
the **⋮** menu at the right of the teal bar, and the search icon beside it
opens the search (press it again to hide and clear it). An organization's color and logo
are under **View/Edit → Appearance**.

- **Change its details** (name, description, website, phone, email, address):
  **View/Edit → Update organization**. After onboarding the owner cannot do it.
- **Create Organization** makes a record only, without owner, applications or
  Partner Portal. A customer applies instead.
- **Suspend** a whole organization (non-payment, serious breach): give a
  reason. Members see "*Name* is suspended"; owners and administrators see your
  reason. **Reactivate** restores it. **Archive** closes it for good (data
  kept; **Restore** brings it back).
- Suspend one application: **View/Edit → Applications → Suspend**. The reason
  is emailed to the owners; **Resume** turns it back on. Core and Configuration
  change only with the whole organization.
- Zebron does not bill subscriptions yet, so nothing suspends an organization
  automatically.

**EduCore preview.** Zebron EduCore (school management) is not offered yet. On
zebron.org only platform administrators see it, to evaluate it. In an
organization you own: **Contract & Billing → Applications → Zebron EduCore**,
send the request, then approve it under **Admin → Partner Requests**. A yellow
note on every page says that it is a preview. **Enter invented pupils only**,
never a real one, and give no role in the school to anyone who is not a
platform administrator. To take it away again, suspend the application.

**Partner requests** (**Admin → Partner Requests**)

Requests organizations send from **Contract & Billing**. Approve buttons say
what will happen (**Approve & provision**, **Suspend app**, **Transfer
ownership**…). Reject with a note. Terminations are acknowledged, not rejected.
The **Partner agreement** tab edits the agreement: saving creates a new version
that every owner is asked to accept.

**Subscriptions** (**Admin → Subscriptions**)

> Do not start one for a real customer before the owner has the accountant's and the lawyer's answers and the seller details are filled in.

What organizations pay for and until when. Payments are made outside Zebron and
recorded here. An organization without a subscription is never invoiced or paused.

1. **Once: Seller and payment details.** Type the company's legal name, address,
   tax number, how to pay (English and French) and the tax included in the prices.
   Leave a tax empty when the company does not charge it: ask the accountant.
   Invoices already made do not change.
2. **New subscription.** Choose the organization, currency, monthly or yearly, the
   package (only published prices) and the first day. Tick or untick the setup
   fee. **Start and send the invoice** emails it to the billing contact and the
   owners. Applications are not switched on here: use Partner Requests.
3. **Record payment.** Open the organization. Only when you have **seen the money
   arrive**: how it arrived, the day, its reference and the amount. The amount must
   be the full invoice. The same reference with the same way of paying is
   accepted only once, for all organizations. The
   receipt is emailed at once.
4. **A mistake:** **Cancel payment** on the latest payment, with a reason. The
   receipt stays, marked as cancelled, and the invoice is to be paid again. Nothing
   is erased.
5. **End subscription…** stops the invoices. The applications stay as they are.

![The list of subscriptions: what needs a person comes first](/images/guide/subscriptions/admin-list.en.png)

![Record the payment: how it arrived, the day, its reference and the full amount](/images/guide/subscriptions/record-payment.en.png)

Every morning at 7 (Cameroon time) Zebron sends what is due: the invoice 7 days
before the payment day, a reminder on the day, and after 7 extra days it pauses the
applications of the package and tells you. Recording the payment brings them back.
Errors: ZPLT-BIL-001 to 020 (ZEB-PLT-ERR-001).

**Policies** (**Admin → Settings → Policies**)

Terms of Use, Privacy Policy and RondConnect Community Standards. First put the
new text on its page. **Publish a version**: **Material** asks everyone to accept
again, **Minor** is only recorded. **Require version … from everyone** makes
acceptance compulsory; **Stop requiring it** ends that. A published version cannot
be edited. Ask the Zebron owner before publishing or requiring one.

**Support** (**Admin → Support**)

Assign a ticket to yourself, reply, and use **internal notes** for private
context. Set **Resolved** when done; resolved tickets close after 7 days and a
reply reopens them.

### Online orders of a shop (staging only)

Off for every organization. Open
`/partner/org/{organization id}/shop-orders` and press **Switch on** under **For Zebron
administrators**. Zebron POS must be on; a demo, or an organization with a database of
its own, is refused (ZORD-ACC-004). **Switch off** hides the shop's page at once and
keeps its settings; do it when no order is open. Both are in the audit log.

No real customer may be offered this before the lawyer and the accountant have answered
(ZEB-PLT-STR-005). You do not see an organization's orders unless you are its manager.

## 7. Zebron mailboxes

**Admin → Contact Mailbox** holds Zebron's own email:

| Mailbox | Address | Receives |
| --- | --- | --- |
| General | contact@zebron.org | Contact form, and anything with no mailbox of its own |
| Support | support@zebron.org | Help with using Zebron |
| Billing | billing@zebron.org | Invoices, plans, payments |
| Partnerships | partners@zebron.org | Organizations and partners joining |

- Switch mailbox with the button under the title. **Reply** answers from the
  mailbox the message arrived in; **Compose** sends from the open one.
- Folders: Inbox, New, Read, Important (star), Archived, All mail; **Sent**;
  **Drafts** once you have one.
- Bulk actions: tick messages, then **Mark read**, **Archive** or **Delete**
  (permanent).
- Writing: formatting toolbar, up to 5 attachments (7 MB total, program files
  refused), **Save draft** (attachments not kept).
- **Manage mailboxes**: add, edit, turn off or delete mailboxes; **Forward a
  copy to** sends each incoming email elsewhere (each copy counts against the
  email plan).

## 8. Content: Knowledge Center, blog, home page look

- **Knowledge Center**: keep Zebron's articles current; partners see them by
  audience and by the applications they have. Import is in §13.
- **Blog**: the **Blog** card opens Review & manage for the public blog;
  **Internal Blog** opens the staff-only section.
- **Home page look** (`/admin/appearance`): choose a seasonal look from the
  gallery (**Use this look**), build one with **Create a look** (picture up to
  1 MB, sliders, letter style, circle), **Copy and edit** or **Hide** built-in
  looks. Switch back to **Standard** after the season.

## 9. Jobs

**Admin → Jobs** (`/admin/jobs`): **Add job**, **Import CSV**, filters and
status chips; **⋮ → View** chooses List, Cards or Split. A job can be saved
without a salary. Each job has a **Country** (United States or Cameroon), which
decides the board it shows on. For **Cameroon**, **Pay period** offers
**Monthly** (chosen for you) and the pay is in FCFA. **⋮ → Job providers**: **Test Connection**
checks the USAJOBS key; **Sync** imports federal jobs now (it also runs every
12 hours).

**Employer of a job:** with a company number, the job goes to the company that has
it. Without one, Zebron reuses the employer already made for an earlier job of the
same name (capitals and punctuation don't matter). It never picks a customer's
organization by name, because its managers would then see the applications: give the
company number for that.

**Apply on Zebron:** tick **Take applications on Zebron** in the job form to
have **Apply Now** open Zebron's application page (CV and cover letter); the
outside link becomes optional and may be a web or `mailto:` link.
Applications are in **⋮ → Applications** (`/admin/jobs/applications`):
every application, organizations' company jobs included (their owners,
administrators and managers review those on **Manage jobs → Applications**).
Filter by job and status, open the CV and cover letter, set a status (New to
Hired, or Not selected) and keep staff-only notes (kept apart from the
application, never shown to the candidate). **Schedule interview** (date,
time in your device's time zone, length, in person / video / phone, optional
contact and message) sets the status to Interview and sends the candidate
one email with a Google Calendar link and a phone notification; **Change
interview** sends one more; **Cancel interview** sends none. Zebron gets no
email per application: check the page, or turn on phone notifications (a new
application to a Zebron job notifies platform administrators' phones; to a
company's job, that organization's managers and above).
Applicants get a confirmation email and follow their applications on **My
applications** (simple status, no email when it changes, except interviews).
**Offer letter** (ZEB-PLT-ARC-004 §11): on an application at **Offer** or
**Hired**, platform administrators write the letter for Zebron's own jobs
(organizations' owners and administrators write theirs). Fill in or correct
the form (English or French), **Save letter**, then **Print or save as PDF**
or **Download for Word (.doc)** and send it yourself; **Mark as sent** records
the date. Or press **Send by email**: for Zebron's
own jobs it comes from "Zebron" and replies arrive in **Contact Mailbox →
General**. Zebron never sends a letter by itself. Letters are stored
server-only in `jobOfferLetters`. For **Not delivered** to work, the webhook in
the Resend dashboard must have the events `email.bounced`, `email.failed` and
`email.suppressed` switched on.
**Employee records** (ZEB-PLT-ARC-004): on a **Hired** application,
**Create employee** opens the employee form filled from the application and
records the person in the employer's **Employees** list
(`/companies/{company}/employees`). For an organization's job that is the
organization. For Zebron's own jobs it is **Zebron (internal)**, and only
platform administrators can create them. Until it is set up, Create employee
says "Zebron's own organization (Zebron (internal)) isn't set up yet, so
hires for Zebron's jobs can't be recorded." To set it up once:

1. Create the organization the normal way: apply as an organization named
   "Zebron (internal)", then approve and provision it in **Admin →
   Organization Applications** (the Zebron owner as its owner).
2. Run `node scripts/set-zebron-employer.mjs <organizationId>` (a dry run),
   then again with `--apply`. It writes `platformConfig/employer` and refuses
   an organization that doesn't exist.

To open the lists: **Admin → Jobs & employees → Employees**
(`/admin/employees`) opens the people Zebron employs; **Admin →
Organizations**, open an organization, **Employees** opens that
organization's list.

Pay and ending employment are for owners and administrators of the employer
(and platform administrators); managers see and edit the rest. Records are
kept 5 years after the last day. Documents and onboarding come in phase 2.

**Post a job to Facebook:** on an open job, **⋮ → Post to Facebook** opens
**Post to Zebron's Facebook Page**: edit the suggested text (English, and
French for jobs in Cameroon) beside a live **Preview**, then **Post to
Facebook**. It is published on Zebron's Page straight away, as **Zebron**,
with the job's link card; no personal profile is shown. It works only on
zebron.org (setup: knowledge article "Sharing on Facebook").

**Company pages** (`/companies`): each active organization gets a public page
built from its profile (name, description, website, country, logo,
verified), never its phone, email or tax numbers. Pages update by themselves
when an organization or its logo changes. Organizations made before company
pages have none until you press **Rebuild company pages** at the bottom of
/companies (once after the release that adds them). A job links to its
company page only when it has an organization (found by its business
number in the job form).

## 10. Reviews

**Reviews** card, or `/admin/reviews`: **Courses, sellers and services** and **Home page**.

**Courses, sellers and services.** Reviews appear at once when the automatic checks pass; you read
what is **held or reported**. **Publish** (or **Keep published**) shows it and
closes the reports; **Publish without contact details** removes only those;
**Do not publish** and **Hide** need a reason the author sees; **Reply** answers
for Zebron on Zebron's courses; **Count again** repairs a course's stars. The
last tab holds private feedback on Zebron's courses, without names. A low rating
is never a reason to hide a review. Take reports about a young person first.

For a service of a seller **under 18**, the stars show at once and the text waits
for you: **Publish the text**, or **Do not publish** when it is unkind, asks to
meet or says anything about the young person. **Confirmed purchase** means that
the seller named the buyer; **Contacted the seller** or **Contacted the
provider** means that the person wrote and got an answer. Zebron does not handle
the payment: never call a review "verified". Sellers and companies can reply to
reviews and report them, never hide them.

**Home page.** **Approve** puts a review on the home
page; **Reject** asks for a note the author sees (**Unpublish** for an approved
one); **Delete** removes spam for good. You can't change a review's words:
reject with a note instead. Approve genuine reviews, positive or critical;
reject private details, insults, advertising or off-topic text. Never write or
approve a review in someone else's name.

## 11. Community moderation

**Admin → Community → Moderation** for the public community: **Reports** →
**Hide**, **Remove** or **Dismiss**; **Hidden posts** → **Restore**. Platform
administrators manage the public topics. **Prepare older posts** is safe to
run again if older public posts disappear after a rules deploy.

**Admin → Services** (/admin/services) for the services marketplace lists
services members reported and services Zebron has hidden, with how many
open reports each has and whether the seller is under 18. **Reports** shows
each report's reason (scam or fraud, inappropriate, safety of a young
person, spam, something else) and details.

- A service is hidden automatically, until you review it, on its third
  open report or at once on a **Safety of a young person** report. Buyers
  no longer see it; the seller sees "Hidden by Zebron" and cannot publish it
  again.
- **Restore**: published again, reports closed. **Hide**: hide it yourself.
  **Dismiss reports**: close the reports and leave it published.
  **Delete**: deleted for good, reports closed.
- The seller gets a notification from Zebron when the service is hidden,
  restored or deleted (not when reports are dismissed); if they contact
  support, review the service here. Treat young-person safety reports first.

**Admin → Market** (/admin/market) does the same for Market, the goods
marketplace: items members reported and items Zebron has hidden, with the
category, price, seller (or company), city and open reports. Reasons: scam
or fraud, prohibited item, counterfeit, looks stolen, wrong price, photos or
description, safety of a young person, spam, something else.

- An item is hidden automatically on its third open report, or at once on a
  **Safety of a young person** report.
- **Restore**: listed again (or expired, if its 30 days are over), reports
  closed. **Hide**, **Dismiss reports** as for services. **Delete**: the
  item and its photos are deleted for good.
- Titles that plainly name a prohibited item (a weapon or a drug, for
  example) are refused when the seller saves; check the rest against the
  prohibited list (weapons, drugs, medicines and medical devices,
  counterfeit goods, protected wildlife and ivory, fake or official
  documents, stolen goods, alcohol and tobacco, live animals, adult
  content).

**Admin → Groups** (/admin/groups) for the groups members make in
RondConnect. **Reported** lists groups with open reports, most reported
first; **Newest** the 100 newest groups. Each shows its visibility (public
or private), place, members, status (open, hidden after reports, closed) and
open reports. Platform administrators can open any group, private ones
included.

- **Reports**: each report's reason (scam or fraud, hate or harassment,
  sexual or violent content, a young person's safety, spam, something else),
  status, date and details.
- A group hides itself from lists and stops taking new members on its third
  open report, or at once on a report about a young person's safety. Treat
  those first.
- **Close**: nobody new can join and members see that Zebron closed it; its
  open reports are closed. **Reopen**: open and listed again, report count
  back to 0, open reports dismissed.
- **A member's group limit**: enter an email or user id, then **Find**.
  Members may create 3 groups; tick **Verified member** for 10, or type a
  **Custom limit** (0 to 200; empty for the default) for church leaders,
  teachers or associations, then **Save**. Zebron has no other member
  verification yet.

### Separated members

Two members who are both **separated members** are kept apart in RondConnect:
they can't find, message, call, follow, connect with, endorse or recommend
each other, and don't see each other's posts and comments. With everyone else
nothing changes for them. (This was called Restricted Network before.)

1. Open the member's RondConnect profile.
2. In the yellow bar, press **Add to separated members** (or **Remove from
   separated members**).

It is one shared list: each person added is separated from everyone on it.
The member isn't told, and only platform administrators see the badge
**Separated member**. Old chats, follows and connections are hidden, not
deleted, and come back when one of them is removed. It doesn't apply inside an
organization's own community, and it is not a penalty (ZEB-PLT-SOP-002).
Posts and comments are hidden by the app only: don't rely on this list alone
when someone's safety is at risk.

### Rewards campaign

**Admin → Rewards** (`/admin/rewards`) runs the RondConnect rewards campaign
(members: ZEB-PLT-UM-003 §9; plan: `docs/CAMEROON-LAUNCH-REWARDS-PROPOSAL.md`).

- **Campaign settings**: **Campaign on**, name, first and last day (Douala
  time), budget in FCFA, account age to qualify, Test Center pass mark, the
  points and cap of each action, the Bronze, Silver and Gold points and
  rewards, and up to 10 top prizes. **Save settings** checks them. Actions
  marked **Not recorded yet** earn nothing.
- Points are worked out every night at 01:30 Douala time for the days not
  yet done. **Work out points now** does the same at once; a day is never
  counted twice.
- **Members by points** (up to 500): status, qualified, under 18, invited,
  payout number and operator, tier, and **Due** (top-10 prize or tier
  reward) or **Paid**. The ⋮ menu: **Mark reviewed** (with what you checked),
  **Mark as paid** (amount, method, reference), **Exclude**, **Void for
  fraud** and **Take part again**, each with a note.
- Before paying, review every Gold and top-10 account by hand: accounts made
  together, the same device, the same payout number. Then download
  **Payout list (CSV)** and pay outside Zebron (Mobile Money or airtime
  through an operator or agent), and record each payment with **Mark as
  paid**. Pay only rows that are qualified, active and reviewed; members aged
  15 to 17 get airtime or data only.
- Once a member is marked as paid, nothing more is due for them on the page
  or in the list, and they keep their rank, so nobody else moves up into
  their prize. **Mark as paid** again asks before correcting the record.
  Excluded, voided and not yet qualified members cannot be marked as paid.
  The budget turns red when **Due if paid now** plus **Already paid** is
  over it.
- A member's number cannot be changed from this page yet; ask a developer.

### Quizzes (Pick a Number)

**Admin → Pick a Number** (`/admin/quiz`) runs the Quiz of the Week and the
other quizzes in RondConnect (members: ZEB-PLT-UM-003 §9; plan: ZEB-PLT-STR-002). Zebron
closes, marks and finishes each quiz by itself, within about 10 minutes.

1. **New Quiz of the Week** or **Another quiz** (below): the questions in English and French, with an explanation, and
   the name of the teacher under **Checked by**. A quiz that no teacher checked
   is not scheduled. A new quiz starts with five questions of four choices:
   - **Add a question** and **Remove question**: 3 to 20 questions.
   - **Add a choice** and the cross beside a choice: 2 to 6 choices.
     **True or false** writes the two choices in both languages.
   - **Right answers needed for the badge**: from half of the questions to all.
   - **Take from past quizzes**: search the questions of finished quizzes and
     press **Take**. A question used before is marked with its date.
   - **Import questions**, at the top right of a draft: press
     **Model file**, write one question on each line, save it as CSV UTF-8 and
     press **Choose a file**. **Right answer** is the number of the choice. Read
     what is found and the lines to complete, choose **Add** or **Replace**, and
     press **Import**. Nothing is saved until **Save draft**, and **Checked by**
     is emptied, because a teacher must check the new questions.
2. Choose when it **Opens**, then **Save and schedule**.
3. **Copy the RondConnect post** and publish it as a post.
4. A mistake? **Edit questions** works before it opens, and also while it is
   open until somebody has sent answers. The opening and closing times stay.
   Write again who checked the questions, then **Save the corrected quiz**. The
   people who prepare it can do this, and whoever opened the answers with a
   reason. Once somebody has answered, a wrong question can only be withdrawn.
   To change the opening time, take it **Back to draft** before it opens.
   While it is open there are also **Keep open longer** and **Cancel this
   quiz**, with a reason.
5. After closing, open the quiz: **Questions and answers** (with how many
   chose each), **Qualified**, **Picked**, **Winners**, **Export CSV**. Read
   the **Reports** tab the same day: a wrong question can be **withdrawn**
   only until the check is over.
6. **Use again**, on a finished or cancelled quiz, makes a new draft with the
   same questions. The old quiz, its results and its badges do not change.

![The import window: the questions found, the line to complete, and Add or Replace](/images/guide/quiz/admin-import.en.png)

![A true or false question in a draft, with the mark of a question used before](/images/guide/quiz/admin-question.en.png)

![Take from past quizzes: the date, how many had it right, and the Take button](/images/guide/quiz/admin-past-questions.en.png)

![A scheduled quiz nobody has played: the Edit questions button](/images/guide/quiz/admin-edit.en.png)

![The page of one quiz: how many took part, the tabs and the winners](/images/guide/quiz/admin-quiz.en.png)

**Another quiz, also with a sponsor.** It has its own title and
opening hours (1 to 168), gives a badge but no streak and no prizes, and may be
open at the same time as the Quiz of the Week. At most three quizzes are open at
once (**Settings**). Members who have two or more to play see the page
**Quizzes**.

- **Title and sponsor**, at the top of the draft: the title in both languages,
  the hours, and for a sponsor the name, site, logo and the **reference of the
  signed agreement**. The sponsor signs and pays first: without the reference
  and the tick under it the quiz is not scheduled.
- Refused sponsors: alcohol, tobacco, betting, loans, political parties. A
  sponsor may propose a subject; Zebron writes the questions, and a teacher
  checks them.
- **Edit title and sponsor** corrects them while the quiz is scheduled or open;
  only the people who prepare the quiz see it.
- After closing, **Copy the totals for the sponsor**: how many opened it, sent
  answers and earned the badge. Send only that, never names or answers.

![The sponsor of a quiz: name, site, logo and the reference of the signed agreement](/images/guide/quiz/admin-sponsor.en.png)

- Until the quiz closes, only the people who prepare it (two at most) see the
  answers. **Show answers now** needs a reason, which is kept. Whoever has
  seen the answers cannot take part.
- With prizes on, a quiz is scheduled only when the badge needs every answer
  right, someone who guesses has at most one chance in 1,000 (five questions of
  four choices, or ten True or false questions), and no question was used
  before.
- **Prizes are off.** Only the owner has them turned on, after the rules on
  prizes by chance were checked (**Settings** → **Prizes on**). Then, under
  **Prizes** → **To pay**: pay by hand, press **Paid** and give the
  reference; or **Refuse** with a reason. Under 18: airtime or data only.
  Nobody answers their own request.
- An account with prize points cannot be deleted (ZPLT-QUZ-025). Find the
  member under **Prizes** → **One member**, then **Pay everything** or
  **Points given up**, and delete the account afterwards.

### Risk It or Keep It (closed until its questions are checked)

**Admin → Risk It or Keep It** (`/admin/risk-it`) runs the game of ZEB-PLT-UM-003 §9.

1. **Load a file**: the questions are in a spreadsheet saved as **CSV UTF-8**, in
   English and French, with a number (`R1-01`), a round from 1 to 8 and a subject.
   The new list takes the place of the old one, and the game closes.
2. A person other than the writer, ideally a teacher, checks every question in
   both languages.
3. Write that person's name under **Who checked the questions?** and press
   **Open the game**. Each round needs at least 10 questions in use.
4. Read **Reports** the same day. **Withdraw the question** stops it at once.
   After a correction, load the file again with the same number, then **Use again**.
5. **Close the game** stops new games; a game already begun can be finished.

![Admin: the game is closed until the name of the person who checked the questions is written](/images/guide/risk-it/admin.en.png)

Whoever shows, downloads or loads the questions, or opens the game, can still play but has no place in
the ranking. **Keep the file private**: it holds the answers. Never put it in the
code, a post or a shared folder. **Figures** shows each week's people, games, and
where players kept or lost.

## 12. Resource listings

**Admin → Resources**:

- Fill **How to get help** (who can use it, what to bring, how to apply,
  application link, languages, **Country**, area served) and **Source**.
  **Country** (United States, Cameroon or Worldwide) decides where the
  resource is listed first; visitors elsewhere see it labelled with its
  country. Links must start
  with https://.
- Tick **Verified** and **I checked the details today** after confirming with
  the provider or the official source. Each category sets how often it must be
  rechecked (**Admin → Categories**, 7–730 days; defaults 30 to 180 days by
  kind). **Due for review** marks listings to recheck.
- **Report a problem** from visitors appears as a red **N reports** badge and
  the **Reported problems** filter. Correct, save, then **Fixed**, or
  **Dismiss**. Reports are not emailed: check the filter regularly.
- For immigration, benefits, health and crisis listings, confirm with the
  official source, never only a third-party site or an AI summary. **Find with
  AI** suggestions are drafts.
- **Admin → Resource Types** holds the types behind the **Type** filter on
  /resources. Every resource needs one. Same layout as Organizations: search,
  status filter, **List / Cards / Split**; on a phone, the search icon and the ⋮
  menu. To hide a type, edit it and switch off **Active**; delete only a type no
  resource uses.
- A saved change to a resource, category, place, resource type or bootcamp
  programs shows on the public lists (/resources, /bootcamps) within about
  10 minutes: the server keeps those lists for 5 minutes so they open fast
  and cost fewer reads. The resource's own page, opened from a link, shows
  the change at once.

## 13. Publishing the guide articles

After each platform change: **Admin → Knowledge Center → Import guide**
(`/admin/knowledge/import-guide`). Press **Check** to see what would change,
then **Import**. The counters show **New**, **To update**, **Up to date** and
**Kept**; kept articles were edited in the Knowledge Center and are never
overwritten. Choose whether new articles **Publish** at once or save as
**Drafts**.

## 14. Backups

**Admin → Backups** (`/admin/backups`):

- Runs every Monday at 3:15 a.m. (New York time) and when you press **Back up
  now**. The newest 8 are kept; **Keep forever** protects one.
- Each backup holds the **Full database export** (restorable), **All records**
  (JSON), **Sign-in accounts** (no passwords), **Uploaded files list** and a
  **Summary**. **Copy download command** gives the two `gcloud` commands
  for the whole backup (the readable files, and the full database export,
  which is kept in its own bucket `<project>-firestore-exports`).
- The full database export needs a one-time setup: **Set up Google Cloud
  protection → Allow the Back up now button to run full exports** (creates
  the export bucket in us-central1 and grants the Datastore Import Export
  Admin role and bucket access). Without it every backup ends **Finished with
  problems** and **Full database export: Failed** (`403 The caller does not
  have permission`, or `400 Bucket ... is in location us-east1`).
- The **Backups** tile on Control Center → Overview shows **Healthy**, **Needs
  attention** or **Problem**, with the reason.
- Restoring: `gcloud firestore import …` for everything; point-in-time recovery
  (7 days) in the Google Cloud console for a recent mistake. On for the main database
  since 23 December 2026, with protection against deletion.
- **The shop and equipment database** (`zebron-pos`) is not in this list. Google backs
  it up every Sunday and keeps each backup 8 weeks (Google Cloud console → Firestore →
  `zebron-pos` → Disaster recovery); it also has the 7 days and the protection.
- Backups contain everyone's personal data: store downloads securely and
  delete copies you no longer need.

## 15. Usage and costs

**Admin → Usage and costs** (`/admin/usage`): emails (free plan 100 a day,
3,000 a month for all of Zebron), AI calls and estimated cost, and file storage,
per organization and for Zebron itself. Tiles turn amber at 80 % of a limit.
**Message translation this month** shows the characters translated in Messages;
it stops at the limit, below Google's free allowance.
**Daily email share per organization** stops one organization's optional emails
(booking reminders, new booking notices) once it has sent that many in a day.
Click a row for its last 30 days.

### Management dashboard

**Admin → Management dashboard** (`/admin/insights`; the card on the Admin
dashboard, or the tile in Control Center → Overview) shows how Zebron is doing. Choose
the period (**1 day (today)**, **7**, **30** or **90 days**, **6 months**,
**12 months**, or **Custom dates…** with a start and end date and **Apply**, at
most 366 days) and the country (**All countries**, **United States** or
**Cameroon**) from the dropdowns. Days are UTC days.

- **Visitors:** visits (tab sessions), page views and pages per visit, unique
  visitors and active members (signed-in devices), new and returning, visits
  per day (per week for 90 days or more), by country (from the network address: US,
  Cameroon, other or unknown) and by device. Unique visitors and members are
  device estimates: one person on two devices counts twice.
- **What people open:** page views by application, and the 10 most viewed
  jobs, courses, resources, blog posts, Market items and company pages.
- **Outcomes:** sign-ups (follow the country filter), job applications
  (Apply on Zebron), course enrolments and completions, Test Center results
  and passes, organizations provisioned, and visits per sign-up. These are
  for all countries except sign-ups.
- **Channels and landing pages:** where visits come from (search engines,
  Facebook and Instagram, WhatsApp, LinkedIn, email, other websites, direct;
  a `utm_source` tag in a shared link wins), and the page groups visits
  start on. Only the channel name and page group are kept.
- **Big numbers and gauges:** a number with mini bars and its change against
  the previous period and the same days last year; rates on a dial (sign-up
  rate, good speed, Test Center pass rate, new or signed-in visitors).
- **Monthly conversions:** the last 6 months, bars for sign-ups, job
  applications and enrolments, a line for the sign-up rate.
- **Compare periods:** one number for 2 or 3 years, quarters or months as
  lines on one graph, for example 2024, 2025 and 2026. Choose the number, the
  periods and the country in **Customize → ⋮ → Settings**; the periods must be
  of the same kind. Visit numbers exist only since 22 December 2026; sign-ups,
  applications and enrolments come from Zebron's records.
- **Records behind a number:** **View records**, a number on Outcomes, a bar
  on Monthly conversions or a point on Compare periods lists the actual
  sign-ups, applications, enrolments, results or organizations (25 at a time,
  **Show more**), with a link to the full admin page. **View days** lists
  visit numbers per day: visits are anonymous, so there is no visitor list.
- **Speed:** the 75th percentile of LCP, INP, CLS, FCP and TTFB on a quarter
  of real page loads, green, amber or red against Google's thresholds (LCP
  2.5 s / 4 s, INP 200 / 500 ms, CLS 0.1 / 0.25, FCP 1.8 / 3 s, TTFB 0.8 /
  1.8 s), the share of good loads, by application and by connection.

**Your own dashboards.** The page is made of widgets each platform
administrator arranges for themselves (saved for that person only). It uses
the same dashboard engine as organization dashboards, so the editor works the
same way. **⋮ (Dashboard options)**, next to the dashboard list (on phones, at the
right end of the green bar): **New
dashboard**, **Set as default** (★), **Reset to default** (the Top
management layout) and **Delete dashboard**. **Customize** opens the editor:
**Name**, **Add widget** (gallery), drag by the handle or **↑**/**↓** to
reorder, **⋮** on a widget for **Settings** (title and options such as the
number, chart, items, and its own period and country), sizes and **Remove**;
then **Save** (or **Cancel**). Up to 10 dashboards of 24 widgets. Widgets
with the same period and country share one load, and widgets load as you
scroll to them.

Zebron counts visits itself: no cookies, no Google Analytics, no account,
identifier or IP address stored; robots and browsers with Do Not Track or
Global Privacy Control are not counted, and Zebron POS is not included.
Counting started with the release of the page; a visit appears within about
2 minutes. If the page says "The management dashboard is not available right
now (ZPLT-INS-001)", refresh after a minute, then see ZEB-PLT-ERR-001.
Knowledge Center: "Management dashboard: visitors, interest, outcomes and
speed".

## 16. Learning: Test Center and learning activity

- **Admin → Test Center** (`/admin/test-center`): Zebron's own public content,
  **Program → Quiz → Topic → Question**. **Delete quiz** is refused while a
  course uses it as a final exam; make it inactive instead. Organizations link
  Zebron quizzes into their own programs.
- **Admin → Learning activity**: live learner data across Zebron and every
  organization (active learners, courses, tests, certificates), with period,
  organization, search and **CSV**. It keeps the newest 1,000 progress records,
  500 test results and 300 certificates.

## 17. Staging and releases

- **Staging** (https://zebron--zebron-staging.us-east4.hosted.app) is a
  separate copy with fictional data, marked **Staging: test data only** at the
  bottom left. Use the demo accounts (Douala Supermarket, Douala Beauty Salon,
  Bright Future Academy); your zebron.org account doesn't exist there.
- Emails go only to @zebron.org addresses, Stripe is in test mode, Facebook
  posting is off.
- Every change goes to staging first, is tested, then released to zebron.org
  following ZEB-PLT-SOP-001. Each release gets a release note
  (ZEB-PLT-RN-NNN).

## 18. Business Operations: Partnerships

**Where:** Admin → Business Operations (/admin/business) → **Partnerships** tab.
Zebron's own business only; organizations' Business Operations do not have it.

It has three parts:

- **New engagement:** choose Interview, Executive interview, YouTube creator
  or publisher, University or institution, Sponsor, Contributor or
  Technology partner. Answer the questions (for an interview: the
  participant's name and organization, the topic, the recording format, where
  it will be published, whether there is compensation, whether the
  participant reviews it before publication, whether excerpts are allowed).
  The **Draft** on the right fills in as you type. Buttons above it switch to
  the documents usually sent with it (for an interview: the invitation
  letter, the preparation questionnaire, the photo and video release) and
  keep your answers. **Copy**, **Download (.md)** or **Download PDF**, or
  **Save as agreement record**.
- **Templates:** the 33 templates in seven groups (content partnerships,
  media and interviews, corporate and institutional, sponsorships and
  advertising, contributors, technology, and the Partnership Outreach Kit).
  **Use template** opens the same generator. Anything you leave empty stays
  in [brackets]; "Not decided yet" keeps every option in the text.
- **Agreements:** the record of each agreement: document ID (suggested as
  ZEB-PA-year-number), agreement type, person or organization, application
  or project, signature, effective and expiry dates, status (Draft, Sent for
  signature, Signed, Active, Expired, Terminated, Archived), linked content,
  renewal requirements, notes, the generated draft, and the **signed file**
  (PDF, Word or a photo, up to 25 MB). Filter by status, application or
  **Renewal due (60 days)**; the Agreements button shows how many are due.

**Restricted agreements.** Interview releases, photo releases, data
agreements, volunteer agreements and the interview questionnaire start as
**Restricted**. A restricted record and its signed file can be seen only by the
platform administrators named in **People who can see it**; you are always
included and cannot remove yourself. Other administrators do not see it in
the list at all. To give someone access, a person already named adds them.

**Limits.** Every template is a working draft for the lawyers' review (United
States and Cameroon): do not send a generated document for signature until
its template is approved. Electronic signatures and signature tracking are
planned for a later phase: for now, send the document, then attach the signed
file to the record. The templates are in English; French versions follow the
lawyers' approval.

## 19. Questions people ask

**An admin save says "Missing or insufficient permissions".**
Your sign-in token is stale: sign out and in again (§5).

**The badge is orange.**
Open **Operational Monitoring** and look at the system health checks; if
something is broken for users, follow ZEB-OPS-SOP-002.

**A switch I saved doesn't seem to apply.**
Check **Apps off or in maintenance** on the Overview; saved choices override
the defaults.

**"Unknown system setting" when saving.**
The setting isn't in the app's list of known settings yet; a developer must add
it.

**An organization says it is suspended.**
Check **Admin → Organizations** for the reason recorded with the suspension.

## 20. Related documents

- ZEB-PLT-UM-001 Organization owner and administrator manual
- ZEB-OPS-SOP-001 Organization onboarding
- ZEB-OPS-SOP-002 Incident management
- ZEB-OPS-AGR-001 to 029 and ZEB-OPS-COM-001 to 004: the Partnerships templates
- ZEB-PLT-SOP-001 Software release and deployment
- ZEB-PLT-SEC-001 Scaling and security runbook
- Knowledge Center: "Daily tasks for Zebron platform administrators", "Using
  the Control Center", "Fixing Security tab warnings", "Backups"

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-05 | Zebron platform team (written with Claude) | First version, from the Knowledge Center articles (edition 258) |
| 1.0 | 2026-12-06 | Zebron owner | Approved ("Yes, approve them") |
| 1.1 | 2026-12-06 | Zebron platform team (written with Claude) | §9: View dropdown in the Jobs ⋮ menu; jobs save without a salary |
| 1.2 | 2026-12-06 | Zebron platform team (written with Claude) | §9: Monthly pay in FCFA for jobs in Cameroon |
| 1.3 | 2026-12-06 | Zebron platform team (written with Claude) | Resources: Country field |
| 1.4 | 2026-12-07 | Zebron platform team (written with Claude) | §18: Business Operations → Partnerships (templates, generator, agreement records, restricted access) |
| 1.5 | 2026-12-12 | Zebron platform team (written with Claude) | §9: company pages and Rebuild company pages |
| 1.6 | 2026-12-14 | Zebron platform team (written with Claude) | Admin → Resources: when a change shows on the public lists |
| 1.7 | 2026-12-14 | Zebron platform team (written with Claude) | §11: Admin → Services (reported and hidden services) |
| 1.8 | 2026-12-14 | Zebron platform team (written with Claude) | §11: Admin → Market (reported and hidden items) |
| 1.9 | 2026-12-14 | Zebron platform team (written with Claude) | §11: Admin → Groups (reported groups, close and reopen, group limits). Owner approval needed |
| 1.10 | 2026-12-14 | Zebron platform team (written with Claude) | §11: Admin → Rewards (campaign settings, members by points, review, payouts, payout list). Owner approval needed |
| 1.11 | 2026-12-16 | Zebron platform team (written with Claude) | §11: Admin → Rewards: each member is paid once, who can be marked as paid, budget counts payments already made. Owner approval needed |
| 1.11 | 2026-12-16 | Zebron owner | Approved 1.3 to 1.11 ("i approve") |
| 1.12 | 2026-12-16 | Zebron platform team (written with Claude) | §15: message translation in Usage and costs. Owner approval needed |
| 1.13 | 2026-12-17 | Zebron platform team (written with Claude) | §11: Separated members (Restricted Network before). Owner approval needed |
| 1.14 | 2026-12-22 | Zebron platform team (written with Claude) | §4: Country profiles. Owner approval needed |
| 1.14 | 2026-12-22 | Zebron owner | Approved 1.12 to 1.14 ("approve manuals") |
| 1.15 | 2026-12-22 | Zebron platform team (written with Claude) | §14: full database export goes to its own bucket in us-central1; one-time setup and its errors. Owner approval needed |
| 1.15 | 2026-12-22 | Zebron owner | Approved 1.15 ("Where do i approve. if it is here, then I approve!") |
| 1.16 | 2026-12-22 | Zebron platform team (written with Claude) | §9: Apply on Zebron and Applications. Owner approval needed |
| 1.17 | 2026-12-22 | Zebron platform team (written with Claude) | §9: no email to Zebron per application. Owner approval needed |
| 1.18 | 2026-12-22 | Zebron platform team (written with Claude) | §9: Post a job to Facebook from Admin → Jobs. Owner approval needed |
| 1.19 | 2026-12-22 | Zebron platform team (written with Claude) | §9: interviews, organizations' applications, My applications, staff notes kept apart. Owner approval needed |
| 1.20 | 2026-12-22 | Zebron platform team (written with Claude) | §9: employee records, Create employee, setting up Zebron (internal). Owner approval needed |
| 1.21 | 2026-12-22 | Zebron platform team (written with Claude) | §15: Management dashboard (visitors, what people open, outcomes, speed). Owner approval needed |
| 1.22 | 2026-12-22 | Zebron platform team (written with Claude) | §15 Management dashboard: personal widget dashboards, channels, landing pages, comparisons, gauges, monthly conversions. Owner approval needed |
| 1.23 | 2026-12-22 | Zebron platform team (written with Claude) | Management dashboard: the Visitors this week and Speed cards removed from the top of the Admin dashboard; open it from its card or Control Center |
| 1.24 | 2026-12-22 | Zebron platform team (written with Claude) | §15 Management dashboard: now built on the shared dashboard engine (no change for users; saved layouts kept). Owner approval needed |
| 1.25 | 2026-12-22 | Zebron platform team (written with Claude) | §15 Management dashboard: on the organization dashboard engine (editor with Save and Cancel, ⋮ Dashboard options, widget ⋮ Settings); saved layouts kept. Owner approval needed |
| 1.26 | 2026-12-23 | Zebron platform team (written with Claude) | §9: offer letters on Zebron jobs' applications (sent manually). Owner approval needed |
| 1.27 | 2026-12-23 | Zebron platform team (written with Claude) | §15 Management dashboard: period and country dropdowns, custom dates, Compare periods, records behind a number. Owner approval needed |
| 1.28 | 2026-12-23 | Zebron platform team (written with Claude) | Employees shortcuts: Admin → Jobs & employees, and on each organization. Owner approval needed |
| 1.29 | 2026-12-23 | Zebron platform team (written with Claude) | Organizations page on phones: ⋮ menu for Create organization and View; Appearance moved into View/Edit. Owner approval needed |
| 1.30 | 2026-12-23 | Zebron platform team (written with Claude) | Organizations page on phones: search icon in the header. Owner approval needed |
| 1.31 | 2026-12-23 | Zebron platform team (written with Claude) | §10: course reviews (queue, reports, replies, private feedback); Delete user removes the person's reviews. Owner approval needed |
| 1.32 | 2026-12-23 | Zebron platform team (written with Claude) | Maintenance mode and the application switches now close pages to visitors. Owner approval needed |
| 1.33 | 2026-12-23 | Zebron platform team (written with Claude) | §6: Policies; email address locked in Users; who becomes owner; changing an organization's details; Create Organization is a record only. Training: ZEB-OPS-TM-006. Owner approval needed |
| 1.34 | 2026-12-23 | Zebron platform team (written with Claude) | §12: Resource Types page in the Organizations layout. Owner approval needed |
| 1.35 | 2026-12-23 | Zebron platform team (written with Claude) | §9: the employer of a job is reused by name. §14: backups of the shop and equipment database. Owner approval needed |
| 1.36 | 2026-12-24 | Zebron platform team (written with Claude) | §4: Prices, the page where prices are entered and published. Owner approval needed |
| 1.37 | 2026-12-24 | Zebron platform team (written with Claude) | §4: The Zebron basics, and packages with one application. Owner approval needed |
| 1.38 | 2026-12-25 | Zebron platform team (written with Claude) | §3: the package an applicant wants, on the application. Owner approval needed |
| 1.39 | 2026-12-25 | Zebron platform team (written with Claude) | §4: the note on hidden prices. Owner approval needed |
| 1.40 | 2026-12-26 | Zebron platform team (written with Claude) | Management dashboard: on phones, ⋮ is in the green bar. Owner approval needed |
| 1.40 | 2026-12-26 | Zebron owner | Approved 1.40 ("i approve") |
| 1.40 | 2026-12-26 | Zebron owner | Approved 1.16 to 1.39 ("Approve them all") |
| 1.41 | 2026-12-27 | Zebron platform team (written with Claude) | §6: the EduCore preview for platform administrators. Owner approval needed |
| 1.42 | 2026-12-27 | Zebron platform team (written with Claude) | §11: the weekly quiz, Admin → Pick a Number. Owner approval needed |
| 1.42 | 2026-12-31 | Zebron owner | Approved 1.41 to 1.42 ("approve the updated manual and staff training") |
| 1.43 | 2026-12-31 | Zebron platform team (written with Claude) | §10: reviews of Market sellers and services, texts about sellers under 18. On staging. Approved by the Zebron owner on 31 December 2026 |
| 1.44 | 2026-12-31 | Zebron platform team (written with Claude) | §11: the weekly quiz has 3 to 20 questions of 2 to 6 choices, True or false, a chosen badge, **Edit questions** until somebody has played, **Take from past quizzes** and **Use again** (staging). Approved by the Zebron owner on 31 December 2026 |
| 1.45 | 2027-01-01 | Zebron platform team (written with Claude) | §9: **Send by email** for offer letters, and the Resend webhook events it needs (released on 1 January 2027, ZEB-PLT-RN-172). Approved by the Zebron owner on 1 January 2027 |
| 1.46 | 2027-01-01 | Zebron platform team (written with Claude) | §6: Subscriptions, payments recorded by hand, invoices and receipts (staging only). Owner approval needed |
| 1.47 | 2027-01-01 | Zebron platform team (written with Claude) | §11: **Import questions** for the weekly quiz, from a CSV file (staging only). Owner approval needed |
| 1.48 | 2027-01-01 | Zebron platform team (written with Claude) | §6: Subscriptions are on zebron.org since 1 January 2027; none for a real customer yet. Owner approval needed |
| 1.49 | 2027-01-01 | Zebron platform team (written with Claude) | §11: several quizzes at the same time, and quizzes with a sponsor (staging only). Owner approval needed |
| 1.50 | 2027-01-01 | Zebron platform team (written with Claude) | §11: **Import questions** is on zebron.org since 1 January 2027 (ZEB-PLT-RN-179). Owner approval needed |
| 1.51 | 2027-01-01 | Zebron platform team (written with Claude) | Several quizzes and quizzes with a sponsor are on zebron.org since 1 January 2027 (ZEB-PLT-RN-180). Owner approval needed |
| 1.52 | 2027-01-01 | Zebron platform team (written with Claude) | §4: the switch of the demo space (staging only). Owner approval needed |
| 1.53 | 2027-01-01 | Zebron platform team (written with Claude) | §4: the switch of the demo space is on zebron.org. Owner approval needed |
| 1.54 | 2027-01-02 | Zebron platform team (written with Claude) | §4: the demo space card warns when no application is ticked. Owner approval needed |
| 1.55 | 2027-01-02 | Zebron platform team (written with Claude) | §4: Zebron POS in the demo space (staging only). Owner approval needed |
| 1.56 | 2027-01-02 | Zebron platform team (written with Claude) | §11: Admin → Risk It or Keep It (closed until its questions are checked). Owner approval needed |
| 1.57 | 2027-01-02 | Zebron platform team (written with Claude) | §4: Zebron POS in the demo space, on zebron.org. Owner approval needed |
| 1.58 | 2027-01-02 | Zebron platform team (written with Claude) | §6: online orders for an organization (staging only). Owner approval needed |
| 1.59 | 2027-01-02 | Zebron platform team (written with Claude) | §4: Employees and My work in the demo space (staging only). Owner approval needed |
| 1.60 | 2027-01-02 | Zebron platform team (written with Claude) | §4: Zebron EduCore in the demo space (staging only). Owner approval needed |
