import { check, forLanguage, mc, ms, num, ord, text, tip } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("en");

export default {
  order: 2,
  id: "sales-bd-prospecting-pipeline",
  title: "Prospecting, Lead Generation and the Sales Pipeline",
  summary: "Course 2 of 7 in the Zebron Sales and Business Development Program. Find and qualify customers in Cameroon (markets, networks, WhatsApp, visits), manage a sales pipeline and keep simple CRM records.",
  description:
    "No prospects, no sales. This course shows how to decide who your best customers are, where to find them in Cameroon (markets such as Mboppi and Mokolo, associations, offices, schools, online), how to approach them by visit, call or WhatsApp without annoying them, how to qualify leads so you spend time where sales are likely, and how to run a sales pipeline with a notebook, a spreadsheet or a CRM.\n\nEach module ends with a real-problem exercise. Businesses and people in the examples are fictional.",
  level: "beginner",
  cover: "sunrise",
  outcomes: [
    "Describe an ideal customer profile and pick the right lead sources",
    "Approach prospects by visit, phone and WhatsApp with respect and a clear reason",
    "Qualify leads on need, money, decision power and timing",
    "Build and review a sales pipeline with conversion rates",
    "Keep simple, accurate customer records and protect customer data",
  ],
  skills: ["Prospecting", "Lead generation", "Lead qualification", "Sales pipeline", "CRM"],
  quiz: {
    name: "Sales and BD 2: Prospecting and Pipeline",
    slug: "sales-bd-prospecting-pipeline",
    description: "Ideal customers, lead sources in Cameroon, approaches, qualification, the pipeline and CRM.",
    tags: ["sales", "prospecting", "pipeline", "CRM", "Cameroon"],
  },
  topics: [
    { key: "prospecting", name: "Prospecting", description: "Ideal customer profile, lead sources, visits, calls and WhatsApp." },
    { key: "qualifying", name: "Qualifying and referrals", description: "Need, money, authority, timing; referrals and networks." },
    { key: "pipeline", name: "Pipeline and CRM", description: "Pipeline stages, conversion rates, records and data protection." },
  ],
  modules: [
    {
      id: "prospecting",
      title: "Finding Customers",
      lessons: [
        {
          id: "ideal-customer-lead-sources",
          title: "Your Ideal Customer and Where to Find Them",
          minutes: 8,
          blocks: [
            text(`
              ## Ideal customer profile

              Your **ideal customer profile** describes the customers who buy the most, pay on time and are easiest to serve. Look at your best ten customers and write what they have in common: type (shop, restaurant, school, company, family), size, location, what they buy, how often and how they pay.

              Example: *"Snack bars and small restaurants in Bonamoussadi and Makepe that buy 10 to 30 crates of drinks a week, pay cash or by mobile money and want delivery before 11 a.m."*

              ## Lead sources in Cameroon

              - **Markets and trade areas:** Mboppi and Marché Central in Douala, Mokolo and Mvog-Mbi in Yaoundé, regional markets on market days. Walk them, note the shops that fit your profile, talk to the owners.
              - **Networks:** associations, churches and mosques, alumni, *njangi* groups, professional groups (drivers, hairdressers, mechanics, teachers).
              - **Organisations:** schools, clinics, hotels, NGOs, companies in industrial zones (Bassa, Bonabéri), councils.
              - **Online:** WhatsApp status and groups, Facebook pages and marketplace, TikTok, business directories.
              - **Events:** trade fairs, church and community events, school open days.
              - **Your customers:** referrals are usually the best leads of all (lesson 3).
            `),
            tip("A lead is a person or business that might buy. A prospect is a lead you have checked fits your profile."),
            scenarioCheck("Ernest sells industrial cleaning products. He spent two weeks posting on a large Facebook group for students and got no orders.", "What should he change first?", ["Post more often in the same group", "Define his ideal customers (hotels, clinics, factories, restaurants) and visit or call them in Bassa, Bonabéri and Akwa", "Lower his prices for students", "Stop prospecting and wait for referrals"], 1, "Students rarely buy industrial cleaning products. Start from the ideal customer profile, then choose sources where those customers are."),
          ],
        },
        {
          id: "approaching-prospects",
          title: "Visits, Calls and WhatsApp Approaches",
          minutes: 8,
          blocks: [
            text(`
              ## Prepare a reason

              Every approach needs a **reason that matters to the prospect**, not to you: "Many snack bars in Makepe run out of cold drinks on Friday nights; we deliver before 5 p.m." beats "We sell drinks."

              ## Visits

              Visits build trust fastest. Go at a quiet time (not when a shop is full), greet properly, ask for the owner or manager by name, be short, leave a price list or card with your number and WhatsApp, and agree a next step.

              ## Phone calls

              Introduce yourself and your company in one sentence, give the reason, ask one question, and ask for a short meeting or permission to send information. Respect "no".

              ## WhatsApp

              Message people who gave you their number or asked for information. One clear message: who you are, why you write, one useful offer, how to reply. Do not add strangers to groups; offer a broadcast list they can join and leave.

              ## Language and tone

              Start in the prospect's language (French, English or Pidgin where appropriate), use titles and respectful greetings, and adapt to the person: a market trader and a hospital director expect different styles.
            `),
            tip("Plan your visits by area: ten shops on one street in one morning cost less transport than ten shops across town."),
            scenarioCheck("You want to meet the owner of a busy restaurant in Bastos. You arrive at 1 p.m. and the restaurant is full.", "What should you do?", ["Insist on seeing the owner now", "Leave a card, ask when the owner is usually free, and come back then", "Give up on this restaurant", "Start presenting to the waiters during service"], 1, "Approach at a time that suits the prospect; lunch service is the worst moment."),
            exercise({
              title: "Fill my week with the right prospects",
              situation: "You have one week and 25,000 FCFA for transport and data to find new customers for a product you know.",
              diagnose: ["Write your ideal customer profile in one sentence.", "List three lead sources where these customers are, and one you have used that did not work."],
              plan: ["Choose one area and plan visits, calls and messages for each day.", "Write the reason for contact that matters to these customers."],
              act: ["Make at least 20 contacts and note each one (name, number, need, next step)."],
              measure: ["Count contacts, conversations, meetings and orders.", "Calculate your cost per meeting in FCFA."],
            }),
          ],
        },
      ],
    },
    {
      id: "qualifying",
      title: "Qualifying and Referrals",
      lessons: [
        {
          id: "qualifying-leads",
          title: "Qualifying Leads: Need, Money, Authority, Timing",
          minutes: 7,
          blocks: [
            text(`
              ## Why qualify

              Time and transport cost money. **Qualifying** means checking early whether a lead is likely to buy, so you spend most of your time on the best ones.

              ## Four questions

              | | Ask yourself | Example question to the prospect |
              | --- | --- | --- |
              | **Need** | Do they have a problem we solve? | "How do you handle this today? What does it cost you?" |
              | **Money** | Can they pay, now or on a plan? | "What budget have you planned?" "How do you usually pay suppliers?" |
              | **Authority** | Who decides and who pays? | "Who else will take part in the decision?" |
              | **Timing** | When will they buy? | "When do you need it working?" |

              In Cameroon, money questions are about **cash flow** as much as budget: a school may pay after fees come in; a public body after its budget is released; a trader after market day.

              ## Hot, warm and cold

              Rate each lead: **hot** (need, money, decision-maker, buying soon), **warm** (some of these), **cold** (none yet). Give hot leads your time now, warm leads regular follow-up, cold leads occasional useful messages.
            `),
            tip("A lead who will not tell you anything about budget or decision is not qualified yet: keep it warm, not hot."),
            scenarioCheck("A school bursar in Bamenda likes your solar lamps and wants 200 for boarders, but says the board decides in March after second-term fees come in. It is December.", "How do you rate and handle this lead?", ["Hot: push for an order this week", "Warm: confirm the need, prepare a quote for the board, and plan follow-up before the March meeting", "Cold: drop it", "Hot: deliver the lamps now on credit"], 1, "Need and interest are clear but authority and timing are later: keep it warm and prepare for the decision date."),
          ],
        },
        {
          id: "referrals-networks",
          title: "Referrals and Networks",
          minutes: 7,
          blocks: [
            text(`
              ## Referrals

              A referral is an introduction from a satisfied customer. It brings **trust** with it, so referred prospects buy more often and faster. Ask at the right moment: after a delivery that went well or a problem you solved.

              - "Who else in your association could use this?"
              - "Could you introduce me to the manager of the other branch?"

              Thank the person, tell them what happened, and if you offer a reward (a discount, a small gift), make it **open and honest**: a referral thank-you to a private customer is fine; a hidden payment to an employee who influences their own employer's purchase is not.

              ## Networks and associations

              Professional associations, alumni groups, *njangi* and church groups put you in front of many people who already trust each other. Give before you ask: share useful information, help organise, sponsor modestly. People buy from members who contribute, not from those who only sell.
            `),
            tip("Ask every satisfied customer for one name. Ten customers, ten names."),
            scenarioCheck("A hairdresser in Biyem-Assi has bought your hair products for a year and is very happy.", "What is the best way to get referrals from her?", ["Wait for her to mention you", "Ask her after a good delivery which salon owners she knows, and offer an open thank-you such as a discount on her next order", "Pay her assistant secretly to recommend you", "Add all her customers to your WhatsApp group"], 1, "Ask at a good moment, from a happy customer, with an honest thank-you."),
            exercise({
              title: "Turn customers into referrals",
              situation: "Your sales depend on a few customers and new prospects are slow to trust you.",
              diagnose: ["List your ten most satisfied customers.", "Note which networks each one belongs to (association, market, church, profession)."],
              plan: ["Write the sentence you will use to ask for a referral, in French and English.", "Decide an honest thank-you you can afford."],
              act: ["Ask all ten this month and follow up every name within 48 hours."],
              measure: ["Count names received, meetings and orders from referrals.", "Compare how long referred prospects took to buy with other prospects."],
            }),
          ],
        },
      ],
    },
    {
      id: "pipeline-crm",
      title: "Pipeline and Records",
      lessons: [
        {
          id: "sales-pipeline",
          title: "The Sales Pipeline",
          minutes: 8,
          blocks: [
            text(`
              ## Stages

              A **pipeline** shows every open opportunity and the stage it has reached, for example:

              1. Lead
              2. Qualified
              3. Meeting / needs understood
              4. Quote sent
              5. Negotiation
              6. Won (paid) or lost

              For each opportunity record the value in FCFA, the next step and its date.

              ## Conversion rates

              A **conversion rate** is the share of opportunities that move from one stage to the next. If 40 qualified leads give 10 quotes and 4 sales, then 25% of qualified leads become quotes, 40% of quotes become sales, and **10% of qualified leads become sales**.

              Use the rates to plan: to win 6 sales a month at 10%, you need about **60 qualified leads**. Use them to find the weak step: many quotes but few wins means the problem is in the proposal, the price or the follow-up, not the prospecting.

              ## Review weekly

              Every week: move each deal to its true stage, remove dead deals, set a next step for every deal, and check that the pipeline is big enough for next month's target.
            `),
            tip("A deal with no next step and no date is not in your pipeline, it is in your memory."),
            check("40 qualified leads lead to 4 sales. What is the conversion rate from qualified lead to sale?", ["4%", "10%", "25%", "40%"], 1, "4 ÷ 40 = 0.10, so 10%."),
            scenarioCheck("Brenda sends many quotes each month to companies in Douala but wins very few. Her lead numbers are good.", "Where should she look first?", ["Prospecting: she needs more leads", "Her quotes and follow-up: price, clarity, speed and whether she calls after sending", "She should stop sending quotes", "Her WhatsApp profile picture"], 1, "The weak conversion is from quote to win, so the problem is in the proposal or follow-up."),
          ],
        },
        {
          id: "crm-records",
          title: "CRM: Notebook, Spreadsheet or Software",
          minutes: 7,
          blocks: [
            text(`
              ## Start simple

              A **CRM** (customer relationship management) is any system that keeps track of customers and deals. Start with what you will really use:

              - **A notebook:** works, but is hard to search and easy to lose.
              - **A spreadsheet** (Google Sheets or Excel): one row per opportunity, columns for name, phone, business, area, need, stage, value in FCFA, next step, date, payment status.
              - **CRM software:** useful when several sellers share customers; many have free plans and phone apps.

              ## What to record

              Contact details, what they bought and when, how they paid, what they said they need, promises made (by them and by you), and the next step. After every call or visit, update the record the same day.

              ## Protect customer data

              Customer phone numbers and details are personal data. Keep them secure (password on the phone and files), use them only for the purpose the customer expects, do not sell or share lists, and delete what you no longer need. When a seller leaves the company, the customer records stay with the company.
            `),
            tip("Add a column \"payment status\" (paid, partly paid, due date) to your sales sheet: it is your collection list."),
            scenarioCheck("A sales rep leaves your company and asks to take his customer phone list to his new employer, a competitor.", "What is right?", ["Let him: he found the customers", "The records belong to the company and the customers' data must not be passed to a competitor; keep the list and inform his customers who their new contact is", "Sell him the list", "Delete the list completely"], 1, "Customer records are company data and personal data; they stay with the company and are not shared with a competitor."),
            exercise({
              title: "Build my pipeline",
              situation: "You have customers and prospects in your head, your phone and scraps of paper, and you are never sure what to do next.",
              diagnose: ["List every open opportunity you can remember and its value in FCFA.", "Note which have no next step."],
              plan: ["Create a spreadsheet with the columns from this lesson.", "Choose your stages and a weekly review time."],
              act: ["Enter all opportunities and set a next step and date for each.", "Review it every week for a month."],
              measure: ["Calculate your conversion rates for each stage.", "Find your weakest stage and write one action to improve it."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // prospecting
    mc("prospecting", "easy", "What does an ideal customer profile describe?", ["Every person in Cameroon", "The customers who buy most, pay on time and are easy to serve", "Your competitors", "Your own skills"], 1, "It describes the best-fit customers so you know whom to look for."),
    mc("prospecting", "easy", "Which is usually the best source of new leads?", ["Random cold messages", "Referrals from satisfied customers", "Buying phone lists", "Posting in unrelated groups"], 1, "Referrals bring trust and convert better."),
    ms("prospecting", "medium", "Which are good lead sources for a company selling cleaning products to businesses in Douala? Select all that apply.", ["Hotels and clinics", "Factories in Bassa and Bonabéri", "Restaurants", "A primary school pupils' WhatsApp group"], [0, 1, 2], "Business buyers of cleaning products are hotels, clinics, factories and restaurants."),
    mc("prospecting", "medium", "What makes an approach message effective?", ["A long list of all your products", "A reason that matters to the prospect and one clear next step", "Capital letters", "Adding the person to a group without asking"], 1, "Lead with the prospect's problem and make the next step easy."),
    tf("prospecting", "easy", "It is good practice to add people to your WhatsApp sales group without asking them.", false, "Ask first and let people leave easily; spam destroys trust."),
    scn("prospecting", "medium", "Michel has 10,000 FCFA for transport this week to visit prospects in Yaoundé.", "Which plan is best?", ["Visit one prospect per day in a different district each time", "Group visits by area: one district per morning, with calls to book meetings first", "Take taxis to random places", "Spend it all on data and do nothing else"], 1, "Grouping visits by area saves transport and time."),
    scn("prospecting", "hard", "A supplier of school furniture wants to grow in the Far North but has never sold there and has a small budget.", "What is the best first step?", ["Rent a large shop in Maroua", "Ask current customers and partners for contacts there, call school leaders to learn how they buy, then plan one visit trip", "Send the same Douala price list to every school by post", "Lower prices nationally"], 1, "Learn the local market cheaply through networks and calls before spending on presence."),
    // qualifying
    mc("qualifying", "easy", "What is the purpose of qualifying a lead?", ["To be polite", "To check early if the lead is likely to buy so you use your time well", "To collect personal data", "To set the price"], 1, "Qualifying helps you focus on the leads most likely to buy."),
    ms("qualifying", "medium", "Which are the four things to check when qualifying? Select all that apply.", ["Need", "Money (or a way to pay)", "Authority to decide", "The prospect's favourite football team"], [0, 1, 2], "Need, money, authority and timing; football is not one of them."),
    mc("qualifying", "medium", "A lead has a clear need and money but will only decide in four months. How would you rate it?", ["Hot", "Warm", "Cold", "Lost"], 1, "Some criteria are met but timing is later: warm."),
    mc("qualifying", "medium", "When should you ask a customer for a referral?", ["Before the first meeting", "Right after a delivery that went well or a problem you solved", "When they owe you money", "Never"], 1, "Satisfied moments make people happy to recommend you."),
    tf("qualifying", "medium", "Paying a company employee secretly to recommend your products to his own employer is an acceptable referral reward.", false, "That is a hidden inducement to an employee and is unethical; referral thank-yous must be open."),
    scn("qualifying", "medium", "A clinic manager says: \"Send me a quote\" but will not say what budget they have, who decides or when they want to buy.", "What should you do?", ["Treat it as hot and call every day", "Send a short quote, then ask for a meeting to understand the need, the decision process and the timing", "Refuse to send anything", "Send the highest price possible"], 1, "The lead is not qualified yet; use the quote to open a conversation and qualify."),
    scn("qualifying", "hard", "You have 30 leads and time for only 10 visits this week.", "How do you choose?", ["Visit the 10 closest", "Visit the leads with the clearest need, means to pay, a decision-maker you can meet and the earliest buying date", "Visit those who replied fastest on WhatsApp", "Visit the biggest companies only"], 1, "Qualification criteria tell you where your time is most likely to bring sales."),
    // pipeline
    num("pipeline", "medium", "You need 8 sales next month. Your conversion from qualified lead to sale is 20%. How many qualified leads do you need?", 40, 0, "8 ÷ 0.20 = 40 qualified leads."),
    num("pipeline", "medium", "30 quotes led to 6 sales. What is the quote-to-sale conversion rate, in percent?", 20, 0, "6 ÷ 30 = 0.20, so 20%."),
    ord("pipeline", "easy", "Put these pipeline stages in order.", ["Lead", "Qualified", "Needs understood", "Quote sent", "Negotiation", "Won"], "Leads become qualified, then needs are understood, a quote is sent, negotiated and won."),
    mc("pipeline", "medium", "What must every deal in a pipeline have?", ["A discount", "A next step and a date", "A gift", "A photo"], 1, "Without a next step and a date, the deal is not being managed."),
    mc("pipeline", "medium", "Many leads, many meetings, very few quotes. Where is the weak step?", ["Prospecting", "Turning meetings into quotes: discovery and qualification", "Delivery", "Collection"], 1, "The drop happens between meeting and quote."),
    tf("pipeline", "easy", "Customer phone numbers are personal data and should be kept secure and not sold.", true, "Protect customer data and use it only as customers expect."),
    scn("pipeline", "medium", "Your sales sheet shows 1,200,000 FCFA of invoices delivered but not paid, with no due dates recorded.", "What is the best first action?", ["Ignore it until year-end", "Add a payment status and due date for each invoice and contact the customers who are overdue", "Stop selling", "Delete the old invoices from the sheet"], 1, "Recording due dates and following up turns the sheet into a collection list."),
    scnMs("pipeline", "hard", "You manage three sellers who keep customer details on their own phones. One seller has just left with his contacts.", "Which actions should you take? Select all that apply.", ["Keep customer records in a shared company system", "Contact the departed seller's customers to introduce their new contact", "Ask sellers to update records the same day after each visit", "Publish the customer list on Facebook to find a new seller"], [0, 1, 2], "Company records protect the business; publishing customer data is a breach."),
  ],
};
