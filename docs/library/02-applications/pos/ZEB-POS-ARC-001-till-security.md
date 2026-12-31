---
id: ZEB-POS-ARC-001
title: "Securing the tills: approved devices and people (plan)"
application: Zebron POS
type: Architecture
version: 0.7
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-25
last_reviewed: 2026-12-28
next_review:
classification: Internal
language: en
---

# Securing the tills: approved devices and people (plan)

**Status:** the owner accepted decisions 1 to 6 in §8 on 25 December 2026, and the limits of the screen lock (6 and 7) on 26 December 2026. **Phase 1 is on the live till since 28 December 2026 and on zebron.org since 31 December 2026 (ZEB-PLT-RN-151).** Phases 2 to 4 are not built.

**As built (phase 1), where it differs from or completes the plan:**

- The page is **⋮ → Tills** (managers), not inside Settings.
- The check is per store (`tenants/{org}.tillCheckOff`). Every store that exists at the changeover starts with it off; a store opened later starts with it on. Only an administrator or owner switches it.
- `tenants/{org}.tillStaff` lists the people with the Staff role; absent, everyone sells as before.
- A device that takes over a till gets a new series (`C1B`), and a series belongs to one device for ever. The accountant agreed to this numbering (told by the owner, 28 December 2026).
- Late sales arrive with `review: true` and a reason; a manager accepts them with a note.
- **Order of release:** rules of zebron-pos and of Zebron, functions, till app, `scripts/migrate-till-security.mjs`, then the website. **To go back for one shop:** switch its check off.
- Unsent sales: when the server gives no answer although the till is online (just after a restart), the till asks again after 10 seconds, then twice as long each time, up to 10 minutes, only while a sale waits. Found in the test of 28 December 2026; corrected before the release.
- Error IDs: ZEB-POS-ERR-001.

**Tested on staging on 28 December 2026, with two devices (browser tabs on two addresses) and the owner, manager and cashier of the demo shop:**

| Test | Result |
| --- | --- |
| Cashier without **Can use the till** | Refused (ZPOS-DEV-001); allowed again within seconds of the tick |
| Cashier on a device nobody approved | Refused (ZPOS-DEV-002) |
| Two windows on one device | Only one sells (ZPOS-DEV-005) |
| Sale without internet, then the till closed and opened | The sale stayed on the till and arrived once |
| Till moved while the first device was offline with sales waiting | The first device stopped when online again (ZPOS-DEV-003); its two sales arrived once each, for review; the new device's receipts started at C1B-000001; stock went down by exactly the three sales made |
| Late sales accepted; device blocked; first device approved again | All as planned; the first device went on with its own next number |

**Not tested yet:** opening the till without internet after a restart on a real till (the test browser does not keep the app offline), a real printer, and two physical devices.

## 1. The goal

A till runs on one device that a manager has approved, only people chosen for it can sell, every sale can be traced to a person and a device, and a shop never loses a sale because of a security check.

**It succeeds when:** a cashier cannot open till `C1` on their own phone; a customer service agent with the Staff role cannot sell; no two sales have the same receipt number; and a manager can replace a broken till in under five minutes.

## 2. What works today

Read in the code of the live till on 25 December 2026, not tested on two devices.

| Subject | Today |
| --- | --- |
| Who may sell | Staff and above of the organization, each with their own account. Enforced by the database rules |
| What a till is | A name (`C1`) saved in the browser of the device. **A new device starts as `C1`** |
| Choosing which staff may sell | Not possible. **Application access** works by role, so every person with the Staff role can sell |
| Who may change the name | Managers only, on the screen. The server does not check it |
| Which devices may sell | Any device where a staff account signs in |
| Receipt number | Counted on the device, so that it works offline. **Two devices with the same name can give the same number** |
| End of day | One report for each till name and day, so two devices are mixed in one drawer |
| Record of risky actions | Cancelled sales, removed lines, lowered quantities and reprints are recorded for managers. No approval is asked |
| Screen lock, PIN, shifts | None |

## 3. The main choices

| Question | Choice | Why |
| --- | --- | --- |
| How is a person allowed to sell? | A **Can use the till** switch for each person with the Staff role. Managers and above always can | A new "Cashier" role would not work for someone who has two jobs, because a person has one role in an organization |
| How is a till tied to a device? | A manager approves the device once, with internet | A block at sign-in cannot work offline; an approval made beforehand can |
| What does another device see? | "This till is on another device", with what to do. It cannot sell | The cashier knows whom to ask |
| What about sales a replaced device made offline? | Accepted, and marked for review | Real money was taken; refusing the sale would hide it |
| What about a device that was never approved? | The server refuses its sales | It never had the right to sell |
| How do receipt numbers stay unique after a replacement? | The new device gets its own series: `DLA001-C1B-000001` after `DLA001-C1-000412` | The old device may still hold numbers nobody has seen |
| Does the till stop when it has been offline for long? | It warns, and keeps selling | Shops here lose internet for long periods |

## 4. The phases

Each phase is tested on staging, documented with pictures in English and French, and released before the next begins.

### Phase 1: approved devices and people (before the pilot shops)

**People get**

- **⋮ → Settings → Tills**, for managers: every till with its device, who approved it, when it was last seen and its unsent sales as last reported.
- On a new device: **Use this device as a till**. A manager signs in there, chooses a free till or adds one, and gives the device a name such as "Front counter".
- **Move this till**: the manager approves the new device, and the old one stops selling the next time it has internet.
- **Block this device**, for a lost or stolen one.
- **Sales to review**: sales that a replaced or blocked device sent afterwards, with **Accept** and a note.
- Two windows of the till on one device: only one can sell.

**For people who sell**

- **Can use the till**, for each person with the Staff role, in **Administration → Staff & Access Management** and in the form that invites them. It shows only where Zebron POS is on.
- It is off for new staff. **Staff who can sell on the day of the release keep it**, so that nobody is locked out.
- Without it, a person who signs in at the till reads whom to ask, and the Zebron POS card is hidden.
- Every change is in the audit log: who, for whom, and when.

**Done when**

- Staff without the switch cannot sell, on screen and in the rules tests; managers can.
- Sales made offline before the switch was turned off still arrive, marked for review.
- A second device cannot sell on `C1`, on screen and in the rules tests.
- A device that was replaced while offline sends its sales; each arrives once, marked for review, and stock is lowered once.
- Two devices never give the same receipt number, also after a replacement.
- A till approved earlier starts and sells with the internet off, also after a restart.
- Existing shops keep selling during the change (§6).

### Phase 2: shifts and the screen lock (during the pilots)

- **Open the till**: the cashier counts the float. **Close my shift**: the cashier counts the drawer without seeing the expected amount first.
- One drawer has one open shift. The day's report shows each shift and its difference.
- The screen locks after 5 minutes without use. The sale in progress is kept, and nobody is signed out.
- Each shop can change the time, **from 1 to 30 minutes**; it cannot switch the lock off. **Only an owner or an administrator** changes it, the server checks the role and the limits, and the change is written in the history.
- The same cashier unlocks with a PIN, also offline. **Changing to another cashier needs internet**, because it is a new sign-in. If pilot shops need it offline, it is studied separately.
- Five wrong PINs ask for the full password.

### Phase 3: approvals and alerts (after the pilots)

- A manager's approval for actions the shop chooses: cancelling a sale, removing a line, a refund above an amount.
- Alerts to managers for a new device, a blocked device that tries to sell, many cancelled sales, and a cash difference above an amount.
- Limits are set by each shop, with safe values to start.

### Phase 4: stronger proof of the device (when there are many shops)

- The device proves itself with a key that cannot be copied out of the browser, checked by the server at sign-in.

## 5. How it works (for developers)

- **Device id:** a long random id made on the device, saved in the browser with persistent storage requested.
- **Records:** `stores/{store}/tillDevices/{deviceId}`: till, device name, series, state (`active`, `replaced`, `blocked`), approved by and at, last seen. Read by managers only; a till reads its own. The current device of each till is kept with `registers/{till}`, in a part browsers cannot write.
- **People:** the list of staff who may sell is copied by Zebron's functions to the organization's record in the POS database, next to its role limits, and is never written by a browser. It is kept by user id, not in the sign-in token, so that a change applies at once and the token stays small. The role limits of **Application access** still apply on top.
- **Changes** go through one Cloud Function: approve, move, block, accept a sale. It checks the role on the server, works in a transaction, and writes the history.
- **Sales** carry `deviceId`. The rules accept a sale from an active device; accept one from a replaced or blocked device only with `review: true`; and refuse every other device.
- **A queued sale refused because the till was moved** is sent again with `review: true`. Today's journal already keeps refused sales and never sends one twice.
- **Refunds, day closing and till events** check the device too.
- **Cost:** one more document read for each sale, none while the till is idle. "Last seen" is written with a sale or once at start, never on a timer.
- **Error IDs** are given in phase 1, in the POS error catalogue (ZEB-POS-ERR-001).

## 6. Moving existing shops

1. Release the till that knows devices, with the check switched off for every shop.
2. The manager approves each device; the page shows which tills are still missing.
3. Switch the check on for a shop when all its tills are approved, updated and have no unsent sales.
4. If something goes wrong, switch it off for that shop: selling continues as today.

New shops start with the check on. An old version of the till does not send `deviceId`, so the order of these steps matters.

## 7. Risks

| Risk | What we do |
| --- | --- |
| A new cashier cannot sell, because nobody turned the switch on | It is in the invitation form, and the till's message says exactly what to turn on |
| The manager is away and the till breaks | Any manager, administrator or owner can approve, and each shop is advised to have two |
| Browser data is cleared, and the device is unknown again | Ask the browser to keep the data; approve again in a minute; the new series avoids double numbers |
| A stolen device stays offline | It can still record sales on itself until it reconnects. Nothing online can prevent it: advise a screen lock on the device |
| Someone skilled copies the device id | Phases 1 to 3 stop mistakes and ordinary misuse, not a determined expert. Phase 4 does more |
| Someone marks false sales for review | A manager sees each one before accepting it, and the cashier's name is on it |
| A four-digit PIN is guessed on the device | It only unlocks a screen already signed in; wrong tries are limited |
| Security makes selling slower | Nothing is added to an ordinary sale; measured before and after |

## 8. Decisions of the owner (accepted 25 December 2026)

| No. | Question | Decision |
| --- | --- | --- |
| 1 | Build phase 1 before the pilot shops? | Yes |
| 2 | Who may approve, move and block a device? | Managers, administrators and owners |
| 3 | Keep late sales from a replaced device, marked for review? | Yes |
| 4 | A new receipt series after a replacement (`C1B`)? | Yes, if the accountant agrees (§9) |
| 5 | Warn when a till has been offline for how long? | 3 days, without stopping it |
| 6 | Lock the screen after how long? | 5 minutes, which each shop can change from 1 to 30 minutes (limits accepted 26 December 2026) |
| 7 | Who may change that time? | Owners and administrators only (accepted 26 December 2026) |

**Added by the owner on 25 December 2026:** a **Can use the till** switch for each person with the Staff role, in phase 1, because staff such as customer service agents must not sell.

## 9. To check before building

- With the accountant: receipt numbers continue in a new series when a till is replaced. **Agreed** (told by the owner, 28 December 2026).
- On the devices the pilot shops use: that the browser keeps the till's data after a restart and after days without use.
- With two pilot shops: how often cashiers change during a day, and whether it happens without internet.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-25 | Zebron platform team (written with Claude) | First draft for the owner's decision |
| 0.2 | 2026-12-25 | Zebron platform team (written with Claude) | The owner accepted the six decisions in §8 |
| 0.3 | 2026-12-25 | Zebron platform team (written with Claude) | Phase 1 also brings the "Can use the till" switch for each person, asked for by the owner |
| 0.4 | 2026-12-26 | Zebron platform team (written with Claude) | The screen lock: from 1 to 30 minutes, changed only by an owner or an administrator |
| 0.5 | 2026-12-27 | Zebron platform team (written with Claude) | Phase 1 built and on staging: what was built, the order of release and how to go back |
| 0.6 | 2026-12-28 | Zebron platform team (written with Claude) | Phase 1 tested on staging: results, what is not tested yet, and the correction of unsent sales after a restart |
| 0.7 | 2026-12-31 | Zebron platform team (written with Claude) | Phase 1 released (ZEB-PLT-RN-151); the accountant agreed to the new receipt series |
