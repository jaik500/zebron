---
id: ZEB-PLT-STR-004
title: "Mobile Money in Zebron: receiving and sending with MTN and Orange in Cameroon (evaluation)"
application: Platform
type: Strategy
version: 0.4
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2027-01-01
last_reviewed:
next_review:
classification: Internal
language: en
---

# Mobile Money in Zebron: receiving and sending with MTN and Orange in Cameroon (evaluation)

**Nothing described here is built, no provider is chosen and no account exists.** This document helps the owner decide.

## 1. Summary in one page

**The question.** How can Zebron, a company registered in the United States, receive and send money with MTN Mobile Money and Orange Money in Cameroon?

**The recommendation**

1. **Use one payment service that covers both MTN and Orange**, not two direct contracts. Ask **pawaPay and dLocal at the same time**. Both cover both networks in both directions and can pay abroad in US dollars. dLocal says in writing that no local company is needed, but hides its prices. pawaPay publishes its prices and looks the better fit for a small platform, but does not say whether it takes a US company.
2. **Sign nothing until two answers are in writing:** the service accepts a small US company for Cameroon, and it names the approved institution that holds the money. Both may find Zebron too small: pawaPay marks Cameroon "Enterprise" and "Contact Sales to launch", and dLocal speaks mostly to large companies.
3. **Agree on receiving and sending together, but switch on receiving first.** Sending follows a few weeks later, with an administrator approving every payout.
4. **Shops and schools come last, and their money never passes through Zebron's account.** Holding it may need a licence.

**If both refuse:** the next route is a company in Cameroon, with Notch Pay or with MTN and Orange directly (section 5.5). That is a bigger decision, for a lawyer and an accountant.

**The routes compared**

| | pawaPay | dLocal | Notch Pay | MTN and Orange directly | Stripe |
| --- | --- | --- | --- | --- | --- |
| Receives MTN / Orange | Yes / Yes | Yes / Yes | Yes / Yes | Yes / Yes, two contracts | No |
| Sends MTN / Orange | Yes / Yes | Yes / Yes | Yes / Yes | Yes / Orange through an API: not confirmed | No |
| US company accepted | No rule against it found; **ask** | **Yes in general** ("without setting up a local entity"); Cameroon: ask | **No**, established in Cameroon only | Not found; **ask** | Not for Mobile Money in Cameroon |
| Fee to receive | 1.75% MTN, 1.77% Orange | Not published | 2.5% | MTN about 1%; Orange not published | – |
| Fee to send | 1.3% MTN, 2% Orange | Not published | 1% | MTN free; Orange not published | – |
| Monthly or setup fee | None on Standard; Cameroon may need Enterprise: **ask** | Not published; a minimum is possible | None | Not found | – |
| Money arrives | Bank in Cameroon 3 working days, abroad 5 | In USD, EUR or GBP; time: ask | Balance at once; out to Mobile Money in Cameroon only | Wallet in Cameroon, then a bank | – |
| Approval shown publicly | No; **ask** | Says "local licenses", unnamed; **ask** | Says unnamed "licensed partner institutions" | Yes, both on the treasury's list | – |
| Work for Zebron | One connection | One connection | One connection | Two connections | – |

**Questions only the owner can answer**

| # | Decision | Our recommendation |
| --- | --- | --- |
| 1 | May we prepare the questions in section 11 for you to send, to pawaPay and dLocal first? | Yes. You send them; Claude contacts nobody |
| 2 | Do receiving and sending go live on the same day, as you decided on 27 December 2026? | Sign for both together, switch on receiving first (section 9) |
| 3 | Does an administrator approve every payout? | Yes, and a second person above a limit you set |
| 4 | If no service accepts a US company, would you open a company in Cameroon? | Decide only after the written answers |
| 5 | When do you want to pay a lawyer and an accountant for the questions in section 7? | Before the first real payment; the quiz question before the first prize |
| 6 | Who pays the fee, Zebron or the customer? | Zebron: the published price stays the price paid |

**What we could not confirm:** which licence pawaPay and dLocal work under in Cameroon; whether any route accepts a US company as small as Zebron; the final text of the new regional payment regulation (reported adopted on 17 December 2026); and whether a free quiz with cash prizes needs an authorization.

**Cost, in short.** A 25,000 FCFA subscription would cost about 440 FCFA with pawaPay. Ten such customers a month: about 4,400 FCFA. No fixed monthly fee, if the Standard plan applies.

## 2. Purpose, scope and how to read the facts

**Purpose:** let the owner choose a route, and give whoever builds it a starting point.

**Covered:** MTN Mobile Money and Orange Money in Cameroon, for every Zebron application. **Not covered:** cards, other countries, the detailed design, and legal or tax advice.

**Audience:** the owner; platform administrators and developers.

**The owner's answers, 1 January 2027:** the company is registered in the United States; the letter drafted on 27 December 2026 was not sent, so no provider has been asked yet. Use the questions in section 11 instead of it.

**About the sources**

- All pages were read on **1 January 2027**. A date in brackets is the date of the page; "undated" means it shows none.
- Each source is marked **official** (the provider, the government or the law), **press**, or **third party**.
- "Not found" means no official page we could open says it. It does not mean no.
- We could not open `mtn.cm`, `beac.int`, CamPay's website, and the texts of the games decree, the 2027 finance law and the exchange regulation. Facts about these come from other sources and are marked.

## 3. Where money moves

### 3.1 Zebron's own money

| Flow | Who pays whom | Today | Amounts | How often |
| --- | --- | --- | --- | --- |
| Subscriptions (`/pricing`, Contract & Billing) | Organization → Zebron | **No online payment.** Prices are shown; end dates, receipts and reminders are not built. Only Organization is public; Till and Shop are hidden | 25,000 FCFA a month or 250,000 a year; setup 25,000 once. Hidden: 7,500 and 15,000 a month | Monthly or yearly. Number of payers: none yet |
| US subscriptions | Organization → Zebron | No online payment | $49 a month or $490 a year | As above; a job for Stripe, not Mobile Money |
| Donations (`/donate`) | Donor → Zebron | **Exists**, by card with Stripe (`createDonationCheckout`) | $1 to $10,000 | Not measured here |
| Course or certificate fees | Learner → Zebron | Do not exist; public courses are free | – | – |
| Quiz prizes | Zebron → winner | **Switched off.** Requests are recorded, and an administrator records a payment made by hand (`weekly-quiz-admin.ts`) | 500 FCFA a win; members may save up and redeem more | At most 5 wins a week, 260 a year |
| Rewards campaign | Zebron → member | Recorded by hand (`rewards.ts`). Off in the code's starting settings; not checked on zebron.org | 1,000 to 7,500 FCFA; top 10: 10,000 to 50,000 | Once, after a campaign |
| Refunds | Zebron → customer | Do not exist | Up to the subscription | Rare |
| Pay of Zebron's own employees | Zebron → employee | Does not exist | Not known | Monthly, later |

### 3.2 Other people's money

| Flow | Who pays whom | Today |
| --- | --- | --- |
| Zebron POS | Shopper → shop | The shopper pays **the shop's own** MTN or Orange account. The cashier types the reference from the SMS. On **Mobile money**, the manager compares each payment with the operator's statement and marks it **Verified** or **Disputed**. Nothing is checked automatically |
| School fees (EduCore) | Parent → school | The school receives the money; the bursar records it (cash, MTN, Orange, bank, cheque). Invented pupils only |
| Market | Buyer → seller | No payment, order or delivery through Zebron |
| Services and appointments | Customer → provider | A price can be shown; the customer pays the provider directly |
| Pay of an organization's employees | Organization → employee | Does not exist |

Amounts and frequency for this group are **not known**: there are no pilot shops or real schools yet.

**Why the separation matters.** Receiving payment for its own service makes Zebron an ordinary merchant. Collecting for a shop, a school or a seller and passing the money on looks like a payment service (section 7.1).

## 4. Route A: directly with MTN and Orange

| Point | MTN Cameroon | Orange Cameroon |
| --- | --- | --- |
| Receives | Yes: Collections [M1] | Yes: Web Payment [O1], merchant account [O2], "OM API" [O3] |
| Sends | Yes, through the API: Disbursements [M2] | Bulk payment by file [O4]. Through an API: **not confirmed**, ask |
| Company | Foreign company: **not found**. A Canadian company asked about Benin on MTN's forum (30 August 2026) and had no reply [M7] | The merchant must be registered and signed up "in its country of business" [O1]. Foreign company: **not found** |
| Papers | Shown only after signing in [M6]. MTN also asks for the client's own MTN SIM for sending [M2] | Trade register extract or what local law requires [O1]. Full list: ask |
| Fee to receive | "between 1%" (the page's own wording), set by type of business, can be negotiated [M1] | Not published: ask |
| Fee to send | Free, may change [M2] | Not found |
| Limits | 1,000,000 FCFA a transfer and 5,000,000 a payment, from search extracts of a page we could not open. Ask for the business limits | 1,000,000 a payment and 2,500,000 a day; 500,000 a transfer and 1,500,000 a day [O5]. Partners have their own limits, not published |
| Money arrives | In a collection account at MTN, at once; then to a bank. Time to the bank: not found [M1] | In a business wallet, then a bank [O2]. Time: not found |
| Money for sending | A separate account, filled in advance at partner banks in Cameroon [M2] | Not found |
| Currency | XAF (FCFA) | FCFA |
| Refunds | Functions exist [M4]; use in Cameroon: ask | By API: not found |
| Test environment | Yes, in **euros**; covers receiving, sending and refunds [M9] | Advertised [O3]; sending not confirmed |
| Documentation | Public and fairly complete, but scattered. The API address and sign-in method are changing (12 October 2026) [M8] | Little is public |
| Reliability | No public status page found. Press reported menu failures for several weeks (3 February 2026) [P1] | Claims 99.9% [O3]. Press reported an outage on 26 and 27 July 2025; some customers were debited, then refunded [P2] |

**For Zebron:** the lowest published fee and the clearest legal position, since both are on the treasury's list of approved payment institutions [R1]. But it means two contracts, two connections, two statements, and papers that suggest a local company. Not first for a US company.

## 5. Route B: one payment service for both

### 5.1 pawaPay

| Point | What its pages say |
| --- | --- |
| Receives and sends | MTN and Orange in Cameroon, both ways, in XAF [W1] |
| Fees | Receive 1.75% MTN, 1.77% Orange. Send 1.3% MTN, 2% Orange. Taxes extra [W2, W5] |
| Plan | Standard ("small businesses"): no setup or monthly fee [W3]. **The pages disagree:** the fee page marks both Cameroon networks "Enterprise" and "Contact Sales to launch" [W2]; the plans page describes Enterprise as for "large payments volumes" and does not list Cameroon among its Enterprise-only networks [W3] |
| Company and papers | Questionnaire about the company, markets and use [W3]. No rule asking for a Cameroonian company found. Exact papers: ask |
| Who is behind it | In Cameroon, KERRY PAYMENTS SARLU, Douala. The contract names no licence, but each side must share its licences within two working days when asked [W5] |
| Money arrives | Bank in Cameroon: 3 working days after the settlement request. Abroad: 5 [W4]. Paid on Mondays, weekly or less often, in EUR, USD or GBP abroad; at least $100 in all [W6]. A country may allow local settlement only: ask for Cameroon |
| Money for sending | One wallet per country for all networks [W3]. Money sent in advance is ready after 1 working day locally, 3 from abroad [W4]. Whether money received can pay for sending: ask |
| Limits | Set by network; no figures on the pages read. Ask |
| Refunds | Yes, with a fee [W3] |
| Test environment | Yes, free [W3] |
| Technical quality | The best we read: a payout sent twice with the same number is ignored the second time, messages are signed, status can be checked [W7, W8] |
| Several sellers | Allowed, with a contract and identity papers for each seller and a monthly report [W5] |
| Refuses | Unlicensed gambling and lotteries, and unlicensed money transfer [W9] |

### 5.2 Notch Pay

The clearest contract in Cameroon (1 November 2026) [N1].

- **Only for businesses, associations and sole traders established in Cameroon.** This rules it out for Zebron today.
- MTN and Orange both ways; 2.5% to receive, 1% to send; no monthly fee; minimum withdrawal 5,000 FCFA [N2].
- Money leaves only to Mobile Money accounts in Cameroon. No bank transfer is mentioned.
- The money is held by "licensed partner institutions" it does not name.
- It may hold money back for up to 180 days when activity looks risky; subscriptions are among the examples.
- Collecting for several sellers needs its written approval. Lotteries without authorization are forbidden.
- Signed messages, a test mode and a status page [N3].

### 5.3 The others

| Service | Why it is not first |
| --- | --- |
| dLocal | **Ask at the same time as pawaPay.** Lists MTN and Orange both ways [X1]. Works "without setting up a local entity" and pays in USD, EUR or GBP [X8, X9]. Prices are made for each customer and may include an exchange margin and minimums [X8]. Small platforms: not found |
| Flutterwave | Its payout list for Cameroon (17 December 2026) shows Orange but **not MTN** [X2]. 2% in, 1% out [X3] |
| Tranzak | Terms ask for residents of Cameroon, and refer to rules of the Reserve Bank of India [X4]. 3% to receive |
| Fapshi | 3% in, 0% out [X5]. Forbids collecting for several merchants, and its guide warns that **the same payout sent twice pays twice** [X6] |
| MeSomb | Publishes no fees; payouts to both networks not confirmed [X7] |
| CamPay | Website could not be opened; payouts not confirmed |
| CinetPay | **Avoid for now.** Press reports unpaid merchants after a cyberattack in September 2025; its head says most were repaid [P3]. Its site refused our visit |
| HUB2, Maviance (Smobilpay), Monetbil, Dohone, Onafriq, Thunes, Paystack, PayDunya, Peach | Sending and receiving on both networks in Cameroon not confirmed on the pages we could open |

**Stripe cannot do it.** Cameroon is not on its country list [S1], and it is absent from the bank payout countries [S2]. Stripe stays for donations, and can serve US subscriptions.

### 5.4 The warning about all payment services

- The treasury lists only **Orange Money Cameroun** and **Mobile Money Corporation (MTN)** as approved payment institutions [R1]. None of the services above is on it. Press reports at least one newer approval, so the list may be behind.
- That does not make them illegal: a service can work under an approved bank or institution. But it must **show this in writing**.
- In May 2025 the finance ministry gave unapproved platforms three months to comply and told businesses to stop working with them [P4]. In September 2026 the banking commission (COBAC) raised the customer money that passes through these services [P5].
- **The practical protection:** leave little money with the service, withdraw every week, and build so that the provider can be replaced.

### 5.5 Can a US company use each route, and how does the money reach the United States?

| Route | US company without a company in Cameroon | If not, what it would take | How the money reaches a US account |
| --- | --- | --- | --- |
| dLocal | **Yes in general**, for receiving and sending [X8, X9]. Cameroon and a small company: ask | – | dLocal changes the money and pays in USD on an agreed cycle [X9]. For sending, Zebron adds money in USD [X8] |
| pawaPay | **Not stated.** No rule against it found; its contract allows payment in the country the merchant chooses [W5] | Ask; perhaps the Enterprise plan | By bank in USD, 5 working days, from $100 [W4, W6]. Confirm that Cameroon and a US bank are included |
| Notch Pay | **No** [N1] | A business established in Cameroon. Whether a branch is enough: ask | Not directly. Mobile Money in Cameroon, then a bank there, then a transfer abroad (section 7.2) |
| MTN | **Not found** | Ask. A SIM and filling the account at banks in Cameroon are needed for sending [M2], so at least a person there | To a bank account [M1]; whether it may be abroad is not said. Otherwise a bank in Cameroon, then a transfer |
| Orange | **Not found.** "Country of business" [O1] suggests a local registration | Ask | To a bank [O2]; abroad not said. Otherwise as above |
| Flutterwave | Not found | Ask, after it confirms payouts to MTN | Not found |
| Stripe | The US company is welcome, but there is no Mobile Money in Cameroon | Nothing would change that | Direct. Useful for customers who pay by **card** |

**The ways to be present in Cameroon, if it comes to that** (all L and A)

| Way | What we found | Our view |
| --- | --- | --- |
| **A local company** (SARL) owned by the US company | The law sets the smallest capital at 100,000 FCFA [C1]. Set-up cost and time: only commercial sites give figures, and they disagree. It brings yearly accounts, taxes, a local address and a manager | The solid solution: opens Notch Pay, MTN and Orange. The local company sells to customers in Cameroon and sends its profit or a service fee to the US, with papers and possible taxes |
| **A branch** of the US company | It must become part of a local company after two years, or four with a ministry's exemption [C2] | Only a short step. Ask the providers whether they accept it |
| **A representative office** | It normally does no business of its own. The rules for Cameroon were not found | Probably cannot receive customers' payments |
| **A partner company** that receives for Zebron | It would hold Zebron's money and pass it on, which raises the licence question of section 7.1 | Not recommended |
| **A relative's or an employee's Mobile Money account** | – | **Never.** Personal limits, no proof of whose money it is, tax and fraud risks |

**Order to follow:** ask dLocal and pawaPay; then ask MTN and Orange in writing about a US company; only then study a local company. Do not create one before a provider says what it accepts.

## 6. What it would cost

Calculated from the published fees; taxes on fees are extra.

| Case | pawaPay | Notch Pay | MTN directly |
| --- | --- | --- | --- |
| One payment of 25,000 FCFA | 438 (MTN) or 443 (Orange) | 625 | about 250 |
| One payment of 250,000 FCFA | 4,375 or 4,425 | 6,250 | about 2,500 |
| 10 customers at 25,000 a month | about 4,400 a month | 6,250 | about 2,500 |
| One prize of 500 FCFA | 7 (MTN) or 10 (Orange) | 5 | 0 |
| 260 prizes a year (130,000 FCFA) | 1,690 to 2,600 a year | 1,300 | 0 |

- **dLocal** is not in the table because it publishes no price. Its offer may add an exchange margin and a minimum; compare the whole cost, not only the percentage.
- **Fixed monthly fee:** none published for pawaPay Standard or Notch Pay. For an Enterprise contract: ask.
- **Zebron's own running cost:** not priced. We expect it to be small next to the fees, because each payment is a few records and function runs (estimate). MTN directly asks for a fixed internet address for sending [M10], which would add a monthly cost.
- **The $100 minimum for a transfer abroad** is about 60,000 FCFA (at 600 FCFA to the dollar, an assumption): three subscriptions.
- **The winner pays too:** taking out 500 FCFA costs 54 FCFA at Orange [O5]. A third party gives the same amount for MTN.
- **VAT:** our Cameroon prices include 19.25%. In 25,000 FCFA, about 4,040 is VAT and 20,960 is income before other taxes.

## 7. Rules and risks

This is what we read, not legal advice. **L** = a lawyer must confirm, **A** = an accountant, **P** = the provider.

### 7.1 Licences

| Point | What we found | Who |
| --- | --- | --- |
| Zebron receives its own subscriptions | Looks like an ordinary merchant using an approved provider (our reading) | L |
| Zebron collects for shops, schools or sellers | Regulation 04/18/CEMAC/UMAC/COBAC reserves payment services for approved institutions, and the authority may close anyone else (articles 3, 5, 84) [L1]. Passing on other people's money looks like one (our reading) | L |
| A new regulation | Press reports its adoption on 17 December 2026; **we did not find the text** [P6]. The July 2026 draft put services that collect for others under approval, with capital of 100 million FCFA [P7] | L |
| Prize points saved by members | They are money Zebron owes. Whether any payment rule applies is not found | L |

### 7.2 Moving money out of Cameroon

Regional exchange rules ask for the origin of the money and papers such as contracts and invoices. Transfers above 100 million FCFA are declared 30 days before [R2]. A law firm's note of 2019 describes lighter papers below 1 million FCFA a month; we saw it only in search results. Whether a US company may hold a merchant wallet: **not found (L, P)**. So every payment needs an invoice from the first day.

### 7.3 Taxes (A)

| Tax | What we found |
| --- | --- |
| Tax on Mobile Money transfers | 0.2% since 2022 [T1], plus 4 FCFA per transaction since 2025 [T2]. Whether it applies to paying a merchant is unclear. Who bears it on a prize: ask the provider |
| VAT 19.25% | Foreign online platforms must register, collect and pay it [T3] |
| Tax on foreign digital companies | Since 2026: applies above **1,000 users, customers or accounts** in Cameroon in a year, **or** about 50 million FCFA of sales there [T4]. 3% of sales according to the government's note on the bill [T5]. **It may concern Zebron even before the first payment:** count the accounts in Cameroon |
| Prizes | The 2027 finance law brings 5% withheld on winnings from games of chance, according to a tax office presentation [T6]. Whether our quiz counts: L and A |
| United States | Not studied. Ask the company's accountant |

### 7.4 Identity, data and consumers

- **Identity checks:** the provider checks Zebron's owners and papers. Zebron checks that a winner's number is theirs.
- **Personal data:** Law 2024/017 asked for compliance by 23 June 2026 [D1]. A consultancy says prior authorization is needed to process data and to send it abroad, and also that the law may not reach companies based abroad [D2] (**L**). Payment numbers and records are personal data: keep little, and never a PIN. The record of processing (ZEB-PLT-SEC-002), the privacy policy (ZEB-PLT-SEC-004) and the terms (ZEB-PLT-POL-001) must be updated before launch.
- **Consumers:** the e-commerce law 2010/021 asks for the seller's identity, full price and refund terms before payment, and gives 15 days to withdraw from a service unless it started earlier at the customer's request (articles 15, 20, 22) [L2]. How this applies to organizations: L.

### 7.5 Quiz prizes

- Law 2015/012 and its decree put commercial, entertainment and online games under **authorization** and occasional lotteries under **declaration**; penalties include prison and fines [G1]. We could not read the law itself.
- **Not found:** any exception for free entry or for contests of knowledge.
- A **draw** among right answers looks most like a lottery. A ranking by score looks safer. Neither is confirmed (**L**).
- pawaPay and Notch Pay both refuse unlicensed lotteries. Describe the prizes honestly when applying.
- Our own plan gives players aged 15 to 17 airtime or data only. Airtime was not found in these payout services, so **those prizes stay by hand**.
- Prizes stay off. Only the owner turns them on.

### 7.6 What can go wrong

| Risk | Protection |
| --- | --- |
| Sent, but no confirmation | The payment stays **Waiting**. The server asks the provider again. Nobody pays again until the provider says it failed |
| Paid twice | One number per payment, made before anything is sent, and used for every retry. One open payment per invoice |
| Wrong number when sending | Show the name when the provider offers it; the winner confirms the number. Notch Pay says an executed transfer cannot be reversed [N1]. Assume the same everywhere |
| Customer paid the wrong amount | The amount comes from the invoice on the server, never from the browser |
| False confirmation | Check the signature, then ask the provider. A message alone never marks a payment as paid |
| Fake SMS or a false Zebron page | "Zebron never asks for your PIN or a code" on every payment page. The customer approves on their own phone |
| A stolen administrator account | Limits per payout and per day, a second approval above a limit, a small balance, and an email to the owner for each payout |
| The provider stops or is closed | Little money left there, weekly withdrawals, and a provider that can be replaced |
| Poor internet or an outage | The page can be closed: the result arrives by notification. A short delay never pauses an organization |

## 8. How it would fit in Zebron (outline)

```mermaid
flowchart LR
  A[Application: subscription, prize, later a shop or school] --> B[Zebron payment service on the server]
  B --> C[Payment provider]
  C --> D[MTN or Orange]
  C -- signed message --> B
  B -- asks for the status --> C
  B --> E[Payment records, receipts, audit log]
```

- **One payment service for all applications,** in Cloud Functions. An application asks "collect this invoice" or "pay this prize"; it never speaks to the provider. The provider's part is separate, so it can be replaced.
- **Records the browser cannot change.** Only functions write them. The payer sees their own; administrators see what their role allows. A correction is a new record; nothing is erased.
- **States:** Created → Waiting → Paid, Failed or Expired. Payouts: Asked → Approved → Sent → Paid or Failed. Refunds are payouts linked to the first payment.
- **Receipt** with number, date, amount and VAT, in French or English.
- **Subscriptions** need their own work: invoice, end date, reminder, extra days, then a pause. Data is never deleted for a late payment. The customer approves each payment; we found no official page on automatic monthly payments in Cameroon.
- **Payouts:** one person prepares, an administrator approves. The server refuses anything above the limits or to an unconfirmed number. One switch stops all payouts.
- **Daily comparison** with the provider's statement. A difference makes an alert and is settled by a person.
- **Audit log:** who asked, approved, refunded or changed a limit, and when.
- **Keys** in Secret Manager, separate for staging and production, entered only by the owner. Never in chat, code or a document.
- **Staging** uses the test environment only.

**The till when the internet is down**

- Selling continues. As today, the customer pays the shop's own number and the cashier types the reference. The sale stays **Recorded**.
- When the connection is back, the server compares it with the payments received. It becomes **Verified**, or stays for the manager to check.
- **A screenshot or an SMS on the customer's phone is never proof.** The cashier looks at the shop's own phone.
- Automatic confirmation works only online. The screen must say which of the two it is.

## 9. Recommendation and phases

**Why not start both on the same day.** The owner decided on 27 December 2026 that receiving and sending start together. The evidence supports **choosing and signing** for both together. It speaks for **switching on receiving first**:

- Prizes are off and wait for the games question.
- At most 5 prizes a week can be paid by hand.
- A mistake in receiving can be refunded; money sent to a wrong number may be lost.
- Receiving tests the records and the daily comparison before money goes out.

This is a recommendation. The decision is the owner's.

| Phase | What | Needed from the owner | Done when |
| --- | --- | --- | --- |
| **0. Answers** | Send the questions, compare the replies | Send them; bring back written answers, a price list and a sample contract | The approval and the US company are confirmed in writing |
| **1. Receive subscriptions** | Invoice, payment, receipt, reminders; staging, then one friendly organization | Choose the provider and open the account; enter the keys; lawyer and accountant; refund rule and extra days | 20 test payments, and a month with no unexplained difference |
| **2. Send: refunds, then prizes** | Approval, limits, stop switch | Name who approves; set the limits; decide on the quiz after the legal answer | 10 small payouts to our own numbers, including failures |
| **3. Shops** | The till confirms payments into **the shop's own account** | Pilot shops; the new regulation read by a lawyer | The same day's total on the till and the shop's statement |
| **4. Schools** | Parents pay into **the school's own account** | The lawyer's view on EduCore | As for shops |
| **Later** | Market, appointments, pay of employees | A new decision for each. Holding money until delivery needs legal advice first | – |

**Phase 3 depends on an unanswered question:** can each shop have its own account with the provider, paid out straight to the shop? If the money must pass through Zebron's wallet, we stop.

**Until then:** prizes stay off or are paid by hand, and a first customer can pay as agreed with the owner, with an invoice.

**What would change the recommendation**

| If... | Then... |
| --- | --- |
| One of pawaPay and dLocal refuses a small US company, or asks for a high fixed fee | Take the other. If both do, study a company in Cameroon |
| It does not name its approved institution | Do not sign |
| MTN and Orange both accept a US company in writing | Compare again: cheaper and better protected, but twice the work |
| Zebron opens a company in Cameroon | Notch Pay, MTN and Orange all become possible |
| The new regulation forbids or limits these services | Go directly to MTN and Orange |
| Zebron collects several million FCFA a month | The difference in fees may justify direct contracts |

## 10. Roles

| Role | Responsibility |
| --- | --- |
| Owner | Chooses, signs, opens accounts, enters keys, sets limits, turns on prizes |
| Platform administrator | Approves payouts and refunds, settles differences |
| Developer or AI assistant | Builds and tests on staging; never sees keys |
| Lawyer, accountant | Confirm the points marked L and A |

## 11. Questions to send to each provider

Ready to copy. They replace the letter of 27 December 2026. Fill in the brackets yourself. Do not send identity papers, and sign nothing, at this stage.

### English

> Hello,
>
> Our company is registered in the United States and runs an online platform used in Cameroon. We would like to receive subscription payments and send small payments (refunds, prizes) with MTN Mobile Money and Orange Money in Cameroon. Could you please answer in writing?
>
> 1. Do you accept a company registered in the United States for Cameroon? Which documents do you need, and how long does it take?
> 2. Which approved institution or bank holds the money in Cameroon? Please give its name and approval number.
> 3. Can we receive and send with both MTN and Orange today, under one contract?
> 4. What are your fees to receive, to send and to refund? Is there a setup fee, a monthly fee or a minimum volume?
> 5. Which taxes are added, and who declares them?
> 6. What are the limits per payment, per day and per month?
> 7. When and in which currency do we receive our money? Can it go to a bank account in the United States?
> 8. Can the money we receive be used for sending? If not, how do we add money?
> 9. What happens if a number is wrong, or a payment stays without confirmation? Can we see the recipient's name first?
> 10. Do you accept small prizes for a free educational quiz? Under which conditions?
> 11. Can each shop or school have its own account and receive its money directly, without it passing through us?
> 12. Do you have a test environment for receiving and sending, signed notifications and a daily statement?
> 13. Was your service with MTN or Orange interrupted in the last 12 months? What support do you offer?
>
> Please send your price list and a sample contract.
>
> [Name, role, contact]

**For MTN, add:** Is the 1% fee fixed? Are refunds and the name check active in Cameroon?
**For Orange, add:** Is sending through an API available? Which product do you recommend, Web Payment or OM API?
**For pawaPay, add:** Is Cameroon open on the Standard plan? What are the "additional requirements"?
**For dLocal, add:** Do you accept a small platform with a few dozen payments a month? Is there a minimum, and what is your exchange margin?

### Français

> Bonjour,
>
> Notre société est enregistrée aux États-Unis et gère une plateforme en ligne utilisée au Cameroun. Nous souhaitons recevoir des paiements d'abonnement et envoyer de petits montants (remboursements, prix) avec MTN Mobile Money et Orange Money au Cameroun. Pourriez-vous répondre par écrit aux questions suivantes ?
>
> 1. Acceptez-vous, pour le Cameroun, une société enregistrée aux États-Unis ? Quels documents demandez-vous, et combien de temps cela prend-il ?
> 2. Quel établissement agréé ou quelle banque détient l'argent au Cameroun ? Merci d'indiquer son nom et son numéro d'agrément.
> 3. Peut-on aujourd'hui recevoir et envoyer avec MTN et Orange, dans un seul contrat ?
> 4. Quels sont vos frais pour recevoir, envoyer et rembourser ? Y a-t-il des frais d'installation, des frais mensuels ou un volume minimum ?
> 5. Quelles taxes s'ajoutent, et qui les déclare ?
> 6. Quelles sont les limites par paiement, par jour et par mois ?
> 7. Quand et dans quelle devise recevons-nous notre argent ? Peut-il être versé sur un compte bancaire aux États-Unis ?
> 8. L'argent reçu peut-il servir aux envois ? Sinon, comment alimenter le compte ?
> 9. Que se passe-t-il si un numéro est faux, ou si un paiement reste sans confirmation ? Peut-on voir d'abord le nom du bénéficiaire ?
> 10. Acceptez-vous de petits prix pour un quiz éducatif gratuit ? À quelles conditions ?
> 11. Chaque commerce ou école peut-il avoir son propre compte et recevoir son argent directement, sans passer par nous ?
> 12. Avez-vous un environnement de test pour recevoir et envoyer, des notifications signées et un relevé quotidien ?
> 13. Votre service avec MTN ou Orange a-t-il été interrompu au cours des 12 derniers mois ? Quelle assistance proposez-vous ?
>
> Merci de nous envoyer votre grille tarifaire et un modèle de contrat.
>
> [Nom, fonction, contact]

**Pour MTN, ajouter :** Le taux de 1 % est-il fixe ? Les remboursements et la vérification du nom sont-ils actifs au Cameroun ?
**Pour Orange, ajouter :** L'envoi par API est-il disponible ? Quel produit conseillez-vous, Web Payment ou OM API ?
**Pour pawaPay, ajouter :** Le Cameroun est-il ouvert avec l'offre Standard ? Quelles sont les « exigences supplémentaires » ?
**Pour dLocal, ajouter :** Acceptez-vous une petite plateforme, avec quelques dizaines de paiements par mois ? Y a-t-il un minimum, et quelle est votre marge de change ?

## 12. Limits and open questions

- No provider has confirmed anything. Prices and terms can change.
- Press and third-party facts are leads, not proof.
- No customer article or training guide was written, because nothing is built. They come with phase 1.

## 13. Sources

All read on 1 January 2027. Undated unless a date is given.

| Ref. | Page | Kind |
| --- | --- | --- |
| M1 | https://momoapi.mtn.com/Cameroon_Collection_productDetails | Official |
| M2 | https://momoapi.mtn.com/Cameroon_Disbursement_productDetails | Official |
| M4 | https://momoapi.mtn.com/content/html_widgets/i5xpi.html | Official |
| M6 | https://momodevelopercommunity.mtn.com/momo-api-production-q-a-7/what-are-the-requirements-for-going-live-238 (28 November 2024) | Official forum |
| M7 | https://momodevelopercommunity.mtn.com/momo-api-production-q-a-7/mtn-momo-collections-production-access-for-a-canadian-saas-company-508 (30 August 2026) | Official forum |
| M8 | https://momodevelopercommunity.mtn.com/product-updates (12 October 2026) | Official |
| M9 | https://momodeveloper.mtn.com/api-documentation/testing | Official |
| M10 | https://momoapi.mtn.com/content/html_widgets/2jjmc.html | Official |
| O1 | https://developer.orange.com/apis/om-webpay | Official |
| O2 | https://orangemoney.orange.cm/fr/om-partenaires/partenaire-commercial.html | Official |
| O3 | https://orangemoneybusiness.orange.cm/services/om-api | Official |
| O4 | https://orangemoney.orange.cm/fr/om-partenaires/paiement-de-masse.html | Official |
| O5 | https://orangemoney.orange.cm/fr/tarification-orange-money.html | Official |
| W1 | https://docs.pawapay.io/v2/docs/providers | Official |
| W2 | https://pawapay.io/fees | Official |
| W3 | https://pawapay.io/plans | Official |
| W4 | https://pawapay.io/settlement-timelines | Official |
| W5 | https://pawapay.io/merchant-terms-of-service | Official |
| W6 | https://docs.pawapay.io/dashboard/finances/settlements.md | Official |
| W7 | https://docs.pawapay.io/v2/api-reference/payouts/initiate-payout.md | Official |
| W8 | https://docs.pawapay.io/v2/docs/signatures.md | Official |
| W9 | https://pawapay.io/prohibited-business-activity | Official |
| N1 | https://notchpay.co/policies/merchant-agreement (1 November 2026) | Official |
| N2 | https://notchpay.co/pricing | Official |
| N3 | https://developer.notchpay.co/get-started/webhooks/verify.md and https://status.notchpay.co | Official |
| X1 | https://docs.dlocal.com/docs/cameroon and https://docs.dlocal.com/docs/cameroon-payouts-v3 (8 September 2026) | Official |
| X2 | https://developer.flutterwave.com/v4/docs/mobile-money-1 (17 December 2026) | Official |
| X3 | https://flutterwave.com/cm/pricing | Official |
| X4 | https://tranzak.net/terms-of-service and https://tranzak.net/pricing | Official |
| X5 | https://fapshi.com/en/pricing | Official |
| X6 | https://docs.fapshi.com/en/api-reference/endpoint/payout.md and https://docs.fapshi.com/en/guides/getting-started/activate-account.md | Official |
| X7 | https://docs.mesomb.com/development and https://mesomb.com/terms-and-conditions | Official |
| X8 | https://dlocal.com/our-solution/payouts/ | Official |
| X9 | https://dlocal.com/our-solution/payins/ | Official |
| S1 | https://stripe.com/global | Official |
| S2 | https://docs.stripe.com/global-payouts/recipient-requirements.md | Official |
| R1 | https://dgtcfm.cm/en/approved-payment-institutions/ | Government |
| R2 | https://dgtcfm.cm/en/?p=7517 | Government |
| L1 | https://www.sgg.cg/txts-droit-reg/cemac-reglement-2018-04-services-paiement.pdf (21 December 2018) | Law |
| L2 | https://www.mincommerce.gov.cm/sites/default/files/documents/loi-n-2010-021-du-21-decembre-2010-regissant-le-commerce-electronique-au-cameroun.pdf | Law |
| C1 | https://douala.eregulations.org/media/-2016-decembre-2016-fixant-22417.pdf (Law 2016/014, 14 December 2016) | Law (copy on a government site) |
| C2 | https://blog.avocats.deloitte.fr/obligation-de-filialisation-des-succursales-en-afrique-prevue-par-le-droit-ohada-enjeux-juridiques-et-fiscaux/ | Law firm |
| T1 | https://blog.avocats.deloitte.fr/les-specificites-de-la-taxe-sur-les-transferts-dargent-au-cameroun/ (2 February 2022) | Law firm |
| T2 | https://minfi.gov.cm/wp-content/uploads/2025/01/expose_DGI.pdf (January 2025) | Government |
| T3 | https://impots.cm/sites/default/files/documents/FICHE%20TVA.pdf (April 2025) | Government |
| T4 | https://blog.avocats.deloitte.fr/cameroun-les-principales-innovations-de-la-loi-de-finances-pour-2026/ (24 March 2026) | Law firm |
| T5 | https://www.dgb.cm/wp-content/uploads/2025/12/Expose-des-Motifs_LF-2026_fr.pdf (December 2025) | Government, on the bill |
| T6 | https://lefisk.cm/telecharger/document/lf-2027-mesures-fiscales-dgi | Tax office presentation on a third-party site |
| D1 | https://lexafrica.com/2025/10/cameroon-data-protection-law-compliance/ (October 2025) | Law firm |
| D2 | https://techhiveadvisory.africa/insights/operationalising-cameroons-data-protection-law-a-review-of-key-provisions-and-impacts | Consultancy |
| G1 | https://www.legal500.com/intelligence/cameroon/media-telecoms-it-entertainment/online-gambling-in-cameroon (12 July 2023) | Law firm |
| P1 | https://www.237online.com/cameroun-mtn-mobile-money-ussd-panne/ (3 February 2026) | Press |
| P2 | https://www.digitalbusiness.africa/orange-cameroun-rembourse-ses-clients-apres-une-panne-majeure-transparence-et-reactivite-saluees/ (30 July 2025) | Press |
| P3 | https://techcabal.com/2026/02/01/cinetpay-cyberattack/ (1 February 2026, seen in search results only) | Press |
| P4 | https://www.financialafrik.com/2025/05/21/cameroun-le-gouvernement-ouvre-la-chasse-aux-fintechs-illegales/ (21 May 2025) | Press |
| P5 | https://notreafrik.com/cobac-mobile-money-agregateurs/ (30 September 2026) | Press |
| P6 | https://droitmediasfinance.com/index.php/actualites/droit-tech-fintech/1476-cemac-reforme-reglementaire-les-reglements-communautaires-sur-les-services-de-paiement-et-la-mise-a-lindex-des-clients-defaillants-enfin-adoptes (20 December, about the meeting of 17 December 2026) | Press |
| P7 | https://ecomatin.net/la-cobac-veut-doubler-le-capital-minimum-des-operateurs-de-mobile-money-et-creer-un-statut-pour-les-fintechs (22 July 2026) | Press |

## 14. Related documents

- `docs/CAMEROON-PLATFORM-PLAN.md` (ZEB-PLT-STR-001): payments in the roadmap
- ZEB-PLT-STR-002: the weekly quiz and its prizes
- ZEB-EDU-ARC-002: online payment of school fees (phase G)
- `docs/PROFESSIONAL-NETWORK-PLAN.md`: payments between members (phase 5)
- ZEB-PLT-SEC-002, ZEB-PLT-SEC-004, ZEB-PLT-POL-001: data and terms to update before launch

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2027-01-01 | Zebron platform team (written with Claude) | First draft, for the owner's decision |
| 0.2 | 2027-01-01 | Zebron platform team (written with Claude) | Section 5.5: whether each route takes a US company, what else it would take, and how the money reaches the United States. dLocal is now asked at the same time as pawaPay |
| 0.3 | 2027-01-01 | Zebron platform team (written with Claude) | Correction from the owner: the letter of 27 December 2026 was not sent |
| 0.4 | 2027-01-01 | Zebron platform team (written with Claude) | The owner accepted step 1, subscriptions paid by hand, for staging ("Yes, start step 1"): ZEB-PLT-ARC-010. No provider is connected |
