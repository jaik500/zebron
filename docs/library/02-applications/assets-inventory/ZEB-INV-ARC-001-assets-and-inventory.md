---
id: ZEB-INV-ARC-001
title: "Zebron Assets & Inventory (design)"
application: Zebron Assets & Inventory
type: Architecture
version: 0.1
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

**Draft for the owner's approval.** Nothing in this document is built. It
turns the ideas and the screen mockup the owner approved on 22 December 2026
into a design: what the application does, who can do what, where the data
lives, how it works with Zebron POS and employee records, what it costs, the
order it is built in, and the decisions the owner must take (section 13).

## 1. Purpose, scope and audience

**Purpose.** Organizations on Zebron need to know what they own (laptops,
phones, tools, vehicles), who has it, what it is worth, and how much stock
they hold in each shop, warehouse or office, without spreadsheets and without
counting twice. Buying should follow the organization's own approval rules.

**Scope.** One application, **Zebron Assets & Inventory**, with one item
catalogue for two kinds of things:

- **Assets**: tracked one by one, by serial number and a QR tag (a laptop,
  a motorbike, a generator).
- **Stock**: tracked by quantity per location (rice, printer paper,
  medicines, spare parts), with batches and expiry dates where needed.

It covers assets, stock, requests and approvals, purchase orders, receiving,
suppliers, counts, automation rules and dashboards. It does **not** cover
payroll, accounting ledgers, tax returns, or paying suppliers (section 2).

**Audience.** The Zebron owner (decisions: sections 4, 12 and 13), developers
(sections 7 to 11), platform administrators (sections 3, 9 and 11).

## 2. Goals and non-goals

### Goals

1. One catalogue for assets and stock, with categories the organization
   defines and custom fields per category.
2. Every asset has a record: tag, serial, status, location, who has it, its
   value and its full history. Assigning an asset to a person asks for a
   condition photo and the person's confirmation.
3. When an employment ends (employee records, ZEB-PLT-ARC-004), Zebron lists
   the assets that person must return.
4. Stock is a **ledger of movements**. A quantity is never edited by hand; it
   changes only through a movement (received, sold, transferred, adjusted,
   damaged, returned, counted) that says who, when and why.
5. A sale in Zebron POS lowers stock with no extra step and no extra cost.
6. Stock takes and cycle counts on a phone, with the camera as a barcode
   scanner, working without a connection; differences are approved by a
   manager before they change stock.
7. Requests follow approval rules the organization sets (by amount,
   category, department), then become purchase orders grouped by supplier,
   printed or shared as a branded PDF, received in one or several deliveries.
8. Reorder points **draft** a request or purchase order. Nothing is ordered
   automatically unless the owner switches that on.
9. Fit Cameroon: phone first, offline where it matters, FCFA and USD,
   French and English, cheap to run.

### Non-goals (not planned)

- Accounting (general ledger, SYSCOHADA statements) and tax depreciation.
  The book value shown is straight-line management information; an
  accountant decides tax treatment.
- Paying suppliers. Later, if the owner decides, Mobile Money payments
  (section 13, decision 9).
- Emails or SMS to suppliers. A purchase order is a PDF the staff send
  themselves, until the owner decides otherwise (decision 6).
- Manufacturing (bills of materials, production orders), e-commerce stock
  sync, GPS tracking of vehicles.
- Automatic ordering by default.

## 3. Who uses it

Roles are the existing organization roles. Each includes what the roles
below it can do. Approval limits come from the organization's approval rules
(section 7.6); the amounts below are the default rules.

| Role | Typical person | Can do |
| --- | --- | --- |
| `org_member` (1) | Any employee | See the assets assigned to them (**My equipment**), confirm receipt with a photo, report a problem, ask for a return; raise a request |
| `org_staff` (2) | Storekeeper, cashier, technician | Everything above; count stock (assigned counts), receive deliveries, move assets between locations, scan and print tags, record damaged stock |
| `org_manager` (3) | Shop or team manager | Everything above; add and edit items, assign and take back assets, send to repair, transfers between locations, stock adjustments, approve count differences, **approve requests up to 100,000 FCFA** (default), create purchase orders, add suppliers |
| `org_admin` (4) | Operations or finance lead | Everything above; categories and custom fields, locations, approval rules, workflow and automation rules, retire / dispose / mark lost, **approve requests from 100,000 to 1,000,000 FCFA**, supplier invoices and three-way match |
| `org_owner` (5) | Business owner | Everything above; **second approval above 1,000,000 FCFA**; the switches that allow automatic ordering and (later) emails to suppliers |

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
| **Entitlement** (`organizations/{id}/applications/assets-inventory`) | Paid per organization like POS (decision 2). Requested in Contract & Billing, approved in Admin → Partner Requests. The tenant copy (section 7.1) switches the data on or off |
| **Organizations and roles** | Roles from the sign-in token (`zorg`), as the POS rules do. No new roles |
| **Employee records** (ZEB-PLT-ARC-004, `organizations/{orgId}/employees`) | Assets are assigned to an employee record. The employee record page shows the person's assets. Ending an employment lists the assets to return (section 7.4) |
| **Zebron POS** (`zebron-pos` database, `tenants/{orgId}/stores/{storeId}/...`) | Stores are inventory locations; POS products are the stock of a store; POS sales already write stock movements, which become part of the ledger (section 8) |
| **Shared dashboard engine** (`src/app/shared/dashboards`) | Inventory widgets (stock value, low stock, expiring, POs awaiting delivery, assets by status, spending by supplier) registered in the data-source and widget registries, for organization dashboards |
| **Business Ops** (`features/business`, transactions) | Later: a matched supplier invoice can be recorded as an expense there in one click. No automatic posting |
| **Notifications** (`users/{uid}/notifications`) | All alerts are in-app notifications (section 9) |
| **Organization audit log** (`organizations/{id}/auditLogs`, `recordOrganizationEvent`) | Settings, rules, approvals and disposals are recorded there; stock and asset history are in their own ledgers |
| **Data export and deletion** (`exportOrganizationData`, `dataDeletions`) | Everything is under `tenants/{orgId}` in the organization's data home, so the existing export and deletion cover it with little change |
| **Configuration foundation** (ZEB-PLT-ARC-003) | Default currency, VAT and language from the organization's country profile; automation follows section 7 of ARC-003 (shared steps, Firestore triggers, limits per organization) |

**Zebron (internal)** is proposed as the first user, for the Douala team's
equipment (decision 3): it exercises assets, assignment, QR tags and
offboarding before any customer pays.

## 5. Screens

The application opens at `/partner/org/:organizationId/inventory` in the
Zebron web app (lazy-loaded, so it adds nothing to other pages). Top bar:
**Assets and inventory** and the organization's name. Tabs: **Stock**,
**Assets**, **Requests**, **Purchase orders**, **Counts**, **Suppliers**,
**Rules**. People see only the tabs their role allows (a member sees
Assets, filtered to their own, and Requests, filtered to their own).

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
  found, correction), **Record damaged**, **Transfer**, **Print label**.

### 5.2 Asset record, from the mockup

- Header: name, tag **ZB-LAP-0007**, serial, category, location, status
  pill (**Assigned**).
- **Assigned to**: the employee record (or team, location, project), since
  when, the condition photo taken at hand-over, and "Return due when
  employment ends". Buttons:
  - **Return**: the asset comes back; asks for a condition photo and the
    location it goes to; status **Returned**, then **In stock** after a check.
  - **Send to repair**: supplier or technician, expected date; status
    **In repair**; the history records the cost when it comes back.
  - **Print tag**: a PDF label with the QR code and tag, for a label printer
    or an A4 sheet of labels.
- **Value and care**: cost, the purchase order it came from, **book value
  today** (straight line), warranty end, insurance end, next service.
- **History**: a timeline of every event (requested, approved, ordered,
  received, assigned, returned, repaired, moved, retired) with who and when.
- Admin actions in a menu: **Retire**, **Dispose** (with reason and value
  received), **Mark lost** (with a note), each confirmed.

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
  appears. Without a barcode: search by name.
- For each item: **expected** (hidden in a blind count) and **counted**
  (number pad; +1 on each scan of the same code).
- Progress ("124 of 380 items"), the list of **differences** so far,
  **Save next** (saves the line on the phone and moves to the next item in
  the count's order), **Finish** (sends the count for approval).
- Offline indicator: "Offline: 37 lines saved on this phone, sent when you
  are back online". Nothing is lost if the browser is closed.

### 5.5 The other tabs

- **Assets**: list with filters (category, status, location, person), search
  or scan, **Add asset** (one, or several from a delivery with serials),
  **Import** (CSV, phase 1, for organizations moving from a spreadsheet).
  Bulk **Print tags**. A member sees **My equipment** only: their assets,
  **Confirm receipt** (photo) and **Report a problem**.
- **Requests**: my requests, **Waiting for me** (approvers), all (admins);
  status filters; **New request**.
- **Purchase orders**: list by status (Draft, Issued, Partly received,
  Received, Closed, Cancelled) and supplier. A PO page has **Issue** (locks
  it, numbers it, makes the PDF), **Download PDF**, **Receive** (lines,
  quantities, batch numbers and expiry, serials for assets, delivery note
  photo; a partial delivery leaves the rest open), **Supplier invoice**
  (number, date, amount, photo; phase 4 matches it), **Cancel** (reason).
- **Counts**: planned and past counts; **New count** (location, full or
  cycle, scope by category or a list, blind or not, who counts). A
  submitted count shows each difference with its value; the manager
  **Approves** (stock changes by the differences) or **Asks for a recount**
  of some lines.
- **Suppliers**: name, contact, NIU, payment terms, currency, prices per
  item, lead time, on-time history ("14 of 16 orders on time, 2 days late
  on average"). **Add supplier**.
- **Rules** (admins): approval rules, categories and custom fields,
  locations, workflow (statuses and required steps), automation rules
  ("when → then"), people's approval limits and locations, numbering
  prefixes. Each rule change is recorded in the audit log.

### 5.6 Phones and offline

- Every screen is designed for a phone first: one column, large buttons,
  the camera for scanning, photos compressed on the phone to about 200 KB
  before upload.
- Scanning uses the browser's barcode reader where it exists (Chrome on
  Android) and otherwise a small scanning library loaded only on the scan
  screen.
- **Offline**: the count screen and receiving keep their work on the phone
  (IndexedDB) and send it when the connection returns; the item list for a
  count is saved on the phone when the count starts. Other screens need a
  connection and say so ("You are offline. This page needs a connection.")
  rather than showing old numbers as if they were current. The web app's
  service worker keeps the application itself available offline once it has
  been opened.
- The till keeps working offline exactly as today; its sales reach the
  ledger when it reconnects.

## 6. Asset lifecycle and stock rules

### 6.1 Asset statuses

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

### 6.2 Stock rules

- Quantity = the sum of the movements (kept as a running total on the
  location's product document, changed only together with a movement).
- Stock may go below zero at a till (a sale is never blocked, as today);
  the overview flags it.
- **Batches and expiry** (per item, optional): each receipt can give a batch
  number and expiry date. Consumption is **first expiry, first out**
  (section 8.5).
- Units: `unit` or `kg` as in POS; an item can have a purchase unit and a
  conversion (a carton of 24) used at receiving.

### 6.3 Book value (depreciation)

Straight line, monthly:
`book value = max(residual, cost − (cost − residual) × months in service ÷ (life in years × 12))`.
Life and residual percentage come from the category (for example laptops 3
years, 0%; vehicles 5 years, 10%), overridable per asset. Computed when
shown, never stored, so it needs no scheduled job. Labelled "management
estimate, not tax depreciation".

## 7. Data model

### 7.1 Where the data lives

**Recommended (option A, section 8): all of the application's data lives in
the organization's business data home**, the same Firestore database as its
POS data: the shared `zebron-pos` database (europe-west9) by default, or the
organization's dedicated database when it has one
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

Only three things stay in the main database: the entitlement, the
in-app notifications, and the organization audit log entries.

### 7.2 Collections

All paths below are under `tenants/{orgId}/` in the data home. "Callable"
means written only by the Cloud Function `inventoryAction` (one callable with
an `op` field, like `employeeAction`), never by browsers.

| Path | Key fields | Read | Write |
| --- | --- | --- | --- |
| `items/{itemId}` | `kind` (`asset` \| `stock`), `name`, `categoryId`, `sku`, `barcodes[]`, `unit`, `purchaseUnit` and `perPurchaseUnit`, `costPrice` (moving average), `currency`, `sellable`, `tracksBatches`, `minDefault`, `maxDefault`, `reorderQty`, `usualSupplierId`, `custom{}`, `active`, timestamps | staff (2)+; members see items in the request picker | callable (manager 3+) |
| `categories/{categoryId}` | `name`, `kind`, `tagPrefix` (`LAP`), `fields[]` (up to 20: `key`, `label` en/fr, `type` text \| number \| date \| select \| yesno, `options`, `required`), `lifeYears`, `residualPct` | staff+ | callable (admin 4+) |
| `stores/{storeId}` (existing) | add `kind` (`store` \| `warehouse` \| `office` \| `site` \| `vehicle`; missing = `store`), `address`, `managerUids[]`. Every location is a store document; the till lists only `kind` `store` | staff+ (as today) | manager 3+ (as today, rule extended for the new fields) |
| `stores/{storeId}/products/{productId}` (existing) | as today (`stock`, `lowStock`, `price`, `barcode`...) plus `itemId`, `max`, `cost` | staff+ (as today) | sales: the till (as today); everything else: callable |
| `stores/{storeId}/stockMovements/{id}` (existing) | as today (`productId`, `change`, `reason`, `saleId`, `receiptNo`, `by`, `at`) plus `itemId`, `batchId`, `refType` (`po`, `receipt`, `transfer`, `count`, `adjustment`), `refId`, `unitCost`, `note`. `reason`: `sale` (sold, existing value kept), `received`, `transfer_out`, `transfer_in`, `adjusted`, `damaged`, `returned`, `counted` | manager 3+ (as today) | sales: the till (as today); all other reasons: callable |
| `stores/{storeId}/products/{productId}/batches/{batchId}` | `batchNo`, `expiry` (YYYY-MM-DD), `receivedQty`, `writtenOffQty`, `receivedAt`, `receiptId` | staff+ | callable |
| `assets/{assetId}` | `itemId`, `name`, `tag` (`ZB-LAP-0007`), `serial`, `categoryId`, `status`, `storeId` (location), `assignee` {`type` employee \| team \| location \| project, `id`, `name`, `userId`?, `since`, `photoPath`, `confirmedAt`}, `returnDue` (`employment_end` or a date), `cost`, `currency`, `purchasedAt`, `poId`, `supplierId`, `warrantyEnd`, `insuranceEnd`, `nextServiceAt`, `lifeYears`, `residualPct`, `custom{}`, timestamps | manager 3+; staff 2 of the location; the assigned person (`assignee.userId`) their own | callable |
| `assets/{assetId}/events/{eventId}` | `type` (created, received, assigned, confirmed, returned, repair_out, repair_in, moved, retired, disposed, lost, found, edited), `from`, `to`, `by`, `byName`, `at`, `note`, `photoPath`, `cost` | as the asset | callable (append only) |
| `counters/{name}` | next number for tags per prefix, requests, POs, receipts (`REQ-2027-0012`, `PO-2027-0007`) | none | callable (transaction) |
| `transfers/{transferId}` | `fromStoreId`, `toStoreId`, `lines[]` (`itemId`, `productId`, `qty`, `batchId`, `receivedQty`), `status` (sent, received, discrepancy, cancelled), `sentBy/At`, `receivedBy/At` | staff+ of either location | callable |
| `counts/{countId}` | `storeId`, `type` (full \| cycle), `scope` (categories or item list), `blind`, `assignedUids[]`, `status` (open, submitted, recount, approved, cancelled), `startedAt`, `submittedAt`, `approvedBy/At`, `summary` (lines, differences, value) | staff+ of the location | create, submit, approve: callable |
| `counts/{countId}/pages/{n}` | `lines[]` (up to 200 per page: `itemId`, `productId`, `counted`, `expectedAt` (stock when counted), `at`, `by`, `batchId`?) | as the count | the counting phone directly (assigned staff, count `open`), so it works offline; checked again by the callable on submit |
| `requests/{requestId}` | `number`, `requesterUid/Name`, `department`, `storeId`, `lines[]` (up to 50: `itemId`?, `description`, `kind`, `qty`, `unitPrice`, `supplierId`?), `total`, `currency`, `totalBase` (in the organization's base currency), `status` (draft, submitted, changes_requested, approved, rejected, withdrawn, ordered, closed), `rule` {`ruleId`, `label`, `steps[]`}, `approvals[]` (`step`, `byUid`, `byName`, `decision`, `note`, `at`), `poIds[]` | the requester; approvers 3+ | callable |
| `purchaseOrders/{poId}` | `number`, `supplierId` and supplier snapshot (name, phone, NIU), `storeId` (deliver to), `lines[]` (`itemId`, `description`, `qty`, `unitPrice`, `receivedQty`), `total`, `currency`, `status` (draft, issued, partly_received, received, closed, cancelled), `expectedAt`, `requestIds[]`, `issuedBy/At`, `pdfPath`, `match` (phase 4) | manager 3+ | callable |
| `receipts/{receiptId}` | `poId`?, `storeId`, `lines[]` (`itemId`, `qty`, `batchNo`, `expiry`, `serials[]`, `condition`), `deliveryNotePath`, `by`, `at`, `clientId` (makes a resend safe) | staff+ of the location | callable |
| `supplierInvoices/{invoiceId}` | `supplierId`, `poId`, `number`, `date`, `amount`, `currency`, `lines[]`?, `photoPath`, `match` {`status` pending \| matched \| mismatch \| accepted, `differences[]`, `by`, `at`} | admin 4+ | callable |
| `suppliers/{supplierId}` | `name`, `phone`, `email`, `address`, `niu`, `paymentTerms`, `currency`, `leadTimeDays`, `stats` {`orders`, `onTime`, `late`, `avgDelayDays`}, `active` | manager 3+ | callable |
| `suppliers/{supplierId}/prices/{itemId}` | `unitPrice`, `currency`, `minQty`, `leadTimeDays`, `updatedAt` | manager 3+ | callable |
| `settings/inventory` | base currency, exchange rate to the second currency (set by the organization, no live rates), numbering prefixes, `projects[]`, `autoOrder` (owner only), `supplierEmails` (off; decision 6) | staff+ | callable (admin 4+; owner for the two switches) |
| `settings/approvals` | ordered `rules[]` (up to 20): `when` {`from`, `to`, `categoryIds`?, `departments`?}, `steps[]` (`role` or `uids`, `all` or `any`); `people{uid: {limit, storeIds[]}}` | staff+ | callable (admin 4+) |
| `settings/workflow` | status labels, hidden optional statuses, required steps | staff+ | callable (admin 4+) |
| `settings/automation` | `rules[]` (up to 20, section 9) | manager 3+ | callable (admin 4+) |
| `signals/{storeId}_{productId}` | `type` (`below_min`), `qty`, `min`, `at`, `open` | manager 3+ | the till, when a sale takes stock below the minimum (section 9.2); closed by the callable |
| `returns/{employeeId}` | `employeeName`, `endDate`, `assets[]` (`assetId`, `tag`, `name`, `returnedAt`), `status` (open, done) | manager 3+ | the offboarding hook (section 7.4) and the callable |
| `summaries/daily` | stock value per location and in all, low stock count, expiring count, assets by status, open POs: as of the morning | staff+ | the daily job |

**Assignment targets.** `employee`: an employee record
(`organizations/{orgId}/employees/{employeeId}`, main database); the asset
keeps the employee ID, a copy of the name, and the person's Zebron `userId`
when they have an account (so they can see their own assets). `team`: an
organization group (`organizations/{orgId}/groups`). `location`: a store
document. `project`: a name from `settings/inventory.projects`.

**Files** (condition photos, delivery notes, invoices, PO PDFs) go to
Storage under `organizations/{orgId}/inventory/{kind}/{id}/`, uploaded
through a short-lived upload address given by the callable, so
`storage.rules` needs one short read rule (manager 3+, or the assigned
person for their own asset photos).

### 7.3 Indexes (first ones)

`assets`: (`status`, `categoryId`), (`assignee.id`, `status`),
(`assignee.userId`); `requests`: (`status`, `requesterUid`),
(`status`, `rule.steps` role); `purchaseOrders`: (`status`, `supplierId`);
collection group `batches`: (`expiry`); collection group `assets`:
(`nextServiceAt`), (`warrantyEnd`) for the daily job.

### 7.4 Offboarding hook

When `employeeAction` ends an employment (status `ended`), it calls
`listAssetsToReturn(orgId, employeeId)` in the same function run if the
organization has Assets & Inventory: one query
(`assets` where `assignee.id == employeeId` and `status == assigned`) in
the data home, then writes `returns/{employeeId}` and notifies the managers.
No new trigger. The employee record page shows **Assets to return (3)**;
the return checklist closes itself when the last one is returned. If the
person still has an asset 7 days after the end date, the daily job reminds
the managers once.

### 7.5 Numbering and QR tags

Tags are `<org prefix>-<category prefix>-<number>` (`ZB-LAP-0007`), taken
from `counters` in a transaction. The QR code holds only an address,
`https://zebron.org/at/<assetId>` (a random ID, no personal data). Scanning
it with the inventory screen opens the record; scanning with any phone
camera opens Zebron, which asks the person to sign in and shows the record
only to people allowed to see it.

### 7.6 Approval rules

- The organization's rules are an ordered list; the **first** rule whose
  amount range, category and department match the request is applied, and
  its label and steps are copied onto the request (a later rule change does
  not change requests already submitted).
- Default rules (FCFA): below 100,000: one manager; 100,000 to 999,999: one
  administrator; 1,000,000 and above: one administrator, then the owner.
  Boundaries are "from inclusive, to exclusive" and shown that way on screen.
- A request in another currency is converted with the organization's own
  rate (`settings/inventory`); the rate used is stored on the request.
- An approver's personal limit lower than the step's amount means they
  cannot approve that step; the request waits for someone who can.

## 8. Zebron POS integration

### 8.1 What POS does today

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

### 8.2 Option A (recommended): one shared ledger in the data home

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
     both numbers), section 9.2.
  3. The till lists only stores of `kind` `store`.
  4. Rules: stores accept the new fields; products accept `itemId`, `max`,
     `cost` from managers; new matches for the collections in 7.2 (read
     rules only, plus the count pages).
- **Cost price at sale**: sales do not carry cost. Stock value and margin use
  the item's moving average cost (updated at each receipt).
- **Without POS**: an organization with Inventory only gets the same tenant
  document and stores (as warehouses or offices); nothing of the till is
  shown.

### 8.3 Option B: Inventory keeps its own ledger and syncs with POS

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
  business data. That can still be done later for assets alone.

**Recommendation: option A.** It costs nothing per sale, keeps one truth, and
reuses what POS already does well (offline sales, safe resends).

### 8.4 Counts while a store is open

A count line stores the stock the phone had for the item **at the moment it
was counted** (`expectedAt`). On approval, the stock changes by
`counted − expectedAt` (a `counted` movement), not set to `counted`, so sales
made after the line was counted stay correct. Sales made between the phone's
last update and the count are a small error the manager sees as a
difference; the count screen refreshes an item's stock just before showing it
when online.

### 8.5 First expiry, first out without a function per sale

Sales do not say which batch they took (the till has no batches, and must
stay fast and offline). Inventory **assumes first expiry, first out**: the
current stock is allocated to the batches with the **latest** expiry first;
whatever is left over is the remaining quantity of the older batches. This is
computed when a page is shown, from the batches and the current stock. Damaged
or expired write-offs name their batch. "Expiring in 30 days" is the
allocated quantity of batches expiring within 30 days. Shops that sell out of
order will see this in counts; a batch can be corrected with a counted
movement naming the batch.

## 9. Automation

### 9.1 The "when → then" model

`settings/automation.rules[]`, each:

```
{ id, name, active,
  when: "stock.below_min" | "batch.expiring" | "request.submitted" | "request.approved"
      | "request.rejected" | "po.overdue" | "receipt.short" | "count.submitted"
      | "count.difference_over" | "asset.assigned" | "asset.unconfirmed"
      | "employment.ended" | "asset.return_overdue" | "warranty.ending"
      | "insurance.ending" | "service.due",
  if:   [{ field, op: "=" | "!=" | "<" | ">" | "in", value }]   // up to 5, e.g. category in [...], store = ..., value > 50000
  then: [{ action: "notify" (roles or people) | "draft_request" | "draft_po"
         | "add_to_cycle_count" | "set_status" | "require_step" | "issue_po" }] }  // up to 5
```

- Up to 20 rules per organization; one document, so loading them is **one
  read**, cached for the function run.
- `issue_po` (ordering without a person) is refused unless the owner has
  switched on `autoOrder`; even then it only marks the PO issued and makes the
  PDF. Sending it to a supplier needs decision 6.
- Limits per organization: 500 automation runs a day, 5 actions per run;
  above that, rules pause and the administrators are told (error
  `ZINV-AUT-002`).
- Default rules on a new organization: notify the location's managers on
  `stock.below_min`; notify admins on `batch.expiring` (30 days); notify
  managers on `asset.unconfirmed` (3 days). Drafting reorders is a rule the
  organization turns on.

### 9.2 Evaluation: cheap triggers, no polling

| Event | Where it is noticed | Cost |
| --- | --- | --- |
| Requests, POs, receipts, counts, assets, transfers | Inside `inventoryAction`, after its write | No extra function run |
| Stock below minimum after a sale | The till writes `signals/{storeId}_{productId}` only when a line crosses the minimum; a trigger on `signals` creates runs the rules | One run per crossing (a few a day), not per sale |
| Stock below minimum after other movements | Inside `inventoryAction` | None extra |
| Employment ended | Inside `employeeAction` (7.4) | None extra |
| Dates: expiry, warranty, insurance, service, return overdue, PO overdue, unconfirmed assets | **One** scheduled job a day (06:00 Africa/Douala) over all organizations, using indexed collection-group queries for what is due in the window; it also writes `summaries/daily` | One run a day; reads only what is due, plus the summary (section 10) |

No job reads every product or asset of every organization to "check".

### 9.3 Notifications

- In-app notifications only (`users/{uid}/notifications`, written by the
  functions with the Admin SDK), with a link to the record. Repeats are
  grouped: one "5 items below minimum at Akwa shop" a day, not five.
- **No emails or SMS** from this application, to staff or suppliers, until the
  owner decides (decision 6). The settings page says so.

## 10. Security, privacy and retention

### 10.1 Rules

- Rules live in the `zebron-pos` repository's `firestore.rules` (its own
  256,000-byte compiled limit, today about 113 lines), so the **main
  database's rules do not grow**. The main `storage.rules` gets one short
  read rule.
- Browsers **read**; almost everything is **written by `inventoryAction`**
  (validation, approval limits, status moves and the ledger in one place, in
  TypeScript, tested). The exceptions are the existing till writes and the
  count pages (offline).
- Rules use the token's `zorg` role and `tenants/{orgId}.inventory`, the same
  helper style as the POS rules. Keep them short (CLAUDE.md): one helper per
  check, `let` for `request.resource.data`, one `allow read` per collection.
- Location limits (`settings/approvals.people[uid].storeIds`) are enforced in
  the callable; reads of other locations' stock are not hidden by rules
  (stock is not personal data), only filtered on screen. Assets assigned to
  people are readable by managers and above and the person only.

### 10.2 Privacy (employee assignments)

- An asset holds the employee record's ID, a name copy and, if any, the
  person's Zebron account ID. No phone, address or pay.
- A member sees only their own assets; staff see assets of their location
  without the condition photos of people's assignments; managers and above
  see all.
- Condition photos show the object, not the person (the screen says "Photo
  the item, not people").
- When the employee record is deleted (5 years after the end,
  ZEB-PLT-ARC-004), the clean-up replaces the name on asset history with
  "Former employee" and removes the account ID.
- Nothing from this application goes into the search index, knowledge
  articles or public pages.

### 10.3 Retention

| Data | Kept | Then |
| --- | --- | --- |
| Movements, receipts, POs, supplier invoices, counts | 10 years (proposal: commercial records under OHADA; confirm with an accountant) | Deleted by the yearly clean-up |
| Assets and their history | Until 10 years after disposal | Deleted |
| Condition photos | 2 years after the asset is returned | Deleted |
| Requests not approved | 2 years | Deleted |
| Notifications | As the platform's notifications | — |
| Everything, when the organization leaves | As the organization data deletion (`dataDeletions`) | Exported first if asked |

## 11. Cost

Firestore charges per document read and written (europe-west9 prices are a
little above the US ones); a function run is about the cost of a few writes.

### 11.1 Per action

| Action | Reads | Writes | Function runs |
| --- | --- | --- | --- |
| A POS sale of 3 lines (today: sale, 3 movements, 3 product updates, till number) | 0 extra | 0 extra (8 as today) | 0 |
| A sale that takes an item below its minimum | 0 | +1 signal | +1 |
| Receive a delivery of 10 lines | about 15 | about 22 (receipt, 10 movements, 10 products, PO) | 1 |
| A count of 400 items at one location | 400 once on the phone (the item list), then 0 | 2 pages + on approval about 40 differences × 2 | 2 (submit, approve) |
| A request approved and turned into 2 POs | about 10 | about 6 | 3 |
| Assign an asset (with photo) | 3 | 3 | 1 |
| Open the Stock overview | 1 summary + 50 rows (+ open signals) | 0 | 0 |
| End an employment | 1 query (+ assets found) | 1 | 0 (inside `employeeAction`) |

### 11.2 A typical shop, per day

One shop and a small store-room, 400 items, 300 sales a day, 2 deliveries,
one cycle count of 40 items, 10 opens of the overview, 20 assets:

- Sales: 0 extra.
- Inventory work: about 700 reads (mostly opening the overview), 150
  writes, 10 function runs.
- Daily job share: a few reads.
- Total: well under 1 US cent a day per shop, about 0.2 to 0.3 USD a month.
  A large organization with 10 locations and 5,000 items: a few USD a month,
  mostly full counts.

### 11.3 Limits

- 20 categories' custom fields each up to 20; 20 approval rules; 20
  automation rules; 50 lines per request or PO; 200 lines per count page.
- Firestore: one document per product per location, so a store with 10,000
  products is fine; a single product's `stock` can change about once per
  second at most, enough for a till (the POS already relies on this).
- Stock value on the overview is as of the morning (daily summary); the
  item page shows live numbers.
- Expiry by batch is an assumption (first expiry, first out), section 8.5.

## 12. Phases

| Phase | Delivers | Tested |
| --- | --- | --- |
| **1. Catalogue, assets, assignment, QR, offboarding returns** | Registry entry and entitlement, tenant flag; categories with custom fields; items; locations (stores with `kind`); assets with lifecycle, history, condition photo and receipt confirmation; QR tags and label PDF; My equipment; CSV import; book value; offboarding list on the employee record; first knowledge articles; user manual ZEB-INV-UM-001 (en, fr) | Unit tests: tag numbering, status moves, book value, CSV import, offboarding list; rules tests in `zebron-pos` (member sees own assets only; no browser writes); on staging with **Zebron (internal)**: tag the Douala team's equipment, assign, confirm, end a test employment, return |
| **2. Stock ledger with POS, transfers, counts** | Link POS products; item stock per location; movements (received by hand, adjusted, damaged, returned); transfers; counts on phones with camera scanning and offline; batches and expiry; low-stock signals; Stock overview and daily summary; POS changes (8.2) | Rules tests: the sale batch still passes unchanged; resent sale refused; cashier cannot write other movements. Unit tests: first-expiry allocation, count difference with sales during the count, idempotent movements. On a phone: a count in airplane mode, browser closed and reopened, then sent |
| **3. Requests, approvals, purchase orders, receiving, suppliers** | Requests; approval rules and personal limits; Approve and create PO (grouped by supplier); branded PO PDF; receiving with partial deliveries, batches and serials (assets created on receipt); suppliers, prices, lead times, on-time history | Unit tests: rule choice at the boundaries (99,999, 100,000, 999,999, 1,000,000), own-request refusal, currency conversion, PO grouping, partial receipt totals; PDF in French and English |
| **4. Automation, maintenance, depreciation reports, dashboards, three-way match** | "When → then" rules with limits; daily job reminders (expiry, warranty, insurance, service, overdue returns and POs); maintenance schedules; book value report; dashboard widgets on the shared engine; supplier invoices and three-way match (quantity exact, price within a tolerance the organization sets, default 2%) | Unit tests: rule evaluation, limits and pause, each reminder window, match tolerance; daily job reads only what is due (counted in a test) |

Each phase ends with its manual, knowledge articles, error catalogue
entries and release notes, and goes to staging before the owner decides on
production.

## 13. Decisions for the owner

1. **Stock ledger shared with POS.** A: one ledger in the business data home
   (the `zebron-pos` database), POS sales count as stock movements as they
   are. B: Inventory keeps its own ledger and copies POS sales.
   **Recommendation: A** (section 8): no cost per sale, one truth.
2. **Paid application per organization, like POS.** **Recommendation: yes**,
   requested in Contract & Billing; price to be set by the owner. Optionally
   assets-only for free up to 25 assets, to bring organizations in (owner's
   choice).
3. **Zebron (internal) as the first user** for the Douala team's equipment.
   **Recommendation: yes**, in phase 1 on staging, then production when the
   owner says so.
4. **Phase 1 first, as listed** (assets before stock). **Recommendation:
   yes**: it needs no POS change and gives Zebron (internal) something
   useful at once. If shops are waiting for stock, phase 2 can go first.
5. **Area code and document ID.** New applications get their own area code
   (ZEB-GOV-STD-001 §7): **INV**, documents `ZEB-INV-…`, error IDs
   `ZINV-…`. **Recommendation: approve** (the standard is updated in this
   change, version 1.2).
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
10. **Retention of 10 years** for stock and purchase records.
    **Recommendation: yes, after an accountant confirms** the Cameroon (OHADA)
    period.
11. **Where the stock-take screen runs.** In the Zebron web app (as the
    mockup) or in the Zebron POS app (already built to work offline).
    **Recommendation: the Zebron web app**, with its service worker and the
    count saved on the phone; the POS app stays for cashiers.

## 14. Risks

| Risk | What we do |
| --- | --- |
| Managers edit POS stock directly, around the ledger | POS change 8.2 (1) in phase 2; until then, counts show the difference |
| Offline counts sent twice, or lost | Page IDs fixed per count, phone keeps lines until the server confirms; tested in airplane mode |
| Counting while selling gives false differences | Difference from the stock at the moment of counting (8.4) |
| First-expiry assumption wrong in some shops | Shown as an assumption; batch correction by count |
| The data home database is called `zebron-pos` | Documented; nothing depends on the name for meaning |
| The main web app gains weight | The whole application is lazy-loaded; the scanner library only on scan screens |
| Approval rules set badly (nobody can approve) | The Rules page refuses a rule set with an amount range no role can approve (`ZINV-REQ-003`) |
| Function runs grow with automation | One read for all rules, per-organization daily limits, no polling |
| People's data in asset history | Name copy only, removed with the employee record (10.2) |
| The POS repository and the platform repository change together | Phase 2 changes both in one release, rules tested in `zebron-pos` first |

## 15. Error IDs (plan)

Prefix `ZINV-<area>-<NNN>`, catalogue `ZEB-INV-ERR-001` (planned, written
with phase 1). Messages people can meet show the ID.

| Area | Covers | First IDs |
| --- | --- | --- |
| `AST` | Assets | `ZINV-AST-001` tag already used; `-002` status move not allowed; `-003` photo upload failed |
| `STK` | Stock and movements | `-001` item not stocked at this location; `-002` transfer already received |
| `CNT` | Counts | `-001` count closed while you were counting; `-002` lines not yet sent (offline) |
| `REQ` | Requests and approvals | `-001` you cannot approve your own request; `-002` above your approval limit; `-003` no one can approve this amount |
| `PO` | Purchase orders | `-001` PO already issued; `-002` PDF could not be made |
| `RCV` | Receiving | `-001` more received than ordered (confirm) |
| `AUT` | Automation | `-001` rule refused (action not allowed); `-002` daily limit reached, rules paused |
| `SYNC` | Offline sending | `-001` could not send saved lines; they stay on this phone |
| `ACC` | Access | `-001` Assets & Inventory is not switched on for this organization |

## 16. Roles and responsibilities

| Role | Responsibility |
| --- | --- |
| Zebron owner | Approves this design and the decisions in section 13; decides production |
| Zebron platform team | Builds and tests each phase, keeps this document, the manuals and the articles current |
| Organization owners and administrators | Set their rules, limits and categories |

## 17. Related documents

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
