# Zebron for Cameroon: build plan

Decided on 5 December 2026: the Cameroon business platform is built **inside
Zebron**, using its organizations (tenants), application catalogue, roles,
provisioning, billing requests, admin, support and help assistant. Each
business is a Zebron organization and switches on the applications it uses:
**Zebron POS** first, **Appointments** (already built), and more to come.

**Front door (decided 5 December 2026):** one platform with a separate
Cameroon front door: its own domain and a home page that shows only the
business applications, on top of the same Zebron accounts, organizations
and admin.

**Country-aware platform (decided 5 December 2026):** the whole platform
knows the visitor's country. Someone in Cameroon sees Cameroon jobs and
posts; the header menu lets anyone switch country.

This file is the plan. When a step is built, update `docs/ZEBRON-CONTEXT.md`
and the knowledge articles as usual, and tick the step here.

## What exists today

| Piece | State |
| --- | --- |
| Organizations, roles, application catalogue, provisioning, Contract & Billing, audit log | Built (Zebron) |
| Roles on the sign-in token: `zorg = { orgId: role }`, `zpa` | Built (`functions/src/user-claims.ts`) |
| English and French screens | Built (`core/i18n/fr`) |
| Appointments (booking pages, staff, WhatsApp links, reminders) | Built, USD by default |
| Zebron POS | Prototype in `C:\Lessons\withDNS\zebron-pos`: its own Firebase project, **one store**, its own `staff` list. Till, cash / MTN MoMo / Orange Money, VAT 19.25 % included, receipt numbers `DLA001-C1-000042`, Epson TM-T20IV, stock, offline journal that never loses a sale, manager Journal, FR/EN. Not done: deliveries, stock counts, returns, day close and reports, cashier PINs. |

## Architecture

### Organizations get a country layer

New fields on `organizations/{id}` (set at application and in organization
settings; written by Cloud Functions, since the main rules file is full):

- `country` (`CM`), `currency` (`XAF`), `timezone` (`Africa/Douala`),
  `defaultLanguage` (`fr` or `en`)
- `businessType` (shop, supermarket, pharmacy, salon, barber, restaurant,
  bar, garage, school, other)
- `taxIds`: `niu` (Numéro d'Identifiant Unique), `rccm`

One money helper for the whole app: integer amounts in the currency's minor
unit (FCFA has none, so whole francs), formatted by currency and language.

### Zebron POS becomes the `pos` application

- Added to `application.registry.ts`, the catalogue, the provisioning policy
  and the inventory script like any other application.
- Routes under `/partner/org/:organizationId/pos/...`. The till opens full
  screen (no Zebron header, footer or assistant) and is installable.
- Roles: **cashier** = `org_staff`, **manager** = `org_manager` and above.
  Cashier PINs (phase 2) let several cashiers share one till without signing
  out.

### POS data lives in its own Firestore database

- A **named Firestore database `pos`** in the same Firebase project, in the
  region closest to Cameroon that Firestore offers (check `africa-south1`,
  otherwise Europe).
- Why: the main rules file is at **155,006 bytes**, at Firebase's limit, and
  a named database has its own rules file (`firestore.pos.rules`) and
  indexes. It also keeps till traffic away from the main database.
- Rules in that database cannot read the main database, so they check roles
  from the sign-in token (`request.auth.token.zorg[orgId]`). Whether the
  organization has POS switched on is copied into the POS database
  (`tenants/{orgId}`: `active`, `status`) by a Cloud Function whenever its
  application entitlement changes.
- Paths: `tenants/{orgId}/stores/{storeId}/` with `products`, `sales`,
  `stockMovements`, `registers`, `tillEvents`, `settings`. Version 1 keeps a
  product list per store (most shops have one); a shared catalogue for
  chains can come later.
- The offline engine moves over as it is: persistent cache on the `pos`
  database, the till's own journal, check-and-resend on start-up, sales that
  can only be created once.

### Things to handle when moving the POS in

- **Sign-out:** Zebron clears its offline data when someone signs out or
  another account signs in (`protectOfflineData`). The till must never lose
  unsent sales: block sign-out while sales are unsent, and keep the POS
  journal and the `pos` cache out of that clearing.
- **Printer:** the Epson ePOS script goes in `public/epos/`. The website's
  Content-Security-Policy (`src/server.ts`) must allow the till pages to
  reach the printer (`https://<printer-ip>:8043`), on the POS routes only.
- **Receipt numbers** keep the store code, till name and sequence.

## Phases

### Phase 0: Cameroon layer and country awareness
- [x] Visitor country: `CountryService` (saved choice, else time zone
      Africa/Douala → Cameroon, else United States); Country section in the
      header's country and language menu
- [x] Job board shows the visitor's country's jobs; job form has Country
- [x] Blog posts have **Show in** countries; the public blog filters by them
- [x] Organization fields above, in the application form and in Settings →
      Organization (callable `updateOrganizationCountryProfile`)
- [x] Money helper (`core/country/money.ts`, XAF without cents) used by
      Appointments; new services in Douala default to FCFA
- [x] Admin → Organizations: filter by country and business type
- [ ] Organization language and time zone used in emails, receipts and
      booking pages
- [ ] Country on the signed-in user's profile (today: on the device only)
- [ ] Country filters for Community posts, the resources directory, courses
      and job alerts
- [ ] Tag the existing public blog posts that are only about the DMV with
      **Show in: United States**

### Phase 0b: the Cameroon front door
- [ ] Choose the domain (for example a .cm domain) and connect it to App
      Hosting
- [ ] A Cameroon home page (French first) listing the business applications
      (POS, Appointments…) with the organization application
- [ ] Visitors on that domain start with Cameroon as their country

### Phase 1: Zebron POS inside Zebron
- [ ] `pos` application in the catalogue and provisioning
- [ ] Named database `pos`, its rules, indexes and the entitlement copy
- [ ] Stores and tills in POS settings
- [ ] Port products, till, payments, receipts, printer, stock, journal and
      resend, manager Journal, mobile money checks
- [ ] Sign-out protection and printer CSP

### Phase 2: finish the POS
- [ ] Cashier PINs and quick switch
- [ ] Day close (cash count, Z report) and reports
- [ ] Returns and refunds
- [ ] Deliveries (goods received) and stock counts
- [ ] Low-stock alerts

### Phase 3: Appointments for Cameroon
- [ ] FCFA prices, Douala time, French first, WhatsApp first
- [ ] The Zebron-paid booking discount (see the design discussed on
      5 December 2026: budget reserved at booking, signed-in customers with a
      verified phone, one per person per campaign, a code shown on the
      customer's phone during the appointment, a cap per business, payout
      after 14 days, Mobile Money paid by hand at first)

### Phase 4: paying Zebron
- [ ] Subscriptions in FCFA through a Mobile Money provider (to choose:
      Campay, Notch Pay, CinetPay, MTN MoMo API…)

### Phase 5: more applications
Added one at a time as they are defined, the same way as `pos`.

## Open decisions

- Region of the `pos` database
- Per-store products (planned) or one catalogue per organization
- Mobile Money provider for subscriptions
- Domain and branding of the Cameroon side
- Prices of the applications
- What happens to the separate `zebron-pos` Firebase project (test data only)
- Tax compliance (VAT, exempt foods, DGI e-invoicing) to confirm with an
  accountant
