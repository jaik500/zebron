---
id: ZEB-POS-ARC-002
title: "Sending and keeping the day's figures: computer, email, WhatsApp, drive (plan)"
application: Zebron POS
type: Architecture
version: 0.2
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-26
last_reviewed: 2026-12-26
next_review:
classification: Internal
language: en
---

# Sending and keeping the day's figures: computer, email, WhatsApp, drive (plan)

**Status:** the owner accepted the six decisions in §8 on 26 December 2026. Phase 1 is built after phase 1 of till security (ZEB-POS-ARC-001). Nothing in it is built, except what §2 says works today.

## 1. The goal

When a manager closes the day, the owner and the accountant get the figures without extra work, and the shop has its own copy outside Zebron.

**It succeeds when:** a shop with no internet can still save the day's figures on its own computer; the owner reads the day's result on a phone the same evening; and nobody outside the chosen people receives them.

## 2. What works today

Read in the code on 26 December 2026.

| Subject | Today |
| --- | --- |
| Closing the day | Works without internet; the close is sent when the connection returns. The Z report prints on the receipt printer |
| A file of the day's sales | **Journal → Export** saves one day as a CSV file, when a manager asks for it |
| Sales not yet sent | **Unsent sales → Export** saves them in a file |
| Email | Zebron sends emails. None is about the till |
| WhatsApp | Other parts of Zebron open WhatsApp with a message ready to send. The till does not |
| A connected drive | Not built (ZEB-PLT-ARC-007, phase 3) |
| Zebron's own backups | On, with 7 days of recovery. Only Zebron can restore them |

## 3. Which copy helps in which problem

| Problem | What helps |
| --- | --- |
| The internet is down | The till itself, and the file on the shop's computer. **Email, WhatsApp and a drive all need internet** |
| The till computer breaks | Sales already sent are in Zebron. For those not sent, only a copy on **another** device helps, such as a USB stick |
| Data is deleted by mistake | Zebron's backups |
| Zebron cannot be reached | The file on the computer, the email or the drive |

These copies are for reading and for the accountant. **They do not put data back into Zebron.**

## 4. The phases

Each phase is tested on staging, documented with pictures in English and French, and released before the next begins. The work starts after phase 1 of till security (ZEB-POS-ARC-001).

### Phase 1: save to this computer, and Send on WhatsApp

**Managers get, after closing the day**

- **Save the day's file:** the report and a list of the day's sales. It works without internet.
- **Save every day in this folder**, where the browser allows it (Chrome and Edge on a computer): the manager chooses a folder or a USB stick once, and each close is saved there. Elsewhere, the file goes to the downloads.
- A clear message when a file could not be saved, for example because the USB stick is missing. The close itself is never blocked.
- **Send on WhatsApp:** opens WhatsApp with a short summary: shop, day, till, sales, total, cash difference. The manager chooses the person and presses Send. It is free, and needs internet.

**Done when**

- With the internet off, a day is closed and its file opens in a spreadsheet with the right totals.
- The totals in the file, the summary and the Z report are the same.
- A cashier sees none of these buttons.

### Phase 2: email to chosen people

- **Settings → Who receives the day's report**, for owners and administrators: up to five addresses, each with a language.
- A person outside the organization, such as the accountant, first confirms through a link. Each email has a link to stop receiving them.
- One email for each till closed, sent by itself, with the report in the email and the list of sales attached if the owner wants it.
- A monthly summary on the first day of the month.
- If an address fails, the owner is told in Zebron.

**Done when:** each close sends one email and never two; an unconfirmed address receives no figures; removing a person stops the next email.

### Phase 3: copies in the organization's drive

- The part of ZEB-PLT-ARC-007 phase 3 that saves day closings and the monthly summary in one connected folder.
- Starts if pilot shops say that they use a drive.

### Later, as a paid add-on

- Automatic WhatsApp messages. Each message costs money and needs an approved WhatsApp business account.

## 5. How it works (for developers)

- **One source:** the file, the summary and the email are all made from the saved `DayClose`, with the code that makes the Z report. No figure is calculated a second way.
- **The file** is made on the till: a CSV of the sales, as in the journal today, and the report. A sale, its payments and refunds each keep their receipt number.
- **The chosen folder** uses the browser's folder access. The permission belongs to one browser on one device, and can be asked again after a restart.
- **The email** is sent by a Cloud Function when a close arrives in `dayCloses`, with a fixed key for each close and address, so that a retry sends nothing twice. The addresses are kept where only owners, administrators and the function can read them.
- **After the close:** sales that arrive later are not in it, as today. The email and the file say so when the close counted unsent sales.
- **Cost:** no extra database reads for the file and WhatsApp; one function run and one email for each address and close.
- **Audit log:** each file saved, WhatsApp opened, address added or removed. WhatsApp can only be recorded as opened, not as sent.

## 6. Security and privacy

- Only managers and above can save or send. Only owners and administrators choose who receives emails.
- The files and emails show the shop's turnover. The setting says so before the first address is added.
- They hold no customer's phone number and no mobile money reference, unless the owner asks for the full list.
- Cashiers' names are in the full list only, not in the summary.

## 7. Risks

| Risk | What we do |
| --- | --- |
| People think that the file replaces a backup | The page says what it is for; support never promises to restore from it |
| The file stays on the till computer that breaks | Recommend a USB stick or another computer, and say why |
| Figures reach the wrong person | Confirmation by the person, a visible list, and one click to remove |
| The report goes to spam | Sent from Zebron's own verified address; the first message is the confirmation, so a problem shows early |
| Nobody closes the day | No report leaves. A reminder to the manager can follow if pilot shops need it |

## 8. Decisions of the owner (accepted 26 December 2026)

| No. | Question | Decision |
| --- | --- | --- |
| 1 | Start after phase 1 of till security? | Yes |
| 2 | Order: computer and WhatsApp button, then email, then drive? | Yes |
| 3 | Who chooses the people who receive emails? | Owners and administrators |
| 4 | Must an outside person confirm before receiving figures? | Yes |
| 5 | Are the file, the button and the emails included in the packages? | Yes, with up to five addresses |
| 6 | What is in the email? | The report; the list of sales only if the owner switches it on |

## 9. To check before building

- With an accountant: which columns the file needs, and whether a CSV file suits them.
- With the pilot shops: how they send figures today, and to whom.
- On a shop's computer: that the chosen folder still works after a restart.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | First draft for the owner's decision |
| 0.2 | 2026-12-26 | Zebron platform team (written with Claude) | The owner accepted the six decisions in §8 |
