# Zebron: data tenancy, residency and privacy

**Decided (6 December 2026): the low-cost path** (see Decisions). How
Zebron keeps each organization's data, where it is stored, who is
responsible for it, and how Zebron serves organizations that need their own
database or must keep data in a country or region. Not legal advice: the
legal points are questions for a lawyer (see the end).

This extends the hosting architecture approved on 5 December 2026
([CAMEROON-PLATFORM-PLAN.md](CAMEROON-PLATFORM-PLAN.md#architecture-how-applications-are-hosted)):
one platform project, and each application with its own Firestore database
(the POS: `zebron-pos`, in europe-west9, Paris). That database is **per
application** and shared by every organization using it. This plan adds
**where** each organization's data lives, and when an organization gets a
database of its own.

## Decisions

Approved by the owner on 6 December 2026 ("go ahead"): the low-cost path.
Spend on infrastructure only when a paying customer needs it.

| # | Decision | Decided |
| --- | --- | --- |
| 1 | Who is responsible | Two kinds of data. **Organization data** (sales, customers, appointments, staff, mailboxes): the organization is the controller, Zebron the processor. **Platform data** (accounts, Community and the network, jobs, resources, blog, courses): Zebron is the controller. A separate database does not remove Zebron's duties as processor. |
| 2 | Default tenancy | **Shared databases**: organizations share each application's database, separated by organization in every path and in the rules (as the POS does with `zorg`). Firestore bills by use, not by tenant, so this is the cheapest model. |
| 3 | Regions | **One region for Cameroon: europe-west9 (Paris)**, like the POS; every new Cameroon application's database goes there. The platform database stays in `nam5` (US). No second region per application, no EU and no per-country databases until there is a real need (a customer, or the lawyer's answer). |
| 4 | Own database | **Later, and only paid:** a dedicated database plan when a customer asks and pays for it, priced to cover its upkeep (rules, indexes, migrations; extra databases get no free quota). Its own project (option 4 below) only for large contracts. Nothing built for it now beyond the data-access layer. |
| 5 | Customer-hosted database | Not offered as a way to run the applications. Organizations get **export and an API** to copy their data into their own systems instead. |
| 6 | Region is fixed | An organization's `dataRegion` is set at sign-up from its country and does not change once it has data; a move is a planned migration done by Zebron. Built now, with the `OrgData` layer, because it costs little and keeps options 3 and 4 open. |
| 7 | Legal | **Pay a Cameroonian lawyer once** for an opinion on Law No. 2024/017 and transfers abroad, before real customers; plus a standard data processing agreement, an updated privacy policy, and export and deletion per organization. |

## Options weighed

| | 1. Shared database | 2. Shared per region | 3. Own database in Zebron's project | 4. Own project | 5. Customer's own database |
| --- | --- | --- | --- | --- | --- |
| Isolation | Paths and rules | Paths and rules | Separate database | Separate project | Separate company |
| Residency | One region | Per region | Organization's choice | Organization's choice | Theirs |
| Cost to Zebron | Lowest | Low | Rules, indexes and migrations per database; limit on databases per project | Billing, secrets, monitoring and admins per project | Connectors per database type; schema changes in systems Zebron does not run |
| Features across organizations | All | Within a region | Need the platform layer | Need the platform layer | Few |
| For | Today | **Default** | Banks, clinics, large companies (paid) | Large contracts | Not offered (export and API instead) |

## How it works

### The split

- **Platform data stays in the platform database** (`(default)`, nam5):
  identity and profiles, organizations and roles, entitlements and
  subscriptions, Community and the network, jobs, resources, blog,
  courses. It is shared by design (people, posts and listings are seen
  across organizations), so it cannot move into one organization's
  database.
- **Organization data lives in the application's databases**, chosen by
  the organization's region or its dedicated database.
- Data that crosses the line is copied on purpose, never read across: for
  example a company page (platform) shows the organization's public name
  and logo, not its sales.

### Where an organization's data is

On `organizations/{id}` (written by functions only, like the other
organization fields; code in `functions/src/organization-data-home.ts`):

- `dataRegion`: `us` or `africa` (later `eu`), from the country when the
  organization is provisioned (`CM` → `africa`, anything else → `us`).
  Older organizations got it from `scripts/backfill-data-region.mjs`
  (staging and production, 6 December 2026: all `us`).
- `dataHome` per application, **only for a dedicated database**: for
  example `{ pos: "zebron-pos-<name>" }`. Only ids of the application's own
  family are accepted (`zebron-pos` or `zebron-pos-…`, lower case, digits
  and dashes, at most 63 characters). Without it the application uses its
  shared database.

The applications never read the platform database to find their data.
Functions (`syncPosTenant` in `functions/src/pos-tenants.ts`) copy
`dataRegion` and the resolved `dataHome` into the application's directory
document, `tenants/{orgId}` in the shared database `zebron-pos` (and into
the dedicated database too, whose rules check `active` there). The POS
reads it on the Choose page and opens that database (`firestoreFor` in
`zebron-pos/src/app/core/firebase.ts`).

### One data-access layer

Every application reads and writes organization data through one data
layer, never through a hard-coded database:

- In the POS: `directoryDb` (the shared `zebron-pos`, for `tenants/`) and
  `db` (the till's data home, chosen at start from the saved store), both
  from `firestoreFor(databaseId)`, which opens each database once with the
  offline cache. Functions use `getFirestore(databaseId)` with
  `applicationDatabaseFor(application, organization)`.
- The paths stay the same in every database (the POS's are keyed by the
  organization id), so the same code, rules and indexes work in the shared
  database and in a dedicated one.
- One rules file and one index file per application are deployed to **all**
  its databases (`firebase.json` lists them; a script checks they match).
- Functions with Firestore triggers are deployed once per database
  (second-generation triggers take a database id), from the same code.
- Migrations run per database, recorded in a `migrations` document in each,
  so a dedicated database is never left behind.

This layer is what makes Zebron "easy to integrate" with several databases.
The POS on its own `zebron-pos` database is the first case of it.

### Other stores

- **Files** (Cloud Storage): one bucket per region; dedicated plans get
  their own bucket. Paths keep the organization id.
- **Sign-in** (Firebase Authentication): one user pool for the platform.
  Accounts hold little (email, name, phone); check with the lawyer whether
  that is acceptable outside Cameroon, since the user pool has no
  region choice.
- **Email** (the mailbox application), **backups** and **exports**: same
  region as the organization's data.
- **Logs**: no personal data in logs (already the rule for IP addresses);
  logs kept in the region where possible.

## Privacy tools in the product

For organizations (controllers):

- A **data processing agreement** accepted when the organization is
  approved, with the list of Zebron's processors (Google Cloud, email
  provider, payment provider later).
- **Export** of all their data (JSON and CSV), and **deletion** of all of it
  when they leave, with a confirmation and a delay.
- An **access log** they can read: who in Zebron support opened their data,
  when and why (support access only with the organization's consent).
- Settings for how long they keep customer records, and tools to answer a
  customer's request (find, export or delete one person's data).
- A privacy notice template for their own customers.

For Zebron (controller of platform data):

- A record of what is stored, where, why and for how long
  (ZEB-PLT-SEC-002, kept current with every feature that stores personal
  data).
- Export and deletion of a person's account and posts (Settings).
- A breach procedure: who decides, who tells the authority and the
  organizations, within the deadlines.

## Jurisdictions (questions for a lawyer)

| Where | What to check |
| --- | --- |
| **Cameroon** | Law No. 2024/017 on personal data protection (December 2024): when it applies in full, the supervisory authority and registration, the rules for sending data outside Cameroon (Firestore has no region in Cameroon: is europe-west9 or africa-south1 acceptable, and on what conditions?), sensitive data (health, biometrics), and what a processor must do. Also CEMAC texts and the electronic communications and cybersecurity laws. |
| **United States** | No general federal law. State laws (California CCPA/CPRA and others) for consumers; sector rules if Zebron handles health data (HIPAA), children under 13 (COPPA) or financial data (GLBA). Usually no residency requirement, but business customers often ask for US hosting. |
| **European Union** (when Zebron serves people there) | GDPR: processing agreements, lawful basis, transfers outside the EU, breach notice within 72 hours, data protection officer if needed. |
| **Other African countries** (when Zebron expands) | Nigeria (NDPA 2023), Senegal, Côte d'Ivoire, Kenya and others have their own laws and authorities; check each before opening the country. |

## Phases

- [ ] **1 Legal assessment** of Law No. 2024/017 and the region for
      Cameroon (Paris chosen; the lawyer confirms it), before
      real customers.
- [ ] **2 Record and agreement:** the table of what is stored where, the
      data processing agreement, the privacy policy update. Drafts written
      6 Dec 2026 for the lawyer's review:
      [record of processing](library/01-platform/ZEB-PLT-SEC-002-record-of-processing.md),
      [data processing agreement](library/01-platform/ZEB-PLT-SEC-003-data-processing-agreement.md),
      [privacy policy](library/01-platform/ZEB-PLT-SEC-004-privacy-policy.md).
- [x] **3 Data-access layer** (6 Dec 2026: `dataRegion` on organizations, `dataHome` copied to the POS tenant, `firestoreFor`/`db` in the POS; see the dev-zebron-pos article) in the POS (`OrgData`, one database per
      region), with `dataRegion` and `dataHome` on organizations; the same
      for each new application from the start.
- [ ] **4 Export, deletion and access log** for organizations. Export of
      Zebron POS data done 6 Dec 2026 (`exportOrganizationData`,
      `functions/src/organization-data-export.ts`; Administration → Your data).
      Deletion of Zebron POS data by an owner, after 30 days
      (`posDataDeletion`, `runDueDataDeletions`,
      `functions/src/organization-data-deletion.ts`) done 6 Dec 2026.
      The same for Zebron Assets & Inventory built 25 Dec 2026
      (`organization-data-inventory.ts`).
      Next: the support access log; export and deletion for the other
      applications.
- [ ] **5 Later, on need:** a second region for an application (POS first;
      Appointments and Mailbox when they move off the platform database).
- [ ] **6 Later, paid:** dedicated database plan: creation by a function
      on request, rules and indexes deployed to it, migrations, price.
- [ ] **7 Later, large contracts only:** own project (option C of the
      hosting architecture).

## Not doing

- Running the applications on databases hosted by customers.
- Moving platform data (people, posts, listings) into organization
  databases.
- Promising residency in a country where Google has no region without the
  lawyer's answer.
- For now: an EU region, per-country databases, connectors to customers'
  databases, or any infrastructure no paying customer needs yet.
