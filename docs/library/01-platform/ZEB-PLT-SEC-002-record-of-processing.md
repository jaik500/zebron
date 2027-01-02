---
id: ZEB-PLT-SEC-002
title: "Record of processing: what Zebron stores, where, why and for how long"
application: Platform
type: Security
version: 0.20
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-06
last_reviewed:
next_review:
classification: Internal
language: en
---

# Record of processing

**Draft for review by Zebron's owner and the Cameroonian lawyer** (phase 2 of
[DATA-TENANCY-PLAN.md](../../DATA-TENANCY-PLAN.md)). Not legal advice.

This record lists the personal data Zebron keeps, where it is stored, why,
who can see it, and how long it is kept. It is the source for the privacy
policy (ZEB-PLT-SEC-004) and the list of processors in the data processing
agreement (ZEB-PLT-SEC-003). Update it in the same change as any feature that
stores new personal data.

Items marked **To decide** have no rule yet. Items marked **To check** are
facts to confirm in the Google Cloud console before the record is approved.

## 1. Who is responsible

| Data | Zebron's role | The organization's role |
| --- | --- | --- |
| **Platform data**: accounts, profiles, Community and the network, jobs, resources, blog, courses, donations, contact messages | Controller | None |
| **Organization data**: the data an organization keeps in Zebron's applications (POS sales and customers, appointments, staff, mailboxes, business records) | Processor, acting on the organization's instructions | Controller |

## 2. Where data is stored

| Store | Location | What it holds |
| --- | --- | --- |
| Firestore `(default)`, project zebron-2b49f | `nam5` (United States) | Platform data, and the organization data of the applications that have no database of their own yet (Appointments, Mailbox, business records) |
| Firestore `zebron-pos` | `europe-west9` (Paris, France) | Zebron POS data of every organization (shared database, separated by organization) |
| Firebase Authentication | Google's global service (no region to choose) | Sign-in accounts: email, name, phone if given, sign-in providers |
| Cloud Storage, default bucket | United States (**To check**: exact location) | Uploaded files (profile photos, blog and course images, mail attachments, documents) and the platform backups |
| Cloud Functions | `us-central1` (United States) | No stored data; processes requests |
| App Hosting (website) | United States | No stored data; serves the pages |
| Logs (Cloud Logging) | Google Cloud, United States | Technical logs; the rule is no personal data in logs (IP addresses are not logged) |

## 3. Processing activities

### Platform data (Zebron is controller)

| Activity | Personal data | Purpose | Who sees it | Kept for |
| --- | --- | --- | --- | --- |
| Accounts and sign-in (`users`, `userClaims`, Authentication) | Name, email, phone (optional), photo, country, language, roles | Run the account, sign in, show the right country | The person; platform administrators | While the account exists. **To decide:** delay after deletion |
| Profiles and the professional network (`communityProfiles`, `userFollows`, `candidates`, `careerProjects`) | Profile text, skills, experience, photo, who follows whom; a search index built from the profile (`directory`: name, city, country, skills, headline words) | Show the person's profile, connect people, let members find each other (people directory, which the person can leave) | Public or signed-in members, as the person chooses; the directory: signed-in members | While the account exists |
| Community (`communityPosts`, `comments`, `replies`, `reactions`, `communityConversations`, `messages`, `communityNotifications`, `communityReports`, `communityChatCalls`) | Posts, comments, private messages, reports | Let members talk; moderation | Members, as each post allows; the people in a conversation; moderators for reports | While the account exists. Post view records: 30 days (automatic) |
| Jobs, saved jobs and alerts (`users/{uid}/savedJobs`, `users/{uid}/jobAlerts`) | Saved jobs, alert settings and the email they go to (people apply on the employer's own site) | Show jobs and send alerts | The person | While the account exists |
| Courses and quizzes (`courses`, `assignments`, `attempts`, `quizAttempts`, `quizResults`, `certificates`, `enrollmentLog`) | Enrolments, progress, answers, scores, certificates | Teach and certify | The learner; the course's instructors and administrators | While the account exists. **To decide** for certificates |
| Quiz of the Week (`pickWeekly` and its entries, `pickPlayers`, `pickNames`, `pickPrizePoints`, `pickReports`, `pickAudit`, `rewardPayoutNumbers`) | Answers, score, whether the person is 15 or older and lives in Cameroon, badges; for a quiz with a sponsor, that the person opened it; for prizes only: nickname, date of birth, MTN or Orange number, prize points and payments | Mark the quiz, give badges, pay prizes, one account per number | The person; platform administrators; other members see only the nickname of winners; a sponsor receives totals, never people | Answers and who opened it 90 days after the quiz; nicknames in old winner lists 365 days; the rest while the account exists. Records of paid prizes **To decide** |
| Reviews and feedback (`siteReviews`, `reviews`, `reviewStats`, `reviewPrivate`, `reviewReports`) | Stars, text, public name (first name and last initial; the name chosen on the home page), what the person did in the course; private notes; reports | Help people choose, improve courses, moderate | Public (published reviews of public courses and of Zebron) or the organization's members; private notes without the name for the course team; reports for administrators | Until the author deletes them or the account is deleted by an administrator (removed with it); closed reports **To decide** |
| Resources and their reports (`resources`, `resourceReports`) | Mostly organization contact details; the name and email of whoever reports a problem | Keep the resource listings correct | Public (listings); administrators (reports) | Listings while current; reports **To decide** |
| Contact and support (`contactMessages`, `supportTickets`, `inboundMessages`, `outboundMessages`, `sentMessages`, `platformMailboxes`) | Name, email, phone, message text, attachments | Answer questions and support requests | Platform administrators and support | **To decide** (suggested: 2 years after the last message) |
| Offer letters (`jobOfferLetters` with `emails`, `offerLetterDeliveries`) | Candidate's name and email, job, pay, start date, who sent the letter and when, an exact copy of each letter emailed | Make an offer of employment and prove what was offered | The organization's owners, administrators and managers (never in the browser directly); Zebron platform administrators for Zebron's jobs | **To decide** (no automatic deletion yet); Resend keeps its copy 30 days |
| Subscriptions of organizations (`subscriptions`, `subscriptionInvoices`, `subscriptionPayments`, `subscriptionReferences`) | Billing contact's name and address, the organization's tax numbers, payment reference, method and day; which administrator recorded it | Invoice, receipt, reminders; prove what was paid | Managers and above of the organization; platform administrators | **To decide** (tax rules may set a minimum) |
| Donations (Stripe Checkout) | Name and email given to Stripe; Zebron keeps the amount, date and email | Accept donations and thank donors | Platform administrators | **To decide** (tax rules may set a minimum) |
| Help assistant and AI tools (`aiUsage`, `aiUsageDaily`, `aiUsageLog`, `assistantUsage`) | User id, which tool, token counts and cost; **not the questions or answers** | Limit use and pay for the AI service | Platform administrators | **To decide** (suggested: 13 months) |
| Abuse protection (`formSubmissionLimits`, reCAPTCHA) | Counters per form; reCAPTCHA signals sent to Google | Stop spam on public forms | Nobody (automatic) | 2 days (automatic) |
| Country from the IP address | IP address, looked up on Zebron's server and then discarded | Show the jobs and blog posts for the visitor's country | Nobody | Not stored |
| Visit counts and page speed (`insightsDaily`, Management dashboard) | Anonymous daily totals only: visits, page views, device type, country (from the IP address, then discarded), application and job/course/resource/blog/Market/company ids viewed, the channel a visit came from (a name such as "Search engines", never the address), the landing page group (such as `/jobs/:id`), speed measurements. **No account, identifier, cookie or IP address.** The browser keeps the date of its last visit in its own storage, never sent. Not counted with Do Not Track or Global Privacy Control | Understand use and speed of the platform | Platform administrators | **To decide** (suggested: 25 months) |
| Audit logs (`auditLogs`, `organizations/{id}/auditLogs`, `operationalEvents`) | Who did what, when (user id, action) | Security, investigation, the organization's own history | Platform administrators; the organization's administrators for its own log | **To decide** (suggested: 2 years) |
| Backups (`platformBackups`, Storage `platform-backups/`) | A complete copy of the platform database and of the sign-in accounts (no password hashes) | Restore after a failure or a mistake | Platform administrators | **To decide** (suggested: keep the last 30 days) |

### Organization data (Zebron is processor)

| Application | Personal data | Store | Kept for |
| --- | --- | --- | --- |
| Organization accounts (`organizations`, `organizationMemberships`, `organizationInvitations`, `organizationSettings`, `organizationOnboarding`) | Staff names, emails, roles; the organization's NIU and RCCM if given | `(default)`, US | While the organization uses Zebron, then deleted on its request (phase 4) |
| My work (`workTasks`, `workTeams` of the organization) | Tasks with the names of who gives and who does them, their day, state, reason for being blocked and comments; tasks people note for themselves, which nobody else in the organization sees; names in a team. No rating of a person | `(default)`, US | Open tasks until finished or cancelled, then one year; teams until deleted |
| Demo space (`demoSpaces`; an organization `demo_…` with its own records and files) | Invented people and products. The accounts of the owner, administrators and managers (and staff, if the owner allows it) with their role; whatever somebody types there, which the page asks not to be real | `(default)` and `zebron-pos` | 30 days after it is switched off; switched off after 60 days without use. Then deleted completely, with its files. The demo till also keeps its sales and a copy of its data on each tablet, at its own web address; they are removed when that tablet is next online after **Start again** or **Switch off** |
| About us / About our school (`aboutSections`, `aboutVersions`, `aboutViews` of the organization; photos in Storage `organizations/{id}/about/staff/`) | Names, jobs, responsibilities and photos of staff, as the organization writes them; names of the editors and of who published. No pupil's name and no photo in which a pupil can be recognized: the page says so, Zebron does not check it | `(default)`, US, and Storage | While the organization uses Zebron. A deleted section, with its photos and versions: 30 days, then removed the next time an editor opens the page |
| Zebron POS (`stores`, `registers`, `products`, `sales`, `stockMovements`, `dayCloses`, `tillEvents`, `tillDevices`) | Cashier names; a random number and a name for each device used as a till, who approved it and when it was last online; customer name or phone if the cashier records them on a sale | `zebron-pos`, Paris | Until an owner asks for deletion (Administration → Your data), then 30 days; export files 7 days. The deletion record (who, when, how many) is kept as proof |
| Shop orders (`shopOrders`, `shopCustomers`, `shopTimers`; staging only) | The customer's name, telephone number, district, landmark and note; what they ordered, when, and how they pay; that they said they are 18 or older; first name of the delivery person; first name of a blocked customer. Seen by the customer and the shop's managers; not by Zebron administrators in the application | `zebron-pos`, Paris. Notifications under the bell, in `(default)`, US, name the order and the shop, and for managers the district and total | Name, number, district of the customer, landmark, note and account leave the order 90 days after it ends, or when the account is deleted (an open order is then cancelled). Products and amounts stay with the shop. A blocked customer: until unblocked |
| Zebron Assets & Inventory (`cis` with their history, `returns`, `requests`, orders, counts and the other collections of `tenants/{org}`; photos in Storage) | Names of employees who have equipment, of people who ask, approve and count, and of supplier contacts; photos of equipment | `zebron-pos`, Paris; photos in Storage | Until an owner asks for deletion (Administration → Your data), then 30 days; export files 7 days. A former employee's name is removed with their employee record. The deletion record is kept as proof |
| Appointments, Mailbox and business records (`requests`, `registrations`, `businesses`, `businessTransactions`, `businessDocuments`, `businessCompliance`, mail) | Customers' names, contact details, appointment and message contents, documents | `(default)`, US, and Storage | As the organization decides (phase 4) |

## 4. Processors (sub-processors for organization data)

| Company | Service | What it receives | Where |
| --- | --- | --- | --- |
| Google (Google Cloud and Firebase) | Hosting, databases, sign-in, file storage, functions, logs, reCAPTCHA | All stored data | United States and France (see section 2) |
| Google (Gemini API) | Help assistant and AI tools | The question or text sent to the tool, at the moment it is used | United States (**To check**: the API's data use terms for the plan used) |
| Google (Cloud Translation) | Translating a chat message when a person in the conversation asks for it | The text of that message, at that moment | United States (**To check**: the data terms) |
| Resend | Sending and receiving email | Recipients, senders, the content and attachments of mail | United States (**To check**) |
| Stripe | Donations (and paid plans later) | Payer name, email, card details (Zebron never sees the card) | United States and others |
| Cloudflare | Domain name (DNS) for zebron.org and its mail routing | No content: only routes visitors and mail | Global |

USAJOBS and the other job sources only send data **to** Zebron (public job
offers); they receive no personal data.

## 5. Transfers outside Cameroon

Every store above is outside Cameroon: Google Cloud has no region there. The
Zebron POS data of Cameroonian organizations is in Paris; all other data is
in the United States. **Question for the lawyer:** under Law No. 2024/017,
on what conditions are these transfers allowed (consent, contract clauses,
an authorization), and should more of the data move to europe-west9?

## 6. Security measures (summary)

- Encryption in transit (HTTPS only) and at rest (Google Cloud default).
- Firestore rules: each person and each organization reaches only its own
  data; administrators' rights checked on the server (custom claims).
- No passwords stored by Zebron (Firebase Authentication); no card numbers
  (Stripe).
- No personal data in logs; IP addresses not stored.
- Backups restricted to platform administrators.
- Details: `docs/SCALING-AND-SECURITY-RUNBOOK.md` and ZEB-OPS-SOP-002 (incidents).

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-06 | Zebron platform team (written with Claude) | First draft, from the code and the data tenancy plan |
| 0.2 | 2026-12-22 | Zebron platform team (written with Claude) | Visit counts and page speed (Management dashboard) |
| 0.3 | 2026-12-22 | Zebron platform team (written with Claude) | Visit counts: channel names and landing page groups; per-person dashboard layouts (users/{uid}/preferences/insightsDashboards, layout only) |
| 0.4 | 2026-12-23 | Zebron platform team (written with Claude) | Reviews and feedback: course reviews, private notes and reports |
| 0.5 | 2026-12-25 | Zebron platform team (written with Claude) | Zebron Assets & Inventory: what it holds, and its deletion |
| 0.6 | 2026-12-27 | Zebron platform team (written with Claude) | Quiz of the Week: answers, details for prizes, and how long they are kept |
| 0.7 | 2026-12-27 | Zebron platform team (written with Claude) | About us / About our school: staff names and photos (staging only) |
| 0.8 | 2026-12-27 | Zebron platform team (written with Claude) | About us / About our school is on zebron.org (ZEB-PLT-RN-149) |
| 0.9 | 2026-12-27 | Zebron platform team (written with Claude) | Zebron POS: the devices approved as tills (staging only) |
| 0.10 | 2026-12-28 | Zebron platform team (written with Claude) | My work: tasks and teams of staff (staging only) |
| 0.11 | 2026-12-31 | Zebron platform team (written with Claude) | My work is released on zebron.org |
| 0.12 | 2027-01-01 | Zebron platform team (written with Claude) | Offer letters, and the copies of those emailed (released on 1 January 2027, ZEB-PLT-RN-172). Owner approval needed |
| 0.13 | 2027-01-01 | Zebron platform team (written with Claude) | Subscriptions: invoices and payments recorded by hand (staging only) |
| 0.14 | 2027-01-01 | Zebron platform team (written with Claude) | Subscriptions are on zebron.org since 1 January 2027 |
| 0.15 | 2027-01-01 | Zebron platform team (written with Claude) | Quizzes with a sponsor: who opened the quiz is kept to count people, and the sponsor receives totals only |
| 0.16 | 2027-01-01 | Zebron platform team (written with Claude) | The demo space (staging only) |
| 0.17 | 2027-01-01 | Zebron platform team (written with Claude) | The demo space is on zebron.org |
| 0.18 | 2027-01-02 | Zebron platform team (written with Claude) | The demo till keeps its data on the tablet (staging only) |
| 0.19 | 2027-01-02 | Zebron platform team (written with Claude) | The demo till is on zebron.org (ZEB-PLT-RN-188) |
| 0.20 | 2027-01-02 | Zebron platform team (written with Claude) | Shop orders (staging only). Owner approval needed |
