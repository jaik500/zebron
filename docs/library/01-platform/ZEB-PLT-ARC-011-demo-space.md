---
id: ZEB-PLT-ARC-011
title: "Demo space: example data in every application, switched on and off (plan)"
application: Platform
type: Architecture
version: 0.14
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2027-01-01
last_reviewed:
next_review:
classification: Internal
language: en
---

# Demo space: example data in every application, switched on and off (plan)

**Status:** on 1 January 2027 the owner accepted all eight recommendations of section 10 ("Accept all"). Phase 1 is on zebron.org since 1 January 2027 (ZEB-PLT-RN-183), switched off until a platform administrator opens it; section 14 says where it differs from the plan and what was checked. Phase 2, the till, is built since 2 January 2027 (section 15); the owner tested it on a real tablet the same day, reported that it works, and approved its release on zebron.org (ZEB-PLT-RN-188). Employees and My work, the first part of phase 3, are on staging only since 2 January 2027 (section 16). EduCore's examples are on staging only since 2 January 2027 (section 17).

## 1. The goal

The owner asked on 1 January 2027 for example data that shows customers how things work, that can be switched on and off, and that can be used in all applications.

A new shop opens Zebron and finds every page empty. With the demo it opens a small invented shop that already sells, orders and counts its stock. The owner tries everything there, then sets up the real shop.

**It succeeds when:**

- an owner opens a filled demo within one minute of switching it on, without help;
- nothing done in the demo ever changes a number, a document or a person in the real organization;
- nobody outside receives a message from a demo, and nobody finds one on the public site;
- a new application joins by adding its example set, without changing the shared part.

## 2. The choice: a separate demo organization

| Way | For | Against |
| --- | --- | --- |
| A. Examples among the real records, with a mark | Seen at once, no second place | Every list, total, report, export, rule and later feature must leave them out. One miss gives a wrong cash total or a wrong report card |
| B. One shared demo for everybody, view only | Cheapest; nothing to clean | Nobody can try anything |
| **C. A demo organization for each customer** | Real practice; real data stays clean | A little storage for each customer; people must see clearly where they are |

**Recommended: C.** The applications already keep the data of each organization apart, and the access rules check the organization at every read. A demo that is its own organization gets that separation without touching the totals and reports of any application. Our trial site works this way too, with an invented supermarket and an invented school.

## 3. What people see

| Where | What |
| --- | --- |
| **Administration → Demo** | The switch, which applications have examples, when it was filled, **Start again**, **Switch off** |
| Organization list and switcher | "My shop (Demo)" below the real one, with another color and the word **Demo** |
| Every page of the demo | A band that stays visible: **"Demo: nothing here is real."** with **Go to my organization** |
| An empty page of the real organization | One line: **See an example**, which opens the same page in the demo. Only when a demo is on |
| Printed papers, PDFs and exports | The word **DEMO** across the page. A demo receipt must never pass for a real one |

**Start again** removes what people tried and puts the examples back. It asks first.

**Switch off** hides the demo at once. It is kept for a waiting time, in case somebody wants it back, and then deleted.

## 4. How it is built

### 4.1 The demo organization

- It is an ordinary document `organizations/{id}` with two fields that only a function may write: `demo: true` and `demoOf: <the real organization>`. Its id is made from the real one, so an organization can never have two.
- It copies the country, currency, time zone and language. It does not copy people, prices, logo, tax numbers or any record.
- It gets the applications that have an example set (section 5) and that the owner of the platform has released for demos.
- The people allowed in (decision 2) get an ordinary membership of the demo, with the role they have in the real organization. When somebody leaves the real organization, they lose the demo in the same step.

### 4.2 One function, one contract for the applications

A function `demoSpaceAction` does `status`, `on`, `off` and `restart`. Filling and deleting run in the background, in small parts that can be repeated safely; the page shows how far it is.

Each application gives one **example set**:

| Part | Meaning |
| --- | --- |
| Name, version, application | Which set filled this demo. A new version applies at the next **Start again** |
| `fill(target, language, today)` | Writes the records. Dates count from today, so "yesterday's sales" are always yesterday's |
| `clear(target)` | Removes everything of this application in the demo |
| Counts | How many records it writes, with an upper limit checked by a test |

`fill` and `clear` refuse to run when the target does not carry `demo: true`. This check sits in the shared part, so that no application can forget it.

### 4.3 The switch for the platform

**Admin → Control Center** gets one switch for all demos and one for each application, both off at the start. An application that is not offered to customers yet stays off there.

## 5. The examples

Every name, address and number is invented. Phone numbers and email addresses cannot belong to anybody. Texts exist in English and French.

| Application | Example | Can start from | Notes |
| --- | --- | --- | --- |
| Assets & Inventory | One store, a stock room, about 40 products, suppliers, two purchase orders, a count, a few machines with a service due | The list of Supermarché Démo Akwa (ZEB-OPS-ENV-001) | First: its data is already deleted and exported as one piece |
| Zebron POS | The same store: 30 days of sales, a refund, a closed day, a cashier | The same products | Section 7 |
| Employees, My work | Six invented employees without an account, tasks late and today | New | No pay figures that look like advice |
| EduCore | One school, two classes, 20 pupils, fees, marks, one closed term | New | On zebron.org only when EduCore opens to schools. Section 17 |
| Test Center, Courses, Training groups | One short course, one quiz with results, one group | New | Results belong to invented learners |
| Knowledge, mailbox, support | Three articles, four received messages, two requests | New | Answers stay in the demo and are never sent |
| Appointments | One service with opening hours, a few bookings this week | New | Its public booking page stays closed; no reminder leaves |
| Tax & Pay | **Not planned** | | Invented figures could be taken as advice |
| RondConnect, jobs, blog, resources, services, market | **No demo** | | Public places with real people. An invented job or seller would mislead |

The store is shared by the till and the stock, so their sets are written together: a sale in the example also moves the stock.

## 6. What a demo must never do

Each line is a place in today's code that treats every active organization alike. Each gets a check for `demo` and a test.

| Never | Where it would happen today | What we do |
| --- | --- | --- |
| Show publicly | `company-pages.ts` makes a public page for every active organization | No company page, no search entry, no address in the site map |
| Send email | Eight files of the functions send email through `resendFetch` (`environment.ts`), which does not know the organization | Sending needs the organization; for a demo nothing leaves, and the page says **"Demo: not sent"** |
| Notify people | Notifications of tasks, orders, appointments | Only inside the demo; never on a phone's lock screen |
| Be charged or paused | `subscriptions.ts` | No subscription, no invoice, no reminder |
| Count in figures | `usage-meter.ts`, `dashboard-stats.ts`, Management dashboard | Left out of customer and use figures; the cost of demos is shown on a line of its own |
| Take money | No payment provider is connected today | Written here so that Mobile Money (ZEB-PLT-STR-004) leaves demos out from its first day |
| Invite outsiders | Invitations by email, parents of EduCore | Invitations are refused, with a message that says why |
| Sign people out | When a role is taken away, `user-claims.ts` ends the person's sign-ins. Switching off a demo would do that to its owner | Removing a demo role only refreshes the sign-in |
| Fill the sign-in token | Roles of all organizations share 800 bytes there; beyond it, every page costs more reads | One demo for each organization; a test with a person in many organizations |

The daily jobs (stock, tasks, subscriptions, reminders) run for demos only where the example needs them.

## 7. The till

Zebron POS needs more care than the others, because it also works without a connection.

- **Sales waiting on the device.** The till keeps them in a store on the device until they are sent. Today that is one store for the device (`zebron-pos-journal`), whatever the organization. Demo sales need a store of their own, so that lists, exports and re-sending never mix them, and the till must show which one is open.
- **The device.** Trying the demo must not register the tablet as a till of the real shop, and must not use up a till name.
- **Receipts.** Another number series, **DEMO** across the paper, and no tax numbers.
- **Clearly another screen.** A cashier who sells to a real customer in the demo loses that sale. The band, another color, and a question when the demo is opened on a device that is a till of the real shop.
- **Answer (2 January 2027): the demo till has its own web address.** The owner decided "yes separate". Section 15 lists what the till keeps on the device and why this is enough.
- **Work in two places.** The till's screens and access rules are in the zebron-pos repository; each release there is asked for separately.

## 8. Cost, size and keeping

- A demo is made only when somebody switches it on. Nobody pays for an unused one.
- An example set stays under 1,500 records for each application. The true cost of filling, keeping and deleting one is measured on staging in phase 1, before anything goes to customers.
- Uploads in a demo are limited: small files, and few of them.
- A demo nobody opens for 60 days is switched off, after a notice to its owner. Thirty days after switching off it is deleted, with its files.
- Somebody will type real names into a demo. The page says not to, the demo is never used for anything else, and deleting really deletes. The record of processing (ZEB-PLT-SEC-002) and the privacy policy get a line in the same change.

**What exists for deleting, and what is missing:** `organization-data-deletion.ts` already deletes the till's and the stock's data of an organization, after 30 days. It leaves EduCore's schools and the rest of an organization (members, tasks, courses, files) alone on purpose. The demo needs its own complete deletion, allowed only on an organization with `demo: true`.

## 9. The order of work

| Phase | What | Done when |
| --- | --- | --- |
| **1** | The shared part (sections 3, 4, 6, 8) with **Assets & Inventory** | On staging, an owner switches it on, tries an order and a count, starts again and switches off; the real organization is unchanged, record for record; every line of section 6 has a test |
| **2** | **Zebron POS** | On a real tablet, with and without a connection, demo sales never reach the real shop, and the other way round. Before the till is offered to customers |
| **3** | Employees, My work, appointments, knowledge, mailbox, support | The same test |
| **4** | Test Center, Courses, Training groups | The same test |
| **5** | **EduCore** | On staging since 2 January 2027, on the owner's word (section 17). On zebron.org with the first school, after the lawyer's answer |

Each phase is useful alone, and brings its articles, manuals and training guides. The demo also becomes the place where the training exercises of customers are done, so the guides can say exactly what to press.

## 10. Decisions of the owner

All eight recommendations were accepted on 1 January 2027.

| # | Question | Recommendation |
| --- | --- | --- |
| 1 | A separate demo organization, or examples among the real records? | Separate (section 2) |
| 2 | Who switches it on, and who may enter? | Owners and administrators switch it. They and the managers may enter. Staff only when the owner allows it, for example to train a cashier |
| 3 | On or off at the start? | Off, with an offer at the end of the first set-up: **"Would you like to see an example first?"** |
| 4 | How long is it kept? | Switched off after 60 days without use; deleted 30 days later |
| 5 | May the demo show applications the customer does not have? | Yes, marked **Not in your plan**, once those applications are offered. It lets people try before they ask. Not in phase 1 |
| 6 | Is it free? | Yes, for every organization |
| 7 | Which application first? | Assets & Inventory, then the till |
| 8 | When? | Phases 1 and 2 before the till is offered to customers |

## 11. Risks

| Risk | What we do |
| --- | --- |
| Somebody does real work in the demo | Band and color on every page, **DEMO** on every paper, no logo of the customer. Nothing is moved from a demo to the real organization |
| A new feature forgets the demo | The checks sit in shared places (sending, figures, public pages). A test makes a demo organization and fails when something leaves it |
| The filling or deleting code touches a real organization | It refuses without `demo: true`, which only the function can write; tests try it on a real one |
| Examples grow old when a page changes | The set has a version and is filled in the automatic tests: a changed field breaks the test, not the customer's demo |
| An example is taken as advice (prices, taxes, pay, marks) | Round invented figures, and the band |
| The access rules grow | No rule is planned for the demo: `organizations/{id}` and memberships stay as they are. If one is needed, a check goes into a function |

## 12. Tests

- Two people switch the demo on at the same moment: one demo.
- Filling stops half way and runs again: no doubles.
- A cleared demo leaves no record and no file behind, in both databases.
- The real organization before and after on, use, start again and off: no difference.
- Email, notification, public page, site map, invoice and figures: nothing from a demo.
- Somebody leaves the real organization: no access to the demo. Switching off signs nobody out.
- An ordinary member, another organization and a visitor try the demo's address: refused.
- Both languages, dark mode, 320 and 375 px wide.

## 13. What was checked for this plan, and what was not

Read in the code on 1 January 2027: how an organization reaches the applications' database (`pos-tenants.ts`), deletion, public company pages, email sending, roles on the sign-in token, the list of applications, and the till's store of sales on the device (`journal.ts` in the zebron-pos repository).

**Not checked yet:** every page that lists organizations; the cost of one demo; whether each application can be filled without its own functions; the rest of what the till keeps on the device (Firestore's own copy, the till's registration). Phase 1 starts with the first three, phase 2 with the last. All four are answered: sections 14 and 15.

## 14. Phase 1 as built (1 January 2027)

| Subject | As built | Instead of |
| --- | --- | --- |
| The id | `demo_` and the real id. Real ids start with `org_`, so the id alone tells a demo from a real organization, without a read | A read of the organization |
| State | `demoSpaces/{organizationId}` (functions only) and `platformConfig/demoSpace` (the Control Center) | |
| Filling | In one call, through the application's own actions (`INVENTORY_ACTIONS`), so a record always has the form its pages expect. About 225 records in about 5 seconds on the test database | In the background, in parts |
| Example | 26 products in a shop and a stock room, 3 suppliers, 2 orders, 1 request to approve, 1 count, 8 pieces of equipment. History starts on the day it is filled | About 40 products |
| Email, invitations, requests to Zebron | Refused with ZPLT-DEM-001 | "Demo: not sent" |
| Notifications | None from the stock application of a demo; only the notice to the owner before it is switched off | Inside the demo |
| Empty pages | **See an example** where the stock application is not set up yet, and at the end of the first set-up | On every empty page |
| The organization list | The word (Demo) in the name, always last | Another color |
| Papers | DEMO across printed pages; "DEMO" in the title of an order's PDF; `demo-` in front of CSV files. Labels have no mark of their own; their numbers start with DEMO | DEMO across everything |
| The demo page | Names the applications a demo was filled with, and those offered since; **Start again** brings them in | Not mentioned |
| Audit log | None for a demo: deleting it would write new entries | Not mentioned |
| Cost of demos in Usage | Left out of the figures | A line of its own |

Support tickets are not blocked: a person in the demo may need help with it.

### Checked on staging (1 January 2027)

With the owner of the demo school, in English and French, at 320, 375 and 1280 pixels, light and dark: switch on, open, start again, switch off and on again, the tick for staff, the stock application, and the steps of the training lesson (approve a request, receive a delivery).

| Measured | Result |
| --- | --- |
| Time to prepare a demo | About 30 seconds |
| Records in one demo | About 230 |
| Database work to prepare it | About 390 writes and a few hundred reads: well under one US cent |
| Public page, audit log, server errors | None |

What the check found, all corrected:

| Found | Correction |
| --- | --- |
| The dashboard of the demo showed no application: it waits for a finished first set-up | The demo gets a finished set-up record, deleted with it |
| The demo stood before the real organization in the list and the header menu | Demos last, by their id (`demosLast`); the card says "Demo: nothing here is real." |
| The band could not be read in dark mode, and was cut at 320 pixels | A fixed dark color; no lightbulb below 360 pixels |
| Nine audit log entries were written by the filling | `recordOrganizationEvent` leaves demos out |
| A delivery was refused (ZINV-RCV-004) when the device was a day behind the shop. This could happen in any organization | The form never suggests a day before the order |

**Not checked:** a real phone; a manager's and a staff member's own sign-in (covered by the automatic tests only); the card in the Control Center as an administrator (the switch was set directly in the staging database); the daily switching off and deletion on staging (automatic tests only).

## 15. Phase 2 as built: the till (2 January 2027)

### What the till keeps on a device

| Kept | Before: one for the whole device | With a web address of its own |
| --- | --- | --- |
| Chosen organization and shop, till name, printer | Opening the demo would change what the real till opens next | Apart |
| Receipt counter and last sale | Demo sales would move the real numbers forward; a demo receipt could be printed again in the real shop | Apart |
| Sales and problem reports not sent yet | One list, one export, one "send again" for both | Apart |
| Firestore's own copy, and what it still has to write | In one database; the demo's part could not be deleted alone | Apart, deleted whole |
| The lock for one selling window at a time | The demo could push the real till aside | Apart |
| The sign-in | Shared | Apart: one more sign-in on that device |

A browser keeps all of this separately for each web address, with and without a connection, and also whatever the till will keep later. The two other ways were a demo inside the same till (every item above needs its own copy, and every later feature must remember it) and no demo on a real shop's tablet (safest, but a shop with one tablet could not practise).

### As built

| Subject | As built | Instead of |
| --- | --- | --- |
| The address | The same build on a second, free hosting site. It opens demos only; the real till opens real organizations only (ZPOS-DEM-001) | A second store of sales in the same till |
| A device that is a till of the real shop | No question is needed: the demo takes no till name, no receipt number and no approval from it | A question when the demo is opened |
| Example | The shop of the stock example with prices, 30 days and about 240 sales of two invented cashiers, one refund, a few cancelled lines, every day closed until yesterday with two cash differences, mobile payments of two days to check | |
| A new shop at every filling | The shop's id carries the time it was filled. A sale that waited on a tablet since the last demo finds neither its products nor its till and is refused whole by the existing access rules. No rule was added | |
| Start again, switch off | The tablet watches its shop. When it is gone or refused, it deletes its sales (sent or not), the offline copy, pictures and settings of the demo, and keeps the sign-in and the language. Offline, this waits until it is online | |
| Papers and files | DEMO above and below every receipt, refund and report; `demo-` in front of files; no tax number, whatever is typed | DEMO across the paper: the till prints text only |
| Screen | The yellow band, a brown bar, another name and icon on the home screen | |
| Currency | CFA francs, as everywhere in the till | The organization's currency |
| zebron.org | https://zebron-pos-demo.web.app (Hosting site `zebron-pos-demo`). Customers get it when a platform administrator ticks **Zebron POS** in the Control Center | |

### Section 6 for the till

| Never | Why it holds | Test |
| --- | --- | --- |
| Show publicly | The till has no public page; the demo organization has none (phase 1) | `demo-core.test.ts` |
| Send email, invite | The till does neither. A problem report makes a support ticket, which is allowed | `demo-space.test.ts` (phase 1) |
| Notify people | No function runs when a sale arrives; the stock application's notices leave demos out | Read in the code on 2 January 2027; shared check of phase 1 |
| Be charged, count in figures | The same shared checks as phase 1; the till has no counter of its own | `demo-space.test.ts` |
| Take money | The till records a reference; nothing is connected | |
| Sign people out | Switching off keeps the sign-in of the till too | `demo.test.ts` (zebron-pos), and on staging |
| Reach the real shop, or the other way round | Another address, another organization in every path | `demo.rules.test.ts` (zebron-pos): online, offline in both directions, started again meanwhile, switched off meanwhile, a role in one of the two only |

### Checked on staging (2 January 2027)

With the owner of the demo school in the demo till, and at the same time the owner of Douala Supermarket in the real till, in one browser.

| Checked | Result |
| --- | --- |
| Sold online (cash) and offline (mobile money) in the demo, and offline in the real till at the same moment; then reconnected | Each till kept and sent its own sale only |
| The real organization of the demo, record for record (215 records), after selling, refunding, starting again and switching off | No difference |
| Started again while a demo sale waited offline | The sale never arrived; the tablet was emptied and opened the new shop by itself |
| Switched off while a demo sale waited offline | The same; the till then says that there is no demo |
| Receipt, refund, report of a closed day, journal, mobile money, performance, tills | Right, and DEMO on every paper |
| English and French at 320, 375, 768 and 1280 pixels | Right. The till has no dark mode, in the demo either |

| Measured | Result |
| --- | --- |
| Time to start a demo again, with both applications | About 35 seconds |
| Records in one demo | About 1,120, of which about 890 for the till (limit 1,500) |
| Database work to prepare it | About 1,300 writes and a few hundred reads, counted from the code and the records: well under one US cent |
| Hosting site | Free |

Found and corrected: a demo that was switched off was called "not switched on … Contract & Billing". It now says ZPOS-DEM-002. The page also looks again by itself for two minutes, with the person's newest roles, so a demo that is switched on or filled meanwhile opens alone (checked on staging).

**Tested by the owner on a real tablet (2 January 2027), reported as "It works":** the steps given were to open the till again without internet, sell offline and reconnect, start again while an offline sale waits, close the day, and switch off and on. The test browser could not do the first and the closing of the day.

**Not checked:** a real receipt printer; a cashier's own sign-in (automatic tests only).

### For its release on zebron.org

The owner approved it on 2 January 2027 ("yes", "Go ahead"; ZEB-PLT-RN-188). The address is in `DEMO_HOSTS` and `PRODUCTION_HOSTS` (without the second, the demo till would use staging), `rightAddress`, `DEMO_POS_URLS` and `storage.cors.json`. The real till gets the same build first: the one before does not know demos and would list them. Last, the tick for Zebron POS in the Control Center.

## 16. Employees and My work as built (2 January 2027, staging only)

The first part of phase 3, asked for by the owner on 2 January 2027. Appointments, knowledge, mailbox and support are not built.

| Subject | As built | Instead of |
| --- | --- | --- |
| How they are switched on | They are not applications: every organization has both pages. Two sets, `employees` and `work`, marked `everywhere` in `DEMO_SETS`, so no application is switched on for them. Two ticks in the Control Center, two links in **Administration → Demo** | |
| Code | `functions/src/demo/demo-work.ts`. Records are made with the checks of the two applications (`employees-core.ts`, `work-core.ts`); a test compares their form with what the applications write | |
| Employees | Six invented people: Estelle (manager), Bruno and Awa Exemple, who are also in the stock and the till, and Issa, Mireille and Paul Exemple. One is in the first week, one starts in ten days | |
| Pay, ID, documents, contact | None. The page shows "—" for pay, to owners and administrators only | No pay figures that look like advice |
| Tasks | Seven of the invented people: one late, three today, one blocked, two later. Two teams | |
| The person who opens the demo | Five tasks of their own, given by Estelle: one late, one today, one in three days with a comment, one later, one finished. For at most 20 people. Staff who are let in later get theirs at that moment; a manager who joins later gets them at the next **Start again** | |
| People without an account in My work | Tasks are for members only, so `demoPeople` on the demo's organization document names the invented people. `work.ts` reads it in a demo only | Invented accounts |
| The yellow band | Also on the pages below `/companies/demo_…` (Employees, Manage jobs, Applications), which are outside the organization's own address | |
| zebron.org | Not offered: `offeredSets()` leaves both out until the owner's word | |

### Section 6 for these two

| Never | Why it holds | Test |
| --- | --- | --- |
| Show publicly | Neither has a public page. **Found and closed:** from the demo, an owner could have posted a real job on the public job board. It is now refused with ZPLT-DEM-001 | `demo-space.test.ts` |
| Send email, invite | Neither does | |
| Notify people | My work tells nobody in a demo: new task, comment, blocked. The 7:00 message about late tasks leaves demos out. So nothing reaches a phone either | `demo-space.test.ts` |
| Reach somebody outside | **Found and closed:** an employee record is linked to the account with the same email address. A real address typed in the demo would have shown that person a job in **My employment**. Records of a demo now count only inside that demo | `demo-space.test.ts` |
| Be charged, count in figures | The shared checks of phase 1; neither has a counter of its own | |
| Daily jobs | The 7:00 message: left out. The deletion of old employee records finds none: nobody in the example has left | `demo-space.test.ts` |

### What was checked, and what was not

On staging, 2 January 2027, signed in as the owner of three test organizations (Douala Supermarket, Boutique Essai Départ, Training Test Boutique):

| Checked | Result |
| --- | --- |
| Switch on, with the four examples; both links in **Administration → Demo** | Right. Under a minute and a half each time |
| Today, My team and Employees at 375 pixels; the same pages at 1280 pixels | Right, nothing wider than the screen. Today was seen at 1280 in English, My team and Employees in French |
| Examples in English and in French | Right. They follow the organization's default language, not the page's |
| Steps of the lesson: finish the late task, give Awa a task, move the blocked task to Bruno, tick a step for Mireille | Right. The lesson named a wrong button (**Onboarding** instead of **Starting soon**): corrected |
| Post a job from the demo | Not possible. The page said that only owners may do it, also to the owner: it now says ZPLT-DEM-001 (the new text was not seen on staging when this was written) |
| **Start again** | The examples came back; the task given to Awa was gone |
| **Switch off** | Off in two organizations; kept for 30 days |
| The real organization | No invented person in its My team or Employees |
| The bell of the person who did all this | The same number before and after |

Automatic: 33 integration tests (demo, with EduCore, and My work) with the emulator, and the unit tests.

Not checked by a person: an account that is only a manager or staff, and a demo that is off seen by an owner who is not a platform administrator (the account used is one, and still sees it); the 7:00 message on a real morning; the deletion after 30 days; a real phone; dark mode; 320 pixels. Integration tests cover the message, the deletion and the members.

## 17. EduCore as built (2 January 2027, staging only)

The owner asked for the school's examples now, before the rest of phases 3 and 4. `functions/src/demo/demo-educore.ts`.

| Subject | As built | Instead of, or why |
| --- | --- | --- |
| The school | "Example College (Demo)" or "Collège de l’Exemple (Démo)", in the demo's language: Form 1 A and Form 5 A (6e A and 2nde A), 20 pupils whose family names are plants, numbers DEMO-0001 and following. A page About our school with a motto and three school rules. No telephone number, no email address | The file of pupils of the tests: plants are seen at once to be invented |
| The dates | Counted from today: the first term is over and the second has begun, in every month | Fixed dates would be wrong after a few weeks |
| Fees | 70,000 and 90,000 FCFA in three parts, about 30 payments by all four ways of paying, one cancelled, two today, one discount, several families late, one that paid nothing | |
| Marks | The first term of both classes, closed, with remarks and comments. Form 1 A has its report cards, shown to parents; Form 5 A waits for somebody to publish them. Three subjects of the second term have begun | |
| School life and portals | Hours, a day off, four events, three announcements, two clubs, three library entries, an arranged home. Both portals are open to **See as a parent**. One parent is linked, one waits to be confirmed, one is not invited | |
| How it is made | Through EduCore's own actions. Payments are written directly, in one batch: the action dates them today, and 30 one after the other are slow. A test compares their form with a payment made by the action | |
| Roles | EduCore gives a role by itself to the organization's owner only. In the demo, managers and administrators become head, bursar and registrar, and staff become the teacher of the younger class | Otherwise everyone but the owner would read "You have no role" |
| The staff | Four invented people without an account. On **Settings → People** they count as people of the demo, and their roles can be changed | Found on staging: the page called them "No longer in the organization" |
| zebron.org | `offeredSets()` leaves it out on production, with a test. EduCore itself stays for platform administrators there | |

**Section 6 for the school:** the invitation of a parent or a pupil is refused on the server (ZPLT-DEM-001), so nobody from outside comes in and nothing is written outside the demo's own records. EduCore sends no email and no notice. The audit log leaves demos out (phase 1). Everything of the school lies below the demo's own tenant, so it is deleted with the rest: by **Start again** at once, and 30 days after **Switch off**. No access rule was changed.

| Measured (test database, 2 January 2027) | Result |
| --- | --- |
| Records of the school | 176 |
| All five example sets in one demo | 1,332, below the limit of 1,500 (checked by a test) |
| Access rules | Unchanged, so the compiled size too |

**Checked automatically:** filling, with fees, receipts, marks and ranks that agree; nothing changed outside the demo, in both databases; a payment, publishing and the parent's page work in it; the invitation is refused; the role of each person; start again, switch off and deletion leave nothing of the school.

**Checked on staging, on screen, as an owner** (2 January 2027; Boutique Essai Départ in English, Douala Supermarket in French):

| Checked | Result |
| --- | --- |
| EduCore ticked in the Control Center; **Switch on** | The five sets are named on the demo page; 1,326 records, 174 of them the school |
| **Start again** | 49 and 51 seconds for all five sets. A payment, a publication and a confirmed parent were gone afterwards |
| The pages of the school, 375 pixels wide in English | Filled, nothing wider than the screen: home, pupils, classes, marks, averages, report cards, fees, payments of a day, announcements, calendar, clubs, library, people, portals, links to confirm |
| Main pages in French: at desktop width, and home, a pupil's fees and report cards at 375 pixels | The same; announcements and dates are in French too |
| Record a payment; enter marks; publish report cards; **See as a parent**; confirm a parent | Work. The receipt is numbered DEMO-R… |
| **Make the invitation** | Refused (ZPLT-DEM-001) |
| **Switch off** | The demo is off and the school no longer opens; kept until 1 February 2027 |
| The real organization | Compared record by record before and after: only lines in its audit log were added |

**Not checked:** a real phone; a manager's or staff member's own sign-in and the deletion after 30 days (automatic tests only); printing on paper; no teacher, head or bursar has judged the example.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2027-01-01 | Zebron platform team (written with Claude) | First draft, from the owner's request of 1 January 2027 |
| 0.2 | 2027-01-01 | Zebron platform team (written with Claude) | The owner accepted the eight recommendations; phase 1 begins |
| 0.3 | 2027-01-01 | Zebron platform team (written with Claude) | Section 14: phase 1 as built, with its differences from the plan |
| 0.4 | 2027-01-01 | Zebron platform team (written with Claude) | Section 14: on staging, what was checked, measured and corrected |
| 0.5 | 2027-01-01 | Zebron platform team (written with Claude) | Phase 1 is on zebron.org, switched off |
| 0.6 | 2027-01-02 | Zebron platform team (written with Claude) | Section 7: the owner decided on a web address of its own for the demo till. Section 15: phase 2 as built, checked and measured on staging |
| 0.7 | 2027-01-02 | Zebron platform team (written with Claude) | Section 14: the demo page names the applications (ZEB-PLT-RN-186) |
| 0.8 | 2027-01-02 | Zebron platform team (written with Claude) | Section 15: the owner's test on a real tablet |
| 0.9 | 2027-01-02 | Zebron platform team (written with Claude) | Phase 2 released on zebron.org: the demo till's address there |
| 0.10 | 2027-01-02 | Zebron platform team (written with Claude) | Section 16: Employees and My work as built (staging only) |
| 0.11 | 2027-01-02 | Zebron platform team (written with Claude) | Section 17: the school, built on staging on the owner's word, before phases 3 and 4 |
| 0.12 | 2027-01-02 | Zebron platform team (written with Claude) | Section 16: what was checked on staging, and what was not |
| 0.13 | 2027-01-02 | Zebron platform team (written with Claude) | Section 17: the school checked on staging, with the staff on the People page corrected |
| 0.14 | 2027-01-02 | Zebron platform team (written with Claude) | The demo school has a page About our school with a motto and three rules (set 2) |
