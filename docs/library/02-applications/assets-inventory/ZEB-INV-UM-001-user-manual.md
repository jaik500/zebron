---
id: ZEB-INV-UM-001
title: "Zebron Assets & Inventory: User manual"
application: Zebron Assets & Inventory
type: User manual
version: 0.2
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-23
last_reviewed:
next_review:
classification: Public
language: en
---

# Zebron Assets & Inventory: User manual

## 1. Who this manual is for

People in an organization that uses Zebron Assets & Inventory:

| Role | What you can do |
| --- | --- |
| **Member** | See the equipment you were given (**My equipment**) and confirm that you received it |
| **Staff** | Also scan tags, see the register (without who has what), move items, link items |
| **Manager** | Also add, edit and import items, print tags, assign, take back, send to repair, see who has what |
| **Administrator, Owner** | Also set up the application and its **Rules**, and take items out of use, dispose of them or mark them lost |

The French version is `ZEB-INV-UM-001-user-manual.fr.md`.

> Counting stock, purchase orders, a map of dependencies and automatic
> reminders are not part of the application yet.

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

You need an internet connection.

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

## 8. Questions people ask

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

## 9. Getting help

Messages end with an ID, for example (ZINV-TAG-002). Give it, the tag of the
item and a screenshot to Zebron support: **Support** in the menu, or **Ask for
help**.

## 10. Related documents

- ZEB-PLT-UM-001 Organization administrator manual (Employees, Contract & Billing)
- ZEB-POS-UM-001 Zebron POS manual

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Zebron platform team (drafted with Claude) | First draft, for phase 1 |
| 0.2 | 2026-12-23 | Zebron platform team (drafted with Claude) | Receipt paper 80 mm (Epson TM-T20IV) |
