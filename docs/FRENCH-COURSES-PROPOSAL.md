# Offering Zebron courses in French: proposal

- **Status:** proposal, waiting for the owner's decision. Partly built for
  **seeded** programs (22 December 2026): `language` and `translations` on
  courses, French twin courses with `translationOf`, a language badge in the
  catalog and a Lire en français / Read in English link on the course page
  (option A1; see the article `dev-bilingual-programs`). First program: Sales
  and Business Development. Authoring in French in the course builder is not
  built.
- **Date:** 22 December 2026
- **Related:** the site itself is now in French (all member, public,
  Learning, Test Center and organization pages; Platform admin is not yet).
  See the Knowledge Center article `platform-in-french`.

## 1. Where we are

How courses work today (checked in the code on 22 December 2026):

| Part | Today |
| --- | --- |
| Storage | `courses/{courseId}` (Zebron) and `organizations/{orgId}/courses/{courseId}`, with lessons in a `lessons` subcollection (`order`, blocks: text, tips, Quick Check questions, code exercises, media). |
| Language | **No language field.** Every course is written in English. `Course` in `src/app/features/courses/course.model.ts` has title, summary, description, topic, program, level, modules, outcomes, skills, final exam, status, review. |
| Catalog | `/courses/catalog` filters by **topic** and search words only. Programs show as ordered paths. |
| Progress | `users/{uid}/courseProgress/{courseId}`: one record per course. |
| Final exams | A Test Center quiz (`finalExam.quizId`), questions in English. |
| Certificates | `/courses/certificate/...` and `/verify/{code}`. The page around the certificate is already translated by the `t` pipe; the course title printed on it is the stored (English) title. |
| Precedent | The **blog** already has `language` (`'en' | 'fr' | ''`) and `translationOf` (the id of the same article in the other language), and shows "Lire en français / Read in English". |
| Translation service | Google Cloud Translation is already switched on for chat (`functions/src/chat-translation.ts`), with a monthly character cap. |

The catalog has **84 published courses in 15 programs** (counted on the
live catalog). Most are tech (ServiceNow, AWS, Angular, AI, cybersecurity)
and US healthcare training (CNA, Home Health Aide).

## 2. Which courses to start with

Pick courses that help people in Cameroon now, do not depend on US rules,
and do not prepare for exams that are only given in English.

| Priority | Course or program | Why | Size |
| --- | --- | --- | --- |
| 1 | **Job Interview Essentials** | Useful to everyone looking for work; short, so a good pilot. | 4 lessons, 29 min |
| 1 | **Zebron Application** (how to use Zebron) | New Cameroonian members need it first. | 1 course, 1.8 h |
| 2 | **Professional Skills Program** | Communication, teamwork, workplace habits: what Cameroonian employers ask for. Can go course by course. | 17 courses, 12.8 h |
| 2 | **Marketing and Digital Marketing Program** (added 22 December 2026) | Written for Cameroon (FCFA, MoMo and Orange Money, WhatsApp selling); most of its learners read French first. A French copy should follow the English one closely. | 9 courses, 7.3 h |
| 2 | **Introduction to Cybersecurity** | Phishing and Mobile Money fraud are real risks; general, not US-specific. | 7 lessons, 1.1 h |
| 3 | **Web Foundations Program** (first courses) | Entry into tech jobs and freelancing. Code stays in English; only the explanations change. | 7 courses, 11.3 h |
| Later | ServiceNow, AWS, Security+, Angular | Certification exams and job ads are in English; learners need the English terms. Keep in English. |
| No | CNA, Home Health Aide | US licences; not useful in Cameroon. |

Starter set (priorities 1 and 2): about **16 hours** of learning, roughly
21 courses.

## 3. Options

### A. How to store a French course

| | A1. A French copy of the course (recommended) | A2. One course holding both languages |
| --- | --- | --- |
| How | A new course document with `language: 'fr'` and `translationOf: <English course id>`, same structure. | Each text field gets a French twin (`title_fr`, block `text_fr`, ...). |
| Builder | Works today: the copy is edited like any course. | Every editor field needs a language switch. |
| Progress, exam, certificate | One record per course, as today. | Progress shared, but the exam and certificate need per-language handling. |
| Keeping in step | The two copies can drift; the builder shows "English version changed since this was translated". | Always together, but a half-translated course is possible. |
| Effort | Small | Large |
| Precedent | Same as the blog (`language`, `translationOf`). | None |

### B. How to write the French

| | B1. Machine draft + human review (recommended) | B2. Write new in French |
| --- | --- | --- |
| How | A "Translate to French" action makes a **draft** copy; a French-speaking reviewer corrects it and sends it through the existing course review. | A writer produces the course from scratch. |
| Quality | Good after review; review must check terms, tone (vous), examples (FCFA, Douala, Mobile Money). | Best, and can be adapted to Cameroon. |
| Cost | Machine: small. Review: about 2 to 3 hours per hour of course. | About 8 to 15 hours of writing per hour of course. |
| Speed | Starter set in 2 to 4 weeks with one reviewer. | Months. |

Machine engine choices: Google Cloud Translation (already enabled; billed
per character, about USD 20 per million characters at list price after the
free monthly allowance; check current pricing) or the AI content tools
already used in Platform admin (better at keeping formatting and tone). The
starter set is roughly 0.5 to 1 million characters, so the machine cost is
a few dollars to a few tens of dollars once. **The real cost is the
reviewer's time.**

## 4. What has to be built

| # | Piece | Detail | Effort |
| --- | --- | --- | --- |
| 1 | Language on courses | `language` ('en', 'fr' or '' = not set) and `translationOf` on `Course`; read in `course.service.ts`; Firestore rules allow the two fields (use `isText`); backfill: nothing needed ('' = English as today). | 0.5 day |
| 2 | Catalog | When the site is in French, show French courses first and mark them "En français"; a language filter (Tous / Français / Anglais); hide the English twin of a course that has a French copy, with a link "Also in English". | 1 day |
| 3 | Course page and lessons | "Lire en français / Read in English" switch between the twins (as on the blog). Progress stays per course: switching starts the other copy (say so on the button). | 0.5 day |
| 4 | Translate action | In the course builder (Zebron admins and organization authors): "Create French copy" calls a Cloud Function that copies the course and lessons as a **draft**, machine-translates text, keeps code, links and media as they are, and records the source version. | 2 days |
| 5 | Final exam in French | Copy the Test Center quiz the same way (quiz `language` and `translationOf`); the French course points to the French quiz. | 1 day |
| 6 | Certificates | Already translated around the title; use the French course title, `fr-FR` dates (`courseDate` already takes a locale), and the verify page shows the course's language. | 0.5 day |
| 7 | Search, help assistant, My learning | Index French courses; the help assistant answers French questions with French courses. | 0.5 day |
| 8 | Docs | Knowledge articles, ZEB-PLT-UM-001/003 (en, fr), ZEB-PLT-UM-002, ZEBRON-CONTEXT. | 0.5 day |

Total: about **6 to 7 days of development**, plus the reviewer's time
(roughly 35 to 50 hours for the 16-hour starter set).

## 5. Recommendation and first step

**Recommended:** A1 (French copies linked with `translationOf`, like the
blog) with B1 (machine draft, human review), starting with the priority 1
courses.

**First step (about 2 days, then a review):**

1. Build pieces 1, 2 and 3 (language field, catalog, switch).
2. Translate **Job Interview Essentials** by hand-reviewed machine draft,
   with a seed script (`scripts/seed-courses-fr-1.mjs`) so it can go to
   staging first.
3. Try it on staging with two or three French-speaking testers in
   Cameroon; measure the review time per course hour.
4. Then decide whether to build the translate action (piece 4) and go on
   with the rest of the starter set.

Decisions needed from the owner:

- Go ahead with A1 + B1, or another option?
- Who reviews the French (staff, a partner school, paid reviewer)?
- Which engine: Cloud Translation or the AI content tools?
