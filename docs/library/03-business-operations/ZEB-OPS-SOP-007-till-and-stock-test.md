---
id: ZEB-OPS-SOP-007
title: "Test the till and the stock together (half a day)"
application: Zebron POS
type: Standard operating procedure
version: 0.1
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

# Test the till and the stock together

You sell, lose the internet, refund, receive goods and count, on real devices. You follow **one product**. After each step the stock must be exactly the number written here.

Everything happens in your organization's **demo** on zebron.org: an invented shop, apart from every real shop. Time: about half a day, two people, **all on the same day**.

## 1. What you need

- [ ] **Device A** and **Device B**: two tablets or computers with Chrome. These are the tills.
- [ ] **A phone** with its own internet. It shows the stock, and becomes a till at the end.
- [ ] The receipt printer with paper, and a barcode scanner if you have one.
- [ ] **You**: owner or administrator. **A helper**: an account with the **Staff** role in your organization.
- [ ] This page on paper, and a pen.

## 2. Prepare (30 minutes)

| # | Do this | You must see | OK |
| --- | --- | --- | --- |
| 1 | On zebron.org, in your own organization: **Administration → Demo**. Press **Switch on**, or **Start again** if it is already on. **Start again deletes what was done in the demo** | "Your demo is on." | ☐ |
| 2 | Tick **Staff may use the demo too** | The tick stays | ☐ |
| 3 | On the phone, open the demo: **Assets and inventory → Stock → Spaghetti 500 g** | **Town shop: 80** | ☐ |
| 4 | On Device A, open the demo: **Zebron POS → Open Zebron POS**. Sign in as yourself. Install it with Chrome's menu (**⋮ → Install**) | A yellow band: "Demo: nothing here is real…" | ☐ |
| 5 | On Device A: **⋮ → Tills → Use this device as a till**. Choose **A new till…**, name it **T1**, device name **Device A**, press **Approve this device** | "This device can sell" | ☐ |
| 6 | Do steps 4 and 5 on Device B, with the names **T2** and **Device B** | "This device can sell" | ☐ |
| 7 | On Device A: **⋮ → Tills → Switch the check on** | "On: only approved devices sell in this store." | ☐ |
| 8 | On Device B: **Sign out**. Your helper signs in | The till opens with the helper's name | ☐ |
| 9 | On Device B, the helper opens **⋮** | **No** Products, Journal, Mobile money, Close the day or Tills | ☐ |

> Use the new tills T1 and T2, never C1. C1 already has invented sales of today, and your cash would not match.

## 3. Sell, and follow the stock (1 hour 30)

The product is always **Spaghetti 500 g**, at **450 FCFA**. Type "spag" at the till to find it. Read the stock on the phone. If it does not change within a minute, reload the page.

| # | Where | Do this | You must see | Stock | OK |
| --- | --- | --- | --- | --- | --- |
| 10 | A | Sell **3** for **Cash**. Amount received 2000 | Change 650. The receipt says DEMO | **77** | ☐ |
| 11 | B | Sell **2** with **MTN MoMo**, reference **TEST123** | Total 900. **Online · synced** | **75** | ☐ |
| 12 | A and B | Switch the internet **off** on both (airplane mode). **Nobody signs out** | **Offline** on both | 75 | ☐ |
| 13 | A | Sell **4** for cash | Total 1800. One sale to sync | 75 | ☐ |
| 14 | B | Sell **5** for cash | Total 2250. One sale to sync | 75 | ☐ |
| 15 | A | **Turn the device off and on again**, still without internet. Open the till | It opens, still signed in, one sale to sync | 75 | ☐ |
| 16 | A | Sell **1** for cash | Total 450. Two sales to sync | 75 | ☐ |
| 17 | A and B | Switch the internet **on**. Wait one minute | **Online · synced** on both | **65** | ☐ |
| 18 | A | **⋮ → Journal**, press **Refresh** | T1 has 3 sales and T2 has 2, each **once** | 65 | ☐ |
| 19 | A | In the journal, find the sale of step 10. **Refund…**, **1** piece, keep **Can be sold again**, **Cash**, a reason, **Refund** | Refund 450 | **66** | ☐ |
| 20 | A | The same sale again: **1** piece, but **untick Can be sold again** | Refund 450. The stock does **not** move | **66** | ☐ |
| 21 | Phone | **Stock → ⋮ → Receive stock**, Town shop: **24** Spaghetti | Saved | **90** | ☐ |
| 22 | Phone | **Stock → ⋮ → Damaged or expired**, Town shop: **2** Spaghetti | Saved | **88** | ☐ |

## 4. Count while the shop sells (45 minutes)

Here we pretend that one packet has disappeared. Zebron must find exactly one missing, although a sale is still waiting on a till.

| # | Where | Do this | You must see | Stock | OK |
| --- | --- | --- | --- | --- | --- |
| 23 | Phone | **Counts → ⋮ → New count**: Town shop, **Part of the stock**, **Groceries**. Open it | The list of groceries | 88 | ☐ |
| 24 | B | Internet **off**. Sell **2** for cash | Total 900. One sale to sync | 88 | ☐ |
| 25 | Phone | **Wait two minutes**. Count Spaghetti: type **85** and save. Count nothing else. **Finish counting** | The count is finished | 88 | ☐ |
| 26 | A | **Wait two minutes**. Sell **1** for cash | Total 450 | **87** | ☐ |
| 27 | B | Internet **on**. Wait for **Online · synced** | The sale is sent | **85** | ☐ |
| 28 | Phone | In the count: **⋮ → Work it out again** | Spaghetti: **Counted 85, expected 86** | 85 | ☐ |
| 29 | Phone | **Approve and correct the stock** | Approved | **84** | ☐ |

**Why 84?** 80 at the start, 18 sold, 1 back on the shelf, 24 received, 2 damaged, 1 missing: 80 − 18 + 1 + 24 − 2 − 1 = **84**.

## 5. The money (30 minutes)

| # | Where | Do this | You must see | OK |
| --- | --- | --- | --- | --- |
| 30 | A | **⋮ → Mobile money**, today: find **TEST123**, press **Verified** | 900 FCFA, verified | ☐ |
| 31 | A | **⋮ → Close the day**. **Opening float** 20000. **Cash counted in the drawer** **23150** | **The cash is right** | ☐ |
| 32 | A | Close the day and confirm | The Z report of T1: 4 sales, **4050**, refunds 900 | ☐ |
| 33 | B | The helper signs out and you sign in. **⋮ → Close the day**. Float 10000, counted **12650** | **Cash missing**, 500 | ☐ |
| 34 | B | Write a note, close and confirm | The Z report of T2: 3 sales, **4050** | ☐ |

Cash of T1: 20000 + 4050 in cash sales − 900 refunded = 23150. Cash of T2: 10000 + 3150 in cash sales = 13150, so 12650 is 500 short.

## 6. A till that moves to another device (30 minutes)

| # | Where | Do this | You must see | Stock | OK |
| --- | --- | --- | --- | --- | --- |
| 35 | Phone | Open the demo till and sign in as yourself | **This device is not a till yet** (ZPOS-DEV-002) | 84 | ☐ |
| 36 | B | Internet **off**. Sell **1** for cash. Leave the device on | One sale to sync | 84 | ☐ |
| 37 | Phone | Choose till **T2**, tick **Move this till**, device name **Phone**, **Approve this device** | "This device can sell" | 84 | ☐ |
| 38 | B | Internet **on** | **This till is on another device now** (ZPOS-DEV-003) | **83** | ☐ |
| 39 | A | **⋮ → Tills → Late sales to review**: find the sale, **Accept** | It was there **once**, 450 FCFA | 83 | ☐ |

The sale of step 36 comes after the close. It is not on the Z report of T2: that is right.

## 7. Printer, scanner and help (30 minutes)

| # | Where | Do this | You must see | OK |
| --- | --- | --- | --- | --- |
| 40 | A | Printer on the **network**: **⋮ → Settings → This till**, set it up (ZEB-POS-UM-001 §15), **Print a test receipt** | "Test receipt printed." and a readable paper | ☐ |
| 41 | A | Or printer on a **USB cable**: **Reprint last receipt** | Chrome's print window opens, and the paper is readable | ☐ |
| 42 | A | Take the paper out or switch the printer off. Sell 1 **Fine salt 500 g** | The sale is saved even without paper | ☐ |
| 43 | A | Put the printer back. **Reprint last receipt** | The receipt of the salt | ☐ |
| 44 | A | Scan a product that is not in the demo | "Unknown barcode: …" with a beep | ☐ |
| 45 | A | **⋮ → Report a problem → Printer**. Write "Test, no action needed". Send it to **your own organization** | "Sent. Ticket …" | ☐ |

Do 40 or 41, whichever fits your printer. On the network, the cash drawer opens too if you ticked it.

## 8. Is it good?

**Passed** when every stock number and every cash amount was exact, each sale was there once, and the till opened without internet after the restart. The till and the stock may then go to a first pilot shop, once the other points of ZEB-OPS-SOP-006 are done.

**Stop, touch nothing more and take a photo of the screen** if:

- a stock number is different, even by 1;
- a sale is missing or is there twice;
- a sale is shown in red: "Refused by the server";
- the till does not open without internet.

Do not choose **Start again** then: it would delete what we need to find the cause.

| Situation | What to do |
| --- | --- |
| You typed a wrong quantity | Write it down, carry on, and add the same difference to every later number |
| Somebody signed out without internet | Switch the internet on and sign in again. The sales are still on the device |
| The demo till says "There is no demo for you here" | Check step 2, wait a minute and reload |
| It is almost midnight | Stop, and start again another day: the cash is counted per day |

## 9. What to send back

- The numbers of the steps that were not OK, with what you saw, and a photo.
- The devices used (brand, Android or Windows) and how the printer was connected.
- "All good" if everything was OK.

If everything was OK, choose **Start again** in **Administration → Demo**, and the demo is clean. The result goes into the list of open checks (ZEB-OPS-STR-003: C12 and C40, part of C35).

**Not covered by this test:** the real till's own web address, a whole day with real customers, goods sold by the kilogram, and transfers between two places.

## Related documents

- ZEB-POS-UM-001, cashier and manager manual
- ZEB-INV-UM-001, Assets and Inventory manual
- ZEB-OPS-SOP-006, choose and start the first pilot shop
- ZEB-OPS-STR-003, list of open checks

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2027-01-02 | Zebron platform team (written with Claude) | First draft, asked for by the owner. Numbers worked out from the demo's examples; nobody has run the test yet |
