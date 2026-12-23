---
id: ZEB-INV-ERR-001
title: "Zebron Assets & Inventory: Error catalogue"
application: Zebron Assets & Inventory
type: Error catalogue
version: 0.1
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-23
last_reviewed:
next_review:
classification: Internal
language: en
---

# Zebron Assets & Inventory: Error catalogue

Every message of Assets & Inventory ends with its error ID, for example
"(ZINV-TAG-002)". Messages are in English or French, depending on the
person's language; the ID is the same. All messages apply from phase 1
(December 2026).

Escalate to a developer when an entry's "Must never happen" did happen, or when
the steps here do not help. Send the error ID, the time, the organization, the
tag of the item, the device and browser, and a screenshot.

## Index

| Error ID | Problem | Severity |
| --- | --- | --- |
| ZINV-AST-001 | Status change refused | Low |
| ZINV-AST-002 | Photo refused | Low |
| ZINV-AST-003 | Something is missing or wrong in the form | Low |
| ZINV-AST-004 | A whole licence key was entered | Medium |
| ZINV-AST-005 | The item no longer exists | Low |
| ZINV-AST-006 | No location | Low |
| ZINV-AST-007 | Nobody to give it to | Low |
| ZINV-AST-008 | The import file is too large | Low |
| ZINV-AST-009 | Only the holder confirms receipt | Low |
| ZINV-REL-001 | The link already exists | Low |
| ZINV-REL-002 | Linked to itself | Low |
| ZINV-REL-003 | The link makes a loop | Medium |
| ZINV-REL-004 | The relationship type does not fit | Low |
| ZINV-REL-005 | Relationship types could not be saved | Low |
| ZINV-TAG-001 | The tag or barcode is already used | Medium |
| ZINV-TAG-002 | Not found | Low |
| ZINV-TAG-003 | The tag of another organization | Low |
| ZINV-TAG-004 | The camera does not start | Medium |
| ZINV-TAG-005 | The labels could not be made | Medium |
| ZINV-TAG-006 | Wrong letters for a tag | Low |
| ZINV-ACC-001 | The application is not switched on | Medium |
| ZINV-ACC-002 | The item belongs to a person | Low |
| ZINV-ACC-003 | The role does not allow this | Low |
| ZINV-ACC-004 | Not set up yet | Low |

---

## ZINV-AST-001: Status change refused

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This item cannot go to that status from the one it has now. Reload the page and check its status." or "This action does not exist." |
| Where | Any action on an item |

**Possible causes:** someone else changed the item a moment earlier, or the page was open for a long time.

**What the person can do:** Reload the page and look at the status and the History.

**Diagnostic steps (support):** Read the item's `events` (newest first). The allowed moves are in `EQUIPMENT_MOVES` and `checkManualStatus` (`functions/src/inventory/inventory-core.ts`).

**Resolution:** None needed. "Out of use", "Disposed of" and "Finished" are final by design: add a new record if the item comes back.

**Must never happen:** A final item becoming active again.

## ZINV-AST-002: Photo refused

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "The photo could not be saved. Use a JPEG, PNG or WebP picture of at most 1 MB." |
| Where | Assign, Take back, Confirm receipt |

**Possible causes:** the file is not a picture the browser can read (for example HEIC on some computers), or it is damaged.

**What the person can do:** Take the photo with the camera of the phone, or save the picture as JPEG. The step also works without a photo.

**Diagnostic steps (support):** The browser shrinks pictures before sending (`features/inventory/photo.ts`).

**Resolution:** None needed.

**Must never happen:** A photo opened by someone who is neither a manager nor the person who has the item.

## ZINV-AST-003: Something is missing or wrong in the form

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | For example "Give the item a name.", "{field} is required.", "{field}: use a date such as 2027-01-31.", "Write the reason." |
| Where | Add item, Edit, Rules, actions, Import |

**Possible causes:** a required field is empty, or a value has the wrong form.

**What the person can do:** Read the message: it names the field. Correct it and save again.

**Diagnostic steps (support):** An item type may require an extra field: **Rules → Item types**.

**Resolution:** If a required extra field blocks daily work, an administrator can make it optional.

## ZINV-AST-004: A whole licence key was entered

| Field | Value |
| --- | --- |
| Severity | Medium |
| Message shown | "Never store the licence key here: only its last 4 characters." |
| Where | Add item, Edit (licences) |

**Possible causes:** more than 4 characters were typed or pasted.

**What the person can do:** Keep the key in a password manager and write only its last 4 characters.

**Resolution:** None needed.

**Must never happen:** A whole licence key stored in Zebron.

## ZINV-AST-005: The item no longer exists

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This item no longer exists. Reload the page." |
| Where | Any page that opens an item |

**Possible causes:** an old link, or a copied address that is not complete.

**What the person can do:** Search for the item by its tag or serial number.

**Diagnostic steps (support):** Look for the document in `tenants/{org}/cis` of the `zebron-pos` database. Items are never deleted by the application.

**Resolution:** If the document is really gone, escalate.

**Must never happen:** An item deleted by the application.

## ZINV-AST-006: No location

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Choose a location." |
| Where | Add item, Take back, Move, Import |

**Possible causes:** no location was chosen, or the organization has none yet.

**What the person can do:** Choose a location. If the list is empty, an administrator adds one under **Rules → Locations**.

**Resolution:** Add the location.

## ZINV-AST-007: Nobody to give it to

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Choose who or what to give it to." or "This employee record no longer exists." |
| Where | Assign, Add relationship |

**Possible causes:** no person, team, project or location was chosen, or the employee record was removed meanwhile.

**What the person can do:** Choose again. People come from the organization's **Employees** page; teams and projects from **Rules**.

**Diagnostic steps (support):** Check `organizations/{org}/employees/{id}`: the person must exist and still be employed.

**Resolution:** Add the employee record first.

## ZINV-AST-008: The import file is too large

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This file is too large. Split it into files of at most {max} rows." or "Send 1 to {max} rows at a time." |
| Where | Import |

**Possible causes:** more than 2,000 rows, or a file over 3 MB.

**What the person can do:** Split the file and import the parts one after the other.

**Diagnostic steps (support):** The browser sends 50 rows per call (`importCis`).

**Resolution:** None needed.

**Must never happen:** A line added twice when the same file is sent again without choosing it anew.

## ZINV-AST-009: Only the holder confirms receipt

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Only the person who has this item can confirm it." |
| Where | Confirm receipt |

**Possible causes:** someone else is signed in, or the item was taken back meanwhile.

**What the person can do:** The person who has the item signs in and opens **My equipment**. For someone without a Zebron account, a manager confirms on the item.

**Diagnostic steps (support):** Compare `assignee.userId` of the item with the account.

**Resolution:** If the person has an account but the item is not in My equipment, check that the email address on the employee record is the verified address of the account, then assign again.

**Must never happen:** A receipt confirmed in the name of somebody else who has an account.

## ZINV-REL-001: The link already exists

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This link already exists." |
| Where | Add relationship |

**Possible causes:** the same two items are already joined by this relationship type.

**What the person can do:** Nothing to do. Add a note to the existing link if something changed.

**Diagnostic steps (support):** Links have a fixed document ID made from both ends and the type, so a second one cannot exist.

**Resolution:** None needed.

**Must never happen:** Two equal active links.

## ZINV-REL-002: Linked to itself

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "An item cannot be linked to itself." |
| Where | Add relationship |

**Possible causes:** the item itself was chosen or scanned.

**What the person can do:** Choose the other item.

**Resolution:** None needed.

## ZINV-REL-003: The link makes a loop

| Field | Value |
| --- | --- |
| Severity | Medium |
| Message shown | "This link makes a loop: {names}. A failure would then seem to affect everything in it." |
| Where | Add relationship |

**Possible causes:** A depends on B and B already depends on A, directly or through others.

**What the person can do:** Check the direction ("depends on" or "supports"). Press **Add anyway** only if the loop is real.

**Diagnostic steps (support):** Loops added on purpose have `loop: true` and show the **Loop** mark. The check follows at most the limits in ZEB-INV-ARC-001 section 7.6.

**Resolution:** End the link that is wrong.

**Must never happen:** A loop added without the warning.

## ZINV-REL-004: The relationship type does not fit

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This relationship type cannot join these two items.", "This relationship type is not available." or "Use Assign, Take back or Move for this." |
| Where | Add relationship |

**Possible causes:** the type does not allow this kind of item, was switched off, or belongs to an action (assigned to, located at).

**What the person can do:** Choose another relationship type, or use the action named in the message.

**Diagnostic steps (support):** **Rules → Relationship types** shows what each type may join.

**Resolution:** An administrator can add a type of their own.

## ZINV-REL-005: Relationship types could not be saved

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Give the relationship type a name in both directions.", "Choose which kinds of items the relationship type can join." or "At most {max} relationship types." |
| Where | Rules → Relationship types |

**Possible causes:** a name or a kind is missing, or there are already 30 types.

**What the person can do:** Fill in what the message names.

**Resolution:** None needed.

## ZINV-TAG-001: The tag or barcode is already used

| Field | Value |
| --- | --- |
| Severity | Medium |
| Message shown | "The tag {tag} is already used in this organization. Tags are never reused.", "The barcode is already used by “{name}”." or "No free tag number was found for this type. …" |
| Where | Add item, Import, Catalogue |

**Possible causes:** the sticker is already on another record, also one that is out of use or lost.

**What the person can do:** Search for the tag to see whose it is. Leave the tag empty to get the next free number.

**Diagnostic steps (support):** `codes/{TAG}` in the data home names the item.

**Resolution:** If two real stickers have the same number, use **Print tag** on one item and add the other without a tag.

**Must never happen:** The same tag on two items.

## ZINV-TAG-002: Not found

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Not found in this organization: {tag}" |
| Where | Scan |

**Possible causes:** the item is not in the register, the code was read or typed wrongly, or it is a maker's barcode that is not in the catalogue.

**What the person can do:** Scan again, or type the tag printed under the code. Managers can press **Add as new item**.

**Diagnostic steps (support):** Check `codes/{TAG}`. A USB scanner set to another keyboard language gives wrong letters: scan the QR code, or set the scanner to the keyboard of the computer.

**Must never happen:** An item of another organization shown here.

## ZINV-TAG-003: The tag of another organization

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This tag belongs to another organization." |
| Where | Scan |

**Possible causes:** the QR code was made by another organization on Zebron.

**What the person can do:** Give the item back to its owner, or choose the right organization in Zebron.

**Diagnostic steps (support):** The organization is in the link of the QR code (`/t/<organization>/<tag>`). No detail of the other organization is read.

**Resolution:** None needed.

**Must never happen:** Any detail of the other organization shown.

## ZINV-TAG-004: The camera does not start

| Field | Value |
| --- | --- |
| Severity | Medium |
| Message shown | "The camera could not start. Allow the camera for this site in your browser, or use a scanner or type the code." |
| Where | Scan, Add relationship |

**Possible causes:** the camera is not allowed for the site, is used by another application, or the device has none.

**What the person can do:** Allow the camera in the browser's site settings and press **Scan with the camera** again. Typing the tag always works.

**Diagnostic steps (support):** Phones need https. Where the browser has no reader of its own (iPhone, Firefox), `/scanner/zxing_reader.wasm` must load.

## ZINV-TAG-005: The labels could not be made

| Field | Value |
| --- | --- |
| Severity | Medium |
| Message shown | "The labels could not be made. Try the other button, or fewer labels.", "At most {max} labels at a time." or "Choose 1 to {max} items with a tag." |
| Where | Print tags |

**Possible causes:** too many labels at a time, or the browser blocked the download or the print window.

**What the person can do:** Try the other button (Download PDF or Print), or fewer labels.

**Diagnostic steps (support):** The browser console shows `[Inventory] Labels could not be made.` with the reason.

**Must never happen:** A label printed with a code that does not match the text on it.

## ZINV-TAG-006: Wrong letters for a tag

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "The tag letters must be 2 to 4 letters, for example LAP.", "Another type already uses the tag letters {letters}." or "The tag “{tag}” cannot be used: 3 to 32 letters, digits, dashes or dots." |
| Where | Rules, Add item, Import |

**Possible causes:** signs or accents that a barcode cannot hold, or letters already taken by another type.

**What the person can do:** Use other letters.

**Resolution:** None needed.

## ZINV-ACC-001: The application is not switched on

| Field | Value |
| --- | --- |
| Severity | Medium |
| Message shown | "Assets & Inventory is not switched on for this organization." or "Assets & Inventory is not switched on for this organization, or you have no role in it." |
| Where | Every page |

**Possible causes:** the organization has not requested the application, or it was suspended; or the person has no role in the organization.

**What the person can do:** Ask an owner or administrator of the organization: **Contract & Billing → Applications**.

**Diagnostic steps (support):** 1. The entitlement `assets-inventory` of the organization must be active. 2. `tenants/{org}` in the `zebron-pos` database must have `inventory: true`; `syncInventoryTenantOnEntitlementWrite` copies it. 3. A role given a moment ago needs a fresh sign-in.

**Resolution:** If the entitlement is active but the flag is missing, save the entitlement again (suspend and reactivate) and read the log of `syncInventoryTenantOnEntitlementWrite`.

**Must never happen:** Data of an organization that is switched off being changed.

## ZINV-ACC-002: The item belongs to a person

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "This item is assigned to a person. A manager can open it." |
| Where | Scan, item page (Staff role) |

**Possible causes:** people with the Staff role do not see who has what.

**What the person can do:** Ask a manager.

**Diagnostic steps (support):** Items, history and links that name a person have `personal: true`.

**Resolution:** None needed.

**Must never happen:** A Staff member seeing which person has an item.

## ZINV-ACC-003: The role does not allow this

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Only managers, administrators and owners can do this.", "Only owners and administrators can do this." or "Your role in this organization does not allow this." |
| Where | Catalogue, Import, Returns, Rules, actions |

**Possible causes:** the person's role is too low.

**What the person can do:** Ask a manager or an administrator.

**Diagnostic steps (support):** Roles: `organizationMemberships/{uid}_{org}`. A role changed a moment ago needs a fresh sign-in.

**Must never happen:** A change made by someone without the role.

## ZINV-ACC-004: Not set up yet

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Set up Assets & Inventory first: an administrator opens it and chooses Set up." |
| Where | Every page |

**Possible causes:** the application was switched on, but nobody has set it up.

**What the person can do:** An owner or administrator opens **Assets and inventory** and presses **Set up**.

**Diagnostic steps (support):** `tenants/{org}/settings/inventory` does not exist yet.

---

## Related documents

- ZEB-INV-UM-001 User manual (English and French)
- ZEB-INV-ARC-001 Design
- ZEB-OPS-SOP-002 Incident management

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Zebron platform team (drafted with Claude) | First draft, with phase 1 |
