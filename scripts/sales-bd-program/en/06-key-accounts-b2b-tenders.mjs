import { check, forLanguage, mc, ms, num, ord, text, tip } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("en");

export default {
  order: 6,
  id: "sales-bd-key-accounts-b2b",
  title: "Key Accounts, B2B and Public Tenders",
  summary: "Course 6 of 7 in the Zebron Sales and Business Development Program. Manage and grow key accounts, sell to companies (documents, long cycles, payment terms) and bid for public contracts in Cameroon honestly and correctly.",
  description:
    "A few large customers often bring most of a business's revenue, and companies and public bodies buy differently from individuals. This course covers key account management, selling to companies (supplier files, purchase orders, invoices, 30 to 90-day payments), and public procurement in Cameroon: where tenders are published, the main procurement methods, how to read a tender file and bid, and how to stay clear of corruption.\n\nPublic procurement information is limited to what official sources (MINMAP and ARMP) confirm; always read the tender file and the official texts for each bid. Each module ends with a real-problem exercise. Businesses and people in the examples are fictional.",
  level: "advanced",
  cover: "sunrise",
  outcomes: [
    "Identify key accounts and write an account plan",
    "Grow key accounts while managing the risk of depending on them",
    "Sell to companies: supplier documents, purchase orders, invoices and payment terms",
    "Find and read public tenders in Cameroon and prepare a compliant bid",
    "Bid with integrity and recognise corruption risks",
  ],
  skills: ["Key account management", "B2B sales", "Public procurement", "Bid preparation", "Business integrity"],
  quiz: {
    name: "Sales and BD 6: Key Accounts, B2B and Tenders",
    slug: "sales-bd-key-accounts-b2b",
    description: "Key accounts, selling to companies, and public tenders in Cameroon (MINMAP, ARMP, COLEPS).",
    tags: ["sales", "key accounts", "B2B", "public procurement", "tenders", "Cameroon"],
  },
  topics: [
    { key: "accounts", name: "Key accounts", description: "The 80/20 rule, account plans, relationship maps, growth and dependence risk." },
    { key: "b2b", name: "Selling to companies", description: "Supplier files, purchase orders, invoices, payment terms, long cycles." },
    { key: "tenders", name: "Public tenders", description: "Cameroon's procurement code, MINMAP, ARMP, COLEPS, methods, bids and integrity." },
  ],
  modules: [
    {
      id: "key-accounts",
      title: "Key Accounts",
      lessons: [
        {
          id: "identifying-key-accounts",
          title: "Identifying and Planning Key Accounts",
          minutes: 8,
          blocks: [
            text(`
              ## The 80/20 rule

              In many businesses, about **20% of customers bring about 80% of revenue** (the proportion varies). These are your **key accounts**, together with customers that could become that big. They deserve more time, a plan and often a dedicated person.

              Rank customers by revenue and margin over the last 12 months, and add the growth potential and strategic value (a famous name that brings others, a new sector or region).

              ## An account plan

              For each key account, one or two pages:

              1. **The customer:** business, goals, challenges, how they buy, budget cycle.
              2. **Relationship map:** everyone who influences purchases (users, technicians, purchasing, finance, director), their attitude to you (supporter, neutral, opponent) and who in your company knows each one.
              3. **What they buy from you and from competitors** (your share of their spending).
              4. **Goals for the year:** revenue, new products, new sites.
              5. **Actions:** meetings, proposals, service improvements, with dates and owners.
              6. **Risks:** a key contact leaving, late payments, a competitor's offer.
            `),
            tip("Never depend on one contact in a key account. Know at least three people there."),
            check("Why is a relationship map useful for a key account?", ["It replaces the contract", "It shows everyone who influences purchases and how each sees you", "It lists your competitors' prices", "It is required by law"], 1, "Big accounts have many influencers; the map shows whom to work with."),
            scenarioCheck("Your biggest customer, a brewery depot in Douala, buys everything through one purchasing officer you know well. You hear he is moving to another company next month.", "What should you do first?", ["Nothing: the account is safe", "Meet his manager and the new officer soon, with your contact's help, and strengthen links with users and finance", "Follow him to his new company and drop the depot", "Offer a big discount to the depot at once"], 1, "Widen the relationship before the only contact leaves; that protects the account."),
          ],
        },
        {
          id: "growing-key-accounts",
          title: "Growing Key Accounts and Managing Dependence",
          minutes: 8,
          blocks: [
            text(`
              ## Grow by serving

              - **Regular reviews:** every quarter, meet to review deliveries, quality, problems, payments and next needs.
              - **Service levels:** agree delivery times, response times and who to call, and keep them.
              - **More of their spending:** offer products they buy elsewhere, new sites or regions where they operate.
              - **Ideas:** bring ways to save money or sell more; key accounts value suppliers who help them grow.

              ## The risk of depending on one customer

              If one customer brings 50% of your revenue, losing it, or a long delay in its payments, can sink your business. Watch the share of your top customers and keep developing others. With big customers who pay late, negotiate deposits, staged payments or shorter terms, and never let the amount owed exceed what you can survive losing.

              ## Fair treatment

              Key accounts get better service and sometimes better prices for volume, but **never secret personal benefits** for their staff. Keep everything in the company-to-company agreement.
            `),
            tip("Calculate each month: what share of your revenue comes from your largest customer? Above about a third, plan to diversify."),
            check("One customer brings 45% of your revenue. What is the main risk?", ["None: big customers are always safe", "Losing it, or a long delay in its payments, could sink the business", "You will have too much cash", "Your prices are too low"], 1, "High dependence on one customer is a serious risk; keep developing others."),
            scenarioCheck("A cleaning company in Yaoundé earns 60% of its revenue from one bank, which now pays 90 days late. The company struggles to pay salaries.", "What is the best plan?", ["Drop the bank immediately", "Negotiate monthly invoicing with shorter terms or staged payments with the bank, follow up invoices strictly, and win other clients to reduce dependence", "Ask staff to wait for their salaries until the bank pays", "Lower prices for the bank to keep it happy"], 1, "Protect cash with the key account and reduce dependence by developing others."),
            exercise({
              title: "Plan my most important customer",
              situation: "One or two customers bring most of your sales, and you manage them day by day without a plan.",
              diagnose: ["Rank customers by revenue and margin for the last 12 months; calculate the share of the top three.", "For your largest, draw the relationship map and list what they buy from competitors."],
              plan: ["Write a two-page account plan: goals, actions with dates, risks.", "Plan one action to reduce your dependence on this customer."],
              act: ["Hold a review meeting with the customer this quarter and carry out the first two actions."],
              measure: ["Track revenue, payment days and the number of contacts you know in the account.", "Track the top customer's share of revenue each month."],
            }),
          ],
        },
      ],
    },
    {
      id: "b2b",
      title: "Selling to Companies",
      lessons: [
        {
          id: "b2b-documents-process",
          title: "Supplier Files, Orders and Invoices",
          minutes: 8,
          blocks: [
            text(`
              ## Becoming a supplier

              Many companies keep a **list of approved suppliers**. To join it you usually provide a supplier file: company registration (for example the trade register, RCCM), your taxpayer identification number (NIU), bank details, a tax situation certificate when asked, references and product documents. Keep these up to date and ready to send: an expired document can cost you a deal.

              ## The paperwork of a sale

              1. **Request for quotation** from the customer.
              2. Your **quote** (devis / proforma).
              3. The customer's **purchase order** (*bon de commande*): do not deliver large orders without it.
              4. **Delivery note** (*bon de livraison*), signed at delivery.
              5. **Invoice** (*facture*) matching the order and delivery exactly, with the details the customer's accountant needs.
              6. **Payment** by transfer or cheque, often 30, 60 or 90 days after the invoice.

              Invoices are often paid late because a document is missing or does not match. Check before you send.

              ## Long sales cycles

              Company purchases can take weeks or months: budgets, several approvals, trials. Keep in touch with useful information, track every opportunity in your pipeline, and know the customer's budget calendar.
            `),
            tip("Ask the customer's accountant once: \"What must be on our invoice for you to pay it on time?\" Then do it every time."),
            scenarioCheck("You delivered 3,000,000 FCFA of IT equipment to a company in Douala two months ago. The accountant says your invoice cannot be paid because it shows a different quantity from the purchase order.", "What should you do?", ["Wait: they will pay eventually", "Check the order, delivery note and invoice, issue a corrected invoice matching the order and delivery, and confirm with the accountant what else is needed", "Threaten to take the equipment back", "Send the same invoice again"], 1, "Invoices must match the order and delivery; fixing the document is the fastest way to be paid."),
          ],
        },
        {
          id: "b2b-relationships-terms",
          title: "B2B Relationships, Contracts and Payment Terms",
          minutes: 8,
          blocks: [
            text(`
              ## Contracts

              For regular or large supplies, a written contract or framework agreement sets prices (and how they may change), volumes, delivery, quality, payment terms, penalties, warranty and how disputes are resolved. Under OHADA's Uniform Act on General Commercial Law, which applies in Cameroon, sales between businesses follow common rules; get legal advice for large contracts.

              ## Payment terms and cash

              A 60-day term on a 10,000,000 FCFA order means you finance your customer for two months. Plan your own cash: can you pay your suppliers and staff meanwhile? Options: a deposit, staged payments, a shorter term in exchange for a small discount, or financing from your bank.

              ## Relationships in B2B

              Companies buy from people too. Be reliable, solve problems quickly, keep promises, and build relationships at several levels. Gifts: follow the customer's policy (many companies forbid gifts to their buyers); small, open, branded items are usually acceptable; cash or valuable personal gifts to influence a purchase are not.
            `),
            tip("Before accepting long payment terms, calculate how much cash you need to carry the customer until they pay."),
            scenarioCheck("A Douala mining services company offers you a one-year contract to supply safety boots: 4,000,000 FCFA a month, paid 90 days after invoice. Your own suppliers want payment in 30 days.", "What is the main risk and the best response?", ["No risk: it's a big contract", "You would finance about three months of supplies (around 12,000,000 FCFA) before the first payment; negotiate shorter terms or staged payments, or arrange financing before signing", "Refuse all company customers", "Sign, then deliver less to save cash"], 1, "Long payment terms create a cash gap; solve it before signing, never by breaking the contract."),
            exercise({
              title: "Get paid faster by companies",
              situation: "Your company customers pay late and you spend hours chasing invoices.",
              diagnose: ["List your company customers with average days to pay.", "For the three slowest, find out why: missing documents, approval steps, cash problems."],
              plan: ["Create a checklist of what each customer needs on invoices and with deliveries.", "Choose one change in terms: deposit, staged payments, a small discount for early payment."],
              act: ["Apply the checklist to every invoice and propose the new terms to the slowest customers."],
              measure: ["Track average days to pay and the total owed each month."],
            }),
          ],
        },
      ],
    },
    {
      id: "public-tenders",
      title: "Public Tenders in Cameroon",
      lessons: [
        {
          id: "public-procurement-basics",
          title: "How Public Procurement Works",
          minutes: 9,
          blocks: [
            text(`
              ## The rules and the institutions

              Public purchases in Cameroon follow the **Public Contracts Code**, instituted by **Decree No. 2018/366 of 20 June 2018**. Two institutions matter most to a supplier:

              - **MINMAP** (*Ministère des Marchés Publics*, Ministry of Public Contracts), whose main role is to organise and supervise the public procurement system (minmap.cm).
              - **ARMP** (*Agence de Régulation des Marchés Publics*, the Public Contracts Regulatory Agency), which publishes the **Journal des Marchés Publics (JDM)** and public procurement information (armp.cm). ARMP also issues a **Certificat de Non Exclusion (CNE)**.

              The e-procurement platform referred to by ARMP and MINMAP as **COLEPS** is at marchespublics.cm.

              ## Procurement methods

              Notices published by ARMP include categories such as **national and international calls for tenders** (*appels d'offres national / international*), **restricted calls for tenders** (*appel d'offres restreint*), **direct agreement** (*gré à gré*) and **requests for quotations** (*demande de cotation*). Which method applies, and the conditions, are set by the Code; read it and the notice for each case.

              ## The tender file

              Each call for tenders has a **tender file** (*dossier d'appel d'offres*, DAO). It sets everything: who may bid, the administrative documents required, the technical specifications, how to present the financial offer, any bid security, the deadline and place (or platform) for submission, and how bids are evaluated. **A bid that misses one required document or arrives late can be rejected**, however good the price.
            `),
            tip("Read the whole DAO twice and make a checklist of every document and requirement before you write anything."),
            check("Which institution publishes the Journal des Marchés Publics (JDM)?", ["MINMAP", "ARMP", "The Ministry of Trade", "BEAC"], 1, "ARMP, the Public Contracts Regulatory Agency, publishes the JDM."),
            scenarioCheck("A young IT company in Yaoundé wants to bid for a ministry's call for tenders for computers. It has never bid before and the deadline is in three weeks.", "What should it do first?", ["Call a ministry official to ask for help winning", "Get the tender file, read it fully, and list every document, specification and deadline it must meet", "Prepare the lowest price it can and send it", "Wait for the next tender"], 1, "Compliance with the DAO decides whether the bid is even considered; start with a full checklist."),
          ],
        },
        {
          id: "bidding-with-integrity",
          title: "Preparing a Bid and Bidding with Integrity",
          minutes: 9,
          blocks: [
            text(`
              ## Preparing the bid

              1. **Decide whether to bid:** can you deliver the specification, on time, at a price that covers your full cost, with the cash to wait for payment?
              2. **Collect the administrative documents** early: some take days or weeks to obtain.
              3. **Technical offer:** answer every requirement in the order of the DAO, with proof (catalogues, certificates, references, CVs of staff).
              4. **Financial offer:** use the format required, check every figure and total, include taxes as required.
              5. **Check and submit:** use a checklist, have a second person review, and submit before the deadline in the way the DAO says.

              ## After the bid

              Results are published or communicated as the DAO and the Code provide. If you lose, ask for the reasons where the rules allow and improve your next bid. If you win, deliver exactly what was contracted: performance on public contracts builds the references you need for the next ones.

              ## Integrity

              Never offer money, gifts or favours to officials or evaluators, never agree prices with competitors, never submit false documents. These are crimes and can lead to exclusion from public contracts and prosecution. Cameroon's National Anti-Corruption Commission (*Commission Nationale Anti-Corruption*) works against corruption. If someone asks you for a bribe, refuse, keep a record, and report it through the official channels.

              Plan for payment times on public contracts: payment follows the approval of documents and can take time. Make sure your cash can carry the contract.
            `),
            tip("A good public contract delivered well is worth more than three won by shortcuts: references and a clean record are your best assets."),
            scenarioCheck("While preparing a bid for a council's supply of school benches, a person claiming to be close to the evaluation committee offers to 'guarantee' your success for 10% of the contract value.", "What should you do?", ["Accept: the contract is large", "Refuse, keep a written record of the approach, report it through official channels, and compete on a compliant, well-priced bid", "Negotiate the percentage down to 5%", "Ask a competitor to share the cost"], 1, "This is a solicitation of a bribe; refuse, record, report and bid honestly."),
            exercise({
              title: "Prepare my first public bid",
              situation: "Your business could supply a public body (a council, hospital, school or ministry) but has never bid.",
              diagnose: ["Find current notices on armp.cm (JDM) or the COLEPS platform in your sector.", "For one notice, get the DAO and list every requirement you meet and do not meet."],
              plan: ["Make a document checklist with how long each takes to obtain, and a timetable back from the deadline.", "Calculate your full cost, the price you would bid and the cash you need until payment."],
              act: ["Prepare a complete bid file (even if you decide not to submit it this time) and have someone check it against the DAO."],
              measure: ["Count missing items found by the check.", "Note what you will prepare in advance for the next tender."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // accounts
    mc("accounts", "easy", "What does the 80/20 rule suggest about customers?", ["All customers bring the same revenue", "A small share of customers often brings most of the revenue", "80% of customers pay late", "20% of products are always unprofitable"], 1, "Often about 20% of customers bring about 80% of revenue."),
    ms("accounts", "medium", "What belongs in a key account plan? Select all that apply.", ["The customer's goals and how they buy", "A relationship map", "Goals, actions and risks", "Your personal holiday plans"], [0, 1, 2], "A plan covers the customer, the relationships, goals, actions and risks."),
    mc("accounts", "medium", "Why should you know several people in a key account?", ["To have more people to invite to parties", "So the account is not lost when one contact leaves", "Because one contact is never enough to sign", "It is not necessary"], 1, "Depending on one contact is a major risk."),
    num("accounts", "medium", "Your total revenue is 50,000,000 FCFA and your largest customer brings 20,000,000 FCFA. What percentage of revenue does it represent?", 40, 0, "20,000,000 ÷ 50,000,000 = 40%."),
    tf("accounts", "medium", "Giving secret personal benefits to a key account's staff is an acceptable way to keep the account.", false, "Benefits belong in the company-to-company agreement, never as secret personal gifts."),
    scn("accounts", "medium", "A key account, a supermarket chain, has had three late deliveries from you this quarter and is unhappy.", "What should you do?", ["Wait for them to forget", "Request a review meeting, explain the causes honestly, present a corrective plan with dates and agree how you will report on it", "Offer a large discount without fixing the cause", "Blame your transporter in front of them"], 1, "Own the problem, fix the cause and agree how progress will be shown."),
    scn("accounts", "hard", "Your largest customer, 55% of revenue, asks for a 15% price cut and 120-day payment terms, or it will switch supplier.", "What is the best response?", ["Accept everything to keep the customer", "Calculate the impact on margin and cash, negotiate trades (volume, contract length, staged payments) within your walk-away point, and speed up winning other customers", "Refuse to discuss", "Cut quality quietly to afford the discount"], 1, "Negotiate within your limits and reduce dependence; secretly reducing quality is dishonest."),
    // b2b
    ord("b2b", "medium", "Put the documents of a company sale in order.", ["Request for quotation", "Quote (devis)", "Purchase order", "Delivery note", "Invoice", "Payment"], "Request, quote, order, delivery, invoice, payment."),
    mc("b2b", "easy", "What is a bon de commande?", ["A delivery note", "The customer's purchase order", "A receipt", "A tax return"], 1, "The bon de commande is the customer's purchase order."),
    mc("b2b", "medium", "Why are invoices to companies often paid late?", ["Companies never pay", "A document is missing or does not match the order and delivery", "Invoices must be handwritten", "Payment is always 180 days"], 1, "Mismatched or missing documents block approval and payment."),
    ms("b2b", "medium", "What may a company ask for in a supplier file? Select all that apply.", ["Company registration (for example RCCM)", "Taxpayer identification number (NIU)", "Bank details and references", "Your competitors' customer lists"], [0, 1, 2], "Registration, tax number, bank details and references are typical."),
    num("b2b", "hard", "You supply 5,000,000 FCFA a month to a customer who pays 60 days after each monthly invoice. Roughly how much money will the customer owe you at any time, in FCFA?", 10000000, 0, "About two months of supplies: 2 × 5,000,000 = 10,000,000 FCFA."),
    tf("b2b", "medium", "Many companies forbid their buyers from accepting gifts; suppliers should follow the customer's policy.", true, "Respect the customer's gift policy; small open branded items are usually the most that is acceptable."),
    scn("b2b", "medium", "A Douala logistics company wants to add you to its approved suppliers and asks for your documents. Your tax certificate expired last month.", "What should you do?", ["Send the expired one and hope", "Renew it quickly, send the complete file as soon as possible and tell the company when to expect it", "Change the date on the old certificate", "Refuse to join the list"], 1, "Keep documents valid; altering a document is fraud."),
    // tenders
    mc("tenders", "medium", "Which decree instituted Cameroon's Public Contracts Code?", ["Decree No. 2018/366 of 20 June 2018", "Decree No. 1990/001", "Law No. 2020/100", "There is no code"], 0, "Decree No. 2018/366 of 20 June 2018 instituted the Public Contracts Code."),
    mc("tenders", "easy", "What is the main role of MINMAP?", ["Collecting customs duties", "Organising and supervising the public procurement system", "Issuing the currency", "Registering companies"], 1, "MINMAP, the Ministry of Public Contracts, organises and supervises public procurement."),
    mc("tenders", "medium", "What is the DAO?", ["A tax form", "The tender file that sets the rules, documents and specifications of a call for tenders", "A bank guarantee", "A company register"], 1, "The dossier d'appel d'offres sets everything for the bid."),
    ms("tenders", "medium", "Which are procurement methods listed in ARMP's notices? Select all that apply.", ["National call for tenders (appel d'offres national)", "Restricted call for tenders (appel d'offres restreint)", "Request for quotations (demande de cotation)", "Auction by text message"], [0, 1, 2], "ARMP's categories include national and international calls, restricted calls, gré à gré and requests for quotations."),
    tf("tenders", "easy", "A bid missing a required document or arriving after the deadline can be rejected even if its price is the lowest.", true, "Compliance with the tender file comes first."),
    mc("tenders", "medium", "Which is a sound reason not to bid for a public contract?", ["The DAO is long", "You cannot deliver the specification on time or carry the cash until payment", "The buyer is a public body", "Other companies will bid"], 1, "Bid only when you can deliver and finance the contract."),
    scn("tenders", "hard", "Two competitors suggest that the three of you agree in advance who will submit the lowest price on a hospital tender, and share the work afterwards.", "What should you do?", ["Join the agreement to reduce risk", "Refuse: agreeing bids with competitors is illegal collusion; prepare your own independent bid", "Join but submit a slightly lower price secretly", "Withdraw from public tenders forever"], 1, "Bid rigging is illegal and leads to exclusion and prosecution. Bid independently."),
    scnMs("tenders", "medium", "You are preparing a bid for a council's supply of office furniture with a deadline in 10 days.", "Which steps are right? Select all that apply.", ["Build a checklist of every document and requirement in the DAO", "Start obtaining administrative documents that take time", "Have a second person check the file against the DAO before submission", "Ask a council employee to change the specifications to fit your products"], [0, 1, 2], "Prepare thoroughly and honestly; asking officials to tailor specifications is corruption."),
  ],
};
