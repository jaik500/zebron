import { check, forLanguage, mc, ms, num, ord, text, tip } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("en");

export default {
  order: 4,
  id: "sales-bd-objections-negotiation-closing",
  title: "Objections, Negotiation, Closing and Getting Paid",
  summary: "Course 4 of 7 in the Zebron Sales and Business Development Program. Handle objections, negotiate without giving your margin away, close, agree payment terms and collect, and keep customers coming back.",
  description:
    "\"It's too expensive.\" \"I'll think about it.\" \"I'll pay at the end of the month.\" This course prepares you for the moments that decide a sale in Cameroon: objections, bargaining, closing, agreeing payment (cash, mobile money, deposits, credit), collecting what you are owed and turning one sale into a long relationship.\n\nEach module ends with a real-problem exercise. Businesses and people in the examples are fictional.",
  level: "intermediate",
  cover: "sunrise",
  outcomes: [
    "Handle price, trust, timing and authority objections with a clear method",
    "Prepare a negotiation: goals, walk-away point, alternatives and concessions to trade",
    "Close confidently and agree clear, written payment terms",
    "Manage credit risk, follow up late payments and know the legal routes",
    "Retain customers through follow-up, service and repeat offers",
  ],
  skills: ["Objection handling", "Negotiation", "Closing", "Credit and collections", "Customer retention"],
  quiz: {
    name: "Sales and BD 4: Objections, Negotiation and Closing",
    slug: "sales-bd-objections-negotiation-closing",
    description: "Objections, negotiation, closing, payment terms, collections and retention in Cameroon.",
    tags: ["sales", "negotiation", "objections", "closing", "collections", "Cameroon"],
  },
  topics: [
    { key: "objections", name: "Objection handling", description: "Types of objections and the listen-acknowledge-explore-respond method." },
    { key: "negotiation", name: "Negotiation", description: "Preparation, walk-away point, alternatives, trading concessions, bargaining." },
    { key: "closing", name: "Closing, payment and retention", description: "Closing, payment terms, credit, collections, follow-up and loyalty." },
  ],
  modules: [
    {
      id: "objections",
      title: "Handling Objections",
      lessons: [
        {
          id: "objection-method",
          title: "A Method for Objections",
          minutes: 7,
          blocks: [
            text(`
              ## Objections are information

              An objection tells you what stands between the customer and a yes. Most fall into five kinds: **price** ("too expensive"), **trust** ("I don't know your company"), **need** ("I don't need it"), **timing** ("not now") and **authority** ("I must ask my boss / my husband / the board").

              ## Listen, acknowledge, explore, respond

              1. **Listen** to the end without interrupting.
              2. **Acknowledge:** "I understand, it's an important amount."
              3. **Explore:** find the real concern. "Too expensive compared with what?" "What would you need to see to be sure?"
              4. **Respond** to the real concern: value, proof, options, terms.
              5. **Check:** "Does that answer your concern?"

              The first objection is often not the real one. "I'll think about it" can mean "I'm not sure it works", "I don't have the money until Friday" or "I need my partner's agreement".
            `),
            tip("Never argue with an objection. Ask a question about it."),
            check("A customer says \"I'll think about it.\" What is the best first response?", ["\"OK, bye.\"", "\"Of course. To help you think, what are you still unsure about?\"", "\"The price goes up tomorrow.\"", "\"You'll regret it.\""], 1, "Explore the real concern behind a vague objection, politely and without pressure."),
          ],
        },
        {
          id: "common-objections",
          title: "Common Objections in Cameroon",
          minutes: 8,
          blocks: [
            text(`
              ## "It's too expensive" / "C'est cher"

              Explore: compared with what, and for what budget? Then respond with **value** (savings, durability, guarantee), **options** (a smaller size, a basic version), or **terms** (a deposit and balance, payment at month-end with an agreement). Lower the price only as a trade (lesson 3).

              ## "The man in the market sells it cheaper"

              Check whether it is the same thing: genuine or counterfeit, the same quantity, warranty, delivery, after-sales service. Explain the difference honestly; never insult a competitor.

              ## "I don't know you"

              Offer proof: customers they know, your shop or office, your registration, a trial order, a guarantee, payment on delivery for the first order.

              ## "I'll pay later" / "Je vais payer à la fin du mois"

              This is a payment request, not a no. Decide based on your credit rules (module 3): a deposit, a written due date, or a smaller first order.

              ## "I must ask my boss"

              Help them sell for you: a short summary, the quote, a value calculation, and ask whether you can meet the decision-maker together.
            `),
            tip("Keep a list of the ten objections you hear most, with your best answer to each. Update it every month."),
            scenarioCheck("A trader at Marché Central says your rice is more expensive than another supplier's by 1,000 FCFA per 25 kg bag. You know your bags are full weight and the other supplier's are often underweight.", "What is the best response?", ["Call the other supplier a thief", "Acknowledge the price difference, then offer to weigh both bags in front of her so she can compare what she really gets", "Drop your price by 1,500 FCFA at once", "Tell her to buy from the other supplier"], 1, "Proof of real value answers the price objection without insulting anyone or giving away margin."),
            exercise({
              title: "My objection playbook",
              situation: "You lose sales at the objection stage and do not know what to say.",
              diagnose: ["For two weeks, write down every objection you hear, word for word, and whether you won the sale.", "Group them into price, trust, need, timing and authority."],
              plan: ["For the five most common, write an exploring question and a response (value, proof, option or terms)."],
              act: ["Use your playbook for the next two weeks."],
              measure: ["Compare how many sales you won after an objection before and after.", "Keep the answers that work and rewrite the others."],
            }),
          ],
        },
      ],
    },
    {
      id: "negotiation",
      title: "Negotiation",
      lessons: [
        {
          id: "preparing-negotiation",
          title: "Preparing a Negotiation",
          minutes: 8,
          blocks: [
            text(`
              ## Before you negotiate, decide

              - **Your goal:** the price and terms you aim for.
              - **Your walk-away point:** the lowest price or worst terms you accept. Below it, you lose money or take too much risk. Know your costs (Course 5) to set it.
              - **Your alternative:** what you do if there is no deal (another customer, keeping the stock). A good alternative makes you calmer and stronger.
              - **Their likely position:** their needs, their alternatives, their deadlines.
              - **What you can trade:** delivery, quantity, payment timing, packaging, training, warranty.

              ## Trade, don't give

              Never give a concession for nothing. Link it to something you get: *"I can do 4,500 instead of 5,000 per carton **if** you take 50 cartons and pay half now."*

              ## Concessions that cost you little

              Delivery on your usual route, a free sample, an extra week of warranty, a flexible delivery date may be worth a lot to the customer and cost you little. Price cuts come straight out of your margin.
            `),
            tip("Write your walk-away price before the meeting, not during it."),
            scenarioCheck("A supermarket buyer in Yaoundé asks for a 10% discount on your juice. Your margin is 15%, and the supermarket would be your biggest customer.", "What is the best approach?", ["Give 10% immediately to win the account", "Offer a smaller discount in exchange for a larger order, a good shelf position or faster payment, staying above your walk-away point", "Refuse to discuss price", "Accept 10% and reduce the juice quality"], 1, "Trade concessions for value and keep above your walk-away point; reducing quality secretly is dishonest."),
          ],
        },
        {
          id: "negotiating-in-practice",
          title: "Bargaining, Companies and Written Terms",
          minutes: 8,
          blocks: [
            text(`
              ## Bargaining in markets

              In many markets bargaining is expected and friendly. Start with a fair price you can justify, leave yourself some room, move in small steps, and keep the relationship warm ("For you, as a regular customer…"). If you always accept the first counter-offer, customers learn to push harder.

              ## Negotiating with companies

              Companies negotiate on **total cost and terms**: price, delivery times, payment days (30, 60, 90), penalties, warranty, after-sales service. A 30-day payment term has a cost for you (your cash is tied up), so treat it as a concession.

              ## Stay ethical

              No lies about costs or other offers, no pressure tricks, no secret payments to the other side's staff. Hard bargaining on the issues, respect for the people.

              ## Put it in writing

              Confirm the agreement in writing the same day: a signed quote, an order form (*bon de commande*), a contract for larger deals, or at least a WhatsApp or email message with the items, price, quantities, delivery date and payment terms, and the customer's "OK". Under OHADA business law, which applies in Cameroon and 16 other states, contracts between traders can be proven by any means, but a clear written record avoids most disputes.
            `),
            tip("End every negotiation with: \"Let me confirm what we agreed…\", then send it in writing."),
            scenarioCheck("After an hour of bargaining, a hardware store owner in Bafoussam agrees verbally to buy 200 bags of cement at your price, delivered Friday, payment half on delivery and half in 15 days.", "What should you do now?", ["Shake hands and leave", "Summarise the terms aloud, then send them in writing (order form or WhatsApp) and ask him to confirm", "Deliver at once without any record", "Raise the price now that he has agreed"], 1, "A written confirmation of items, price, delivery and payment terms prevents disputes."),
            exercise({
              title: "Negotiate my next big order",
              situation: "A large customer wants a lower price and longer payment terms, and you fear losing them.",
              diagnose: ["Calculate your cost and margin per unit and your walk-away price.", "List your alternatives if there is no deal."],
              plan: ["List what you can trade (quantity, delivery, payment timing, packaging) and what each costs you.", "Write your opening offer and two possible trades."],
              act: ["Negotiate, trading every concession for something in return.", "Confirm the deal in writing the same day."],
              measure: ["Compare the final margin with your goal and walk-away point.", "Note which concession the customer valued most."],
            }),
          ],
        },
      ],
    },
    {
      id: "closing-payment",
      title: "Closing, Getting Paid and Keeping Customers",
      lessons: [
        {
          id: "closing-payment-terms",
          title: "Closing and Payment Terms",
          minutes: 8,
          blocks: [
            text(`
              ## Signs the customer is ready

              Questions about delivery, colours, quantities or payment; nodding; asking someone else's opinion; going back to the price after agreeing on value.

              ## Ways to close

              - **Direct:** "Shall I prepare the order for 30 cartons?"
              - **Choice:** "Do you prefer delivery on Tuesday or Thursday?"
              - **Summary:** "You get A, B and C for 480,000 FCFA, delivered Friday. Shall we go ahead?"
              - **Trial:** "Let's start with 10 cartons this week."

              Avoid fake pressure ("the price goes up tomorrow" when it does not). Customers who feel tricked do not come back.

              ## Agree how you will be paid

              Decide before you deliver:

              - **Cash or mobile money on delivery:** safest for new customers; confirm the payment in your own account.
              - **Deposit and balance:** for orders you make or import specially, for example 50% at order.
              - **Credit:** only for known customers, with a written limit and due date (next lesson).
              - **Invoice and transfer:** for companies and public bodies, with all the documents they need to pay.
            `),
            tip("Ask for the order. Many sellers lose sales simply because they never ask."),
            check("\"Do you prefer delivery on Tuesday or Thursday?\" is a…", ["Direct close", "Choice close", "Trial close", "Price objection"], 1, "It offers a choice between two ways of saying yes."),
            scenarioCheck("A tailor in Nkongsamba orders 120 school uniforms made to measure for a private school, total 1,800,000 FCFA. You have never worked with this school.", "Which payment terms are best?", ["Full payment after delivery", "A deposit at order (for example 50%) to cover materials, and the balance at delivery, in writing", "No agreement: you trust schools", "Full payment in cash only, no receipt"], 1, "A deposit protects you on a made-to-measure order; written terms and receipts protect both sides."),
          ],
        },
        {
          id: "collections-retention",
          title: "Credit, Collections and Retention",
          minutes: 9,
          blocks: [
            text(`
              ## Credit rules

              Late payment is one of the biggest problems for Cameroonian businesses. Set rules before you give credit:

              - Credit only to customers with a **good payment history** with you, starting small.
              - A **credit limit** per customer and a **due date** for every invoice, in writing.
              - **Stop new credit** when a customer is overdue.
              - Never give more credit than you can afford to lose.

              ## Collecting

              1. A friendly **reminder** a few days before the due date.
              2. On the due date, a call: "I'm calling about invoice 045 for 350,000 FCFA due today. How would you like to pay, MoMo or transfer?"
              3. After the due date: firm reminders, a visit, a **written payment plan** if they are in difficulty.
              4. Last resort: a formal demand letter and the legal route. OHADA has a Uniform Act on **simplified recovery procedures**; a lawyer or bailiff (*huissier*) can advise you.

              Stay polite and professional; never threaten or shame a customer publicly. Keep a record of every promise to pay.

              ## Retention

              Keeping a customer costs much less than finding a new one. Call after delivery to check satisfaction, solve problems fast, remember what they buy and when, offer the next order before they run out, thank loyal customers, and ask for feedback.
            `),
            tip("Every Monday, look at your list of who owes you money, oldest first, and call the top five."),
            scenarioCheck("A customer in Bertoua owes you 600,000 FCFA, now 45 days late. He says business is slow and he wants another delivery on credit.", "What is the best response?", ["Deliver again on credit to keep him happy", "Pause new credit, propose a written plan to pay the 600,000 FCFA in instalments, and supply new goods only for cash or mobile money until he is up to date", "Post his name on Facebook as a bad payer", "Send someone to take goods from his shop"], 1, "Protect your cash, help him pay with a realistic written plan, and stay legal and respectful."),
            exercise({
              title: "Get paid what I am owed",
              situation: "Customers owe you money and some invoices are months old.",
              diagnose: ["List every unpaid invoice: customer, amount in FCFA, due date, days late.", "Note which customers are regularly late and why."],
              plan: ["Write credit rules (who, limit, due date, when credit stops).", "Plan a reminder and call schedule, and a payment-plan template."],
              act: ["Call every overdue customer this week and agree a date or plan, in writing."],
              measure: ["Track the total owed and the average days late each week for a month.", "Note how much you collected."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // objections
    ms("objections", "medium", "Which are common kinds of objection? Select all that apply.", ["Price", "Trust", "Timing", "Weather forecast"], [0, 1, 2], "Price, trust, need, timing and authority are the main kinds."),
    ord("objections", "medium", "Put the objection method in order.", ["Listen", "Acknowledge", "Explore the real concern", "Respond", "Check"], "Listen, acknowledge, explore, respond, then check."),
    mc("objections", "easy", "What is the best attitude to an objection?", ["Argue until the customer agrees", "Treat it as information and ask a question about it", "Ignore it", "Lower the price at once"], 1, "Objections show what stands in the way; explore them."),
    mc("objections", "medium", "\"Too expensive\". What is a good exploring question?", ["\"Why are you so cheap?\"", "\"Compared with what?\"", "\"Do you want it or not?\"", "\"Everybody else pays it.\""], 1, "Find what the customer is comparing with and what budget they have."),
    tf("objections", "medium", "\"I'll pay at the end of the month\" is usually a request about payment terms, not a refusal.", true, "Treat it as a payment question and apply your credit rules."),
    scn("objections", "medium", "A new customer in Kumba says: \"I don't know your company. How do I know you will deliver?\"", "What is the best response?", ["\"Trust me.\"", "Offer proof: names of customers she knows, your shop address and registration, and payment on delivery for the first order", "Demand full payment in advance", "End the conversation"], 1, "A trust objection is answered with proof and lower risk."),
    scn("objections", "hard", "A director says he must ask the board before buying your 4,000,000 FCFA security system. The board meets in two weeks.", "What should you do?", ["Wait two weeks without contact", "Give him a one-page summary, the quote and the value calculation, ask what the board will want to know, and offer to present to them", "Offer a 30% discount if he decides today", "Go around him to a board member"], 1, "Help your contact sell internally and try to reach the decision-makers with him."),
    // negotiation
    mc("negotiation", "easy", "What is a walk-away point?", ["The best price you hope for", "The lowest price or worst terms you will accept", "The exit of the shop", "The customer's budget"], 1, "Below it, the deal is not worth doing."),
    mc("negotiation", "medium", "Which is the best way to give a concession?", ["Give it at the start to show goodwill", "Trade it for something: a larger order, faster payment, a longer contract", "Give it whenever the customer frowns", "Never give any concession"], 1, "Trade, don't give."),
    mc("negotiation", "medium", "Why is a 60-day payment term a concession for the seller?", ["It is not", "The seller's cash is tied up and the risk of non-payment grows", "It raises the price", "It is illegal"], 1, "Credit costs the seller cash and risk."),
    num("negotiation", "hard", "You sell a carton at 5,000 FCFA with a cost of 4,250 FCFA. A customer asks for 4,500 FCFA. What will your margin per carton be, in FCFA?", 250, 0, "4,500 − 4,250 = 250 FCFA, a third of your original 750 FCFA margin."),
    tf("negotiation", "easy", "Lying about another customer's offer to pressure a buyer is acceptable negotiation.", false, "Hard bargaining is fine; lies are not."),
    scn("negotiation", "medium", "A buyer wants a lower price on 100 bags of fertiliser. Delivery to her village is on your usual Thursday route and costs you almost nothing extra.", "What is the best concession?", ["A 15% price cut", "Free delivery on Thursday in exchange for keeping your price", "Free fertiliser", "Accept payment in six months"], 1, "Offer a concession that is valuable to her and cheap for you, and keep your price."),
    scn("negotiation", "medium", "You agreed a deal by phone with a company in Douala: 500 cartons at 4,800 FCFA, delivery in 10 days, payment at 30 days.", "What should you do immediately?", ["Nothing until delivery", "Send a written confirmation of every term (order form, email or WhatsApp) and ask for their confirmation or purchase order", "Increase the quantity", "Deliver half"], 1, "Written confirmation of items, price, delivery and payment prevents disputes."),
    // closing
    mc("closing", "easy", "Which is a buying signal?", ["The customer looks at the time and leaves", "The customer asks when you can deliver", "The customer stops answering", "The customer says they bought elsewhere"], 1, "Questions about delivery or payment show the customer is getting ready."),
    mc("closing", "medium", "\"You get A, B and C for 480,000 FCFA, delivered Friday. Shall we go ahead?\" is a…", ["Summary close", "Trial close", "Objection", "Gatekeeper question"], 0, "It summarises the deal and asks for the decision."),
    ms("closing", "medium", "Which credit rules are sound? Select all that apply.", ["A credit limit per customer", "A due date on every invoice, in writing", "Stop new credit when a customer is overdue", "Give credit to every new customer to win them"], [0, 1, 2], "Credit is for known customers, with limits and due dates."),
    mc("closing", "medium", "A customer is 30 days late. Which action is appropriate?", ["Shame him on social media", "Call politely, agree a payment date or written plan, and pause new credit", "Take goods from his shop", "Forget the debt"], 1, "Firm, polite follow-up and a written plan; never illegal or humiliating actions."),
    tf("closing", "medium", "OHADA has a Uniform Act on simplified procedures for recovering debts, which a lawyer can use when a customer will not pay.", true, "OHADA's Uniform Act organises simplified recovery procedures and enforcement."),
    mc("closing", "easy", "Why does retention matter?", ["Keeping a customer usually costs much less than finding a new one", "It does not", "The law requires it", "It raises prices"], 0, "Repeat customers bring sales and referrals at low cost."),
    scn("closing", "hard", "A long-standing customer in Ngaoundéré, always on time for three years, asks for 30 days' credit for a 900,000 FCFA order because of a temporary cash problem. Your credit limit for him is 1,000,000 FCFA and he owes nothing now.", "What is the best answer?", ["Refuse all credit", "Agree within his limit, with the due date and amount in writing, and follow up before the due date", "Ask for double the price", "Agree to 120 days with no paperwork"], 1, "He is within your rules and has a good history: give credit, in writing, and follow up."),
    scnMs("closing", "medium", "You deliver 50 bags of rice to a new customer who pays by MTN Mobile Money.", "Which steps protect you? Select all that apply.", ["Check the payment has arrived in your own account before unloading", "Give a receipt or delivery note with the amount and reference", "Accept the customer's screenshot as proof", "Record the payment in your sales sheet"], [0, 1, 3], "Confirm in your own account, document, record; screenshots can be fake."),
  ],
};
