---
id: ZEB-GOV-POL-001
title: "Zebron Platform Governance and User Policy Framework"
application: Platform
type: Policy
version: 0.2
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-07
last_reviewed:
next_review:
classification: Internal
language: en
---

# Zebron Platform Governance and User Policy Framework

**Draft for the owner's review.** It decides how Zebron writes, publishes,
versions and enforces the rules people agree to. The user-facing policies it
lists are separate documents, each reviewed by a lawyer before publication
(Cameroon and the United States first) and published in English and French.

## 1. The governing principle

Every Zebron application follows the same fundamental standards of safety,
honesty, privacy and accountability. Each application adds only the rules its
purpose needs. RondConnect is the first application governed this way; the
marketplace, jobs, business pages and future applications plug into the same
policies, moderation and enforcement instead of inventing their own.

## 2. The ten principles

| # | Principle | Meaning |
| --- | --- | --- |
| 1 | Respect | Treat other people with dignity. |
| 2 | Authenticity | Do not impersonate people or organizations. |
| 3 | Safety | Do not threaten, harass, exploit or harm others. |
| 4 | Privacy | Respect other people's personal information. |
| 5 | Honesty | Do not deceive people or commit fraud. |
| 6 | Accountability | People are responsible for what they post and do. |
| 7 | Fairness | Do not manipulate engagement, reviews, rewards or transactions. |
| 8 | Intellectual property | Respect ownership of content and ideas. |
| 9 | Transparency | Label advertising, sponsored content and commercial relationships. |
| 10 | Compliance | Follow the law and Zebron's policies. |

## 3. A general-audience platform

Zebron, RondConnect included, is a general-audience, professionally friendly
platform. Across every Zebron application:

- **No sexually explicit or pornographic content**, and no sexual
  solicitation, whatever the audience or the person's age.
- **No sexual content involving minors in any form.** Zebron reports it to
  the authorities as the law requires and removes the account at once.
- **Allowed in context:** health, medical, sexual-health and educational
  information; news and documentary reporting; art without sexually explicit
  content. An application may narrow these allowances (Zebron Kids allows
  none) but may not widen them.

Reasons: it protects the brand, keeps moderation simple and consistent, and
makes partnerships with businesses, schools and professional bodies easier.

**Minimum age:** [to be set with the lawyer: no accounts under 13 anywhere
(United States COPPA); the age for Cameroon to be confirmed; consider 16 for
messaging strangers]. Zebron Kids needs no account and collects nothing from
children; it stays that way.

## 4. The policies

| # | Policy | Applies to | Accepted when | Document |
| --- | --- | --- | --- | --- |
| 1 | Platform Terms of Use | All of Zebron | Creating a Zebron account | ZEB-PLT-POL-001 (draft) |
| 2 | Privacy Policy | All of Zebron | Creating a Zebron account | ZEB-PLT-SEC-004 (draft) |
| 3 | RondConnect Community Standards | RondConnect | First use of RondConnect | ZEB-RCN-POL-001 (draft) |
| 4 | Trust, Safety and Moderation Procedure | Zebron staff, moderators | Internal; not accepted by members | ZEB-PLT-SOP-002 (draft) |
| 5 | Community Moderator Guidelines | People running a community | Creating or running a community | With network plan 1d |
| 6 | Business and Organization Policy | Company and business pages | Creating a business page | With network plan phase 2 |
| 7 | Marketplace and Commercial Activities Policy | Products and services, freelancing | First listing or service offer | With the marketplace |
| 8 | Creator and Rewards Program Terms | Rewards | Joining the program | When rewards are built |
| 9 | Advertising Policy | Sponsored content, ads | First advertisement | When advertising is built |
| 10 | Content and Intellectual Property Policy | All of Zebron | Part of the Terms of Use until it needs its own document | — |

A policy is written when its feature is built, not before: a policy for a
feature that does not exist goes stale before anyone reads it.

**Rewards, when written,** must cover eligibility, countries, minimum account
age, eligible content, genuine engagement, limits, payment methods, taxes,
fraud investigation, suspension, appeals and campaign end dates, and must say
plainly that reaching a follower or like count never guarantees payment unless
every campaign condition is met and the budget remains.

## 5. Accepting policies

- **At sign-up:** the Terms of Use and the Privacy Policy, plus confirmation of
  the minimum age. One checkbox, never pre-ticked. Wording: "I agree to the
  Zebron Terms of Use and Privacy Policy, and I confirm I meet the minimum
  age." Links open the policies.
- **At first use of an application or feature:** that application's or
  feature's policy (table above). People are not shown every policy at sign-up.
- **Members who already have an account** are asked at their next visit, with
  a short grace period [for example 14 days] before access waits on it.

### Versions and material changes

- Every policy has versions: `1.0`, `1.1`, `2.0`.
- A **material change** (new obligations, a new use of data, a new
  enforcement power, a change to fees or eligibility) raises the main number
  and asks everyone to accept again before using the service it governs.
- A **minor change** (wording, corrections, examples) raises the second number,
  is announced in the policy's change history and needs no new acceptance.
- The owner decides whether a change is material; the release notes record it.
- Every version is kept, so Zebron can show which text a person accepted and
  when.

### Records (design, to be built)

One acceptance system for all applications, not one per application:

| Firestore | Holds | Who writes |
| --- | --- | --- |
| `policies/{policyId}` | Name, applications it governs, current version, required version (the last material one) | Platform administrators |
| `policies/{policyId}/versions/{version}` | Text (English and French), effective date, material or minor, change summary | Platform administrators; never edited after it takes effect |
| `policyAcceptances/{uid}_{policyId}_{version}` | Person, policy, version, accepted at, application, language, how (sign-up, first use, renewal) | The server only; never changed or deleted while the account exists |

Each application lists the policies it requires. One shared check compares
them with the person's acceptances and, if one is missing or older than the
required version, shows "Accept to continue" before the application opens.

## 6. Moderation and enforcement

The same reporting, review and enforcement serve every application; the
procedure is ZEB-PLT-SOP-002.

| Level | Enforcement | Example |
| --- | --- | --- |
| 1 | Warning | First minor violation |
| 2 | Content restriction | Repeated spam |
| 3 | Temporary feature restriction (posting, messaging, selling) | Repeated harassment |
| 4 | Temporary suspension | Serious or repeated violations |
| 5 | Permanent termination | Severe fraud, exploitation, or repeated serious violations |

These are guidelines, not automatic punishments: severity, intent, harm,
repetition and evidence decide. Serious safety cases may be restricted at once
while they are investigated. Every enforcement decision is recorded with who
decided, why and under which policy version, and can be appealed.

**Network Exclusion Rule:** the admin rule that marks members as Separated
members (called Restricted Network before: they cannot find, contact or see
one another) is an administrative visibility
setting, not a penalty. It uses the same audit record.

## 7. Policy administration in the Control Center (to be built)

Platform administrators will be able to: publish a policy version and mark it
material or minor; see which applications require which policies; review
reports from every application; record warnings, restrictions and suspensions;
process appeals; suspend reward or selling privileges; and see a member's
violation and acceptance history.

## 8. Order of work

1. Owner reviews this framework and the three drafts (Terms of Use, Community
   Standards, Moderation Procedure); the lawyer reviews the Terms, the
   Community Standards and the Privacy Policy.
2. Build the policy versions, acceptance records and the "accept to continue"
   check; publish the approved texts at /terms, /privacy and
   /community/standards in English and French.
3. Extend reporting to profiles, comments, messages and communities, and add
   enforcement levels 3 to 5, the audit record and appeals.
4. Write each further policy with its feature (moderator guidelines with
   joinable communities; business policy with company pages; marketplace
   policy with the marketplace).

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-07 | Zebron owner and platform team (written with Claude) | First draft, from the owner's proposal |
| 0.2 | 2026-12-17 | Zebron platform team (written with Claude) | §6: Restricted Network is now called Separated members |
