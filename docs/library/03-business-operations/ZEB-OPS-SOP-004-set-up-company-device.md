---
id: ZEB-OPS-SOP-004
title: "SOP: Set up a company laptop or tablet"
application: Business operations
type: Standard operating procedure
version: 0.1
status: Draft
owner: Zebron owner
approved_by:
approved_on:
created: 2026-12-26
last_reviewed: 2026-12-26
next_review:
classification: Internal
language: en
---

# SOP: Set up a company laptop or tablet

## 1. Purpose

Hand over every Zebron laptop and tablet protected, recorded, and ready to be
locked or erased if it is lost.

## 2. When to use it

- Before giving a laptop or tablet to someone.
- Before giving a returned one to the next person.

**Only devices that belong to Zebron.** Never put this on an employee's own
phone, tablet or computer.

## 3. Roles and permissions

| Role | Zebron role needed | Does |
| --- | --- | --- |
| Device administrator (the Zebron owner, or the person they name) | Manager or above in the organization Zebron | All steps |
| The person who receives the device | Member | Reads the rules, confirms receipt |

## 4. Before you start

- A laptop with **Windows Pro** (the Home edition does not have full BitLocker),
  or an **Android** tablet that still receives security updates.
- The management tool. Proposed: **ManageEngine Mobile Device Manager Plus,
  free edition**. According to its maker (page read on 26 December 2026) it is
  free for good for up to **25 devices, laptops and tablets together**, with one
  administrator, and includes remote lock and wipe. Zebron has not tried it yet:
  see section 7.
- A password manager, to keep recovery keys and administrator passwords. Never
  in Zebron, an email or a paper on the device.
- Two-step sign-in on the management tool's account: it can erase every device.

## 5. Steps

### Laptop (Windows)

| ☐ | Step | How you know it is done |
| --- | --- | --- |
| ☐ 1 | In Zebron: **Assets → Add item**, with the serial number, cost and end of warranty. Put the tag on the laptop. | The item has a tag, for example ZB-LAP-0007 |
| ☐ 2 | Install all Windows updates and restart. | Windows Update says it is up to date |
| ☐ 3 | Create an **administrator** account for Zebron, with a password kept in the password manager. | You can sign in with it |
| ☐ 4 | Create a **standard** account for the person, not an administrator. | Installing a program asks for the administrator's password |
| ☐ 5 | Turn on **BitLocker** for the whole disk. Save the recovery key in the password manager, under the laptop's tag. | BitLocker says it is on, and you can find the key |
| ☐ 6 | Check in **Windows Security** that the antivirus and the firewall are on. | No warning is shown |
| ☐ 7 | Set the screen to lock after 5 minutes and ask for the password. | Wait 5 minutes: it is locked |
| ☐ 8 | Enroll the laptop in the management tool, as a company device. | It appears in the tool's list, with the right name |
| ☐ 9 | Send a **lock** from the tool, to test. | The laptop locks. If not, write it down in section 7 |

### Tablet (Android)

| ☐ | Step | How you know it is done |
| --- | --- | --- |
| ☐ 1 | In Zebron: **Assets → Add item**, with the serial number. Put the tag on the tablet. | The item has a tag |
| ☐ 2 | Start from a **new or erased** tablet, and enroll it as a **company-owned** device during its first start. Do not add a personal Google account. | The tablet says it is managed by the organization |
| ☐ 3 | Require a PIN of 6 digits or more, and a lock after 5 minutes. | The tablet asks for the PIN |
| ☐ 4 | Check that the storage is encrypted, and install the updates. | The security settings say so |
| ☐ 5 | Allow only the apps the work needs. For a tablet with one use (a till, a reception desk), use **kiosk mode**: it opens only that app. | Other apps cannot be opened |
| ☐ 6 | Send a **lock** from the tool, to test. | The tablet locks |
| ☐ 7 | Switch on **location** for this company tablet, for use **only when it is lost or stolen**. Never hide it: the person is told and signs for it (see "Hand it over"). | The tool can show where the tablet is |

### iPad

Not for the free start above. If Zebron buys iPads, the management tool can work
with Apple's own free service, **Apple Business**. Apple lists Cameroon among
its countries, but check which functions are open there first.

### Hand it over (all devices)

| ☐ | Step | How you know it is done |
| --- | --- | --- |
| ☐ 1 | Explain what Zebron can see and do: the model, the apps, the security state, lock, erase, and, for tablets, the location, looked at only when the tablet is lost or stolen. Also explain what the device is for. | The person has read the device rules and signed them |
| ☐ 2 | In Zebron, open the item, press **Assign**, choose the person, add a photo of its condition, and press **Assign**. | The item shows who has it |
| ☐ 3 | The person opens **My equipment** and presses **Confirm receipt**. | **Receipt not confirmed yet** is gone |

## 6. Done when

The device is in the register with the right person, it is in the management
tool, its recovery key can be found, and the person has confirmed receipt.

**Once a month:** look at the management tool. Any device not seen for 30 days,
without encryption or without updates: call the person.

## 7. Exceptions

| Situation | What to do |
| --- | --- |
| First use of the tool | Try it on one laptop and one tablet with nothing important on them: enroll, lock, **erase**, start again. Correct this procedure with what you find, then use it for the others |
| More than 25 devices | Keep the tablets and the laptops with sensitive data in the tool, and look at a paid plan |
| Windows Home | Buy the upgrade to Windows Pro before handing it over |
| Poor internet | The protection stays on the device. A lock or an erase arrives only when it connects |
| Lost or stolen | In this order: (1) close the person's sign-ins (ZEB-OPS-SOP-005, steps 1 to 4), because most of the work is in the cloud and a signed-in device opens it; (2) send a **lock**; (3) for a tablet, look at its location, and give it to the police rather than going there yourself; (4) press **Mark lost** on the item; (5) **erase** only as a last resort, when it will not come back: after that it may no longer be possible to locate it. Follow ZEB-OPS-SOP-002 if customers' data was on it |
| Someone asks where an employee is | Do not look. Location is for a lost or stolen tablet, never for following a person |

## 8. Escalation

| When | Contact |
| --- | --- |
| Before the first device is handed over | A lawyer in Cameroon: the device rules, what must be told to employees, and what must be declared under law 2024/017 on personal data |
| A device with customers' or pupils' data is lost | The Zebron owner, at once |

## 9. Related documents

- ZEB-OPS-SOP-005 (when an employee leaves), ZEB-OPS-SOP-002 (incidents)
- ZEB-INV-UM-001, chapters 3 to 5 (register, tags, giving equipment)

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | First draft, laptops and tablets. The management tool has not been tried yet |
