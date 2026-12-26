---
id: ZEB-PLT-ARC-007
title: "Zebron Library, offline books and connected drives (plan)"
application: Platform
type: Architecture
version: 0.2
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-24
last_reviewed: 2026-12-24
next_review:
classification: Internal
language: en
---

# Zebron Library, offline books and connected drives (plan)

**Status:** the owner accepted the six decisions in §8 on 24 December 2026. Building starts when the owner says so, after the pilot shops. Nothing in it is built, except what §2 says works today.

## 1. The goal

One library where people read books and documents inside Zebron, online or offline. Organizations share documents with their members. Connecting a drive such as Google Drive is an optional extra for keeping copies.

**It succeeds when:** a member opens a shared book in two clicks, reads it without internet, and sees only what they are allowed to see; and an administrator can add, replace and withdraw a document without help.

## 2. What works today

- **My documents** (`/courses/documents`): people upload their own PDF, EPUB, Word, text and markdown files. Limits: 50 MB a file, 100 files and 500 MB a person.
- The reader has themes, text size, remembered place, highlights, notes, read aloud and quizzes.
- **Keep on this device** saves a document in the browser for reading offline.
- Files are private to their owner. There is no sharing, no organization library and no drive connection.

## 3. The main choices

| Question | Choice | Why |
| --- | --- | --- |
| Where do files live? | In Zebron. A drive holds copies only. | A shared book must not disappear because one person changes their drive |
| How do people read? | In today's reader | Offline reading, highlights and quizzes already work there |
| Who may open a document? | The organization chooses: all members, some roles, or one training group | Same roles and groups as the rest of Zebron |
| Can it be downloaded? | Off by default; the publisher switches it on for each document | A file that has left Zebron cannot be taken back |
| How much of a drive does Zebron see? | Only files it saves or the person picks | Safer, and easier to explain |
| Whose drive for an organization? | One that belongs to the organization, not to an employee | Files must survive when someone leaves |

## 4. The phases

Each phase is tested on staging, documented with pictures in English and French, and released before the next begins.

### Before phase 1

1. Release the Prices page, the till guide pictures, and product pictures and names.
2. Have 3 to 5 pilot shops using the till daily, and fix what they find.

### Phase 1: the organization library

**People get**

- A **Library** page for each organization: search, categories, language, and what is new.
- Administrators add a document with a title, a description, a category, who may open it, and whether it may be downloaded.
- A new version replaces the old one at the same address; the old one stays in the history.
- Withdrawing a document hides it from everyone at once online.
- **Keep on this device**, with the same highlights and notes as today.
- Courses can link to a library document instead of uploading it again.

**Done when**

- A member outside the chosen role or group cannot open the document, its file or its search result; database and file rules tests prove it.
- A withdrawn document leaves a device the next time that device opens Zebron with internet.
- An 80-page PDF opens on a phone and again with the internet off.

### Phase 2: a person's own Google Drive

- **Connect Google Drive** and **Disconnect** in the profile.
- **Save to my drive** on the person's own documents, and on shared ones that allow download.
- **Add from my drive** opens Google's own file chooser and copies the chosen file into My documents.

**Done when:** Zebron cannot list other files in the drive; disconnecting removes Zebron's access; saving again does not create a second copy without asking.

### Phase 3: an organization's drive

- An owner or administrator connects one folder and chooses who may save to it.
- Automatic saving, each switched on separately: day closings, the monthly sales report, approved purchase orders, book value.
- If saving fails, Zebron tries again, then tells the administrator.

**Done when:** each file arrives once; a broken connection is reported within a day; the connection still works after the employee who made it leaves.

### Phase 4: selling books

Starts only when online payment works, and authors or publishers have signed an agreement.

- Price, buying, a reader's bookshelf, refunds, and a statement for the author.
- Sold books are read in Zebron, online and offline. No download unless the publisher allows it.

### Later, only if people ask

- Reading straight from a folder on the computer without uploading (some browsers only).
- OneDrive or Dropbox.

## 5. How it is built

| Part | Plan |
| --- | --- |
| Files | Storage `organizations/{organizationId}/library/{documentId}/{version}/{file}` |
| Details | Firestore `organizations/{organizationId}/library/{documentId}`, written by a Cloud Function, which checks the role and the limits |
| Reading | `features/documents` reader, given a source (own or library) instead of a fixed path |
| Offline | `OfflineDocumentsService`, with the organization, the version and the date of the last access check |
| Access | An application of its own, so application access by role applies (ZEB-PLT-ARC-005) |
| Drive | Google sign-in for the drive only, with the permission limited to single files; the keys that renew access are encrypted and readable only by functions |
| Automatic saving | A queue with retries, one saved file per report and period |
| Rules | Short, with the shared helpers; the compiled rules have a size limit (see `CLAUDE.md`) |

## 6. What to charge

A proposal. Prices are decided after the pilot.

| Item | Offer |
| --- | --- |
| Personal documents, offline reading, a person's own drive | Free |
| Organization library | In the Organization package, with a storage limit |
| Extra storage; automatic saving to a drive | On-demand add-ons |
| Book sales | A share of each sale |

**Running cost:** expected to come mostly from people downloading large files again and again, less from storage. Offline copies lower it. Measure both in phase 1 before setting the storage limit.

## 7. Risks

| Risk | What we do |
| --- | --- |
| Someone shares a book they do not own | The person adding it confirms their right; a **Report** link; administrators can withdraw it at once |
| A reader copies a book anyway | Say openly that no method stops copying fully; keep downloads off by default |
| A device stays offline and keeps a withdrawn book | The copy asks for internet after a set number of days (§8) |
| Google reviews the connection before people can use it | Ask for the smallest permission and apply early in phase 2 |
| Harmful files | Only the reader's file types; the reader already cleans untrusted content; no other type is accepted |
| Private documents saved to a wrong drive | The folder and its account are shown before the first save |

## 8. Decisions of the owner (accepted 24 December 2026)

| No. | Question | Decision |
| --- | --- | --- |
| 1 | Start after the pilot shops, or now? | After |
| 2 | Is the library its own application, or part of Learning? | Its own application |
| 3 | Is download off by default? | Yes |
| 4 | How long may an offline copy be read without internet? | 30 days |
| 5 | Who may add documents? | Owners, administrators and managers |
| 6 | Storage in the Organization package? | Decide after measuring in phase 1 |

## 9. To check before building

- Google's current rules for single-file access and its review, on Google's own pages.
- Current storage and download prices, on the Google Cloud price list.
- Copyright and personal data rules in Cameroon, with a lawyer, before phase 4.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-24 | Zebron platform team (written with Claude) | First draft for the owner's decision |
| 0.2 | 2026-12-24 | Zebron platform team (written with Claude) | The owner accepted the six decisions in §8 |
