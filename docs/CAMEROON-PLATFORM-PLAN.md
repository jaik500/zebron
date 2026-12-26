# Zebron: Cameroon business software platform

**Primary direction (5 December 2026).** Zebron is a Cameroon-focused,
multi-tenant business software platform: affordable software that helps
Cameroonian businesses operate, manage their customers and grow. Instead of
one application, Zebron offers an ecosystem of independent business
applications on one shared platform. Businesses subscribe to the
applications they need and add more as they grow (a supermarket: POS,
Inventory, HR; a salon: Appointments, POS, CRM; a pharmacy: POS, Inventory).

Decisions so far:

- Built on the existing Zebron platform (accounts, organizations, roles,
  application catalogue, provisioning, admin, support).
- **Front door:** one platform with a separate Cameroon front door (its own
  domain and a home page with only the business applications).
- **Country-aware:** the whole platform knows the visitor's and the
  organization's country (done in phase 1a below).
- **Applications are independent products** (own URL, interface, data,
  permissions, subscription, releases and documentation) that share the
  platform's services.
- Build what exists first (POS, then Appointments); new applications only on
  validated customer demand.
- **Hosting architecture approved (5 Dec 2026):** one platform project; each
  application with its own Firestore database, website address and
  functions codebase (see Architecture).

When a step is built, update `docs/ZEBRON-CONTEXT.md` and the knowledge
articles as usual, and tick the step here.

**Another product line (proposed 6 Dec 2026):** a professional network,
services and commerce, grown from Community; businesses using the
applications get a company page there. See
[PROFESSIONAL-NETWORK-PLAN.md](PROFESSIONAL-NETWORK-PLAN.md).

## Three levels

| Level | What | Responsible for |
| --- | --- | --- |
| 1. Zebron Platform | Shared services | Accounts and sign-in, organizations, users and roles, subscriptions and billing, application catalogue and entitlements, notifications (WhatsApp, SMS, email, push), audit, platform administration, configuration, integrations |
| 2. Zebron Applications | Commercial products | POS, Appointments; later Inventory, HR, Accounting, CRM (candidates, not commitments) |
| 3. Organizations | Customers (tenants) | Subscribe to applications, configure them, manage their staff |

| Application | Customers | Purpose | State |
| --- | --- | --- | --- |
| Zebron POS | Shops, supermarkets, pharmacies, restaurants | Sales, stock, cash | Prototype (separate project) |
| Zebron Appointments | Salons, barbers, garages, clinics | Booking and scheduling | Built inside Zebron, needs Cameroon work |
| Inventory, HR, Accounting, CRM | — | — | Ideas, on demand |

## Cameroon-first standards

Cameroon shapes the product, not just its translation.

| Area | Standard | State |
| --- | --- | --- |
| Language | French by default, English available | Organizations: `defaultLanguage` (fr for Cameroon). Visitors: browser language |
| Currency | XAF (FCFA), whole francs | `core/country/money.ts`; organization `currency` |
| Time zone | Africa/Douala | Organization `timeZone` |
| Telephone | +237 | In `ZEBRON_COUNTRIES` (phoneCode); phone inputs not yet country-aware |
| Payments | MTN Mobile Money, Orange Money | POS records them; no payment provider yet |
| Connectivity | Offline-capable where it matters (POS first) | POS offline journal (prototype) |
| Notifications | WhatsApp, SMS, email | Email and WhatsApp links today; no SMS provider yet |
| Pricing | Affordable monthly and annual subscriptions in FCFA | Public Prices page and Admin → Prices built (24 December 2026); prices not published; billing and payment not built |
| Countries | Country-aware, other countries later without redesign | `core/country` (US, CM) |

## Architecture: how applications are hosted

Three options were weighed for Zebron POS (and future applications):

| | A. Shared project, shared database | B. Shared project, own Firestore database per application | C. Own Firebase project per application |
| --- | --- | --- | --- |
| Sign-in | One account | One account | Separate accounts, or a token exchange to build and secure |
| Roles and tenants in rules | From the sign-in token (`zorg`) | From the sign-in token (`zorg`) | Must be copied or minted per project |
| Security rules | **Not possible**: the main rules file is at 155,006 bytes, Firebase's limit | Own rules file per database | Own rules |
| Data isolation | Paths only | Separate database per application | Separate project |
| Region | Main database's region | Its own region (closest to Cameroon) | Its own |
| Independent deploys | Shared | Own functions codebase, own website | Fully own |
| Operations | Simplest | One project to run | One project per application: billing, secrets, monitoring, admins duplicated |
| Blast radius | Everything shared | A bad rules deploy touches one database; functions share one service account unless given their own | Fully separate |

**Decision (approved 5 December 2026): a hybrid built on B.**

1. **One platform project** (the current Zebron project) owns identity,
   organizations, roles, the application catalogue, entitlements,
   subscriptions and notifications.
2. **Each application gets its own Firestore database** in that project
   (`pos`, later `inventory`…), with its own rules file and indexes, in the
   region that suits it. Rules check tenants and roles from the sign-in
   token (`zorg[orgId]`), with no reads from the platform database.
   Whether an organization has the application switched on is copied into
   the application's database by a platform function.
3. **Each application is its own website and its own functions codebase.**
   Zebron POS stays a separate Angular app (its current code), deployed to
   its own address (for example `pos.<domain>`), with its own release
   cycle. Firebase allows several functions codebases and several websites
   in one project (`firebase.json` already uses the codebase list). Each
   application's functions run with their own service account, limited to
   their own database.
4. **Its own address also protects the POS:** the browser keeps its offline
   data separate per address, so Zebron's own sign-out clean-up can never
   touch unsent sales, and the POS can allow the receipt printer in its own
   security policy.
5. **Option C stays open.** If an application later needs hard isolation
   (a large customer, a compliance need), it can move to its own project;
   the platform then signs users in to it with custom tokens. Starting
   there now would duplicate sign-in, secrets and operations for no
   present benefit.

Sign-in: the POS uses the same Zebron account (same Firebase Auth). On its
own address people sign in once per device; single sign-on between Zebron
addresses can come later.

## Roadmap

### Phase 1: Cameroon platform foundation
**1a. Country awareness (done 5 Dec 2026)**
- [x] Visitor country (`CountryService`: saved choice, else time zone
      Africa/Douala → Cameroon, else US); Country in the header menu
- [x] Jobs and public blog posts by country; job form Country; blog
      **Show in**
- [x] Organization country profile: `country`, `currency`, `timeZone`,
      `defaultLanguage`, `businessType`, `taxIds` (NIU, RCCM): application
      form, approval (`provisionOrganization`), Settings → Organization
      (`updateOrganizationCountryProfile`)
- [x] Money helper (FCFA); Appointments uses it
- [x] Admin → Organizations filters by country and business type

**1b. Still to do in the foundation**
- [ ] Organization language and time zone in emails, receipts and booking
      pages
- [ ] Phone numbers with the country code (+237) and WhatsApp format
- [ ] Country on the signed-in user's profile (today on the device only)
- [ ] Country filters for Community, resources, courses and job alerts;
      tag DMV-only blog posts **Show in: United States**
- [ ] **Subscriptions and billing**: plans per application, monthly and
      annual, in FCFA; entitlement follows payment; invoices
- [ ] **Payments architecture**: choose a Mobile Money provider for
      subscriptions (Campay, Notch Pay, CinetPay, MTN MoMo API…);
      payments and their webhooks in platform functions only
- [ ] **Notifications**: an SMS provider for Cameroon; WhatsApp stays links
      until the WhatsApp Business API is worth it
- [x] **Cameroon front door** page (6 Dec 2026): zebron.org/cm, French
      first, the business applications and the organization application;
      visitors there start in Cameroon and French for the visit; linked from
      the home page for Cameroon visitors
- [x] **Front door for every product line** (6 Dec 2026): /cm presents Zebron
      Cameroon's product lines (business tools, jobs, resources, training,
      news, community; `LINES` in cameroon-home.component.ts, one entry per
      new line), with the business applications as one line, a section bar,
      live numbers, and help linking to the global pages
- [ ] **Cameroon front door domain**: point the chosen domain at /cm

### Phase 2: POS integration (multi-tenant Zebron POS)
- [x] `pos` in the application catalogue, provisioning and contracts
- [x] Named Firestore database `zebron-pos` (europe-west9, Paris), rules from
      the sign-in token, entitlement copy (`tenants/{orgId}`). Staging; production
      at the POS release
- [x] POS website on its own address, signing in with Zebron accounts;
      organization picker for people in several organizations (staging:
      zebron-pos-staging.web.app)
- [x] Data per organization: `tenants/{orgId}/stores/{storeId}/…`
      (products, sales, stock movements, registers, till events, settings)
- [x] Several stores per organization and several tills per store
- [x] Employees from organization roles: cashier = staff, manager = manager
      and above
- [ ] `pos` functions codebase with its own service account
- [x] Keep the offline journal and resend (sales created once only)

### Phase 3: POS completion (production-ready retail)
- [ ] Cashier PINs and quick switch
- [x] Day close (cash count, Z report), on staging 5 Dec 2026
- [ ] Reports over several days
- [ ] Returns and refunds
- [ ] Deliveries (goods received), stock counts, low-stock alerts
- [ ] Mobile Money confirmation (operator API or provider), not only typed
      references
- [ ] POS subscriptions (per store or per till)
- [ ] Tax review with an accountant (VAT, exempt foods, DGI e-invoicing)

### Phase 4: Appointments completion (commercial)
- [ ] Remaining scheduling work: calendar view, walk-ins, time off,
      customers
- [ ] Cameroon: FCFA, Douala time, French first, WhatsApp first
- [ ] Better customer booking
- [ ] Zebron-paid booking discount (budget reserved at booking, signed-in
      customers with a verified phone, one per person per campaign, a code
      shown on the customer's phone during the appointment, a cap per
      business, payout after 14 days, Mobile Money paid by hand at first)
- [ ] Mobile Money payments (deposits or full payment)
- [ ] Appointments subscriptions

### Phase 5: More applications
Inventory, HR, Accounting, CRM… only when customers ask for them, each
built as in the architecture above.

## Open decisions

- Mobile Money provider (subscriptions first, then in-app payments)
- SMS provider
- Domain and branding of the Cameroon front door; addresses of the
  applications (for example `pos.<domain>`)
- ~~Region of the POS database~~: decided 5 Dec 2026, europe-west9 (Paris)
- Legal assessment of data residency (Law No. 2024/017) before real customers;
  regions, dedicated databases and privacy tools are proposed in
  [DATA-TENANCY-PLAN.md](DATA-TENANCY-PLAN.md)
- Address of the POS before the domain is chosen (a Firebase Hosting site in
  the platform project, for example `zebron-pos.web.app`)
- Per-store products (planned) or one catalogue per organization
- Prices of each application
- The separate `zebron-pos` Firebase project: test data only; retire it
  once the POS runs on the platform
- Tax compliance, to confirm with an accountant
