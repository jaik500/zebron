import { check, mc, ms, num, ord, text, tf, tip } from "../lib/program-helpers.mjs";
import { balance } from "./balance.mjs";

export default balance({
  order: 5,
  id: "marketing-sales-negotiation-service",
  title: "Sales, Negotiation and Customer Service",
  summary: "Course 5 of 9 in the Zebron Marketing and Digital Marketing Program. Find and qualify prospects, run a sales conversation, handle objections, negotiate win-win, close with mobile money, and keep customers with great service.",
  description:
    "Marketing brings people to the door; sales and service turn them into loyal customers. This course covers prospecting and outreach (including field visits to schools, churches, associations and businesses), the sales conversation, handling objections, negotiating without giving away your margin, closing and taking payment by MTN MoMo or Orange Money, customer service on WhatsApp and by phone, complaints, and simple customer records (CRM).\n\nAll businesses and people in the examples are fictional.",
  level: "intermediate",
  cover: "navy",
  outcomes: [
    "Find and qualify prospects and plan outreach visits",
    "Run a needs-based sales conversation and handle objections",
    "Negotiate win-win while protecting margin",
    "Close sales and take mobile money payments safely",
    "Deliver service that turns complaints into loyalty, and keep simple customer records",
  ],
  skills: ["Prospecting", "Consultative selling", "Objection handling", "Negotiation", "Customer service", "CRM"],
  quiz: {
    name: "Marketing: Sales, Negotiation and Customer Service",
    slug: "marketing-sales-negotiation-service",
    description: "Prospecting, the sales conversation, objections, negotiation, closing, service and CRM.",
    tags: ["marketing", "sales", "negotiation", "customer service", "crm", "outreach", "cameroon"],
  },
  topics: [
    { key: "selling", name: "Prospecting and selling", description: "Finding prospects, outreach visits, the sales conversation and objections." },
    { key: "negotiation", name: "Negotiation and closing", description: "Win-win negotiation, concessions, closing and mobile money payments." },
    { key: "service", name: "Customer service and retention", description: "Service standards, complaints, CRM and loyalty." },
  ],
  modules: [
    {
      id: "selling",
      title: "Prospecting and the Sales Conversation",
      lessons: [
        {
          id: "prospecting",
          title: "Finding and Qualifying Prospects",
          minutes: 8,
          blocks: [
            text(`
              ## The sales funnel

              **Suspects** (everyone who might fit) → **prospects** (people who fit your target) → **qualified leads** (they have the need, the money and the authority to decide, and some urgency) → **customers** → **repeat customers and referrers**.

              ## Where to find prospects

              - **Referrals** from happy customers (the best source; always ask).
              - **Communities**: churches, mosques, njangi groups, alumni and hometown associations, parents' associations.
              - **Field outreach**: markets, business districts (Bonanjo, Akwa, Bastos), schools and universities, trade fairs.
              - **Online**: Facebook groups, LinkedIn for companies, people who message your page.

              ## Qualifying: BANT

              **B**udget (can they pay?), **A**uthority (do they decide, or who does?), **N**eed (do they have the problem you solve?), **T**iming (when?). Spend most time on leads that pass all four.

              ## Planning an outreach visit

              Before: research the organisation, the right contact and their likely needs; prepare a short pitch, flyers or a one-page sheet (French and English), and a way to sign up (QR code or short link). During: introduce yourself and the company, ask questions, listen, leave a clear next step. After: send a thank-you message the same day and record the visit.
            `),
            tip("Ask every satisfied customer: \"Who else do you know who could benefit from this?\" Referrals close faster."),
            check("In BANT, the A stands for…", ["Attention", "Authority to decide", "Advertising", "Amount"], 1, "Authority: is this person the decision-maker?"),
            check("Scenario: You have one day for outreach in Bonanjo. You have 40 contacts: some are interns, some are managers who choose suppliers. Who should you visit first?", ["Whoever is closest","The managers who have the need, budget and authority (BANT)","Only the interns","Nobody: send flyers"], 1, "Qualify leads and spend time where decisions are made."),
          ],
        },
        {
          id: "sales-conversation",
          title: "The Sales Conversation and Objections",
          minutes: 9,
          blocks: [
            text(`
              ## Consultative selling

              1. **Open**: greet respectfully, introduce yourself, ask permission for a few minutes.
              2. **Discover**: ask open questions about their situation, problems and goals. Listen more than you speak (aim for the customer talking most of the time).
              3. **Present**: link your offer to *their* needs, using benefits and proof: "You said parents complain about long queues; with our app they pay fees by MoMo from home."
              4. **Handle objections**.
              5. **Close**: ask for the decision or a clear next step.
              6. **Follow up**.

              ## Features, advantages, benefits

              **Feature**: what it is ("solar panel 100 W"). **Advantage**: what it does ("charges by day, lights 3 rooms at night"). **Benefit**: what it means for this customer ("your children can study after dark without paying for kerosene").

              ## Handling objections: LAER

              **Listen** fully; **Acknowledge** ("I understand, price matters"); **Explore** ("Compared with what?"); **Respond** with facts, proof or an option. Common objections: price ("too expensive"), trust ("is it real?"), timing ("after the end of the month"), need ("we already have one"). An objection is often a request for more information.
            `),
            tip("Never argue with a customer. Ask a question instead: \"What would make this the right choice for you?\""),
            check("\"Your children can study after dark without buying kerosene\" is a…", ["Feature", "Advantage", "Benefit", "Objection"], 2, "It states what the product means for this customer."),
            check("Scenario: A school director says: \"Your app is too expensive.\" What is the best reply?", ["\"OK, I'll cut 30%.\"","\"I understand. Compared with what you use now, what would make it worth it for you?\"","\"No, it's cheap.\"","Leave"], 1, "Acknowledge and explore before responding."),
          ],
        },
      ],
    },
    {
      id: "negotiation",
      title: "Negotiation and Closing",
      lessons: [
        {
          id: "negotiating",
          title: "Negotiating Win-Win",
          minutes: 8,
          blocks: [
            text(`
              ## Prepare

              Know your **target** (what you hope for), your **walk-away point** (the lowest you accept) and your **BATNA**: your *best alternative to a negotiated agreement* (what you do if there is no deal). A strong BATNA gives you confidence.

              ## Trade, don't give

              Never give a concession for nothing. Trade it: "I can reduce the price by 5% **if** you order 50 units and pay half in advance." Useful things to trade: quantity, payment speed, delivery, length of contract, a testimonial or referral.

              ## Interests, not positions

              A school says "We will only pay 500,000 FCFA" (position). The real interest may be fitting the budget before the end of the term. Paying in three instalments may meet the interest without cutting your price.

              ## In markets and with distributors

              Bargaining is normal in many markets. Start with a price that leaves room, stay friendly, and make each concession smaller than the last, so the buyer sees you are reaching your limit. With distributors and companies, put the final agreement in writing.
            `),
            tip("Silence is a tool. After stating your price, stop talking and let the other side respond."),
            check("What is your BATNA?", ["Your best alternative if no agreement is reached", "The customer's budget", "The highest possible price", "A type of discount"], 0, "BATNA = best alternative to a negotiated agreement."),
            check("Scenario: A distributor asks for 10% off on a 30-carton order. Your walk-away is 5%. What is the best response?", ["Give 10% at once","Offer 5% if they order 50 cartons and pay half in advance","Refuse and leave","Give 15% to be liked"], 1, "Trade concessions for something of value, within your limits."),
          ],
        },
        {
          id: "closing-payment",
          title: "Closing and Taking Mobile Money Payment",
          minutes: 8,
          blocks: [
            text(`
              ## Closing techniques

              - **Direct ask**: "Shall I register your school today?"
              - **Alternative choice**: "Would you like delivery on Thursday or Saturday?"
              - **Summary close**: repeat the needs and how the offer meets them, then ask.
              - **Trial close** during the talk: "Does this sound like what you need?"

              Avoid false urgency ("only today!" when it is not true). It wins one sale and loses the customer.

              ## Mobile money payment, safely

              - Use a **business account** (merchant number) where possible, with the business name the customer sees on confirmation.
              - Give the payment number **in writing** and ask the customer to check the name shown before confirming.
              - **Wait for the official confirmation message** from MTN or Orange, and check the amount and reference in your account. Never accept a screenshot or a forwarded SMS as proof: fake messages are a common fraud.
              - Never ask customers for their PIN or one-time code, and tell them you never will.
              - Give a receipt (paper, WhatsApp or SMS) with date, amount, item and reference.
            `),
            tip("Train every seller and courier: \"No confirmation in our account, no handover.\""),
            check("A customer shows you a screenshot of a mobile money payment. What should you do?", ["Accept it and hand over the goods", "Check that the payment appears in your own account before handing over", "Ask for their PIN to verify", "Refuse all mobile money"], 1, "Screenshots and forwarded SMS can be faked; check your own account."),
            check("Scenario: A customer says he paid 45,000 FCFA by Orange Money and shows an SMS, but nothing appears in your account. What do you do?", ["Hand over the goods","Politely wait for the payment to appear, and check the number and amount with him","Ask for his PIN","Accuse him of fraud publicly"], 1, "Only your account confirms payment; stay polite."),
          ],
        },
      ],
    },
    {
      id: "service",
      title: "Customer Service and Retention",
      lessons: [
        {
          id: "service-standards",
          title: "Service Standards and Complaints",
          minutes: 8,
          blocks: [
            text(`
              ## Simple service standards

              Write them down and train everyone: greeting in the customer's language (French or English), reply time on WhatsApp (for example, within 1 hour during opening hours), how to say there is a delay, how to end a conversation politely. Use WhatsApp Business **quick replies** and an **away message** outside opening hours.

              ## Handling complaints

              A complaint is a second chance. Use a clear method:

              1. **Listen** without interrupting.
              2. **Apologise** for the experience (even before you know whose fault it is).
              3. **Solve**: offer a fix (replace, repair, refund, redeliver) within your rules.
              4. **Thank** them for telling you.
              5. **Follow up** to check they are satisfied, and fix the cause so it does not happen again.

              Customers whose problem is solved quickly often become *more* loyal than customers who never had a problem.

              ## In public

              Answer complaints on Facebook or TikTok calmly and quickly; offer to continue in private message; never insult or reveal the customer's personal details. Other customers judge you by how you reply.
            `),
            tip("Track complaints by type each month. The most frequent type shows what to fix first."),
            check("What should you do first when a customer complains?", ["Explain why they are wrong", "Listen without interrupting", "Offer a refund before listening", "Block them"], 1, "Listening first calms the customer and shows the real problem."),
            check("Scenario: A customer complains on WhatsApp that her order arrived late and cold. What is the best order of actions?", ["Explain it was the traffic's fault","Listen, apologise, offer a fix such as a replacement, thank her, and follow up","Ignore her","Offer a refund before she finishes"], 1, "Listen, apologise, solve, thank, follow up."),
          ],
        },
        {
          id: "crm-loyalty",
          title: "Customer Records and Loyalty",
          minutes: 7,
          blocks: [
            text(`
              ## A simple CRM

              CRM (customer relationship management) can start with a spreadsheet or WhatsApp Business **labels** (new customer, order pending, paid, delivered, follow up). Record: name, phone, area, what they bought, when, how they paid, preferences and notes. Collect only what you need, with the customer's agreement, and keep it secure (locked phone, limited access).

              ## Measures of loyalty

              - **Repeat purchase rate**: share of customers who buy again.
              - **Churn**: share who stop buying in a period.
              - **Customer lifetime value (CLV)**: average purchase × purchases per year × years as a customer (often multiplied by your margin).
              - **Net Promoter Score (NPS)**: "From 0 to 10, how likely are you to recommend us?" % promoters (9–10) − % detractors (0–6).

              ## Loyalty ideas

              Thank-you messages; birthday wishes (if they agreed to share the date); a loyalty card (the 10th haircut free); early access for regular customers; a referral reward (credit or a gift for both people).
            `),
            tip("A customer who buys 5,000 FCFA every week for 3 years is worth far more than one big sale. Treat them that way."),
            check("Which is a simple first CRM for a small business?", ["Nothing: just remember", "A spreadsheet or WhatsApp Business labels with customer details and purchases", "Posting customer lists on Facebook", "A paper with phone numbers on the shop wall"], 1, "Start simple, but keep records organised and private."),
            check("Scenario: A regular customer buys 3,000 FCFA of bread every day. A new customer offers one 50,000 FCFA order. Which deserves the most care?", ["Only the big order","Both, but the regular customer is worth far more over time","Neither","Only new customers"], 1, "3,000 × 300 days ≈ 900,000 FCFA a year: lifetime value matters."),
          ],
        },
      ],
    },
  ],
  questions: [
    ord("selling", "medium", "Put the stages of the sales funnel in order.", ["Suspects", "Prospects", "Qualified leads", "Customers", "Repeat customers and referrers"], "People move from suspects to loyal, referring customers."),
    mc("selling", "easy", "What is usually the best source of new prospects?", ["Random cold calls", "Referrals from satisfied customers", "Buying phone number lists", "Posters only"], 1, "Referrals arrive with trust already built."),
    ms("selling", "medium", "Which does BANT check? Select all that apply.", ["Budget", "Authority", "Need", "The prospect's favourite colour"], [0, 1, 2], "BANT = Budget, Authority, Need, Timing."),
    mc("selling", "medium", "In a consultative sale, what should come before presenting the product?", ["Closing", "Discovering the customer's needs with open questions", "Giving a discount", "Sending the invoice"], 1, "Discovery lets you link the offer to real needs."),
    mc("selling", "medium", "\"100-watt solar panel\" is a…", ["Feature", "Benefit", "Objection", "Close"], 0, "It describes what the product is: a feature."),
    mc("selling", "medium", "In LAER objection handling, what does the E stand for?", ["Explore", "Escape", "End", "Explain the price only"], 0, "Listen, Acknowledge, Explore, Respond."),
    tf("selling", "medium", "An objection is often a request for more information.", true, "Many objections show what the customer still needs to know."),
    mc("selling", "medium", "Which should you do after an outreach visit to a school?", ["Nothing until they call you", "Send a thank-you message the same day and record the visit and next step", "Add all teachers to a broadcast list without asking", "Post photos of the staff without permission"], 1, "Fast follow-up and records turn visits into results."),
    mc("selling", "hard", "A prospect says \"It is too expensive.\" What is the best first response?", ["Immediately cut the price by 20%", "Acknowledge and ask what they are comparing it with", "Argue that it is cheap", "End the conversation"], 1, "Explore the objection before responding."),
    mc("negotiation", "easy", "BATNA stands for…", ["Best alternative to a negotiated agreement", "Budget and timing needs analysis", "Basic agreement to negotiate again", "Buyer's target number"], 0, "Your fallback if no deal is reached."),
    mc("negotiation", "medium", "Which is the best way to give a concession?", ["Give it freely to be liked", "Trade it for something, such as a bigger order or faster payment", "Give it before the customer asks", "Never give any concession under any condition"], 1, "Trade concessions; don't give them away."),
    mc("negotiation", "medium", "A school insists on 500,000 FCFA because its budget must close this term. Which response focuses on interests?", ["Refuse immediately", "Offer instalments that fit the term budget while keeping your price", "Lower the price to 300,000 FCFA", "Ignore their budget"], 1, "Meeting the underlying interest can avoid cutting price."),
    tf("negotiation", "medium", "Making each concession smaller than the last signals that you are reaching your limit.", true, "Shrinking concessions show the end of your room."),
    mc("negotiation", "medium", "\"Would you like delivery on Thursday or Saturday?\" is which closing technique?", ["Direct ask", "Alternative choice", "Summary close", "False urgency"], 1, "Offering two positive options is the alternative close."),
    ms("negotiation", "medium", "Which are safe practices for mobile money payments? Select all that apply.", ["Wait for confirmation in your own account", "Give the payment number in writing", "Issue a receipt with the reference", "Ask the customer for their PIN to check"], [0, 1, 2], "Never ask for a PIN or one-time code."),
    tf("negotiation", "easy", "A screenshot of a payment is enough proof to hand over goods.", false, "Screenshots and forwarded SMS can be faked; check your own account."),
    mc("negotiation", "hard", "Why should sellers avoid false urgency like \"only today\" when it is untrue?", ["It never works", "It may win one sale but destroys trust when customers find out", "It is too expensive", "It slows down sales"], 1, "Dishonesty costs future sales and reputation."),
    mc("service", "easy", "Which WhatsApp Business tool answers automatically outside opening hours?", ["Away message", "Status", "Group admin", "Broadcast list"], 0, "The away message replies when you are closed."),
    ord("service", "medium", "Put the complaint-handling steps in order.", ["Listen", "Apologise", "Solve", "Thank", "Follow up"], "Listen, apologise, solve, thank and follow up."),
    mc("service", "medium", "A customer complains publicly on your Facebook page. What should you do?", ["Delete the comment", "Reply calmly and quickly and offer to continue in private message", "Post their phone number", "Insult them"], 1, "Calm public replies show other customers you care."),
    num("service", "hard", "In an NPS survey, 50% are promoters (9–10), 30% passives (7–8) and 20% detractors (0–6). What is the NPS?", 30, 0, "NPS = % promoters − % detractors = 50 − 20 = 30."),
    num("service", "hard", "A customer spends 5,000 FCFA a week, 50 weeks a year, for 3 years. What is their total spending over that time in FCFA?", 750000, 0, "5,000 × 50 × 3 = 750,000 FCFA."),
    mc("service", "medium", "Churn is…", ["The share of customers who stop buying in a period", "The number of new customers", "A kind of discount", "The profit per sale"], 0, "Churn measures customers lost."),
    ms("service", "medium", "Which are good CRM data practices? Select all that apply.", ["Collect only what you need", "Get the customer's agreement", "Keep the records secure with limited access", "Share the list with other companies for money"], [0, 1, 2], "Selling customer data breaks trust and may break the law."),
    tf("service", "medium", "Customers whose problem is solved quickly can become more loyal than before.", true, "Good recovery builds loyalty."),
    mc("selling", "hard", "Scenario: A parent says \"I'll think about it\" after your presentation of a tutoring offer. What is the best next step?", ["Insist they sign now","Ask what they still need to know, agree a follow-up date, and send a summary on WhatsApp","Never call again","Lower the price immediately"], 1, "Uncover the real concern and set a clear next step."),
    mc("negotiation", "hard", "Scenario: A company insists on paying only 400,000 FCFA for training priced at 500,000 FCFA because its budget closes in June. What best protects your price?", ["Accept 400,000","Offer to split 500,000 FCFA into two payments, one before and one after June","Refuse to talk","Offer 300,000"], 1, "Meet the interest (the budget timing) without cutting the price."),
    mc("negotiation", "medium", "Scenario: A customer is ready but hesitates over the day. Which close fits best?", ["\"Buy now or never!\"","\"Would you prefer delivery on Thursday or Saturday?\"","\"Why are you wasting my time?\"","Say nothing"], 1, "The alternative-choice close makes deciding easy."),
    mc("service", "hard", "Scenario: Your NPS survey gives 40% promoters, 35% passives and 25% detractors. Most detractors mention slow WhatsApp replies. What is the best action?", ["Celebrate an NPS of 40","Set and train a reply-time standard, use quick replies, and measure again","Stop surveying","Remove detractors from the list"], 1, "NPS is 15; fix the main cause the detractors name."),
    mc("service", "medium", "Scenario: A competitor offers to buy your customer list. What do you do?", ["Sell it","Refuse: customers did not agree to that, and it breaks trust and data protection principles","Sell only the phone numbers","Sell half"], 1, "Customer data is used only for the purposes customers agreed to."),
  ],
});
