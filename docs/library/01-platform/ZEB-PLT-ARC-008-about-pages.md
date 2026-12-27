---
id: ZEB-PLT-ARC-008
title: "About pages for schools and organizations (plan)"
application: Platform
type: Architecture
version: 0.4
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-27
last_reviewed: 2026-12-27
next_review:
classification: Internal
language: en
---

# About pages for schools and organizations (plan)

**Status:** the owner accepted the seven decisions in section 10 on 27 December 2026. **Phase 1 is on zebron.org** for all organizations since 27 December 2026 (ZEB-PLT-RN-149). What differs from the first plan is in section 14.

## 1. The goal

A school presents itself in Zebron: its mission, motto, anthem, team and rules, in tabs and sections it can change and add to without help. Any other organization can do the same.

**It succeeds when:**

- a head fills in the first version in 30 minutes, on a phone;
- everyone sees only what is meant for them;
- the school can show which rules applied on a given day.

## 2. What exists today

| Today | What is missing |
| --- | --- |
| **Company page** (`/companies/...`): logo, website, one description, posts, jobs | No sections. The description can be changed only through Zebron support |
| **Knowledge Center:** articles with headings, lists and tables, with versions, for the organization's people | No ready-made structure, no order as on a page, nothing public |
| **EduCore, Settings:** name, town, years, subjects, and who has which role | A role in the application is not a public description of a person's work |
| **Employees** (hiring and onboarding) | Private records: they must never feed a public page by themselves |

## 3. What people see

The page is called **About our school**, or **About us** for other organizations. It opens from the dashboard, and from EduCore for a school.

| Tab | Ready-made sections |
| --- | --- |
| **Who we are** | Mission, vision, motto, values, goals, history, anthem, photos of the school |
| **Our team** | Teachers and staff, by department: name, photo, job title, responsibilities, subjects |
| **Rules** | Code of conduct, school rules, uniform, attendance and lateness, discipline, use of phones |
| **Practical** | Contacts, opening hours, school calendar, admissions, documents to download |
| **The school's own tabs** | Whatever the school adds |

- Empty sections and tabs do not show.
- The template fits the kind of organization: a school gets the list above; a shop or a clinic starts without anthem, uniform and pupils' rules.
- A long page has a list of its sections at the top. On a phone the tabs scroll sideways.
- **Print** makes a clean copy of one tab, for example the rules to sign or to put on the wall.

## 4. Writing it

1. Press **Edit**. The template shows its sections, each with a short hint and an example.
2. Choose a section and write. French, English or both: with one language, everybody sees that one.
3. Choose who sees it (section 5).
4. **Save** keeps a draft that only editors see. **Preview** shows the page as the public or as staff would see it.
5. **Publish** puts it on the page.

**Kinds of section**

| Kind | For |
| --- | --- |
| Text | Headings, lists, bold, links and tables, written as in the Knowledge Center |
| List of points | Values, goals, numbered rules |
| Photos | One picture or a gallery: buildings, classrooms, events, sports (section 7) |
| People | The team, each with a photo |
| Anthem or poem | Lines and verses kept as written; a recording from phase 3 |
| Files | Admission form, calendar, uniform list (phase 3) |

**The school's own tabs and sections:** add, name, move up or down, hide, delete. A deleted section can be brought back for 30 days.

**Limits:** 12 tabs, 20 sections a tab, 20,000 letters a section, 200 people in the team, 20 photos a section and 200 photos in all.

## 5. Who may do what

| Person | May |
| --- | --- |
| Owner and administrators of the organization | Everything |
| A person they name as **editor of the page**, for example the head | Write and publish; not name other editors |
| Other staff | Read what is for staff |
| Visitors | Read what is public |

A head in EduCore is not always an administrator of the organization, so the owner names them once as editor.

**Who sees a section:** **Public**, **Our staff** or **Editors only**. A new section starts as **Our staff**: nothing becomes public by accident. **Parents and pupils** is added when they have accounts.

## 6. People's names and photos

- The team starts as **Our staff**.
- A person is shown publicly only after the school confirms that this person agreed. Zebron keeps who confirmed and when. A person who has an account can take themselves off the public page.
- A public entry never shows a private telephone number, a home address, a date of birth or a salary.
- **No pupil's name on this page**, also no list of prefects. **No photo in which a pupil can be recognized**, until the lawyer has answered on children's data. After that, only with the written agreement of a parent.
- Somebody who leaves the school is taken off with one press.
- The record of processing (ZEB-PLT-SEC-002) gets a line before the first real school uses the page.

## 7. Photos

**Adding one:** press **Add a photo**, in any section, for a person of the team, or in a gallery. On a phone, choose **Take a photo** (the camera opens) or **Choose from the phone**. On a computer, choose a file; several at once for a gallery.

1. Look at the photo, turn it or cut it, or take it again.
2. Write a short text that says what it shows. It appears under the photo, and people who cannot see hear it.
3. For a photo with people in it, tick **The people in this photo agree**. Without it, the photo stays for staff only.
4. Save. Photos can be put in another order, replaced and deleted.

**Good to know**

- A photo has the visibility of its section: public, staff or editors only. A staff photo cannot be opened by somebody outside, even with its address.
- The phone makes the photo smaller before it is sent (about 300 KB), so it costs little data.
- The place where the photo was taken and the kind of phone are removed from the file.
- When the connection fails, the photo stays on the screen with **Try again**. Taking photos without a connection and sending them later comes in phase 3.
- PNG, JPEG and WebP. Videos are not planned: they use too much data.

## 8. Rules that change

- Each publication of a rules section keeps a version with its date: "In force since 5 January 2027".
- Editors see the old versions; readers see the one in force.
- **I have read these rules** (phase 3): staff confirm, and the school sees who has not. A new version asks again. This is a confirmation of reading, not a legal signature.

## 9. How it is built

### 9.1 Data

| Document | Holds | Read by |
| --- | --- | --- |
| `organizations/{id}/aboutSections/{section}` | The section as it is being written: tab, order, kind, both languages, who sees it, draft and published text | Editors |
| `organizations/{id}/aboutVersions/{version}` | Each published version of a rules section; never changed | Editors |
| `organizations/{id}/aboutViews/staff` | The whole page as staff read it | The organization's people |
| `aboutPages/{id}` | The public part only | Everyone, while the company page is listed |

- **One read opens the page.** Publishing writes the two copies. One copy may not pass 900 KB: publishing then refuses and names the largest sections.
- A section for staff is never in the public copy: what is not there cannot be shown by mistake.
- Every change goes through one Cloud Function, `aboutPageAction`. It checks the role, the limits and the text, and writes the audit log: section and action, not the text.
- The access rules only allow reading. They add little to `firestore.rules`, whose size is limited (see `CLAUDE.md`).
- Text is shown with the Knowledge Center's safe formatting. No HTML and no scripts from users.
- Photos lie in `organizations/{id}/about/staff/` or `.../about/public/`. The storage rules open only the second to everyone, and accept only pictures up to 1 MB from editors. Making a section public copies its photos; making it private deletes the public copies. A deleted photo's file goes too.
- Photos are drawn again on the device before sending: that makes them smaller and removes the hidden details. The pages load them as they come into view.
- People without a photo show their initials.

### 9.2 Pages

| Address | What |
| --- | --- |
| `/partner/org/{id}/about` | The page, and **Edit** for editors |
| `/companies/{name}`, tab **About** | The public part, made on the server so that search engines and shared links show it |

### 9.3 Deleting and exporting

When an organization leaves Zebron, its page, versions and photos are deleted with its other data, and are part of its export.

## 10. Decisions (accepted by the owner, 27 December 2026)

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| 1 | For schools only, or for every organization? | Every organization, with a template for schools | The same work serves shops and clinics |
| 2 | An organization can have several schools in EduCore. One page, or one for each? | One page now; one for each school when a customer needs it | Simple first. The data leaves room for it |
| 3 | Who edits? | Owner, administrators, and people the owner names | The head can write without the rights of an administrator |
| 4 | Is the team public? | Staff only at first; public person by person, once they agreed | Personal data |
| 5 | Must Zebron check a page before it is public? | No, but only organizations Zebron has approved have a public page, and visitors can report it | Checking every change would cost time every day |
| 6 | Who pays? | Included for every organization, not an extra | It brings organizations to Zebron and is cheap to run |
| 7 | When? | After report cards (EduCore step 4) | One EduCore change at a time; a school asks for report cards first |

## 11. The phases

Each phase is tested on staging, documented with pictures in English and French, and released only when the owner says so.

| Phase | What people get | Done when |
| --- | --- | --- |
| **1. The page for staff** | Template, own tabs and sections, both languages, drafts, preview, editors, versions of the rules, **photos taken with the phone or chosen from it**, print | The head of the test school builds the page on a phone without help; a person outside sees nothing |
| **2. The public page** | Public sections on the company page, photos and the team with agreement, reporting a page | A visitor finds the mission and motto from a search engine; a staff section appears nowhere public |
| **3. More** | "I have read these rules", files, anthem recording, photos taken without a connection | A school sees who has not confirmed the new rules |
| **Later** | Parents and pupils, one page for each school, the motto on report cards and receipts | Parents have accounts |

**Not planned:** a full website builder, a school's own web address, free colours and layouts.

## 12. Risks

| Risk | What we do |
| --- | --- |
| Something private becomes public | New sections start as staff only; the preview shows the public's view; the public copy holds public sections only |
| Names or photos without agreement | Sections 6 and 7 |
| False or offensive public text | Only approved organizations; a report button; Zebron can take a page down |
| An anthem or photo that belongs to someone else | The person who adds it confirms that the school may use it |
| Pages that stay empty | Hints and examples; empty sections do not show |
| Texts that go out of date | The date of the last change shows; editors get a reminder once a year |

## 13. Tests

- Access rules: another organization, a visitor and a staff member each read only their part; nobody writes from a browser.
- A section moved from public to staff disappears from the public copy at once.
- A published version of the rules never changes.
- Limits, both languages, a page with one language, 375 px wide, printing.
- A photo from the camera and one from the files, on a real Android phone; sideways photos stand upright; the place is gone from the file; a staff photo's address is refused to a visitor.
- Text with HTML or a script is shown as plain text.

## 14. As built (phase 1, 27 December 2026)

| Subject | How it is |
| --- | --- |
| Code | Pages `src/app/features/about/`; function `aboutPageAction` (`functions/src/about-page.ts`, rules of the page in `about-page-core.ts`) |
| Reading | Staff and above, and platform administrators, read `aboutViews/staff` in one read. A plain member with a role in an EduCore school reads the same page through the function. Other members (learners) see nothing |
| Editing | Editors read drafts through the function, not through access rules: `aboutSections`, `aboutVersions` and `aboutViews/setup` (template, tabs, editors) have no rule at all |
| Photos | The browser sends the small photo to the function, which writes it to Storage. Nobody writes there directly. Files no longer used are removed on the next save; a photo sent but never saved goes after a day |
| What acts at once | Order, hiding, audience and deletion. Texts go from draft to published |
| Switching off | The owner's wish (27 December 2026): owners and administrators switch the whole page off or on (`switchPage`); tabs and sections are hidden one by one. The organization carries `aboutPage: on / off`, set by the function, so menus need no extra read. Staff see the card once the page is started and switched on |
| Agreement of people in photos | A notice in phase 1. The tick **The people in this photo agree** comes with the public page (phase 2), when it decides something |
| Who sees a section | **All staff** or **editors only**. **Public** comes with phase 2 |
| Two people at once | A section carries a revision number: the second save is refused, and the text stays on the screen |
| Deleting an organization | No automatic deletion of a whole organization exists yet (ZEB-PLT-SEC-002): the page is deleted by hand with its other data |

**Tests:** `tests/unit/about-page-core.test.ts`, `tests/unit/about-page-french.test.ts`, `tests/integration/about-page.test.ts`, `tests/firestore/about-page.rules.test.ts`, `tests/storage/about-photos.storage.rules.test.ts`.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-27 | Zebron platform team (written with Claude) | First version, for the owner's decision |
| 0.2 | 2026-12-27 | Zebron platform team (written with Claude) | The owner accepted the seven decisions |
| 0.3 | 2026-12-27 | Zebron platform team (written with Claude) | Section 14: phase 1 as built |
| 0.4 | 2026-12-27 | Zebron platform team (written with Claude) | Phase 1 released; the owner and administrators can switch the whole page off |
