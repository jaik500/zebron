---
id: ZEB-POS-ERR-001
title: "Zebron POS: Error catalogue"
application: Zebron POS
type: Error catalogue
version: 0.5
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-27
last_reviewed: 2026-12-31
next_review:
classification: Internal
language: en
---

# Zebron POS: Error catalogue

The messages of the till that carry an error ID. The ID is the same in English
and French. Version 0.1 has the messages of the approved tills
(ZEB-POS-ARC-001, phase 1). Older messages of the till have
no ID yet, except those of refunds and stock, which come from Assets & Inventory
(`ZINV-RFD-…`, `ZINV-STK-…`: ZEB-INV-ERR-001).

Escalate to a developer when an entry's "Must never happen" did happen, or when
the steps here do not help. Send the error ID, the time, the organization, the
store, the till, the device and browser, and a screenshot. **Never ask anyone to
clear the browser's data on a till with unsent sales.**

## Index

| Error ID | Problem | Severity |
| --- | --- | --- |
| ZPOS-DEV-001 | The person may not use the till | Medium |
| ZPOS-DEV-002 | The device is not approved | High |
| ZPOS-DEV-003 | The till is on another device now | Medium |
| ZPOS-DEV-004 | The device is blocked | Medium |
| ZPOS-DEV-005 | The till is open in another window | Low |
| ZPOS-DEV-010 | Wrong name for a till | Low |
| ZPOS-DEV-011 | No name for the device | Low |
| ZPOS-DEV-012 | The chosen till is on another device | Low |
| ZPOS-DEV-013 | The name is already on receipts of another till | Low |
| ZPOS-DEV-014 | The device is not in the list | Low |
| ZPOS-DEV-015 | No approved device yet | Low |
| ZPOS-DEV-016 | The sale does not wait for a review | Low |
| ZPOS-DEV-017 | Refund away from the till | Medium |
| ZPOS-DEM-001 | The organization belongs to the other address | Low |
| ZPOS-DEM-002 | No demo for this person | Low |
| ZPOS-DEM-003 | The demo is being prepared | Low |
| ZPOS-SYNC-001 | The server refused a sale | High |
| ZPOS-SYNC-002 | The till cannot keep its own copy of sales | High |
| ZPOS-PRN-001 | The receipt printer did not print | Medium |
| ZPOS-NET-001 | No connection for something that needs it | Low |

---

## ZPOS-DEV-001: The person may not use the till

| Field | Value |
| --- | --- |
| Severity | Medium |
| Message shown | "You may not use the till. Ask a manager to switch on “Can use the till” for you in Zebron (Administration, Staff & Access Management)." |
| Where | The till, after signing in, or at once when the switch is turned off |

**What the person can do:** ask a manager to tick **Can use the till** on their line. The till opens within moments when it is online.

**Possible causes:** a new person with the Staff role (it is off for them); someone turned it off; a manager who became Staff (they had no switch before).

**Diagnostic steps (support):**
1. In Zebron, **Administration → Staff & Access Management**: is the box ticked, is the person active, is the role Staff?
2. If it is ticked and the till still refuses: is the till online? In the `zebron-pos` database, `tenants/{org}.tillStaff.{uid}` must be `true`. If not, look at the log of `syncClaimsOnMembershipWrite`; untick and tick the box again.

**Must never happen:** a person without the switch sells; sales made before the switch was turned off are lost (they arrive marked for review).

## ZPOS-DEV-002: The device is not approved

| Field | Value |
| --- | --- |
| Severity | High (this till cannot sell until a manager comes) |
| Message shown | "This device is not a till yet. A manager signs in here once and approves this device. After that, cashiers sign in as usual." |
| Where | The till, on a store whose devices are checked |

**What the person can do:** call a manager. The manager signs in on this device, chooses the till, names the device and clicks **Approve this device**.

**Possible causes:** a new device; the browser's data was cleared, or another browser or a private window is used (each is a new device); another store was chosen.

**Resolution:**
1. Approve the device. If the till is still on the device's earlier self, tick **Move this till**. Receipts go on with new letters.
2. No manager can come and the shop must sell: an administrator or owner opens **⋮ → Tills** on any device and clicks **Switch the check off** for the store. Switch it on again afterwards.

**Must never happen:** an approved till shows this after a restart without internet, with its browser data intact.

## ZPOS-DEV-003: The till is on another device now

| Field | Value |
| --- | --- |
| Severity | Medium |
| Message shown | "This till is on another device now. This device no longer sells. Sales it still has are sent and shown to the manager for review." |

**What the person can do:** use the other device. Leave this one on and online until it says **All sales from this till are on the server** (**Unsent sales**).

**Diagnostic steps (support):** **⋮ → Tills** shows who stopped the device and when.

**Resolution:** if the till was moved by mistake, a manager approves this device again with **Move this till**. It goes on with its own earlier numbers.

**Must never happen:** two devices sell on one till with the check on; two sales have the same receipt number; stock is lowered twice.

## ZPOS-DEV-004: The device is blocked

| Field | Value |
| --- | --- |
| Severity | Medium |
| Message shown | "This device is blocked. This device no longer sells. Sales it still has are sent and shown to the manager for review." |

**Possible causes:** a manager clicked **Block** in **⋮ → Tills**, for example for a lost device.

**Resolution:** when the device is found, a manager approves it again on the device. If it was stolen, also deactivate the account that was signed in on it.

**Limit:** a device without internet does not know it is blocked and can still record sales on itself. They arrive for review when it is online.

## ZPOS-DEV-005: The till is open in another window

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "The till is open in another window. Only one window sells at a time. Go back to the other window, or use the till here." |

**What the person can do:** go back to the other window, or click **Use the till here**. The other window then shows this message.

## ZPOS-DEV-010 to 017: Answers to managers

| Error ID | Message shown | What to do |
| --- | --- | --- |
| ZPOS-DEV-010 | "Give the till a name of 1 to 8 letters and numbers, such as C1." | Type a short name without spaces or signs |
| ZPOS-DEV-011 | "Give this device a name, such as Front counter." | Type a name of at most 40 characters |
| ZPOS-DEV-012 | "This till is on another device: … Choose Move this till to use it here." | Another manager approved a device a moment ago. Tick **Move this till**, or choose another till |
| ZPOS-DEV-013 | "The name … is already used on receipts of till …. Choose another name." | `C1B` belongs to till `C1` after a replacement. Choose, for example, `C3` |
| ZPOS-DEV-014 | "This device is no longer in the list. Refresh the page." | Click **Refresh** |
| ZPOS-DEV-015 | "Approve at least one device first." | Approve the device of each till, then switch the check on |
| ZPOS-DEV-016 | "This sale does not wait for a review. Refresh the page." | Someone accepted it already. Click **Refresh** |
| ZPOS-DEV-017 | "This device is not the approved device of this till. Make the refund on the till itself." | Make the refund on the till whose drawer the money leaves |

**Diagnostic steps (support):** these come from the function `inventoryAction` (operations `approveTill`, `blockTill`, `acceptSale`, `checkTills`, `refundSale`). Every change is in the history of the organization (`tenants/{org}/audit`).

## ZPOS-DEM-001 to 003: The demo till

ZEB-PLT-ARC-011, phase 2. The demo till has its own web address: https://zebron-pos-demo.web.app.

| ID | Message | Cause | What to do |
| --- | --- | --- | --- |
| ZPOS-DEM-001 | "This address is for demos only. Your real till has its own address." At the real till: "This is a demo. It opens at its own address, never on the real till." | A link or bookmark opened an organization at the wrong address. Nothing was read or written | Use the button under the message |
| ZPOS-DEM-002 | "There is no demo for you here. An administrator switches it on in Zebron: Administration → Demo. If that was just done, wait a minute: it opens by itself." | The demo is off, its 30 days are over, or a staff member may not use it | The owner or an administrator chooses **Switch on**, or ticks **Staff may use the demo too**. Then sign in again |
| ZPOS-DEM-003 | "The demo is being prepared. Wait a minute, then reload this page." | Someone chose **Switch on** or **Start again** a moment ago | Wait, reload. After 10 minutes: **Switch on** again, and look for ZPLT-DEM-003 |

**Not an error:** the demo till goes back to choosing a shop and its earlier sales are gone. The demo was started again or switched off; the tablet removed what it kept.

---

## ZPOS-SYNC-001: The server refused a sale

| Field | Value |
| --- | --- |
| Severity | High (money recorded only on this till) |
| Message shown | "Refused by the server: … (ZPOS-SYNC-001)", in red on **Unsent sales** |

**What the person can do:** a manager signs in on this till and clicks **Check and send now**. Still red: **Export**, and keep the file. Selling goes on.

**Possible causes:** the person or device was never allowed in this store; a product of the sale no longer exists.

**Must never happen:** the browser's data is cleared while a sale is red.

## ZPOS-SYNC-002: The till cannot keep its own copy of sales

| Field | Value |
| --- | --- |
| Severity | High |
| Message shown | "This till cannot keep its own copy of sales (browser storage is full or private). Sales are still sent, but check this till. (ZPOS-SYNC-002)", on **Unsent sales** |

**Possible causes:** a private window; the device's disk is full.

**Resolution:** open the till in the usual browser, not a private window; free space on the device without touching the browser's data. Keep the till online meanwhile.

## ZPOS-PRN-001: The receipt printer did not print

| Field | Value |
| --- | --- |
| Severity | Medium |
| Message shown | "Printing failed: … (ZPOS-PRN-001)" or "Could not print: … (ZPOS-PRN-001)" |

**What the person can do:** check that the printer is on, has paper and is on the same network; then **Reprint last receipt**. The sale itself is recorded.

**Diagnostic steps (support):** **⋮ → Settings**: printer address and port, then the test receipt.

## ZPOS-NET-001: No connection for something that needs it

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This needs a connection to the internet. (ZPOS-NET-001)" |
| Where | Refunds, stock corrections, approving tills, Performance: never selling |

**What the person can do:** connect the till and try again. If the top bar says **Online**, Zebron gave no answer in time: try again in a moment.

---

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-27 | Zebron platform team (written with Claude) | First draft: the messages of the approved tills (ZEB-POS-ARC-001, phase 1), on staging |
| 0.2 | 2026-12-28 | Zebron platform team (written with Claude) | The messages of the approved tills are on the live till |
| 0.3 | 2026-12-31 | Zebron platform team (written with Claude) | ZPOS-SYNC-001, ZPOS-SYNC-002, ZPOS-PRN-001 and ZPOS-NET-001: messages that had no ID, for reports of a problem (ZEB-POS-ARC-004), on staging |
| 0.4 | 2027-01-02 | Zebron platform team (written with Claude) | ZPOS-DEM-001 to 003: the demo till, on staging |
| 0.5 | 2027-01-02 | Zebron platform team (written with Claude) | ZPOS-DEM-001 to 003 are on zebron.org (ZEB-PLT-RN-188) |
