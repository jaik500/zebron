---
id: ZEB-INV-ERR-001
title: "Zebron Assets & Inventory: Error catalogue"
application: Zebron Assets & Inventory
type: Error catalogue
version: 0.12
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
person's language; the ID is the same. The `STK`, `CNT` and `RFD` messages come
with phase 2 (stock, on zebron.org since ZEB-PLT-RN-096), the `TKT` messages
with phase 1b (tickets). The `REQ`, `PO`, `RCV` and `SUP` messages come with
phase 3 (buying, on zebron.org since ZEB-PLT-RN-100); all
others apply from phase 1.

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
| ZINV-ACC-005 | The organization limited this for the role | Low |
| ZINV-ACC-006 | The export needs access to everything | Low |
| ZINV-STK-001 | Not stocked at this location | Low |
| ZINV-STK-002 | Transfer already received or cancelled | Low |
| ZINV-STK-003 | More taken away than there is | Medium |
| ZINV-STK-004 | Something is missing or wrong in a stock form | Low |
| ZINV-STK-005 | Not enough left in the batch | Low |
| ZINV-STK-006 | Too many batches | Low |
| ZINV-STK-007 | The unit cannot change | Low |
| ZINV-STK-008 | Two products for one item | Medium |
| ZINV-STK-009 | Another unit | Low |
| ZINV-STK-010 | Maximum under the minimum | Low |
| ZINV-STK-011 | Transfer to the same place | Low |
| ZINV-STK-012 | Not linked to the catalogue | Low |
| ZINV-STK-013 | More received than sent | Low |
| ZINV-STK-014 | Batches hold more than the stock | Low |
| ZINV-STK-015 | Totals asked again too soon | Low |
| ZINV-STK-016 | The picture is not usable | Low |
| ZINV-STK-017 | The picture belongs to the catalogue | Low |
| ZINV-CNT-001 | The count is closed | Medium |
| ZINV-CNT-002 | Answers still on the phone | Medium |
| ZINV-CNT-003 | Nothing chosen to count | Low |
| ZINV-CNT-004 | Nothing counted yet | Low |
| ZINV-RFD-001 | More refunded than sold | Medium |
| ZINV-RFD-002 | The refund is not complete | Low |
| ZINV-RFD-003 | Zebron POS is not switched on | Low |
| ZINV-RFD-004 | The sale is not on the server yet | Medium |
| ZINV-SAL-001 | The dates of the sales figures cannot be used | Low |
| ZINV-TKT-001 | The item is not in the ticket's organization | Low |
| ZINV-TKT-002 | Too many items on a ticket | Low |
| ZINV-TKT-003 | Not your equipment | Low |
| ZINV-TKT-004 | The ticket is not linked to the item | Low |
| ZINV-REQ-001 | Own request | Low |
| ZINV-REQ-002 | Above the person's limit | Low |
| ZINV-REQ-003 | Nobody can approve the amount | Medium |
| ZINV-REQ-004 | No exchange rate | Low |
| ZINV-REQ-005 | Something is missing on the request | Low |
| ZINV-REQ-006 | The step waits for someone else | Low |
| ZINV-REQ-007 | Already approved by this person | Low |
| ZINV-REQ-008 | Approves for other locations | Low |
| ZINV-REQ-009 | The approval rules could not be saved | Low |
| ZINV-REQ-010 | The request has changed | Low |
| ZINV-REQ-011 | The currency changed after the rules were set | Medium |
| ZINV-PO-001 | The order has changed | Low |
| ZINV-PO-002 | The PDF could not be made | Medium |
| ZINV-PO-003 | No supplier or no place of delivery | Low |
| ZINV-PO-004 | Above the approved amount | Low |
| ZINV-PO-005 | Date in the past, or no reason | Low |
| ZINV-RCV-001 | More arrived than was ordered | Medium |
| ZINV-RCV-002 | Nothing entered | Low |
| ZINV-RCV-003 | Serial numbers do not fit | Low |
| ZINV-RCV-004 | Day of arrival not possible | Low |
| ZINV-RCV-005 | Too many pieces in one delivery | Low |
| ZINV-SUP-001 | Something is wrong in the supplier form | Low |
| ZINV-SUP-002 | The supplier already exists | Low |
| ZINV-AST-010 | The service could not be recorded | Low |
| ZINV-AUT-001 | The automatic rule could not be saved | Low |
| ZINV-AUT-002 | The automatic rules stopped for today | Medium |
| ZINV-INV-001 | Something is missing on the invoice | Low |
| ZINV-INV-002 | The invoice is already recorded | Medium |
| ZINV-INV-003 | The invoice has changed | Low |
| ZINV-INV-004 | Accepting one's own entry | Low |
| ZINV-BAS-001 | No name, or the saved picture is gone | Low |
| ZINV-FND-001 | Something is missing in the message (public page) | Low |
| ZINV-FND-002 | Too many messages (public page) | Low |
| ZINV-SVC-001 | The opening hours or response times could not be saved | Low |
| ZINV-SVC-002 | The service offered could not be saved | Low |
| ZINV-SVC-003 | A question was not answered | Low |
| ZINV-SVC-004 | The service is no longer offered | Low |
| ZINV-PRB-001 | The problem could not be saved | Low |
| ZINV-PRB-002 | The problem no longer exists | Low |
| ZINV-PRB-003 | The ticket is of another organization | Low |
| ZINV-PRB-004 | The problem is full | Low |
| ZINV-CHG-001 | The planned change is not complete | Low |
| ZINV-CHG-002 | The planned change was updated | Low |
| ZINV-CHG-003 | Nobody else can approve the change | Medium |
| ZINV-CHG-004 | What the change affects has changed | Low |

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

**Diagnostic steps (support):** `tags/{TAG}` in the data home names the item.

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

**Diagnostic steps (support):** Check `tags/{TAG}`. A USB scanner set to another keyboard language gives wrong letters: scan the QR code, or set the scanner to the keyboard of the computer.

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

## ZINV-ACC-005: The organization limited this for the role

| Field | Value |
| --- | --- |
| Severity | Low |
| Message shown | "Your organization's administrators have limited this for your role." |
| Where | Every action, also refunds at the till |

**Possible causes:** under **Administration → Application access** an owner or administrator chose a higher role for opening, changing or deleting.

**What the person can do:** Ask an owner or administrator of their organization. Zebron does not change it for them.

**Diagnostic steps (support):** `organizations/{org}/applications/{pos or assets-inventory}.access` and its copy `tenants/{org}.access` (database `zebron-pos`) must be the same; if not, check `syncPosTenantOnEntitlementWrite` and `syncInventoryTenantOnEntitlementWrite` in Cloud Logging. The audit log says who changed it.

**Must never happen:** a level wider than Zebron's own role rules.

## ZINV-ACC-006: The export needs access to everything

**Message:** "Your organization does not give your role access to all of
Assets & Inventory. Ask an owner to export it. (ZINV-ACC-006)"

**When:** an administrator presses **Administration → Your data → Export
inventory data** while **Application access** keeps opening or changing Assets &
Inventory for the owner. The export holds everything, so it follows the same
limit. A Zebron platform administrator without a role in the organization gets
it too: Zebron does not open an organization's inventory.

**What to do:** an owner exports the data, or gives administrators access again
under **Administration → Application access**.

## ZINV-STK: stock and transfers

Data: `tenants/{org}/stores/{store}/products` (the running number) and
`stockMovements` (the ledger), `tenants/{org}/transfers`. **Must never happen**
for all of them: a stock number that differs from the sum of its movements since
the last count. If it does, escalate with the item and the location; do not
correct it first.

| Error ID | Message shown | Cause | What the person can do | Diagnostic (support) |
| --- | --- | --- | --- | --- |
| ZINV-STK-001 | "… is not stocked at this location." | Taking away or transferring an item the place never had | Choose the right place, or receive it there first | `stocked` on the item lists its places |
| ZINV-STK-002 | "This transfer was already received or cancelled. Reload the page." | Two people, or an old page | Reload | `status`, `receivedByName` on the transfer |
| ZINV-STK-003 | "…: only … in stock here. Count it or correct the quantity first." | More taken away than recorded | Check the place; look for a delivery nobody recorded | The item's **What happened at …** |
| ZINV-STK-004 | "…: enter a whole quantity above zero.", "Choose the reason of the adjustment.", "The same item is on two lines…" and similar | A field is empty or wrong | Follow the message | None |
| ZINV-STK-005 | "…: only … left in batch …" | The write-off names a batch with less | Choose another batch, or **The first to expire** | Quantities per batch are worked out, not observed |
| ZINV-STK-006 | "… already has 30 batches with stock here…" | Old batches never written off | Count the item, or write off old batches | `batches` on the product |
| ZINV-STK-007 | "The unit cannot change once the item has stock at a location. Add a new item instead." | Unit and kilogram mixed up | New item with the right unit; set the old one to not used | None |
| ZINV-STK-008 | "… already has a product at this location." | Two POS products of one store linked to one item | Link the second to another item, or add it as new | Often a duplicate product in the POS |
| ZINV-STK-009 | "… is counted in another unit. Link it to another item." | Product by the kg, item by the unit, or the reverse | Choose or add an item with the same unit | None |
| ZINV-STK-010 | "The maximum must be above the minimum." | Levels reversed | Correct them | None |
| ZINV-STK-011 | "Choose two different locations." | Same place twice | Choose the other place | None |
| ZINV-STK-012 | "… is not linked to the catalogue yet. Open Stock → Link POS products first." | A POS product was never linked | A manager links it | `itemId` missing on the product |
| ZINV-STK-013 | "…: … were sent. Record the extra ones as received stock." | More arrived than was sent | Receive the quantity sent, then **Receive stock** for the rest | None |
| ZINV-STK-014 | "…: the batches hold more than the … in stock." | Batches corrected above the stock | Lower the batches, or correct the stock first | No screen uses this yet |
| ZINV-STK-015 | "These figures were made less than a minute ago." | **Work out the totals again** pressed twice | Wait a minute | None |
| ZINV-STK-016 | "The picture could not be saved. Choose another JPEG, PNG or WebP picture." | The file is not a JPEG, PNG or WebP picture, or is over 60 KB after the page made it small | Choose another picture. The item or product itself: in Zebron nothing is saved; at the till the product is saved without the picture | `readPhoto` in `inventory-core.ts` |
| ZINV-STK-017 | "The picture of “…” comes from the catalogue. Change it in Zebron (Assets and inventory → Stock)." | The till tried to change the picture of a product linked to the catalogue (linked while the form was open) | Change it on the stock item | `saveProductPhoto` in `inventory-stock.ts` |

## ZINV-CNT: counts

Data: `tenants/{org}/counts/{id}`, answers in `pages`, result in
`results/latest`. **Must never happen:** an approved count that changed an item
nobody counted, or the same count applied twice.

| Error ID | Message shown | Cause | What the person can do | Diagnostic (support) |
| --- | --- | --- | --- | --- |
| ZINV-CNT-001 | "This count is closed. Reload the page." | A manager finished, approved or cancelled it | Ask the manager. **Go on counting** opens a finished count again until it is approved | `status` of the count |
| ZINV-CNT-002 | "Some counted lines are still on this phone. Connect to the internet and try again." | The phone is offline or still sending | Connect, wait for **Everything is saved and sent.** | **Never tell them to sign out or clear the browser:** the answers would be lost |
| ZINV-CNT-003 | "Choose what to count." | No category chosen | Choose one, or **All stock** | None |
| ZINV-CNT-004 | "Nothing was counted yet." | **Finish counting** on an empty count | Count, or cancel it | None |

## ZINV-RFD: refunds at the till

Data: `tenants/{org}/stores/{store}/refunds`; the sale is never changed. Shown
by Zebron POS. **Must never happen:** more refunded than was sold on a receipt.

| Error ID | Message shown | Cause | What the person can do | Diagnostic (support) |
| --- | --- | --- | --- | --- |
| ZINV-RFD-001 | "…: only … can still be refunded on this receipt." | Part was refunded before | Refund the rest only | `refunds` with the same `saleId` |
| ZINV-RFD-002 | "Choose what the customer brings back.", "Choose how the money is given back.", "Write why the goods come back." or "This line is not on the receipt." | A field is empty | Follow the message | None |
| ZINV-RFD-003 | "Zebron POS is not switched on for this organization." | The POS was switched off | The owner requests it | Entitlement `pos` |
| ZINV-RFD-004 | "This sale has not reached the server yet. Connect the till that made it, then try again." | Sold on a till that is still offline | Bring that till online | **Unsent sales** on that till |
| ZINV-SAL-001 | "Choose a start date before the end date, not in the future and at most 366 days apart." | **Performance** at the till, custom dates | Change the dates | None |

## ZINV-TKT: tickets about items

Data: `ciIds` and `ciLinks` on `supportTickets/{id}` (main database), the
counters `tickets` on `tenants/{org}/cis/{id}`. **Must never happen:** a ticket
linked to an item of another organization.

| Error ID | Message shown | Cause | What the person can do | Diagnostic (support) |
| --- | --- | --- | --- | --- |
| ZINV-TKT-001 | "This item is not in the ticket's organization." | The item belongs elsewhere, or the ticket has no organization | Search for the item again from the ticket | `organizationId` of the ticket. Do not say where the item belongs |
| ZINV-TKT-002 | "A ticket can be linked to at most 10 items." | An eleventh item | Unlink one, or open a second ticket | None |
| ZINV-TKT-003 | "You can report a problem only with equipment that was given to you." | A member reports an item that was taken back or given to someone else | Reload **My equipment**; write a ticket without the item under **Help & Support** | `assignee.userId` of the item |
| ZINV-TKT-004 | "This ticket is not linked to the item. Link it first, then try again." | The item was unlinked while **Send to repair** was open | Link it on the ticket, then send it to repair | `ciIds` of the ticket |

A wrong number of open tickets on an item corrects itself with the next change
of one of its tickets.

## ZINV-REQ: requests and approvals

Data: `tenants/{org}/requests/{id}`; the
rules, limits and rates in `settings/approvals`. **Must never happen:** a
request approved by the person who made it, or by one person for two steps
(except an owner). If it does, escalate as urgent with the request number.

| Error ID | Message shown | Cause | What the person can do | Diagnostic (support) |
| --- | --- | --- | --- | --- |
| ZINV-REQ-001 | "You cannot approve your own request." | True for every role, owners too | Ask another manager, administrator or owner | `requesterUid` |
| ZINV-REQ-002 | "The amount is above your approval limit. Someone with a higher limit approves it." | A personal limit | Tell someone with a higher limit | **Rules → Approvals → Personal limits** |
| ZINV-REQ-003 | "Nobody can approve an amount of …" | The rule needs a role nobody else has, or the limits leave no one | An administrator changes the rule or the limit, or gives another person the role | Common in an organization with one owner and nobody else. They can still use **Receive stock** |
| ZINV-REQ-004 | "There is no exchange rate for … yet. …" | Request in another currency | An administrator enters the rate under **Rules → Approvals** | `rates` |
| ZINV-REQ-005 | "Put 1 to 50 lines on a request.", "Say what each line is.", "…: enter the price of one, or your best estimate." or "Write why, so the requester knows what to do." | A field is empty | Follow the message | None |
| ZINV-REQ-006 | "This step waits for someone else." | The step needs a higher role or named people | Wait. The request says who | `rule.steps` and `waitingFor` |
| ZINV-REQ-007 | "You already approved this request. Another person approves this step." | The same person at two steps | Another person approves | `approvals` |
| ZINV-REQ-008 | "You approve for other locations only." | The person's limit names locations | Someone for that location approves | **Personal limits** |
| ZINV-REQ-009 | "The first rule starts at 0.", "Each rule starts at a higher amount than the one before.", "Give each rule 1 to 3 steps.", "Keep 1 to 10 approval rules." or "Choose the people of each step. …" | The rules do not fit together | Follow the message | None |
| ZINV-REQ-010 | "This request has changed since you opened it. Reload the page." | Someone else decided or changed it | Reload and read it again | `status`, `step`, `round` |
| ZINV-REQ-011 | "The organization's currency changed after the approval rules were set. …" | The amounts of the rules are in the old currency | An administrator checks the amounts and presses **Save** | `currency` in `settings/approvals` and `settings/inventory` |

## ZINV-PO: purchase orders

Data: `tenants/{org}/purchaseOrders/{id}`.
**Must never happen:** an issued order whose lines, prices or total change, or
two orders with one number.

| Error ID | Message shown | Cause | What the person can do | Diagnostic (support) |
| --- | --- | --- | --- | --- |
| ZINV-PO-001 | "This order has changed. Reload the page." | Issued, received or cancelled by someone else | Reload | `status` |
| ZINV-PO-002 | "The PDF could not be made. Check your connection and try again." | No connection, or the page was opened before an update | Reload the page and try again | The order itself is safe. Try the other language; a logo that cannot be read is left out |
| ZINV-PO-003 | "Choose where the goods are delivered." or "…: choose a supplier." | A choice is missing | Choose. Add the supplier first if needed | None |
| ZINV-PO-004 | "The total is above the … that was approved. …" | A price or quantity went up on the draft | Lower it, or make a new request | `approvedTotal` |
| ZINV-PO-005 | "The delivery date is in the past. Change it first." or "Write the reason." | An old draft, or no reason to cancel | Follow the message | None |

## ZINV-RCV: deliveries

Data: `tenants/{org}/receipts/{id}`; stock
movements and items as for other receipts. **Must never happen:** the same
delivery counted twice after a slow connection.

| Error ID | Message shown | Cause | What the person can do | Diagnostic (support) |
| --- | --- | --- | --- | --- |
| ZINV-RCV-001 | "…: only … were still to come. …" | More typed than ordered | Count again. If it is true, **Yes, more arrived** | `received` on the line |
| ZINV-RCV-002 | "Enter what arrived." | Every line is 0 or empty | Enter the quantities | None |
| ZINV-RCV-003 | "…: there are more serial numbers than pieces." or "The serial number … is written twice." | Typing | One number on each line | None |
| ZINV-RCV-004 | "The day of arrival must be between the day of the order and today." | Wrong date | Correct it | `issuedOn` |
| ZINV-RCV-005 | "At most 50 pieces of equipment in one delivery. Save it in parts." | A large delivery | Save 50, then receive the rest | None |

A delivery cannot be changed afterwards. Correct the stock with **Correct the
stock**; take an item registered by mistake out of use.

## ZINV-SUP: suppliers

Data: `tenants/{org}/suppliers/{id}`.

| Error ID | Message shown | Cause | What the person can do | Diagnostic (support) |
| --- | --- | --- | --- | --- |
| ZINV-SUP-001 | "Give the supplier a name." or "This email address is not complete." | A field is empty or wrong | Follow the message | None |
| ZINV-SUP-002 | "There is already a supplier called “…”." | Capitals and accents do not count | Open the existing one | `sortName` |

## ZINV-AUT, ZINV-INV, ZINV-BAS, ZINV-FND and maintenance (phase 4)

Data: `tenants/{org}/settings/automation` (rules, reminders), `daily/automation`
(today's runs and the last 50), `daily/reminders`, `supplierInvoices`,
`baselines`, `foundReports`. **Must never happen:** a rule that changes, approves
or orders something; the public page saying whether a tag exists; an invoice counted
twice.

| Error ID | Message shown | Cause | What the person can do | Diagnostic (support) |
| --- | --- | --- | --- | --- |
| ZINV-AST-010 | "The day of the service cannot be in the future.", "The next service must come after this one." or "This item is no longer in use. …" | Wrong date, or an item out of use | Correct the date | `lastServiceAt`, `nextServiceAt` on the item |
| ZINV-AUT-001 | "Rule …: choose …" or "Keep at most 20 automatic rules." | A condition or action does not fit the event, or nobody is chosen | Follow the message | Allowed lists: `automation-core.ts` |
| ZINV-AUT-002 | "The rules ran 500 times today and stopped until tomorrow. …" (also a notification to administrators) | A rule is too wide, or a very large import | Add conditions to the rule. It starts again the next day (Cameroon time) | `runs`, `paused`, `last` in `daily/automation` |
| ZINV-INV-001 | "Write the number of the invoice.", "… the total …", "… the reason." | A field is empty, or a date in the future | Follow the message | None |
| ZINV-INV-002 | "Invoice … of this supplier is already recorded (order …)." | The same number was typed before; spaces, capitals and signs do not count | Open that order. If the first entry is wrong: **Recorded by mistake** | Document `{supplier}_{number}` |
| ZINV-INV-003 | "This invoice has changed. Reload the page." | Somebody accepted or cancelled it a moment earlier | Reload | `status` |
| ZINV-INV-004 | "You recorded this invoice yourself. Another administrator accepts it." | Two administrators exist | The other one accepts it | `by` |
| ZINV-BAS-001 | "Give the saved picture a name." or "This saved picture no longer exists. …" | No name, or it was deleted | Follow the message | Kept 3 years (`expireAt`) |
| ZINV-FND-001 | "Write your name, a phone number or email address, and a message." | A visitor left a field empty | Fill it in | None |
| ZINV-FND-002 | "Too many messages were sent. …" | 5 an hour from one network, 50 an hour for one organization | Wait an hour | `formSubmissionLimits` (main database) |

## ZINV-SVC, ZINV-PRB, ZINV-CHG: the help desk (phase 5)

Data: `tenants/{org}/settings/serviceDesk`, `ticketTimes` (one clock per ticket, kept 2
years), `problems`, `changes`, `serviceOffers`, and `requests` with `type: "service"`.
**Must never happen:** a clock that stops a ticket from being sent or answered (its errors
are only logged: "Response time of a ticket not measured."); somebody approving their own
change while another person could; a ticket changed by its problem.

| ID | Message | Why | What to do | For developers |
| --- | --- | --- | --- | --- |
| ZINV-SVC-001 | "The time to solve cannot be shorter …", "Choose at least one day …", "The closing time must be …", "At most 20 services …" | The form under **Rules → Help desk** does not fit | Follow the message | `checkDesk` in `service-desk-core.ts` |
| ZINV-SVC-002 | "Give the service a name.", "Ask at most 5 questions.", "Keep at most 100 services. …", "The person who does this must have the Staff role or higher." | Something is missing, or the person left or has the Member role | Follow the message | `serviceOffers`, `deskPeople` |
| ZINV-SVC-003 | "Answer the question “…”." | A question of the service is empty | Answer it | None |
| ZINV-SVC-004 | "This service can no longer be asked for. Reload the page." | A manager switched it off a moment earlier | Reload; ask a manager | `serviceOffers.active` |
| ZINV-PRB-001 | "Say in a few words what keeps happening.", "Write the cause you found.", "Write how it was solved, …" | A status needs its text: **Cause known** the cause, **Solved** the solution too | Write it | `checkProblem` |
| ZINV-PRB-002 | "This problem no longer exists. Reload the page." | A wrong address, or another organization | Open it from the list | `problems` |
| ZINV-PRB-003 | "This request does not belong to your organization." | The ticket is personal or belongs to another organization | Use a ticket of the organization | `supportTickets.organizationId` |
| ZINV-PRB-004 | "A problem can hold at most 50 requests." | 50 tickets are in it | Make a second problem | `MAX_PROBLEM_TICKETS` |
| ZINV-CHG-001 | "Write what will be done.", "Choose 1 to 5 items …", "The start is in the past. …" and others | A field is empty, or a note is needed | Follow the message | `checkChange` |
| ZINV-CHG-002 | "This change was updated since you opened it. Reload the page." | Somebody decided, started or cancelled it a moment earlier | Reload | `changes.status`, `round` |
| ZINV-CHG-003 | "Nobody else can approve this change. …" | The rule names a role that only the requester has | An administrator changes **Rules → Help desk**, or gives somebody the role | `needsApproval` |
| ZINV-CHG-004 | "What this change affects is no longer the same. Look at the new list, then decide." | A link was added or ended after sending | Read the new list, approve again | Worked out again in `decideChange` |

---

## Related documents

- ZEB-INV-UM-001 User manual (English and French)
- ZEB-INV-ARC-001 Design
- ZEB-OPS-SOP-002 Incident management

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Zebron platform team (drafted with Claude) | First draft, with phase 1 |
| 0.2 | 2026-12-23 | Zebron platform team (drafted with Claude) | Phase 2: `ZINV-STK`, `ZINV-CNT` and `ZINV-RFD` (released with ZEB-PLT-RN-096) |
| 0.3 | 2026-12-23 | Zebron platform team (drafted with Claude) | Phase 1b: `ZINV-TKT` (on staging only) |
| 0.4 | 2026-12-23 | Zebron platform team (written with Claude) | What ZEB-PLT-RN-097 released is no longer marked as being tested. Owner approval needed |
| 0.5 | 2026-12-23 | Zebron platform team (written with Claude) | Phase 3: `ZINV-REQ`, `ZINV-PO`, `ZINV-RCV` and `ZINV-SUP` (on staging only) |
| 0.6 | 2026-12-23 | Zebron platform team (written with Claude) | `ZINV-ACC-005` (application access by role, being tested) |
| 0.7 | 2026-12-23 | Zebron platform team (written with Claude) | What ZEB-PLT-RN-100 released is no longer marked as being tested. Owner approval needed |
| 0.8 | 2026-12-23 | Zebron platform team (written with Claude) | Phase 4: `ZINV-AUT`, `ZINV-INV`, `ZINV-BAS`, `ZINV-FND` and `ZINV-AST-010` |
| 0.9 | 2026-12-23 | Zebron platform team (written with Claude) | Phase 5: `ZINV-SVC`, `ZINV-PRB` and `ZINV-CHG` |
| 0.10 | 2026-12-24 | Zebron platform team (written with Claude) | `ZINV-STK-016` and `ZINV-STK-017` (pictures of products) |
| 0.11 | 2026-12-25 | Zebron platform team (written with Claude) | `ZINV-ACC-006` (exporting the organization's inventory) |
| 0.12 | 2026-12-26 | Zebron platform team (written with Claude) | `ZINV-SAL-001` (dates of the till's Performance page) |
