import { check, mc, ms, num, ord, text, tf, tip } from "../lib/program-helpers.mjs";
import { balance } from "./balance.mjs";

export default balance({
  order: 4,
  id: "marketing-pricing-distribution",
  title: "Pricing in FCFA and Distribution",
  summary: "Course 4 of 9 in the Zebron Marketing and Digital Marketing Program. Set prices in FCFA with costs, margins and break-even, choose pricing strategies, and get products to customers through markets, distributors and delivery.",
  description:
    "Price is the only P that brings money in. This course shows how to calculate cost, markup, margin and break-even in FCFA; the main pricing strategies (cost-plus, value-based, competition-based, penetration, skimming, bundles, instalments); and how to design distribution in Cameroon: wholesalers in the big markets, retailers and kiosks, distributors in the regions, your own shop, delivery by moto and inter-city agencies, and online.\n\nAll businesses and figures in the examples are fictional.",
  level: "beginner",
  cover: "sky",
  outcomes: [
    "Calculate unit cost, markup, margin and break-even in FCFA",
    "Choose a pricing strategy that fits your positioning",
    "Use discounts, bundles and instalments without destroying profit",
    "Design distribution channels for urban and regional customers",
    "Organise delivery and payment on delivery safely",
  ],
  skills: ["Pricing", "Break-even analysis", "Margins", "Distribution channels", "Delivery logistics"],
  quiz: {
    name: "Marketing: Pricing and Distribution",
    slug: "marketing-pricing-distribution",
    description: "Costs, margins, break-even, pricing strategies and distribution channels in Cameroon.",
    tags: ["marketing", "pricing", "fcfa", "break-even", "distribution", "cameroon"],
  },
  topics: [
    { key: "costs", name: "Costs, margins and break-even", description: "Unit cost, markup, margin and break-even in FCFA." },
    { key: "strategies", name: "Pricing strategies", description: "Cost-plus, value-based, competitive, penetration, skimming, discounts and instalments." },
    { key: "distribution", name: "Distribution", description: "Channels, intermediaries, delivery and payment on delivery." },
  ],
  modules: [
    {
      id: "costs",
      title: "Costs, Margins and Break-Even",
      lessons: [
        {
          id: "costs-margins",
          title: "Costs, Markup and Margin",
          minutes: 9,
          blocks: [
            text(`
              ## Know your costs

              - **Variable costs** change with each unit sold: ingredients, packaging, the delivery fee per order, a sales commission.
              - **Fixed costs** stay the same whatever you sell in a month: rent, salaries, electricity subscription, the stall fee.
              - **Unit cost** = variable cost per unit + (fixed costs ÷ units sold).

              ## Markup and margin are different

              - **Markup** is profit as a share of **cost**: (price − cost) ÷ cost.
              - **Margin** is profit as a share of **price**: (price − cost) ÷ price.

              > **Fictional example.** A bottle of homemade bissap juice costs 300 FCFA to make and sells for 500 FCFA. Profit per bottle: 200 FCFA. Markup: 200 ÷ 300 = **66.7%**. Margin: 200 ÷ 500 = **40%**.

              Retailers usually talk about margin; mixing up the two is a common and costly mistake.

              ## Prices in FCFA

              Choose prices customers can pay easily: round amounts (500, 1,000, 2,500, 5,000 FCFA) avoid problems with change. Remember that some payment methods have fees: check the current MoMo and Orange Money merchant and withdrawal fees and include them in your costs or prices.
            `),
            tip("Write every cost down for one full month before setting final prices. Small costs (transport, airtime, bags) add up."),
            check("A product costs 2,000 FCFA and sells for 2,500 FCFA. What is the margin?", ["25%", "20%", "50%", "500%"], 1, "Margin = 500 ÷ 2,500 = 20%. (The markup is 25%.)"),
            check("Scenario: A tailor prices dresses at 9,000 FCFA because material costs 6,000 FCFA. At month's end he has no profit. What did he most likely forget?", ["Nothing","Fixed costs such as rent, the assistant and electricity","The colour of the fabric","Customers' names"], 1, "Unit cost includes a share of fixed costs."),
          ],
        },
        {
          id: "break-even",
          title: "Break-Even",
          minutes: 8,
          blocks: [
            text(`
              ## The break-even point

              The **break-even point** is the number of units you must sell so total revenue equals total cost (no profit, no loss).

              **Break-even units = fixed costs ÷ (price − variable cost per unit)**

              The bottom part, price − variable cost, is the **contribution** per unit: what each sale contributes to paying fixed costs.

              > **Fictional example.** *Mboppi Wax*, a tailor, pays 150,000 FCFA a month in fixed costs (rent, an assistant, electricity). A dress sells for 12,000 FCFA; fabric, thread and buttons cost 7,000 FCFA. Contribution: 5,000 FCFA. Break-even: 150,000 ÷ 5,000 = **30 dresses a month**. Every dress after the 30th adds 5,000 FCFA of profit.

              ## Using break-even

              - To test a price: if break-even needs 200 sales a month and you can only make 80, the plan does not work.
              - To judge a promotion: a 10% discount cuts contribution, so you need more sales just to earn the same.
              - To plan marketing spend: a 50,000 FCFA campaign must bring at least 50,000 ÷ contribution extra sales to pay for itself.
            `),
            tip("Before any discount, calculate how many extra sales you need just to stay where you are."),
            check("Fixed costs are 100,000 FCFA a month, price 2,000 FCFA, variable cost 1,500 FCFA. What is the break-even point?", ["50 units", "200 units", "67 units", "500 units"], 1, "100,000 ÷ (2,000 − 1,500) = 200 units."),
            check("Scenario: Fixed costs are 200,000 FCFA a month, price 5,000 FCFA, variable cost 3,000 FCFA. You can make at most 80 units a month. What is the best conclusion?", ["The plan works","Break-even is 100 units, above your capacity: change price, costs or capacity","Break-even is 40 units","Profit is guaranteed"], 1, "200,000 ÷ 2,000 = 100 units, more than you can make."),
          ],
        },
      ],
    },
    {
      id: "strategies",
      title: "Pricing Strategies",
      lessons: [
        {
          id: "pricing-methods",
          title: "Cost, Value and Competition",
          minutes: 8,
          blocks: [
            text(`
              ## Three ways to start

              - **Cost-plus**: unit cost + a chosen markup. Simple and safe, but ignores what customers will pay.
              - **Competition-based**: set near competitors' prices. Common in markets where buyers compare stall by stall.
              - **Value-based**: price on the value the customer perceives. Highest profit when you have a real point of difference (speed, guarantee, quality, convenience).

              Good practice: costs set the **floor**, customer value sets the **ceiling**, and competitors show where you sit between them.

              ## Launch strategies

              - **Penetration pricing**: start low to win many customers fast (useful when customers are price-sensitive and volume lowers your costs). Hard to raise later.
              - **Price skimming**: start high for early adopters, then lower (new technology, unique products).

              ## Psychological pricing and bargaining

              Prices like 4,900 FCFA feel lower than 5,000 FCFA, but in cash markets they create change problems; many Cameroonian sellers prefer round numbers. Where bargaining is expected (markets), sellers often start above their target price; in shops and online, **fixed, displayed prices** build trust and save time.
            `),
            tip("If customers never negotiate and always say yes immediately, your price may be too low."),
            check("A new mobile data app starts with very low prices to win many users quickly. Which strategy is this?", ["Skimming", "Penetration pricing", "Cost-plus", "Premium pricing"], 1, "Starting low to grow fast is penetration pricing."),
            check("Scenario: Your delivery is the fastest in town and customers love it. Competitors charge 1,000 FCFA; you charge 1,000 FCFA too. What is the best pricing approach?", ["Cut to 700 FCFA","Value-based: test a slightly higher price for guaranteed speed","Copy whatever rivals do","Make it free"], 1, "A real point of difference supports value-based pricing."),
          ],
        },
        {
          id: "discounts-instalments",
          title: "Discounts, Bundles and Instalments",
          minutes: 7,
          blocks: [
            text(`
              ## Discounts

              Use discounts with a purpose (clear old stock, reward loyalty, win trial) and a **deadline**. Constant discounts teach customers to wait and damage your brand.

              ## Bundles and quantity prices

              - **Bundles**: a phone + case + screen protector for one price; a "rentrée scolaire pack".
              - **Quantity prices**: a lower price per unit for wholesale buyers or a carton.

              ## Instalments and pay-as-you-go

              Many Cameroonian customers cannot pay a large amount at once. Instalment plans (school fees in three parts, a solar kit paid daily or weekly by mobile money) open the market to more buyers. Write the plan down clearly: total price, number and dates of payments, what happens if a payment is late. Hidden charges break trust and may break consumer protection rules.

              ## Price promises and honesty

              Show the full price, including delivery, before the customer pays. Fake "was 50,000 FCFA, now 20,000 FCFA" claims are dishonest and harm the brand.
            `),
            tip("Instead of cutting price, add value: free delivery in your zone, a small gift, a longer guarantee."),
            check("Which makes an instalment plan trustworthy?", ["Not mentioning the total price", "Clear written total, payment dates and late-payment rules", "Changing the amount each month without notice", "Only explaining it after the first payment"], 1, "Clear, written terms build trust."),
            check("Scenario: Parents can't pay 90,000 FCFA in one go for a training course in September. What is the best offer?", ["A permanent 50% discount","Three written instalments of 30,000 FCFA by MoMo or Orange Money, with clear dates","Payment only in cash at once","No offer"], 1, "Instalments open the market while keeping the price."),
          ],
        },
      ],
    },
    {
      id: "distribution",
      title: "Distribution",
      lessons: [
        {
          id: "channels",
          title: "Distribution Channels in Cameroon",
          minutes: 8,
          blocks: [
            text(`
              ## Channel levels

              - **Direct** (zero level): producer → customer (your own shop, WhatsApp orders, door-to-door).
              - **One level**: producer → retailer → customer (supermarkets, boutiques, kiosks).
              - **Two levels**: producer → wholesaler → retailer → customer. Typical for consumer goods: wholesalers in Douala markets supply retailers across the country.
              - **Three levels**: an agent or distributor in a region between producer and wholesaler.

              Each intermediary takes a margin but adds value: stock, credit, transport, customers you could never reach alone.

              ## Intensity

              - **Intensive**: everywhere possible (soap, airtime, drinks).
              - **Selective**: a few chosen outlets (electronics, branded clothing).
              - **Exclusive**: one dealer per area (motorbikes, some luxury goods).

              ## Working with distributors

              Agree in writing: prices and margins, credit terms, minimum orders, area, returns, and how you support them (posters, training, samples). Visit regularly; a distributor sells the brand they see most often.
            `),
            tip("Small traders often decide what to stock based on credit terms and how fast a product sells, not on advertising."),
            check("Selling airtime in as many kiosks and shops as possible is…", ["Exclusive distribution", "Selective distribution", "Intensive distribution", "Direct distribution"], 2, "Wide availability everywhere is intensive distribution."),
            check("Scenario: You want your juice in many small shops in Bafoussam, but you can't visit them all. What is the best channel choice?", ["Only sell from your Douala kitchen","Work with a local distributor under a written agreement","Exclusive distribution in one shop","Stop selling there"], 1, "An intermediary adds reach you cannot build alone."),
          ],
        },
        {
          id: "delivery",
          title: "Delivery and Payment on Delivery",
          minutes: 7,
          blocks: [
            text(`
              ## Last-mile delivery

              Inside cities, motorbike couriers and delivery services carry most small orders. Between cities, inter-city bus and travel agencies often carry parcels. Set clear delivery zones and fees (for example: Akwa and Bonanjo, Bonamoussadi, Makepe, PK zones), and delivery times you can keep.

              ## Payment on delivery

              Payment on delivery reduces the buyer's risk but raises yours: refused orders, wasted trips, cash handling. Good practice:

              - confirm every order by call or WhatsApp before sending;
              - ask for a small deposit by mobile money for distant or custom orders;
              - let the courier collect MoMo or Orange Money to avoid carrying cash;
              - record every delivery: order, courier, time, amount, payment reference.

              ## Stock and availability

              Running out of stock loses sales and customers to competitors. Track what sells, reorder before you run out, and tell customers honestly when something is unavailable and when it will return.
            `),
            tip("Track your refusal rate (orders refused at the door). If it is high, improve order confirmation or ask for deposits."),
            check("What reduces refused payment-on-delivery orders?", ["Sending orders without confirming them", "Confirming each order by call or WhatsApp before dispatch", "Raising delivery fees without notice", "Using a different courier every day"], 1, "Confirmation filters out fake or hesitant orders."),
            check("Scenario: 30% of your payment-on-delivery orders are refused at the door. What is the best change?", ["Stop delivering","Confirm every order by call or WhatsApp, and ask a small deposit for far zones","Double prices","Change courier daily"], 1, "Confirmation and deposits cut refusals."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("costs", "easy", "Which is a fixed cost for a small shop?", ["Packaging for each item sold", "Monthly rent", "The delivery fee per order", "Ingredients"], 1, "Rent does not change with the number of units sold."),
    num("costs", "medium", "A product costs 400 FCFA and sells for 600 FCFA. What is the markup in percent?", 50, 0.5, "Markup = (600 − 400) ÷ 400 = 50%."),
    num("costs", "medium", "A product costs 400 FCFA and sells for 500 FCFA. What is the margin in percent?", 20, 0.5, "Margin = (500 − 400) ÷ 500 = 20%."),
    num("costs", "medium", "Fixed costs are 240,000 FCFA a month. A product sells for 3,000 FCFA and its variable cost is 1,800 FCFA. How many units must be sold to break even?", 200, 0, "Contribution = 1,200 FCFA; 240,000 ÷ 1,200 = 200 units."),
    mc("costs", "medium", "What is contribution per unit?", ["Price minus variable cost per unit", "Price plus fixed cost", "Fixed costs divided by price", "The tax on each unit"], 0, "Contribution pays fixed costs, then profit."),
    tf("costs", "medium", "Markup and margin of the same product always have the same percentage.", false, "Markup divides profit by cost; margin divides by price, so markup is higher."),
    num("costs", "hard", "A campaign costs 60,000 FCFA. Each extra sale contributes 1,500 FCFA. How many extra sales does the campaign need just to pay for itself?", 40, 0, "60,000 ÷ 1,500 = 40 extra sales."),
    mc("costs", "medium", "Why do many Cameroonian sellers prefer round prices such as 1,000 or 5,000 FCFA?", ["The law forbids other prices", "They avoid problems with giving change in cash", "They are always more profitable", "Mobile money only accepts round amounts"], 1, "Round amounts make cash transactions easier."),
    mc("strategies", "easy", "Cost-plus pricing means…", ["Copying competitors' prices", "Adding a chosen markup to the unit cost", "Pricing on what the customer values", "Starting high and lowering later"], 1, "Cost-plus = cost + markup."),
    mc("strategies", "medium", "In good pricing practice, what sets the price ceiling?", ["Your costs", "The value customers perceive", "The tax office", "The cheapest competitor"], 1, "Costs set the floor; perceived value sets the ceiling."),
    mc("strategies", "medium", "A unique new gadget is launched at a high price for early buyers, then lowered later. This is…", ["Penetration pricing", "Price skimming", "Bundling", "Cost-plus"], 1, "Skimming takes high prices from early adopters first."),
    mc("strategies", "medium", "What is a main risk of penetration pricing?", ["Customers never buy", "It is hard to raise prices later", "It is illegal", "It needs no customers"], 1, "Customers anchor on the low launch price."),
    ms("strategies", "medium", "Which are good reasons to offer a discount? Select all that apply.", ["Clearing old stock", "Rewarding loyal customers", "Getting new customers to try, with a deadline", "Every day forever, without a reason"], [0, 1, 2], "Permanent discounts teach customers to wait."),
    mc("strategies", "medium", "A \"rentrée scolaire pack\" with a bag, notebooks and pens at one price is an example of…", ["Bundling", "Skimming", "Exclusive distribution", "A fixed cost"], 0, "Several products sold together at one price is a bundle."),
    tf("strategies", "medium", "Instalment plans can open a market to customers who cannot pay a large sum at once.", true, "Paying in parts makes bigger purchases possible."),
    mc("strategies", "hard", "Customers always accept your price immediately and never negotiate. What may this suggest?", ["Your price is too high", "Your price may be too low", "You should stop selling", "Your costs are too high"], 1, "No resistance at all often means you are leaving money on the table."),
    mc("strategies", "hard", "Which practice is dishonest and harms the brand?", ["Showing the full price with delivery before payment", "A fake \"was 50,000, now 20,000 FCFA\" claim", "A clear bundle price", "A deadline on a real promotion"], 1, "Fake reference prices mislead customers."),
    ord("distribution", "medium", "Put a two-level consumer goods channel in order.", ["Producer", "Wholesaler", "Retailer", "Customer"], "Goods move from producer to wholesaler to retailer to customer."),
    mc("distribution", "easy", "Selling through your own WhatsApp orders and delivering yourself is…", ["A direct (zero-level) channel", "A two-level channel", "Exclusive distribution", "Wholesale"], 0, "No intermediary: a direct channel."),
    mc("distribution", "medium", "A motorbike brand gives one dealer the only right to sell in Bafoussam. This is…", ["Intensive distribution", "Selective distribution", "Exclusive distribution", "Direct distribution"], 2, "One dealer per area is exclusive distribution."),
    ms("distribution", "medium", "What should be agreed in writing with a distributor? Select all that apply.", ["Prices and margins", "Credit terms", "Area and returns", "The distributor's personal passwords"], [0, 1, 2], "Agree commercial terms, never personal credentials."),
    mc("distribution", "medium", "What value do wholesalers in Douala's big markets add?", ["None: they only take margin", "They hold stock, give credit and reach retailers across the country", "They design the product", "They set the government's prices"], 1, "Intermediaries add stock, credit, transport and reach."),
    mc("distribution", "medium", "For a distant or custom order with payment on delivery, which reduces the seller's risk?", ["Asking for a small mobile money deposit", "Sending without any contact", "Doubling the price", "Refusing all orders"], 0, "A deposit shows commitment and covers part of the cost."),
    tf("distribution", "medium", "Recording each delivery's courier, time, amount and payment reference helps prevent losses and disputes.", true, "Records make problems traceable."),
    mc("distribution", "hard", "Many orders are refused at the door. What should you check first?", ["Whether orders are confirmed before dispatch", "The colour of the logo", "The courier's age", "The number of followers"], 0, "Weak confirmation is the usual cause of refusals."),
    mc("costs", "hard", "Scenario: A promotion cuts your price from 2,000 to 1,800 FCFA. Variable cost is 1,200 FCFA. Before, you sold 300 units. How many must you sell to earn the same total contribution?", ["300","400","360","450"], 1, "Before: 300 × 800 = 240,000. After: 600 per unit, so 240,000 ÷ 600 = 400 units."),
    mc("strategies", "hard", "Scenario: A new data-saving app enters a market of price-sensitive students, and costs fall as users grow. Which launch price strategy fits best?", ["Skimming","Penetration pricing","Premium pricing","No price"], 1, "Price-sensitive buyers and falling costs favour penetration."),
    mc("strategies", "medium", "Scenario: Your shop has had \"-50%\" signs all year. Customers now refuse to pay full price. What happened?", ["Customers became richer","Constant discounts taught customers to wait and damaged the brand","Prices are too low","Nothing"], 1, "Discounts need a purpose and a deadline."),
    mc("distribution", "hard", "Scenario: You sell motorbikes and want strong after-sales service in each town. Which distribution intensity fits best?", ["Intensive: every kiosk","Exclusive or selective dealers who can provide service","Street sellers","Online only"], 1, "Complex products need chosen dealers able to give service."),
    mc("distribution", "medium", "Scenario: A courier shows a customer's MoMo screenshot and wants to hand over a 60,000 FCFA order. What should he do?", ["Hand it over","Wait until the payment shows in the business account","Take cash instead and keep it","Cancel the order"], 1, "Screenshots can be faked; check the account."),
  ],
});
