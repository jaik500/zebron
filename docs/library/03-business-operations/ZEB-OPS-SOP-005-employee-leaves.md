---
id: ZEB-OPS-SOP-005
title: "SOP: When an employee leaves (access and devices)"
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

# SOP: When an employee leaves (access and devices)

## 1. Purpose

Close every access of a person who leaves, and get the laptop, the tablet and
the other equipment back, without losing the work on them.

## 2. When to use it

- Someone resigns, their contract ends, or they are dismissed.
- A device is lost or stolen: do steps 1 to 4 at once.

**Planned departure:** prepare during the last week, and do steps 1 to 4 at the
end of the last day. **Dismissal or doubt:** do steps 1 to 4 during the
conversation with the person, not after.

## 3. Roles and permissions

| Role | Zebron role needed | Does |
| --- | --- | --- |
| Administrator (the Zebron owner, or the person they name) | Administrator or owner | All steps |
| The person's manager | Manager | Collects the equipment and the work files |

## 4. Before you start

- The list of the person's tools: Zebron, email, shared files, social media,
  bank or payment tools, website tools, the management tool.
- The list of their equipment: their record on the **Employees** page.

## 5. Steps

### Close the access

| ☐ | Step | How you know it is done |
| --- | --- | --- |
| ☐ 1 | **Email first.** Change the password of the company email, end its open sessions, and send new messages to the manager. Other tools can be reopened from an email account. | The person cannot open the email |
| ☐ 2 | **Zebron:** in the members list, press **Deactivate**. A page already open can keep the access for up to one hour. If it is urgent, ask Zebron support to disable the account. | The person is no longer among the active members |
| ☐ 3 | **Zebron platform access** (Zebron team only): remove their platform role, and their access to Firebase, Google Cloud, GitHub, Cloudflare, Resend and Stripe. | Their name is gone from each list |
| ☐ 4 | **Shared passwords:** change every password the person knew (social media, Wi-Fi, tools with one account). | The new ones are in the password manager |

### Get the equipment back

| ☐ | Step | How you know it is done |
| --- | --- | --- |
| ☐ 5 | On the **Employees** page, end the employment. What they still have is listed under **Returns**. | The list of **Equipment to return** is shown |
| ☐ 6 | Collect each item with its charger. In Zebron, press **Take back**, choose the location, and add a photo of its condition. | The item is **Returned, to check** |
| ☐ 7 | For licences, press **Free the seat**. | The seat is free |
| ☐ 8 | **Not returned?** Send a **lock** from the management tool, write to the person with a date, and ask a lawyer before anything else. Do not take it out of a salary without that advice. | The device is locked, and the letter is kept |

### Keep the work, then erase

| ☐ | Step | How you know it is done |
| --- | --- | --- |
| ☐ 9 | With the manager, copy the work files to Zebron's shared files. Do not open or copy private files. Let the person take theirs first. | The manager has what they need |
| ☐ 10 | **On a tablet or phone,** remove the Google or Apple account before erasing. If not, it may ask for the old account and stay blocked. | No account is left in the settings |
| ☐ 11 | **Erase** the device from the management tool, or reset it by hand. This cannot be undone: check the tag twice. | It starts like a new one |
| ☐ 12 | Check the device and press **Checked, back in stock**. Delete its old recovery key. | It is available in the register |
| ☐ 13 | For the next person, start again with ZEB-OPS-SOP-004. | — |

## 6. Done when

Steps 1 to 4 are ticked with the date and time, nothing is left under **Returns**
for the person, and every device is back in stock or locked.

| Name | Last day | Steps 1 to 4 done (date, time) | Equipment back | Done by |
| --- | --- | --- | --- | --- |
| | | | | |

Keep the completed list with the person's file, not in this document.

## 7. Exceptions

| Situation | What to do |
| --- | --- |
| The person used their **own** phone or computer | Close the accounts only. Never lock or erase a personal device |
| The person was the only administrator of a tool | Get a second administrator **before** they leave |
| The device is offline | The lock or erase waits until it connects. Closing the accounts protects you now |
| The person comes back | **Reactivate** in the members list, and give equipment as for a new person |

## 8. Escalation

| When | Contact |
| --- | --- |
| Equipment not returned, or a disagreement | A lawyer in Cameroon |
| You think data was taken or misused | The Zebron owner, and ZEB-OPS-SOP-002 (security event) |

## 9. Related documents

- ZEB-OPS-SOP-004 (set up a device), ZEB-OPS-SOP-002 (incidents)
- ZEB-INV-UM-001, chapter 5 (giving equipment and taking it back)
- ZEB-PLT-UM-001 (change a role or remove access)

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | First draft |
