import { check, courseVideo, forLanguage, mc, ms, ord, text, tip } from "../../lib/program-helpers.mjs";
import { scenarioGuideLesson } from "../../lib/scenario-guide.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("en");

export default {
  order: 1,
  id: "sales-bd-foundations",
  title: "Selling in Cameroon: Sales Foundations",
  summary: "Course 1 of 7 in the Zebron Sales and Business Development Program. How to answer scenario questions, what selling and business development are, how the Cameroonian market works (cash, mobile money, trust, two languages) and why buyers buy.",
  description:
    "Selling in Cameroon means working with cash and mobile money, informal and formal businesses, customers who speak French, English or both, and relationships that matter as much as price. This course gives you the foundations: what selling and business development are, the steps of a sale, how the Cameroonian market works and how different buyers decide.\n\nIt starts with a short guide on **how to answer scenario questions**: most questions in this program describe a real situation with a budget in FCFA and limits, and ask for the *best* answer.\n\nThe businesses and people in the examples are fictional. Each module ends with a real-problem exercise: diagnose, plan, act, measure. The final exam is drawn from this course's questions in the Test Center.",
  level: "beginner",
  cover: "sunrise",
  outcomes: [
    "Answer scenario questions with a clear method: goal, constraints, eliminate, choose the best",
    "Explain the difference between selling and business development, and the steps of a sale",
    "Sell in a market of cash, mobile money, informal trade and two official languages",
    "Explain how individuals, companies and public bodies decide to buy",
    "Recognise the ethical and legal lines a professional seller does not cross",
  ],
  skills: ["Sales fundamentals", "Cameroon market", "Buyer behaviour", "Scenario reasoning", "Sales ethics"],
  quiz: {
    name: "Sales and BD 1: Sales Foundations",
    slug: "sales-bd-foundations",
    description: "Scenario method, the sales process, selling in Cameroon (cash, mobile money, trust, languages) and buyer behaviour.",
    tags: ["sales", "business development", "Cameroon", "scenario"],
  },
  topics: [
    { key: "basics", name: "Scenarios and the sales process", description: "Answering scenario questions, selling versus business development, the steps of a sale." },
    { key: "market", name: "The Cameroonian market", description: "Informal and formal trade, cash and mobile money, trust, WhatsApp, languages and regions." },
    { key: "buyers", name: "Understanding buyers", description: "Needs, purchasing power, risk, consumer, business and public buyers, ethics." },
  ],
  modules: [
    {
      id: "start-here",
      title: "Start Here",
      lessons: [
        {
          id: "welcome-video",
          title: "Welcome to the program",
          minutes: 2,
          blocks: [courseVideo("zebron-sales-welcome-en.mp4", "Welcome to the Sales and Business Development program (1 minute). Video made with an AI voice."), check("What do you need to earn the program certificate?", ["Watch this video only", "Finish the seven courses and pass the final exam", "Pay a fee at the end", "Finish course 1 only"], 1, "The certificate needs all seven courses and a pass on the final exam in the Test Center.")],
        },
        scenarioGuideLesson("en"),
        {
          id: "what-selling-is",
          title: "Selling and Business Development",
          minutes: 7,
          blocks: [
            text(`
              ## What selling is

              Selling is **helping a customer make a buying decision that is good for them and profitable for you**. A good seller finds out what the customer needs, shows how the offer meets that need, agrees the terms and makes sure the customer is satisfied, so they buy again and recommend you.

              ## What business development is

              **Business development (BD)** creates the conditions for more sales over time: new markets (a new city, region or CEMAC country), new customer groups, partnerships, distributors, public contracts and new offers. Sales closes today's deals; BD opens tomorrow's doors. In a small business the same person often does both.

              | | Sales | Business development |
              | --- | --- | --- |
              | Time | This week, this month | This year and beyond |
              | Focus | Customers and deals | Markets, partners, channels |
              | Measured by | Revenue, deals won, payments collected | New channels, partners, markets opened |
            `),
            text(`
              ## The steps of a sale

              1. **Prospect:** find people and businesses who could buy.
              2. **Qualify:** check they have a need, the money (or a way to pay) and the power to decide.
              3. **Discover:** ask questions and listen to understand the real problem.
              4. **Propose:** present the solution, the price and the terms.
              5. **Handle objections and negotiate.**
              6. **Close:** agree, get the order and the payment or a clear payment plan.
              7. **Deliver and follow up:** keep the promise, check satisfaction, ask for the next order and referrals.

              A sale is not finished when the customer says yes. **In Cameroon, a sale is finished when you are paid**, in cash, by mobile money or by bank transfer, and the customer is happy enough to buy again.
            `),
            tip("Write the seven steps on a card and, after each sale you lose, ask: at which step did it go wrong?"),
            check("Which activity is business development rather than day-to-day selling?", ["Calling a customer to confirm today's order", "Signing a distribution agreement with a wholesaler in Bafoussam to reach the West region", "Giving a customer a receipt", "Answering a price question on WhatsApp"], 1, "Opening a new channel or region is business development; the others are part of selling today."),
            scenarioCheck("Paul sold 40 bags of cement to a contractor in Yaoundé. The contractor took delivery but has not paid after three weeks, and Paul's manager counts the sale as done.", "From a sales point of view, what is true?", ["The sale is complete because the goods were delivered", "The sale is not complete until Paul is paid and the customer is satisfied", "Paul should take the cement back immediately", "The sale only counts once the contractor orders again"], 1, "A sale is complete when it is paid and the customer is satisfied; delivery alone is not enough."),
          ],
        },
      ],
    },
    {
      id: "cameroon-market",
      title: "The Cameroonian Market",
      lessons: [
        {
          id: "informal-cash-mobile-money",
          title: "Informal Trade, Cash and Mobile Money",
          minutes: 8,
          blocks: [
            text(`
              ## Formal and informal

              Much of Cameroonian trade is **informal**: market traders, call-box and kiosk owners, *bayam-sellam* (resellers of food), motorbike transporters, small workshops. Many are good customers and partners, but they may not have a registered company, a bank account or written accounts. Others are formal: registered companies, supermarkets, schools, hospitals, ministries and councils.

              A seller adapts: informal customers often want **small quantities, cash or mobile money, quick delivery and a person they trust**; formal customers often want **quotes (devis), invoices, delivery notes, tax documents and payment by transfer**, sometimes 30 to 90 days later.

              ## Cash and mobile money

              Cash is still common, and **mobile money** (MTN Mobile Money and Orange Money) is used every day to pay suppliers, receive payments and send money to family. For a seller this means:

              - You can be paid at a distance, at once, without a bank account.
              - **Always confirm the payment in your own account** (the operator's message or app) before releasing goods: fake payment messages and "I sent it by mistake, send it back" calls are common frauds.
              - Keep a simple record of every payment (date, customer, amount, reference). Mobile money statements help, but a sales book or a spreadsheet tells you who still owes you.
              - Withdrawal and transfer fees exist: check the current tariffs and include them in your prices or agree who pays them.
            `),
            tip("Check the operator's official message or your app, never a screenshot the customer sends you."),
            scenarioCheck("A new customer in Akwa sends you a screenshot showing a 75,000 FCFA Orange Money payment and asks the motorbike rider to leave with the goods now.", "What should you do?", ["Release the goods: the screenshot is proof", "Check that the 75,000 FCFA has arrived in your own Orange Money account before releasing the goods", "Ask the customer to send a second screenshot", "Refuse all mobile money payments from now on"], 1, "Screenshots can be fake; only your own account confirms a payment. Refusing mobile money would lose many good customers."),
          ],
        },
        {
          id: "trust-languages-regions",
          title: "Trust, WhatsApp, Languages and Regions",
          minutes: 8,
          blocks: [
            text(`
              ## Trust and relationships

              Many Cameroonian buyers prefer to buy from someone they know or someone recommended by a person they trust: a relative, a church or association member, a colleague, a *njangi* or tontine group. Trust is built by **keeping promises** (delivery time, quality, price), by being reachable, and by being honest when something goes wrong. Lose it and the story travels fast.

              ## WhatsApp selling

              WhatsApp is the shop window for many businesses: catalogue, status updates, groups and direct chats. Good practice:

              - Clear photos, the **price in FCFA**, what is included and how to pay and receive the goods.
              - Answer quickly; send voice notes when the customer prefers them.
              - Ask before adding people to broadcast lists or groups, and let them leave easily: spam destroys trust.
              - Move serious deals to a call or a visit, and confirm the final terms in writing.

              ## Two languages, ten regions

              Cameroon has two official languages, **French and English**, and many people also speak Pidgin English and local languages. Greeting and selling in the customer's language shows respect; written offers to bilingual or English-speaking customers should exist in the language they read best.

              The ten regions differ: buying habits, the size of towns, roads and transport costs, the main trades (port and industry in Douala, administration in Yaoundé, agriculture and trade in the West, livestock and cross-border trade in the North). A plan that works in Douala may need changes in Bamenda, Garoua or Bertoua.
            `),
            tip("Before a sales trip to a new region, ask a local customer or partner: who buys, when, how they pay and how goods travel."),
            scenarioCheck("A Douala company sells water filters. Its WhatsApp posts in French get many replies in Douala, but almost none from Buea and Limbe, where it has a new reseller.", "What is the best first change?", ["Stop selling in the South-West", "Post the same offers in English too, with the reseller's contact and local price", "Lower the price by 30% in the South-West only", "Send more French messages to the same contacts"], 1, "Buea and Limbe are largely English-speaking; posting in English with the local contact removes the language barrier before touching price."),
            exercise({
              title: "Why are my customers buying less?",
              situation: "Choose a small business you know (yours, a relative's or a shop in your area). Its sales have been flat or falling for three months.",
              diagnose: ["List who buys, what, how often and how they pay (cash, MoMo, Orange Money, credit).", "Ask five customers what they like, what they miss and where else they buy.", "Note any trust problem: late deliveries, wrong change, unanswered messages."],
              plan: ["Pick one cause you can fix this month with what you have.", "Write the action, who does it and the budget in FCFA."],
              act: ["Do it for four weeks (for example: reply to every WhatsApp message within an hour, or offer smaller packs)."],
              measure: ["Compare weekly sales and the number of repeat customers before and after.", "Write one sentence on what you learned."],
            }),
          ],
        },
      ],
    },
    {
      id: "understanding-buyers",
      title: "Understanding Buyers",
      lessons: [
        {
          id: "why-people-buy",
          title: "Why People Buy: Needs, Money and Risk",
          minutes: 8,
          blocks: [
            text(`
              ## Needs, not products

              People do not buy a generator; they buy **light and a shop that stays open during power cuts**. They do not buy fertiliser; they buy **a better harvest**. Find the need behind the request and you can sell the right product, or a better one.

              ## Money: purchasing power and cash flow

              Many customers have low or irregular incomes and are paid daily or at the end of the month. This shapes how they buy:

              - **Small units:** sachets, single cigarettes, a *tas* of tomatoes, a quarter bag of rice. Selling smaller packs at a fair unit price can open a market.
              - **Timing:** sales rise at month-end, at school opening (*la rentrée*), before festive seasons and after harvests.
              - **Saving groups:** tontines and *njangi* let people buy larger items when their turn comes.
              - **Instalments:** paying in parts can help, if you manage the risk (Course 4 and 5 cover credit).

              ## Risk

              Every purchase is a risk for the buyer: Will it work? Is it genuine or counterfeit? Will the seller still be there tomorrow? Reduce the risk with demonstrations, samples, guarantees, references from known customers and a clear return policy.
            `),
            tip("Ask \"What will this help you do?\" before you talk about your product."),
            scenarioCheck("A farmer near Foumbot wants a cheaper pesticide than the one you sell. He says his harvest last year was poor and money is short until he sells his crop.", "What is the best response?", ["Sell him an unlabelled cheap product from the market", "Find out his crop and problem, then offer a smaller pack or a payment after harvest with a clear agreement", "Refuse: your product has one price", "Tell him to come back after the harvest"], 1, "The need is protecting the crop with little cash now; a smaller pack or an agreed payment after harvest serves it. Unlabelled products are unsafe and may be illegal."),
          ],
        },
        {
          id: "consumers-businesses-government",
          title: "Consumers, Businesses and Public Buyers",
          minutes: 8,
          blocks: [
            text(`
              ## Three kinds of buyer

              | | Consumers (B2C) | Businesses (B2B) | Public bodies (B2G) |
              | --- | --- | --- | --- |
              | Who decides | One person or a family | Several people: user, boss, accountant, buyer | A procurement process set by law |
              | What they want | Value, trust, convenience | Profit, reliability, payment terms | Compliance, value for money, documents |
              | How long | Minutes to days | Days to months | Weeks to months |
              | How they pay | Cash, mobile money | Transfer, cheque, sometimes credit | By transfer, after the documents are approved |

              ## The buying group in a business

              In a company, a sale usually involves several people: the **user** (who will use it), the **influencer** (an engineer, a foreman), the **decision-maker** (owner or director), the **buyer** (purchasing or the accountant who pays) and sometimes a **gatekeeper** (a secretary who controls access). Know who each one is and what each one cares about.

              ## Selling ethically and legally

              A professional seller **tells the truth** about the product, price and delivery; **does not offer bribes or personal gifts** to obtain a contract (to a company employee or a public official); keeps written records; respects customers' personal data; and refuses to sell counterfeit, expired or dangerous goods. Short-term gains from cheating destroy the trust your business lives on, and can lead to prosecution.
            `),
            tip("Draw the buying group for your biggest prospect: one box per person, with what they want written inside."),
            check("In a company purchase, the person who controls access to the director is called the…", ["Influencer", "Gatekeeper", "User", "Buyer"], 1, "The gatekeeper (often a secretary or assistant) controls who reaches the decision-maker."),
            scenarioCheck("The purchasing officer of a private clinic in Bonapriso hints that your quote for gloves would be chosen if you gave him 5% personally.", "What should you do?", ["Agree quietly: everyone does it", "Refuse politely, keep your offer on value and, if it continues, raise it with the clinic's management", "Raise your price by 5% so you can pay him", "Accept and give the 5% as a mobile money transfer so there is no cash"], 1, "Paying a buyer personally is a bribe whatever the payment method. Refuse, compete on value, and escalate if needed."),
            exercise({
              title: "Map one buyer",
              situation: "Choose one real customer or prospect: a family, a shop, a company or a school.",
              diagnose: ["Write the real need behind what they buy.", "Note how and when they get money (daily, monthly, after harvest, after a budget is approved).", "List the risks they see in buying from you."],
              plan: ["Choose one change that fits their money and lowers their risk: a smaller pack, a sample, a guarantee, a reference, a payment date."],
              act: ["Offer it to this buyer and two similar ones."],
              measure: ["Count how many accepted and how much they paid in FCFA.", "Note what they said, word for word if you can."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // basics
    mc("basics", "easy", "In a scenario question, what should you look for after reading the whole situation?", ["The longest answer", "The goal and the constraints", "The answer with the most numbers", "The first answer"], 1, "Find what the person needs (goal) and the limits (budget, time, law, people) before choosing."),
    mc("basics", "medium", "Which answer is most often wrong in a scenario question?", ["One that respects the budget", "One that is illegal or unethical", "One that starts by understanding the problem", "One that keeps the customer relationship"], 1, "Illegal or unethical options are never the best answer, even if they look effective."),
    mc("basics", "easy", "Which is the main focus of business development?", ["Closing today's order", "New markets, partners and channels for future sales", "Printing receipts", "Cleaning the shop"], 1, "Business development opens new markets, partners and channels; sales closes today's deals."),
    ord("basics", "medium", "Put these steps of a sale in order.", ["Prospect", "Qualify", "Discover the need", "Propose", "Close", "Follow up"], "Find, qualify, understand, propose, close, then follow up."),
    tf("basics", "easy", "A sale is complete as soon as the goods are delivered, whether or not the customer has paid.", false, "A sale is complete when it is paid and the customer is satisfied."),
    scn("basics", "medium", "Grace sells school uniforms in Bafoussam. She has 200,000 FCFA for promotion before la rentrée and three weeks left.", "Which plan is best?", ["Spend everything on a billboard in Yaoundé", "Visit the head teachers of nearby schools, share her price list on WhatsApp with parents' groups (with permission) and offer a small discount for early orders", "Wait for customers to come", "Halve her prices"], 1, "This reaches the right buyers, fits the budget and the time, and keeps her margin; a Yaoundé billboard misses her market."),
    scn("basics", "hard", "Two answers to a scenario seem correct: one solves the root cause for 50,000 FCFA, the other hides the symptom for 20,000 FCFA. The budget is 60,000 FCFA.", "Which should you choose?", ["The 20,000 FCFA option, because it is cheaper", "The 50,000 FCFA option, because it fixes the root cause within budget", "Neither", "Both, even if it exceeds the budget"], 1, "Within the constraints, prefer the answer that solves the root cause."),
    // market
    mc("market", "easy", "Which two mobile money services are widely used in Cameroon?", ["PayPal and Venmo", "MTN Mobile Money and Orange Money", "M-Pesa and Wave only", "Apple Pay and Google Pay"], 1, "MTN Mobile Money and Orange Money are used every day in Cameroon."),
    mc("market", "medium", "How should you confirm a mobile money payment before releasing goods?", ["Look at the customer's screenshot", "Check the operator's message or the balance in your own account", "Ask the rider", "Trust the customer's word"], 1, "Only your own account confirms a payment; screenshots can be faked."),
    ms("market", "medium", "What do formal business customers often need from a supplier? Select all that apply.", ["A quote (devis)", "An invoice and delivery note", "Payment only in coins", "Tax and company documents"], [0, 1, 3], "Formal buyers need paperwork for their accounts and audits."),
    tf("market", "easy", "Cameroon has two official languages, French and English.", true, "French and English are the official languages."),
    scn("market", "medium", "A customer calls: \"I sent you 50,000 FCFA by mistake, please send it back.\" Your account shows no new deposit.", "What should you do?", ["Send 50,000 FCFA back at once to be polite", "Check your own statement; since nothing arrived, send nothing and stay alert to fraud", "Send half", "Give him your PIN to check"], 1, "This is a common fraud. Check your own account and never share your PIN."),
    scn("market", "medium", "A cosmetics seller gets orders on WhatsApp but many buyers disappear after asking the price.", "What is the best first step?", ["Stop showing prices", "Post clear photos with the price in FCFA, what is included and how to pay and receive the goods, then follow up politely", "Add every contact to a large group without asking", "Double the price to look premium"], 1, "Clear information reduces doubt; spam and hidden prices destroy trust."),
    mc("market", "medium", "Which statement about selling across Cameroon's regions is true?", ["Every region buys the same way as Douala", "Buying habits, transport costs and main trades differ, so plans need local adaptation", "Only Yaoundé matters", "Prices must be identical everywhere, whatever the transport cost"], 1, "Regions differ; adapt products, prices and logistics."),
    // buyers
    mc("buyers", "easy", "A shop owner buys a generator. What need is he most likely meeting?", ["Owning a machine", "Keeping the shop open and lit during power cuts", "Using fuel", "Impressing neighbours"], 1, "Customers buy the result the product gives them."),
    mc("buyers", "medium", "Why do small packs (sachets, small bottles) sell well in many Cameroonian markets?", ["They are always cheaper per kilo", "They fit customers' small, daily cash budgets", "The law requires them", "They are easier to counterfeit"], 1, "Many customers buy with daily cash; small units fit their budget, even if the unit price is higher."),
    ms("buyers", "medium", "Which reduce a buyer's risk? Select all that apply.", ["A demonstration or sample", "A guarantee or clear return policy", "References from customers they know", "Refusing to give a receipt"], [0, 1, 2], "Demonstrations, guarantees and references build confidence; refusing receipts does the opposite."),
    mc("buyers", "medium", "In a company, who usually pays the supplier's invoice?", ["The user", "The influencer", "The buyer or the accountant", "The gatekeeper"], 2, "The buyer or accountant handles purchasing and payment."),
    tf("buyers", "easy", "Offering a company's purchasing officer a personal payment to win an order is acceptable if it is paid by mobile money.", false, "It is a bribe whatever the payment method."),
    scn("buyers", "medium", "You sell office chairs. The office manager of a Yaoundé NGO loves your chairs, but the director signs all purchases and the accountant controls the budget.", "What should you do next?", ["Close the deal with the office manager alone", "Ask the office manager to help you present to the director, and prepare a clear quote for the accountant", "Go to the director without telling the office manager", "Lower the price before anyone asks"], 1, "Work with the whole buying group: your supporter, the decision-maker and the person who controls the budget."),
    scn("buyers", "hard", "A trader in Mokolo market wants 30 cartons of tinned tomatoes on credit. You have never sold to her, she has no references, and your cash is tight.", "What is the best answer?", ["Give the 30 cartons on credit to win her", "Refuse to deal with her", "Start with a smaller cash or mobile money order, deliver well, and build to credit once she has paid on time", "Ask her to pay double next time"], 2, "Start small to build trust on both sides without risking your cash."),
    mc("buyers", "medium", "When do sales of school supplies usually rise in Cameroon?", ["In the middle of the school year", "Before la rentrée (the start of the school year)", "Only at Christmas", "Never"], 1, "Families buy for la rentrée; plan stock, cash and promotion for it."),
  ],
};
