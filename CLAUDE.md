# Zebron: instructions for AI assistants

> **RULE: Whenever anything in the Zebron platform is created or changed, the Knowledge Center articles must be created or updated in the same piece of work.** No change is finished until its knowledge articles are.
> **The training guide is written at the same time, for everyone the change affects: employees, customers, administrators, or all of them** (see "Every change updates the training guides").
> This applies to every change, however small, by any person or AI assistant.
> How to do it is below.

**Firestore rules:** edit `firestore.rules` (never `firestore.deploy.rules`,
which is generated), then run `npm run rules:build` and commit both files.
Keep new rules short. The binding limit is Firebase's **compiled** size,
256,000 bytes, which is far smaller than the text limit: about 1.65 bytes
compiled per byte of `firestore.deploy.rules`. Over it, deploys fail with
"Total size of compiled executables must be smaller than 256000 bytes" (the
CLI then shows a misleading 409 "Release ... already exists"; run with
`--debug` to see the real error). Measured 7 December 2026 (ZEB-PLT-ARC-002):
about 233,000 bytes compiled, so roughly 23,000 bytes of room. A helper call
compiles small (about 80 bytes, against 280 for the same three checks
written out), so use the shared `isText(value, min, max)` and
`isShortList(value, max)` rather than writing length checks out; in a
function, name `request.resource.data` / `resource.data` once with `let`
(lets are evaluated lazily). Where a helper is declared makes no difference.
Prefer one `allow read` / `allow create, update` statement over several, and
put complex validation in a Cloud Function. Mind the second limit: one
request may evaluate at most 1,000 expressions; the rules tests (no role
claims, so the slowest path) catch it, and organization dashboards are close
to it. The text size is checked by `tests/unit/firestore-rules-build.test.ts`.

**Read `docs/ZEBRON-CONTEXT.md` first.** It explains what Zebron is, the
stack, repository layout, applications, roles, data model, functions,
conventions, how to build and deploy, how we work together, and the open
issues. When a change makes anything in it wrong, update it in the same
change.

**Resources directory (/resources):** before adding any resource listing,
read `docs/RESOURCES-REGISTRY.md` (refresh it first with
`node scripts/export-resources-registry.mjs`) and search it for the
provider's name, website and phone; also check its **Checked and left out**
list. Add listings as a new batch script `scripts/seed-resources-<area>-<n>.mjs`
that calls `seedResources()` from `scripts/lib/seed-resources.mjs`; the engine
refuses listings whose name or website already exists. Verify every detail on
an official page (provider or government), give `sourceUrl`, and record
dropped candidates in `scripts/resources-left-out.json`. After loading, run
the export again so the registry stays current.

**Formal documents (docs/library):** manuals, SOPs, architecture, error
catalogues and release notes follow
`docs/library/00-governance/ZEB-GOV-STD-001-documentation-governance.md`:
IDs `ZEB-<AREA>-<TYPE>-<NNN>`, the templates in
`docs/library/00-governance/templates/`, metadata and revision history, and an
entry in `docs/library/REGISTER.md`. When a change makes a formal document
wrong, update it in the same change (table in §13 of the standard). New error
messages people can meet get an error ID (`ZPOS-SYNC-001` style) shown in the
message and an entry in the application's error catalogue. Never put
internals in Public documents, and never secrets in any document.

**Keep the manuals and SOPs current with every change.** In the same change,
update the document for the area touched, add a revision-history line and bump
its version (an Approved document goes back to the owner for approval):

| Change touches | Update |
| --- | --- |
| Organization owner/admin/manager features (Administration, roles, branding, Contract & Billing, banners, dashboards, mailbox, learning admin, moderation, audit log) | `ZEB-PLT-UM-001` (en and fr) |
| Platform admin tools (`/admin/...`, Control Center, backups, usage, reviews, jobs admin) | `ZEB-PLT-UM-002` |
| Member features (search, profile, jobs, courses, Test Center, My documents, community, blog, notifications, the app, support, behavior on phones) | `ZEB-PLT-UM-003` (en and fr) |
| Zebron POS | `ZEB-POS-UM-001` (en and fr) |
| Organization application, review, provisioning or onboarding | `ZEB-OPS-SOP-001` |
| Monitoring, rollback, backups and restore, outside services, security events | `ZEB-OPS-SOP-002` |
| Release or deploy process | `ZEB-PLT-SOP-001` |
| Every move of `production` | A new release note `ZEB-PLT-RN-NNN` |

## Every skipped check goes on the open checks list

The owner's rule (2 January 2027): a change that skips or postpones a check
only a person can do (lawyer, accountant, teacher or specialist, French
speaker, test on real equipment or by a real person, owner's approval) adds a
line to `docs/library/03-business-operations/ZEB-OPS-STR-003-open-checks-list.md`
in the same change. So does a feature postponed on purpose, with the condition
that starts it again.

1. Search the list first: update the existing line instead of adding a second.
   A new line takes the next number; numbers are never used again. Correct the
   count at the top.
2. Never mark a check as done without the owner saying so or a record of it.
   Then move it to the section **Done**, with the date and the source.
3. The repository is public: no quiz questions or answers, personal data,
   names of people outside, or secrets.
4. Name the lines added or closed in the final message.

## Every change updates the knowledge articles

The help assistant (Ask for help) answers from the Knowledge Center, and the
Knowledge Center's platform articles come from one file:

    src/app/features/admin/pages/knowledge/guide-import/guide-articles.ts

So **every change to the platform also updates that file, in the same piece
of work**: new features, changed behaviour, new or renamed pages, settings,
roles, rules, Cloud Functions, scripts, error messages and fixes. A change is
not finished until its article is.

### How

1. Find the articles the change affects (search the file for the feature,
   page, setting or file name). Update every one that is now wrong or
   incomplete, including FAQs and troubleshooting articles.
2. If nothing covers it, add an article. Fields:
   - `slug`: unique, kebab-case; developer articles start with `dev-`.
   - `title`, `summary` (one sentence; keep it in step with the content).
   - `applicationKey`: `platform`, `community` or `test-center`.
   - `contentType`: `guide`, `how-to`, `faq`, `reference`, `troubleshooting`,
     `documentation` or `learning`.
   - `category`: reuse an existing one (Getting Started, Courses, Test Center,
     Community, Roles & Access, Security, Support, Troubleshooting,
     Platform Administration, Developer Reference, ...).
   - `audience`: who may read it, and who the assistant may answer with it.
     `user` (members and staff), `admin` (managers and above), `support`
     (Zebron platform administrators), `developer` (people maintaining
     Zebron), `all`. Never put developer or security internals in a `user`
     or `all` article.
   - `tags`: words people will search or ask with.
   - `content`: Knowledge Center light markdown (# headings, lists, tables,
     **bold**, `code`, > notes). Write for the audience: what to click and
     what happens for users; files, collections, functions and rules for
     developers.
3. Bump `GUIDE_EDITION` by one and update the "updated" date in the comment
   at the top of the file.
4. Check the file still compiles (`ng build`, or at least no TypeScript errors).
5. In the final message, list the articles added or changed and remind the
   user to publish them: **Admin → Knowledge Center → Import guide**
   (/admin/knowledge/import-guide) → **Import**. The assistant picks up
   published articles within about 5 minutes.

### What to write

- State how things work now, not the history of the change. Add a dated note
  only when it helps (for example a fix people may still meet on old data).
- Say what a person sees and does: page names, buttons, error messages word
  for word, so the assistant can match questions to them.
- Say when something is not done yet or has a limit, so the assistant does
  not promise it.
- Keep secrets, keys and personal data out of articles.

## Pictures in articles, manuals and training guides

The owner's rule (24 December 2026): show the process with pictures, not only
words. When a change is tested on staging, take the pictures at the same time
and put them in its knowledge article, its manual and its training guide.

1. **What:** the steps where someone has to find or recognize something (a
   menu, a form, a result, a message). One to four per article or chapter, not
   every click.
2. **Where from:** staging demo organizations only (Douala Supermarket). Never
   a real organization or person, an email address, a password or a secret.
3. **How:** phone size (375 px wide), cropped to the part that matters, without
   the staging label. English pictures in English texts, French in French.
4. **Files:** `public/images/guide/<area>/<name>.en.png` and `.fr.png`, under
   150 KB each. In a text, on a line of its own:
   `![What the picture shows](/images/guide/<area>/<name>.en.png)`. Manuals and
   training documents use the same path from the site.
5. **The words still work alone:** the help assistant and screen readers do not
   see pictures. Never put a step only in a picture.
6. **When a page changes,** retake its pictures in the same change: search for
   the file name to find every text that uses it.

## Every change updates the training guides

The owner's rule (23 December 2026): while writing the knowledge article,
write the training guide too. The article answers a question; the training
guide teaches someone to do the work.

1. Decide who is affected, and say so in the final message:

| Who | Where the training guide goes |
| --- | --- |
| Zebron employees (support, trainers, administrators of the platform) | The staff kit in `docs/library/03-business-operations/training/` (en and fr): the feature's row in TM-001 (✔ released, **S** staging only), its module in TM-003 and, when support will get questions, TM-005 |
| Customers and members | An article in `guide-articles.ts`: `slug` starting with `training-`, `contentType: "learning"`, `audience: ["user"]` |
| Organization owners, administrators and managers | The same, with `audience: ["admin"]`. When their own staff do the work (cashiers, storekeepers), write a separate one for the staff |
| Everyone | One guide per group above; do not mix an administrator's steps into a member's guide |

2. A training guide has: who it is for and what they will be able to do; what
   they need first; the steps in order, with the exact page and button names;
   one practice exercise (on staging for employees, harmless on real data for
   others); common mistakes; and 3 to 5 questions with answers to check
   themselves. Keep it to 10 to 20 minutes.
   It must be possible to train someone on one feature or one whole process
   from start to finish with it, without looking elsewhere. When the feature
   is part of a longer process (hiring: post a job → review applications →
   interview → offer letter → create the employee → onboarding), write or
   update the **process guide** too: `training-process-...`, saying at each
   step who does it (candidate, manager, owner, support), on which page, what
   the others then see, and how to know the process is complete. Its exercise
   runs the whole process once.
3. A small change (a button moved, a new label) needs no new guide: correct
   the guides that mention it. If none does, say so.
4. Mark what is on staging only, and never teach what is not built. The same
   limits as for articles apply: no internals, secrets or personal data in a
   guide for customers.
