---
id: ZEB-GOV-STD-001
title: Zebron Documentation Governance Standard
application: Platform
type: Standard
version: 1.6
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2027-01-01
created: 2026-12-05
last_reviewed: 2026-12-05
next_review: 2027-12-05
classification: Internal
language: en
---

# Zebron Documentation Governance Standard

## 1. Purpose

Zebron is becoming a platform of business applications (POS, Appointments and
more) used by organizations that depend on it every day. This standard makes
documentation part of building and running Zebron, not something written
afterwards. It says which documents exist, where they live, how they are
written, who may read them, and how they are kept current.

## 2. Scope

Every document about Zebron: the platform, every application, business
operations, and this governance itself. It applies to everyone who changes
Zebron, people and AI assistants alike.

## 3. Two kinds of documentation

| | Knowledge articles | Formal documents |
| --- | --- | --- |
| What | Short answers: how-tos, FAQs, quick fixes, references | Complete documents: manuals, SOPs, architecture, troubleshooting handbooks, strategy |
| Where | `src/app/features/admin/pages/knowledge/guide-import/guide-articles.ts`, published in the Knowledge Center | `docs/library/`, one Markdown file per document and language |
| Used by | The Knowledge Center and the help assistant (Ask for help) | People reading, training and approving; summarised into articles |
| Changes | With every change to the platform (see `CLAUDE.md`) | When their subject changes, and at each review date |

A formal document never replaces the articles: when a document changes what
people see or do, the matching articles change too, so the help assistant
answers correctly.

## 4. Categories and audiences

| Category | Explains | Examples | Usual classification |
| --- | --- | --- | --- |
| Strategic | Direction and decisions | Strategy, roadmap, architecture decisions | Internal |
| Technical | How Zebron is built and maintained | Architecture, data model, APIs, environments | Internal |
| Operational | How work is done | SOPs, release management, onboarding | Internal |
| Training | How people use Zebron | User, owner and cashier manuals, workbooks. Every change writes or corrects the training guide for the people it affects, together with its knowledge article (`CLAUDE.md`) | Public |
| Support | How to find and fix problems | Troubleshooting handbooks, error catalogue | Internal (user-facing parts Public) |

**External readers:** business owners, cashiers, employees, customers,
implementation partners. **Internal readers:** developers, system
administrators, Zebron support, product managers, platform administrators.

## 5. Classification

| Classification | Who may read | Knowledge Center audience | Never contains |
| --- | --- | --- | --- |
| Public | Anyone, including customers | `all` or `user` (`admin` for owner and manager material) | Architecture, security measures, internal procedures, names of internal systems beyond what users see |
| Internal | Zebron team | `support` or `developer` | Secrets, keys, passwords, personal data |
| Confidential | Named people only | Not published in the Knowledge Center | Secrets and keys themselves (those stay in Secret Manager) |

Secrets, tokens, passwords and personal data are never written in any
document, at any classification. Refer to them by name ("the secret
`STRIPE_SECRET_KEY`"), never by value.

## 6. Where documents live

```
docs/library/
├── REGISTER.md                    every document, its status and review date
├── 00-governance/                 this standard and the templates
├── 01-platform/                   strategy, architecture, multi-tenancy, identity,
│                                  security, billing, administration, environments
├── 02-applications/
│   ├── pos/                       product, technical, manuals, training, SOPs,
│   ├── appointments/              troubleshooting (one folder per application)
│   ├── assets-inventory/
│   ├── educore/
│   └── <application>/
└── 03-business-operations/        onboarding, support, sales, subscriptions,
    │                              vendors, business continuity
    ├── partnerships/              agreement and outreach templates (AGR, COM)
    └── training/                  training kit for Zebron employees (TM)
```

Existing documents outside the library (`docs/ZEBRON-CONTEXT.md`,
`docs/ENVIRONMENTS.md`, `docs/CAMEROON-PLATFORM-PLAN.md`,
`docs/SCALING-AND-SECURITY-RUNBOOK.md`) stay where they are and are listed in
the register; they move into the library when they are next rewritten in the
standard format.

## 7. Document IDs

`ZEB-<AREA>-<TYPE>-<NNN>`, for example `ZEB-POS-UM-001`.

| Area | | Type | |
| --- | --- | --- | --- |
| GOV | Governance | STD | Standard |
| PLT | Platform | TPL | Template |
| POS | Zebron POS | STR | Strategy or roadmap |
| APT | Appointments | PRD | Product requirements or overview |
| OPS | Business operations | FS | Functional specification |
| RCN | RondConnect | POL | Policy (terms, standards, rules people accept) |
| INV | Zebron Assets & Inventory | ARC | Architecture |
| EDU | Zebron EduCore | DB | Data model |
| | | API | API and integration reference |
| | | SEC | Security |
| | | ENV | Deployment and environments |
| | | SOP | Standard operating procedure |
| | | UM | User manual (owner, administrator, cashier…) |
| | | TM | Training workbook |
| | | FAQ | Frequently asked questions |
| | | TS | Troubleshooting handbook |
| | | ERR | Error catalogue |
| | | RN | Release notes |
| | | AGR | Agreement template for outside parties: contracts, releases, consent forms, and the letters, proposals and questionnaires that go with them (always reviewed by a lawyer before approval) |
| | | COM | External communication template: company profile, outreach proposal, invitation letter, follow-up email |

New applications get a new area code here first. IDs are never reused, even
after a document is archived.

## 8. File names, metadata and languages

- File: `<ID>-<short-name>.md` for English, `<ID>-<short-name>.fr.md` for
  French. Both language versions share the ID and version number.
- Every document starts with the metadata block of its template (`id`,
  `title`, `application`, `type`, `version`, `status`, `owner`, `approved_by`,
  `approved_on`, `created`, `last_reviewed`, `next_review`, `classification`,
  `language`) and ends with its revision history.
- **Languages:** Public documents for Cameroon (user, owner, cashier and
  training material) are written in **French and English**. Internal
  documents are written in **English** only, except the training kit for Zebron
  employees (`03-business-operations/training/`), which is in both languages.
- Dates are written `YYYY-MM-DD` in metadata and "5 December 2026" in text.

## 9. Writing rules

- Write for the reader of the classification: what to click and what happens
  for users; files, collections, functions and rules for developers.
- State how things work now. History goes in the revision history, except a
  dated note people still need (for example a fix that old data may show).
- Use the exact words people see: page names, buttons, messages, error IDs.
- Say what is not done yet or has a limit, so nobody promises it.
- Every procedure says who does it, what they need, what should happen, and
  what to do when it does not (section 10).
- Pictures: manuals, training guides and knowledge articles show the main steps
  with screenshots, in the language of the text, under
  `public/images/guide/<area>/`. The text must be complete without them, and
  they are retaken when the page changes.
- Screenshots: only of fictional data (staging demo organizations), never of
  real organizations or people.

## 10. SOPs are steps, not descriptions

Each step of an SOP gives:

| Field | Meaning |
| --- | --- |
| Step | One action, in the order it is done |
| Role | Who does it (for example Cashier, Store manager, Platform administrator) |
| Permission | The role or access it needs in Zebron |
| Expected result | What the system shows when it worked |
| Exceptions | What can go wrong and what to do |
| Escalation | Who to call, and when |

Template: `ZEB-GOV-TPL-002`.

## 11. Errors and troubleshooting

- Every significant error a person can meet gets an **error ID**:
  `Z<APP>-<AREA>-<NNN>`, for example `ZPOS-SYNC-001` (POS, synchronization).
  Application codes: `ZPLT` platform, `ZPOS` POS, `ZAPT` Appointments.
- The ID appears **in the message the application shows** (for example
  "Sales not sent yet (ZPOS-SYNC-001)"), so a person, support and the help
  assistant can find the exact entry.
- Each error has an entry in its application's error catalogue
  (`ZEB-<AREA>-ERR-001`) with: error ID, application, severity (Critical,
  High, Medium, Low), symptom, possible causes, diagnostic steps,
  resolution, escalation. Template: `ZEB-GOV-TPL-004`.
- Severity: **Critical** = money, sales or data at risk, or many
  organizations stopped; **High** = one organization cannot do its main
  work; **Medium** = a feature fails with a workaround; **Low** = cosmetic or
  rare.
- Errors that can lose offline sales or payments are always Critical or High
  and must be documented before the feature ships.

## 12. Life cycle and approval

```
Draft  →  Approved  →  (changes: new version, Draft again until approved)  →  Archived
```

- **Draft:** being written or changed. May be shared internally.
- **Approved:** checked and accepted by the approver; `approved_by` and
  `approved_on` are filled in. Only Approved documents are given to customers
  or used for training.
- **Archived:** no longer valid; kept for history with the date and the
  document that replaces it.
- **Approver:** the Zebron owner, or a person they name for an area.
- **Versions:** `1.0`, `1.1` for corrections and small additions, `2.0` when
  the content changes substantially. Git keeps every earlier version.
- **Reviews:** every Approved document is reviewed by its `next_review` date:
  6 months for SOPs, manuals and troubleshooting; 12 months for strategy,
  architecture and standards. A review either confirms it (new
  `last_reviewed`) or starts a new version.

## 13. Documentation is part of every change

A change is not delivered until its documentation is.

| Change | Documentation to update |
| --- | --- |
| New feature | Functional documentation, the user manual, knowledge articles |
| Database change | The data model document (and `docs/ZEBRON-CONTEXT.md` §6) |
| API or Cloud Function change | The API reference (and `docs/ZEBRON-CONTEXT.md` §7) |
| Permission or rules change | The security document and the affected manuals |
| New user workflow | The user manual and the training workbook |
| New or changed procedure | The SOP |
| Bug fix | The troubleshooting guide or error catalogue, when people may meet it |
| New error message | An error ID and its catalogue entry |
| Release to production | Release notes |
| Every change | The knowledge articles (`CLAUDE.md`) |

The library is filled **as it is needed**, not all at once: a document is
written before the moment someone depends on it (the cashier manual before
the first shop goes live, the incident SOP before the first paying customer).
An outdated document is worse than none, so a document nobody maintains is
archived.

## 14. Knowledge Center integration (planned)

Today the Knowledge Center publishes articles only. The plan is to import
formal documents into it the same way (from `docs/library/`), with their
application, category, version, status, owner, review date and language,
access by classification, and PDF download. Until then, formal documents are
read in the repository and summarised into articles.

## 15. Related documents

- `ZEB-GOV-TPL-001` to `ZEB-GOV-TPL-005`: templates
- `docs/library/REGISTER.md`: the document register
- `CLAUDE.md`: the knowledge article rule for every change
- `docs/ENVIRONMENTS.md`: environments and releases

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-05 | Zebron platform team | First version, approved by the Zebron owner |
| 1.1 | 2026-12-07 | Zebron platform team | Section 7: document types AGR (agreement templates) and COM (external communication templates), for the Partnerships library in `03-business-operations/partnerships/` |
| 1.2 | 2026-12-22 | Zebron platform team (written with Claude) | Section 7: area code INV (Zebron Assets & Inventory), error IDs `ZINV-...`; section 6: folder `02-applications/assets-inventory/`. Approved by the Zebron owner on 1 January 2027 |
| 1.3 | 2026-12-23 | Zebron platform team (written with Claude) | Sections 6 and 8: folder `03-business-operations/training/`, and the internal staff training kit in French and English. Approved by the Zebron owner on 23 December 2026 with ZEB-OPS-TM-001 to 005 |
| 1.4 | 2026-12-23 | Zebron platform team (written with Claude) | Every change also writes or corrects the training guide for the people it affects (the owner's instruction of 23 December 2026) |
| 1.5 | 2026-12-24 | Zebron platform team (written with Claude) | §9: pictures of the main steps in manuals, training guides and articles. Approved by the Zebron owner on 1 January 2027 |
| 1.6 | 2026-12-26 | Zebron platform team (written with Claude) | Section 7: area code EDU (Zebron EduCore); section 6: folder `02-applications/educore/`. Approved by the Zebron owner on 1 January 2027 |
