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

> **State:** the shop and its three people were created on staging on 25 December 2026 with the owner's
> yes, and everything in section 3 was entered on 26 December 2026 and read back. No sale has been made.
> The story itself has not been rehearsed: no sale, notification, request or delivery was tried in this shop.
> Kolaba and its three people were created on 26 December 2026 with the owner's yes; what section 4 lists as entered was entered the same day. Staging only: never on
> zebron.org.

## 1. The two fictional places

| | Videos 1 and 2 | Video 3 |
| --- | --- | --- |
| Name | Supermarché Démo Akwa (created on staging) | Kolaba Training Centre / Centre de formation Kolaba (created on staging) |
| Why | Nothing to hide, and the name itself says that it is a demonstration | Bright Future Academy also exists on zebron.org, so it is not used |
| New for the videos | The whole shop, with a store **Akwa Branch**, code `DLA002`, till `C1` | The whole organization |
| Applications | Zebron POS, Assets & Inventory | Assets & Inventory |
| Language of the organization | French | English for the English version, French for the French version |

**Decided by the owner on 25 December 2026: a new, clean shop, on staging only.** Douala Supermarket
stays as it is: its Marie is also a platform administrator, its logo is another company's brand, and its
history is full of tests ([ZEB-OPS-STR-001](ZEB-OPS-STR-001-zebron-in-action-readiness.md), section 3).

Search the web for both names before publishing. If a real business has the same name, change
the name, or keep the words "our demonstration shop" in the narration and on the screen.

## 2. People

| Person on screen | Role | State |
| --- | --- | --- |
| Marie Ngo Demo | Owner of the shop | Created, without the platform administrator role |
| Paul Ekwalla Demo | Manager of the shop | Created |
| Aïcha Bello Demo | Staff (cashier) of the shop | Created |
| Esther Fonkou Demo | Owner, Kolaba | Created, without the platform administrator role |
| Martin Abena Demo | Manager, Kolaba | Created |
| Lydie Tamba Demo | Staff (trainer), Kolaba, also on **Employees** | Created; on **Employees** |

Addresses end in `.test`, which can never receive mail. Passwords stay in the local file that
the demo script writes; never in a document, a video or a chat. The same three names exist at Douala Supermarket, with other addresses:
sign in with the addresses that end in `@supermarche-demo-akwa.test`. Kolaba's end in `@kolaba-training-centre.test`.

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

The stock above is what the file imports. On 26 December 2026 an invented delivery added 10 of each product except
the oil (rice 50, soft drink 58, sugar 50, milk 30, water 106, soap 34, spaghetti 90, baguette 90, tomatoes 40 kg).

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

**Entered and read back on 26 December 2026:** the 10 products linked, the oil's cost, carton and levels,
both suppliers, the approval rule, the low stock reminder, Marie's automatic rule and the dashboard.
The labels on equipment start with `SDA`. Paul has no personal limit.

**Usual cost of one**, invented and entered for every product (FCFA): oil 1,250; rice 2,800; soft drink 750;
sugar 700; milk 2,000; water 280; soap 1,400; spaghetti 340; baguette 120; tomatoes 550 a kilogram.

**The usual cost does not make the stock value.** Zebron uses it to prepare purchase requests. The stock value
uses the average cost at the location, which is set when a delivery is recorded with **Cost of one**. The
products came in through the till's import, without a cost. So one delivery, "Livraison de démonstration", was
recorded on 26 December 2026 with the costs above (**Stock → Receive stock**). It can never be deleted.

| Moment | Value of the stock |
| --- | --- |
| Now, without the oil (it has no delivery yet) | 419,180 FCFA (read on the page) |
| After the sale and the oil's delivery of video 2 | 453,630 FCFA (worked out, not seen yet) |

Until the oil's delivery, the **Stock** page also says that 1 item has no cost yet.

Store details for the receipt: address "Akwa, Douala (démonstration)", telephone and tax
numbers clearly invented, for example `+237 600 000 104` and `M000000000004X`.

## 4. Kolaba Training Centre

| What | Values |
| --- | --- |
| Look | Entered: color Blue, logo `demo-data/kolaba-logo.png` (letter K) |
| Tags | Entered: letters `KTC`, currency FCFA |
| Locations | Entered: Main office; Computer room; Storeroom |
| Equipment before filming | 3 laptops "Laptop 14 inch" (250,000 FCFA each, serial DEMO-0001 to 0003), 1 projector (180,000), 1 printer (120,000), 1 generator (450,000). Entered from `demo-data/kolaba-equipment.csv`; laptops KTC-LAP-0001 to 0003, all in stock |
| Registered on film | 1 laptop, serial DEMO-0004, 250,000 FCFA, Storeroom |
| Employees | Entered: Lydie Tamba Demo, trainer; Martin Abena Demo, office manager. Their addresses link them to their accounts |
| Banner | "Welcome Lydie! Team meeting today at 3 pm in the computer room." / « Bienvenue Lydie ! Réunion d'équipe aujourd'hui à 15 h en salle informatique. » |
| Problem | "The screen flickers when I move the laptop." / « L'écran clignote quand je déplace l'ordinateur. » |

Do not photograph a real laptop with its real serial number or a person's name on it.

## 5. Preparing and starting again

**Preparing** (about 45 minutes by hand)

1. The owner says yes to this list.
2. Check that no other session is testing on staging.
3. **Done on 25 December 2026.** See the plan, which writes nothing: `node scripts/seed-staging-demo.mjs --videos-shop`. Then create the
   shop and its three people by adding `--yes`. The script works on staging only and stops if the shop
   already exists. It writes the passwords to `scripts/.staging-demo-accounts.local.json` in the folder
   where it runs: keep that file.
4. **Done on 26 December 2026.** Sign in as the new Marie, create Akwa Branch and import the products. Then section 3. Open the
   till on **one device only**, in one Chrome profile.
5. **Created on 26 December 2026.** Kolaba, the same way, with `--videos-school`. Then section 4, signed in as Esther.
6. Rehearse once ([ZEB-OPS-SOP-003](ZEB-OPS-SOP-003-record-a-zebron-video.md), section 4).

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
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | The shop is filled on staging, with a usual cost for every product; one invented delivery gives the stock a value |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | Kolaba and its three people created on staging, with its look, locations, equipment and employees |
