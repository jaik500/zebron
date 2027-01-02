---
id: ZEB-PLT-ARC-012
title: "Shop orders: settings, shop page and orders (parts A and B)"
application: Zebron platform, Zebron POS
type: Architecture
version: 0.2
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2027-01-02
last_reviewed: 2027-01-02
next_review:
classification: Internal
language: en
---

# Shop orders: settings, shop page and orders (parts A and B)

The plan, its rules and the owner's decisions are in ZEB-PLT-STR-005. This document says how parts A and B work. **Staging only:** every function refuses on zebron.org, and its pages do not exist there.

## 1. Where things are

| Part | Place |
| --- | --- |
| Rules without a database (hours, statuses, totals, checks) | `functions/src/shop-orders/shop-core.ts` |
| One callable for everything, `shopAction` | `functions/src/shop-orders/shop-action.ts`, with `shop-store.ts`, `shop-setup.ts` and `shop-orders.ts` |
| Every 5 minutes, `shopOrdersTick` | `functions/src/shop-orders/shop-action.ts` |
| The public page's data, `GET /api/shop/<address>` | `src/server/shop.ts` |
| Pages | `src/app/features/shop-orders` |

Nothing else in Zebron imports this code, except the routes, the function list, account deletion and data deletion. The till's repository is unchanged.

## 2. Data

In the till's database `zebron-pos`. Its security rules name none of these, so **no browser reads or writes them**: the functions do it all. No Firestore rule was added to either database.

| Document | Content |
| --- | --- |
| `tenants/{org}.shopOrders` | `true`: a Zebron administrator switched orders on. Missing: off |
| `tenants/{org}/stores/{store}/online/page` | The manager's settings, and the public copy of the products as one compact text |
| `tenants/{org}/stores/{store}/online/state` | The last order number, quantities set aside, blocked customers |
| `tenants/{org}/stores/{store}/shopOrders/{order}` | One order. Its ID comes from the phone |
| `shopPages/{address}` | Which organization and store an address belongs to |
| `shopCustomers/{uid}` | A customer's own orders in short (the newest 30), and when they said they are 18 or older |
| `shopTimers/{order}` | The next thing to do with an order by itself, and when |

Pictures: a copy of each shown product's picture in Storage `shopPictures/{org}/{file}`, which everybody may open. The originals stay closed.

Settings and orders are inside the store, so the export and the deletion of the till's data take them too. An organization with a database of its own cannot use orders yet: one order changes the shop's and the customer's documents together, which needs one database.

## 3. The public copy of the products

- Made when the manager saves, and again when somebody opens the page and the copy is over 5 minutes old. No visitor, no cost. Nothing runs when the till sells.
- After the first copy only products changed since the last one are read (`updatedAt`); everything once a day.
- It holds the names, price, picture and **available or not**. Never the stock number. At most 300 products.
- Left out by the function: products by weight, inactive ones, without a price. Alcohol, tobacco and medicines: refused when the name contains a known word, and the manager confirms the rest when saving.

## 4. An order

`sent` → `accepted` → `ready` → `picked_up`, or `ready` → `on_the_way` → `delivered`; `refused` from `sent`; `cancelled` by the customer from `sent`, by the shop until the end, by itself without an answer.

One transaction for sending: it checks that the shop is open, the customer is not blocked and has fewer than 3 open orders, counts the total from the products at the till and compares it with the one the customer saw. **A different total makes no order:** the customer sees the new prices and decides. The same ID again returns the order that exists.

**Set aside:** `online/state` is read and written by every order of the shop, so two people who order the last one are taken one after the other and the second is refused. The quantity is free again when the order ends. Until part C, the cashier rings up the sale at the till when handing over; between the two moments the page may show the product as available.

**Timers:** 15 minutes of *opening hours* without an answer, cancelled; 7 days after acceptance without an end, cancelled (or the order would stay open, with its details, for ever); 90 days after the end, the customer's name, number, district, landmark, note and account are removed from the order, and the order from the customer's list. The function runs every 5 minutes and costs one read when there is nothing to do.

**Notifications:** under the bell and on the phone (category `orders`), to the shop's managers for a new or cancelled order and to the customer at each step. An open page has no listener of its own: the bell's listener, which every page already has, tells it to read the order again.

## 5. Who may do what

| Who | What |
| --- | --- |
| Anyone | See a shop's page |
| Signed in, 18 or older (they say so once; a birth date Zebron already has under 18 is refused), with a telephone number | Order, follow and cancel their own orders |
| Managers, administrators and owners, within the organization's limits for Zebron POS | Settings, pause, orders, block |
| Zebron administrators | Switch orders on or off for an organization. They do not see its orders |

Demo organizations cannot use orders. Cashiers and delivery people answer orders in parts C and D.

**Until part C** a manager accepts, refuses and advances orders on the page **Online orders** in Zebron (`/partner/org/<org>/shop-orders`). Parts C and D will call the same operation, `answer`.

## 6. Expected reads and writes

| Action | Reads | Writes | Function runs |
| --- | --- | --- | --- |
| A visit, copy under 5 minutes old | 0 to 3, kept one minute for all visitors | 0 | 0 |
| A visit, older copy | 4, plus the products changed since | 1 | 1 |
| Sending an order of 3 products | 10, plus the managers and their devices | 4, plus 1 for each manager | 1 |
| Each step by the shop | 8, plus the customer's devices | 3 or 4, plus 1 | 1 |
| Opening or refreshing an order | 2 | 0 | 1 |
| **My orders** | 1 | 0 | 1 |
| Every 5 minutes, nothing due | 1 | 0 | 1 |

## 7. Measured on staging

Checked on 2 January 2027 with the invented shop Kolaba Market (13 products), by `scripts/staging-shop-orders-test.mjs`.

| Action | Reads | Writes | Time from the United States |
| --- | --- | --- | --- |
| Open the shop's page | 3, at most once a minute for each web server, however many visitors | 0 | |
| The same, when the copy is older than its time: the function makes a new one | 5 in the function, and the products changed since (1 when none) | 1 | |
| Send an order of 3 products | 8 (5 and one for each product) | 4 | 974 ms |
| Accept | 4 | 3 | 964 ms |
| Ready, or On the way | 4 | 2 | 797 ms |
| Delivered, picked up, refused or cancelled | 4 (3 when the customer cancels, and 1 to find the order) | 4 | 774 ms |
| Customer opens an order | 2 | 0 | 954 ms |
| My orders, whatever their number | 1 | 0 | 419 ms |
| The shop opens its list | 1, and one for each order to handle | 0 | 377 ms |
| The timer, every 5 minutes, for all shops together | 1 when nothing is due, otherwise 4 for each order it cancels | 4 for each | |

A whole delivery costs about 24 reads and 15 writes in `zebron-pos`, before anybody looks at a page again. Sending and answering also read the person, the shop's managers and their notification choices, and write the notifications, in the main database: not in this table.

The numbers are counted in the code. Cloud Monitoring confirmed the one for Accept (4 and 3); in the other minutes other tests were using the same database, so their counts say nothing about one action. The times are one call each, not an average, and not from Cameroon.

An order without an answer was cancelled 66 seconds after its 15 minutes: the timer runs every 5 minutes, so up to 5 minutes late is normal.

## 8. Not built

**Online orders** in the till and the sale made from an order (C); **My deliveries** and work without internet (D); changing an order with the customer's yes (with C: until then the shop refuses and says which product is missing); reviews and figures (E); the page to find shops; payment when ordering.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2027-01-02 | Zebron platform team (written with Claude) | First version, for building parts A and B on staging |
| 0.2 | 2027-01-02 | Zebron platform team (written with Claude) | Section 7: what each action costs, measured on staging |
