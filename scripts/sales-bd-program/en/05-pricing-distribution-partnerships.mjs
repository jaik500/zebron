import { check, forLanguage, mc, ms, num, ord, text, tip } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("en");

export default {
  order: 5,
  id: "sales-bd-pricing-distribution",
  title: "Pricing, Margins, Distribution and Partnerships",
  summary: "Course 5 of 7 in the Zebron Sales and Business Development Program. Set prices in FCFA that customers can pay and still earn a margin, reach customers through wholesalers and distributors, solve transport problems and build partnerships.",
  description:
    "Many businesses sell a lot and still lose money, or have a good product that never reaches customers outside their city. This course covers costs, margin and markup, pricing for customers with low or irregular incomes, the distribution chain from importers and wholesalers in Douala and Yaoundé to retailers across the regions, logistics and transport, and choosing and managing distributors and partners.\n\nEach module ends with a real-problem exercise. Businesses and people in the examples are fictional.",
  level: "intermediate",
  cover: "sunrise",
  outcomes: [
    "Calculate cost, margin and markup and set a walk-away price",
    "Price for low purchasing power without destroying margin",
    "Design a distribution chain with fair margins at each level",
    "Plan logistics and transport across Cameroon's regions",
    "Choose, contract and manage distributors and partners",
  ],
  skills: ["Pricing", "Margins", "Distribution", "Logistics", "Partnerships"],
  quiz: {
    name: "Sales and BD 5: Pricing, Distribution and Partnerships",
    slug: "sales-bd-pricing-distribution",
    description: "Costs, margin and markup, pricing in FCFA, distribution chains, logistics and partners.",
    tags: ["sales", "pricing", "margin", "distribution", "partnerships", "Cameroon"],
  },
  topics: [
    { key: "pricing", name: "Pricing and margins", description: "Costs, margin, markup, discounts and pricing for low purchasing power." },
    { key: "distribution", name: "Distribution and logistics", description: "Channels, wholesalers, distributors, retailers, transport and stock." },
    { key: "partnerships", name: "Partnerships", description: "Choosing, contracting and managing distributors and partners." },
  ],
  modules: [
    {
      id: "pricing-margins",
      title: "Pricing and Margins",
      lessons: [
        {
          id: "cost-margin-markup",
          title: "Cost, Margin and Markup",
          minutes: 9,
          blocks: [
            text(`
              ## Know your full cost

              The **full cost** of what you sell includes the purchase price and everything to get it to the customer: transport, customs and taxes where they apply, handling, storage, losses and breakages, packaging, mobile money fees, and a share of rent, salaries and electricity.

              ## Margin and markup

              - **Gross margin** (FCFA) = selling price − cost.
              - **Margin %** = (price − cost) ÷ **price** × 100.
              - **Markup %** = (price − cost) ÷ **cost** × 100.

              Example: cost 4,000 FCFA, price 5,000 FCFA. Margin = 1,000 FCFA = **20% of the price**, markup = **25% of the cost**. Confusing the two is a common and costly mistake.

              ## Discounts eat margin fast

              With a 20% margin, a 10% discount (price 4,500 FCFA) leaves 500 FCFA margin, **half** of what you had. To earn the same total margin you must sell **twice as many**.

              ## Taxes

              Formal businesses charge and pay taxes such as VAT where they apply. Prices to companies are often discussed **excluding tax (HT)** and invoiced **including tax (TTC)**. Check current rates and your obligations with the tax administration (impots.cm) or an accountant, and say clearly whether a price is HT or TTC.
            `),
            tip("Before any discount, ask: how many more units must I sell to earn the same margin?"),
            check("Cost 8,000 FCFA, price 10,000 FCFA. What is the margin as a percentage of the price?", ["8%", "20%", "25%", "80%"], 1, "(10,000 − 8,000) ÷ 10,000 = 20%. The markup on cost would be 25%."),
            scenarioCheck("Joseph sells phone accessories in Douala with a 25% margin. A competitor cuts prices, and Joseph thinks of a permanent 20% discount on everything.", "What is the main problem with his plan?", ["None: lower prices always win", "His margin would fall from 25% to about 6%, so he would need to sell about five times as many units to earn the same", "Customers do not like discounts", "Discounts are illegal"], 1, "On a 100 FCFA price with a 75 FCFA cost, a 20% cut leaves 5 FCFA on an 80 FCFA price, about 6%. He would need 25 ÷ 5 = 5 times as many units to earn the same margin."),
          ],
        },
        {
          id: "pricing-low-purchasing-power",
          title: "Pricing for Low Purchasing Power",
          minutes: 8,
          blocks: [
            text(`
              ## Ways to be affordable and profitable

              - **Pack sizes:** small units (sachets, 250 g, single portions) let customers buy with the cash they have today. The price per kilo can be higher and still fair, because packing costs more.
              - **Price points:** prices that match the money people carry (100, 200, 500, 1,000 FCFA) make buying easy.
              - **Good-better-best:** a basic version for tight budgets and a premium one for others.
              - **Payment plans:** a deposit and instalments for larger items (with the credit rules from Course 4).
              - **Bundles:** a pack of products the customer needs together at a slightly better price.
              - **Group buying:** associations, *njangi* groups or cooperatives buy in volume for their members.

              ## Avoid

              - Selling below full cost to "win the market": you finance your customers until your cash runs out.
              - Hidden reductions in quantity or quality. Customers notice, and it can be illegal.
              - Different prices for the same thing to similar customers without a reason: word spreads quickly.
            `),
            tip("Ask customers what they can spend per purchase, then design a pack for that amount."),
            scenarioCheck("A Bafoussam dairy sells yoghurt in 1-litre bottles at 2,000 FCFA. Many students and workers say it is too expensive for them, but they like the taste.", "What is the best option?", ["Cut the 1-litre price to 1,200 FCFA", "Add a small cup at a price point such as 300 FCFA with a fair margin, keeping the 1-litre bottle", "Add water to the yoghurt to cut costs", "Ignore students and workers"], 1, "A smaller unit at an easy price point opens the market without cutting the margin on the big bottle; diluting is dishonest."),
            exercise({
              title: "Fix my prices",
              situation: "Your business is busy but there is never enough money at the end of the month.",
              diagnose: ["Calculate the full cost of your five best-selling products (include transport, losses, fees and a share of overheads).", "Calculate each product's margin % and markup %."],
              plan: ["Find products sold below or near full cost.", "Choose one change: a new price, a pack size, a bundle or fewer discounts."],
              act: ["Apply it for one month and explain it to customers honestly."],
              measure: ["Compare units sold, total margin in FCFA and cash at month-end, before and after."],
            }),
          ],
        },
      ],
    },
    {
      id: "distribution-logistics",
      title: "Distribution and Logistics",
      lessons: [
        {
          id: "distribution-channels",
          title: "Distribution Channels in Cameroon",
          minutes: 8,
          blocks: [
            text(`
              ## The chain

              Many consumer goods travel: **manufacturer or importer → wholesaler or distributor → semi-wholesaler → retailer (shop, kiosk, market stall, bayam-sellam) → consumer.** Big wholesale hubs are in Douala (for example around Mboppi and Marché Central) and Yaoundé (Mokolo, Mvog-Mbi), and regional towns have their own wholesalers.

              ## Direct or indirect

              | | Direct (you sell to the end customer) | Indirect (through partners) |
              | --- | --- | --- |
              | Margin | You keep it all | Shared along the chain |
              | Reach | Limited by your team and transport | Wide, through partners' networks |
              | Control | High: price, service, brand | Lower: depends on partners |
              | Cost | Your staff, shops, vehicles | Partner margins, support, credit |

              ## Margins along the chain

              Each level needs a margin that pays its costs and its risk. If the shelf price is 1,000 FCFA, the retailer, the semi-wholesaler and the wholesaler each need their share. **Set your price to partners so that the final shelf price is one consumers can pay** and every level earns enough to push your product.
            `),
            tip("Visit a few shops that sell your product and note the shelf price. It tells you whether your chain works."),
            check("Which is an advantage of selling direct to end customers?", ["Wider reach at no cost", "You keep the whole margin and control price and service", "No need for staff or transport", "Partners carry the credit risk"], 1, "Direct selling keeps the margin and control, but reach is limited by your own team and transport."),
            scenarioCheck("A Douala biscuit maker sells to wholesalers at 800 FCFA a pack. In Ebolowa, shops sell the pack at 1,500 FCFA and sales are poor. Wholesalers and semi-wholesalers each add a large margin and transport is expensive.", "What should the maker look at first?", ["Stop selling in Ebolowa", "The margins and transport costs along the chain to Ebolowa, to bring the shelf price closer to what consumers pay for similar biscuits", "Raise the price to wholesalers", "Advertise on national TV"], 1, "The shelf price is too high because of the chain; review margins and transport (for example a regional stockist) before spending on promotion."),
          ],
        },
        {
          id: "logistics-transport",
          title: "Logistics and Transport",
          minutes: 8,
          blocks: [
            text(`
              ## Transport options

              - **Motorbikes and tricycles:** fast in town, cheap for small loads, limited protection from rain.
              - **Bus and travel agencies:** send parcels between cities at moderate cost; pack well, keep the receipt and tell the customer the agency and time.
              - **Trucks and pick-ups:** for volume; plan loads to fill them.
              - **Rail:** on the lines that serve Douala, Yaoundé and the north (Ngaoundéré), useful for heavy goods.

              ## Plan for the real conditions

              Roads change with the **rainy season**; some areas are slower or more expensive to reach, and security conditions differ by region. Build these into your delivery promises and prices: promise what you can keep.

              ## Stock

              Too little stock loses sales; too much ties up cash and risks damage, theft and expiry. Track what sells, reorder before you run out (count how long a delivery takes), store goods dry and safe, and sell oldest stock first (*first in, first out*), especially food, cosmetics and medicines.

              ## Delivery is part of the sale

              Confirm the address and a phone number, agree the delivery time, check goods with the customer at delivery, get the delivery note signed or a confirmation message, and collect or confirm payment.
            `),
            tip("Add transport cost to your price per region, or set a minimum order for free delivery."),
            scenarioCheck("A Douala company sends its products to customers in Bamenda by travel agency. Customers often complain that parcels arrive late and damaged, and many cancel.", "What is the best fix?", ["Stop selling in Bamenda", "Improve packing, choose a reliable agency, send the agency receipt and expected arrival time to each customer, and consider a local stockist", "Raise the price to cover cancellations", "Blame the customers"], 1, "Fix the delivery promise: packing, a reliable carrier, clear information and possibly local stock."),
            exercise({
              title: "Reach customers outside my city",
              situation: "Customers in other towns ask for your product, but deliveries are slow and expensive and you lose money on many orders.",
              diagnose: ["List orders from outside your city for the last two months: town, value, transport cost, delivery time, problems.", "Calculate the transport cost as a % of each order."],
              plan: ["Choose one improvement: a minimum order, grouped deliveries on set days, a better carrier, or a stockist in the main town.", "Set the delivery price or rule per region."],
              act: ["Apply it for one month and inform customers clearly."],
              measure: ["Compare delivery time, complaints, cancellations and margin per order before and after."],
            }),
          ],
        },
      ],
    },
    {
      id: "partnerships",
      title: "Partnerships",
      lessons: [
        {
          id: "choosing-distributors",
          title: "Choosing and Contracting Distributors",
          minutes: 8,
          blocks: [
            text(`
              ## What to look for

              - **Reach:** the shops, areas and customers they already serve.
              - **Capacity:** warehouse, vehicles, sales staff, cash to buy stock.
              - **Reputation:** ask their customers and other suppliers; check how they pay.
              - **Fit:** do they sell competing brands? Will they push yours?
              - **Legality:** registered, paying taxes, no counterfeit goods.

              ## Put the agreement in writing

              A distribution agreement should cover: territory and customers, exclusivity or not, prices and discounts, minimum orders or targets, payment terms and credit limit, who pays transport, marketing support, stock and returns, use of your brand, reporting (sales by area), how long it lasts and how it ends. Get advice from a lawyer for large or exclusive agreements.

              ## Exclusivity

              Exclusivity (only one distributor in an area) can motivate a partner to invest, but only give it with **targets**: if they do not reach them, the exclusivity ends.
            `),
            tip("Start with a trial period (for example three months) and clear targets before any long or exclusive agreement."),
            scenarioCheck("A wholesaler in Garoua wants exclusivity for your juice in the whole North region for five years. He has a good reputation but has never sold juice.", "What is the best answer?", ["Sign five years' exclusivity today", "Offer a written trial (for example six months) with exclusivity tied to sales targets, then extend if he meets them", "Refuse to work with him", "Give him exclusivity for all of Cameroon"], 1, "Exclusivity should be earned with targets and a trial, especially with a partner new to the product."),
          ],
        },
        {
          id: "managing-partners",
          title: "Managing Partners and Growing Together",
          minutes: 8,
          blocks: [
            text(`
              ## Support partners to sell

              Partners sell what is easy and profitable to sell. Help them: train their sellers, give samples and point-of-sale material, share price lists in French and English, answer quickly, deliver on time, and visit their best customers with them.

              ## Watch the numbers

              Each month, look at sales by partner and area, payment delays, stock levels, shelf prices and complaints. Discuss problems early and openly.

              ## Other partnerships

              - **Sales agents** who sell for a commission, useful to enter a new area without fixed costs (written agreement, clear commission, no promises outside your terms).
              - **Complementary businesses:** a solar installer with an electronics shop, a school supplies seller with a bookshop.
              - **Associations and cooperatives** that buy for their members.
              - **Mobile money and delivery partners** that make paying and receiving easier.

              ## Protect your brand

              Counterfeits and parallel imports are common. Mark your packaging, tell partners and customers how to recognise genuine products, and act quickly with partners when fakes appear.
            `),
            tip("A partner who is always late to pay is a credit risk, not just a slow customer: apply your credit rules."),
            scenarioCheck("Your distributor in Yaoundé sells well but pays 60 days late and sells your products above the agreed shelf price, and retailers complain.", "What is the best action?", ["Do nothing: sales are good", "Meet the distributor, show the figures, restate the agreed terms, set a plan with dates for payments and prices, and apply your agreement if nothing changes", "Stop supplying immediately without a word", "Lower your prices to all other distributors"], 1, "Address problems openly with facts, agree a plan and use the written agreement."),
            exercise({
              title: "Find my first distributor",
              situation: "You want to reach a region where you have no customers and no team.",
              diagnose: ["List three possible distributors or agents in that region.", "Check each one: reach, capacity, reputation, fit, legality (ask their customers and suppliers)."],
              plan: ["Choose one and draft the key terms: territory, prices, targets, payment, support, trial period.", "Plan the support you will give in the first three months."],
              act: ["Sign a trial agreement and launch together, with a visit to their main customers."],
              measure: ["Track monthly sales, payment days and shelf prices against the targets."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // pricing
    num("pricing", "medium", "Cost 6,000 FCFA, price 8,000 FCFA. What is the margin as a percentage of the price?", 25, 0, "(8,000 − 6,000) ÷ 8,000 = 25%."),
    num("pricing", "medium", "Cost 6,000 FCFA, price 8,000 FCFA. What is the markup as a percentage of the cost? (Round to the nearest whole number.)", 33, 1, "(8,000 − 6,000) ÷ 6,000 ≈ 33%."),
    mc("pricing", "easy", "Which costs belong in the full cost of a product? Pick the most complete answer.", ["The purchase price only", "Purchase price, transport, losses, fees and a share of overheads", "Rent only", "Taxes only"], 1, "Full cost includes everything to get the product to the customer."),
    mc("pricing", "medium", "With a 20% margin, a 10% discount reduces your margin per unit by about…", ["10%", "Half", "A quarter", "Nothing"], 1, "Margin goes from 20 to 10 per 100 of the original price: it is halved."),
    ms("pricing", "medium", "Which are good ways to serve customers with low purchasing power? Select all that apply.", ["Smaller pack sizes", "Easy price points (100, 500, 1,000 FCFA)", "Good-better-best options", "Secretly reducing the quantity in the pack"], [0, 1, 2], "Hidden quantity reductions are dishonest; the others are fair ways to be affordable."),
    tf("pricing", "medium", "A price quoted HT excludes tax; a price quoted TTC includes tax.", true, "HT: hors taxes; TTC: toutes taxes comprises."),
    scn("pricing", "hard", "A new competitor sells below cost to win customers in your area. You cannot match the price without losing money.", "What is the best strategy?", ["Match the price and lose money until the competitor leaves", "Keep a fair price, strengthen value (service, reliability, credit for good customers, delivery) and offer a basic option where possible", "Spread rumours about the competitor", "Close the business"], 1, "Selling below cost cannot last; compete on value and offer affordable options without destroying your margin."),
    // distribution
    ord("distribution", "medium", "Put this distribution chain in order.", ["Importer or manufacturer", "Wholesaler", "Semi-wholesaler", "Retailer", "Consumer"], "Goods move from the source through wholesale levels to retailers and consumers."),
    mc("distribution", "medium", "What is the main advantage of indirect distribution (through partners)?", ["You keep all the margin", "Wider reach through partners' networks", "Total control over prices", "No need for support"], 1, "Partners extend reach; you share margin and some control."),
    mc("distribution", "medium", "Why must you think about every level's margin when you set your price to distributors?", ["You don't need to", "So the final shelf price is affordable and every level earns enough to push your product", "To make the product as expensive as possible", "Because the law sets each margin"], 1, "If a level earns too little, it won't push your product; if the shelf price is too high, consumers won't buy."),
    mc("distribution", "easy", "What does first in, first out (FIFO) mean for stock?", ["Sell the newest stock first", "Sell the oldest stock first", "Never sell old stock", "Buy only once a year"], 1, "Selling oldest stock first reduces expiry and damage."),
    tf("distribution", "easy", "Delivery promises should take the rainy season and road conditions into account.", true, "Promise what you can keep in real conditions."),
    scn("distribution", "medium", "Your shop in Yaoundé runs out of your best-selling product every month because deliveries from Douala take a week and you order only when the shelf is empty.", "What should you do?", ["Order twice as much every time without thinking", "Calculate weekly sales and reorder when stock falls to about one week's sales plus a small safety stock", "Stop selling the product", "Raise the price until it sells less"], 1, "Reorder before you run out, based on sales and delivery time."),
    scn("distribution", "hard", "A cosmetics brand sells only through its own shop in Bonapriso. Demand is growing in Bafoussam, Bamenda and Kribi, but the brand has little cash.", "What is the best way to grow?", ["Open three company shops at once with a loan", "Find one reputable distributor or agent per town on trial terms, with training, targets and clear prices", "Send products by post to anyone who asks", "Wait until there is more cash"], 1, "Partners extend reach with little capital; trial terms and targets limit the risk."),
    // partnerships
    ms("partnerships", "medium", "What should you check before choosing a distributor? Select all that apply.", ["Reach and customers served", "Capacity: storage, vehicles, staff, cash", "Reputation and payment record", "Their favourite colour"], [0, 1, 2], "Reach, capacity, reputation, fit and legality matter."),
    mc("partnerships", "medium", "When should you give a distributor exclusivity?", ["Always, at once", "Only with targets, ideally after a trial period", "Never under any conditions", "Only if they ask twice"], 1, "Exclusivity should be earned and kept with targets."),
    ms("partnerships", "medium", "What belongs in a written distribution agreement? Select all that apply.", ["Territory and exclusivity", "Prices, targets and payment terms", "How the agreement ends", "The distributor's personal bank PIN"], [0, 1, 2], "Territory, prices, targets, payment, support, duration and ending; never secrets like a PIN."),
    mc("partnerships", "easy", "How is a sales agent usually paid?", ["A fixed salary only", "A commission on the sales they make", "Free products only", "By the customer"], 1, "Agents usually work for a commission defined in writing."),
    tf("partnerships", "medium", "A partner who sells well but always pays late should be managed with your credit rules.", true, "Late payment is a credit risk whatever the sales volume."),
    scn("partnerships", "medium", "Retailers report fake copies of your product in markets in Douala.", "What is the best first response?", ["Ignore it", "Tell partners and customers how to recognise genuine products, work with distributors to trace the source, and consider better packaging marks", "Lower your price to the fake's price", "Stop selling in Douala"], 1, "Help people recognise genuine products, trace the source and protect your brand."),
    scn("partnerships", "hard", "A solar kit installer and an electronics shop in Bamenda consider a partnership: the shop sells kits, the installer installs them.", "What makes this partnership most likely to work?", ["A handshake and no details", "A written agreement on who sells, who installs, prices, commission or margin split, warranty and handling complaints", "The shop doubles the price", "Each one keeps its customers secret"], 1, "Clear written roles, money and service terms prevent conflicts between partners."),
    scnMs("partnerships", "medium", "You want your distributor's sellers to push your product more.", "Which actions help? Select all that apply.", ["Train their sellers on the product", "Give samples and point-of-sale material", "Deliver on time and answer quickly", "Pay their sellers secretly without the distributor knowing"], [0, 1, 2], "Support partners openly; secret payments to a partner's staff are unethical."),
  ],
};
