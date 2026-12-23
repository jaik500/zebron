# Zebron: professional network, services and commerce

**Proposed direction (6 December 2026), awaiting the owner's decisions
below.** Zebron grows its Community into a professional network for Africa,
starting in Cameroon (Douala and Yaoundé): people show who they are and what
they can do, find work and opportunities, offer services, discover
businesses, and later buy and sell products. One account, one network,
country-first, with every part feeding the others.

> Zebron: professional networking, opportunities and commerce. Its purpose is
> to connect people with economic opportunities.

This builds on, and does not replace, the business software direction in
[CAMEROON-PLATFORM-PLAN.md](CAMEROON-PLATFORM-PLAN.md): the business
applications (POS, Appointments, …) are one product line; the network is
another, and businesses that use the applications get a company page on the
network without signing up again.

When a step is built, update `docs/ZEBRON-CONTEXT.md` and the knowledge
articles as usual, tick the step here, and add the line to the /cm Explorer
(`LINES` in `features/cameroon/cameroon-home.component.ts`).

## Decisions

Proposed; the owner confirms or changes each one.

| # | Decision | Proposal |
| --- | --- | --- |
| 1 | Audience | Everyone (students, job seekers, professionals, freelancers, entrepreneurs, businesses). The launch is aimed at young professionals and freelancers in Douala and Yaoundé, who fill the network. |
| 2 | Freelancers | Listing services is free. Zebron takes a commission only once payment runs through Zebron (phase 5). Until then, it earns from visibility and verification. |
| 3 | Business identity | Every business has a company page, separate from personal profiles, built from the existing **organization**. |
| 4 | Shape | One network that shows the visitor's country first (as jobs, resources and the blog already do), not a separate Cameroon application. |
| 5 | Order | Network → company pages → services → reviews → payments → products → premium. Services before products: no stock, delivery or returns to solve. |

## Principles

- **Extend, don't fork.** Community already has most of the social layer.
  New features go into it; the public Community becomes the network.
- **Free to take part; pay for commercial value.** Profiles, connections,
  communities and basic listings stay free.
- **Separate domains.** A service project, a product order and a job
  application have different workflows, payment rules and disputes. Each gets
  its own models, services and rules; they share identity, profiles,
  messaging, reviews and trust. Following the approved hosting architecture,
  the services and products marketplaces are independent applications (own
  database, functions codebase and address) on the shared platform.
- **Country-first, searchable everywhere.** Cameroon visitors see Cameroon
  people, services, businesses and jobs first; anyone can search every
  country. French and English; XAF first in Cameroon.
- **Trust is several signals, never one badge.** Identity verified,
  business verified, credentials verified (Zebron certificates), reviews and
  completed transactions are shown separately.
- **Phone first.** Most people in Cameroon use Zebron on a phone, often on a
  slow connection: small pages, offline posting (already there), five
  bottom-bar destinations at most.

## What exists today

| Needed | Already in Zebron | Where |
| --- | --- | --- |
| Feed, updates, achievements | Posts, comments, reactions, bookmarks, trending, offline posting | `features/community`, `communityPosts` |
| Follow people | Follows with counts | `userFollows`, `CommunityFollowService` |
| Member profile (basic) | Name, photo, bio, website, country of origin, current country, city | `communityProfiles/{uid}`, `community-user-profile` page |
| Communities | Topics (labels on posts); private communities per organization | `communityTopics`, `organizations/{id}/communityTopics` |
| Report and moderate | Post reporting, moderation page | `CommunityModerationService` |
| Notifications | Community notifications | `community-notifications` |
| Messages | Chat, attachments, calls | `features/community/chat` |
| Companies | Organizations: name, logo, description, country, business type, NIU and RCCM, `verified` | `organizations/{id}` |
| Jobs | Job board, employers, Cameroon jobs, saved jobs and alerts | `features/jobs` |
| Credentials | Courses, Test Center, certificates anyone can verify | `certificates/{code}`, `/verify/:code` |
| Country | Visitor country, country-first lists | `core/country` |

The gaps are mostly the **professional profile**, **joinable communities**,
**country on posts and people**, **public company pages**, and everything
from **service listings** on.

## Phases

### Phase 1: professional network

Goal: a Cameroonian professional has a reason to make a profile and come
back.

- [x] **1a Professional profile** (6 Dec 2026, staging; course certificates only, certifications later; `about` is the existing `bio`). Extend `communityProfiles/{uid}` with
      `headline`, `about`, `experience[]` (title, organization name or
      `organizationId`, place, start, end, description), `education[]`,
      `skills[]` (normalised names), `languages[]` (language, level),
      `portfolio[]` (title, link or image), `interests[]`, `openTo`
      (jobs, freelance, partnerships, mentoring). Zebron certificates appear
      automatically as **verified credentials** (from `certificates`). A
      profile completeness meter. Profile page and editor redesigned around
      these sections; public view for visitors (no contact details).
- [x] **1b Country on people and posts** (7 Dec 2026, staging; people via the directory (1c); posts carry `country`, the public feed has **Posts from** with your country first and **Every country**; `scripts/backfill-post-country.mjs` for older posts). `country` on profiles and posts
      (from the author's country). The feed and lists show the visitor's
      country first, then the rest (same rule as resources).
- [x] **1c People directory** (7 Dec 2026, staging; signed-in members only, a member can hide from it; the old /community/members redirects). /community/people: search by name, skill,
      city and country; filters "open to freelance work", "open to jobs".
      Suggestions: same city, same skills, same communities.
- [x] **1d Joinable communities** (12 Dec 2026, production RN-035; /community/communities, each community at /community/communities/{id} with Posts, About and Members; platform administrators create them, "Add them" seeds the six below). Communities people join (name,
      description, country, city, rules, moderators, public or approval),
      each with its own feed. Topics stay as labels inside a community.
      Seed: Cameroon Entrepreneurs, Cameroon Software Developers, Women in
      Technology Cameroon, Douala Business Network, Cameroon Job Seekers,
      African Freelancers.
- [x] **1d+ Member-made groups** (built 14 Dec 2026 on branch
      `claude/member-groups-dc02e6`, released in ZEB-PLT-RN-049). Owner's decisions:
      members create **Groups** (classmates, alumni, associations,
      churches, *njangi*, teams, study groups, trades), separate from the
      official Communities but stored with them (`communities`, `kind:
      "group"`) so posts, members, moderators, requests and reports work the
      same. **Public** (anyone sees posts; they may appear in For you) or
      **Private** (anyone finds it; only members see posts and members,
      enforced by the rules with the post scope `group:<id>`); no Hidden
      groups yet. Creators need a complete profile and must be 16 or older;
      3 groups each, 10 for verified members, custom limits in Admin →
      Groups. Live at once; Report this group hides after 3 reports (or one
      about a young person's safety); Admin → Groups closes or reopens.
      Join, Ask to join, an invite link (WhatsApp) and Invite connections.
      /community/groups; article `dev-rondconnect-groups`.
- [x] **1e Skill endorsements** (12 Dec 2026, production RN-035; + beside each skill on a profile, the count lists who; the member is notified). Members endorse a skill on someone's
      profile (one per person per skill, shown as a count and who).
      Written recommendations followed on 12 Dec 2026: a connection writes
      one (relationship and up to 1,000 characters), and it shows once the
      member accepts it (`recommendationAction`).
- [x] **1f Navigation** (12 Dec 2026: the phone bottom bar shows Back,
      Home, Network, Jobs, Messages, Me and ⋯ on RondConnect, job and company
      pages for signed-in members (`network-nav.ts`); since 14 Dec 2026
      Market is in the bar and Messages and Me are in ⋯; still to come: the
      Réseau name and the /cm Explorer card). Rename the public Community to the network
      (**Réseau** / **Network**); bottom bar on phones: Home (feed),
      Network, Jobs, Messages, Me. /cm Explorer: "Réseau professionnel"
      card.

Connections (two-way, accepted) were first left out of phase 1. Since 12 Dec
2026 they exist: **Connect** on profiles and People cards, invitations
accepted or ignored, My network at /community/network, through the
`connectionAction` callable (`connections/{pairId}`). Follows stay as they
are.

### Phase 2: company pages

- [x] **2a Public company page** (first part done 12 December 2026:
      logo, description, country, website, verified, open jobs, from the
      public copy `companyPages/{organizationId}`; still to come: city,
      business type, posts, people, followers) /companies/:slug, built from
      `organizations/{id}`: logo, description, country, city, business
      type, website, **business verified** (from `verified` plus NIU or
      RCCM), open jobs (jobs with `organizationId`), posts by the company,
      people who list it in their experience, followers.
- [x] **2b Follow companies; companies post** (as the organization, by its
      administrators) in the feed. (Done 13 December 2026: Follow and the
      follower count on the company page, `companyFollows` and
      `companyStats`; **Post as** the company in the composer for owners and
      administrators, `communityPosts.company`; the company page lists its
      last 10 posts. Still to come: notifying followers, a "companies you
      follow" list, and ranking followed companies first in the feed.)
- [x] **2c Company directory** (done 13 December 2026: /companies opens
      on the visitor's country, a **Country** menu with **Every country**
      (visitor's country first) and a name search, all in the browser from
      the one list query; jobs and the /cm chips link to company pages) /companies with country-first search; jobs
      link to the company page (today the /cm "companies hiring" chips
      search the job board).
- [x] **2d Claim a page.** Companies seen only as job employers can be
      claimed by applying as an organization. (Done 13 December 2026: **Is
      this your company? Claim its page** on a job whose employer has no
      page, and on **Company not found**; it opens /organizations/apply with
      `?name=` filled in. Still to come: linking the copied jobs to the new
      organization.)
- [x] **2e Companies post their own jobs** (built 14 December 2026, staging).
      Owner's decisions: owners and administrators (not managers) post from
      **Manage page** on the company page; jobs go straight onto the board
      and the company page, no review; Zebron admins can still edit any job
      (Admin → Jobs); free; at most 50 open jobs per organization. Written by
      the callable `companyJobAction` (`company-jobs.ts`, checks in
      `company-jobs-policy.ts`), so `firestore.rules` did not grow. Manage
      page also links Post as the company, Edit details and Change logo.
      Still to come: applying on Zebron, applicants, paid or featured jobs.

### Phase 3: freelance services marketplace

Its own application (domain `services`).

- [x] **3a Service listings.** Seller (profile, optionally a company),
      title, category and subcategory, description, country, city, remote
      or on site, starting price and currency (XAF first), delivery time,
      portfolio items, languages, status. Categories: software development,
      design, digital marketing, writing and translation, engineering and
      architecture, business services, education and tutoring, photo and
      video, construction trades.
- [ ] **3b Find services** with country-first search and filters; service
      page with **Contact** (opens Messages with the listing attached) and
      **Request this service** (a structured request: what, budget, date).
- [ ] **3c Seller tools.** My services, my requests (new, replied, agreed,
      done, declined), simple stats.
- [ ] **3d Packages** (basic, standard, premium) once listings are in use.

Payment in this phase happens off Zebron; the listing says so, with safety
advice.

Decided 13 December 2026 (owner): sellers in Cameroon may be **15 or older**
(elsewhere 18 or older until decided per country). Sellers aged 15 to 17:
remote services only (no on-site work or visits), contact only through Zebron
Messages (no phone or address shown), and buyers see a note that the seller
is under 18 (not the age). Proposed by Claude, not yet confirmed by the
owner: listings are public (indexed; contacting a seller needs sign-in);
Cameroon and XAF first, US sellers may list in USD.

### Phase 4: reviews and reputation

Now designed for the whole platform (courses, Market, services,
applications) in ZEB-PLT-ARC-006 (decided 23 December 2026; course reviews, its phase 1, are built).
The steps below are the original outline.

- [ ] **4a Reviews** only after a request marked done by both sides
      (stars plus text, one per request, reply by the seller). Shown on the
      listing and the profile.
- [ ] **4b Reputation summary:** completed requests, average rating,
      response time, member since, verifications.
- [ ] **4c Reports** extended to profiles, companies and listings, with
      the reasons: fake profile, fraudulent service, fake business,
      counterfeit product, payment scam, non-delivery, misrepresentation.
      Admin queue, suspension and ban, appeal.

### Phase 5: payments, commission and projects

- [ ] **5a Mobile Money** (MTN MoMo, Orange Money) and cards through a
      payment provider that covers Cameroon; held until the client accepts
      the delivery (escrow), then paid out less Zebron's commission.
- [ ] **5b Projects:** milestones, deliveries, acceptance, disputes
      (admin decides; refund or release).
- [ ] **5c Contracts** for larger projects.

Needs legal and tax advice (holding client money, invoices, VAT) before
building.

### Phase 6: products marketplace

Its own application (domain `products`). Starts as listings with contact
(like phase 3), country and city first: electronics, clothing, furniture,
vehicles, building materials, agricultural products, household equipment.
Each seller has a profile or company page, so buyers see who they deal
with. Orders, delivery and returns come only after listings show demand.

- [x] **6a Market** (built 14 December 2026, not yet deployed: /market,
      "Market" / "Marché"; in the main database and functions codebase for
      now, like Services, not its own application yet). A hub that connects
      buyers and sellers, with no payments, orders or delivery: a photo grid
      with the member's city first, category chips, word search, price,
      condition and delivery filters; item pages with **Is this still
      available?** (sent at once in Messages), **Message**, **Make an
      offer**, **Save**, **Share** (WhatsApp first, with a link preview),
      safety tips and **Report this item**; a quick sell form (5 photos of
      about 150 KB, shrunk in the browser), **My items** (Mark as sold,
      Pause, Renew, Delete), 30-day listings, 30 items per member (200 under
      a verified company page), selling as a company page. Decided by the
      owner: sellers **18 or older** everywhere; a prohibited items list
      sellers accept before their first item; automatic hiding after 3
      reports (or one about a young person's safety) and Admin → Market.
      Lists come from a 5-minute server copy (`/api/market`).
- [ ] **6b** Seller ratings, **Boost** (paid promotion, phase 7) and
      Mobile Money buyer protection (after phase 5's legal and tax review).

### Phase 7: premium and advertising

Featured profiles, featured listings and products, business plans (company
page extras, more job posts, analytics), paid job posts, recruitment
packages, sponsored posts (labelled).

## Trust and verification

| Participant | First (cheap) | Later |
| --- | --- | --- |
| Person | Email and phone verified | Identity document check through a provider |
| Freelancer | As a person, plus Zebron certificates as verified skills | Professional credentials checked by an admin |
| Business | Admin checks NIU or RCCM (organizations already have both fields) | Registry check |

Signals shown separately: identity verified, business verified,
credentials verified, reviews, completed transactions. Confirmed serious
fraud: suspension or ban after an investigation, with an appeal.

## Revenue

| When | Source |
| --- | --- |
| From phase 2 | Paid job posts for employers (free basic posts stay) |
| From phase 3 | Featured service listings; verified badge fee for sellers (optional) |
| From phase 5 | Commission on projects paid through Zebron |
| From phase 6 | Featured products |
| Phase 7 | Business plans, premium profiles, recruitment packages, sponsored posts |

## Measures

Weekly active members in Cameroon, profiles at least 80 % complete, posts
and replies per week, communities with weekly activity, service requests
sent and marked done, jobs applied to from Zebron.

## Open questions for the owner

1. Minimum age for a profile (students under 18?). For selling services:
   decided, 15 in Cameroon (phase 3).
2. Name of the network in French and English (**Réseau Zebron** /
   **Zebron Network**?).
3. Which communities to seed, and who moderates them at launch.
4. Whether profiles are visible to signed-out visitors and search engines
   (good for discovery; less private), or only to members.
5. Payment provider for phase 5.

## Not doing

- A copy of Facebook, LinkedIn, Fiverr or Jumia, or feature parity with
  them. The advantage is a strong Cameroon-focused professional and
  freelance community.
- Launching all phases at once.
- Holding client money before phase 5's legal and tax review.
