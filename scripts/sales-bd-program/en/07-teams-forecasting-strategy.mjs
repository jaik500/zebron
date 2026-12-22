import { check, forLanguage, mc, ms, num, ord, text, tip } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("en");

export default {
  order: 7,
  id: "sales-bd-teams-strategy",
  title: "Sales Teams, Forecasting and Business Development Strategy",
  summary: "Course 7 of 7 in the Zebron Sales and Business Development Program. Lead a sales team with fair targets and pay, forecast sales for stock and cash, choose where to grow and enter new regions and CEMAC markets, legally and ethically.",
  description:
    "The final course moves from selling to building a sales organisation and a growth strategy. It covers hiring, training and paying salespeople, setting targets and coaching, forecasting from the pipeline and from seasons, using forecasts to plan stock and cash, choosing where to grow, and entering a new region of Cameroon or a CEMAC country step by step, with integrity at every level.\n\nEach module ends with a real-problem exercise. Businesses and people in the examples are fictional.",
  level: "advanced",
  cover: "sunrise",
  outcomes: [
    "Hire, train and pay a sales team with fair commissions and territories",
    "Set SMART targets, follow key indicators and coach sellers",
    "Forecast sales from the pipeline and seasonality, and plan stock and cash",
    "Choose growth options: more customers, new products, new markets",
    "Plan entry into a new region or CEMAC market with a test before scaling",
  ],
  skills: ["Sales management", "Targets and KPIs", "Sales forecasting", "Business development strategy", "Market entry"],
  quiz: {
    name: "Sales and BD 7: Teams, Forecasting and Strategy",
    slug: "sales-bd-teams-strategy",
    description: "Sales teams, targets, commissions, forecasting, growth strategy and market entry in Cameroon and CEMAC.",
    tags: ["sales management", "forecasting", "business development", "market entry", "CEMAC", "Cameroon"],
  },
  topics: [
    { key: "teams", name: "Sales teams and targets", description: "Hiring, training, pay and commissions, territories, targets, KPIs and coaching." },
    { key: "forecasting", name: "Forecasting", description: "Weighted pipeline, seasonality, stock and cash planning." },
    { key: "strategy", name: "Strategy and market entry", description: "Growth options, priorities, new regions, CEMAC, OHADA and integrity." },
  ],
  modules: [
    {
      id: "teams-targets",
      title: "Sales Teams and Targets",
      lessons: [
        {
          id: "building-sales-team",
          title: "Building and Paying a Sales Team",
          minutes: 8,
          blocks: [
            text(`
              ## Hiring

              Look for honesty, reliability, curiosity, energy and the ability to listen, more than "talkers". Test with a role-play: give a real objection and see how they respond. Check references. Speaking the customers' languages (French, English, Pidgin, a local language) is a real advantage.

              ## Training

              A new seller needs to know the products, the prices and terms, the customers and the process (how to quote, take an order, confirm a mobile money payment, record a sale). Go with them on visits in the first weeks, then let them lead while you observe.

              ## Pay

              Common structures: **fixed salary**, **commission** (a share of sales or margin) or **both**. A fixed part gives security; a variable part rewards results. Good practice:

              - Pay commission on **margin or on paid sales**, not only on orders: otherwise sellers push discounts and credit to bad payers.
              - Keep the rules simple and written; pay on time.
              - Respect labour law and social security obligations for employees; get advice when in doubt.

              ## Territories

              Divide customers by area or by type (shops, companies, public bodies) so each seller knows their customers and does not fight colleagues for the same ones.
            `),
            tip("If commission is paid on orders, sellers sell. If it is paid on cash collected, sellers sell and collect."),
            scenarioCheck("Your three sellers in Douala earn a commission on every order. Sales are up, but unpaid invoices have doubled and many orders carry big discounts.", "What is the best change?", ["Raise the commission rate", "Pay commission on margin of paid invoices, with clear discount limits", "Remove all commission", "Fire the sellers"], 1, "Linking commission to margin and cash collected aligns sellers with profit and payment."),
          ],
        },
        {
          id: "targets-kpis-coaching",
          title: "Targets, Indicators and Coaching",
          minutes: 8,
          blocks: [
            text(`
              ## SMART targets

              Targets should be **Specific, Measurable, Achievable, Relevant and Time-bound**: "Win 8 new snack-bar customers in Makepe and Logpom by 31 March, each ordering at least 10 crates a week" rather than "sell more". Build targets from the pipeline and conversion rates (Course 2), not from wishes.

              ## Key indicators

              - **Activity:** visits, calls, quotes sent.
              - **Pipeline:** value and number of opportunities by stage.
              - **Results:** sales, margin, new customers, average order.
              - **Cash:** amount collected, days to pay, overdue amounts.
              - **Customers:** repeat rate, complaints.

              Review a few indicators each week with each seller, not fifty.

              ## Coaching

              Go on visits, observe, then ask: "What went well? What would you do differently?" Praise specific behaviour, correct one thing at a time, and agree an action. Recognise good results publicly, and handle problems privately.

              ## Integrity in the team

              Make clear, in writing, that bribes, false promises, fake orders and hidden discounts are forbidden, and apply the rule to everyone, including top sellers.
            `),
            tip("A target nobody believes in demotivates. Build it with the seller, from their pipeline."),
            check("Which target is SMART?", ["\"Sell more this year\"", "\"Win 8 new restaurant customers in Bastos by 31 March, each ordering weekly\"", "\"Be the best seller\"", "\"Do many visits\""], 1, "It is specific, measurable, time-bound and relevant."),
            scenarioCheck("Your best seller reaches 150% of target, but you discover he promised customers delivery times the company cannot keep and gave unapproved discounts.", "What should you do?", ["Ignore it: results are excellent", "Recognise the results but address the behaviour privately and firmly, correct the promises with customers, and apply the same rules as for everyone", "Fire him publicly", "Raise his target"], 1, "Rules apply to everyone; fix the customer problems and coach the behaviour."),
            exercise({
              title: "Set targets my team believes in",
              situation: "Your sellers miss targets and say they are unrealistic, and you are not sure what they do each day.",
              diagnose: ["For each seller, list last quarter's activity, pipeline, sales, margin and cash collected.", "Calculate their conversion rates."],
              plan: ["Build next quarter's targets from their pipeline and rates, with each seller.", "Choose five weekly indicators and a commission rule linked to margin and cash."],
              act: ["Hold a weekly 20-minute review with each seller and one coaching visit a month."],
              measure: ["Track targets reached, margin and overdue amounts by seller each month."],
            }),
          ],
        },
      ],
    },
    {
      id: "forecasting",
      title: "Forecasting",
      lessons: [
        {
          id: "forecasting-sales",
          title: "Forecasting Sales",
          minutes: 8,
          blocks: [
            text(`
              ## Weighted pipeline

              Give each pipeline stage a **probability** based on your history, for example: qualified 10%, needs understood 25%, quote sent 40%, negotiation 70%. Multiply each opportunity's value by its probability and add them up.

              | Opportunity | Value (FCFA) | Stage | Probability | Weighted (FCFA) |
              | --- | --- | --- | --- | --- |
              | Hotel linen, Kribi | 2,000,000 | Negotiation | 70% | 1,400,000 |
              | School benches, Ebolowa | 3,000,000 | Quote sent | 40% | 1,200,000 |
              | Clinic gloves, Douala | 1,000,000 | Qualified | 10% | 100,000 |
              | **Total** | | | | **2,700,000** |

              ## Seasons and history

              Combine the pipeline with last year's same months and known seasons: *la rentrée*, end-of-year festivities, harvests, the rainy season (which slows transport and some trades), Ramadan and other religious periods, budget cycles of companies and public bodies.

              ## Be honest

              A forecast is not a target or a wish. Over-optimistic forecasts lead to too much stock and cash problems; very cautious ones lead to stock-outs. Compare each month's forecast with what really happened and adjust your probabilities.
            `),
            tip("Ask \"what must happen for this deal to close, and when?\" before giving it a high probability."),
            check("An opportunity worth 5,000,000 FCFA is at a stage with a 40% probability. What is its weighted value?", ["500,000 FCFA", "2,000,000 FCFA", "4,000,000 FCFA", "5,000,000 FCFA"], 1, "5,000,000 × 0.40 = 2,000,000 FCFA."),
          ],
        },
        {
          id: "forecasts-stock-cash",
          title: "Using Forecasts for Stock and Cash",
          minutes: 8,
          blocks: [
            text(`
              ## Stock

              From the forecast, decide what to buy and when, taking delivery times into account (imports through the port of Douala can take weeks; local suppliers days). Buy more ahead of strong seasons, less before slow ones, and keep a safety stock for best-sellers.

              ## Cash

              Sales on credit come in later than they happen. A simple monthly cash plan shows money in (cash sales, mobile money, invoices due to be paid) and money out (suppliers, salaries, rent, transport, taxes). It warns you early when a growing business is about to run out of cash, a common way profitable businesses fail.

              ## Scenarios

              Prepare three versions: **expected**, **low** (a big deal lost, a slow season) and **high**. Decide in advance what you will do in the low case: delay a purchase, collect faster, reduce costs, use a credit line.
            `),
            tip("Look at cash every week. Profit is an opinion; cash is a fact."),
            scenarioCheck("A school supplies wholesaler in Yaoundé forecasts strong sales for la rentrée. Most school customers pay 30 to 60 days after delivery, and imported stock must be ordered two months ahead.", "What should the wholesaler plan first?", ["Order as much as possible and hope", "A cash plan for the months before payments come in, then size the import order to the forecast and the cash or financing available", "Stop giving credit to schools", "Wait for la rentrée to order"], 1, "Stock must be ordered ahead and paid before customers pay; size the order to cash and financing."),
            exercise({
              title: "Forecast next quarter",
              situation: "You often run out of stock in busy months, overstock in slow ones, and cash is a surprise every month.",
              diagnose: ["List your open opportunities with value and stage; note last year's sales for the same months.", "Note the seasons and events that affect your sales."],
              plan: ["Calculate a weighted forecast for each month, then low and high versions.", "Build a monthly cash plan from it and decide purchases."],
              act: ["Use the forecast to place orders and plan collections for the quarter."],
              measure: ["Each month compare forecast with actual sales and cash; adjust the probabilities."],
            }),
          ],
        },
      ],
    },
    {
      id: "strategy-market-entry",
      title: "Strategy and Market Entry",
      lessons: [
        {
          id: "bd-strategy",
          title: "Choosing Where to Grow",
          minutes: 8,
          blocks: [
            text(`
              ## Four growth paths

              | | Current products | New products |
              | --- | --- | --- |
              | **Current customers and markets** | Sell more to them (more often, more items, better service) | Develop new products for them |
              | **New customers and markets** | Take current products to new customers, regions or countries | New products for new markets (highest risk) |

              Start where risk is lowest and you have strengths: usually selling more to current customers, then current products to new customers or regions.

              ## Choose with facts

              For each option estimate: the size of the opportunity in FCFA, how hard it is (competition, logistics, regulation, language), what it costs, how long before it pays, and whether you have the people and cash. Score the options and pick one or two, not ten.

              ## Business development actions

              Partnerships with distributors or complementary businesses, new channels (online, agents), new customer groups (companies, public bodies, the diaspora), public tenders, associations and cooperatives. Each needs an owner, a budget, a timeline and indicators.
            `),
            tip("Write your strategy on one page: where you will grow, how, with what budget, and how you will know it works."),
            scenarioCheck("A Bafoussam company makes good spices sold only in the West region. It has a small budget and two sellers.", "Which growth path should it try first?", ["Develop a range of cosmetics for export", "Take its current spices to new customers in Douala and Yaoundé through one wholesaler each, on trial", "Open shops in all ten regions at once", "Change all its products"], 1, "Current products to new nearby markets through partners is lower risk and fits the budget and team."),
          ],
        },
        {
          id: "market-entry-cemac",
          title: "Entering a New Region or CEMAC Market",
          minutes: 9,
          blocks: [
            text(`
              ## Step by step

              1. **Research:** customers, competitors, prices, channels, logistics, languages and rules. Visit, call people, talk to traders and possible partners.
              2. **Test:** a small, low-cost trial, for example one distributor, one city, three months, clear indicators.
              3. **Learn and adjust:** product, packaging, price, terms, partner.
              4. **Scale:** invest more only when the test works.

              ## CEMAC and OHADA

              Cameroon belongs to **CEMAC** (Central African Economic and Monetary Community) with the Central African Republic, Chad, Congo, Equatorial Guinea and Gabon. Neighbouring CEMAC markets are natural next steps for Cameroonian businesses, especially from Douala, a major port for the sub-region. Each country still has its own rules (registration, taxes, product standards, import and export formalities): check them with official sources and a local partner or adviser before you sell.

              **OHADA** (17 member states, including Cameroon and the other CEMAC countries) provides common business law through Uniform Acts, such as General Commercial Law and the simplified recovery of debts, which makes contracts and companies more familiar across borders.

              ## Integrity across borders

              Cross-border trade brings extra risks: informal payments at checkpoints and borders, pressure to under-declare goods, partners who cut corners. Use official channels and documents, refuse and record requests for bribes, choose partners with a clean reputation, and budget for legal costs and time. A business built on corruption can be lost overnight.
            `),
            tip("Before entering a market, write the three things that would make you stop the test, and check them every month."),
            check("Which countries are, with Cameroon, members of CEMAC?", ["Nigeria, Ghana, Senegal, Côte d'Ivoire and Mali", "Central African Republic, Chad, Congo, Equatorial Guinea and Gabon", "Kenya, Uganda, Tanzania, Rwanda and Burundi", "Morocco, Algeria, Tunisia, Libya and Egypt"], 1, "CEMAC's six members are Cameroon, Central African Republic, Chad, Congo, Equatorial Guinea and Gabon."),
            scenarioCheck("A Douala cosmetics company wants to sell in Gabon. A trader in Libreville offers to buy a full container now if the company invoices half the real value to reduce import duties.", "What is the best answer?", ["Accept: it's a big first order", "Refuse the under-invoicing, offer a smaller first order with correct documents, and check Gabon's import rules with official sources and an adviser", "Accept but invoice 75% of the value", "Give up on Gabon"], 1, "Under-declaring is fraud; start with a legal, smaller test and verify the rules."),
            exercise({
              title: "Plan a market test",
              situation: "Your business is doing well in its home city and you want to grow into a new region of Cameroon or a CEMAC country.",
              diagnose: ["Research the target market: customers, competitors, shelf prices, channels, transport, languages and rules (official sources).", "List your strengths and the main risks."],
              plan: ["Write a one-page test plan: where, which partner, which products, price, budget in FCFA, 3-month indicators and stop criteria."],
              act: ["Run the test with one partner and visit the market at least once."],
              measure: ["Each month track sales, margin after transport, payments and feedback against your indicators; decide to stop, adjust or scale."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // teams
    mc("teams", "medium", "Why is it better to pay commission on margin or paid sales rather than only on orders?", ["It is cheaper to calculate", "It stops sellers pushing big discounts and credit to customers who do not pay", "Sellers prefer it", "The law requires it"], 1, "Commission on margin and cash aligns sellers with profit and collection."),
    ms("teams", "medium", "Which qualities matter most when hiring a seller? Select all that apply.", ["Honesty and reliability", "Ability to listen", "Speaking the customers' languages", "Talking the loudest"], [0, 1, 2], "Honesty, listening, reliability and languages matter more than talking a lot."),
    mc("teams", "easy", "What does the T in SMART stand for?", ["Tough", "Time-bound", "Total", "Tactical"], 1, "Specific, Measurable, Achievable, Relevant, Time-bound."),
    mc("teams", "medium", "What is the best way to coach a seller after a visit?", ["Criticise everything in front of the customer", "Ask what went well and what they would do differently, then agree one action", "Say nothing", "Take over all their customers"], 1, "Questions, specific feedback and one action at a time."),
    tf("teams", "easy", "Rules against bribes and false promises should apply to top sellers too.", true, "Integrity rules apply to everyone."),
    scn("teams", "medium", "Two of your sellers argue because both visit the same supermarkets in Yaoundé and each claims the sales.", "What is the best fix?", ["Let them compete", "Define territories or customer lists in writing so each customer has one responsible seller", "Pay both commissions on every sale", "Fire one seller"], 1, "Clear territories prevent conflict and double work."),
    scn("teams", "hard", "You plan to hire your first two sellers for Douala with a monthly budget of 400,000 FCFA for their pay.", "Which pay plan is best?", ["Commission only, on orders", "A modest fixed salary plus a commission on margin of paid sales, in written rules respecting labour law", "A high fixed salary and no targets", "Pay them in products"], 1, "A fixed part for security, variable pay on profitable, paid sales, and legal compliance."),
    // forecasting
    num("forecasting", "medium", "An opportunity is worth 3,000,000 FCFA at a stage with a 70% probability. What is its weighted value in FCFA?", 2100000, 0, "3,000,000 × 0.70 = 2,100,000 FCFA."),
    num("forecasting", "hard", "Two opportunities: 4,000,000 FCFA at 25% and 2,000,000 FCFA at 50%. What is the weighted pipeline total in FCFA?", 2000000, 0, "4,000,000 × 0.25 + 2,000,000 × 0.50 = 1,000,000 + 1,000,000 = 2,000,000 FCFA."),
    mc("forecasting", "medium", "What is the difference between a forecast and a target?", ["None", "A forecast is your honest estimate of what will happen; a target is what you aim for", "A target is always lower", "A forecast is set by customers"], 1, "Mixing them leads to bad stock and cash decisions."),
    ms("forecasting", "medium", "Which can affect sales seasonally in Cameroon? Select all that apply.", ["La rentrée", "The rainy season", "End-of-year festivities", "The colour of your logo"], [0, 1, 2], "School, weather, festivities, harvests, religious periods and budget cycles create seasons."),
    tf("forecasting", "medium", "A profitable business can still fail if it runs out of cash.", true, "Credit sales and stock tie up cash; plan it."),
    scn("forecasting", "medium", "Your forecasts have been 40% above actual sales for six months, and your warehouse is full of slow stock.", "What should you do?", ["Keep forecasting the same way", "Compare forecasts with actual results by stage, lower the probabilities to match your history, and reduce orders until stock normalises", "Stop forecasting", "Raise prices"], 1, "Calibrate probabilities with real results and adjust purchases."),
    // strategy
    mc("strategy", "medium", "Which growth path usually carries the highest risk?", ["Selling more to current customers", "Current products to new customers", "New products for current customers", "New products for new markets"], 3, "Both the product and the market are unknown."),
    mc("strategy", "easy", "What should come before scaling into a new market?", ["A large investment", "A small test with clear indicators", "Hiring 20 people", "A national advertising campaign"], 1, "Research, test, learn, then scale."),
    ms("strategy", "medium", "Which are members of CEMAC? Select all that apply.", ["Cameroon", "Gabon", "Chad", "Nigeria"], [0, 1, 2], "CEMAC: Cameroon, Central African Republic, Chad, Congo, Equatorial Guinea, Gabon. Nigeria is not a member."),
    mc("strategy", "medium", "What is OHADA?", ["A Cameroonian bank", "An organisation of 17 states with common business law (Uniform Acts)", "A mobile money service", "A customs office"], 1, "OHADA harmonises business law through Uniform Acts across its 17 member states."),
    tf("strategy", "easy", "Under-invoicing goods to reduce import duties is an acceptable way to win a first export order.", false, "It is customs fraud and puts the business at risk."),
    ord("strategy", "medium", "Put the market entry steps in order.", ["Research the market", "Run a small test", "Learn and adjust", "Scale up"], "Research, test, adjust, then scale."),
    scn("strategy", "hard", "You have budget for one growth project: (A) a new product line for your current customers, estimated 6,000,000 FCFA a year, or (B) your current products in a new region through a distributor, estimated 8,000,000 FCFA a year. B needs less investment and your team knows the products well.", "Which should you choose, and why?", ["A, because new products are always better", "B, because it has the higher estimated return, lower investment and uses products the team knows", "Neither", "Both at once with the same budget"], 1, "B wins on return, cost and capability; then review after a test."),
    scn("strategy", "medium", "At a checkpoint on the way to Chad, an officer asks your driver for an unofficial payment to let the truck pass, though all documents are in order.", "What is the company policy that should apply?", ["Pay and add it to the price", "The driver refuses politely, keeps documents and records ready, notes the details and reports through official channels; the company supports him", "Pay double to go faster next time", "Stop all deliveries to Chad forever"], 1, "Refuse, record and report; the company must back staff who refuse bribes."),
    scnMs("strategy", "hard", "You are writing a one-page strategy for the next year.", "What should it contain? Select all that apply.", ["Where you will grow and how", "The budget in FCFA and who owns each action", "Indicators to know if it works", "A list of every possible idea, with no priorities"], [0, 1, 2], "Strategy means choices with owners, budgets and indicators."),
  ],
};
