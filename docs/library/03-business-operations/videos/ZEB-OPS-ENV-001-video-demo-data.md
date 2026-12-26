---
id: ZEB-OPS-ENV-001
title: "Zebron in Action: demo data on staging"
application: Business operations
type: Environments
version: 0.1
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-25
last_reviewed:
next_review:
classification: Internal
language: en
---

# Zebron in Action: demo data on staging

> **Nothing here has been loaded.** It needs the Zebron owner's yes. Staging only: never on
> zebron.org.

## 1. The two fictional places

| | Videos 1 and 2 | Video 3 |
| --- | --- | --- |
| Name | Douala Supermarket (exists on staging) | Kolaba Training Centre / Centre de formation Kolaba (to create) |
| Why | It already has the till and the inventory | Bright Future Academy also exists on zebron.org, so it is not used |
| New for the videos | A store **Akwa Branch**, code `DLA002`, till `C1` | The whole organization |
| Applications | Already on | Assets & Inventory |
| Language of the organization | French | English for the English version, French for the French version |

The new store matters: stock, till journal and day closes belong to a store. The existing
Bonaberi Branch holds test sales, a day closed with money missing and test invoices, which
would look bad on film.

**A new store alone is not enough** (seen on staging on 25 December 2026). Marie is also a platform
administrator, the shop's logo is another company's brand, and the dashboard, notifications and audit
log are full of tests. The owner chooses:

| | Choice | For | Against |
| --- | --- | --- | --- |
| **A (recommended)** | A new, clean shop on staging, for example "Supermarché Démo Akwa" | Nothing to hide; the name itself says it is a demonstration; easy to make another for a second take | One more organization to create; the name changes in scene 3 of video 2 |
| B | Keep Douala Supermarket: replace the logo, end the test training group, give the shop an owner who is not a platform administrator, add Akwa Branch | The known name stays | Old tests still show in the audit log and purchase orders: frame them out |

Everything in section 3 is the same for A and B.

Search the web for both names before publishing. If a real business has the same name, change
the name, or keep the words "our demonstration shop" in the narration and on the screen.

## 2. People

| Person on screen | Role | State |
| --- | --- | --- |
| Marie Ngo Demo | Owner of the shop | Exists, but is also a platform administrator: use a new account without that role |
| Paul Ekwalla Demo | Manager of the shop | Exists |
| Aïcha Bello Demo | Staff (cashier) of the shop | Exists |
| Esther Fonkou Demo | Owner, Kolaba | To create |
| Martin Abena Demo | Manager, Kolaba | To create |
| Lydie Tamba Demo | Staff (trainer), Kolaba, also on **Employees** | To create |

Addresses end in `.test`, which can never receive mail. Passwords stay in the local file that
the demo script writes; never in a document, a video or a chat.

## 3. The shop, Akwa Branch

### Products

File ready to import at the till (**⋮ → Products → Import CSV**):
[demo-data/akwa-branch-products.csv](demo-data/akwa-branch-products.csv).

| Product | Price (FCFA) | Stock | Minimum |
| --- | --- | --- | --- |
| **Huile végétale 1 L** | 1,600 | **10** | **8** |
| Riz parfumé 5 kg | 3,500 | 40 | 10 |
| Boisson gazeuse 1.5 L | 1,000 | 48 | 12 |
| Sucre 1 kg | 900 | 40 | 10 |
| Lait en poudre 400 g | 2,500 | 20 | 5 |
| Eau minérale 1.5 L | 400 | 96 | 24 |
| Savon de lessive 1 kg | 1,800 | 24 | 6 |
| Spaghetti 500 g | 450 | 80 | 20 |
| Baguette (quick key) | 150 | 80 | 20 |
| Tomates, per kg (quick key) | 800 | 30 | 5 |

Only the oil is close to its minimum, so only the oil becomes low.

### Then, in Assets and inventory

| What | Where | Value |
| --- | --- | --- |
| Link the products | **Stock → Link POS products**, Akwa Branch | Same barcode, or add as new |
| Oil: cost and pack | **Stock**, the oil, **Change the item** | 1,250 FCFA a bottle, bought by the carton of 12 |
| Oil: levels at Akwa | The oil's page | Minimum 8, maximum 31 |
| Suppliers | **Suppliers → New supplier** | Grossiste Exemple Akwa (oil, 2 days); Boissons Exemple Littoral (drinks, 3 days) |
| Rule, saved by **Marie** | **Rules → Automatic rules** | When **A product is below its minimum**, only if **Location** is Akwa Branch → **Prepare a purchase request** |
| Reminder | **Rules → Reminders** | Low stock on |
| Approval | **Rules → Approvals** | A manager may approve below 100,000 FCFA (the usual setting); Paul's personal limit, if any, above 30,000 |
| Dashboard | **Dashboards → New dashboard** | **Assets and stock** |

The draft request is made in the name of the person who saved the rule. Marie saves it, so
that Marie sends the request and Paul approves it.

Store details for the receipt: address "Akwa, Douala (démonstration)", telephone and tax
numbers clearly invented, for example `+237 600 000 104` and `M000000000004X`.

## 4. Kolaba Training Centre

| What | Values |
| --- | --- |
| Look | One of the Zebron colors, a logo with the letter K |
| Tags | Letters `KTC`, currency FCFA |
| Locations | Main office; Computer room; Storeroom |
| Equipment before filming | 3 laptops "Laptop 14 inch" (250,000 FCFA each, serial DEMO-0001 to 0003), 1 projector (180,000), 1 printer (120,000), 1 generator (450,000) |
| Registered on film | 1 laptop, serial DEMO-0004, 250,000 FCFA, Storeroom |
| Employees | Lydie Tamba Demo, trainer; Martin Abena Demo, office manager |
| Banner | "Welcome Lydie! Team meeting today at 3 pm in the computer room." / « Bienvenue Lydie ! Réunion d'équipe aujourd'hui à 15 h en salle informatique. » |
| Problem | "The screen flickers when I move the laptop." / « L'écran clignote quand je déplace l'ordinateur. » |

Do not photograph a real laptop with its real serial number or a person's name on it.

## 5. Preparing and starting again

**Preparing** (about 45 minutes by hand)

1. The owner says yes to this list.
2. Check that no other session is testing on staging.
3. Prepare the shop as chosen in section 1 (A or B), create Akwa Branch and import the products. Then section 3.
4. Create Kolaba. Two ways: apply and approve it as a normal organization, or add it to
   `scripts/seed-staging-demo.mjs`, which works on staging only. The script does **not**
   exist for Kolaba yet; adding it is a small task to ask for.
5. Rehearse once ([ZEB-OPS-SOP-003](ZEB-OPS-SOP-003-record-a-zebron-video.md), section 4).

**Starting again**

Sales, stock movements, day closes, orders and the audit log can **never be deleted or
changed**, by design. So a second take is prepared with new records, not by erasing:

| To film again | Do this |
| --- | --- |
| The sale | Oil → **Correct the stock**, "the number was wrong", back to 10. Then sell again |
| The close of the day | A till closes once a day. Rename the till (`C2`) before the second take, or wait for the next day |
| The morning notification | It lists what became low since the last morning. Bring the oil back to 10, leave one morning without a low product, then sell again |
| The order and the delivery | Correct the oil to 7 and make a new request by hand (**Low or none left → Request these**) |
| The laptop | **Take back**, **Checked, back in stock**, then assign again; or register another one |
| The banner | Hide it or delete it, and publish again |
| Everything, clean | A new store ("Akwa Branch 2") or a new demo organization. Never use a script that deletes data in the shared staging database |

The corrections stay visible under **What happened at …**. For scene 14 of video 2, use a take
without corrections, or show only the last lines.

**After filming:** hide the banner, switch off the automatic rule, and leave the rest: it is
useful for training.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-25 | Zebron platform team (written with Claude) | First draft |
