---
id: ZEB-INV-ARC-001
title: "Zebron Assets & Inventory (design)"
application: Zebron Assets & Inventory
type: Architecture
version: 0.19
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-22
last_reviewed:
next_review:
classification: Internal
language: en
---

# Zebron Assets & Inventory: design

**Draft for the owner's approval.** Phase 1 is on zebron.org since
23 December 2026 (ZEB-PLT-RN-095), phase 2 since ZEB-PLT-RN-096, switched on
per organization. Phase 1b is there since ZEB-PLT-RN-097.
Phase 3 is there since ZEB-PLT-RN-100, phase 4 since ZEB-PLT-RN-102,
phase 5 since ZEB-PLT-RN-103. Where the built phases differ from the text
below, sections 15.4 to 15.10 are right.

This document turns the ideas and the screen mockup the owner approved on
22 December 2026, and the owner's additions of the same day, into a
design. Zebron Assets & Inventory is positioned as **light IT asset
management with a configuration database and hooks for a later service
desk**. In the product's own words, with no IT jargon on screen: *know what
you own, who has it, what it depends on, and what breaks if it breaks*.
The design covers what the application does, who can do what, where the
data lives, how it works with Zebron POS, employee records and support
tickets, what it costs, the order it is built in, and the decisions the
owner must take (section 16).

## 1. Purpose, scope and audience

**Purpose.** Organizations on Zebron need to know what they own (laptops,
phones, routers, tools, vehicles, software licences, internet lines), who
has it, what it is worth, what depends on what, and how much stock they hold
in each shop, warehouse or office, without spreadsheets and without
counting twice. Buying should follow the organization's own approval rules.

**Scope.** One application, **Zebron Assets & Inventory**, with one item
catalogue for two kinds of things:

- **Equipment and other configuration items** (in this document "CIs";
  on screen "items" or "equipment"): tracked one by one. Physical ones
  (assets) have a serial number and a printed tag with a QR code and a
  barcode. Non-physical ones (software, licences, services, networks,
  contracts) have no tag.
- **Stock**: tracked by quantity per location (rice, printer paper,
  medicines, spare parts), with batches and expiry dates where needed.

CIs are linked by typed **relationships** (depends on, runs on, part of,
installed on, covered by, assigned to, located at and others), so the
application can show what something depends on and what is affected when
it fails or goes for repair. Support tickets can be linked to CIs.

It covers equipment, relationships, tags and scanning, stock, requests and
approvals, purchase orders, receiving, suppliers, counts, automation rules,
dashboards and the ticket link. It does **not** cover payroll, accounting
ledgers, tax returns or paying suppliers. The help desk (phase 5) is in
sections 15.9 and 15.10.

**Audience.** The Zebron owner (decisions: sections 4, 15 and 16),
developers (sections 7 to 14), platform administrators (sections 3, 9 and
13).

## 2. Goals and non-goals

### Goals

1. One catalogue for equipment, other CIs and stock, with types the
   organization defines and custom fields per type.
2. Every CI has a record with its full history. Physical assets have a tag,
   serial, status, location, who has it and its value. Assigning an asset to
   a person asks for a condition photo and the person's confirmation.
3. Relationships between CIs, people, teams and locations, with direction,
   dates and who added them; a dependency map and an impact warning before
   something is sent to repair or retired.
4. Tags with a QR code and a Code 128 barcode, generated and printed in the
   browser on ordinary label sheets or thermal label printers; one **Scan**
   button that finds anything by tag, barcode or QR link.
5. When an employment ends (employee records, ZEB-PLT-ARC-004), Zebron lists
   the assets that person must return.
6. Stock is a **ledger of movements**. A quantity is never edited by hand; it
   changes only through a movement (received, sold, transferred, adjusted,
   damaged, returned, counted) that says who, when and why.
7. A sale in Zebron POS lowers stock with no extra step and no extra cost.
8. Stock takes, cycle counts and "verify by scan" checks on a phone, with
   the camera or a scanner, working without a connection; differences are
   approved by a manager before they change anything.
9. Requests follow approval rules the organization sets (by amount,
   category, department), then become purchase orders grouped by supplier,
   printed or shared as a branded PDF, received in one or several deliveries.
10. Reorder points **draft** a request or purchase order. Nothing is ordered
    automatically unless the owner switches that on.
11. Support tickets linked to CIs: a CI's ticket history, and the impact on
    dependent services shown on the ticket.
12. Fit Cameroon: phone first, offline where it matters, FCFA and USD,
    French and English, no paid outside services, cheap to run.

### Non-goals (not planned)

- Accounting (general ledger, SYSCOHADA statements) and tax depreciation.
  The book value shown is straight-line management information; an
  accountant decides tax treatment.
- Paying suppliers. Later, if the owner decides, Mobile Money payments
  (decision 9).
- Emails or SMS to suppliers. A purchase order is a PDF the staff send
  themselves, until the owner decides otherwise (decision 6).
- Automatic discovery of network devices (scanning a local network): out of
  scope for now (decision 13); CIs come from receiving, entry by hand and CSV
  import.
- A full service desk (incidents, problems, changes, service catalogue,
  SLAs): only the data choices that keep it possible (section 15.3).
- Manufacturing, e-commerce stock sync, GPS tracking of vehicles.
- Automatic ordering by default.

## 3. Who uses it

Roles are the existing organization roles. Each includes what the roles
below it can do. Approval limits come from the organization's approval rules
(section 10.6); the amounts below are the default rules.

| Role | Typical person | Can do |
| --- | --- | --- |
| `org_member` (1) | Any employee | See the assets assigned to them (**My equipment**), confirm receipt with a photo, **Report a problem** (opens a support ticket linked to the asset), ask for a return; raise a request |
| `org_staff` (2) | Storekeeper, cashier, technician | Everything above; count stock and verify by scan (assigned counts), receive deliveries, move assets between locations, scan, print and reprint tags, add and end relationships, link tickets to CIs, record damaged stock |
| `org_manager` (3) | Shop, team or IT manager | Everything above; add and edit items and CIs, assign and take back assets, send to repair, replace a damaged tag, transfers, stock adjustments, approve count and verification differences, **approve requests up to 100,000 FCFA** (default), create purchase orders, add suppliers |
| `org_admin` (4) | Operations, IT or finance lead | Everything above; CI types and custom fields, relationship types, label layouts, locations, approval rules, workflow and automation rules, retire / dispose / mark lost, **approve requests from 100,000 to 1,000,000 FCFA**, supplier invoices and three-way match, baselines |
| `org_owner` (5) | Business owner | Everything above; **second approval above 1,000,000 FCFA**; the switches that allow automatic ordering, the public "found this item?" page and (later) emails to suppliers |

Rules that always apply:

- Nobody approves their own request.
- A person's **approval limit** can be lowered (never raised above what their
  role allows) per person, for example a manager limited to 50,000 FCFA.
- People can be limited to some locations (a shop manager sees and moves
  stock of their shop only).
- Platform administrators have no access to an organization's inventory,
  except through the existing data export and support flows.

## 4. How it fits Zebron

| Part of Zebron | How Assets & Inventory uses it |
| --- | --- |
| **Application registry** (`core/registries/application.registry.ts`) | New entry `assets-inventory`, "Zebron Assets & Inventory", category `business`, route `/partner/org/:organizationId/inventory`, `requiresOrganization: true`, `autoProvision: false`, dependencies `core` |
| **Entitlement** (`organizations/{id}/applications/assets-inventory`) | Paid per organization like POS (decision 2). Requested in Contract & Billing, approved in Admin → Partner Requests. The tenant copy (section 10.1) switches the data on or off |
| **Organizations and roles** | Roles from the sign-in token (`zorg`), as the POS rules do. No new roles |
| **Employee records** (ZEB-PLT-ARC-004, `organizations/{orgId}/employees`) | Assets are assigned to an employee record (an "assigned to" relationship). The employee record page shows the person's assets. Ending an employment lists the assets to return (section 10.5). Built after employee management is complete (section 15.1) |
| **Support tickets** (`supportTickets`, `functions/src/support-tickets.ts`, organization support at `/partner/org/:organizationId/support`) | Tickets can be linked to CIs; a CI shows its ticket history; a ticket shows the impact on dependents (section 9) |
| **Zebron POS** (`zebron-pos` database, `tenants/{orgId}/stores/{storeId}/...`) | Stores are inventory locations; POS products are the stock of a store; POS sales already write stock movements, which become part of the ledger (section 11). Barcode scanners work the same way as at the till (section 8.5) |
| **Shared dashboard engine** (`src/app/shared/dashboards`) | Widgets (stock value, low stock, expiring, POs awaiting delivery, assets by status, open tickets by CI, spending by supplier) registered in the data-source and widget registries, for organization dashboards |
| **Business Ops** (`features/business`, transactions) | Later: a matched supplier invoice can be recorded as an expense there in one click. No automatic posting |
| **Notifications** (`users/{uid}/notifications`) | All new alerts are in-app notifications (section 12.3) |
| **Organization audit log** (`organizations/{id}/auditLogs`, `recordOrganizationEvent`) | Settings, rules, approvals and disposals are recorded there; stock, CI, relationship and tag history are in their own logs |
| **Data export and deletion** (`exportOrganizationData`, `dataDeletions`) | Everything is under `tenants/{orgId}` in the organization's data home, so the existing export and deletion cover it with little change |
| **Configuration foundation** (ZEB-PLT-ARC-003) | Default currency, VAT and language from the organization's country profile; automation follows section 7 of ARC-003 (shared steps, Firestore triggers, limits per organization) |
| **Company pages** (`companyPages`, public) | The optional public "found this item?" page shows only the organization's public name and logo from there (section 8.7) |

**Zebron (internal)** is proposed as the first user, for the Douala team's
equipment (decision 3): it exercises assets, relationships, tags,
assignment and offboarding before any customer pays.

## 5. Screens

The application opens at `/partner/org/:organizationId/inventory` in the
Zebron web app (lazy-loaded, so it adds nothing to other pages). Top bar:
**Assets and inventory**, the organization's name and a **Scan** button.
Tabs: **Stock**, **Assets**, **Map**, **Requests**, **Purchase orders**,
**Counts**, **Suppliers**, **Rules**. (**Map** is added to the approved
mockup for the dependency map.) People see only the tabs their role allows
(a member sees Assets, filtered to their own, and Requests, filtered to
their own).

**Menu since 2026-12-24** (15 tabs in one row hid the last ones): three groups, with the
pages of the open group in a second row. **Assets** (Assets, My equipment, Returns,
Found items, Book value), **Stock and purchasing** (Stock, Counts, Transfers,
Catalogue, Suppliers, Purchase orders), **Requests and support** (Requests, My
approvals, Help desk, Reminders). **Rules** is a gear in the bar. Members have My equipment and
Requests without groups. Addresses and roles did not change
(`inventory-menu.ts`).

### 5.1 Stock (overview), from the mockup

- **Tiles**: **Stock value** (at cost, all locations, "as of 06:00"),
  **Low stock** (items below their minimum somewhere), **Expiring in 30
  days**, **POs awaiting delivery**. Each tile opens the filtered table.
- **Search or scan**: type a name, SKU or barcode, or tap the camera icon to
  scan; the item opens.
- **All locations** selector: one location or all.
- **Transfer**: opens a transfer (from, to, lines by search or scan). **Send**
  writes the transfer-out movements; the receiving location confirms with
  **Receive**, which writes the transfer-in movements and flags any
  difference.
- **Draft reorder**: makes a draft request (or draft purchase orders, one
  per usual supplier) for every item below its minimum at the chosen
  location, with the suggested quantity (up to the maximum, or the reorder
  quantity). Nothing is sent; the draft opens for editing.
- **Table** of items by location: item, location, quantity, unit, minimum,
  status pill: **OK**, **Below min**, **Out at a store**, **Expires
  12 Jan**. 50 rows per page. Tapping a row opens the item: stock per
  location, batches and expiry, the movement ledger (filterable), buttons
  **Adjust** (manager: quantity change, reason required: damaged, lost,
  found, correction), **Record damaged**, **Transfer**, **Print label**
  (an internal code label for items with no manufacturer barcode).

### 5.2 Asset (CI) record, from the mockup

- Header: name, tag **ZB-LAP-0007**, serial, type, location, status pill
  (**Assigned**), and "Last seen 3 Jan at Akwa office by Paul" (section 8.6).
  Non-physical CIs (a licence, "Office internet") have the same page without
  tag, serial and condition photo.
- **Assigned to**: the employee record (or team, location, project), since
  when, the condition photo taken at hand-over, and "Return due when
  employment ends". Buttons:
  - **Return**: the asset comes back; asks for a condition photo and the
    location it goes to; status **Returned**, then **In stock** after a check.
  - **Send to repair**: supplier or technician, expected date; status
    **In repair**. If anything depends on the asset, the **impact warning**
    opens first (5.7). The history records the cost when it comes back.
  - **Print tag**: opens the Print tags dialog (5.9) for this asset.
- **Value and care**: cost, the purchase order it came from, **book value
  today** (straight line), warranty end, insurance end, next service, and
  the contracts that cover it.
- **Relationships** panel (5.5).
- **Tickets**: "3 repair tickets this year, 1 open", with the list (5.10).
- **History**: a timeline of every event (requested, approved, ordered,
  received, assigned, returned, repaired, moved, linked, unlinked, tag
  printed, tag replaced, verified, retired) with who and when.
- Menu: **Replace damaged tag** (manager), **Retire**, **Dispose** (with
  reason and value received), **Mark lost** (admins; impact warning first),
  each confirmed.

### 5.3 Purchase request, from the mockup

- Lines: item (asset or stock, from the catalogue or free text), quantity,
  unit price, line total; supplier if known; the request total in the
  organization's currency.
- **Approval rule applied**, for example "From 100,000 to 1,000,000 FCFA:
  an administrator approves", and each step with who approved and when.
- Buttons for an approver: **Approve and create PO** (on the last approval,
  creates one draft purchase order per supplier), **Change** (sends back to
  the requester with a note), **Reject** (note required). The requester can
  **Withdraw** while it is not approved.

### 5.4 Phone stock take, from the mockup

- Camera view at the top: point at a barcode or QR tag; a beep and the item
  appears. A Bluetooth or USB scanner works too. Without a barcode: search
  by name.
- For each item: **expected** (hidden in a blind count) and **counted**
  (number pad; +1 on each scan of the same code).
- Progress ("124 of 380 items"), the list of **differences** so far,
  **Save next** (saves the line on the phone and moves to the next item in
  the count's order), **Finish** (sends the count for approval).
- Offline indicator: "Offline: 37 lines saved on this phone, sent when you
  are back online". Nothing is lost if the browser is closed.
- The same screen runs a **Verify by scan** check of equipment at a location
  (section 8.6): the list shows the assets expected there, each ticked when
  scanned; **Finish** lists missing ones and ones found that belong
  elsewhere.

### 5.5 Relationships panel (on every CI record)

- Two lists: **This item depends on / uses** (upstream) and **Depends on
  this item** (downstream), grouped by relationship type in plain words:
  "Runs on: Akwa server", "Required by: POS at Akwa store", "Part of: Akwa
  network rack", "Covered by: Orange Business support contract", "Assigned
  to: Marie N.", "Located at: Akwa office". Counts show without loading the
  lists ("Required by 6").
- **Add relationship**: choose the type (in plain words, in either
  direction, for example "is required by"), then search or **scan** the
  other item, person, team or location; optional note and start date;
  **Add**. Refused with a message when the link already exists
  (`ZINV-REL-001`) or links an item to itself (`ZINV-REL-002`). If the new
  link closes a dependency loop, a warning shows the loop ("Akwa server →
  Office internet → Akwa server") and asks **Add anyway** or **Cancel**
  (`ZINV-REL-003`).
- Each line: **End** (sets the end date; the link stays in history),
  **Note**, and who added it and when.
- **Show ended** shows past relationships with their dates.
- **Open map** opens the dependency map centred on this item.

### 5.6 Dependency map (Map tab, or Open map from a record)

- Pick a starting item (search or scan). The map shows it in the middle and
  its relationships **2 levels deep** (choose 1 to 4).
- Filters: relationship types (for example only "depends on" and "runs
  on"), CI types, hide ended links, hide people.
- Tap a node: name, type, status, open tickets; **Open record**, **Centre
  here**, **Expand** (one more level from that node).
- Nodes in repair, retired or lost are drawn in warning colours; nodes with
  open tickets carry a badge.
- When a level has more than the cap (section 7.6), the map shows "+12 more"
  as one node that opens the list.
- **On phones** the map is shown as an indented list (a tree you can open
  level by level); the drawn graph is for tablets and computers. Both use the
  same data.
- **Impact** button: shows the impact list (7.4) for the selected node.

### 5.7 Impact warning dialog

Opens before **Send to repair**, **Retire**, **Dispose** and **Mark lost**
when the item has dependents (the record's counts say so, so items without
dependents skip it at no cost), and on a ticket linked to the item (5.10).

- Title: "If **Akwa router** is unavailable:"
- Grouped list: **Services** ("POS at Akwa store", "Office internet"),
  **Locations** ("Akwa store"), **People** ("4 people use items that depend
  on it"), **Other items**, each with open ticket counts ("4 open tickets").
- How far the effect goes is shown ("3 levels"); a capped list says so.
- Buttons: **Continue** (records in the history that the warning was seen,
  and, if an automation rule says so, notifies the owners of the affected
  services), **Cancel**.

### 5.8 Scan screen and quick actions

- The **Scan** button (top bar, every tab) opens the camera; a connected
  scanner also works from any screen (section 8.5).
- It recognises a Zebron QR link, a tag (`ZB-LAP-0007`), a manufacturer
  barcode (EAN/UPC) or an internal stock code, and opens a card:
  - for an asset: name, tag, status, who has it, where it is; **View**,
    **Assign**, **Return**, **Move location**, **Send to repair**, **Count**
    (adds it to the open count or verification at this location);
  - for a stock item: stock at this location; **View**, **Receive**,
    **Transfer**, **Record damaged**, **Count**.
- Unknown code: "Not found in this organization" with **Add as new item**
  (managers) (`ZINV-TAG-002`).
- Quick actions taken here update "last seen" (8.6). Looking only does not.

### 5.9 Print tags dialog

- Opened from a record (**Print tag**), from the Assets list (select
  assets → **Print tags**), or after receiving (**Print tags for this
  delivery**; all new assets of a purchase order).
- Choose: **layout** (A4 sheet 3 × 8, A4 sheet 4 × 10, thermal label
  50 × 25 mm, or a layout the organization defined), **start position** on
  a partly used sheet, what to show (logo, item name, serial), copies.
- Preview of one label and the page; **Download PDF** or **Print**.
- Reason, recorded in the tag history: **New**, **Reprint**, **Replace
  damaged tag** (same tag number; managers).

### 5.10 Tickets on equipment

- On the **organization's support page**, a ticket has **Link equipment**:
  search or scan one or more CIs (up to 10). Linked CIs show as chips with
  their status.
- On a ticket with linked CIs: the **impact** box ("Akwa internet is down:
  the POS at Akwa depends on it, 4 open tickets") from the same traversal as
  5.7, and, for a physical asset not already in repair, a prompt **Send to
  repair?** that opens the asset's Send to repair with the ticket number
  filled in.
- On a CI record: the **Tickets** section (counts at once; the list loads
  when opened): number, subject, status, date; **Open ticket**; **Report a
  problem** creates a new ticket already linked.
- From **My equipment**, **Report a problem** does the same for a member's
  own asset.

### 5.11 The other tabs

- **Assets**: list with filters (CI type, class, status, location, person),
  search or scan, **Add item** (one, or several from a delivery with
  serials), **Import** (CSV, phase 1, for organizations moving from a
  spreadsheet; existing tag numbers can be kept). Bulk **Print tags**. A
  member sees **My equipment** only: their assets, **Confirm receipt**
  (photo) and **Report a problem**.
- **Requests**: my requests, services to do, all (managers); status filters;
  **New request**.
- **My approvals** (managers and above): requests and planned changes whose
  `waitingFor` names the person, and finished counts, the longest waiting
  first, with the number on the menu. Decided on their own pages, never from
  the list.
- **Purchase orders**: list by status (Draft, Issued, Partly received,
  Received, Closed, Cancelled) and supplier. A PO page has **Issue** (locks
  it, numbers it, makes the PDF), **Download PDF**, **Receive** (lines,
  quantities, batch numbers and expiry, serials for assets, delivery note
  photo; a partial delivery leaves the rest open; new assets get tags and
  **Print tags for this delivery**), **Supplier invoice** (number, date,
  amount, photo; phase 4 matches it), **Cancel** (reason).
- **Counts**: planned and past counts and verifications; **New count**
  (location, full, cycle or verify by scan, scope by category or a list,
  blind or not, who counts). A submitted count shows each difference with
  its value; the manager **Approves** or **Asks for a recount** of some
  lines.
- **Suppliers**: name, contact, NIU, payment terms, currency, prices per
  item, lead time, on-time history ("14 of 16 orders on time, 2 days late
  on average"). **Add supplier**.

### 5.12 Rules tab (administrators)

Sections, each change recorded in the audit log:

- **Approval rules** and people's approval limits and locations.
- **Item types** (CI types and stock categories): name, class (equipment,
  software, licence, service, network, contract, stock), tag prefix,
  custom fields (up to 20: text, number, date, list, yes/no; required or
  not), useful life and residual value for equipment.
- **Relationship types**: the default set (section 7.2), each with its
  label both ways in French and English, which types of items it may join,
  whether it carries impact and in which direction, whether loops are
  checked. Add a type, rename, switch off (existing links stay, read only).
  Default types cannot be deleted.
- **Tags and labels**: the organization's tag prefix (for example `ZB`),
  numbering per type, label layouts (the built-in ones and custom sizes:
  page, columns, rows, margins, label size), what labels show by default,
  logo, and the switch for the public **found this item?** page (owner).
- **Workflow**: status labels, hidden optional statuses, required steps.
- **Automation**: "when → then" rules (section 12).
- **Numbering** prefixes for requests and purchase orders.

### 5.13 Phones and offline

- Every screen is designed for a phone first: one column, large buttons,
  the camera for scanning, photos compressed on the phone to about 200 KB
  before upload.
- **Offline**: counts, verification and receiving keep their work on the
  phone (IndexedDB) and send it when the connection returns; the item list
  is saved on the phone when the count or delivery is opened, so scanning
  finds items without a connection. Other screens need a connection and say
  so ("You are offline. This page needs a connection.") rather than showing
  old numbers as if they were current. The web app's service worker keeps
  the application itself available offline once it has been opened.
- The till keeps working offline exactly as today; its sales reach the
  ledger when it reconnects.

## 6. Lifecycle and stock rules

### 6.1 Equipment (physical asset) statuses

**Requested → Approved → Ordered → Received → In stock → Assigned →
In repair → Returned → Retired / Disposed / Lost.**

- The core statuses are fixed (the code depends on them). An organization
  can rename them in its language, hide the optional ones (Requested,
  Approved and Ordered for assets added by hand; In repair), and add
  **required steps** (for example: condition photo on assignment; two
  approvals to dispose of anything above 500,000 FCFA).
- Allowed moves: In stock ↔ Assigned, Assigned → Returned → In stock,
  In stock or Assigned → In repair → In stock or Assigned, any → Retired,
  Disposed or Lost (admins). Retired, Disposed and Lost are final, except
  Lost → In stock (found), recorded as an event.

### 6.2 Other CI statuses

Software, services, networks: **Planned → Active → Down → Retired**
("Down" is set by hand or from a ticket, and shows on the map). Licences:
**Active → Expiring → Expired → Retired** (Expiring and Expired follow the
end date). Contracts: **Active → Ending → Ended**.

### 6.3 Stock rules

- Quantity = the sum of the movements (kept as a running total on the
  location's product document, changed only together with a movement).
- Stock may go below zero at a till (a sale is never blocked, as today);
  the overview flags it.
- **Batches and expiry** (per item, optional): each receipt can give a batch
  number and expiry date. Consumption is **first expiry, first out**
  (section 11.5).
- Units: `unit` or `kg` as in POS; an item can have a purchase unit and a
  conversion (a carton of 24) used at receiving.

### 6.4 Book value (depreciation)

Straight line, monthly:
`book value = max(residual, cost − (cost − residual) × months in service ÷ (life in years × 12))`.
Life and residual percentage come from the type (for example laptops 3
years, 0%; vehicles 5 years, 10%), overridable per asset. Computed when
shown, never stored, so it needs no scheduled job. Labelled "management
estimate, not tax depreciation".

## 7. Configuration items and relationships

### 7.1 Configuration items

Every asset is a CI. All CIs are documents of one collection, `cis`
(section 10.2), with a **class**:

| Class | Examples | Particular fields |
| --- | --- | --- |
| `equipment` | Laptop, router, generator, motorbike | Tag, serial, lifecycle 6.1, value, warranty, condition photos |
| `software` | Accounting software, Windows 11 | Vendor, version |
| `licence` | Microsoft 365 Business (10 seats) | Seats, seats used (counted from "uses licence" links), start and end dates, cost; **never the licence key itself** (at most its last 4 characters) |
| `service` | "POS at Akwa store", "Office internet", "Company e-mail" | Owner (people to notify), importance (low, normal, high), hours it is needed |
| `network` | "Akwa Wi-Fi", "Camtel fibre line" | Kind, provider (for example MTN, Orange, Camtel), line or circuit reference |
| `contract` | Maintenance contract, insurance policy, extended warranty | Supplier, start and end, value, what it covers (via "covers" links) |

Every CI has a **type** (the organization's item types, 5.12) with up to 20
custom fields. **Sites and locations** are the existing store documents
(`stores/{storeId}` with a `kind`, section 10.2), and **people and teams**
are employee records and organization groups: they can be the target of a
relationship without being CIs. Stock items are not CIs (they are counted,
not tracked one by one).

### 7.2 Relationship types (default set)

Each relationship is stored once, from → to, in its forward direction; the
screen shows the reverse label on the other side. **Impact** says which
end is affected when the other end is unavailable.

| Type ID | Forward (from → to) | Reverse | Joins | Impact | Loop check |
| --- | --- | --- | --- | --- | --- |
| `depends_on` | depends on | required by | any CI → any CI | **from** is affected when *to* is down | yes |
| `runs_on` | runs on | hosts | software, service → equipment, network | **from** | yes |
| `part_of` | part of | contains | equipment, network → equipment, network, service | **to** (the whole) is affected when a part is down | yes |
| `connected_to` | connected to | connected to | equipment, network ↔ same | none (an organization can switch it on) | no |
| `installed_on` | installed on | has installed | software → equipment | **from** | no |
| `licensed_to` | licensed to | uses licence | licence → CI, person, team | **to** is affected when the licence expires | no |
| `covered_by` | covered by | covers | equipment, service → contract | none (used for reminders and "covers 12 items") | no |
| `assigned_to` | assigned to | uses | equipment → person, team, project | **to** (people) when the item is down | no |
| `located_at` | located at | houses | equipment, network → location | none (the location shows in impact lists) | no |

Organizations can rename these, switch off the ones they do not use and add
their own (up to 30 types in all), choosing the joins, impact direction and
loop check. The IDs above never change, so automation and the later service
desk (15.3) can rely on them.

`assigned_to` and `located_at` are the current assignment and location: the
CI also keeps a copy of them (`assignee`, `storeId`) for fast lists, rules
and the offboarding query, written in the same transaction.

### 7.3 Rules for links

- **No duplicates**: the relationship's document ID is built from its ends
  and type (`<fromKey>~<type>~<toKey>`; for `connected_to` the two keys in
  sorted order), so the same link cannot exist twice (`ZINV-REL-001`).
  Ending and re-adding a link reuses the document and adds a period to its
  history.
- **No self links** (`ZINV-REL-002`), and the ends must match the type's
  allowed joins (`ZINV-REL-004`).
- **Loops**: for types with loop check, adding A → B first searches from B
  along the same types (up to 6 levels and 200 items); if it reaches A, the
  person is warned and may add it anyway; the link is then flagged
  `loop: true` and shown with a warning on the map.
- **History**: each relationship keeps its periods (start, end, who added,
  who ended), and every link and unlink is written to `relationshipLog`,
  which feeds the CI timelines and an organization-wide "Relationship
  history" list under the Map tab.
- **Who**: staff and above add and end relationships; assignment
  (`assigned_to`) follows the assign and return actions (managers); types
  are managed by administrators. All writes go through `inventoryAction`.

### 7.4 Tracking and impact: how the graph is read

The graph is never loaded whole. Each CI and relationship target carries
**counts** (`rel: {up, down, dependents}`), updated in the same transaction
as each link, so a record shows "Required by 6" without reading the links,
and the impact warning is skipped when `dependents` is 0.

- **Neighbours of one item**: two queries, `fromKey == X` and `toKey == X`
  (active links, optional type filter), up to 25 links each per page.
- **Map, N levels**: breadth first, in the browser, one pair of queries per
  item on the frontier; default 2 levels, at most 4; at most 150 items and
  25 links per item (then "+N more").
- **Impact**: the same breadth-first search, following only the directions
  that carry impact (7.2): links where X is the cause side. Up to 5 levels
  and 300 items. It stops at people and locations (they are listed, not
  followed). Results are grouped (services, locations, people, other items)
  with each one's open ticket count from its own counters (no extra reads).
- Computed in the browser, with the person's own read access, when the
  dialog, the map or the ticket box opens. The server computes it only
  when an automation rule needs it (for example to notify service owners),
  with the same caps.

### 7.5 Change history and baselines

- **Change history**: `relationshipLog` (who linked or unlinked what, when,
  with the note), read per CI (`keys array-contains`) and per organization
  (newest first, 50 per page).
- **Baselines** (phase 4, optional): **Save baseline** on a service records
  the items and links found from it (up to 300 items and 600 links) in one
  document; **Compare with today** lists what was added, removed or changed
  status. Useful before and after a change, and for the later change
  requests (15.3).

### 7.6 Limits

| Limit | Value |
| --- | --- |
| Relationship types per organization | 30 |
| Links shown per item and direction | 25 per page (more paged) |
| Map | 4 levels, 150 items |
| Impact | 5 levels, 300 items |
| Loop check | 6 levels, 200 items |
| Baseline | 300 items, 600 links |
| Tickets linked per ticket | 10 CIs |

No hard limit on links per item; the caps are on what one screen loads.

### 7.7 Automation with relationships

Examples the "when → then" rules (section 12) support:

- When an item goes **into repair** or **down**: notify the owners of the
  services that depend on it (impact search on the server).
- When a **licence expires** (or 30 days before): list the CIs and people it
  is licensed to, and notify the licence's owner.
- When a **contract ends**: list the items it covers.
- When an item is **retired** and something still depends on it: notify the
  administrators.

## 8. Tags, barcodes, printing and scanning

### 8.1 Tag numbering

- A tag is `<organization prefix>-<type prefix>-<number>`, for example
  `ZB-LAP-0007` (number padded to 4 digits, longer when needed). The
  organization prefix (2 to 4 letters) and each type's prefix are set under
  Rules → Tags and labels.
- Numbers come from a counter per type prefix (`counters/tag_<prefix>`),
  taken in the **same transaction** that creates the CI, so there are no
  gaps (CIs are never deleted, only retired).
- **Unique and never reused**: each tag has a document `tags/{tag}`, created
  in that transaction; a create on an existing tag fails
  (`ZINV-TAG-001`). Imported tags (stickers an organization already uses)
  go through the same check. A retired asset keeps its tag forever.
- Changing a prefix affects only new tags.
- Only physical equipment gets a tag; other CIs may get one if the
  organization wants (for example a network cabinet).
- **Stock items** keep their manufacturer barcode (EAN/UPC), as POS does
  today. An item with none gets an internal code `<prefix>-ITM-<number>`
  from the same kind of counter, printed as a Code 128 barcode; the POS
  scanner reads it like any barcode.

### 8.2 What the codes hold

- **QR code**: a short Zebron link, `https://zebron.org/t/<orgKey>/<tag>`
  (`orgKey` is the organization's public key, as on its company page). It
  holds no name, serial or person.
- **Code 128 barcode**: the tag text (`ZB-LAP-0007`), for handheld scanners.
- Opening the link: a signed-in person with access goes straight to the
  record; anyone else sees the public "found this item?" page if the
  organization has switched it on (8.7), or a sign-in page if not.

### 8.3 Generation in the browser

- No paid service: labels are drawn in the browser.
- Libraries (small, open source, permissive licences; size and licence
  checked again when built; loaded only on tag and scan screens):
  - QR: a QR encoder such as `qrcode-generator` (MIT) or `qrcode` (MIT);
  - Code 128: `JsBarcode` (MIT), Code 128 only;
  - PDF: `jspdf`, **already a dependency** of the web app.
- QR error correction level M; at least 15 mm wide on the label so phone
  cameras read it at arm's length.

### 8.4 Printing and layouts

| Layout | Labels | Label size | Shows |
| --- | --- | --- | --- |
| A4 sheet 3 × 8 | 24 | 70 × 37 mm | Logo (optional), QR, barcode, tag, item name, serial |
| A4 sheet 4 × 10 | 40 | 52.5 × 29.7 mm | QR, tag, item name; barcode if it fits |
| Receipt paper 80 mm (Epson TM-T20IV) | 1 per page | 72 × 48 mm on a page of 80 × 80 mm | QR (at least 25 mm), barcode, tag, item name, serial. Temporary: not sticky, fades |
| Thermal 50 × 25 mm | 1 per label | 50 × 25 mm | QR, tag, short name (no logo) |
| Custom | as set | page, columns, rows, margins, label size | chosen fields |

- Output is a **PDF** (A4 sheets; start position for partly used sheets) or
  a **print page** sized for the thermal printer (the browser's print
  dialog; no printer driver languages such as ZPL in the first phase).
- Batches: select assets → **Print tags**; or **Print tags for this
  delivery** after receiving. Up to 500 labels per print.
- **Reprint** prints the same tag again. **Replace damaged tag** (managers)
  prints the same tag number with reason "replace" and adds an event to the
  asset's history.

### 8.5 Scanning

- **Phone camera**: the browser's `BarcodeDetector` where it exists (Chrome
  on Android), otherwise a decoder library loaded only when needed (for
  example `zxing-wasm`, MIT, or `@zxing/browser`, Apache 2.0; checked for
  size when built), kept by the service worker after the first use. iPhones
  need the library.
- **USB and Bluetooth scanners** (keyboard wedge): the scanner types the code
  and presses Enter. The same approach as the Zebron POS till (`till.page.ts`:
  a scan field keeps the focus, and a code is a quick run of key presses
  ending in Enter), so a store's scanner works in both applications. The
  POS and the web app are separate repositories, so the small helper is
  copied, with the same tests.
- **What a scan finds**, in order: a Zebron QR link (organization and tag
  taken from it; a link of another organization is refused,
  `ZINV-TAG-003`), a tag (`tags/{tag}`, one read), a manufacturer barcode
  or internal code (`items` where `barcodes` contains it, one query).
- **Offline**: during counts, verification and receiving the item list on
  the phone is searched, so scanning works without a connection; the
  results are sent later (5.13). Elsewhere a scan needs a connection.

### 8.6 Audit trail, last seen and verify by scan

- **Tag history**: `tags/{tag}` keeps when it was created, how often it was
  printed, the last print and replacements. Each print is one
  `printJobs/{id}` document (who, when, layout, reason, the tags, up to
  500): one write per print, whatever the number of labels.
- **Last seen**: each CI has `lastSeen {at, by, byName, storeId, action}`,
  written **only with an action** (assign, return, move, count, verify,
  receive, repair), in the same write as that action. Looking up an item or
  opening its record does not write anything.
- **Verify by scan**: a count of kind `verify` for a location lists the
  equipment expected there; staff scan everything they find. On **Finish**:
  scanned items get `lastSeen` and a "verified" event; **missing** items
  and items **found that belong elsewhere** are listed for the manager, who
  can move them or ask an administrator to mark them lost. Organizations can
  plan a verification per location every 3, 6 or 12 months (a reminder from
  the daily job, section 12.2).

### 8.7 Public "found this item?" page (optional)

- Off unless the owner switches it on (decision 16).
- Opened from the QR link by someone not signed in to that organization. It
  shows only the organization's public name and logo (from its company
  page) and "This item belongs to <organization>. Found it? Send a message."
  It does **not** say whether the tag exists, and shows no item name,
  serial, person or location.
- **Send a message**: name, phone or e-mail, message. Sent through a callable
  (`reportFoundItem`) with the platform's form guard (honeypot, minimum fill
  time, per-network limits, `functions/src/form-guard.ts`); it creates an
  in-app notification for the organization's managers and a `foundReports`
  document. No email is sent.

## 9. Support tickets linked to CIs

A small hook on the existing support tickets, built once CIs exist
(phase 1b).

- **Where tickets are**: `supportTickets` in the main database, written
  only by Cloud Functions (`functions/src/support-tickets.ts`:
  `createSupportTicket`, `listOrganizationSupportTickets` and the ticket
  actions); organization tickets have `organizationId`, `scope:
  "organization"`, and are handled on `/partner/org/:organizationId/support`.
- **Link**: two fields on the ticket, written by the support functions
  (new action `linkCi` / `unlinkCi`, and `ciIds` accepted by
  `createSupportTicket`):
  - `ciIds: string[]` (up to 10, for `array-contains` queries);
  - `ciLinks: [{ciId, tag, name, class}]` (a copy to show the chips).
  The function checks that each CI is in the ticket's organization (one
  read per CI in the data home). No fan-out: nothing is written to every
  dependent.
- **Who can link**: `org_staff` and above of the ticket's organization; the
  member who opens a ticket from **My equipment** links their own asset.
  Platform administrators handling a ticket see the chips but cannot open
  the organization's records.
- **Counters on the CI**: `tickets {open, total, year, thisYear,
  repairThisYear}`, changed by the same functions when a ticket is linked,
  unlinked, closed or reopened (only tickets with `ciIds`; at most 10
  writes). The record shows "3 repair tickets this year" with no query.
- **Ticket history on a CI**: callable `listCiTickets` (organization staff
  and above): `supportTickets` where `organizationId == X` and `ciIds
  array-contains ciId`, newest first, 20 per page. Runs only when the
  Tickets section is opened.
- **Impact on the ticket**: the ticket page runs the impact search of 7.4
  for its linked CIs and shows the result with open ticket counts.
- **Send to repair** prompt: for a linked physical asset in stock or
  assigned; the repair event keeps the ticket number.
- **Rules**: no change. `supportTickets` stays functions-only, and CI reads
  are already allowed by the data home rules.
- **Emails**: unchanged. Ticket notifications that exist today stay as they
  are; linking adds none.

## 10. Data model

### 10.1 Where the data lives

**Recommended (option A, section 11): all of the application's data lives
in the organization's business data home**, the same Firestore database as
its POS data: the shared `zebron-pos` database (europe-west9) by default, or
the organization's dedicated database when it has one
(`applicationDatabaseFor("pos", organization)`), under `tenants/{orgId}`.

Why:

- Stock must be in the same database as the POS products and sales: rules
  and transactions cannot span databases.
- The main database's rules are close to Firebase's compiled-size limit
  (CLAUDE.md, ZEB-PLT-ARC-002); this application adds **no rules** to it.
- `tenants/{orgId}` is already exported and deleted with the organization.
- Data residency: Cameroonian organizations' data stays in europe-west9.

The database keeps its name `zebron-pos` (Firestore database IDs cannot be
renamed); documentation calls it "the business data home". Its rules live in
the `zebron-pos` repository (`firestore.rules`), deployed to every database
of that family.

The tenant document gets one more field, copied by the existing sync
(`functions/src/pos-tenants.ts`, extended): `tenants/{orgId}.inventory`
(true while the organization is active and its `assets-inventory`
entitlement is active). Today the document is written only for organizations
with POS; it will be written when either application is on. `active` keeps
meaning "POS on".

### 10.2 Collections in the data home

All paths below are under `tenants/{orgId}/` in the data home. "Callable"
means written only by the Cloud Function `inventoryAction` (one callable with
an `op` field, like `employeeAction`), never by browsers. Keys for
relationship ends: `ci_<id>`, `emp_<employeeId>`, `team_<groupId>`,
`loc_<storeId>`, `prj_<projectId>`.

| Path | Key fields | Read | Write |
| --- | --- | --- | --- |
| `items/{itemId}` | `kind` (`ci` \| `stock`), `name`, `typeId`, `sku`, `barcodes[]`, `internalCode`, `unit`, `purchaseUnit` and `perPurchaseUnit`, `costPrice` (moving average), `currency`, `sellable`, `tracksBatches`, `minDefault`, `maxDefault`, `reorderQty`, `usualSupplierId`, `custom{}`, `active`, timestamps | staff (2)+; members see items in the request picker | callable (manager 3+) |
| `types/{typeId}` | `name` (en/fr), `class` (`equipment`, `software`, `licence`, `service`, `network`, `contract`, `stock`), `tagPrefix` (`LAP`), `fields[]` (up to 20: `key`, `label` en/fr, `type`, `options`, `required`), `lifeYears`, `residualPct` | staff+ | callable (admin 4+) |
| `stores/{storeId}` (existing) | add `kind` (`store` \| `warehouse` \| `office` \| `site` \| `vehicle`; missing = `store`), `address`, `managerUids[]`, `verifyEveryMonths`, `nextVerifyAt`, `rel{}`. Every location is a store document; the till lists only `kind` `store` | staff+ (as today) | manager 3+ (as today, rule extended for the new fields) |
| `stores/{storeId}/products/{productId}` (existing) | as today (`stock`, `lowStock`, `price`, `barcode`...) plus `itemId`, `max`, `cost` | staff+ (as today) | sales: the till (as today); everything else: callable |
| `stores/{storeId}/stockMovements/{id}` (existing) | as today (`productId`, `change`, `reason`, `saleId`, `receiptNo`, `by`, `at`) plus `itemId`, `batchId`, `refType` (`po`, `receipt`, `transfer`, `count`, `adjustment`), `refId`, `unitCost`, `note`. `reason`: `sale` (sold, existing value kept), `received`, `transfer_out`, `transfer_in`, `adjusted`, `damaged`, `returned`, `counted` | manager 3+ (as today) | sales: the till (as today); all other reasons: callable |
| `stores/{storeId}/products/{productId}/batches/{batchId}` | `batchNo`, `expiry` (YYYY-MM-DD), `receivedQty`, `writtenOffQty`, `receivedAt`, `receiptId` | staff+ | callable |
| `cis/{ciId}` | `itemId`, `class`, `typeId`, `name`, `tag`, `serial`, `status`, `storeId`, `assignee` {`key`, `name`, `userId`?, `since`, `photoPath`, `confirmedAt`}, `returnDue` (`employment_end` or a date), `owner` (people to notify, services), `importance`, `seats` and `seatsUsed` (licences), `startDate`, `endDate`, `cost`, `currency`, `purchasedAt`, `poId`, `supplierId`, `warrantyEnd`, `insuranceEnd`, `nextServiceAt`, `lifeYears`, `residualPct`, `rel` {`up`, `down`, `dependents`}, `tickets` {`open`, `total`, `year`, `thisYear`, `repairThisYear`}, `lastSeen` {`at`, `by`, `byName`, `storeId`, `action`}, `custom{}`, timestamps | staff+, except that equipment assigned to a person is readable only by managers 3+ and that person (`assignee.userId`); see 13.1 | callable |
| `cis/{ciId}/events/{eventId}` | `type` (created, received, assigned, confirmed, returned, repair_out, repair_in, moved, verified, tag_printed, tag_replaced, impact_seen, retired, disposed, lost, found, edited), `from`, `to`, `by`, `byName`, `at`, `note`, `photoPath`, `cost`, `ticketNo` | as the CI | callable (append only) |
| `relationships/{fromKey~type~toKey}` | `fromKey`, `toKey`, `from` and `to` {`kind`, `id`, `name`, `class`}, `type`, `active`, `startDate`, `endDate`, `note`, `loop`, `personal` (true when an end is a person), `periods[]` (up to 50: `start`, `end`, `addedBy`, `endedBy`), `createdBy/Name/At`, `updatedAt` | staff+ when `personal == false`; managers 3+ all | callable |
| `relationshipLog/{id}` | `keys[]` (both ends), `relId`, `action` (linked, ended, edited), `type`, `fromName`, `toName`, `by`, `byName`, `at`, `note`, `personal` | as relationships | callable (append only) |
| `settings/relationshipTypes` | `types[]` (up to 30: `id`, `label` and `reverseLabel` en/fr, `fromClasses[]`, `toKinds[]`, `impact` (`from` \| `to` \| `none`), `loopCheck`, `active`, `system`) | staff+ | callable (admin 4+) |
| `baselines/{baselineId}` | `rootKey`, `name`, `takenAt`, `takenBy`, `nodes[]` (up to 300: `key`, `name`, `class`, `status`), `links[]` (up to 600: `fromKey`, `type`, `toKey`) | manager 3+ | callable (admin 4+), phase 4 |
| `tags/{tag}` | `ciId` or `itemId`, `createdAt`, `createdBy`, `printCount`, `lastPrintedAt`, `replacedCount`, `lastReplacedAt` | staff+ | callable (created with the CI, in one transaction) |
| `printJobs/{id}` | `by`, `byName`, `at`, `layoutId`, `reason` (new, reprint, replace), `tags[]` (up to 500), `poId`? | manager 3+ | callable |
| `foundReports/{id}` | `tag` (as typed in the link), `name`, `contact`, `message`, `at`, `status` (new, handled) | manager 3+ | `reportFoundItem` (form guard) |
| `counters/{name}` | next number per tag prefix, internal codes, requests, POs, receipts (`REQ-2027-0012`, `PO-2027-0007`) | none | callable (transaction) |
| `transfers/{transferId}` | `fromStoreId`, `toStoreId`, `lines[]` (`itemId`, `productId`, `qty`, `batchId`, `receivedQty`), `status` (sent, received, discrepancy, cancelled), `sentBy/At`, `receivedBy/At` | staff+ of either location | callable |
| `counts/{countId}` | `storeId`, `type` (full \| cycle \| verify), `scope` (types or item list), `blind`, `assignedUids[]`, `status` (open, submitted, recount, approved, cancelled), `startedAt`, `submittedAt`, `approvedBy/At`, `summary` (lines, differences, value; for verify: found, missing, elsewhere) | staff+ of the location | create, submit, approve: callable |
| `counts/{countId}/pages/{n}` | `lines[]` (up to 200 per page: `itemId` or `ciId`, `productId`, `counted`, `expectedAt` (stock when counted), `at`, `by`, `batchId`?) | as the count | the counting phone directly (assigned staff, count `open`), so it works offline; checked again by the callable on submit |
| `requests/{requestId}` | `number`, `type` (`purchase`; later `change`, `service`, 15.3), `requesterUid/Name`, `department`, `storeId`, `lines[]` (up to 50: `itemId`?, `description`, `kind`, `qty`, `unitPrice`, `supplierId`?), `total`, `currency`, `totalBase`, `status` (draft, submitted, changes_requested, approved, rejected, withdrawn, ordered, closed), `rule` {`ruleId`, `label`, `steps[]`}, `approvals[]` (`step`, `byUid`, `byName`, `decision`, `note`, `at`), `ciKeys[]` (CIs it concerns), `poIds[]` | the requester; approvers 3+ | callable |
| `purchaseOrders/{poId}` | `number`, `supplierId` and supplier snapshot (name, phone, NIU), `storeId` (deliver to), `lines[]` (`itemId`, `description`, `qty`, `unitPrice`, `receivedQty`), `total`, `currency`, `status` (draft, issued, partly_received, received, closed, cancelled), `expectedAt`, `requestIds[]`, `issuedBy/At`, `pdfPath`, `match` (phase 4) | manager 3+ | callable |
| `receipts/{receiptId}` | `poId`?, `storeId`, `lines[]` (`itemId`, `qty`, `batchNo`, `expiry`, `serials[]`, `ciIds[]` created, `condition`), `deliveryNotePath`, `by`, `at`, `clientId` (makes a resend safe) | staff+ of the location | callable |
| `supplierInvoices/{invoiceId}` | `supplierId`, `poId`, `number`, `date`, `amount`, `currency`, `lines[]`?, `photoPath`, `match` {`status` pending \| matched \| mismatch \| accepted, `differences[]`, `by`, `at`} | admin 4+ | callable |
| `suppliers/{supplierId}` | `name`, `phone`, `email`, `address`, `niu`, `paymentTerms`, `currency`, `leadTimeDays`, `stats` {`orders`, `onTime`, `late`, `avgDelayDays`}, `active` | manager 3+ | callable |
| `suppliers/{supplierId}/prices/{itemId}` | `unitPrice`, `currency`, `minQty`, `leadTimeDays`, `updatedAt` | manager 3+ | callable |
| `settings/inventory` | base currency, exchange rate to the second currency (set by the organization, no live rates), tag prefix, numbering prefixes, `projects[]`, `labelLayouts[]` (up to 10 custom), label defaults, `foundPage` (owner), `autoOrder` (owner only), `supplierEmails` (off; decision 6) | staff+ | callable (admin 4+; owner for the switches) |
| `settings/approvals` | ordered `rules[]` (up to 20): `when` {`from`, `to`, `typeIds`?, `departments`?}, `steps[]` (`role` or `uids`, `all` or `any`); `people{uid: {limit, storeIds[]}}` | staff+ | callable (admin 4+) |
| `settings/workflow` | status labels, hidden optional statuses, required steps | staff+ | callable (admin 4+) |
| `settings/automation` | `rules[]` (up to 20, section 12) | manager 3+ | callable (admin 4+) |
| `signals/{storeId}_{productId}` | `type` (`below_min`), `qty`, `min`, `at`, `open` | manager 3+ | the till, when a sale takes stock below the minimum (section 12.2); closed by the callable |
| `returns/{employeeId}` | `employeeName`, `endDate`, `assets[]` (`ciId`, `tag`, `name`, `returnedAt`), `status` (open, done) | manager 3+ | the offboarding hook (section 10.5) and the callable |
| `summaries/daily` | stock value per location and in all, low stock count, expiring count, assets by status, open POs, CIs with open tickets: as of the morning | staff+ | the daily job |

**Files** (condition photos, delivery notes, invoices, PO PDFs) go to
Storage under `organizations/{orgId}/inventory/{kind}/{id}/`, uploaded
through a short-lived upload address given by the callable, so
`storage.rules` needs one short read rule (manager 3+, or the assigned
person for their own asset photos). Label PDFs are made in the browser and
not stored.

### 10.3 Changes in the main database

Only these, and **no Firestore rules**:

- the entitlement `organizations/{id}/applications/assets-inventory`;
- in-app notifications and organization audit log entries (written by
  functions);
- on `supportTickets`: `ciIds` and `ciLinks` (written by the support
  functions, section 9);
- the public found page reads `companyPages` (already public).

### 10.4 Indexes (first ones)

`cis`: (`class`, `status`), (`typeId`, `status`), (`assignee.key`,
`status`), (`assignee.userId`), (`storeId`, `class`, `status`) for
verification; `relationships`: (`fromKey`, `active`, `type`), (`toKey`,
`active`, `type`), (`personal`, `fromKey`, `active`), (`personal`, `toKey`,
`active`); `relationshipLog`: (`keys` array-contains, `at`), (`at`);
`requests`: (`status`, `requesterUid`); `purchaseOrders`: (`status`,
`supplierId`); collection group `batches`: (`expiry`); collection group
`cis`: (`nextServiceAt`), (`warrantyEnd`), (`endDate`) for the daily job;
main database `supportTickets`: (`organizationId`, `ciIds` array-contains,
`updatedAt`).

### 10.5 Offboarding hook

When `employeeAction` ends an employment (status `ended`, the end of
employment in the finished employee management), it calls
`listAssetsToReturn(orgId, employeeId)` in the same function run if the
organization has Assets & Inventory: one query (`cis` where `assignee.key ==
emp_<employeeId>` and `status == assigned`) in the data home, then writes
`returns/{employeeId}` and notifies the managers. No new trigger. The
employee record page shows **Assets to return (3)**; the return checklist
closes itself when the last one is returned. Licences licensed to the
person are listed too ("free these seats"). If the person still has an
asset 7 days after the end date, the daily job reminds the managers once.

### 10.6 Approval rules

- The organization's rules are an ordered list; the **first** rule whose
  amount range, type and department match the request is applied, and its
  label and steps are copied onto the request (a later rule change does not
  change requests already submitted).
- Default rules (FCFA): below 100,000: one manager; 100,000 to 999,999: one
  administrator; 1,000,000 and above: one administrator, then the owner.
  Boundaries are "from inclusive, to exclusive" and shown that way on screen.
- A request in another currency is converted with the organization's own
  rate (`settings/inventory`); the rate used is stored on the request.
- An approver's personal limit lower than the step's amount means they
  cannot approve that step; the request waits for someone who can.
- The engine takes a request of any `type`, so change requests and service
  requests (15.3) can use it later.

## 11. Zebron POS integration

### 11.1 What POS does today

In the data home database, under `tenants/{orgId}/stores/{storeId}/`:

- `products/{productId}`: `stock` (a running number), `lowStock`, price,
  barcode, PLU. Managers write products; cashiers may only lower `stock`.
- `sales/{saleId}`: created once by the till, never changed except the
  manager's Mobile Money checks.
- `stockMovements/{saleId}-{line}`: one per sale line, `reason: "sale"`,
  written in the **same batch** as the sale and the `stock` decrement
  (`buildSaleBatch`). The fixed IDs make a resent sale fail whole, so stock
  is never lowered twice.
- Managers can today change `stock` on the products page directly, without
  a movement.
- The till reads barcodes from keyboard-wedge scanners (no camera).

### 11.2 Option A (recommended): one shared ledger in the data home

- Inventory **is** the same data: a store is a location, a store's products
  are that location's stock, and `stockMovements` is the ledger.
- **Sales: no change at all.** Each sale already writes its movement and
  lowers stock. Inventory reads them. **No extra reads, writes or function
  runs per sale.**
- **Every other movement** (received, transferred, adjusted, damaged,
  returned, counted) is written by `inventoryAction` in a transaction:
  movement + `stock` increment + batch update, with an ID from the client's
  request ID so a retry cannot apply twice.
- **Catalogue link**: a product carries `itemId`. New sellable items create a
  product in each chosen store with `productId = itemId`. Existing POS
  products are linked by a one-time **Link POS products** step (matching by
  barcode, then by name, with the manager confirming), which creates the
  catalogue items. Prices stay per store on the product (POS owns prices);
  name and barcode changes in the catalogue are copied to the products.
- **POS changes needed** (small, in the `zebron-pos` repository):
  1. The products page's stock edit becomes **Adjust stock** (reason
     required), written as a batch of movement + increment, and is done
     through Inventory's callable when Inventory is on.
  2. The sale batch adds a `signals` document when a line takes a product's
     stock from at or above `lowStock` to below it (the till already has
     both numbers), section 12.2.
  3. The till lists only stores of `kind` `store`.
  4. Rules: stores accept the new fields; products accept `itemId`, `max`,
     `cost` from managers; new matches for the collections in 10.2 (read
     rules only, plus the count pages).
- **Cost price at sale**: sales do not carry cost. Stock value and margin use
  the item's moving average cost (updated at each receipt).
- **Without POS**: an organization with Inventory only gets the same tenant
  document and stores (as warehouses or offices); nothing of the till is
  shown.
- **A POS till is also a CI** if the organization wants: "POS at Akwa store"
  (service) runs on the till computer and printer (equipment) and depends on
  "Akwa internet" (network), so the map and impact show what stops sales.

### 11.3 Option B: Inventory keeps its own ledger and syncs with POS

Inventory in its own database (or the main one); POS keeps its products and
movements. A Firestore trigger on every POS `stockMovements` create copies
the sale into Inventory's ledger, and changes made in Inventory (receipts,
transfers, counts) are copied back to POS products.

- One function run and about 2 extra writes **per sale line** (a shop with
  300 sales a day of 3 lines: about 27,000 function runs and 54,000 writes a
  month per shop).
- Two numbers for the same stock that can disagree (offline tills, failed
  copies), needing a repair job and a "which one is right" rule.
- Transfers and counts at a store touch two databases, so they cannot be one
  transaction.
- Only advantage: Inventory could live in a database with other non-POS
  business data. That can still be done later for CIs alone.

**Recommendation: option A.** It costs nothing per sale, keeps one truth, and
reuses what POS already does well (offline sales, safe resends).

### 11.4 Counts while a store is open

A count line stores the stock the phone had for the item **at the moment it
was counted** (`expectedAt`). On approval, the stock changes by
`counted − expectedAt` (a `counted` movement), not set to `counted`, so sales
made after the line was counted stay correct. Sales made between the phone's
last update and the count are a small error the manager sees as a
difference; the count screen refreshes an item's stock just before showing it
when online.

### 11.5 First expiry, first out without a function per sale

Sales do not say which batch they took (the till has no batches, and must
stay fast and offline). Inventory **assumes first expiry, first out**: the
current stock is allocated to the batches with the **latest** expiry first;
whatever is left over is the remaining quantity of the older batches. This is
computed when a page is shown, from the batches and the current stock. Damaged
or expired write-offs name their batch. "Expiring in 30 days" is the
allocated quantity of batches expiring within 30 days. Shops that sell out of
order will see this in counts; a batch can be corrected with a counted
movement naming the batch.

## 12. Automation

### 12.1 The "when → then" model

`settings/automation.rules[]`, each:

```
{ id, name, active,
  when: "stock.below_min" | "batch.expiring" | "request.submitted" | "request.approved"
      | "request.rejected" | "po.overdue" | "receipt.short" | "count.submitted"
      | "count.difference_over" | "verify.missing" | "verify.due"
      | "asset.assigned" | "asset.unconfirmed" | "ci.status_changed"
      | "relationship.added" | "relationship.ended"
      | "employment.ended" | "asset.return_overdue" | "warranty.ending"
      | "insurance.ending" | "licence.expiring" | "contract.ending"
      | "service.due" | "ticket.linked" | "found.reported",
  if:   [{ field, op: "=" | "!=" | "<" | ">" | "in", value }]   // up to 5, e.g. class = service, status = in_repair, value > 50000
  then: [{ action: "notify" (roles or people) | "notify_dependents_owners"
         | "list_licensed" | "list_covered" | "draft_request" | "draft_po"
         | "add_to_cycle_count" | "set_status" | "require_step" | "issue_po" }] }  // up to 5
```

- Up to 20 rules per organization; one document, so loading them is **one
  read**, cached for the function run.
- `notify_dependents_owners` runs the impact search (7.4, with its caps) and
  notifies the owners of the affected services.
- `issue_po` (ordering without a person) is refused unless the owner has
  switched on `autoOrder`; even then it only marks the PO issued and makes the
  PDF. Sending it to a supplier needs decision 6.
- Limits per organization: 500 automation runs a day, 5 actions per run;
  above that, rules pause and the administrators are told (error
  `ZINV-AUT-002`).
- Default rules on a new organization: notify the location's managers on
  `stock.below_min`; notify admins on `batch.expiring` and
  `licence.expiring` (30 days); notify managers on `asset.unconfirmed`
  (3 days); notify service owners when an item they depend on goes into
  repair. Drafting reorders is a rule the organization turns on.

### 12.2 Evaluation: cheap triggers, no polling

| Event | Where it is noticed | Cost |
| --- | --- | --- |
| Requests, POs, receipts, counts, verification, CIs, relationships, transfers | Inside `inventoryAction`, after its write | No extra function run |
| Ticket linked | Inside the support functions (section 9) | No extra function run |
| Stock below minimum after a sale | The till writes `signals/{storeId}_{productId}` only when a line crosses the minimum; a trigger on `signals` creates runs the rules | One run per crossing (a few a day), not per sale |
| Stock below minimum after other movements | Inside `inventoryAction` | None extra |
| Employment ended | Inside `employeeAction` (10.5) | None extra |
| Found item reported | Inside `reportFoundItem` | None extra |
| Dates: expiry, warranty, insurance, licence and contract ends, service, verification due, return overdue, PO overdue, unconfirmed assets | **One** scheduled job a day (06:00 Africa/Douala) over all organizations, using indexed collection-group queries for what is due in the window; it also writes `summaries/daily` | One run a day; reads only what is due, plus the summary (section 14) |

No job reads every product, CI or relationship of every organization to
"check".

### 12.3 Notifications

- In-app notifications only (`users/{uid}/notifications`, written by the
  functions with the Admin SDK), with a link to the record. Repeats are
  grouped: one "5 items below minimum at Akwa shop" a day, not five.
- **No new emails or SMS** from this application, to staff or suppliers,
  until the owner decides (decision 6). The existing support ticket
  notifications are unchanged. The settings page says so.

## 13. Security, privacy and retention

### 13.1 Rules

- Rules live in the `zebron-pos` repository's `firestore.rules` (its own
  256,000-byte compiled limit, today about 113 lines, so far from it), so
  the **main database's rules do not grow** (10.3). The main `storage.rules`
  gets one short read rule.
- Browsers **read**; almost everything is **written by `inventoryAction`**
  (validation, approval limits, status moves, relationship checks, tag
  uniqueness and the ledger in one place, in TypeScript, tested). The
  exceptions are the existing till writes and the count pages (offline).
- Rules use the token's `zorg` role and `tenants/{orgId}.inventory`, the same
  helper style as the POS rules. Keep them short (CLAUDE.md): one helper per
  check, `let` for `resource.data`, one `allow read` per collection, no
  `get()` beyond the tenant switch. About 20 short read matches are expected
  (a few kilobytes compiled).
- **Personal data in reads**: equipment assigned to a person is readable by
  managers and above and by that person (`assignee.userId == request.auth.uid`);
  relationships and log lines with `personal == true` are readable by
  managers and above only. Staff screens query with `personal == false`
  (rules require queries to match), so they see links between things but
  not who uses them.
- Location limits (`settings/approvals.people[uid].storeIds`) are enforced in
  the callable; reads of other locations' stock are not hidden by rules
  (stock is not personal data), only filtered on screen.
- The QR link and the found page reveal nothing internal (8.2, 8.7);
  `reportFoundItem` uses the form guard.
- Licence keys and passwords are never stored (7.1).

### 13.2 Privacy (employee assignments)

- A CI or relationship holds the employee record's ID, a name copy and, if
  any, the person's Zebron account ID. No phone, address or pay.
- A member sees only their own assets; staff see equipment and links
  between things at their location, not people's assignments or condition
  photos; managers and above see all.
- Condition photos show the object, not the person (the screen says "Photo
  the item, not people").
- When the employee record is deleted (5 years after the end,
  ZEB-PLT-ARC-004), the clean-up replaces the name on CIs, relationships and
  logs with "Former employee" and removes the account ID.
- `lastSeen` records who acted, as any audit trail does; it is not location
  tracking of people.
- Nothing from this application goes into the search index, knowledge
  articles or public pages (the found page shows only the organization).

### 13.3 Retention

| Data | Kept | Then |
| --- | --- | --- |
| Movements, receipts, POs, supplier invoices, counts | 10 years (proposal: commercial records under OHADA; confirm with an accountant) | Deleted by the yearly clean-up |
| CIs, their history, relationships, relationship log, tags, print jobs | Until 10 years after the CI is disposed of or retired | Deleted |
| Condition photos | 2 years after the asset is returned | Deleted |
| Requests not approved, found-item reports | 2 years | Deleted |
| Baselines | 3 years | Deleted |
| Ticket links | With the ticket | — |
| Everything, when the organization leaves | As the organization data deletion (`dataDeletions`) | Exported first if asked |

### 13.4 When the organization leaves: export and deletion

**Administration → Your data**, one card for each application the organization
has (or had), with the rules of the POS data: export by owners and
administrators; deletion by an owner who types the organization's name, 30 days'
wait with the application switched off, cancelled at any time before, every step
in the audit log.

| Topic | As built |
| --- | --- |
| Functions | No new ones. `exportOrganizationData` and `posDataDeletion` take `application`: `pos` (also when left out) or `assets-inventory`; the daily `runDueDataDeletions` does both. Code: `organization-data-inventory.ts`; rules without Firestore: `organization-data-deletion-policy.ts` |
| Record | `organizations/{org}/dataDeletions/assets-inventory`. While it is scheduled, running or failed, `syncPosTenant` writes `inventory: false`, so pages, function, reminders and rules stop |
| What belongs to the application | Every collection under `tenants/{org}` except `stores`: a new one is covered without a change. Collections **inside** documents are named in `INVENTORY_NESTED` (`cis/events`, `counts/pages`, `counts/results`, `suppliers/prices`). `tests/unit/organization-data-inventory.test.ts` reads the code and fails when one is missing |
| Shared with the till | `stores` with `products` and `stockMovements`. While Zebron POS is one of the organization's applications, or a store holds till records, they stay: products keep name, category, codes, price and stock, and lose `itemId`, `cost`, `max`, `batches` and `lastCountAt`. Locations that are not a store go with everything in them |
| Both deleted | Whichever is deleted last takes the rest, so nothing stays. The pictures of products (Storage `organizations/{org}/products/`), shown by both, go then too |
| Also deleted | The photos (Storage `organizations/{org}/inventory/`), export files and their records. Support tickets stay as written; their links to items (`ciIds`, `ciLinks`) are emptied. After the deletion the tenant flag is on again while the entitlement is active: the application opens empty |
| Export | `zebron-assets-inventory-export-<day>.zip`: one JSON, a CSV for each kind, README (en, fr), and the photos and pictures of products up to 200 MB (the README lists the others). The POS export has the pictures of products too. Not for an administrator the organization keeps out of the application, nor for Zebron without a role there (`ZINV-ACC-006`). The POS export now holds only the stores and what is in them |
| Interrupted | Safe to run again. A run cut off is taken up by the next daily job (`startedAt` older than one hour) |
| Tests | `tests/integration/organization-data-inventory.test.ts` (emulator) |

The deletion does not check how long the law asks to keep records (13.3): the
page tells the owner to export first.

## 14. Cost

Firestore charges per document read and written (europe-west9 prices are a
little above the US ones; a query that finds nothing still costs one read);
a function run is about the cost of a few writes.

### 14.1 Per action

| Action | Reads | Writes | Function runs |
| --- | --- | --- | --- |
| A POS sale of 3 lines (today: sale, 3 movements, 3 product updates, till number) | 0 extra | 0 extra (8 as today) | 0 |
| A sale that takes an item below its minimum | 0 | +1 signal | +1 |
| Receive a delivery of 10 lines | about 15 | about 22 (receipt, 10 movements, 10 products, PO) | 1 |
| Receive 10 laptops with serials (CIs, tags) | about 15 | about 45 (10 CIs, 10 tags, 10 events, counter, receipt, movements) | 1 |
| A count of 400 items at one location | 400 once on the phone (the item list), then 0 | 2 pages + on approval about 40 differences × 2 | 2 (submit, approve) |
| Verify by scan, 60 assets | 60 | 2 pages + about 60 on finish (last seen) | 2 |
| A request approved and turned into 2 POs | about 10 | about 6 | 3 |
| Assign an asset (with photo) | 4 | 5 (CI, event, relationship, log, counts on the person) | 1 |
| Add a relationship (no loop) | 3 (two ends, existing link) | 4 (link, log, counts on both ends) | 1 |
| Add a dependency with the loop check | + up to 200 (usually under 20) | same | 1 |
| Open a CI record | 1 (+ 2 small queries when the Relationships panel opens: usually under 20) | 0 | 0 |
| Dependency map, 2 levels, about 10 links per item | about 22 queries, about 120 reads | 0 | 0 |
| Map at the caps (4 levels, 150 items) | at most about 300 queries and 1,000 reads | 0 | 0 |
| Impact warning (item with dependents) | usually 10 to 60; at most about 600 | 0 (1 event if continued) | 0 |
| Impact warning (no dependents) | 0 | 0 | 0 |
| Scan to find an item | 1 | 0 (unless an action follows) | 0 |
| Print 40 tags | 0 (data already on screen) | 1 print job + 40 tag counters | 1 |
| Link a ticket to 2 CIs | 2 | 3 (ticket, 2 CI counters) | 1 |
| Open a CI's ticket history | up to 20 | 0 | 1 |
| Open the Stock overview | 1 summary + 50 rows (+ open signals) | 0 | 0 |
| End an employment | 1 query (+ assets found) | 1 | 0 (inside `employeeAction`) |

### 14.2 A typical shop, per day

One shop and a small store-room, 400 items, 300 sales a day, 2 deliveries,
one cycle count of 40 items, 10 opens of the overview, 20 assets:

- Sales: 0 extra.
- Inventory work: about 700 reads (mostly opening the overview), 150
  writes, 10 function runs.
- Daily job share: a few reads.
- Total: well under 1 US cent a day per shop, about 0.2 to 0.3 USD a month.

### 14.3 A typical office's IT, per day

The Douala team: 40 assets, 15 other CIs, 120 relationships, 2 tickets a
week, a few record and map opens a day: about 300 reads, 20 writes, 5
function runs a day; well under 0.1 USD a month. A large organization with
10 locations, 5,000 items and 2,000 CIs: a few USD a month, mostly full
counts and maps.

### 14.4 Limits

- 20 item types with up to 20 custom fields each; 30 relationship types; 20
  approval rules; 20 automation rules; 50 lines per request or PO; 200 lines
  per count page; 500 labels per print; 10 CIs per ticket; graph caps in 7.6.
- Firestore: one document per product per location, so a store with 10,000
  products is fine; a single product's `stock` can change about once per
  second at most, enough for a till (the POS already relies on this).
- Stock value on the overview is as of the morning (daily summary); the
  item page shows live numbers.
- Expiry by batch is an assumption (first expiry, first out), section 11.5.
- Impact and maps beyond their caps are shown as cut ("+N more"), never
  silently incomplete.

## 15. Phases

### 15.1 Prerequisites and order

- **Decided by the owner (23 December 2026): building starts now**, before
  employee payments (ZEB-PLT-ARC-004 phase 4). This replaces the decision of
  22 December 2026 to wait until employee management is complete. Zebron POS
  is not offered to customers until phases 1 and 2 are finished.
- **Order: phase 1, then phase 2 (stock with POS), then 1b, 3 and 4.** The
  recommendations of section 16 are followed for the build; items that need
  someone outside (10: accountant; label sheets and printer) stay open.
- Employee management phases 1 to 3 (record, documents and onboarding, offer
  letters) are live, which is all that phase 1 below needs.
- Phase 1 below (assets, assignment to employees, offboarding returns, tags
  and scanning) depends on employee records: the **assigned to**
  relationship points at the finished employee record, and the offboarding
  hook uses its **end of employment** event (the `ended` status set by
  `employeeAction`, 10.5).

### 15.2 Phases 1 to 4

| Phase | Delivers | Tested |
| --- | --- | --- |
| **1. Equipment and CIs, relationships, tags and scanning, assignment, offboarding returns** | Registry entry and entitlement, tenant flag; item types with custom fields; items; locations (stores with `kind`); CIs of all classes (equipment with lifecycle, history, condition photo and receipt confirmation; software, licences with seats, services, networks, contracts); **relationships**: default types, Relationships panel, no duplicates or self links, loop warning, history and relationship log; tag numbering, QR and Code 128 generation, Print tags dialog with the first label layouts, reprint and replace; **Scan** screen with quick actions (camera and keyboard-wedge scanners); last seen; My equipment; CSV import; book value; offboarding list on the employee record; first knowledge articles; user manual ZEB-INV-UM-001 (en, fr); error catalogue ZEB-INV-ERR-001 | Unit tests: tag numbering (no gaps, unique, never reused, import of existing tags), status moves, relationship checks (duplicate, self, joins, loop detection at the caps), counters on both ends, book value, CSV import, offboarding list, scan parsing (QR link, tag, EAN, other organization refused); rules tests in `zebron-pos` (member sees own assets only; staff cannot read personal links; no browser writes); labels printed on a real A4 sheet and a thermal printer and read by Android and iPhone cameras and a USB scanner; on staging with **Zebron (internal)**: tag the Douala team's equipment, link it (internet, router, laptops, licences), assign, confirm, end a test employment, return |
| **1b. Dependency map, impact, tickets on CIs** (small) | Map tab (graph on large screens, tree on phones), impact search and the impact warning dialog before repair, retire, dispose and lost; ticket links (`ciIds`, `ciLinks`), CI ticket counters and history, impact box and **Send to repair?** prompt on tickets; **Report a problem** from records and My equipment | Unit tests: impact directions per type, caps and "+N more", grouping; ticket link checks (same organization, staff and above, up to 10), counters on close and reopen; reads counted for a map and an impact search in a test |
| **2. Stock ledger with POS, transfers, counts, verify by scan** | Link POS products; item stock per location; movements (received by hand, adjusted, damaged, returned); transfers; counts and **verify by scan** on phones with camera and scanners, offline; internal codes for stock without barcodes; batches and expiry; low-stock signals; Stock overview and daily summary; POS changes (11.2) | Rules tests: the sale batch still passes unchanged; resent sale refused; cashier cannot write other movements. Unit tests: first-expiry allocation, count difference with sales during the count, idempotent movements, verification results (missing, elsewhere). On a phone: a count in airplane mode, browser closed and reopened, then sent |
| **3. Requests, approvals, purchase orders, receiving, suppliers** | Requests; approval rules and personal limits; Approve and create PO (grouped by supplier); branded PO PDF; receiving with partial deliveries, batches and serials (CIs and tags created on receipt, **Print tags for this delivery**); suppliers, prices, lead times, on-time history | Unit tests: rule choice at the boundaries (99,999, 100,000, 999,999, 1,000,000), own-request refusal, currency conversion, PO grouping, partial receipt totals; PDF in French and English |
| **4. Automation, maintenance, depreciation reports, dashboards, three-way match, baselines** | "When → then" rules with limits, including the relationship rules (7.7); daily job reminders (expiry, warranty, insurance, licence and contract ends, service, verification due, overdue returns and POs); maintenance schedules; book value report; dashboard widgets on the shared engine; supplier invoices and three-way match (quantity exact, price within a tolerance the organization sets, default 2%); baselines and comparison; public found page if decided | Unit tests: rule evaluation, limits and pause, each reminder window, match tolerance, baseline comparison; daily job reads only what is due (counted in a test); found page shows nothing internal and is rate limited |

Each phase ends with its manual, knowledge articles, error catalogue
entries and release notes, and goes to staging before the owner decides on
production.

### 15.3 Phase 5: service desk (decided 23 December 2026: build it, see 15.9)

The first idea, kept for the record; 15.9 is the design. Sold as part
of the paid application (for example a higher plan). In plain words on
screen ("problems", "planned changes", "services you can ask for", "response
times"), not IT jargon.

- **Incidents and problems**: an incident is a support ticket with a type,
  linked to the CIs affected, with the impact shown (as in phase 1b). A
  problem groups several incidents with a suspected cause (a CI), so
  repeated faults are seen and fixed once.
- **Change requests with approvals**: a request of `type: "change"` on the
  CIs to be changed, with the impact search run before approval, the
  approval rules (10.6) choosing who approves, a planned date and time, and
  a baseline before and after (7.5).
- **Service catalogue**: services people can ask for ("new laptop", "e-mail
  account", "access to the accounting software") built on the request form
  (`type: "service"`), each linked to a service CI and its owner, with the
  approval rules.
- **SLAs (response times)**: target times per service and priority, measured
  from ticket timestamps when a ticket changes status (no polling), with a
  daily summary of what is late.

What phases 1 to 4 do to keep this possible:

- one `cis` collection with classes, owners and importance on services;
- typed relationships with fixed IDs and an impact direction;
- tickets carrying `ciIds`, and CI ticket counters;
- requests with a `type` field and an approval engine that takes any type;
- events and logs with one shape (who, when, what, note);
- baselines.

### 15.4 Phase 1 as built (23 December 2026)

| Subject | As built |
| --- | --- |
| QR link | `https://zebron.org/t/<organization ID>/<tag>`: the organization's document ID, so no extra key or read is needed. A tag of another organization shows ZINV-TAG-003 and nothing else |
| Words on screen | **Take back** for Return, **Take out of use** and **Out of use** for Retire and Retired, **Finished** for Ended (clearer, and correct in French); the values in the data are unchanged |
| Tabs | Assets, My equipment, Returns, Catalogue, Rules. No Stock, Requests, Orders or Suppliers yet |
| Barcode encoder | Our own Code 128 (set B and C) instead of JsBarcode: smaller and tested by decoding. QR: `qrcode-generator` (MIT). Reading: the browser's own reader, else `zxing-wasm` (MIT), hosted by us at `/scanner/zxing_reader.wasm` and loaded only where needed |
| Barcode on a label | Left out when its bars would be under 0.19 mm (A4) or 0.25 mm (thermal). Never cut or squeezed |
| Receipt paper | Everything lies between 3 and 75 mm of the 80 mm page, inside the 72 mm the TM-T20IV prints; QR squares and bars are whole dots at 203 dots per inch. The page is square because many receipt drivers turn a page that is wider than long; its end stays blank. No 58 mm layout: a 25 mm QR code leaves no room beside it, so it would need its own drawing |
| Return list | Finished only when every item is back or closed **and** every licence seat is free; `licences[].freedAt` records it |
| Condition photos | Sent as small pictures through `inventoryAction` (at most 1 MB) and written by the server to `organizations/{org}/inventory/{item}/{person}/{event}`. No upload from the browser; managers and the person themself can open them |
| Privacy | `personal: true` on items, events and links that name a person; staff may read only `personal == false` |
| Teams and projects | Two lists in `settings/inventory` (Rules), not separate collections |
| `located_at` | Kept as a relationship, not written to `relationshipLog` (the item's history has every move) |
| Person without a Zebron account | A manager confirms receipt for them. When the employee record is linked to an account later, the equipment follows |
| Notifications | In Zebron only, in the organization's default language |
| Expiring, expired | Worked out when shown (30 days), not stored; reminders come with phase 4 |
| Deleting an organization's POS data | Now deletes only POS collections when the organization uses Assets & Inventory. Deleting and exporting the inventory itself: section 13.4 |
| Zebron POS | Sales unchanged. The POS store chooser also lists offices and warehouses until its phase 2 change |
| Dark mode | These pages follow light and dark mode, in the organization's color |

**Not tested by a person yet:** printing on a real A4 label sheet, the Epson
TM-T20IV and a label printer, Android and iPhone cameras, a USB scanner, and Zebron (internal) as
the first user. By script: the generated labels (all three layouts, SVG and
PDF at 203 and 300 dpi) were read back, QR and Code 128.

### 15.5 Phase 2 as built (23 December 2026, ZEB-PLT-RN-096)

| Subject | As built |
| --- | --- |
| Ledger | Option A (11.2). A sale is the same batch as before, refused whole when sent twice; a sale sent late also carries `soldAt`. Every other movement is written by `inventoryAction` in a transaction with IDs made from the request, so a retry changes nothing |
| Stock without a movement | Not possible any more on the new till: products are saved without their stock. **Adjust stock** (reason required), the first stock of a new product and the CSV import go through the function. The rules refuse a direct stock edit where Assets & Inventory is on, and still accept it where only the POS is on (the till now on production); tighten that after the new till is released |
| Refunds | A record of their own (`stores/{s}/refunds`), made by a manager in the till's journal, with a connection. The sale never changes. Goods that can be sold again raise the stock; others are recorded as returned and damaged. Cash refunds lower the day's expected cash |
| Counts (replaces 11.4) | The expected quantity is worked out **on the server** from the ledger at the moment each item was counted (phone clock corrected), not on the phone. Approval adds `counted − expected`. Several phones' answers are added up and flagged. Items nobody counted keep their stock |
| Late sales | A sale that reaches the server after the approval is not in the correction. The screen tells the manager to bring every till online and **Work it out again** first |
| Offline | Only counts. The application opens from its saved pages; answers are kept on the phone (IndexedDB) and sent when online. They are erased at sign-out |
| Batches | A short list on the product (at most 30), first expiry first out. `saveBatches` exists in the function but has no screen |
| Levels | Low is `stock <= minimum`; the minimum is the till's `lowStock`. The signal is written after the sale, apart from it, so it can never stop a sale |
| Daily summary | One document per location, 06:00 Douala time, or on request; the overview reads it instead of every product |
| Internal codes | Numbered with the letters `ITM`, in the same `tags` collection as equipment; the till finds them |
| Verification | Seen, missing, belongs elsewhere, unknown. It writes a history line and "last seen"; it moves nothing |
| Store chooser | Lists only locations of kind `store` |
| Phone layout | Search behind an icon, two filters a line, other pages and actions in the three-dots menu, on all pages of the application, phase 1 included |

**Covered by the deletion and export of an organization's inventory (13.4):** `items` (also `kind: "stock"`), `transfers`, `counts` with `pages` and
`results`, `summaries`, `signals`, `stores/*/refunds`, and the counters
`transfers`, `counts` and `tag_ITM`.

**Decided for the release:** deleting an organization's POS data while it has
(or had) Assets & Inventory keeps `products` and `stockMovements` of each store,
because both applications use them. Sales, refunds, tills, day closes and till
settings go. The deletion screen says so (`posCollectionsToDelete`,
`organization-data-deletion-policy.ts`).

**Release order for production** (each step on the owner's words): 1. rules and
indexes of the `zebron-pos` database; 2. functions `inventoryAction`,
`refreshInventorySummaries`, `posDataDeletion`, `runDueDataDeletions`; 3. the
platform's web application; 4. the POS website. The new till needs steps 1 to 3. The till now on production keeps selling after step 1, and keeps working fully
for an organization with the POS only. Where **both** applications are on, its
managers cannot change stock, add a product with stock or delete a product from
step 1 until step 4: do the four steps on the same day, and check first which
organizations have both. Phase 1 (released) keeps working with every step: its
catalogue items all carry `kind: "ci"` and its tests pass unchanged. No data migration: a manager
links the products of each store.

### 15.6 Phase 1b as built (23 December 2026, ZEB-PLT-RN-097)

| Subject | As built |
| --- | --- |
| Where | Tabs **Details**, **Map** and **Tickets** on an item (`?tab=map`, `?tab=tickets`). There is no map without an item: scan or search first, then open its map |
| Map | Read in the browser with the person's own access: two queries per item, 25 links per item and direction, 150 items, 2 steps at first (1 to 4). Below 768 pixels a tree, read one step at a time as branches are opened. Filters read nothing again, except **Ended links** |
| What is followed | Items only. People, teams, projects and locations are shown, not followed, so two laptops of one person are not "linked". Items the person may not open are shown by name and not followed. Managers read items 30 to a query; staff one by one, because Firestore refuses a list by ID as a whole when one item in it is personal (same number of reads) |
| "+N more" | A mark on the item (the counters of the item less the links read), not a node; the item's own page has the full list |
| Impact | At most 5 steps and 300 items. Items that are out of use, disposed of, lost or finished are left out. **Locations** are those where the affected items are. The list says when it stopped |
| Staff | See no people on the map or in the impact list (rules: `personal == false`), and a note says so |
| Warning | Before **Send to repair**, **Take out of use**, **Dispose** and **Mark lost**, and before a service, line or contract is set to down or finished, when `rel.dependents` is above 0. **Continue** writes `impactSeen: true` on the event of the move itself: no extra write. If the list cannot be read, **Continue** still works |
| Notifying service owners | Not built: it needs the automation rules of phase 4 |
| Changing the impact of an organization's own relationship type (or of *connected to*) | Counts `rel.dependents` of the links already made again (before 1b the old number stayed) |
| Ticket list of an item | Operation `tickets` of `inventoryAction`, not a new callable `listCiTickets`: one function fewer to keep warm. Staff see every ticket's number, subject and status, and open only their own |
| Counters on an item | Counted again from the tickets (three count queries) with the item locked, instead of plus and minus one: tickets and items are in two databases, which no transaction covers, and a missed change corrects itself. Open means open, in progress or waiting on requester. `repairThisYear` counts tickets that led to a repair, each once |
| A year without tickets | `thisYear` changes year with the next ticket; the page shows 0 for an older year |
| Linking | Staff and above who can open the ticket: in practice the managers, and staff on their own requests. The conversation shows "Linked to …"; no email |
| Zebron platform administrators | See the names on the ticket, not the records |
| Rules | None changed, in either database |
| Index | `supportTickets`: `organizationId`, `ciIds` (contains), `createdAt` descending |

**Release order for production** (on the owner's words): 1. the index of the main
database, and wait until it is ready; 2. functions `inventoryAction`,
`createSupportTicket`, `updateSupportTicket`, `addSupportTicketMessage`,
`getSupportTicket`, `listMySupportTickets`, `listOrganizationSupportTickets` and
`listAllSupportTickets`; 3. the platform's web application. The pages now on
production keep working after steps 1 and 2. No data migration.

### 15.7 Phase 3 as built (on zebron.org since 23 December 2026, ZEB-PLT-RN-100)

| Subject | As built |
| --- | --- |
| Pages | **Requests** (everyone), **Purchase orders** and **Suppliers** (managers and above), **Rules → Approvals** (administrators). **Low** items on Stock have **Request these** |
| Rules (replaces 10.6 for type and department) | By amount only: each rule says "from this amount", so there can be no gap and no overlap. At most 10 rules of 3 steps. A step is a role, or chosen people (any one, or all). Conditions by type or department are not built |
| Default | Below 100,000 FCFA a manager; from 100,000 an administrator; from 1,000,000 an administrator, then an owner. In another currency 150 and 1,500: to be checked by the organization |
| Who may approve | A higher role may take a lower step. Nobody approves their own request, whatever their role. One person approves one step only, except an owner. Personal limits (amount, locations) apply to managers and administrators; owners have none |
| Nobody left to approve | The request is refused when it is sent (`ZINV-REQ-003`), not left waiting. So **an owner who works alone cannot buy through requests**; **Receive stock** still works. See decision 18 |
| Rule on the request | Copied when it is sent. Sent back and sent again: the present rules apply, and all steps start again |
| Other currency | The organization's own rate chooses the rule; rate and result are stored on the request. No rate, no sending |
| Members | Describe what they need in words, with a price. They see no catalogue, locations or suppliers. Staff also choose catalogue items and a location; only managers see suppliers and prices |
| Numbers | `REQ-2026-0001` when first sent, `PO-2026-0001` when issued, `RC-2026-0001` per delivery. Drafts have none, so there are no gaps. Prefixes cannot be changed |
| Orders | One draft per supplier. Quantities, prices and place can still be corrected, but the total cannot pass what was approved. **Issue** locks it. Cancelling an order gives its lines back to the request |
| PDF | Made in the browser from the locked order each time, in French or English; not stored. Logo, colour and address from the organization's branding. No tax lines: the notes say whether prices include VAT |
| Sending | By the organization's own people. Zebron sends nothing to suppliers |
| Receiving | Managers and above, with a connection (what is typed stays on the device). Partial deliveries, several batches of a line, optional day of arrival and photo of the note. More than ordered needs a confirmation. At most 50 pieces of equipment in a delivery |
| Equipment on receipt | One item, one tag and one history line per piece, in stock at the place of delivery, with its order, supplier, price and serial number. Extra fields an item type requires do not block the delivery; they are filled in later |
| Described lines | Can be linked to a catalogue item on the draft order, or registered as equipment of a type on receipt; otherwise only noted |
| Supplier history | Counters on the supplier, written when an order is finished: orders, on time, days, not in full. No query over old orders |
| Prices | `suppliers/{id}/prices/{itemId}`, updated by each issued order, or by hand |
| Notifications | In Zebron only: to those who can approve the step, and to the requester. No email |
| Function | `inventoryAction` with more operations; no new function. Files `purchase-core.ts` (pure) and `inventory-purchasing.ts` |
| Data | `requests`, `purchaseOrders`, `receipts`, `suppliers` with `prices`, `settings/approvals`, counters `REQ_YYYY`, `PO_YYYY`, `RC_YYYY`; on `cis`: `poId`, `poNumber`, `supplierId`; on `items`: `usualSupplierId` |
| Rules and indexes | `zebron-pos` database only: a person reads their own requests; the rest, and `settings/approvals`, managers and above. Four indexes. Nothing changed in the main database or in Storage |
| Not built | Automatic ordering, reminders, supplier invoices, messages to suppliers |

**Covered by the deletion and export of an organization's inventory (13.4):**
the collections and counters above.

**Release order for production** (each step on the owner's words):

1. Rules and indexes of the `zebron-pos` database, from the zebron-pos
   repository (`firebase deploy --only firestore:zebron-pos --project production`).
   Wait until the four new indexes are ready. Answer **No** if asked to delete
   indexes.
2. Function `inventoryAction` (`FUNCTIONS_DISCOVERY_TIMEOUT=60`).
3. On `master`, take the words "being tested" out of the articles, manuals and
   training guides and write the release note; then the platform's web
   application (branch `production`).
4. **Admin → Knowledge Center → Import guide → Import**.

The pages now on production keep working after steps 1 and 2. The POS website
does not change. No data migration: the default approval rules apply until an
administrator saves others.

### 15.8 Phase 4 as built (on zebron.org since 23 December 2026, ZEB-PLT-RN-102)

| Subject | As built |
| --- | --- |
| Daily job | `refreshInventorySummaries` (06:00 Douala), one organization after the other: summaries, then reminders, rules and figures. Reads only what is due. Lists are single documents in `daily` (`reminders`, `figures`, `automation`), one read for a page |
| Reminders | Stages per line (30, 7 days before, on the day, depending on the kind), so a line is told once per stage. One notification a morning for each manager. Every kind can be switched off (**Rules → Reminders**) |
| Maintenance | `nextServiceAt` and `serviceEveryMonths` on equipment; op `recordService` moves the date. Locations have `verifyEveryMonths`; finishing a verification moves it |
| Book value | Worked out when shown (op `valueReport`), straight line per month; nothing is stored but the day's totals for dashboards. Always with "management estimate, not tax depreciation" |
| Dashboards | Sources `inventory-…` on the shared engine, template **Assets and stock**, from `daily/figures`: one read |
| Automatic rules (12) | `settings/automation.rules`: at most 20, with 5 conditions and 5 actions; 500 runs a day for an organization, then paused (`ZINV-AUT-002`). Evaluated after the action that caused the event, in the same function run, and in the daily job. Rules are kept 60 seconds in memory |
| Actions of a rule | Tell people; tell the people responsible for what needs the item (impact search on the server, 5 steps, 300 items); prepare a **draft** purchase request for what is low. A rule never changes an item |
| Not built from 12.1 | `set_status`, `draft_po`, `issue_po`, `require_step`, `add_to_cycle_count`: ordering without a person is left out on purpose |
| Default rules | Item goes to repair, or stops working, and something needs it: the people responsible are told |
| Person responsible | `owner` {employeeId, name, userId} on services, networks, software, licences and contracts; removed with the employee record |
| Supplier invoices | `supplierInvoices/{supplier}_{number}`, unique. Quantity exact against what arrived and was not invoiced (`invoiced` on the order's lines); price and total within `settings/approvals.tolerance` (2% at first). Recorded by managers; one that does not match is accepted by another administrator, with a reason. No payment, no accounts |
| Baselines | "Saved pictures" under an item's map: `baselines`, items and locations only (no people), 5 steps in each direction, 300 items, 600 links, 3 years (`expireAt`). Administrators save and delete, managers compare |
| Found page (decision 16) | `/t/{org}/{tag}` for visitors without an account, once the **owner** switches it on (`settings/inventory.foundPage`). Callable `reportFoundItem`: public name and logo; never says whether the tag exists; 5 messages an hour from one network, 50 for one organization; `foundReports` kept 2 years |
| Notifications | In Zebron only. No email, no SMS |
| Functions | New: `reportFoundItem`. Updated: `inventoryAction`, `refreshInventorySummaries`, `employeeAction`, `employeeRetentionCleanup` |
| Rules and indexes | `zebron-pos` only: `daily`, `supplierInvoices`, `baselines`, `foundReports` and `settings/automation` read by managers, written by nobody. Four indexes, two TTL policies (`expireAt`) |

**Covered by the deletion and export of an organization's inventory (13.4):**
`daily`, `supplierInvoices`, `baselines`, `foundReports`, `settings/automation`.

**Release order:** rules and indexes of `zebron-pos` (wait for the indexes); the
functions above; the platform's web application. No data migration.

### 15.9 Phase 5: the help desk (design, decided 23 December 2026)

On screen this is **Help desk**, with four parts: *services*, *problems*,
*planned changes* and *response times*. No IT jargon on any page. Support
tickets stay where they are (`supportTickets`, main database) and do not
change for anyone; the help desk only reads them and keeps its own notes.

**Response times**

- Off until an administrator switches them on (`settings/serviceDesk`), with
  opening days and hours (standard: Monday to Saturday, 08:00 to 18:00,
  Cameroon time) and, for each priority, the opening hours until the **first
  answer** and until it is **solved**. A service can have its own times.
- Measured when a ticket changes, never by polling: after creating, answering,
  updating, linking or passing on a ticket the server works its clock out again
  and keeps it in `ticketTimes/{ticketId}`. The clock stops while the
  organization waits for the person who asked, and for good when the ticket is
  passed on to Zebron. Only tickets the organization answers itself count.
- An organization without Assets & Inventory costs one read per change and
  nothing else happens; a clock that fails never stops a ticket.
- What is late is one more line in the morning list (15.8) and one notification
  a day for managers, not one per ticket. The page shows what is late now and
  the share answered and solved in time.

**Problems**

- A problem groups up to 50 tickets that have the same cause, with the item
  suspected, the cause, what to do in the meantime and the solution. Numbers
  `PB-YYYY-NNNN`. Statuses: being looked into, cause known, solved.
- Grouping changes nothing on the tickets, and solving a problem closes none:
  each person still gets their own answer.

**Planned changes**

- 1 to 5 items, what will be done, what to do if it goes wrong, start and end.
  Numbers `CH-YYYY-NNNN`. What needs those items is worked out and **shown
  before the change is sent**, kept with it, and worked out again when it is
  approved: if it is no longer the same, the approver sees the new list first.
- Who approves depends on how much is affected (standard: nothing, a manager;
  something, an administrator; 20 items or more, an owner). Nobody approves
  their own, except an owner who works alone (**decision taken with this
  design**: unlike a purchase there is no money to guard).
- A saved picture (15.8) of each item is kept at the start and at the end, and
  can be compared. The people responsible for what is affected are told when it
  is approved, when it is finished and when it is cancelled.

**Services people can ask for**

- A list kept by managers: name, what it is, cost, up to 5 questions, who does
  it, usual number of days, with or without approval.
- Asking makes a normal request (`requests`, `type: "service"`) with one line,
  so numbers, approval rules, refusals and "waiting for me" are the ones of
  buying (15.7). New status `done`, set by the person who does it or a manager.

**Data** (`zebron-pos`): `problems`, `changes`, `ticketTimes` (kept 2 years,
`expireAt`), `serviceOffers`, `settings/serviceDesk`. Browsers read, only
`inventoryAction` writes. Managers read all of it; members read the services on
offer and their own requests; the person who does a service reads its requests.

**Left out on purpose:** closing or answering tickets automatically, promises of
times to the people who ask, emails and SMS, times at night for one team only
(one set of opening hours), a calendar of public holidays.

### 15.10 Phase 5 as built

- **Server:** `service-desk-core.ts` (pure: opening hours, clock, checks) and
  `inventory-service-desk.ts`, operations of `inventoryAction` (`DESK_ACTIONS`).
  `measureTicket` is called by `support-tickets.ts` after a ticket is created,
  answered, updated, linked or passed on. It never throws. The daily closing of
  solved tickets does not call it: a solved ticket's clock has already stopped.
- **Clock:** whole minutes, Cameroon time. Several services with their own times on
  one ticket: the one that must be solved first counts. A ticket opened again
  continues; the time in between is not counted. Switching on measures the open
  tickets too (at most 200).
- **Approval of a change** uses the same refusals as buying (`refusalOf`) with one
  step. A change that needs nobody is approved at once.
- **A service without a cost asked for by an owner who works alone** is approved at
  once, like their planned changes; with a cost the purchase rules stay (decision 18).
- **Requests** of `type: "service"` are changed only by `askService` and finished by
  `finishService`. Cancelling an order of a finished service leaves it finished.
- **Morning list:** kinds `ticket` (`ticketTimes.nextDue`) and `change`
  (`changes.dueAt`), one query each. They cannot start an automatic rule.
- **History:** a finished or undone change writes `change_done` or `change_undone` on
  each item.
- **Pages:** tab **Help desk** (`desk?section=…`), `desk/problems/:id`,
  `desk/changes/:id`, `requests/service`, Rules section **Help desk**, and a block on the
  ticket page for managers. Loaded only when opened.
- **Rules and indexes** (zebron-pos): `problems` and `changes` by status and date,
  `ticketTimes.expireAt` as time to live. The main database did not change.
- **Not done:** public holidays, several sets of opening hours, a calendar view of
  changes, a problem starting from an item's ticket list, exporting the figures.

### 15.11 Product pictures and names in two languages (design, 24 December 2026)

Approved by the owner on 24 December 2026, for new cashiers who do not know
the products yet and because each product had one name only.

**Names**

| Subject | Decision |
| --- | --- |
| Fields | `nameFr` and `nameEn` on `items/{id}` and `products/{id}`, beside `name`. At least one is filled in |
| `name` stays | It is the main name: the French one, else the English one. Older tills and pages still open show and sell with it; orders, movements, counts and signals keep using it |
| A name changed by an older till or page | It changes `name` only. When `name` is neither `nameFr` nor `nameEn`, `name` alone counts, in both languages (`namesOf` in the till, `readNames` in the function, `namesOf` on the website) |
| Existing products | No migration. One name without a language shows everywhere. The form puts it in the box of the store's receipt language (in the catalogue: the French box) and says to move it if that is wrong |
| Shown | The till and the stock pages show the name in the person's language, else the other one |
| Receipts | A sale line keeps the name in the store's receipt language, as on the paper. The journal, reprints and refunds use that line, so past sales never change |
| Search | The till searches both names, without regard to accents or capitals. `search` on an item holds the beginnings of the words of both names |
| CSV of the till | Optional columns `nameFr` and `nameEn`. A file with `name` only works as before and keeps the name in the other language |

**Pictures**

| Subject | Decision |
| --- | --- |
| Where | Cloud Storage, `organizations/{org}/products/{file}`. The document holds only the file's name in `photo` (about 40 bytes), so the live catalogue stays small. A new picture has a new name: a picture kept on a device is never out of date |
| Size | Made small in the browser: 320 pixels on the longest side, WebP (JPEG where the browser cannot write WebP), about 10 KB. The function refuses more than 60 KB |
| Written by | `inventoryAction` only: `saveStockItem` (with `photo`) in the catalogue, copied to the product of every location; `saveProductPhoto` at the till, for a product that is not linked to the catalogue. Managers and above, within the organization's own access limits |
| Read by | Staff and above of the organization (`storage.rules`), from the role on the sign-in token: no Firestore read |
| Linking products | The item takes the product's picture when it has none |
| On the till | `PhotoService` downloads the pictures of active products once, two at a time, a few seconds after the catalogue, and keeps them in the browser's Cache Storage, one cache per organization. Pictures no longer used are removed. Scanning and selling never wait for it: a picture that is not there yet is simply not shown |
| Deleted | The old file when a picture is replaced or removed; all of them with the POS data when Assets & Inventory is not used |
| Cost for 1,000 products | About 10 MB in Storage and one download of 10 MB per till; one function run per picture added; no extra Firestore reads |

**Release order**: `storage.rules` and the CORS setting of the bucket (the
till's address must be allowed: `storage.cors.json`, or `storage.cors.staging.json` on staging); functions
`inventoryAction` and `runDueDataDeletions`; rules of `zebron-pos`; the
website and the till. The new till works with the old function (only saving a
picture fails), and older tills keep selling with the new rules.

**Not built**: "Suggest translations" (AI proposes the other name, the manager
approves), decided for later. Pictures for equipment models.

## 16. Decisions for the owner

1. **Stock ledger shared with POS.** A: one ledger in the business data home
   (the `zebron-pos` database), POS sales count as stock movements as they
   are. B: Inventory keeps its own ledger and copies POS sales.
   **Recommendation: A** (section 11): no cost per sale, one truth.
2. **Paid application per organization, like POS.** **Recommendation: yes**,
   requested in Contract & Billing; price to be set by the owner. Optionally
   assets-only for free up to 25 assets, to bring organizations in (owner's
   choice).
3. **Zebron (internal) as the first user** for the Douala team's equipment.
   **Recommendation: yes**, in phase 1 on staging, then production when the
   owner says so.
4. **Build order.** **Decided (23 December 2026): start now, before employee
   payments** (15.1): phase 1 (equipment, tags, QR codes), then phase 2
   (stock with POS), then 1b.
5. **Area code and document ID.** New applications get their own area code
   (ZEB-GOV-STD-001 §7): **INV**, documents `ZEB-INV-…`, error IDs
   `ZINV-…`. This is the document asked for as "ARC-006".
   **Recommendation: approve** (the standard was updated to version 1.2).
6. **Emails or SMS to suppliers and staff.** **Recommendation: not now**;
   staff download and send the PO PDF themselves (WhatsApp is common).
   Revisit after phase 3.
7. **Automatic ordering.** **Recommendation: off by default, only the owner
   can switch it on, and it only issues the PO (no sending)**.
8. **Default approval amounts** (below 100,000 FCFA manager; to 1,000,000
   admin; above, admin and owner). **Recommendation: keep as defaults**;
   each organization can change them.
9. **Mobile Money supplier payments.** **Recommendation: later**, with a
   separate design, after phase 4 and with real demand.
10. **Retention of 10 years** for stock, purchase and equipment records.
    **Recommendation: yes, after an accountant confirms** the Cameroon (OHADA)
    period.
11. **Where the stock-take screen runs.** In the Zebron web app (as the
    mockup) or in the Zebron POS app (already built to work offline).
    **Recommendation: the Zebron web app**, with its service worker and the
    count saved on the phone; the POS app stays for cashiers.
12. **Non-physical CIs (software, licences, services, networks, contracts)
    from the start.** **Recommendation: yes, in phase 1**: they are the same
    collection with a class, and the map is not useful without services and
    networks. Licence and contract reminders come with phase 4.
13. **Automatic discovery of network devices.** **Recommendation: out of
    scope for now**; it needs software installed on each office network.
    CSV import and receiving cover the first organizations. A later idea if
    customers ask.
14. **Dependency map and impact in phase 1b** (right after phase 1, before
    stock), rather than at the end. **Recommendation: yes**: small, and it is
    what makes relationships useful to the Douala team.
15. **Label sizes to support first.** **Recommendation: A4 3 × 8 (70 × 37 mm)
    and thermal 50 × 25 mm in phase 1**, A4 4 × 10 next, custom sizes after.
    **Answered 23 December 2026:** the owner's printer is the Epson TM-T20IV, a
    thermal receipt printer (plain thermal rolls, no sticky labels; 203 dots
    per inch; 72 mm printed on 80 mm paper; automatic cutter). Phase 1 has a
    layout for it, for temporary tags. A4 3 × 8 stays the default, for lasting
    tags; 50 × 25 mm stays an option for a real label printer. The A4 label
    sheets used in Douala are still to be named.
16. **Public "found this item?" page.** **Recommendation: build it (phase 4),
    off by default, switched on by each organization's owner**; it shows only
    the organization's name and a message form.
17. **Service desk (phase 5).** **Decided (23 December 2026): build it**,
    right after phase 4, as part of the paid application. Designed in section 15.9.
18. **An owner who works alone.** Nobody approves their own request, so an
    organization with one owner and no manager cannot use requests and orders.
    **Recommendation: keep the rule** and let such an organization use
    **Receive stock**; revisit if customers ask.

## 17. Risks

| Risk | What we do |
| --- | --- |
| Managers edit POS stock directly, around the ledger | POS change 11.2 (1) in phase 2; until then, counts show the difference |
| Offline counts sent twice, or lost | Page IDs fixed per count, phone keeps lines until the server confirms; tested in airplane mode |
| Counting while selling gives false differences | Difference from the stock at the moment of counting (11.4) |
| First-expiry assumption wrong in some shops | Shown as an assumption; batch correction by count |
| Relationships are not kept up to date, so impact is wrong | Links made by the actions themselves (receive, assign, move); last seen and verify by scan; the map shows link dates |
| Large graphs cost reads | Counts on each item, caps per screen, no full-graph reads (7.4, 7.6) |
| Labels that cameras cannot read | QR at least 15 mm, level M; tested on real printers and phones in phase 1 |
| iPhone cameras need the decoder library | Loaded only when needed and cached; keyboard scanners as an alternative |
| The found page is used to probe tags | It never says whether a tag exists; form guard and limits |
| The data home database is called `zebron-pos` | Documented; nothing depends on the name for meaning |
| The main web app gains weight | The whole application is lazy-loaded; scanner, label and graph libraries only on their screens |
| Approval rules set badly (nobody can approve) | The Rules page refuses a rule set with an amount range no role can approve (`ZINV-REQ-003`) |
| Function runs grow with automation | One read for all rules, per-organization daily limits, no polling |
| People's data in CI history and links | Name copy only, `personal` links hidden from staff, removed with the employee record (13.2) |
| The POS repository and the platform repository change together | Phase 2 changes both in one release, rules tested in `zebron-pos` first |
| Employee management changes before this is built | Built after it is complete (15.1); the hook uses only the record ID, name, account ID and end of employment |

## 18. Error IDs (plan)

Prefix `ZINV-<area>-<NNN>`, catalogue `ZEB-INV-ERR-001` (planned, written
with phase 1). Messages people can meet show the ID.

| Area | Covers | First IDs |
| --- | --- | --- |
| `AST` | Equipment and other CIs | `ZINV-AST-001` status move not allowed; `-002` photo upload failed |
| `REL` | Relationships | `-001` this link already exists; `-002` an item cannot be linked to itself; `-003` this link makes a loop (warning); `-004` this type cannot join these items |
| `TAG` | Tags, labels and scanning | `-001` tag already used; `-002` code not found in this organization; `-003` this tag belongs to another organization; `-004` the camera could not start (use a scanner or type the code); `-005` labels could not be made |
| `TKT` | Ticket links | `-001` this item is not in the ticket's organization; `-002` a ticket can be linked to at most 10 items; `-003` only equipment that was given to you; `-004` this ticket is not linked to the item |
| `STK` | Stock and movements | `-001` item not stocked at this location; `-002` transfer already received |
| `CNT` | Counts and verification | `-001` count closed while you were counting; `-002` lines not yet sent (offline) |
| `RFD` | Refunds at the till | `-001` more than can still be refunded; `-004` the sale is not on the server yet |
| `REQ` | Requests and approvals | `-001` you cannot approve your own request; `-002` above your approval limit; `-003` no one can approve this amount; up to `-011` in the catalogue |
| `PO` | Purchase orders | `-001` the order has changed; `-002` PDF could not be made; `-004` above the approved amount |
| `RCV` | Receiving | `-001` more received than ordered (confirm); `-003` serial numbers |
| `SUP` | Suppliers | `-001` something wrong in the form; `-002` name already used |
| `AUT` | Automation | `-001` rule refused (action not allowed); `-002` daily limit reached, rules paused |
| `SYNC` | Offline sending | `-001` could not send saved lines; they stay on this phone |
| `INV` | Supplier invoices | `-002` already recorded; `-004` accepting one's own entry |
| `BAS` | Saved pictures | `-001` no name, or gone |
| `FND` | Found page | `-001` something missing; `-002` too many messages |
| `ACC` | Access | `-001` Assets & Inventory is not switched on for this organization |

## 19. Roles and responsibilities

| Role | Responsibility |
| --- | --- |
| Zebron owner | Approves this design and the decisions in section 16; decides production |
| Zebron platform team | Builds and tests each phase, keeps this document, the manuals and the articles current |
| Organization owners and administrators | Set their rules, limits, item and relationship types, and label layouts |

## 20. Related documents

- ZEB-PLT-ARC-001 Platform Architecture
- ZEB-PLT-ARC-002 Separate application databases
- ZEB-PLT-ARC-003 Configuration and automation foundation
- ZEB-PLT-ARC-004 Employee management after hiring
- ZEB-POS-UM-001 Zebron POS cashier and manager manual
- `docs/ZEBRON-CONTEXT.md`; Knowledge Center article `dev-zebron-pos`

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-22 | Zebron platform team (written with Claude) | First draft from the ideas and mockup the owner approved on 22 December 2026 |
| 0.2 | 2026-12-22 | Zebron platform team (written with Claude) | Owner's additions: positioned as light asset management with a configuration database and service desk hooks; configuration items of all classes and typed relationships with dependency map and impact (section 7); tags, QR and Code 128 generation, printing, scanning, last seen and verify by scan (section 8); support tickets linked to CIs (section 9); phase 1b and a possible phase 5 (service desk); build order after employee management; decisions 12 to 17 |
| 0.3 | 2026-12-23 | Zebron platform team (written with Claude) | Owner's decision: building starts now, before employee payments, following the recommendations of section 16; phase 2 before phase 1b |
| 0.4 | 2026-12-23 | Zebron platform team (written with Claude) | Phase 1 built and on staging: section 15.4 records where it differs from the design |
| 0.5 | 2026-12-23 | Zebron platform team (written with Claude) | Receipt paper layout for the Epson TM-T20IV; decision 15 answered; a return list stays open until licence seats are free |
| 0.6 | 2026-12-23 | Zebron platform team (written with Claude) | Phase 1 released to zebron.org after the owner tried it (ZEB-PLT-RN-095) |
| 0.7 | 2026-12-23 | Zebron platform team (written with Claude) | Phase 2 built and on staging: section 15.5 records where it differs, the collections to add to offboarding, and the release order; error area `RFD` |
| 0.8 | 2026-12-23 | Zebron platform team (written with Claude) | Phase 2 released (ZEB-PLT-RN-096); stock stays when only the POS data is deleted |
| 0.9 | 2026-12-23 | Zebron platform team (written with Claude) | Phase 1b built, on staging only: section 15.6 records where it differs from sections 5.6, 5.7, 5.10, 7.4 and 9; error IDs ZINV-TKT-003 and -004 |
| 0.10 | 2026-12-23 | Zebron platform team (written with Claude) | What ZEB-PLT-RN-097 released is no longer marked as being tested. Owner approval needed |
| 0.11 | 2026-12-23 | Zebron platform team (written with Claude) | Phase 3 built, on staging only: section 15.7 records where it differs from sections 5.3 and 10.6, and the release order; error area `SUP`; decision 18 |
| 0.12 | 2026-12-23 | Zebron platform team (written with Claude) | What ZEB-PLT-RN-100 released is no longer marked as being tested. Owner approval needed |
| 0.13 | 2026-12-23 | Zebron platform team (written with Claude) | Phase 4 built and released: section 15.8 records where it differs from sections 5, 7.5, 7.7, 8.7 and 12; error areas `INV`, `BAS`, `FND`. Owner approval needed |
| 0.14 | 2026-12-23 | Zebron platform team (written with Claude) | Decision 17: phase 5 (help desk) is built; its design in section 15.9. Owner approval needed |
| 0.15 | 2026-12-23 | Zebron platform team (written with Claude) | Phase 5 built: section 15.10. Owner approval needed |
| 0.16 | 2026-12-24 | Zebron platform team (written with Claude) | §5: the menu in three groups. Owner approval needed |
| 0.17 | 2026-12-24 | Zebron platform team (written with Claude) | §5: My approvals, instead of Waiting for me in Requests. Owner approval needed |
| 0.18 | 2026-12-24 | Zebron platform team (written with Claude) | Section 15.11: product pictures and names in French and English. Owner approval needed |
| 0.19 | 2026-12-25 | Zebron platform team (written with Claude) | §13.4: export and deletion of an organization's inventory, built. Owner approval needed |
