---
id: ZEB-PLT-STR-005
title: "Shop orders and delivery (plan)"
application: Zebron platform, Zebron POS
type: Strategy
version: 0.5
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2027-01-01
last_reviewed: 2027-01-02
next_review:
classification: Internal
language: en
---

# Shop orders and delivery (plan)

**Status:** the owner accepted the nine recommendations in §10 on 1 January 2027 ("Accept all"). On 2 January 2027 the owner said "start building": parts A and B of step 1 (§8) are built on staging only, with an invented shop (technical design: ZEB-PLT-ARC-012). Everything else still waits for decision 9: two pilot shops that use the till and ask for it. Nothing is offered to real customers before the lawyer and the accountant have answered (§8). The owner asked on 1 January 2027 whether Zebron can support a delivery app like DoorDash, whether it can have its own address like the till, and for this plan with drawings.

**Drawings of the screens:** `preview/shop-orders-preview.html` (invented shop and people).

## 1. The goal

A customer orders from a shop near them on their phone. The shop prepares the order and brings it, or the customer picks it up. Everyone sees where the order stands, without telephone calls.

**It succeeds when** a pilot shop handles its real orders with it for a month, no order is lost, and the shop wants to keep it.

**It is not, at first,** a copy of DoorDash. DoorDash brings together shops, independent riders and customers, and takes the payment. That is a second business to run every day (§9).

## 2. What exists today

Read in the code of Zebron and the till on 1 January 2027. Nothing was tested for this plan.

| Subject | Today | What it means here |
| --- | --- | --- |
| Accounts, organizations, staff roles | Work | Customers and staff need no new account |
| Products, prices, photos, stock | In the till, for each shop, with French and English names | Used as they are, never typed twice. Only the shop's own people may read them, so customers need a public copy |
| Market | Puts buyer and seller in contact | No basket, order, payment or delivery |
| Recording a sale | Only by a till, with its own receipt numbers; cash, MTN and Orange | An order becomes a normal sale at the till. It is never a second kind of sale |
| Mobile Money | The cashier writes the reference; a manager checks it against the statement | Customers can pay the shop's own number. No payment service is connected to Zebron |
| Notifications, messages, reviews | Work on zebron.org | Used for the customer. The till itself shows no notifications |
| Places | Lists of towns; no map | Districts and landmarks first, no map |

## 3. The three steps

| Step | What | Who delivers | Payment | Starts when |
| --- | --- | --- | --- | --- |
| **1. Shop orders** | Order page, orders in the till, a page for the shop's delivery person | The shop's own staff, or pickup | To the shop, on delivery or pickup | Two pilot shops use the till well and ask for it |
| **2. Pay when ordering** | Mobile Money in the order | As step 1 | To the shop's own account, through a payment service | A provider agrees in writing (ZEB-PLT-STR-004) |
| **3. Independent riders** | Rider sign-up and checks, offering deliveries, live tracking, paying riders | Riders who are not shop staff | Shared between shop, rider and Zebron | Step 1 works in one town, and a separate decision with legal advice |

Each step is useful alone. Step 1 may be all that is ever needed.

## 4. Where it lives

| Part | Step 1 | Step 3 |
| --- | --- | --- |
| Customers find a shop and order | **zebron.org**, a page for each shop: visitors are there already, and Google can find it | The same |
| The shop handles orders | **Inside the till**, a new page **Online orders** | The same |
| The person who delivers | A page on zebron.org on their own phone, **My deliveries** | **Its own address and its own app**, like the till |

**Why not a separate address from the start?** The customer part needs zebron.org's visitors, and the shop part needs the till's products and sales. A separate app would only add a sign-in and a third thing to maintain. Independent riders are different: they work for many shops and need an app that follows their phone. A web page cannot do that reliably when the screen is off.

The order code is kept apart from the rest of Zebron from the first day, so that moving a part to its own address later does not mean starting again.

## 5. Step 1: how an order goes

| Status | Who does it | What the customer sees |
| --- | --- | --- |
| **Sent** | The customer | "The shop has your order" |
| **Accepted** or **Refused** | The shop, with a time, or a reason | "Ready at about 14:30", or why not |
| **Ready** | The shop, after packing | "Your order is ready" |
| **On the way** | The delivery person | Their first name, and a button to call the shop |
| **Delivered** or **Picked up** | The delivery person, or the shop | "Thank you", then a review |
| **Cancelled** | The customer until it is accepted; the shop until it is delivered | Who cancelled, and why |

1. **Ordering.** Products, quantities, delivery or pickup, district, a landmark ("blue gate behind the pharmacy"), telephone number, a note. The total with the delivery fee is shown before sending.
2. **An order nobody accepts** within 15 minutes of opening hours is cancelled by itself, and the customer is told. The shop chooses its opening hours and can pause orders with one button.
3. **A product is missing.** The shop changes the order and the customer must say yes before it goes on. The shop never replaces something without asking.
4. **Handing over.** The customer gives a 4-digit code shown on their phone. Without internet, the delivery person writes the code down and the page sends it later.
5. **The sale.** When the money is in, the cashier opens the order at the till and it becomes a normal sale with a normal receipt. Until then the products count as **set aside**, so that customers cannot order the last one twice.
6. **Not accepted at the door:** the order is cancelled with a reason. No sale was made, so there is nothing to refund, and the products are no longer set aside.
7. **No internet at the shop:** orders cannot arrive. The customer's page says that the shop has not answered yet, and rule 2 protects them.

**Finding a shop (asked for and accepted by the owner on 2 January 2027; drawings A and B).** Before the page of one shop, the customer sees the shops that serve their district, and can search for a shop or a product.

- Each shop shows its name, district, rating, whether it is open, the delivery fee and the smallest order for the customer's district, or **Pickup only**.
- A product search shows each shop that has the product available, with its price and delivery fee. Pressing it opens that shop.
- One basket is for one shop. Shops that are open come first. No shop can pay for a better place.
- Anyone may look; signing in is needed only to order.
- Until several shops take part, the list would look empty: with one or two pilot shops, their own link and QR code are enough. Build this page when about five shops in one town take orders.

**What the shop sets up:** orders on or off, opening hours, districts it delivers to with a fee in FCFA for each, smallest order, pickup on or off, which products are shown, who delivers.

## 6. Rules

- **Who may order:** signed-in people of 18 or more, with a telephone number.
- **Not sold this way at first:** alcohol, tobacco, medicines, and products sold by weight, because their price is known only after weighing.
- **The price** is the one on the page when the order is sent. The server calculates the total; the phone's figures are never trusted.
- **Misuse:** at most 3 open orders for each person. A shop can block a customer who never opens the door.
- **Who sees what:** the customer's name, number and landmark are seen only by that shop's managers, its cashiers and the person delivering that order. They are removed from the order 90 days after it ends; the sale keeps its figures.
- **The customer buys from the shop,** not from Zebron. Every order says so, with the shop's name and number.

## 7. How it works (for developers)

- **Public copy of the products:** a function writes the products a shop chose to one or a few compact documents for each shop, after changes and at most every few minutes. A customer then reads a few documents, not hundreds. The exact stock number is never shown, only available or not. The list of shops needs one compact document for each town; the search for a product across shops should run on the server, so that a phone does not download the products of every shop. Its cost is not measured yet.
- **Orders:** written only by functions, with an ID from the phone, so that sending twice makes one order. They are kept in the shop's data home with its other data, so export and deletion cover them.
- **The till** listens only to the open orders of its shop. It rings until somebody opens the new order.
- **The sale** keeps the order's ID. One order can become one sale only, also when two tills try.
- **Application access:** orders are switched on for each organization, and need the till.
- **Security rules:** functions do the checks, because the rules of zebron.org have little room left.
- **Costs** to measure on staging before release: reads for a visit, for an order, and for a till open all day.

## 8. What step 1 needs before and during the build

| Part | Content |
| --- | --- |
| A. Shop page | Settings, public copy of the products, page with basket, French and English |
| B. Orders | Functions, statuses, notifications, the customer's **My orders** |
| C. Till | **Online orders**, from order to sale, products set aside |
| D. Delivery | **My deliveries**, the 4-digit code, working without internet |
| E. Finish | Reviews, figures for the shop, articles, training guides, manuals |

They are built in this order, on staging, with an invented shop. C touches the till's sales, so it needs the most testing: two tills at once, internet lost in the middle, an order cancelled while it is being paid.

**Ask the pilot shops first:** How many orders come by telephone or WhatsApp each week? Who delivers today, how far, and for how much? What goes wrong most often? Would customers use a page instead of WhatsApp?

**Ask the lawyer and the accountant:** What must a shop show when it sells online? Is the delivery fee part of the sale, with VAT? How long must an order be kept?

## 9. Risks

| Risk | What we do |
| --- | --- |
| Customers stay with WhatsApp, which they know | Each shop gets a link and a QR code to share on WhatsApp. If few use it after a month, stop |
| Stock in the till is wrong, and people order what is not there | The shop may refuse or change an order; offered only to shops that count their stock |
| False orders | Signed in, a telephone number, a limit, and blocking |
| The delivery person carries cash | The shop decides its largest order paid in cash |
| Step 3 costs more than it earns | It is not started without the figures of step 1. It needs people for late orders, accidents and complaints, every day |

## 10. Decisions of the owner (1 to 9 accepted as recommended on 1 January 2027, 10 on 2 January 2027)

| # | Question | Recommendation |
| --- | --- | --- |
| 1 | Start with shops that deliver their own orders, not independent riders? | Yes |
| 2 | Customers on zebron.org, shops inside the till, and a separate address only for independent riders? | Yes |
| 3 | In step 1, is the shop paid directly, and never through Zebron? | Yes |
| 4 | Must customers be signed in to order? | Yes, it prevents most false orders |
| 5 | Pickup from the first day, next to delivery? | Yes, it is the easiest start |
| 6 | Leave out alcohol, tobacco, medicines and products by weight at first? | Yes |
| 7 | Remove the customer's details from an order after 90 days? | Yes, unless the lawyer says otherwise |
| 8 | What does it cost the shop? | Nothing during the pilot; decide the price after it, as an add-on and not a share of each sale |
| 9 | When to build? | After two pilot shops use the till and say they want it. **Changed by the owner on 2 January 2027 ("start building") for parts A and B only,** on staging, with an invented shop. C, D, E and zebron.org still wait |
| 10 | Keep a page to find shops and search products (§5, drawings A and B)? Accepted on 2 January 2027 | Yes, built when about five shops in one town take orders |

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2027-01-01 | Zebron platform team (written with Claude) | First version, with drawings of the screens. Nine decisions for the owner |
| 0.2 | 2027-01-01 | Zebron platform team (written with Claude) | The owner accepted the nine recommendations ("Accept all"). Nothing is built |
| 0.3 | 2027-01-02 | Zebron platform team (written with Claude) | Proposal added in §5 and §7: finding a shop, and searching shops and products, with drawings A and B. Nothing is built |
| 0.4 | 2027-01-02 | Zebron platform team (written with Claude) | The owner accepted the page to find a shop ("Yes, keep it"): decision 10. Nothing is built |
| 0.5 | 2027-01-02 | Zebron platform team (written with Claude) | The owner's word "start building" changes decision 9 for parts A and B, on staging only with an invented shop. Technical design: ZEB-PLT-ARC-012 |
