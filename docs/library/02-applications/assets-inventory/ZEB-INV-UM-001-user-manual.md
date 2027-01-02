---
id: ZEB-INV-UM-001
title: "Zebron Assets & Inventory: User manual"
application: Zebron Assets & Inventory
type: User manual
version: 1.10
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2026-12-26
created: 2026-12-23
last_reviewed: 2026-12-26
next_review: 2027-06-26
classification: Public
language: en
---

# Zebron Assets & Inventory: User manual

## 1. Who this manual is for

People in an organization that uses Zebron Assets & Inventory:

| Role | What you can do |
| --- | --- |
| **Member** | See the equipment you were given (**My equipment**), confirm that you received it, report a problem with it, and ask for something to be bought (chapter 13) |
| **Staff** | Also scan tags, see the register (without who has what), move items, link items |
| **Manager** | Also add, edit and import items, print tags, assign, take back, send to repair, see who has what, approve requests, order from suppliers and receive deliveries |
| **Administrator, Owner** | Also set up the application and its **Rules**, and take items out of use, dispose of them or mark them lost |

The French version is `ZEB-INV-UM-001-user-manual.fr.md`.

> Automatic reminders are not part of the
> application yet.

## 2. Before you start

- An owner or administrator requests the application: **Contract & Billing →
  Applications → Zebron Assets & Inventory → Request**. It opens once Zebron
  has approved it.
- Then the same person opens **Assets and inventory** in the organization and
  presses **Set up**: choose the letters at the start of your tags (for
  example ZB), the currency and your first location. If you use Zebron POS,
  your stores are already there as locations.
- The people you give equipment to are on the organization's **Employees**
  page.

You need an internet connection. Only a count that is already open on your
phone goes on without one (chapter 10).

On a phone: the magnifying glass at the top opens the search, and the three
dots at the far right hold the actions of the page.

### Finding your way

The top row has three groups. The pages of the open group are just below, and
each group opens on the page you used last.

| Group | Pages |
| --- | --- |
| **Assets** | Assets, My equipment, Returns, Found items, Book value |
| **Stock and purchasing** (phones: **Stock**) | Stock, Counts, Transfers, Catalogue, Suppliers, Purchase orders |
| **Requests and support** (phones: **Requests**) | Requests, My approvals, Help desk, Reminders |

![The three groups on a phone, with the pages of Assets below](/images/guide/inventory/menu-assets.en.png)

![The pages of Stock and purchasing](/images/guide/inventory/menu-stock.en.png)

**Rules** is the gear at the top right (administrators and owners); on a phone it
is in the three dots. You see only the pages your role allows. Members have **My
equipment** and **Requests**, without groups. The bar and the menu stay at the top
while you scroll; on a phone, the bar and the groups do.

![On a phone, Rules is in the three dots](/images/guide/inventory/menu-rules.en.png)

### My approvals (managers and above)

**Requests and support → My approvals** shows everything that waits for your
decision, the longest waiting first: purchase requests, service requests, planned
changes and finished counts. The number beside the name says how many. Open
a line to read it, then decide on its own page.

![My approvals on a phone: a purchase request, a planned change and a count](/images/guide/inventory/approvals.en.png)

A request or a planned change appears only for the people the approval rules allow
to decide it, never for the person who asked. A finished count appears for every
manager.

### If something is limited for your role

Your organization can keep the application,
or changing and retiring in it, for higher roles (**Administration → Application
access**). You then see fewer pages and buttons, or "Your organization's administrators
have limited this for your role. (ZINV-ACC-005)". **My equipment** and your own purchase
requests always stay. Ask an administrator if you need more.

### See an example first

Before **Set up**, an administrator can be asked **Would you like to see an
example first?** **See an example** opens **Administration → Demo**: a second
organization with a filled shop (products in two places, suppliers, an order
that arrived in part, a request to approve, a count to do, and equipment with a
service due). Nothing you do there touches your own stock.

## 3. The register (Assets)

**Assets** lists everything, 50 at a time. Search by the beginning of a word
in the name, the tag or the serial number, and filter by type, status and
location.

### Add an item

1. Press **Add item** and choose the **Type**.
2. Write the name. For equipment, add the serial number and the location.
3. If a sticker is already on the item, write it under **Tag already on the
   item**. Otherwise leave it empty: the item gets the next number, for
   example ZB-LAP-0007.
4. Fill in what you know: cost, supplier, date bought, end of warranty,
   insurance, next service. Press **Save**.

**Several of the same:** tick **Add several of the same** and write one serial
number per line, up to 50.

**Licences:** never write the whole key, only its last 4 characters.

### The catalogue

For models you buy more than once, a manager adds them under **Catalogue**
with the maker's barcode. **Add to the register** then fills in the name, type
and price, and scanning the maker's barcode finds the model.

### Import a spreadsheet

1. **Assets → Import → Download the template.** Open it in Excel or Google
   Sheets and fill in one line per item.
2. Save it as **CSV (UTF-8)** and press **Choose the file**. Zebron shows how
   many lines are ready and which lines have a problem.
3. Press **Import**. Then press **Print the tags** if you need them.

At most 2,000 lines per file. If the connection drops, press **Import** again:
lines already added are not added twice.

## 4. Tags

Every piece of equipment has a tag number that is never used again, also after
the item is gone.

### Print tags

1. In **Assets**, tick the items and press **Print tags** (or open one item
   and press **Print tag**).
2. Choose the paper:
   - **A4 sheet, 24 labels** (3 × 8, 70 × 37 mm): the usual choice, for
     equipment you keep;
   - **Receipt paper 80 mm (Epson TM-T20IV)**: one tag on each piece;
   - **Thermal labels** (50 × 25 mm): for a printer that takes sticky labels.
3. For an A4 sheet already used, press the first free place on the sheet.
4. Choose what to show: name, serial number, barcode, logo (A4 only).
5. Press **Print** or **Download PDF**.

> Print at **100% (actual size)**, never "fit to page". Try a sheet of plain
> paper first and hold it against the labels.

### Receipt printer (Epson TM-T20IV)

This printer takes plain receipt paper, not sticky labels. **Receipt paper is
not sticky, and it fades with heat and light: these tags are temporary.** Tape
them on, or put them in a clear sleeve. For equipment you keep, use A4 label
sheets.

1. In **Paper**, choose **Receipt paper 80 mm (Epson TM-T20IV)**.
2. Press **Print** and choose the Epson printer.
3. In the print window: paper 80 mm wide, scale 100%, margins none, no headers
   and footers, upright (portrait).
4. Print **one tag** first and scan it. Then print the others.

Each tag is a page of its own, so a printer set to cut after each page cuts
them apart. The lower part of each piece is blank: fold it behind or cut it
off.

The label holds a **QR code** (for phones) and a **barcode** (Code 128, for
handheld scanners). If a tag is too long for a readable barcode, the label has
the QR code only.

**Damaged sticker:** open the item, press the three dots, **Replace damaged
tag**, and print. The number stays the same.

### Scan

Press **Scan** at the top of any page, then either:

- **Scan with the camera** and point it at the QR code or barcode;
- use a USB or Bluetooth scanner: it works on every page of the application,
  without pressing anything first;
- type the tag and press **Find**.

You see the item with the actions your role allows. Scanning the QR code with
the phone's own camera also opens the item, after signing in.

Every scan or action on an item updates **Last seen**: when, where and by whom.

## 5. Giving equipment to someone

1. Open the item (or scan it) and press **Assign**.
2. Choose a person, a team, a project or a location. For a person, you can set
   when it must come back; left empty, it is due when employment ends.
3. Add a photo of its condition if you like, and press **Assign**.

The person gets a notification in Zebron. They open **My equipment** and press
**Confirm receipt**. Until then the item shows **Receipt not confirmed yet**.
For someone without a Zebron account, a manager presses **Confirm receipt for
them**.

**Taking it back:** press **Take back**, choose the location, add a photo if
needed. The item is now **Returned, to check**. After checking it, press
**Checked, back in stock**.

> Do not write health or other private matters in the notes. The person can
> see their own equipment, and managers see its history.

### When someone leaves

When you end someone's employment on the **Employees** page, everything they
still have is listed under **Returns** and on their record, as **Equipment to
return**. Press **Take back** for each item. Licences of the person are listed
too: press **Free the seat**.

## 6. The item's page

- **Status and actions** at the top: Assign, Take back, Send to repair, Back
  from repair, Move, Edit, Print tag. The three dots hold **Take out of use**,
  **Dispose** and **Mark lost** (administrators and owners). Taking out of use
  and disposing cannot be undone; a lost item can be **Found again**.
- **Held by:** who has it, since when, and whether they confirmed.
- **Value and care:** cost, dates and the **book value today**. The book value
  goes down in equal parts each month over the useful life. It is a management
  estimate, **not tax depreciation**: your accountant decides that.
- **Relationships:** what the item uses and what depends on it.
- **History:** every step, with the person and the date. It cannot be edited.
- **Map** and **Tickets:** the two other tabs, see chapters 11 and 12.

### Relationships

Press **Add relationship**, choose the words (for example *depends on*, *runs
on*, *uses licence*), search for or scan the other item, and press **Add**.
You read it from both sides: if the cash register *depends on* the internet
line, the internet line shows it under **Depends on this item**, with **Needed
by 1**.

If a link makes a loop, Zebron warns you. **Add anyway** only if it is true.
**End** closes a link; **Show ended links** lists the old ones.

## 7. Rules (administrators)

| Section | What it does |
| --- | --- |
| **Locations** | Offices, stores and warehouses. Shared with Zebron POS |
| **Item types** | The kinds of items, the letters of their tags, their useful life and up to 20 extra fields each |
| **Relationship types** | The words used to link items, in English and French |
| **Tags and labels** | The first letters of your tags, the currency, the usual paper and what a label shows |
| **Teams and projects** | Lists you can give equipment to |
| **Approvals** | Who approves which amount, and how much an invoice may differ (chapter 13) |
| **Reminders** | Which reminders you want (chapter 14) |
| **Automatic rules** | What Zebron does by itself (chapter 14) |

## 8. Stock

**Stock** shows how many you have of each item at each location. Staff see it;
managers and above change it, and see costs and values. Sales in Zebron POS
lower the stock by themselves.

### Link the products of Zebron POS (once)

1. **Stock** → three dots → **Link POS products**, and choose the store.
2. Check each line. Zebron proposes an item with the **Same barcode** or the
   **Same name: check it**. Otherwise choose **Add as a new item**.
3. Press **Link … products**. Quantities and prices do not change.

From then on, change the names, picture, barcode and unit in **Stock**, once for all
your stores. The selling price stays in Zebron POS, under **Products**, for each
store. If a till product already had a picture and the item had none, the item takes
it.

### Add an item

Three dots → **New stock item**. Choose **Counted by** (the unit or the
kilogram); you cannot change it once the item has stock. Add the barcode, a
category, how you buy it (for example a carton of 24), the usual cost, and tick
**Has an expiry date** if it has one.

**Names in French and English.** Fill in **Name in French**, **Name in English** or
both; one is enough. Each person, and each till, sees the name in their language, or
the only one there is. Search finds both. An item you had before has one name: open
it with **Change the item** and move the name to the other box if it is in English. Zebron does
not translate names by itself.

**Picture (optional).** **Take a photo** (phones and tablets) or **Choose a picture**.
The tills show it to the cashiers. Use your own photos of your goods, on a plain
background. Zebron makes the picture small. Managers and above change it; only people
of your organization see it.

![Change the item: both names and the picture](/images/guide/inventory/stock-item.en.png)

**No barcode on the goods?** Open the item, three dots → **Give it a code**,
then **Print its code**. The tills and the counts can scan it.

### Record what happens

Three dots → **Receive stock** (or another action of the list). You can also
change it on the page, under **What happened**:

| Choose | For |
| --- | --- |
| **Receive stock** | A delivery, with the supplier, the cost, and the batch and expiry date if there is one |
| **Goods brought back** | Goods returned without a till receipt |
| **Damaged or expired** | Goods you throw away |
| **Correct the stock** | The number was wrong, lost or stolen, found, used by us, sent back to the supplier |

Scan the items or type their names, enter the quantities (check **Counted
in**: units or cartons), and save. Scan an item again and its quantity goes up
by one; for goods counted by the kilogram, type the weight. An unfinished list
stays on your device.
Records are never changed or deleted: correct a mistake with a new record.
Everything is listed on the item's page, under **What happened at …**.

> In December 2026, adding an item could make the quantity of another line look
> empty or wrong on the page, while the earlier quantity was still saved. If the
> stock of an item recorded then looks wrong, count it and use **Correct the
> stock**.

### Low stock, batches and expiry

- On the item's page, set a **Minimum** for each location. At the minimum or
  under it, the item shows **Low**.
- Batches are worked out as if the first to expire is sold first, because the
  till does not ask which batch was sold. Check the shelf.
- **Expires within 30 days** and **Low or none left** at the top of the page
  open the lists. These totals are made each morning; **Work out the totals
  again** refreshes them. The list itself is always live.
- **Below zero** means more was sold than recorded. The till never refuses a
  sale; usually a delivery was not recorded.

## 9. Transfers between locations

1. **Stock** → three dots → **Send to another location**. Choose both places
   and the items, and save. The stock leaves the first place at once, and the
   transfer gets a number: **On the way**.
2. When the goods arrive, a manager opens **Transfers**, presses **Receive**
   and enters what arrived. If something is missing, write the smaller
   quantity: the transfer shows **Received, some missing**.
3. **Cancel the transfer** puts the goods back into the first place's stock.
   Only possible until it is received.

## 10. Counts

The shop can stay open. For each item, Zebron compares your count with what
should have been there at the moment you counted it.

**Start (manager).** **Counts** → three dots → **New count**. Choose the
location and **All stock**, **Part of the stock** (one category) or
**Equipment, by scanning tags**. You can hide the expected quantity from the
people counting.

**Count (staff and above).**

1. Open the count once with a connection. Then it also works without one.
2. Scan with the camera or a scanner, or type the name, and enter the quantity;
   0 if there is none. **Each scan counts one** adds a piece with each scan.
3. The same item in a second place: **Add to it**. A wrong number: **Replace**.
4. The page says how many answers are only on this phone. They are sent when it
   is online, also after closing the browser.
5. **Finish counting** when everything is sent.

> Do not sign out, clear the browser or use a private window while answers are
> still on the phone: they would be lost.

**Approve (manager).** Make sure every till that sold without a connection is
online again, and press **Work it out again**. Look at the differences, untick
what you do not trust, and press **Approve and correct the stock**, or **Count
those without a tick again**. Items nobody counted keep their stock.

**Equipment.** The result lists what was **Seen**, **Missing**, **Belongs
elsewhere** and **Unknown tags**. **Close the verification** records it. Nothing
is moved or marked lost by itself.

## 11. The map, and what is affected

Staff and above.

### The map

Open an item and press **Map** (or **Open map** under Relationships).

- **On a computer or tablet** you see a drawing. To the right is what the item
  depends on or uses; to the left, what depends on it. **2 steps** are shown
  first; choose 1 to 4.
- **On a phone** you see a list. Press the arrow beside a name to open its links.
- Red means in repair, out of use, lost or down. A red number is the number of
  open tickets.
- **+3 more** means that not everything is drawn. Open that item to see the rest.

Press an item, then **Open record**, **Centre here**, **Expand** (one more step)
or **What is affected**. The lists at the top show only one relationship or one
kind of item. The map stops at 150 items.

![The map on a phone: a list whose arrows open the links](/images/guide/inventory/map-phone.en.png)

### What is affected

This list answers "what stops if this stops?". It follows the relationships up
to 5 steps and shows **Services**, **People and teams**, **Other items** and
**Locations**, with their open tickets. Open it from the three dots of an item
or from the map. It says so when more is affected than it can show.

It is only as good as your relationships: what nobody linked is not there.

**The warning.** When other items depend on an item, Zebron shows this list
before **Send to repair**, **Take out of use**, **Dispose** and **Mark lost**.
Warn the people concerned, then press **Continue**, or **Cancel**. The history
says that the warning was seen.

![The warning before an item goes to repair: what else is affected](/images/guide/inventory/impact-warning.en.png)

Staff do not see people in the map or the list; managers do.

## 12. Problems and tickets

### Report a problem

1. Open **My equipment** (everyone, for their own equipment) or the item's page
   (staff and above), and press **Report a problem**.
2. Write what is wrong, and say whether it can still be used.
3. Press **Send**. You get a ticket number.

![Report a problem: what is wrong, and whether it can still be used](/images/guide/inventory/report-problem.en.png)

The managers of your organization answer. Follow the ticket under **Help &
Support → My tickets**.

### Answer it (managers and above)

Several tickets with one cause: see Problems in chapter 17. Open the ticket under **Administration → Support Tickets**. At the top,
**Equipment** shows each item with its status and what is affected.

- **Link equipment**: search or scan an item (at most 10 on a ticket). **Unlink**
  takes it off; press twice.
- **Send to repair**: the repair keeps the ticket number, on the item and in its
  history. When it returns, press **Back from repair**.
- Then answer the person and set the ticket to **Resolved**. Sending an item to
  repair does not close the ticket.

### Tickets of an item

The **Tickets** tab lists every ticket about the item, with the number of open
ones, those of this year, and how many led to a repair. An item that comes back
often may be better replaced. Staff open only the tickets they sent.

## 13. Buying: requests, orders and deliveries

The way from "we need it" to "it is here": a **request**, its **approval**, one
**purchase order** for each supplier, and the **delivery**.

### Ask for something (everyone)

1. Open **Requests → New request**.
2. Write what you need, the **Quantity** and the price of one, or your best
   estimate. Staff and above can choose an item of the catalogue: the name, the
   pack (for example a carton of 24) and the usual price fill in. **Add a line**
   for each other thing, at most 50.
3. Staff and above choose **For which location** and the currency. Everyone can
   say **Needed by** and **Why it is needed**.
4. Press **Send for approval**, or **Save as draft**. An unfinished request also
   stays on your device.

Your request gets a number, for example REQ-2026-0001. Under **Approval** you
see who must approve it. A notification in Zebron tells you the decision; there
is no email. If it was sent back, read the note, press **Change and send**. While
nobody has decided, **Take it back** withdraws it.

**From the stock list (managers and above):** open **Low or none left** on Stock
and press **Request these**. The low items are already in the request.

### Approve (managers and above)

**Requests and support → My approvals** lists what you can decide.

![The buttons to decide on a purchase request](/images/guide/inventory/approve-request.en.png)

| Button | What happens |
| --- | --- |
| **Approve** | The request goes to the next step, or is approved |
| **Approve and create PO** | At the last step: approves, and makes the purchase orders at once. Choose the supplier of each line and where to deliver |
| **Send back** | The person can change it and send it again. Write why |
| **Reject** | The end of this request. Write why |

Nobody approves their own request, not even an owner. Who approves which amount
is set by an administrator (see below).

### Order

1. On an approved request, press **Create purchase orders** if that was not done
   with the approval. Choose a supplier on each line and **Deliver to**. Each
   supplier gets one order, as a draft.
2. Open the draft. Correct quantities and prices with the supplier's real offer.
   The total cannot be above what was approved.
3. Add the date (**Expected on**) and the conditions, for example "prices include
   VAT". Zebron does not calculate VAT.
4. If a line was only described in words, you can say which catalogue item it is.
   What arrives then goes into its stock.
5. Press **Issue the order**. It gets its number and can no longer be changed.
6. Press **PDF Français** or **PDF English**, and send the file to the supplier
   yourself, for example by WhatsApp or email. **Zebron does not send it.**

Something wrong after issuing, and nothing has arrived? **Cancel the order**,
write the reason, and tell the supplier. Its lines can be ordered again from the
request.

### Receive a delivery

1. **Purchase orders → Awaiting delivery**, open the order, **Receive a
   delivery**. You need a connection.
2. Count, and write what really arrived. The quantities still to come are filled
   in; write 0 for what did not come. For goods bought by the carton, count
   cartons.
3. Goods with an expiry date: enter the date and the batch number. Two dates for
   the same goods: **Another batch**.
4. Equipment: write the serial numbers, one on each line. For something only
   described in words, **Register as** a type puts it in the register.
5. You can add a photo of the delivery note. Press **Save the delivery**.
6. New equipment has its tags already. Press **Print tags for this delivery**
   and stick them on.

The stock goes up at once. The rest stays on the order, which shows **Partly
received**. When the rest will not come, press **The rest will not come** and
write the reason. If more arrived than was ordered, Zebron asks you to confirm.

A saved delivery is not changed or deleted. Correct a mistake with **Correct the
stock**.

### Suppliers

**Suppliers → New supplier**: the name is enough; the phone, address, tax ID
(NIU), payment terms and **Usual days to deliver** make better orders. The page
of a supplier shows its prices, its orders, and from finished orders: how many
came **On time**, the days from order to delivery, and how many were not
delivered in full. Prices are updated by each order you issue.

### Who approves which amount (administrators)

**Rules → Approvals.** At first:

| Total of the request | Approved by |
| --- | --- |
| Below 100,000 FCFA | A manager, administrator or owner |
| From 100,000 FCFA | An administrator or owner |
| From 1,000,000 FCFA | An administrator or owner, then an owner |

An amount of exactly 100,000 follows the second rule. Change the amounts, add
steps (at most 3), or choose the people by name. **Personal limits** set the
highest amount a manager or administrator may approve, and for which locations.
**Exchange rates** are needed for requests in another currency.

Requests already sent keep the rule they were sent with. Two steps need two
different people, except that an owner may take both.

> If you are the only person who can approve, you cannot send a request yourself
> (ZINV-REQ-003). Give someone else the Manager role, or record what you buy with
> **Stock → Receive stock**.

### Supplier invoices (managers)

On the page of an issued order, under **Supplier invoices**, press **Record an
invoice** and copy it as it is printed: number, date, quantities, prices,
**Taxes and other costs** and the total. You can add a photo. Zebron compares it
with the order and with what arrived:

- **Matches:** the goods arrived, the prices are those of the order (or up to 2%
  higher), and the lines make the total.
- **Does not match:** the page says what is different. Administrators are told.
  If goods arrive later, press **Check again**. An administrator can **Accept
  anyway** and writes why, but not for an invoice they recorded themselves when
  there is another administrator.
- **Recorded by mistake** cancels it; its number can then be used again.

The same number from the same supplier is refused, so nobody pays twice. Zebron
does not pay invoices and is not your accounts. Administrators change the 2% under
**Rules → Approvals → Accepted price difference**.

## 14. Reminders, automatic rules, book value

### Reminders (managers and above)

Every morning Zebron looks for what needs attention and lists it under
**Reminders**: low stock, expiry dates, services due, warranties, insurance,
licences and contracts that end, equipment not given back, receipts not confirmed,
late deliveries and locations to verify. Managers get **one** notification in Zebron
for what is new. Nothing is sent by email or SMS. **Work it out again** does it now.

Administrators choose the reminders under **Rules → Reminders**.

### Maintenance

In **Edit**, write **Next service** and **Service every (months)**. When it is done:
the item → three dots → **Record a service**. The next date is worked out and the
service goes into the history. A location can have **Verify every (months)** (**Rules
→ Locations**): you are reminded to scan everything there.

### Automatic rules (administrators)

**Rules → Automatic rules → Add an automatic rule.** Each rule says **When**
something happens, **Only if** some things are true, **Then** do this:

| Then | What happens |
| --- | --- |
| **Tell people in Zebron** | A notification to managers, administrators, owners, named people, or the person responsible for the item |
| **Tell the people responsible for what needs it** | When a server goes to repair, the person responsible for the e-mail service that runs on it is told |
| **Prepare a purchase request** | For products below their minimum: one draft for each location, in the name of the person who saved the rule. They check it and send it |

A rule never orders, approves or changes anything, and never sends an email or SMS.
Two rules exist from the start: when something goes to repair or stops working, the
people responsible for what needs it are told. To make them useful, open each
service, licence, internet line and contract, press **Edit** and choose the **Person
responsible**.

At most 20 rules, and 500 runs a day; above that they stop until the next day and
administrators are told (ZINV-AUT-002). **What the rules did** shows the last ones.

### Book value (managers and above)

**Book value** adds up what your equipment cost and what it is worth today, by type,
location and year, with a spreadsheet to download. It goes down in equal parts over
the useful life. It is a management estimate, **not tax depreciation**. The same
figures can be put on your dashboards.
On a phone, press **ⓘ** beside the title to read how it is worked out.

## 15. Saved pictures of the map

On an item's **Map**, an administrator can **Save a picture**: what the item needs
and what needs it, as it is today, for example before a move or a big repair. Later,
**Compare with today** shows what is new, what is no longer there, what has another
status, and which links changed. People are not in the picture. It is kept 3 years.

## 16. "Found this item?"

When somebody outside your organization scans one of your tags, they are normally
asked to sign in. An **owner** can switch on a public page instead: **Found items →
Show this page to people who scan a tag**. The visitor sees your public name and
logo and can leave a name, a phone number or email, and a message. They never see
what the item is, who has it, or whether the tag exists.

Managers are told in Zebron and read the messages under **Found items**. Call the
person, then press **Mark as done**. Messages are deleted after 2 years. On a phone,
**ⓘ** beside the title shows the explanation.

## 17. Help desk

Managers and above open **Requests and support → Help desk**. It has four
parts: **Response times**, **Problems**, **Planned changes** and **Services**.
Everyone in the organization can ask for a service. All notifications are in Zebron;
nothing is sent by email or SMS.

### Ask for a service (everyone)

1. Open **Requests → Ask for a service** and choose one, for example "New laptop".
2. Answer the questions, say when you need it if you like, and press **Send**.
3. Follow it under **Requests**. "Waiting for approval" means somebody decides first;
   "To be done" means the person who does it was told; "Done" means it is ready, often
   with a note for you.

You can take a request back until it is approved. If it is sent back to you, press
**Edit**, change your answers and send it again.

### Do a service (the person who does it)

Open **Requests → For me to do**. When the service is given, open the request, write a
note if useful, and press **The service is done**. The person who asked is told. If
nobody is named for a service, every manager is told and any manager can do it.

### Offer services (managers and above)

**Help desk → Services → Add a service**: the name, what the person gets, who does it
(Staff role or higher), the cost if there is one, the usual number of days and up to 5
questions. With **Needs approval** the approval rules for purchases decide who approves,
by the cost. Untick **People can ask for it** to stop offering it. An organization can
have 100 services.

A service with a cost can also be ordered from the request, as in chapter 13.

### Response times

An administrator switches them on: **Rules → Help desk → Measure response times**. Choose
the days and hours you answer, and for each priority how many **opening hours** may pass
until the **First answer** and until it is **Solved**. A service, line, software, licence
or contract can have its own times; they count for tickets linked to it.

- Only tickets your organization answers itself count (**Administration → Support
  Tickets**). The clock stops while you wait for the person who asked, outside opening
  hours, and when the ticket is passed on to Zebron Support.
- **Help desk → Response times** shows what is **Late now** and the share answered and
  solved in time in the last 30 or 90 days.
- Switched off, the list of late tickets empties. Switched on again, the tickets still
  open are measured again.
- Managers get one notification a day for everything late, together with the other
  reminders (chapter 14).
- The people who ask do not see these times. Public holidays are counted as normal days.

### Problems

When several tickets have the same cause, group them in one problem.

1. Open the ticket. Under **Part of a problem**, press **Put with a problem** and choose
   it, or **New problem**.
2. Say what keeps happening and which item it may come from.
3. When you know the cause, write it and choose **Cause known**; write also what to do in
   the meantime. Whoever answers the next ticket sees it on the ticket.
4. When it is fixed, write the solution and choose **Solved**.

Solving a problem does not close its tickets: answer each person.

### Planned changes

Before you replace, move or update something others depend on:

1. **Help desk → Planned changes → Plan a change**. Choose 1 to 5 items that will change.
   Zebron shows at once what is affected and how many people.
2. Write when it starts and ends, what will be done and what you do if it goes wrong.
   Press **Send for approval**.
3. Somebody else approves it, sends it back or rejects it. How much is affected decides
   who: normally a manager when nothing else is affected, an administrator when something
   is, an owner from 20 items. Administrators change this under **Rules → Help desk**.
   Nobody approves their own change, except an owner who works alone: the change then
   says "Approved automatically: nobody else in your organization can approve it."
4. The people responsible for the affected items are told when it is approved, when it is
   finished and when it is cancelled.
5. When you begin, press **Start**: Zebron keeps a picture of how everything is connected.
   More than an hour before the planned time, it asks first: press **Start now** or **No**.
   At the end press **Finished as planned**, or **It went wrong: all is as before** and
   say why.
6. **See what changed** compares the picture before with the one after.

A change that is not finished after its planned end is in the reminders.

## 18. Questions people ask

**The barcode does not scan.** Print at 100%, on white labels, and clean the
printer. The QR code is easier to read, also when it is a little damaged.

**My USB scanner types wrong letters.** It is set to another keyboard language
than the computer. Zebron corrects the usual case (French keyboard). If it
still fails, set the scanner to the keyboard of the computer (see its manual).

**The camera does not start.** Allow the camera for the Zebron site in the
browser's settings, or type the tag.

**"This tag belongs to another organization."** You scanned the sticker of
another organization on Zebron. Nothing about it is shown.

**Can I delete an item?** No. Take it out of use, dispose of it or mark it
lost: its history stays. You can edit a mistake.

**Why can I not see who has a laptop?** People with the Staff role do not see
it. Ask a manager.

**I pressed Report a problem by mistake.** Open the ticket and close it.

**The list of what is affected is empty.** Nobody linked what depends on the item.
Add the relationships on the items that need it.

**Does Zebron send the purchase order to the supplier?** No. Download the PDF and
send it yourself.

**A rule told nobody.** The person must be an active member who may use this
application. For "the person responsible", choose one in **Edit** on the item.

**No purchase request was prepared for a product.** It needs a cost price and a link
to the catalogue. Products without a price are named in the reason of the draft.

**Does the found page show my address?** No. Only the name and logo of your public
company page.

**"What this change affects is no longer the same."** Somebody added or ended a link
since the change was sent. Look at the new list, then approve.

**A ticket is not in the response times.** Zebron Support answers it, or it was closed
before the times were switched on.

**I issued an order with a wrong price.** Cancel it if nothing has arrived, and
order again from the request.

**We stop using Assets & Inventory. How do we get our data, and have it deleted?**
**Administration → Your data** (press the card to open it). Owners and administrators press **Export inventory
data** (a zip file with everything and the photos). An owner can press **Delete the
inventory data…**: the application is switched off at once and the data is deleted
after 30 days, unless an owner cancels. A till that uses Zebron POS keeps its
products, prices and stock.

## 19. Getting help

Messages end with an ID, for example (ZINV-TAG-002). Give it, the tag of the
item and a screenshot to Zebron support: **Support** in the menu, or **Ask for
help**.

## 20. Related documents

- ZEB-PLT-UM-001 Organization administrator manual (Employees, Contract & Billing)
- ZEB-POS-UM-001 Zebron POS manual

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Zebron platform team (drafted with Claude) | First draft, for phase 1 |
| 0.2 | 2026-12-23 | Zebron platform team (drafted with Claude) | Receipt paper 80 mm (Epson TM-T20IV) |
| 0.3 | 2026-12-23 | Zebron platform team (drafted with Claude) | Chapters 8 to 10: stock, transfers and counts (phase 2, on zebron.org since ZEB-PLT-RN-096) |
| 0.4 | 2026-12-23 | Zebron platform team (drafted with Claude) | Chapters 11 and 12: map, what is affected, tickets and Report a problem (phase 1b, not on zebron.org yet) |
| 0.5 | 2026-12-23 | Zebron platform team (written with Claude) | What ZEB-PLT-RN-097 released is no longer marked as being tested. Owner approval needed |
| 0.6 | 2026-12-23 | Zebron platform team (written with Claude) | Chapter 13: requests, approvals, purchase orders, deliveries and suppliers (phase 3, being tested, not on zebron.org yet). Later chapters renumbered |
| 0.7 | 2026-12-23 | Zebron platform team (written with Claude) | §2: limits set by the organization, `ZINV-ACC-005` (being tested). Owner approval needed |
| 0.8 | 2026-12-23 | Zebron platform team (written with Claude) | What ZEB-PLT-RN-100 released is no longer marked as being tested. Owner approval needed |
| 0.9 | 2026-12-23 | Zebron platform team (written with Claude) | Supplier invoices (§13); chapters 14 to 16: reminders, maintenance, automatic rules, book value, saved pictures and "Found this item?" (phase 4). Later chapters renumbered. Owner approval needed |
| 0.10 | 2026-12-23 | Zebron platform team (written with Claude) | Chapter 17: help desk (services, response times, problems, planned changes). Later chapters move by one. Owner approval needed |
| 0.11 | 2026-12-23 | Zebron platform team (written with Claude) | Chapter 17: what an owner who works alone sees, and the question before starting a change early. Owner approval needed |
| 0.12 | 2026-12-23 | Zebron platform team (written with Claude) | Book value and Found items: the explanation is behind ⓘ on phones. Owner approval needed |
| 1.0 | 2026-12-24 | Zebron owner | Approved ("approve"): first approved version, same text as 0.12 |
| 1.1 | 2026-12-24 | Zebron platform team (written with Claude) | §2: the menu in three groups, Rules behind a gear. Owner approval needed |
| 1.2 | 2026-12-24 | Zebron platform team (written with Claude) | §2 and purchase requests: My approvals. Owner approval needed |
| 1.3 | 2026-12-24 | Zebron platform team (written with Claude) | Help desk: switching response times off empties the list of late tickets. Owner approval needed |
| 1.3 | 2026-12-24 | Zebron owner | Approved 1.1 to 1.3 ("I approve") |
| 1.4 | 2026-12-25 | Zebron platform team (drafted with Claude) | Chapters 11 and 12: pictures of the map, the warning and Report a problem. Owner approval needed |
| 1.5 | 2026-12-24 | Zebron platform team (written with Claude) | §8: names in French and English, and a picture, for each stock item. Owner approval needed |
| 1.6 | 2026-12-25 | Zebron platform team (written with Claude) | Chapter 18: exporting and deleting the data. Owner approval needed |
| 1.7 | 2026-12-26 | Zebron platform team (written with Claude) | §8: scanning an item again, and quantities shown wrongly in December 2026. Owner approval needed |
| 1.7 | 2026-12-26 | Zebron owner | Approved 1.7, with the changes of 1.4 to 1.6 ("approve") |
| 1.8 | 2027-01-01 | Zebron platform team (written with Claude) | §2: See an example first, the demo (staging only). Owner approval needed |
| 1.9 | 2027-01-01 | Zebron platform team (written with Claude) | §2: the demo is on zebron.org, once Zebron has opened it. Owner approval needed |
| 1.10 | 2027-01-02 | Zebron platform team (written with Claude) | Questions: press the card Your data to open it. Owner approval needed |
