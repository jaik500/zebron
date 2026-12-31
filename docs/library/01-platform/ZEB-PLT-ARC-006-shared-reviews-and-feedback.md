---
id: ZEB-PLT-ARC-006
title: "Platform: Shared reviews and feedback (design)"
application: Platform
type: Architecture
version: 0.4
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-23
last_reviewed: 2026-12-31
next_review:
classification: Internal
language: en
---

# Shared reviews and feedback: design

**The owner accepted the seven recommendations of section 14 on 23 December
2026 ("yes build reviews"). Phase 1 (courses) is built, and
phase 2 (Market sellers and services) is released ("Yes, build it" and "Release
both", 31 December 2026, ZEB-PLT-RN-162); sections 17 and 18 say what differs from this design. The later phases wait for the owner.** The owner
asked on 23 December 2026 that reviews be "expanded and used to review
products or sellers in market and services and elsewhere where we need to
track feedback from customers like rondconnect applications or courses/
speciffc cours e etc". The owner saw screen mockups of this design with it.

## 1. Purpose

One review system for all of Zebron, instead of one per application: one
form, one set of rules against abuse, one moderation page, one place for
trends. It replaces the outline of phase 4a and 4b, and the seller ratings of
6b, in `docs/PROFESSIONAL-NETWORK-PLAN.md`.

## 2. Scope

**In:** public reviews of courses, Market sellers, services and
organizations; private feedback on RondConnect and the other Zebron
applications; replies, reports, moderation, averages and trends; the existing
home page reviews.

**Out:** ratings of people in RondConnect or of member groups (they invite
harassment); reviews of buyers by sellers; employee reviews of employers;
photos in reviews; reviews of resources, jobs and articles (they have their
own reports); new emails.

**Audience:** the owner, for the decisions; developers, to build it.

## 3. Summary

- **Two kinds.** A **public review** (stars, optional tags and text) helps
  the next person choose. **Private feedback** reaches only the owner of the
  item and Zebron. The same form offers both.
- **Only people with a real link to the item can review it**, and the review
  says which link: "Finished the course", "Confirmed purchase", "Contacted
  the seller".
- **One review per person per item**, which they can edit or delete.
- **Published at once unless a check holds it**, then moderated on reports.
  The home page keeps its approval first.
- **Averages are stored on the item**, so lists cost no extra reads.
- **Every write goes through one Cloud Function.** This also takes the home
  page review checks out of the Firestore rules, which are nearly full.
- **First phase recommended: courses.** They have the best evidence and the
  lowest risk of fraud. Market sellers and services come second.

## 4. What exists today

| Area | Stored in | Ratings today | Reports today |
| --- | --- | --- | --- |
| Zebron as a whole | `siteReviews/{uid}` | Stars and text, one per person, approved first (Admin → Reviews) | None |
| Market items | `marketItems/{id}` (functions only) | None | `marketReports`; hidden on the third, or at once for a young person's safety |
| Market sellers | No record of their own: name and photo copied on each item; `serviceSellers/{uid}` holds age and accepted rules | None | Through the item |
| Services | `serviceListings/{id}` (functions only) | None | `serviceReports`, same rule |
| Courses | `courses/{id}`, `organizations/{org}/courses/{id}`; French twins are separate courses linked by `translationOf` | None. The `review` field on a course is the manager's publishing check, not a rating | None |
| RondConnect | `communityPosts`, `communities` | None; reactions on posts | `communityReports`, `groupReports` |
| Knowledge articles | `knowledgeArticles` | Likes (`knowledgeLikes`) | `knowledgeReports` |
| Zebron applications | A list in code (`features/apps/pages/public-apps.ts`) | None | Support tickets |
| Organizations | `companyPages/{id}`, `companyStats/{slug}` | None; follower count | None |

So nothing is duplicated: only the home page has ratings. Reports of items
stay as they are; this design adds reports **of reviews**.

## 5. What can be reviewed, by whom, on what evidence

| Item | Who may review | Evidence Zebron really has | Strength |
| --- | --- | --- | --- |
| **A course** | Learners with at least half the lessons done. Private feedback from the first lesson | `users/{uid}/courseProgress`, written only by `completeCourseLesson` | Strong |
| **A Market seller** (member or company) | A buyer the seller named when marking the item sold: "Confirmed purchase" | The seller's choice, made from people who wrote to them about the item (new) | Good |
| | Someone who wrote about an item and got an answer: "Contacted the seller" | A message carrying the item, and a message from the seller in the same conversation | Fair: shows contact, not a sale |
| **A service** | A client whose request both sides marked done: "Completed request" | Not yet: service requests (network plan 3b, 3c) are not built | Strong, later |
| | Until then, someone who wrote and got an answer: "Contacted the provider" | A conversation with messages from both. Service conversations do not carry the listing today; add it, as Market does | Fair |
| **An organization** | Customers whose appointment was marked completed | `status: completed` on the booking, set by staff. Most customers book without an account, so they review from their booking link | Good, later |
| **RondConnect** and **Zebron applications** | Signed-in members who used it | Posts, comments or groups; quiz results; course progress. For applications an organization uses (POS, Mailbox, Appointments): its managers and above | Enough for private feedback |
| **Zebron as a whole** | Any signed-in person, as today | An account | Weak, so approved first |

**Limits to say plainly.** Zebron takes no payment and sees no delivery, so
nobody can prove a Market sale. The labels state what is known and never say
"verified purchase". Two people working together can still create a
conversation; section 9 makes this harder, not impossible.

**Seller, not product.** A Market item is usually a single used object that
expires after 30 days and is deleted 90 days after it ends. Its rating would
disappear with it and help nobody. The review therefore belongs to the
**seller** and names the item bought; the item page shows the seller's stars
and latest reviews. Ratings of the product itself make sense for shops
selling the same new product many times, once the inventory catalogue
(ZEB-INV-ARC-001) gives products a lasting record.

**Bilingual courses.** The French and English copies share one rating, kept
under the original course. Each review keeps its language label.

**Organization courses** are visible to members only, and so are their
reviews and averages.

## 6. The review

- 1 to 5 stars (required), up to 3 tags for the kind of item, text of 0 or
  20 to 800 characters, and a separate **private note** (0 to 800).
- One per person per item (for Market: per seller; buying again updates it).
- Shown with first name and initial ("Paul D."), the evidence label, the
  month or date, and "Edited" when it was changed. No photo, no profile link.
- The author can edit or delete it at any time. An edit runs the checks
  again. A reply stays, marked "Replied before the review was edited".
- The average shows from **3 reviews**; before that, the item says "New
  seller" or "New", and the reviews themselves are readable.
- Sorting by rating uses a weighted average, so one 5-star review does not
  beat 40 reviews at 4.8.

**When people are asked** (in Zebron only, once per item, easily closed): the
course page after half the lessons and the course summary; the conversation's
**About this item** bar once the item is sold, which already reads the item;
a **Give feedback** entry in the applications' menus.

## 7. Replies and private feedback

- One public reply per review, 1 to 500 characters, editable: by the seller;
  for organizations, by managers and above; for Zebron's courses, by platform
  administrators. Replies pass the same checks as reviews.
- The reviewed side can **reply** and **report**. It can never edit, hide or
  delete a review, or see who left it beyond the public name. A named buyer
  is known to the seller anyway.
- Private feedback shows the text, item and date, but not the author. For a
  course with few learners this is not true anonymity, and the form says who
  can read it. Zebron can see the author, for abuse only.
- New reviews and replies create an ordinary in-app notification
  (`communityNotifications`). No email.

## 8. Moderation and reports

| | Home page | Everything else |
| --- | --- | --- |
| Before publishing | A platform administrator approves, as today | Automatic checks; published at once when they pass |
| Held for a person | Always | Phone number, email, link, insult or threat words, a seller under 18, more than 5 reviews by one person in a day, or a sudden burst on one item |
| Reports | — | Anyone signed in; reasons: insult or threat, private details, not a real customer, spam, other |

- **A low rating is never a reason** to hold, hide or reject. Reasons are
  chosen from a fixed list, and every decision is recorded with who and when.
- A report puts the review in the queue; it stays visible. Only a report of
  private details or of a young person's safety hides it at once. Reports
  from the reviewed side never hide anything. So nobody can bring three
  friends to remove a bad review.
- **Who decides:** platform administrators for everything public. For an
  organization's members-only courses, its managers may hide with a reason,
  and Zebron can see it.
- The administrator never rewrites a review. The only change allowed is to
  replace a phone number, email or link with "[removed by Zebron]".
- The author is told the reason and can edit and send again, or contact
  support. Target time as in ZEB-PLT-SOP-002: 24 hours for serious reports,
  72 hours for the rest.

## 9. Protection against fake and unfair reviews

| Risk | Protection |
| --- | --- |
| Reviewing yourself | Refused for the seller, for active members of the selling organization, and for a course's author |
| Fake accounts | Verified email or phone, an account at least 7 days old, evidence from section 5, 5 reviews a day |
| Friends inflating a seller | "Contacted" reviews need an answer from the seller, count half in the weighted order, and are labelled; bursts are held |
| The seller names only happy buyers | Someone not named can still review as "Contacted the seller" |
| Revenge by the seller | Sellers cannot rate buyers. Blocking someone after a deal does not remove their right to review |
| Pressure or payment for stars | Forbidden in the seller rules; reviews never earn Rewards points |
| A competitor's attack | Evidence, burst check, report reason "not a real customer" |
| Young sellers (15 to 17, Services) | Every text is read before it is published; stars count at once |

## 10. Data and functions

| Document | Content | Browser access |
| --- | --- | --- |
| `reviews/{type}_{itemKey}_{uid}` | Type, item, owner, `visibleTo` (null, or the organization for its private courses), stars, tags, text, language, evidence label, item title at the time, public name, status (`published`, `held`, `hidden`, `rejected`), reply, dates | Read: published ones; the author's own; platform administrators |
| `reviewStats/{type}_{itemKey}` | Sum and count, count per star, tag counts, monthly sums, the 3 latest reviews | Read one at a time |
| `reviewPrivate/{same id}` | Private note, evidence details, checks, decisions | None (functions) |
| `reviewReports/{reviewId}_{uid}` | Reason, details, status | None (functions) |
| `reviewSummaries/marketSellers` | Sum and count for every rated seller, in one document | None (web server) |
| `reviewSummaries/{yyyy-mm}` | Per type: count, sum, topics | None (web server) |

The person's user ID is in the review's document ID and fields. It is
already public on RondConnect profiles, but it lets a determined person link
"Paul D." to a profile. If the owner wants stronger separation, the ID can be
a server-made code, at the cost of one more read when saving.

**Functions** (`functions/src/reviews.ts`, pure checks in
`reviews-policy.ts` with unit tests):

- `reviewAction`: `save`, `delete`, `reply`, `report`, `myItems` (the owner's
  list with private feedback).
- `moderateReview`: platform administrators; publish, hide, reject, remove
  contact details, recount.

`save` checks the evidence and writes the review, the totals and the item's
copy in **one transaction**, adding the difference between old and new stars.
There is no second function run and the numbers cannot drift. **Recount**
repairs one item from its reviews if ever needed.

**Where lists get the stars:**

| List | Source | Extra reads |
| --- | --- | --- |
| Courses | `rating` (average, count) on the course and its twin | 0 |
| Services | `rating` on the listing | 0 |
| Market | The web server adds stars when it refreshes `/api/market` | 1 per 5-minute refresh, none per visitor |
| Companies | `rating` on `companyStats/{slug}`, read today for followers | 0 |

**Existing code that would erase a stored rating, to fix in the same phase:**

- `scripts/lib/seed-program.mjs` replaces the whole course document when a
  program is seeded again. It must carry `rating` over (phase 1).
- `companyFollowCount` replaces the whole `companyStats` document at every
  follow. It must merge (phase 2).
- The course rules check fields added or changed, not removed: a manager
  using the API directly could remove `rating` from their own course. The
  true totals are in `reviewStats`, so Recount restores it.

## 11. Rules size and cost

**Rules.** Measured on 23 December 2026: `firestore.deploy.rules` of 152,915
bytes compiled to **243,306 of the 256,000 allowed**, 12,694 left (an earlier
draft estimated 252,000). After phase 1: 151,758 bytes, **241,107 compiled,
14,893 left**. The ratio is about 1.59 compiled bytes per byte.

This design should leave the rules **smaller**: the block for `siteReviews`
is about 1,745 bytes and shrinks to a read rule once its writes go through
`reviewAction`. Three short read rules need about 470. The net effect is
about 1,300 bytes less text, or 2,100 compiled. Deploy order: functions, then
the website, then the rules. A page left open from before must be reloaded to
save a home page review.

**Use** (per event, estimated from the design):

| Event | Function runs | Reads | Writes |
| --- | --- | --- | --- |
| Seeing stars in any list | 0 | 0 | 0 |
| Scrolling to the reviews on an item page (loaded only then) | 0 | 1 | 0 |
| See all reviews | 0 | 10 per page | 0 |
| Writing or editing a review | 1 | about 8 | about 6 |
| Replying or reporting | 1 | about 3 | about 3 |

The review part of a page loads only when scrolled to (`@defer (on
viewport)`), so first load does not change. Indexes: `reviews` by type, item,
status and date; by owner and date; by status and date.

## 12. Trends in the dashboards

- **Management dashboard** (`/admin/insights`): reviews and average by type
  and month, the most frequent feedback topics by application, reviews held
  and time to decide. One summary document per month, read by the web server
  with the existing report.
- **Organization dashboards:** a data source `reviews.summary` with average,
  number, trend, waiting for a reply and lowest-rated courses. It is stored
  in `organizations/{org}/stats/reviews`, which existing rules already open
  to managers, so no new rule.
- **Zebron applications:** private feedback carries a topic (speed, hard to
  use, missing feature, error, other), so "RondConnect: 14 say photos are
  slow" shows without reading every comment.

## 13. Home page, languages, privacy

- **Home page reviews keep working unchanged**: same page, same approval, same
  collection, no copying of data. Admin → Reviews shows them as one filter of
  the shared page. An application's private feedback never appears on the home
  page; the form can offer "Zebron may quote this", off by default.
- **French and English:** every label, tag, reason and notification in both.
  Tags are stored as keys, so a French reader sees English reviewers' tags in
  French. Text stays in the language it was written, with a label.
  Translation is not in this design.
- **Deletion.** An author who deletes a review removes it, its private note
  and its stars. Today **Delete user** removes only the sign-in and the
  `users` document, and self-service deletion does not exist, so a deleted
  person's home page review would stay. Phase 1 adds removal of all their
  reviews to Delete user. A seller's totals are deleted with their account.
- **Keeping:** private feedback and closed reports 24 months; public reviews
  while the item and the account exist.
- **Documents to update when built:** the record of processing
  (ZEB-PLT-SEC-002), the privacy policy (ZEB-PLT-SEC-004), the terms
  (ZEB-PLT-POL-001: honest reviews, no payment for reviews) and the moderation
  SOP (ZEB-PLT-SOP-002).
- **For the lawyer:** the United States rule on consumer reviews and
  testimonials (16 CFR Part 465) bans fake reviews, undisclosed insider
  reviews and hiding negative ones. The rules in sections 8 and 9 are meant to
  respect it, including on the home page, where approval must not depend on
  the stars. Confirm this, and the position in Cameroon.

## 14. Phases and decisions

| Phase | Content | Why then |
| --- | --- | --- |
| **1. Courses** (recommended first) | The shared form, function, totals, checks, replies, reports and Admin → Reviews for all types; Zebron and organization courses; home page writes moved to the function; Delete user fix; seed fix | Best evidence, already recorded; low fraud risk; mostly Zebron's own content, so replies and moderation can be learned safely |
| **2. Market and services** | "Who bought it?" when marking sold; the listing on service conversations; stars on cards, seller and company pages; `companyFollowCount` fix | Highest value to buyers, but most exposed to fraud: better on a tested system |
| **3. RondConnect and applications** | Give feedback, topics, Management and organization dashboards | Needs volume to show trends |
| **4. Organizations and completed work** | Reviews after appointments; "Completed request" once service requests exist; product ratings with the inventory catalogue | Waits for those features |

**Decisions** (all accepted as recommended by the owner, 23 December 2026)

| # | Question | Decision |
| --- | --- | --- |
| 1 | Which area first? | Courses, then Market and services |
| 2 | Rate Market sellers, or each product? | The seller, naming the item; products later, with inventory |
| 3 | May people who only wrote to a seller review them? | Yes, when the seller answered, clearly labelled "Contacted the seller" |
| 4 | Publish at once, or approve every review? | At once when the checks pass; the home page stays approved first |
| 5 | RondConnect and application feedback: public or private? | Private, with totals for Zebron; public praise stays on the home page |
| 6 | From how many reviews does an average show? | 3 |
| 7 | How much of a course before a public review? | Half the lessons; private feedback from the first lesson |

## 15. Roles and responsibilities

| Role | Responsibility |
| --- | --- |
| Zebron owner | The decisions above; appeals |
| Platform administrators | The queue, reports, replies on Zebron's courses |
| Organization managers and above | Replies; their members-only courses |
| Developers | Build by phase, with tests, articles and manuals |

## 16. Related documents

- `docs/PROFESSIONAL-NETWORK-PLAN.md`, phases 3, 4 and 6
- ZEB-PLT-SOP-002 Trust, safety and moderation
- ZEB-PLT-SEC-002 and ZEB-PLT-SEC-004, record of processing and privacy policy
- ZEB-INV-ARC-001 Zebron Assets & Inventory
- ZEB-PLT-UM-002 §10, home page reviews

## 17. Phase 1 as built

- **Differences.** The three latest reviews are not copied into
  `reviewStats`: scrolling to the reviews costs 1 read for the totals and up to
  3 for the reviews (0 when a course has none), not 1. Monthly sums and
  `reviewSummaries` come with the dashboards (phase 3). `myItems` is called
  `inbox`; `mine` returns a person's own note.
- **Course page:** reviews below the lessons; **Course summary:** the form. Stars
  on cards, program lists and the course heading.
- **Organizations:** Manage courses → Reviews and feedback. They may hide and
  publish again on their own courses, never what Zebron holds or hid.
- **Home page:** same page and approval; writes go through the functions.
- **Fixed on the way:** Delete user removes the person's reviews, notes and
  reports; three seed scripts keep a course's stars; Duplicate no longer copies
  the link to the other language.
- **Not built:** automatic deletion of private feedback after 24 months
  (section 13); a review of the ZEB-PLT-SEC-004, POL-001 and SOP-002 texts, which
  are with the lawyer or the owner.

## 18. Phase 2 as built

- **What is reviewed.** `market-seller`: the member (`m-{uid}`) or the company
  (`c-{organizationId}`), not the item. `service`: the listing.
- **Proof.** `purchase`: the seller chose the buyer in **Who bought it?**, among the
  people who wrote about the item (`marketSales/{itemId}`, private, 90 days).
  `contacted`: a message that carries the item or service, answered by the seller.
  Labels say **Confirmed purchase** and **Contacted the seller**, never "verified".
- **Stars.** On the service; for sellers in one document,
  `reviewSummaries/marketSellers`, which `/api/market` reads once per refresh; for a
  company also in `companyStats/{slug}`. Beyond some 10,000 rated sellers that
  document must be split (1 MiB).
- **Sellers under 18.** The stars count at once; a person reads every text first.
- **Replies.** The seller on the shop or service; a company's managers and above also
  on Reviews and feedback. They cannot hide a review.
- **Differences.** No private note for sellers and services. "Contacted" reviews
  count as much as purchases in the average. A buyer can be named once per item, and
  only if they wrote in Messages. Messages about a service sent before this change
  carry no service, so they do not count.
- **No change** to the security rules or the indexes.
- **Not built:** phases 3 (applications, private feedback) and 4 (organizations after
  an appointment); sorting by stars; photos; reviews of buyers.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Zebron platform team (written with Claude) | First draft, for the owner's decisions |
| 0.2 | 2026-12-23 | Zebron platform team (written with Claude) | Decisions accepted by the owner; rules size measured; §17 phase 1 as built |
| 0.3 | 2026-12-31 | Zebron platform team (written with Claude) | Phase 2 (Market sellers and services) built, on staging; §18 |
| 0.4 | 2026-12-31 | Zebron platform team (written with Claude) | Phase 2 released (ZEB-PLT-RN-162) |
