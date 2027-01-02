---
id: ZEB-OPS-TM-005
title: "Zebron staff training: Technical support track"
application: Business operations
type: Training workbook
version: 1.55
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2027-01-01
created: 2026-12-23
last_reviewed: 2027-01-02
next_review: 2027-06-23
classification: Internal
language: en
---

# Zebron staff training: Technical support track

## 1. Who this is for

Employees who answer support requests for Zebron. Finish the modules of
[TM-003](ZEB-OPS-TM-003-application-modules.md) first: you cannot explain what
you have not used. French:
[ZEB-OPS-TM-005 (fr)](ZEB-OPS-TM-005-technical-support-track.fr.md).

At the end you can sort a request, find the right article, read an error ID, fix
the common problems, escalate the others, and protect people's data.

## 2. Where requests arrive

| Place | What arrives | How you answer |
| --- | --- | --- |
| **Admin → Support** | Tickets for Zebron, from people, guests and organizations | Reply in the ticket. **Reply on WhatsApp** appears when the person saved a number |
| **Admin → Contact Mailbox** | Email to contact@, support@, billing@ and partners@zebron.org, and the contact form | **Reply**: it leaves from the mailbox that received it |
| An organization's own tickets | Requests a member sent to their organization | Not ours, until the organization presses **Send to Zebron Support** |

Order of work in Admin → Support: **Urgent or high**, then **Needs a reply**, then
**Unassigned**. Press **Assign to me** before you answer, so two people do not
write to the same person.

> Zebron publishes no response time. Never promise one. Say what you will do
> next, and do it.

## 3. The five steps for every request

1. **Safety.** Is someone in danger, is money or data at risk, are many people
   blocked? Go to section 8 at once.
2. **Whose request is it?** Zebron's, the organization's, or an outside company's
   (section 4).
3. **Understand.** Do you have what you need? If not, ask once, for everything:
   - the page address and what they clicked;
   - the exact message and its **error ID**, or a screenshot;
   - the date and time, and their country;
   - the device and browser (or the installed app);
   - the account's email and the organization's name;
   - whether it happens to one person or to several.
4. **Find and try.** Search the articles (section 5). Repeat the problem on
   **staging** with a demo account, never with the person's account.
5. **Answer and close.** Reply in their language, with numbered steps. Set the
   status.

| Status | Use it when |
| --- | --- |
| **Open** | Nobody has started |
| **In progress** | You, or a developer, are working on it |
| **Waiting on requester** | You asked a question |
| **Resolved** | It is solved. It closes after 7 days; a reply reopens it |

**How urgent?**

| Priority | Example |
| --- | --- |
| **Urgent** | Many people blocked, sales or data at risk, danger to a person |
| **High** | One organization cannot do its main work; every **Security concern** (never below high) |
| **Normal** | One person, one function, or there is another way to do it |
| **Low** | A question, a suggestion, a detail of the display |

The person chose the urgency when they wrote. Correct it if it is wrong.

## 4. Who must answer?

| The request is about | Who answers | You say |
| --- | --- | --- |
| Zebron's site, an account, a bug | Zebron support | You handle it |
| A due date, a grade, a schedule, access to an organization's application, a role | The organization's managers | "Your organization decides this." Show **Help & Support → Your organization** |
| A job on another site | That employer | "Apply on the employer's site; Zebron only lists it" |
| A Zebron application's result, an interview time, an offer | The employer | "Only the employer can answer." |
| A clinic, food bank or other listed service | That service | Give the contact on the page; **Report a problem** if wrong |
| A purchase in Market or Services | Buyer and seller | Zebron takes no payment; check for fraud (scenario 19) |
| Money sent by MoMo or Orange Money | The operator | They call the operator |

Never change an organization's roles, dates or content because one member asks.

## 5. Find the right article

1. Search the **Knowledge Center** with the words of the **message on the
   screen**, not with the person's description.
2. No result: use the feature's name in the [feature map](ZEB-OPS-TM-001-feature-map.md),
   which names the manual section.
3. Ask **Ask for help** the question as the person would, and open its
   **sources**. Never copy its answer without reading the source: it can be wrong.
4. Send an article only if the person may read it. A member cannot open an
   article for administrators.
5. Articles are in English. For a French speaker, write the steps in French, with
   the button names they see in French (French manuals:
   [organizations](../../01-platform/ZEB-PLT-UM-001-organization-admin-manual.fr.md),
   [members](../../01-platform/ZEB-PLT-UM-003-member-guide.fr.md),
   [POS](../../02-applications/pos/ZEB-POS-UM-001-user-manual.fr.md)).

No article covers the answer you had to find? Tell the person who maintains the
Knowledge Center. That is how the next request becomes easy.

## 6. The most common problems

**Account and sign-in**

| What they say | Fix |
| --- | --- |
| "Unable to sign in. Please check your email and password." | This message appears for every sign-in failure. Check in order: spelling of the email, capital letters in the password, their connection. There is only email and password, no sign-in with Google. Then send a reset |
| Forgot password | First the person: sign-in page, type the email address, **Forgot your password?** The page says a link was sent even when the address has no account. No email: Admin → Users → the account → **Reset Password**: an email "Reset your Zebron password" goes to the account's address. Check spam. Article: "Creating a Zebron account and signing in" |
| The reset email never arrives | Is it the right account? Is the daily email limit reached (Admin → Usage and costs)? Then escalate |
| "An account with this email address already exists" | They have an account: sign in, or reset |
| "I was signed in and the sign-in page opens" | The browser could not read the saved sign-in (busy computer). Zebron opens the page again once by itself. Ask them to open the address again before typing a password |
| "Partner access unavailable. Missing or insufficient permissions." although it worked before | Another Zebron tab may have lost its sign-in: close the other Zebron tabs, wait a few seconds, **Try Again**. If it stays, check their membership |
| Changed email address | Section 9 first (check identity), then a platform administrator changes it in Admin → Users. It changes the sign-in |

**Organization and roles**

| What they say | Fix |
| --- | --- |
| "The signed-in account does not match the email address…" | Sign out, then sign in with the invited address (**Use Another Account**) |
| "This invitation is no longer available" | Expired or cancelled: the organization sends a new one |
| "I do not see Administration" | It needs manager or above. Their organization decides |
| A new role does not work | Sign out and in |
| A removed role still works | Up to one hour on open pages. Urgent: escalate to disable the account |
| "*Name* is suspended" | Owners and administrators see the reason. A platform administrator checks Admin → Organizations |

**Learning**

| What they say | Fix |
| --- | --- |
| No certificate | Only a passed final exam gives one |
| **Complete and continue** is grey | A quick check answer is not right yet |
| "Your progress could not be saved" | Reload the page. If it repeats, escalate |
| A lesson is in English | Most courses are only in English; programs in two languages show **Lire en français** |
| A PowerPoint file is not added to **My documents** | The message says why, with a code (ZPLT-DOC-001 to 007): over 30 MB, a password, a damaged file, or 30 already today. Saving it as a PDF and adding the PDF always works. Code 007 from several people: pass it to the technical team |
| No **Write a review** | Half of the lessons must be done, in this language's copy. The course's own team can't review it |
| "Only you can see this review for now" | Zebron reads it first. A platform administrator decides at Admin → Reviews → Courses |
| "Remove this bad review" | Never for the stars. The team can reply; insults or private details: **Report** |
| ZPLT-REV-001 to 004 | Reload and try again. If it repeats, escalate with the code |
| "You can review this seller once you have written to them…" | They wrote by WhatsApp or phone, removed the item from the message, or have no answer yet. Ask them to write from the item's page and wait for the answer. For a service: **Contact** on its page |

**Jobs and hiring**

| What they say | Fix |
| --- | --- |
| Wrong country's jobs | Change the country at the top of the page |
| "This file is larger than 5 MB." | Save a smaller PDF |
| "You've already applied for this job." | One application per job. The employer has the first one |
| **No employment recorded for you yet** | The employer checks the email on the record; the person's email must be verified |

**The app, the phone, the community**

| What they say | Fix |
| --- | --- |
| An old page, a strange display | Press **Reload** when a new version is ready, or refresh |
| No phone notifications | Allow them in the browser or phone settings. iPhone: only in the installed app. Then **Send a test** |
| English while French is chosen | What people write stays as written. The admin area is only in English. Otherwise note the page and report it |
| **Waiting to send** | No connection: it leaves by itself. Do not sign out before, or it is lost |
| Microphone or camera refused | Padlock next to the address → allow |

## 7. Reading an error ID

`ZPLT-EMP-002` has three parts:

- **ZPLT**: the application (`ZPLT` platform, `ZPOS` till, `ZINV` assets and inventory, `ZEDU` EduCore, on staging only).
- **EMP**: the area.
- **002**: the problem.

| Error ID | Meaning | First step |
| --- | --- | --- |
| ZPLT-EMP-001 | The file did not finish uploading | Choose the file again |
| ZPLT-EMP-002 | Not a PDF or picture, or over 10 MB | Change the format or size |
| ZPLT-EMP-003 | Documents or checklist not loaded | Reload; sign out and in |
| ZPLT-EMP-004 | Document not saved | Only owners and administrators add documents; try again |
| ZPLT-EMP-005 | File cannot be opened | Reload; a manager does not open pay or ID files |
| ZPLT-EMP-006 | My employment not loaded | Reload; sign out and in |
| ZPLT-OFR-001 | A field of the offer letter is missing or wrong | Correct the field it names |
| ZPLT-OFR-002 | Only owners and administrators write the letter | Ask one of them |
| ZPLT-OFR-003 | Not at Offer, or no letter yet | Set **Offer**, or save the letter first |
| ZPLT-OFR-004 | Letter not loaded or saved | Try again; reload |
| ZPLT-OFR-005 | Letter may not be emailed now: daily limit, sender or address | Send it by hand, then **Mark as sent**; or tomorrow; or another sender |
| ZPLT-OFR-006 | The PDF cannot show a character (in brackets) | Change it, or **Print or save as PDF** |
| ZPLT-OFR-007 | Email not sent, or the letter changed meanwhile | Press Send again (never sent twice), or reopen the letter |
| ZPLT-INS-001 | Management dashboard not available | Wait a minute, **Refresh** |

Details of every ID:
[error catalogue](../../01-platform/ZEB-PLT-ERR-001-platform-error-catalogue.md).
Its diagnostic steps are for developers; you use "What the person can do".

Many messages have no ID yet: then the exact words are the search term. If the
first step fails twice, escalate with the ID.

## 8. Escalate: what, to whom, how

| Situation | To whom | When |
| --- | --- | --- |
| Someone in danger; sexual content with a minor; a credible threat | **Zebron owner**; emergency numbers to the person | At once |
| Personal data seen by the wrong person; a password or key exposed | **Zebron owner** | At once |
| Zebron or the POS down; sign-in fails for many | **Incident lead** (platform administrator on duty), who tells the owner: [SOP-002](../ZEB-OPS-SOP-002-incident-management.md) | At once |
| Till with sales that will not send | **Developer**, as urgent | At once |
| Police, court, lawyer, journalist | **Zebron owner**. Do not answer, do not send data | Same day |
| Reported post, group, item, service, person | **Moderator** (platform administrator): [SOP-002 Trust and safety](../../01-platform/ZEB-PLT-SOP-002-trust-safety-and-moderation.md) | Critical at once; otherwise the same day |
| Prices, contract, refund of a donation, partnership | **Zebron owner** | Next working day |
| Suspend, close or delete an account or organization | **Platform administrator**; the owner for an organization | After section 9 |
| A bug you can repeat, or the first step fails twice | **Developer** | Same day |

**What a good escalation contains** (internal note on the ticket)

```
What:      one sentence
Who:       one person / one organization / many
Page:      the address
Steps:     1. … 2. … 3. …
Expected:  …     Seen: exact message, error ID
When:      date, time, country
Device:    phone or computer, browser or app
Tried:     what you did, and the result; repeated on staging: yes / no
Ticket:    number
```

Then tell the person: "I have passed this to our technical team. I will write to
you here when I have news." Set **In progress**. You stay responsible for the
answer.

## 9. Privacy rules

1. **Never ask for a password or a code**, and never accept one. If someone sends
   one, tell them to change it at once and do not repeat it anywhere.
2. **Check who is writing** before you change or reveal anything: the request must
   come from the account's own email or from a signed-in ticket. A phone number or
   a name proves nothing.
3. **Open only what the ticket needs.** Being able to see a CV, an ID card, a pay
   document or a private group is not a reason to open it.
4. **Tell nobody about another person:** not whether they have an account, not who
   blocked them, not who reported them, not that someone is a separated member, not
   an employer's notes.
5. **An organization's data belongs to it.** Do not give one organization, or one
   member, information about another.
6. **Keep data in Zebron.** No customer data in personal WhatsApp, personal email,
   or an outside AI tool. **Reply on WhatsApp** is for answering, not for
   receiving documents.
7. **Screenshots:** hide names, emails and numbers before sharing. Training uses
   staging pictures only.
8. **Internal notes:** facts only. Write as if the person could read them.
9. **Never test with a real account** and never sign in as someone else.
10. **Deleting an account:** confirm by email what will be deleted and that it
    cannot be undone. If the person owns an organization, ownership is transferred
    first.
11. **A leak, even your own mistake, is told at once** (section 8). Hiding it is
    the only serious fault.

## 10. How to write the answer

- First line: you understood. Second: the solution, or the next step.
- Numbered steps, one action each, with the exact button names.
- One question at a time, except in the first request for details.
- Say what is not possible, and what they can do instead.
- Never blame the person, the organization or a colleague. Never promise a date
  or a feature.

**Skeleton**

> Hello {first name},
> {What you understood, in one sentence.}
> 1. {Step}
> 2. {Step}
> You should then see {result}. If not, answer here with a screenshot.
> {Your first name}, Zebron Support

## 11. Management dashboard questions

You may be asked for numbers. Learn module 16 first.

| Question | Where |
| --- | --- |
| How many visits today? | Period → **1 day (today)**; a visit appears after about 2 minutes. Days are UTC |
| Between two dates? | Period → **Custom dates…** → **Apply** (366 days at most) |
| Is this year better than last year? | **Compare periods** widget: **Customize → ⋮ → Settings** |
| Who signed up? | Sign-ups → **View records** → **Show more** |
| Who visited? | Nobody can know: visits are anonymous. **View days** gives counts |
| Why "—"? | Nothing to compare with, or the count could not be made |
| Is Zebron slow? | Speed widgets: green, amber, red |

**View records** shows names: do not copy them into a message or a slide.

### Subscription questions

No real customer has one yet. Support never records a payment: pass it to a
platform administrator with the invoice number and the reference.

| Question | Answer |
| --- | --- |
| I paid and still see To pay | Zebron records payments by hand. Ask for the invoice number, the day and the reference |
| Our applications are paused | The invoice is unpaid more than 7 days after its payment day. Nothing is deleted; they come back when the payment is recorded |
| Where is my receipt? | **Administration → Contract & Billing → Invoices and receipts** |
| Can I pay in Zebron? | No. Pay as written under **How to pay** |
| Someone asks me to pay another number | Do not pay. The right way is only the one in Contract & Billing. Tell Zebron |

### Assets & Inventory questions

For organizations Zebron has switched it on for:

| Question | Answer |
| --- | --- |
| I do not see Assets and inventory | The owner requests it in **Contract & Billing → Applications**. A member sees only **My equipment** |
| Who has the laptop DS-LAP-0001? | Only managers and above see it. Do not tell anyone else |
| Not found in this organization (ZINV-TAG-002) | Scan again, or type the tag. A manager can add the item |
| This tag belongs to another organization (ZINV-TAG-003) | Correct: nothing about it is shown. Never say which organization |
| The camera does not start (ZINV-TAG-004) | Allow the camera for the site, or type the tag |
| The labels do not match the sheet | Print at 100%, without "fit to page"; paper A4, 3 × 8, 70 × 37 mm |
| The tag printed on the till printer faded | Receipt paper fades and is not sticky. Print it again (**Replace damaged tag**) on an A4 label sheet |
| Delete an item added by mistake | Not possible. Correct it, or an administrator takes it out of use |
| The person left and the list is still open | Something is not taken back, or a licence seat is not free: **Returns** |
| Is the book value right for tax? | It is a management estimate. Their accountant decides |

**Stock, counts and refunds**, for organizations with Assets & Inventory (refunds also
with Zebron POS alone):

| Question | Answer |
| --- | --- |
| Answers are still on this phone (ZINV-CNT-002) | Connect, wait for **Everything is saved and sent.** **Never tell them to sign out or clear the browser**: the answers would be lost |
| This count is closed (ZINV-CNT-001) | A manager finished or cancelled it. **Go on counting** opens a finished count again until it is approved |
| The count shows a difference for something just sold | Is a till offline? Bring it online, then **Work it out again** before approving |
| The stock is below zero | More was sold than recorded, usually a delivery nobody entered. Look under **What happened at …** |
| Only … in stock here (ZINV-STK-003) | They take away more than is recorded. Count or correct first |
| Someone recorded a wrong delivery | Nothing is deleted. **Correct the stock** |
| The refund is refused (ZINV-RFD-004) | The sale is still on an offline till. Bring that till online |
| You may not use the till (ZPOS-DEV-001) | A manager ticks **Can use the till** on their line in **Staff & Access Management** |
| This device is not a till yet (ZPOS-DEV-002) | A manager signs in on that device and approves it. No manager can come: an administrator or owner uses **⋮ → Tills → Switch the check off**. **Never tell them to clear the browser**: unsent sales would be lost |
| This till is on another device now, or this device is blocked (ZPOS-DEV-003, 004) | **⋮ → Tills** says who did it and when. Leave the old device online until its sales are sent. Other numbers: ZEB-POS-ERR-001 |
| Receipts suddenly start at C1B-000001 | Intended: the till moved to another device |
| A ticket **Till C1, …: printer** | Sent from the till. Read **Can you still sell?**, then refused sales and the last error (ZEB-POS-ERR-001). Refused above 0: section 8, and **nobody clears the browser**. The shop's printer or internet is for its manager |
| "My report never arrived" | **Unsent sales → Reports not sent** on that till: it waits for the internet or for its author, or the shop reached 10 an hour. **Send now** |
| **Performance** differs from the Z report | Choose the same day and the same till. Sales that arrived after the close are the difference: the list says so. Anything else: escalate with the store, the day and both totals |
| **Performance** shows "no comparison" | Intended: no figures for all of those dates |
| **Performance** lacks the last sales | It stops at the last full hour. Later sales: the **Journal**. Is a till offline? Bring it online |
| The **Journal**, **Mobile money** or **Close the day** shows other hours than my phone | Intended: they are the shop's. The page says so at the bottom. Receipts show the time of the device that prints them |
| A picture does not show on a till | Is that till online? It downloads pictures a few seconds after it opens and tries again after some minutes. If no till shows it, open the product: was a picture added? Selling never needs it |
| The picture is refused (ZINV-STK-016) | Another JPEG, PNG or WebP picture. A photo taken with the phone's own camera works |
| Where do I change the picture or the names? (ZINV-STK-017) | Linked to the catalogue: **Assets and inventory → Stock**. Not linked: the till, **Products** |
| The till shows a product in the wrong language | The product has only one name. A manager adds the other |
| The stock number is not the sum of what happened | Escalate as urgent, with the item and location. Do not correct it first |

**Map and tickets about equipment:**

| Question | Answer |
| --- | --- |
| Report a problem is refused (ZINV-TKT-003) | The item is no longer in the member's name. Reload **My equipment**; they can write a ticket without the item |
| Nothing is affected, but the shop stopped | Nobody linked the items. A staff member adds the relationships |
| The map does not show everything | It stops at 150 items and 25 links per item. **Centre here** on another item, or open its page |
| I cannot see people on the map | Only managers and above see them |
| I cannot link an eleventh item (ZINV-TKT-002) | At most 10 per ticket. Open a second ticket |
| A ticket came to us with equipment on it | You see the names only. Ask the organization's manager for anything else; never ask for access to their register |

**Requests, orders and deliveries**:

| Question | Answer |
| --- | --- |
| I cannot send my request (ZINV-REQ-003) | Nobody else may approve that amount. An administrator changes **Rules → Approvals**, or gives another person the role. An owner alone uses **Stock → Receive stock** |
| My request has been waiting for days | Open it: **Approval** says who it waits for. Zebron sends one notification and no reminder; ask that person |
| I am a manager and cannot approve (ZINV-REQ-001, -002, -006, -008) | It is their own request, above their limit, for a higher role, or for another location. The message says which |
| The supplier did not get the order | Zebron does not send it. Download the PDF and send it |
| Change an issued order | Not possible. **Cancel the order** if nothing arrived, then order again from the request |
| The order total is refused (ZINV-PO-004) | It is above what was approved. Lower it or make a new request |
| No VAT on the PDF | Zebron does not calculate it. Write it in the conditions |
| The wrong quantity was received | A delivery is never changed. **Correct the stock** |
| The delivery was saved twice | Escalate as urgent with the delivery numbers (RC-…) and the order |

**Help desk**:

| They say | Answer |
| --- | --- |
| I do not see **Help desk** | It is for managers and above. Everyone finds **Ask for a service** under **Requests** |
| There is no service to ask for | A manager adds them: **Help desk → Services** |
| A ticket is not in the response times | Zebron Support answers it, or it was closed before the times were switched on. Only tickets the organization answers itself count |
| The ticket is late although we answered | An internal note is no answer; and there is a second time, until it is **Solved** |
| My change waits and nobody can approve it (ZINV-CHG-003) | An administrator changes **Rules → Help desk**, or gives somebody the role |
| ZINV-CHG-004 when approving | Links changed since it was sent. Read the new list, approve again |
| We solved the problem, the tickets are still open | Intended: answer each person |
| A ticket could not be sent, and you suspect the response times | They never stop a ticket. Look for the error of the ticket itself |

**Reminders, automatic rules, invoices, found items**:

| Question | Answer |
| --- | --- |
| I got no reminder by email | Reminders are only in Zebron: one notification each morning, and **Reminders** |
| The rules stopped (ZINV-AUT-002) | More than 500 runs today. They start again tomorrow. An administrator adds conditions to the rule that ran most: **What the rules did** |
| Nobody was told that the server went to repair | Is the service linked to the server? Has it a **Person responsible** with a Zebron account in the organization? |
| The rule prepared no purchase request | The product needs a cost price and a link to the catalogue. The person who saved the rule must still be a manager or above |
| The invoice is refused (ZINV-INV-002) | That number is already recorded for this supplier: open the order named in the message |
| The invoice does not match | The page says why. Goods still to arrive: **Check again** later. Else an administrator decides |
| Is the book value right for tax? | No, it is an estimate |
| Somebody found an item and wrote to Zebron | Do not say whose it is. Ask the finder to scan the tag again, or pass the message to the organization's owner |

### EduCore questions (staging only)

EduCore is not on zebron.org. If a customer asks for it: it is not offered yet; pass the
contact to the Zebron owner.

| Question | Answer |
| --- | --- |
| I am an administrator and see no pupil (ZEDU-ACC-002) | Correct. A role in the school is needed: the owner or head gives it under **Settings → People** |
| I am a teacher and see no class | The head ticks the classes of this school year |
| The number is already used (ZEDU-PUP-002) | Leave the number empty, or correct it. Pupils who left keep theirs |
| I am a teacher and Marks says my role does not allow it (ZEDU-ACC-002) | The head opens the teacher under **Settings → People** and presses **Save** |
| I cannot change a mark (ZEDU-MRK-002) | The term is closed. The head opens it again, with a reason. Support never changes a mark |
| A mark on a printed report card is wrong | The head opens the term again with a reason, the mark is corrected, the term closed, and the class published again: version 2. Support never changes a card |
| There is no button **Publish** | The term is open, or nothing changed since the last version |
| Announcements, clubs or the library are empty on Home (EduCore) | Nothing is entered yet. The owner, head or registrar does it under **School life** |
| Discipline and conduct says "No school rules published yet." (EduCore) | The rules come from **About our school → School rules**. The owner, an administrator or a named editor writes one on each line and presses **Publish**; a draft does not show |
| A parent's code does not work (ZEDU-POR-002, EduCore) | Check code and number on the paper, then a new invitation from the school. Never ask for the code, never say which of the two is wrong |
| A parent waits after typing the code (ZEDU-POR-005, EduCore) | The office confirms under **Pupils → Links to confirm**. Support never confirms |
| A parent asks why they no longer see their child (ZEDU-POR-004, -011, EduCore) | Only the school decides. Do not say why; send them to its office |
| A parent does not see the new report card (EduCore) | The head presses **Show to parents** under **Marks → Report cards**, again after each new version |
| A block is missing on Home (staging only) | The school arranged its page: the owner or head opens **Arrange this page** and looks at **Who sees it**. A block without anything to show is hidden from staff |
| Fees of the school year is not up to date | It is worked out once an hour at most; the time is under the numbers. **Who owes** is always up to date |
| Where does the school write its mission and vision? | **About our school**, on the dashboard and in EduCore's tabs. Owner, administrators and the editors they name write it |
| Staff do not see what was written on About our school | It is a draft: the editor presses **Publish**. Or the section is hidden or for the editors only, or the whole page is switched off (**Show this page to staff**) |
| My stock is gone, or my sales are wrong, and there is a yellow band | They are in the demo. **Go to my organization**. What they typed in the demo cannot be moved |
| The demo says ZPLT-DEM-002, 003 or 004 | 002: wait a minute. 003: **Switch on** again. 004: the demo space is off in the Control Center |
| The demo has no school, or a parent cannot be invited there (EduCore, staging only) | No school: the demo is older; **Administration → Demo → Start again**. Inviting is always refused in a demo (ZPLT-DEM-001) |
| The demo till says ZPOS-DEM-001, 002 or 003 | 001: the wrong address; use the button under the message. 002: the demo is off, or staff may not use it. 003: wait a minute, then reload |
| My practice sales are gone from the demo till | Someone chose **Start again** or **Switch off**. Ask whether the screen had the yellow band. Without the band it is the real till: treat it as urgent |
| A shop's link says it does not take orders now (staging only) | The manager did not tick **Receive orders**, or Zebron switched online orders off |
| A customer cannot send an order (staging only) | The message says why, with a number ZORD-… (ZEB-PLT-ERR-001): closed or paused, product gone, price changed, 3 open orders, blocked by the shop. Nothing was ordered |
| An order disappeared before the shop answered (staging only) | No answer within 15 minutes of opening hours: **Finished orders**. Check that the managers receive notifications |
| The customer's code is refused (staging only) | They read it again from **My orders**. Only the customer sees it; support cannot give it |
| A customer wants money back for an order (staging only) | Zebron took none. The shop and the customer settle it |
| I cannot change About our school (ZPLT-ABT-001) | The owner or an administrator names the person under **Who may edit this page** |
| I do not see the card **My work** | It needs the Staff role or higher in that organization |
| A colleague is not in the list when I give a task | The person is a member, not staff. A manager gives them the Staff role, if they work there |
| My work says "Could not be read just now" | One application did not answer; the rest is complete. If it stays, escalate with the name in the message |
| Staff: I see no appointments ("Your sign-in email isn't on any staff entry") | A manager opens the gear on **Appointments** → **Staff**, clicks **Name** and chooses the person: the sign-in email is filled in. Then **Save**. Not in the list? They need the Staff role in the organization |
| Staff: no reminder before my appointment | It comes 15 to 20 minutes before, only for **confirmed** appointments, to the person booked, and not once **Arrived** is pressed. Check the sign-in email under **Staff** and that the person still has the Staff role. On the phone: phone notifications on, **Bookings** on |
| Delete a pupil | Not possible from the screen. **Mark as left**, reason **Added by mistake** |
| A teacher sees another class | Escalate as urgent (security), with the school and the class, without names of pupils |

### Risk It or Keep It questions (closed until its questions are checked)

| Question | Answer |
| --- | --- |
| My connection failed and I lost | The clock is on the server and goes on. Support cannot give a game or points back |
| I closed the page while choosing. Are my points gone? | No. They are kept and count in the ranking |
| I cannot start a fourth game (ZPLT-RSK-006) | Three games a day. The new day begins at midnight, Cameroon time |
| "This game is for people of 15 and over" (ZPLT-RSK-004) | The age given once stays. Support does not change it |
| I scored in every game, why is my total lower? | Only the best game of each day counts, and the four best days of the week |
| I have seen this question before | After about ten days of playing every day, the easy questions begin to come back |
| What can I win? | A place in the ranking. The points are worth no money |
| A question is wrong | **Report this question**, under the answer. Tell a platform administrator the same day |

### Quiz of the Week questions

| Question | Answer |
| --- | --- |
| I made a mistake, let me answer again (ZPLT-QUZ-005) | One try for everyone. Support cannot reopen it |
| I sent my answers and see no score | Nobody sees a score before closing. It appears about 10 minutes after |
| A question is wrong | **Report this question**, under it, once the quiz has closed. Tell a platform administrator the same day |
| "This quiz was corrected a moment ago" (ZPLT-QUZ-053) | Nothing was sent. The page now shows the corrected questions: read them again and answer |
| How many right answers earn the badge? | The page of the quiz says it, before the questions. It can differ from quiz to quiz |
| I press **Quiz** and see a list | Two or more quizzes are open. Press **Play the quiz** beside one; **Done** means it is already answered |
| Does the sponsor see my answers? | No. A sponsor receives totals only, never names, answers or scores |
| Why did my streak not grow? | Only the Quiz of the Week counts for it. Another quiz gives its own badge |
| Where is my prize? | Prizes are not switched on. Say so, and promise no date |
| Why can I not pick a number (ZPLT-QUZ-017)? | It takes every answer right, 15 years or older, living in Cameroon, and not being Zebron staff. The badge stays |
| My number is used by another account (ZPLT-QUZ-011) | One account per number. Escalate; never say whose account it is |
| Who is behind this nickname? | Never say. A nickname can be reported with the flag beside it |
| My account is being checked (ZPLT-QUZ-018) | Escalate to a platform administrator, without guessing the reason |

## 12. Scenarios

Cover the answer, decide aloud (safety, owner, priority, next step), then
compare. All names are invented.

### 1. Forgotten password

**Request (ticket, guest):** "I can't get into my account any more, I forgot my
password."

**Triage:** Zebron, Account & sign-in, normal.

**First:** did they try **Forgot your password?** on the sign-in page? If not, tell them
how. If no email came, do it for them:

**Model answer:** "Hello Awa, I have sent an email named *Reset your Zebron
password* to the address of your account. Open it and choose a new password. If you
do not see it within a few minutes, look in your spam folder. Never send us your
password."

**You do:** check that the ticket's email is the account's email, then Admin →
Users → **Reset Password**. The reset goes only to the account's address, so it is
safe even if someone else asked.

### 2. "I no longer have that email address"

**Request:** "My old email is closed. Change my account to this new one."

**Triage:** Zebron, Account & sign-in, high: this is how accounts are stolen.

**Model answer:** "Hello Paul, I can help, but I must first be sure the account is
yours. Are you still signed in on a phone or computer? If so, open a ticket from
there (your profile → Support tickets) and give the new address. We never need your
password."

**You do:** change nothing on the word of an email. With a signed-in ticket, pass
it to a platform administrator. Without one, ask the Zebron owner how to verify.

### 3. The invitation shows another address

**Request:** "I clicked my school's invitation and it says the signed-in account
does not match."

**Triage:** Zebron can explain; normal.

**Model answer:** "Hello Brice, the invitation was sent to another address than the
one you are signed in with. 1. Press **Use Another Account**. 2. Sign in with the
address that received the email, or create an account with it. 3. Press **Accept
Invitation**. To use your present address instead, ask your school to invite that
one."

**You do:** do not say which address was invited; the person has the email.

### 4. "Make me a manager"

**Request:** "I am the new manager of my company, please give me the manager role."

**Triage:** the organization's. Normal.

**Model answer:** "Hello Carine, roles are given by your organization, not by
Zebron. Ask an owner or administrator: they open **Administration → Staff & Access
Management** and use the **Role** menu next to your name. It works at once; if not,
sign out and in again."

**You do:** never change the role. If they say nobody is left who can, escalate to
a platform administrator, who checks the organization's application.

### 5. A dismissed employee still has access

**Request (owner, urgent):** "I removed someone an hour ago and they are still
reading our pages!"

**Triage:** Zebron, security, urgent.

**Model answer:** "Hello, I am treating this now. A page that was already open can
keep the old access for up to one hour. We are asking for the account to be blocked
immediately. Please confirm the person's email in this ticket."

**You do:** check that the requester is an owner or administrator and that the
person shows as deactivated. Escalate at once to a platform administrator to disable
the account. Remember that this blocks the person on all of Zebron: the
administrator decides and undoes it later.

### 6. Organization suspended

**Request:** "Our whole team sees 'is suspended'. We are losing money."

**Triage:** Zebron, urgent, but not a bug.

**Model answer:** "Hello Mr. Talla, your data is safe. The reason is shown on that
page to your owners and administrators. I am passing your request to the person who
can review it, and will write to you here."

**You do:** read the reason in Admin → Organizations. Do not reactivate, and do not
tell a simple member the reason. Escalate to the owner.

### 7. Application pending for a long time

**Request:** "We applied for our association last week. Nothing."

**Triage:** Zebron, organization success, normal.

**Model answer:** "Hello, open **View application status**: it shows the present
step. If it says *Draft*, choose **Submit Application**. If it says *Submitted* or
*Under Review*, we have it, and I have reminded the team."

**You do:** look at Admin → Organizations → Applications. If it stays on Approved or
Provisioning, escalate: the setup stopped and a platform administrator uses
**Recover Provisioning**.

### 8. No certificate

**Request:** "Course at 100 % and no certificate!"

**Triage:** Zebron, normal.

**Model answer:** "Hello Fatou, well done for finishing the lessons. The certificate
comes after the **final exam**. Open the course, press the final exam at the end,
and once you pass, the certificate is on **My learning**."

**You do:** first check that this course has a final exam. If it has none, say so:
it gives no certificate.

### 9. Failed certification three times

**Request:** "I am blocked from the exam. Give me one more try, please."

**Triage:** Zebron, normal. The rule is the same for everyone.

**Model answer:** "Hello Eric, after 3 attempts there is a wait of 7 days, then you
can try again. Use the time: **Review with flashcards** on each course page repeats
the questions. I cannot shorten the wait, but I am here if a lesson is unclear."

**You do:** no exception. Escalate only if the counter seems wrong.

### 10. A deadline to move

**Request (sent to Zebron):** "I was ill, can you extend my assignment to Friday?"

**Triage:** the organization's. Normal.

**Model answer:** "Hello Nadège, I hope you are better. Your training organization
sets the due dates. Write to it: **Help & Support → Open a request → Your
organization**. Your work so far stays saved."

**You do:** resolve. Do not write to the teacher yourself.

### 11. The wrong country's jobs

**Request:** "I live in Yaoundé and I only see jobs in America."

**Triage:** Zebron, normal.

**Model answer:** "Hello Serge, press the button with the country and language at
the top of the page, open **Country** and choose **Cameroon**. On a phone it is in
**⋯** at the bottom. The job board then shows Cameroon. No job you like today?
**My jobs → New alert** writes to you when one arrives."

**You do:** resolve.

### 12. "Did I get the job?"

**Request:** "I applied two weeks ago on Zebron. It says In review. What did they
decide?"

**Triage:** the employer's. Normal.

**Model answer:** "Hello Rose, *In review* means the employer is looking at your
application. Only the employer decides, and Zebron does not know the result before
you. Follow it on **My jobs → My applications**. If you are invited to an interview,
you will get an email."

**You do:** never look at or mention the employer's notes or detailed status. For a
job at Zebron itself, pass it to the jobs team.

### 13. CV refused

**Request:** "Impossible to send my CV, it says choose a PDF or Word file. I took a
photo of it."

**Triage:** Zebron, high if the deadline is today.

**Model answer:** "Hello Ibrahim, the CV must be a PDF or Word file of 5 MB at most.
On your phone, open the photo, choose **Print**, then **Save as PDF**. Go back to the
job, press **Choose file** and take the PDF."

**You do:** do not accept the CV by email to send it for them.

### 14. Employee sees no contract

**Request:** "My boss says my contract is on Zebron. I see *No employment recorded
for you yet*."

**Triage:** first the employer; normal.

**Model answer:** "Hello Linda, your record appears when it carries the same email
you sign in with, and that email is verified. Ask your employer which email is on
your record under **Employees**, and to correct it if needed. Then reload **My
employment**."

**You do:** do not open the organization's records to check, and do not say whether
a record exists. If the email is right and verified, escalate.

### 15. Manager cannot see an ID card

**Request:** "Bug: I am manager and the ID document of my employee has disappeared."

**Triage:** not a bug. Normal.

**Model answer:** "Hello, nothing has disappeared. Pay and ID documents are shown
only to owners and administrators, to protect employees. If you need one, ask an
owner or administrator of your organization."

**You do:** resolve.

### 16. Offer letter, ZPLT-OFR-003

**Request (organization administrator):** "The letter refuses to save: *Set the application to
Offer first (ZPLT-OFR-003)*."

**Triage:** Zebron explains; normal.

**Model answer:** "Hello Marc, the application is at another status. Set it to
**Offer**, then press **Save letter** again. Then send it: press **Send by
email**, or print it, send it yourself and press **Mark as
sent**."

**You do:** resolve. If the person is a manager, the ID is ZPLT-OFR-002 instead: only
owners and administrators write the letter.

### 17. No phone notifications on iPhone

**Request:** "Notifications never arrive on my iPhone."

**Triage:** Zebron, normal.

**Model answer:** "Hello Sandrine, on iPhone they work only in the installed app.
1. Open zebron.org in **Safari**. 2. **Share → Add to Home Screen → Add**. 3. Open
Zebron from the new icon. 4. Bell → **⋮ → Notification settings → Turn on**, and
allow. 5. **Send a test**."

**You do:** if the test fails, ask about Focus mode and the phone's settings.

### 18. "Why can't I write to Kevin?"

**Request:** "The button to write to Kevin no longer works. Did he block me?"

**Triage:** Zebron, normal; privacy.

**Model answer:** "Hello, each member chooses who may write to them, and we do not
share anyone's settings. If you cannot start a chat with someone, it is not possible
at the moment."

**You do:** do not look it up. If the person insists on finding Kevin elsewhere, or
if Kevin wrote to support too, tell a moderator.

### 19. Fraud in Market

**Request:** "I sent 85,000 FCFA by Orange Money for a phone. The seller no longer
answers. Refund me!"

**Triage:** safety and money: high. Moderation.

**Model answer:** "Hello Jean, I am sorry. Zebron takes no payment, so we cannot
refund you, but act quickly. 1. Call Orange Money now and report the transfer.
2. Keep the messages and the transfer SMS. 3. File a complaint with the police.
4. Open the item and press **Report this item → Scam or fraud**. Send me its address:
our moderation will review the seller today."

**You do:** escalate to a moderator with the address. Do not give the buyer the
seller's phone number, name or address. If the police write, the owner answers.

### 20. A teenager receives indecent messages

**Request:** "A man sends dirty photos to my 15-year-old daughter on RondConnect."

**Triage:** critical. At once.

**Model answer:** "Thank you for telling us; we are treating this now. If your
daughter is in danger, call the police (117 in Cameroon, 911 in the United States).
Please block the person (**⋮ → Block** in the chat), do not delete the conversation,
and do not send us the pictures. Give me only the name on his profile."

**You do:** call the Zebron owner and a moderator at once. Never open, copy or
forward the pictures. Write only the account and the time.

### 21. "Who reported me?"

**Request:** "My post was removed. I demand to know who reported it."

**Triage:** moderation. Normal.

**Model answer:** "Hello, we never say who reports a post. A moderator reviewed it
under our Community Standards. If you think the decision is wrong, explain why here:
another person will review it."

**You do:** pass the appeal to a moderator other than the first.

### 22. Till offline, red sale

**Request (shop owner, by phone):** "Eight sales in red, *Refused by the server*. My
technician wants to reset the browser."

**Triage:** money at risk: urgent.

**Model answer:** "Please do not reset anything and do not clear the browser: the
sales are kept on this till. 1. You or a manager sign in **on this till**. 2. Press
the counter in the top bar, then **Check and send now**. 3. If they stay red, press
**Export** and keep the file. You can continue to sell. I am calling our technical
team now."

**You do:** escalate at once with the store, the till name, the exact message, the
time and the number of sales. Call back.

### 23. MoMo payment not received

**Request:** "Zebron POS recorded 20,000 F of MoMo, but nothing arrived in my
account."

**Triage:** the shop and the operator. Normal.

**Model answer:** "Hello, the till records the reference typed by the cashier; it
does not confirm the payment with MTN. Open **⋮ → Mobile money**, choose the day,
compare with your MTN statement, and mark the payment **Disputed**. Then contact MTN
with the reference. Before finishing a sale, the cashier must always see the
customer's SMS."

**You do:** resolve once understood.

### 24. A closed day with a mistake

**Request:** "I typed 50,000 instead of 500,000 when closing. Correct it."

**Triage:** Zebron, normal.

**Model answer:** "Hello, a day close can never be changed, by you or by us: that is
what makes it reliable. Write the explanation on the signed Z report, and keep it
with your counting sheet. For the next close, the note field is there for this."

**You do:** do not ask a developer to change it.

### 25. Customer cannot book a time

**Request (salon):** "My page is online but customers see no time on Saturday."

**Triage:** Zebron explains; high if all bookings are blocked.

**Model answer:** "Hello Mireille, in **Online booking** settings check: 1. **Hours**:
is Saturday open, and not a closed date? 2. **Staff**: does the person work on
Saturday? 3. **Services**: does someone offer the service? 4. The booking rules:
minimum notice and how far ahead. Then press **Save** and open **Open booking
page**."

**You do:** repeat it on staging. If all is right, escalate with the page address.

### 26. Email from an organization does not arrive

**Request:** "Our invitations have not been arriving since this morning."

**Triage:** maybe many people: high. Check the size first.

**Model answer:** "Hello, I am checking on our side. Meanwhile, look in the spam
folder and, next to the invitation, use **Share invite on WhatsApp**: the link works
the same way, with the invited address."

**You do:** Admin → Usage and costs: is the daily limit (100 for all of Zebron)
reached? Are other tickets saying the same? If yes, it is an incident: escalate to
the incident lead.

### 27. Ten tickets in five minutes

**Request:** ten people write: "Page does not load", "I cannot sign in".

**Triage:** incident. Urgent.

**Model answer (the same for all, once the incident lead agrees):** "Hello, some
people cannot open Zebron at the moment. Our team is working on it. There is nothing
to do on your side. I will write to you here when it works again."

**You do:** open zebron.org in a private window, note the time of the first ticket,
call the incident lead, do not search alone. Do not guess at a cause or an end time.
When it is over, write to each person.

### 28. A page shows another person's data

**Request:** "I opened my documents and I see somebody else's CV!"

**Triage:** personal data: critical.

**Model answer:** "Thank you for telling us at once. Please close the page, and do
not share or keep what you saw. Tell me the page address, the time, and whether you
use a shared computer. We are looking at it now."

**You do:** call the Zebron owner at once (SOP-002, SEV-1). Do not ask for a
screenshot of the CV. A shared computer where someone forgot to sign out is a common
cause, but the incident lead decides that, not you.

### 29. "Delete my account"

**Request:** "Delete everything you have on me."

**Triage:** Zebron, normal; privacy.

**Model answer:** "Hello Alain, I can pass this on. To be sure it is you, please open
the ticket while signed in (your profile → Support tickets). Deleting is final: your
profile, courses, certificates and posts cannot be brought back. Records kept by an
organization, such as an employee file, belong to that organization. Do you confirm?"

**You do:** wait for the clear yes in a signed-in ticket. If they own an
organization, ownership is transferred first. Then pass it to a platform
administrator. Any doubt about what must be kept: the owner.

### 30. A journalist, a policeman

**Request:** "I am an inspector. Send me the messages of this member today."

**Triage:** legal. Owner.

**Model answer:** "Hello, I have received your request and passed it to the person
responsible at Zebron, who will answer you."

**You do:** nothing else: do not confirm that the member exists, do not send data.
Tell the owner the same day.

### 31. Numbers for a meeting

**Request (colleague):** "Send me the visitors of November, with their names, and
compare with last year."

**Triage:** internal; normal.

**Model answer:** "Visits have been counted only since 22 December 2026, and they are
anonymous, so there are no names and nothing for November. I can give you sign-ups,
applications and enrolments for November, compared with last year."

**You do:** use **Compare periods**. Give totals, not the list of names.

### 32. A feature that does not exist

**Request:** "When does your stock management come out? I am ready to pay."

**Triage:** suggestion, sales; low.

**Model answer:** "Hello, thank you for your interest. It is not available today and
I cannot give a date. May I note your need? How many products and shops do you have?
We will contact you when it is ready."

**You do:** pass the contact to the Zebron owner. Do not offer Zebron POS instead:
it is not offered to customers yet (feature map, POS note).

## 13. Final check for tech support

Without documents, in 15 minutes:

1. Say the five steps in order.
2. Name four situations that go to the Zebron owner at once.
3. Give the parts of `ZPLT-EMP-002` and its first step.
4. Give six rules of section 9.
5. Write a good escalation for scenario 22.

Then answer six scenarios chosen by the trainer: three in writing, three by voice,
at least two in French. Marking: [trainer guide](ZEB-OPS-TM-004-trainer-guide.md) §6.

**Answers:** 1. safety, whose request, understand, find and try, answer and close.
2. Danger to a person or a minor, personal data exposed, police or court, a
credible threat (also: an exposed key). 3. Platform, employees, problem 2: change
the file's format or size. 4. Section 9. 5. Section 8's form, with store, till,
number of sales, exact message, and "nothing was cleared".

## 14. Related documents

- [ZEB-PLT-ERR-001](../../01-platform/ZEB-PLT-ERR-001-platform-error-catalogue.md) Platform error catalogue
- [ZEB-OPS-SOP-002](../ZEB-OPS-SOP-002-incident-management.md) Incident management
- [ZEB-PLT-SOP-002](../../01-platform/ZEB-PLT-SOP-002-trust-safety-and-moderation.md) Trust, safety and moderation (draft)
- [ZEB-PLT-UM-002](../../01-platform/ZEB-PLT-UM-002-platform-admin-manual.md) Platform administrator manual
- Knowledge Center: "Getting help: support tickets", "Troubleshooting access and
  roles", "Organization admin FAQ"

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Zebron platform team (written with Claude) | First draft |
| 1.0 | 2026-12-23 | Zebron platform team (written with Claude) | Approved by the Zebron owner |
| 1.1 | 2026-12-23 | Zebron platform team (written with Claude) | Zebron POS: not to be offered to customers yet (decision of the Zebron owner) |
| 1.2 | 2026-12-23 | Zebron platform team (written with Claude) | Error IDs `ZINV` and likely questions about Assets & Inventory (staging only) |
| 1.3 | 2026-12-23 | Zebron platform team (written with Claude) | Course reviews (staging only) |
| 1.4 | 2026-12-23 | Zebron platform team (written with Claude) | Assets & Inventory is on zebron.org. Owner approval needed |
| 1.5 | 2026-12-23 | Zebron platform team (written with Claude) | Questions about stock, counts and refunds (staging only). Owner approval needed |
| 1.6 | 2026-12-23 | Zebron platform team (written with Claude) | Stock, counts and refunds are on zebron.org. Owner approval needed |
| 1.7 | 2026-12-23 | Zebron platform team (written with Claude) | Questions about the map and tickets about equipment (staging only). Owner approval needed |
| 1.8 | 2026-12-23 | Zebron platform team (written with Claude) | What ZEB-PLT-RN-097 released is no longer marked as being tested. Owner approval needed |
| 1.9 | 2026-12-23 | Zebron platform team (written with Claude) | Questions about requests, orders and deliveries (staging only). Owner approval needed |
| 1.10 | 2026-12-23 | Zebron platform team (written with Claude) | What ZEB-PLT-RN-100 released is no longer marked as being tested. Owner approval needed |
| 1.11 | 2026-12-23 | Zebron platform team (written with Claude) | Questions about reminders, automatic rules, invoices and found items. Owner approval needed |
| 1.12 | 2026-12-23 | Zebron platform team (written with Claude) | Questions about the help desk. Owner approval needed |
| 1.13 | 2026-12-24 | Zebron platform team (written with Claude) | Questions about pictures and names of products. Owner approval needed |
| 1.14 | 2026-12-26 | Zebron platform team (written with Claude) | Error IDs `ZEDU` and questions about EduCore (staging only). Owner approval needed |
| 1.15 | 2026-12-26 | Zebron platform team (written with Claude) | Questions about sales performance. Owner approval needed |
| 1.15 | 2026-12-26 | Zebron owner | Approved 1.15 ("i approve") |
| 1.15 | 2026-12-26 | Zebron owner | Approved 1.2, 1.4 to 1.14 ("Approve them all") |
| 1.16 | 2026-12-26 | Zebron platform team (written with Claude) | The hours of the till's journal. Owner approval needed |
| 1.17 | 2026-12-26 | Zebron platform team (written with Claude) | PowerPoint files in My documents. Owner approval needed |
| 1.17 | 2026-12-26 | Zebron owner | Approved 1.16 to 1.17 ("Approve both") |
| 1.18 | 2026-12-26 | Zebron platform team (written with Claude) | The shop's hours in Mobile money and Close the day too. Owner approval needed |
| 1.18 | 2026-12-26 | Zebron owner | Approved 1.18 ("Approve both") |
| 1.19 | 2026-12-26 | Zebron platform team (written with Claude) | EduCore: two questions about marks (staging only). Owner approval needed |
| 1.20 | 2026-12-27 | Zebron platform team (written with Claude) | EduCore: two questions about report cards (staging only). Owner approval needed |
| 1.21 | 2026-12-27 | Zebron platform team (written with Claude) | Questions about the Quiz of the Week (staging only). Owner approval needed |
| 1.22 | 2026-12-27 | Zebron platform team (written with Claude) | The weekly quiz is on zebron.org (ZEB-PLT-RN-146), prizes off. Owner approval needed |
| 1.23 | 2026-12-27 | Zebron platform team (written with Claude) | Three questions about the page About our school (staging only). Owner approval needed |
| 1.24 | 2026-12-27 | Zebron platform team (written with Claude) | About us / About our school is on zebron.org (ZEB-PLT-RN-149). Owner approval needed |
| 1.25 | 2026-12-27 | Zebron platform team (written with Claude) | Four questions about approved tills (staging only). Owner approval needed |
| 1.26 | 2026-12-28 | Zebron platform team (written with Claude) | Questions about My work (staging only). Owner approval needed |
| 1.27 | 2026-12-31 | Zebron platform team (written with Claude) | Approved tills and **Can use the till** are on zebron.org. Owner approval needed |
| 1.27 | 2026-12-31 | Zebron owner | Approved 1.19 to 1.27 ("approve the updated manual and staff training") |
| 1.28 | 2026-12-31 | Zebron platform team (written with Claude) | My work is released. Approved by the Zebron owner on 1 January 2027 |
| 1.29 | 2026-12-31 | Zebron platform team (written with Claude) | §6: corrected, there is no sign-in with Google; the new article on accounts. Approved by the Zebron owner on 1 January 2027 |
| 1.30 | 2026-12-31 | Zebron platform team (written with Claude) | Questions about staff appointments and the reminder (staging only). Approved by the Zebron owner on 31 December 2026 |
| 1.31 | 2026-12-31 | Zebron platform team (written with Claude) | §6 and practice 1: people use **Forgot your password?** first. Approved by the Zebron owner on 1 January 2027 |
| 1.32 | 2026-12-31 | Zebron platform team (written with Claude) | EduCore: two questions about the home of the school (not on staging yet). Approved by the Zebron owner on 1 January 2027 |
| 1.33 | 2026-12-31 | Zebron platform team (written with Claude) | Reviews of sellers and services: the message about writing first. Approved by the Zebron owner on 31 December 2026 |
| 1.34 | 2026-12-31 | Zebron platform team (written with Claude) | Tickets sent from a till (staging only). Approved by the Zebron owner on 31 December 2026 |
| 1.35 | 2026-12-31 | Zebron platform team (written with Claude) | Weekly quiz: ZPLT-QUZ-053 and the badge (staging). Approved by the Zebron owner on 31 December 2026 |
| 1.36 | 2026-12-31 | Zebron platform team (written with Claude) | EduCore: the home of the school is on staging. Approved by the Zebron owner on 1 January 2027 |
| 1.37 | 2026-12-31 | Zebron platform team (written with Claude) | Staff without appointments: choose them in the Name list (staging only). Approved by the Zebron owner on 31 December 2026 |
| 1.38 | 2026-12-31 | Zebron platform team (written with Claude) | EduCore: blocks that say Coming soon. Approved by the Zebron owner on 1 January 2027 |
| 1.39 | 2026-12-31 | Zebron platform team (written with Claude) | **Report a problem** from the till is released (ZEB-PLT-RN-161). Approved by the Zebron owner on 31 December 2026 |
| 1.40 | 2026-12-31 | Zebron platform team (written with Claude) | The flexible weekly quiz and the reviews of sellers and services are released (ZEB-PLT-RN-162). Approved by the Zebron owner on 31 December 2026 |
| 1.41 | 2026-12-31 | Zebron platform team (written with Claude) | §6: sign-in page although signed in; Partner access unavailable. Approved by the Zebron owner on 1 January 2027 |
| 1.42 | 2027-01-01 | Zebron platform team (written with Claude) | ZPLT-OFR-005 to 007: offer letters by email (released on 1 January 2027, ZEB-PLT-RN-172). Approved by the Zebron owner on 1 January 2027 |
| 1.43 | 2027-01-01 | Zebron platform team (written with Claude) | EduCore: school life and portals (not on staging yet), in place of Coming soon. Approved by the Zebron owner on 1 January 2027 |
| 1.44 | 2027-01-01 | Zebron platform team (written with Claude) | Subscription questions (staging only). Owner approval needed |
| 1.45 | 2027-01-01 | Zebron platform team (written with Claude) | Subscriptions are on zebron.org since 1 January 2027. Owner approval needed |
| 1.46 | 2027-01-01 | Zebron platform team (written with Claude) | Questions about several quizzes and sponsors (staging only). Owner approval needed |
| 1.47 | 2027-01-01 | Zebron platform team (written with Claude) | Several quizzes and quizzes with a sponsor are on zebron.org since 1 January 2027 (ZEB-PLT-RN-180). Owner approval needed |
| 1.48 | 2027-01-01 | Zebron platform team (written with Claude) | The demo space (staging only). Owner approval needed |
| 1.49 | 2027-01-01 | Zebron platform team (written with Claude) | The demo space is on zebron.org. Owner approval needed |
| 1.50 | 2027-01-02 | Zebron platform team (written with Claude) | The demo till (staging only). Owner approval needed |
| 1.51 | 2027-01-02 | Zebron platform team (written with Claude) | Risk It or Keep It (closed until its questions are checked). Owner approval needed |
| 1.52 | 2027-01-02 | Zebron platform team (written with Claude) | The demo till is on zebron.org. Owner approval needed |
| 1.53 | 2027-01-02 | Zebron platform team (written with Claude) | Online orders of a shop (staging only). Owner approval needed |
| 1.54 | 2027-01-02 | Zebron platform team (written with Claude) | The demo school (staging only). Owner approval needed |
| 1.55 | 2027-01-02 | Zebron platform team (written with Claude) | EduCore: a question about the school rules on the home (staging only). Owner approval needed |
