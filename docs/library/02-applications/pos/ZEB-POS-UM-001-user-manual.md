---
id: ZEB-POS-UM-001
title: "Zebron POS: Cashier and manager manual"
application: Zebron POS
type: User manual
version: 1.22
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2026-12-31
created: 2026-12-05
last_reviewed: 2027-01-02
next_review: 2027-06-05
classification: Public
language: en
---

# Zebron POS: Cashier and manager manual

## 1. Who this manual is for

- **Cashiers**: people with the **Staff** role and **Can use the till** in your organization on Zebron.
  You sell, take payments and print receipts.
- **Managers**: people with the **Manager**, **Administrator** or **Owner**
  role. You also set up the store, products and tills, check mobile money and
  close the day.

People with the **Member** role cannot use the POS.

The French version of this manual is `ZEB-POS-UM-001-user-manual.fr.md`.

## 2. What you can do

Cashiers:

- Sign in and open the till
- Sell: scan, search, weigh, change quantities, remove lines
- Look for a product by its picture, name or code
- Take cash, MTN MoMo, Orange Money or a split payment
- Print and reprint receipts
- Keep selling without internet

Managers, also:

- Create the store and fill in its details
- Add and import products, with names in French and English and pictures
- Approve the device of each till, name it and set up the printer
- Check mobile money payments
- Read the journal
- Compare the sales with earlier periods (being tested)
- Close the day (cash count and Z report)

## 3. Before you start

- **A Zebron account** (email and password) with the right role in your
  organization. An owner or administrator sets roles in Zebron:
  **organization → Settings**.
- **Zebron POS switched on** for your organization. The owner requests it in
  Zebron (**Contract & Billing → Applications → Zebron POS → Request**) and
  Zebron approves it.
- **Can use the till**, for people with the Staff role: a manager
  ticks it on their line in Zebron (**Administration → Staff & Access
  Management**). Managers, administrators and owners always have it.
- **An approved device**: each till is one device that a manager
  approved (chapter 10).
- **A computer or tablet with Chrome** at the till. A barcode scanner and an
  Epson TM-T20IV receipt printer are recommended, but not required.
- **Internet each time someone signs in.** Once signed in, a cashier can keep
  selling without internet.

> Have an accountant confirm the VAT rate, which products are exempt and what
> your receipts must show before you sell to customers.

## 4. Opening Zebron POS

1. In Zebron, open your organization's **Zebron POS** page and click
   **Open Zebron POS**. Or go straight to **https://zebron-pos-app.web.app**.
2. Sign in with your **Zebron email and password**, then click **Sign in**.
3. Choose your **organization** (if you belong to several), then your
   **store**.
4. The first time on a till computer, open Chrome's menu (**⋮**) and choose
   **Install**. Zebron POS then opens like an app, full screen, and works
   offline.

![The sign-in page](/images/guide/pos/sign-in.en.png)

![Choosing the organization and the store](/images/guide/pos/choose-store.en.png)

**You should see:** the till, with the scan field ready. The top bar shows the
store, the page, the connection, the language, the till name, your name,
**Sign out** and **⋮**. On a phone, **Sign out** is in the **⋮** menu. On a
phone or small tablet, the till name and your name are under the page's name,
and the store is in the **⋮** menu.

> **Check the name before you sell.** Every sale is recorded under the person
> signed in. If it is not your name, sign out and sign in as yourself.

The till remembers its store: the next person only signs in.

> **If something goes wrong:**
>
> - "Zebron POS is not switched on for this organization." The owner must
>   request Zebron POS in Zebron (Contract & Billing).
> - "Your Zebron account has no organization where you can use Zebron POS."
>   Ask your manager for the **Staff** or **Manager** role in Zebron.
> - "Your Zebron roles are not on this sign-in yet." Open Zebron once, then
>   sign out of the POS and sign in again.
> - After a change of cashier, the till shows an old price or stock. Close the
>   till and open it again once: an old version is still open. The version of
>   23 December 2026 and later ones do not need it.
> - "You may not use the till" (ZPOS-DEV-001). Ask a manager to tick **Can use
>   the till** for you in Zebron.
> - "This device is not a till yet" (ZPOS-DEV-002). Call a manager, who signs in
>   on this device and approves it (chapter 10).
> - "This till is on another device now" (ZPOS-DEV-003) or "This device is
>   blocked" (ZPOS-DEV-004). Sell on the other device. Leave this one on, with
>   internet, until its last sales are sent.
> - "The till is open in another window" (ZPOS-DEV-005). Go back to the other
>   window, or click **Use the till here**.
> - "No store yet. Ask a manager to open Zebron POS and create one." A
>   manager must create the store first (chapter 10).

### Accounts for cashiers

- **One person, one account.** Each sale is recorded under the person signed in.
  Never share a password or write it at the till.
- A manager invites each cashier in Zebron (**Administration → Staff & Access
  Management → Invite member**) with the **Staff** role and **Can use the till**
  ticked. The cashier chooses their own password.
- Staff who do not sell, such as customer service, do not get **Can use the
  till**. A new person does not have it until a manager ticks it. Untick it to
  stop someone from selling without removing them.
- **At the end of a shift**, click **Sign out** (on a phone: **⋮**, then
  **Sign out**); the next person signs in.
  **If the internet is down, do not sign out:** nobody could sign in again until
  it is back.
- On a till that several people use, do not let Chrome save passwords.
- **When a cashier leaves**, a manager signs them out of the till and chooses
  **Deactivate** in **Administration** the same day.

> On your real till every sale is real. Practise with a manager, who then refunds
> the sale, or in the demo till (below).

### Practising in the demo till

Your organization's demo (Zebron, **Administration → Demo**) has a till of its own,
with an invented shop, prices and 30 days of sales. Nothing in it is real, and it
never changes your shop.

1. In Zebron, open the organization with **(Demo)** in its name, then
   **Zebron POS → Open Zebron POS**.
2. Sign in once more: the demo till has **its own web address**. The invented shop
   opens by itself.
3. Look for the yellow band: **Demo: nothing here is real. Do not sell to customers
   here.** The top bar is brown. Your real till has no band.

![A sale in the demo till, under the yellow band](/images/guide/demo/till-sale.en.png)

- Receipts and reports say **DEMO** and carry no tax number.
- You can use a tablet of your real shop. The demo takes no till name and no receipt
  number from it. Close the demo **before you serve a customer**.
- It works without internet as the real till does. Demo sales never reach your shop,
  and your shop's sales never reach the demo.
- When an administrator chooses **Start again** or **Switch off**, each tablet removes
  what it kept of the demo as soon as it is online, including demo sales not sent yet.
- Staff can open it only when **Staff may use the demo too** is ticked.

> **If something goes wrong:**
>
> - "This address is for demos only. Your real till has its own address
>   (ZPOS-DEM-001)." Use the button under the message.
> - "There is no demo for you here. …  (ZPOS-DEM-002)." The demo is switched off, or
>   staff may not use it. Ask an administrator.
> - "The demo is being prepared. … (ZPOS-DEM-003)." Wait a minute, then reload.

### If your organization limited the till

Owners and administrators can keep the till
for some roles (Zebron, **Administration → Application access**). Then:

- "Your organization’s administrators have limited Zebron POS to other roles. Ask an administrator if you need it.": your role may not open the till here.
- A manager may see only the till, without Products, Journal, Performance, Mobile money and
  Close the day.

Sales you already made are still sent.

## 5. Moving between pages

Click **⋮** at the far right of the top bar. Cashiers see **Till**,
**Find an item** and **Settings**. Managers also see **Products**, **Journal**, **Performance**, **Mobile money**,
**Close the day** and **Tills**. Everyone sees **Report a problem** (§17).

![The top bar and the menu of a manager](/images/guide/pos/menu.en.png)

On a phone or small tablet, this menu also shows the store, the till name and
your name, and **Change store**. On a phone, its last line is **Sign out**.

![The same menu on a phone, with Sign out](/images/guide/pos/menu-phone.en.png)

To switch language, click **EN** or **FR** in the top bar. Each till
remembers its language.

## 6. Selling

1. **Scan** the product's barcode. The scanner types the code and adds the
   product.
   - No scanner? Type the **PLU** (short product code) and press **Enter**.
   - Or type at least two letters of the **name** and pick it from the list.
   - Or tap a product under **Quick keys**.
2. Scanning the same product again adds **1** to its quantity.
3. **Products sold by the kg** ask for the **Weight (kg)**: type it and click
   **Add**.
4. To change a line: **−** and **+** change the quantity; tap the quantity to
   type a new one; **×** removes the line.
5. Check the **Total**. Above it you see the exempt items, the taxable items
   and the VAT included.

![A sale with four products, on a phone](/images/guide/pos/sale.en.png)

![A product sold by the kg asks for its weight](/images/guide/pos/weight.en.png)

**You should see:** each line with its quantity, its total and a tax letter:
**T** (VAT included) or **E** (exempt basic foodstuff). A wide screen also shows
the price of one.

> **If something goes wrong:** "Unknown barcode: …" with a beep means the
> product is not in the store's products. Search it by name, or ask a manager
> to add it.

**Pictures.** When the shop has added pictures, the till shows them beside the
products in the search list, on the quick keys, and next to the last scan.
Compare the picture with what the customer holds. A product without a picture
sells just the same, and a sale never waits for a picture.

![Typing “sa”: the products found, with their pictures](/images/guide/pos/search.en.png)

**Names.** The till shows each product's name in the till's language (**EN** or
**FR**), or its only name when it has one. You can search with either name, with
or without accents.

**You do not know the product?** Open **⋮ → Find an item**: every product of the
store, with its picture and price. Type part of a name, or a code, or scan it.
Tap a product to see it larger, with its price, barcode and PLU. **Back to the
till** returns to your sale, which is kept.

![Find an item: every product of the store, with its picture and price](/images/guide/pos/find-item.en.png)

To stop a sale, click **Cancel sale** and confirm. Cancelled sales and removed
lines are recorded in the manager's **Journal**.

### An order from your online page (being tested)

Some shops receive orders on their page in Zebron. The till does not show them yet. When
the manager hands an order over, **sell it at the till like any other sale**: the same
products, and the payment the customer makes. Add the delivery fee only if your manager
tells you how. Without this sale, stock and money of the day are wrong. How managers
answer orders is in ZEB-PLT-UM-001 §5.

## 7. Taking payment

Click **Cash**, **MTN MoMo**, **Orange Money** or **Split payment**.

![The total and the payment buttons](/images/guide/pos/pay-buttons.en.png)

**Cash**

1. Type the **Amount received**, or tap a bill button.
2. The **Change due** is shown.
3. Click **Complete sale**, then give the change.

![6 550 F to pay, 10 000 F received: 3 450 F to give back](/images/guide/pos/cash.en.png)

**MTN MoMo or Orange Money**

1. The customer pays from their phone.
2. Type the **Transaction reference (from the SMS)** the customer receives.
3. Click **Complete sale**.

![A mobile money payment, with the reference from the SMS](/images/guide/pos/mobile-money.en.png)

**Split payment** (part cash, part mobile money)

1. Choose the first method, type its **Amount** (and reference for mobile
   money), then click **Add payment**.
2. Repeat until nothing remains to be paid. The sale then completes by itself.

![3 000 F already paid in cash, the rest with Orange Money](/images/guide/pos/split.en.png)

**You should see:** "Sale completed. Change: …" (or "Sale completed."). The
receipt prints, and for cash the drawer opens.

> **If something goes wrong:**
>
> - "Not enough: … still to pay." The amount received is less than the
>   total.
> - "Enter the transaction reference." Mobile money needs the reference from
>   the SMS.

> Mobile money is **recorded** at the till, not confirmed by MTN or Orange.
> Only complete the sale once the customer shows the confirmation SMS. A
> manager checks each payment against the operator's statement (chapter 12).

## 8. Receipts

Each receipt has a number such as **DLA001-C1-000042**: the store code, the
till name and the till's own count. After a till moved to another device, letters
follow its name (**DLA001-C1B-000001**), so no number is ever used twice. Receipts printed on the Epson
printer also have a barcode of that number.

![A receipt, with its number, the name of the cashier, the total and the change](/images/guide/pos/receipt.en.png)

Product names are in the store's receipt language (**Settings**), or the only name
a product has. A past sale keeps the name it was sold under.

- **Reprint last receipt** prints the last sale again. Reprints are recorded
  in the journal.
- Without the Epson printer set up, the browser's print dialog opens instead.

> **If something goes wrong:** "Printing failed: …". Check that the printer is
> on, has paper and is connected, then click **Reprint last receipt**. The sale
> is saved even if the receipt did not print.

## 9. Working without internet

You can keep selling when the internet stops. The top bar shows:

| Top bar | Meaning |
| --- | --- |
| **Online · synced** | Every sale is on the server |
| **Online · syncing …** | Sales are being sent |
| **Offline · … sales to sync** | No internet; the sales are kept on this till |

On a phone, the words are shorter: **Online**, **Online · 2** (two sales being
sent), **Offline · 2** (two sales kept on this till), or the number of refused
sales.

Every sale is first saved on the till itself, then sent automatically when the
internet returns, even after closing the browser or restarting the computer.
A sale is never counted twice.

**After 3 days** with sales that are not sent, a yellow line asks you to connect the
till to the internet. You can go on selling.

With internet, the till sends waiting sales by itself. If Zebron does not answer just
after a restart, the till tries again after 10 seconds, then less often.

Click the count in the top bar to open **Unsent sales**:

- **Check and send now** sends again any sale the server does not have.
- **Export** saves a file of the unsent sales. Keep it as a last resort.

![Two sales made without internet, waiting to be sent](/images/guide/pos/unsent-sales.en.png)

> **If something goes wrong:** a sale shown in red, "Refused by the server:
> …". Ask the manager to sign in on this till and click **Check and send now**.
> If it still fails, click **Export**, keep the file and contact Zebron
> support. Do not clear the browser's data on a till with unsent sales.

**Pictures without internet:** each till downloads a picture once and keeps it.
Pictures already on the till still show; a new one appears when the internet is
back.

## 10. Setting up the store (managers)

**Create the store** (once)

1. Sign in, choose the organization, type a **New store name** and click
   **Create store**.

**Store details**: **⋮ → Settings**

1. Fill in the **Store name**, **Store code** (it starts every receipt number,
   for example `DLA001`), **Address**, **Phone**, **NIU (taxpayer number)**,
   **RCCM**, **VAT rate (%)**, **Receipt footer** and **Receipt language**.
2. Click **Save**.

![The first store details. The receipt footer, VAT rate and receipt language are further down](/images/guide/pos/store-settings.en.png)

**Each till**: approve its device, on the device itself, with
internet

1. Sign in as a manager. The page **Use this device as a till** opens, or open
   **⋮ → Tills → Use this device as a till**.
2. Choose the **Till**, or **A new till…** and give it a short name such as `C2`.
   The name is part of every receipt number.
3. Type the **Name of this device**, for example "Front counter".
4. Click **Approve this device**, then sign out. Cashiers sign in as usual.

One till is one device, and one browser on it. A phone or another computer cannot
open the till, even with a cashier's password.

**Replacing a broken till**

1. On the new device, sign in as a manager and choose the same **Till**.
2. Tick **Move this till**, name the device and click **Approve this device**. Sell.
3. Receipts go on with new letters (`C1`, then `C1B`) and start again at 1. Tell
   your accountant.
4. If the old device still works, leave it on with internet until its last sales
   are sent. They arrive once, marked for review.

![Till C1 is on another device: tick Move this till, then approve](/images/guide/pos/till-move.en.png)

The old device then says "This till is on another device now" and no longer sells:

![The replaced till no longer sells](/images/guide/pos/till-replaced.en.png)

**⋮ → Tills** shows each till with its device, who approved it, when it was last
here and what it still had to send.

- **Block** stops a device, for example a lost one. Without internet it does not
  know yet, and stops when it is online again.
- **Late sales to review**: sales sent late from a stopped device, or by someone who
  may no longer sell. They count already. Compare each with the receipt or the
  money, add a note if needed and click **Accept**.
- **Check of the devices**: a shop that had tills before this check starts with it
  off, so every till goes on selling. Approve the device of each till; then an
  administrator or owner clicks **Switch the check on**. If a till is stuck and no
  manager can come, they can switch it off again.

![Two sales from a replaced till, waiting for the manager](/images/guide/pos/late-sales.en.png)

> **Do not clear the browser's data on a till**, and do not use a private window:
> Zebron then sees a new device, which must be approved again, and sales that were
> not sent are lost.

## 11. Products (managers)

A new store has no products: add them before the first sale.
Open **⋮ → Products**.

**One product**

1. Click **New product**.
2. Fill in the **Barcode** and/or **PLU**, the **Name in French** and/or the
   **Name in English**, and the **Price (FCFA, VAT incl.)**. One name is enough.
3. Choose **VAT …% (taxable)** or **Exempt (basic foodstuff)**.
4. Choose **Sold by**: **the unit** or **the kg**.
5. Fill in **Stock now** and **Low stock at**. Tick **Show on quick keys** for
   products sold without a barcode, such as bread.
6. Add a **Picture (optional)**: see below.
7. Click **Save**.

![The top of the form for a new product](/images/guide/pos/new-product.en.png)

**Many products**: click **Import CSV** and choose a file with the columns
`barcode,plu,name,price,taxable,unit,stock,lowStock,quickKey`. Use commas or
semicolons; `taxable` is yes or no; `unit` is unit or kg. Importing again
updates products with the same barcode (or PLU).
For the second language, add a column `nameEn` (then `name` is the French name) or
`nameFr` (then `name` is the English one). Files without it work as before and do
not erase the other language.

**Names in two languages.** A product you had before has one name, without a
language. It sells as before. To add the other language, open the product: its name
is proposed in the store's receipt language; move it if needed, fill in the other
box and click **Save**. Zebron does not translate names by itself.

**Pictures** (need a connection): open the product, then **Take a photo** (phones
and tablets) or **Choose a picture**, and **Save**. **Remove** takes it away. Use
your own photos of your goods, on a plain background, not pictures copied from the
internet. Zebron makes the picture small, so each till downloads very little. Only
managers can change pictures; other organizations cannot see yours.

Every sale lowers the stock. Products at or under their low-stock level show
**Low**.

**Correcting the stock** (needs a
connection): open the product, click **Adjust stock** and choose the reason:
goods received, found, lost or stolen, used by us, or the number was wrong.
Every correction is recorded with your name. If your organization uses Assets
and inventory, the names, picture, barcode and unit of a linked product are changed
there (**Assets and inventory → Stock**), once for all your stores; the price stays
here.

![Adjusting the stock: 20 bags of rice received](/images/guide/pos/adjust-stock.en.png)

> **If something goes wrong:** "Another product already uses this barcode."
> Search the existing product and edit it instead.

## 12. Checking mobile money (managers)

Open **⋮ → Mobile money**, choose the **Day**, and compare each payment with
your MTN MoMo or Orange Money statement. Mark each one **Verified** or
**Disputed**. Follow up any disputed payment with the cashier and the operator.
**Refresh**, in the green header, reads the payments again. On a phone each payment
is a small block with its amount, reference and status.

![Two mobile money payments still to check](/images/guide/pos/mobile-money-check.en.png)

## 13. The journal (managers)

**⋮ → Journal** shows the day's sales and till events: **Sales**,
**Refunds**, **Cancelled sales**, **Removed from sales** and **Reprints**,
**By cashier** and minute by minute. **Refresh** and **Export** are in the green
header. In the row below it, choose the day, filter by till or cashier, or tick
**Only cancels, removals and reprints**. Sales made offline appear once the
till has sent them. **Late, to review** marks a sale to accept in **⋮ → Tills**.

The day and the hours are the shop's, also when you look from another country. It
is the same in **Mobile money** and **Close the day**.

![The journal: the choices and the figures of the day](/images/guide/pos/journal-day.en.png)

![The day by the minute: a removed line, then the sales](/images/guide/pos/journal-list.en.png)

**Refunding goods** (needs a
connection)

1. Find the sale and click **Refund…**.
2. Enter the quantity that comes back for each product. Untick **Can be sold
   again** for damaged goods: they do not go back into the stock.
3. Choose how you give the money back: **Cash**, **MTN MoMo** or **Orange
   Money** with the transaction reference. Zebron does not send the money.
4. Write why the goods come back and click **Refund**. A receipt prints.

![One of two products comes back, refunded in cash](/images/guide/pos/refund.en.png)

Make the refund on a till, not on another device: the money leaves that till's
drawer.

The sale itself does not change, and the same goods cannot be refunded twice.
Cash refunds lower the cash expected at the close and are on the Z report.

> **If something goes wrong:** "This sale has not reached the server yet." Bring
> the till that made the sale online, then try again.

### 13.1 Sales performance (managers)

**⋮ → Performance** compares the sales of all your stores with the period just
before and with the same dates last year. It needs a connection.

1. Choose the **Period**, from **Today** to **This year**, or **Custom dates…**
   (up to 366 days).
2. Choose a **Store**, a **Till** or a **Cashier** if you want only one.
3. Read the dates at the top, then the figures. ▲ is more than before, ▼ is less.

![The choices, the dates compared and the sales total](/images/guide/pos/performance-top.en.png)

**Sales total** is before refunds, as on the Z report. **Cash missing** and
**Extra** come from the closes, and **Days not closed** counts the days with
sales and no close. Under the chart you find how customers paid, each store,
till or cashier (**Compare by**), and each day. **Export** saves the figures in
a file for Excel; the audit log records it.

![The chart of the days, how customers paid, and Compare by](/images/guide/pos/performance-chart.en.png)

When the period includes today, both sides stop at the last full hour. The first
time, Zebron adds up the older sales, which takes a few minutes.

These are sales figures, not accounts.

> **"no comparison: no figures before …"** The shop, till or cashier did not
> sell yet on some of those dates. **A past day changed?** An offline till sent
> its sales later; the Z report stays as it was.

## 14. Closing the day (managers)

Close **each till**, on that till, at the end of the day.

1. Open **⋮ → Close the day**. Check the day's figures.
2. Type the **Opening float** (the cash put in the drawer in the morning; 0 if
   none).
3. Count the drawer and type the **Cash counted in the drawer**.
4. The page shows **The cash is right**, **Cash missing** (red) or
   **Cash over** (orange), with the amount.
5. Add a **Note** if there is an explanation, then click **Close the day** and
   confirm.
6. The **Z report** prints. Sign it and keep it. **Print the Z report** prints
   it again later.

![The figures of the day, for this till](/images/guide/pos/close-figures.en.png)

![Counting the cash: 500 F are missing, with a note](/images/guide/pos/close-count.en.png)

> **A close can never be changed or deleted.** Count carefully first.

To close a day someone forgot, choose that date in **Day**.

## 15. The receipt printer (managers)

1. Connect the Epson TM-T20IV to the store's router with a network cable and
   give it a fixed IP address (ask your technician).
2. Plug the cash drawer into the printer's drawer port.
3. On the till: **⋮ → Settings → This till**. Tick
   **Print with the Epson printer over the network**, type the
   **Epson printer IP address**, keep **Use HTTPS (port 8043)** ticked, and
   tick **Open the cash drawer for cash sales**.
4. In Chrome, open `https://<printer IP address>` once and accept the
   printer's certificate.
5. Click **Print a test receipt**.

![The settings of this till, with the receipt printer](/images/guide/pos/printer.en.png)

**You should see:** "Test receipt printed."

## 16. Questions people ask

**The scanner types somewhere else.**
Click once on the till screen: the scan field takes the keys again. The
scanner must be in keyboard mode with Enter after each scan.

**The internet is down. Can I still sell?**
Yes. Keep selling; the sales are sent when the internet returns.

**A customer wants a copy of the receipt.**
If it was the last sale, click **Reprint last receipt**.

**I changed someone's role in Zebron, but the till still shows the old one.**
The till picks it up the next time it is online, within an hour. Signing out
and in again applies it at once.

**Can two tills share a name?**
No. Each till has its own name and its own device.

**Can a cashier sell on their own phone?**
No, unless a manager approves that phone as a till.

**The till says it is not a till, but it was yesterday.**
Its browser data was cleared, or it is another browser or a private window. Use the
usual one, or ask a manager to approve the device again.

**A product has no picture on one till.**
That till has not downloaded it yet. Leave it online for a few minutes. If other
tills do not show it either, no picture was added: ask a manager.

**The product is saved, but not its picture. (ZINV-STK-016 or ZINV-STK-017)**
The product is saved. ZINV-STK-016: choose another JPEG, PNG or WebP picture.
ZINV-STK-017: the picture comes from the catalogue; change it in **Assets and
inventory → Stock**.

**The till shows a French name although the till is in English.**
The product has no English name yet. A manager adds it on the product.

## 17. Getting help

### Report a problem from the till

The sale you are making stays as it is.

1. Click **⋮ → Report a problem** (also on the **Unsent sales** page).
2. Choose what is wrong: **Printer**, **Scanner**, **Payment**, **Product or
   price**, **The till** or **Something else**.
3. **Can you still sell?** Choose **Yes** or **No**.
4. Add a sentence if it helps. Never a customer's name, number or payment
   details.
5. Read **What will be sent** and click **Send**. The till shows the ticket
   number.

![The form: two choices, and everything that will be sent](/images/guide/pos/report-form.en.png)

Your organization's managers get it by email and in **Administration → Support
Tickets**. If you cannot sell, **call your manager as well**. A manager can also
send it to **Zebron Support**.

Without internet the report waits on the till and is sent by itself, after the
sales. **Unsent sales** lists it under **Reports not sent**; a colleague can
click **Send now**.

![A report waiting on the till](/images/guide/pos/report-waiting.en.png)

### Other ways

1. Ask your manager.
2. Read the help articles in Zebron (**Knowledge Center**: "Zebron POS",
   "Zebron POS: closing the day").
3. Contact Zebron support: **Help & Support** on zebron.org (zebron.org/support). Send a screenshot,
   the message and its error ID if it has one, the till name and the time.

## 18. Related documents

- ZEB-POS-SOP-001 Opening a store for the day (planned)
- ZEB-POS-ERR-001 Error catalogue (internal, for support)

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-05 | Zebron platform team (written with Claude) | First draft, from the POS app (English and French texts) and the Knowledge Center articles |
| 1.0 | 2026-12-05 | Zebron owner | Approved ("Yes, approve them"); version 1.0 |
| 1.1 | 2026-12-23 | Zebron platform team (written with Claude) | Refunds and **Adjust stock** (released with ZEB-PLT-RN-096). Owner approval needed |
| 1.2 | 2026-12-23 | Zebron platform team (written with Claude) | Old price or stock after a change of cashier: reload the page. Owner approval needed |
| 1.3 | 2026-12-23 | Zebron platform team (written with Claude) | §4: accounts for cashiers (one each, end of a shift, leaving). Corrected: every sign-in needs internet, not only the first. Owner approval needed |
| 1.4 | 2026-12-23 | Zebron platform team (written with Claude) | §4: what people see when the organization limited the till to some roles (being tested). Owner approval needed |
| 1.5 | 2026-12-23 | Zebron platform team (written with Claude) | What ZEB-PLT-RN-100 released is no longer marked as being tested. Owner approval needed |
| 1.5 | 2026-12-24 | Zebron owner | Approved 1.1 to 1.5 ("Approve both") |
| 1.6 | 2026-12-24 | Zebron platform team (written with Claude) | Pictures of the main steps. Corrected: a split payment completes by itself when nothing remains; exempt and taxable amounts are above the total; only Epson receipts have a barcode; the field is **Stock now**; the journal also shows refunds; on a phone, **Sign out** is in the ⋮ menu. Owner approval needed |
| 1.7 | 2026-12-24 | Zebron platform team (written with Claude) | §2, §5, §6, §8, §9, §11, §16: pictures of products, **Find an item**, names in French and English. Owner approval needed |
| 1.8 | 2026-12-26 | Zebron platform team (written with Claude) | §4, §5, §9: on phones and small tablets, who is signed in, the store and **Change store** can be seen; short connection words on phones; new phone pictures. Owner approval needed |
| 1.9 | 2026-12-26 | Zebron platform team (written with Claude) | New pictures of the product and **Adjust stock** forms (compact; the title and the buttons stay in place). Old price after a change of cashier: only on a till left open since before 23 December. Owner approval needed |
| 1.10 | 2026-12-26 | Zebron platform team (written with Claude) | §13: the journal has a green header with its buttons, and the day and the filters in one row below; new picture. Owner approval needed |
| 1.11 | 2026-12-26 | Zebron platform team (written with Claude) | §13.1: **Performance**, sales over time, with pictures; the menu lists it. Owner approval needed |
| 1.11 | 2026-12-26 | Zebron owner | Approved 1.11 ("i approve") |
| 1.11 | 2026-12-26 | Zebron owner | Approved 1.6 to 1.10 ("Approve them all") |
| 1.12 | 2026-12-26 | Zebron platform team (written with Claude) | §13: the journal shows the shop's day and hours, wherever the manager is. Owner approval needed |
| 1.13 | 2026-12-26 | Zebron platform team (written with Claude) | §12 to 14: mobile money and the day close use the shop's day and hours; the green header on Products, Find an item, Mobile money and Close the day; new pictures. Owner approval needed |
| 1.13 | 2026-12-26 | Zebron owner | Approved 1.12 to 1.13 ("Approve both") |
| 1.14 | 2026-12-26 | Zebron platform team (written with Claude) | Settings: new pictures with the coloured headers of Store and This till. Owner approval needed |
| 1.14 | 2026-12-26 | Zebron owner | Approved 1.14 ("Approve it") |
| 1.15 | 2026-12-27 | Zebron platform team (written with Claude) | §1, §3 to §5, §8 to §10, §13, §16: approved devices, **Can use the till**, replacing a till, late sales, the 3-day reminder (being tested). Owner approval needed |
| 1.16 | 2026-12-28 | Zebron platform team (written with Claude) | §9: waiting sales are tried again by themselves; §10: pictures of moving a till, a replaced till and late sales (being tested). Owner approval needed |
| 1.17 | 2026-12-28 | Zebron platform team (written with Claude) | Approved tills and **Can use the till** are on zebron.org. Owner approval needed |
| 1.17 | 2026-12-31 | Zebron owner | Approved 1.15 to 1.17 ("approve the updated manual and staff training") |
| 1.18 | 2026-12-31 | Zebron platform team (written with Claude) | §5 and §17: **Report a problem** from the till (being tested). Approved by the Zebron owner on 31 December 2026 |
| 1.19 | 2026-12-31 | Zebron platform team (written with Claude) | §17: **Report a problem** from the till is released (ZEB-PLT-RN-161). Approved by the Zebron owner on 31 December 2026 |
| 1.20 | 2027-01-02 | Zebron platform team (written with Claude) | §4: practising in the demo till (being tested). Owner approval needed |
| 1.21 | 2027-01-02 | Zebron platform team (written with Claude) | §4: the demo till is on zebron.org. Owner approval needed |
| 1.22 | 2027-01-02 | Zebron platform team (written with Claude) | §6: selling an online order (staging only). Owner approval needed |
