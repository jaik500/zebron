import { check, courseVideo, forLanguage, mc, ms, ord, text, tip } from "../../lib/program-helpers.mjs";
import { scenarioGuideLesson } from "../../lib/scenario-guide.mjs";

const { tf, scenarioCheck, scn } = forLanguage("en");

export default {
  order: 1,
  id: "marketing-fundamentals-cameroon",
  title: "Marketing Fundamentals and the Cameroon Market",
  summary: "Course 1 of 9 in the Zebron Marketing and Digital Marketing Program. How to answer scenario questions, what marketing is, how customers decide, and how the Cameroon market works: formal and informal trade, Douala and Yaoundé, two languages and mobile money.",
  description:
    "Start here. This course explains what marketing really is (much more than advertising), the core ideas every marketer uses (needs, wants, demand, value, exchange), how people decide what to buy, and how the market in Cameroon works: the formal and informal sectors, the big markets of Douala and Yaoundé, bilingual French and English audiences, mobile money and WhatsApp-first buying.\n\nIt starts with a short guide on **how to answer scenario questions**: many questions in this program describe a real situation with a goal, a budget in FCFA and limits, and ask for the *best* answer, not just a correct one.\n\nAll businesses and people in the examples are fictional.",
  level: "beginner",
  cover: "sunrise",
  outcomes: [
    "Answer scenario questions with a clear method: goal, constraints, eliminate, choose the best",
    "Explain what marketing is and how it differs from selling and advertising",
    "Use the core ideas: needs, wants, demand, value, satisfaction and exchange",
    "Describe the stages a customer goes through before and after buying",
    "Describe the main features of the Cameroon market and what they mean for a marketer",
    "Explain the role of a marketing or outreach officer in a growing company",
  ],
  skills: ["Marketing concepts", "Customer value", "Buyer behaviour", "Cameroon market", "Marketing roles"],
  quiz: {
    name: "Marketing: Fundamentals and the Cameroon Market",
    slug: "marketing-fundamentals-cameroon",
    description: "Core marketing ideas, buyer behaviour and the Cameroon market.",
    tags: ["marketing", "cameroon", "fundamentals", "customer value", "buyer behaviour"],
  },
  topics: [
    { key: "basics", name: "What marketing is", description: "Needs, wants, value, exchange and marketing orientations." },
    { key: "buyers", name: "How customers decide", description: "The buying process and what influences it." },
    { key: "cameroon", name: "The Cameroon market", description: "Formal and informal trade, cities, languages, mobile money and the marketer's role." },
  ],
  modules: [
    {
      id: "basics",
      title: "What Marketing Is",
      lessons: [
        {
          id: "welcome-video",
          title: "Welcome to the program",
          minutes: 2,
          blocks: [courseVideo("zebron-marketing-welcome-en.mp4", "Welcome to the Marketing and Digital Marketing program (1 minute). Video made with an AI voice."), check("What do you need to earn the program certificate?", ["Watch this video only", "Finish the nine courses and pass the final exam", "Pay a fee at the end", "Finish course 1 only"], 1, "The certificate needs all nine courses and a pass on the final exam in the Test Center.")],
        },
        scenarioGuideLesson("en"),
        {
          id: "what-is-marketing",
          title: "Marketing Is Creating Value for Customers",
          minutes: 8,
          blocks: [
            text(`
              ## More than advertising

              Many people think marketing means posters, radio spots and Facebook posts. Those are only **promotion**, one small part. **Marketing** is the whole work of understanding what customers need, creating an offer that meets that need better than the alternatives, making it easy to find and buy, telling people about it, and keeping them satisfied so they come back and recommend you.

              A simple definition: **marketing is creating, communicating and delivering value to customers, in a way that is profitable for the business.**

              ## The core ideas

              - **Needs**: basic human requirements: food, safety, belonging, respect, learning.
              - **Wants**: the specific form a need takes, shaped by culture and income. Hunger is a need; *a plate of ndolé with plantain* is a want.
              - **Demand**: a want backed by the ability and willingness to pay.
              - **Value**: what the customer gets (benefits) compared with what it costs them (money, time, effort, risk).
              - **Satisfaction**: how well the experience matched what the customer expected.
              - **Exchange**: the customer gives something (usually money) and gets something they value more.
            `),
            text(`
              ## Value is decided by the customer

              A taxi-moto ride across Douala at rush hour may be worth more to a nurse late for her shift than an air-conditioned taxi that sits in traffic. The business does not decide what value is: **the customer does**, by comparing your offer with their other choices, including doing nothing.

              > **Fictional example.** *Ndolé Express*, a small kitchen in Akwa, Douala, used to sell only at its counter. The owner noticed office workers had little time at lunch. She started taking orders on WhatsApp by 11:00 and delivering by 12:30, paid by MTN MoMo or Orange Money. Same food, more value: it saves the customer time and effort.
            `),
            tip("When you describe your product, talk about the customer's benefit (\"lunch at your desk in 30 minutes\"), not only its features (\"we cook ndolé\")."),
            check("Which best describes marketing?", ["Only advertising on radio and social media", "Creating, communicating and delivering value to customers profitably", "Selling as much as possible whatever the customer needs", "Setting the lowest price in the market"], 1, "Promotion is one part; marketing covers the whole value the customer gets."),
            scenarioCheck("A juice seller in Bonamoussadi sells 500 FCFA bottles at her stall. Office workers nearby say they have no time to walk to her. Her budget is small.", "What is the best first move?", ["Lower the price to 300 FCFA","Take WhatsApp orders and deliver to the offices at lunch","Print expensive billboards","Change the juice recipe"], 1, "The problem is time and convenience, not price or taste. Delivery adds value at little cost."),
          ],
        },
        {
          id: "marketing-orientations",
          title: "Ways a Business Can Think About the Market",
          minutes: 7,
          blocks: [
            text(`
              ## Five orientations

              | Orientation | The business believes… | Risk |
              | --- | --- | --- |
              | **Production** | Customers want what is cheap and available. | Ignores what customers actually want. |
              | **Product** | Customers want the best quality and features. | A great product nobody asked for ("marketing myopia"). |
              | **Selling** | Customers must be pushed hard to buy. | One-time sales, unhappy customers, bad word of mouth. |
              | **Marketing** | Find out what customers need and serve it better than competitors. | Takes research and patience. |
              | **Societal marketing** | Serve customers *and* the long-term good of society. | Needs real commitment, not slogans. |

              ## Why the marketing orientation wins

              Keeping a customer usually costs less than finding a new one, and happy customers bring others. In Cameroon, where **word of mouth** in families, churches, *tontines* (njangi) and WhatsApp groups travels fast, one disappointed customer can tell hundreds of people in a day.
            `),
            tip("Selling starts with what you have; marketing starts with what the customer needs."),
            check("A company makes a very advanced phone but never asks customers what they need. Which orientation is this?", ["Marketing", "Product", "Societal marketing", "Selling"], 1, "Focusing on product features without customer insight is the product orientation."),
            scenarioCheck("A shoe shop owner tells his staff to push every customer to buy the old stock, whatever size they need. Sales rise this month, but complaints rise too.", "What is the best advice?", ["Keep pushing: sales are up","Help customers find what fits their need, and clear old stock with a fair offer","Stop selling old stock forever","Hide the complaints"], 1, "A selling orientation wins once and loses customers; meet needs and clear stock honestly."),
          ],
        },
      ],
    },
    {
      id: "buyers",
      title: "How Customers Decide",
      lessons: [
        {
          id: "buying-process",
          title: "The Buying Process",
          minutes: 8,
          blocks: [
            text(`
              ## Five stages

              1. **Need recognition**: the customer notices a problem ("my phone battery dies by noon").
              2. **Information search**: asks friends, looks on Facebook, visits a shop, asks in a WhatsApp group.
              3. **Evaluation of alternatives**: compares brands, prices, warranty, where to buy.
              4. **Purchase decision**: chooses, then may still change their mind (a friend's opinion, a price surprise, no change for a 10,000 FCFA note, the mobile money network is down).
              5. **Post-purchase behaviour**: satisfied or not; recommends, complains, returns or stays silent.

              Marketing works at **every** stage: making people aware of the need, being easy to find in the search, standing out in the comparison, removing obstacles at purchase, and following up afterwards.

              ## Low and high involvement

              A sachet of water or airtime is a quick, habitual purchase. A motorbike, a school for a child or land in Yaoundé is a **high-involvement** purchase: long search, many opinions, family discussions. Plan more information, proof and patience for high-involvement products.
            `),
            tip("Post-purchase doubt is normal for big purchases. A thank-you message and a quick check-in a few days later reduce it and win recommendations."),
            check("A customer is comparing three brands of solar lamp on price and warranty. Which stage is this?", ["Need recognition", "Evaluation of alternatives", "Post-purchase behaviour", "Purchase decision"], 1, "Comparing options is the evaluation stage."),
            scenarioCheck("Customers often ask about your solar kits on WhatsApp but stop answering when told to pay the full 150,000 FCFA in advance to a number they don't know.", "What is the best change?", ["Stop replying to WhatsApp","Offer payment on delivery or a small deposit, with your shop address and a receipt","Raise the price","Ask for payment by bank cheque"], 1, "The obstacle is risk at the purchase stage; reduce it."),
          ],
        },
        {
          id: "influences",
          title: "What Influences Buyers",
          minutes: 7,
          blocks: [
            text(`
              ## Four groups of influences

              - **Cultural**: culture, region, language, religion. Food tastes in the Littoral, the West and the North differ; French and English shape how people search and read.
              - **Social**: family, friends, community and opinion leaders. In many Cameroonian families, big purchases are decided together, and elders, pastors or respected traders influence choices.
              - **Personal**: age, job, income, lifestyle. A student in Buea and a civil servant in Yaoundé buy differently.
              - **Psychological**: motivation, perception, beliefs and past experiences (trust is built slowly, lost fast).

              ## Trust and risk

              Many buyers fear counterfeits, poor quality or paying for an online order that never arrives. That is why **cash or mobile money on delivery**, visible reviews, a real shop address, a phone number that answers and clear return rules all increase sales.
            `),
            tip("Ask new customers: \"How did you hear about us?\" The answer tells you which influences matter most."),
            check("A young woman buys a skin cream because her favourite church choir leader recommends it. Which influence is strongest?", ["Social (opinion leader)", "Psychological (memory)", "Economic (exchange rate)", "Technological"], 0, "Recommendations from respected people are social influences."),
            scenarioCheck("You launch a skin cream for women aged 25–40 in Yaoundé. Your research shows they trust advice from women in their church groups more than adverts.", "With 100,000 FCFA, what is the best use?", ["One radio spot","Free samples and a short talk for church women's groups, with permission from the leaders","Posters in a boys' school","A TV advert"], 1, "Social influence is strongest here; use it respectfully."),
          ],
        },
      ],
    },
    {
      id: "cameroon",
      title: "The Cameroon Market",
      lessons: [
        {
          id: "cameroon-market",
          title: "Features of the Cameroon Market",
          minutes: 9,
          blocks: [
            text(`
              ## Formal and informal

              A large share of trade happens in the **informal sector**: market stalls, street sellers (*sauveteurs*), small kiosks, tailors, mechanics and home businesses, often without a registered brand or website. The formal sector includes supermarkets, banks, telecoms, schools and registered companies. A marketer in Cameroon must reach **both**: formal companies are customers and partners; informal traders are often your distributors and your customers.

              ## Cities and regions

              **Douala** is the economic capital and main port: big markets (Marché Central, Mboppi, Sandaga, Ndokoti), dense traffic, fast-moving trade. **Yaoundé**, the political capital, has many civil servants, universities and embassies (Mokolo, Mfoundi markets). Other cities (Bafoussam, Garoua, Bamenda, Buea, Limbe, Kribi) and rural areas have different incomes, languages and habits. Do not assume a message that works in Bonapriso will work in Garoua.

              ## Two official languages

              French and English are both official languages; most people speak French, and the North-West and South-West regions are mainly English-speaking. Many people also speak local languages and Pidgin. Decide the language of every campaign **for its audience**, and for national campaigns, produce both.
            `),
            text(`
              ## Mobile money and WhatsApp

              **MTN Mobile Money (MoMo)** and **Orange Money** are how many people pay, save and send money, even without a bank account. A sales funnel in Cameroon usually ends with "pay by MoMo or Orange Money" or "pay on delivery", not a card form.

              **WhatsApp** is the main channel for talking to businesses: people ask prices, see product photos, send voice notes and confirm orders there. Facebook is widely used to discover businesses; TikTok is growing fast with young audiences.

              ## Data and devices

              Many people use low-cost Android phones and buy data in small bundles. Heavy videos and websites cost them money. Light images, short videos, clear text and pages that load fast reach more people.
            `),
            tip("Plan for both worlds: a WhatsApp catalogue and mobile money for most customers, an invoice and bank transfer for companies."),
            check("Why do many Cameroonian online sales end with mobile money or payment on delivery?", ["Card payments are illegal", "Many customers pay with MoMo or Orange Money and want to avoid risk with unknown sellers", "Mobile money is free for everyone", "Banks refuse online shops"], 1, "Mobile money is widely used, and paying on delivery lowers the buyer's risk."),
            scenarioCheck("A Douala company wants to sell school bags in Bamenda, Buea and Douala in August.", "Which plan is best?", ["Adverts only in French","French and English messages, mobile money and payment on delivery, launched before the rentrée","Only an English website with card payment","Wait until November"], 1, "Language, payment habits and timing all matter."),
          ],
        },
        {
          id: "marketer-role",
          title: "The Marketing and Outreach Officer",
          minutes: 6,
          blocks: [
            text(`
              ## What the job involves

              In a growing company, a marketing or outreach officer often:

              - finds and visits potential customers and partners (schools, churches, businesses, associations);
              - represents the brand at events, markets and fairs;
              - posts and answers on social media and WhatsApp;
              - collects feedback and contact details (with permission);
              - reports results: people reached, sign-ups, sales, cost.

              ## Habits of good marketers

              Listen more than you talk; write down what customers say; respect people's time and privacy; never promise what the company cannot deliver; measure what you do; learn from what does not work. Be honest: a lie in marketing is a debt your company pays later.
            `),
            tip("Keep a simple daily log: who you met, what they needed, what you promised, what happens next."),
            check("An outreach officer's report should include…", ["Only the number of flyers printed", "People reached, sign-ups or sales, and what it cost", "Their personal opinions about competitors", "Customers' phone numbers posted publicly"], 1, "Results and cost show whether the work is paying off."),
            scenarioCheck("At a school fair, a parent gives you their number to receive the training timetable. A colleague wants to add all collected numbers to a promotions group for another product.", "What do you do?", ["Add them: more reach","Use the numbers only for the timetable, as promised, and ask before any other use","Share the list with your colleague's friends","Delete your own record"], 1, "Personal data is used only for the purpose people agreed to."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("basics", "easy", "Which of these is a NEED rather than a WANT?", ["A bottle of a particular soft drink", "Something to drink", "A plate of poulet DG", "A pair of branded sneakers"], 1, "Thirst (something to drink) is a basic need; a specific brand is a want."),
    mc("basics", "easy", "Demand is…", ["Any wish a person has", "A want backed by the ability and willingness to pay", "The total production of a factory", "The price set by the government"], 1, "Demand needs both the want and the ability to pay."),
    mc("basics", "medium", "Who decides how much value a product has?", ["The factory", "The customer, by comparing benefits with costs and alternatives", "The marketing manager", "The tax office"], 1, "Value is perceived by the customer."),
    ms("basics", "medium", "Which are costs a customer weighs when judging value? Select all that apply.", ["The price", "Time spent travelling to buy", "The risk the product is fake", "The seller's profit margin"], [0, 1, 2], "Customers weigh money, time, effort and risk; they rarely know the seller's margin."),
    mc("basics", "medium", "A business pushes customers hard to buy whatever stock it has, without caring if they come back. Which orientation is this?", ["Marketing", "Selling", "Societal marketing", "Production"], 1, "Aggressive pushing of existing stock is the selling orientation."),
    mc("basics", "medium", "Which orientation focuses on customers' needs and also on the long-term good of society?", ["Production", "Product", "Selling", "Societal marketing"], 3, "Societal marketing adds society's long-term interest."),
    tf("basics", "easy", "Promotion (advertising, posts, posters) is only one part of marketing.", true, "Marketing also covers product, price, distribution, service and more."),
    tf("basics", "medium", "Keeping an existing customer usually costs less than winning a new one.", true, "Retention is generally cheaper than acquisition, and loyal customers refer others."),
    mc("basics", "hard", "A kitchen adds WhatsApp ordering and delivery but keeps the same food and price. What has changed?", ["Nothing: the product is the same", "The value: customers save time and effort", "Only the cost to the business", "The customer's need"], 1, "Reducing time and effort raises the value customers get."),
    ord("buyers", "easy", "Put the stages of the buying process in order.", ["Need recognition", "Information search", "Evaluation of alternatives", "Purchase decision", "Post-purchase behaviour"], "This is the classic five-stage buying process."),
    mc("buyers", "easy", "A customer asks in a WhatsApp group which shop sells good solar panels. Which stage is this?", ["Need recognition", "Information search", "Purchase decision", "Post-purchase behaviour"], 1, "Asking for recommendations is searching for information."),
    mc("buyers", "medium", "Which is a high-involvement purchase for most families?", ["A sachet of water", "Airtime credit", "Choosing a private school for a child", "A loaf of bread"], 2, "School choices cost a lot, last long and involve the whole family."),
    mc("buyers", "medium", "A buyer feels unsure after paying for an expensive motorbike. What is the best thing the seller can do?", ["Nothing: the sale is done", "Follow up, thank them and confirm warranty and service", "Offer the same bike to their neighbours at a lower price", "Block their number"], 1, "Following up reduces post-purchase doubt and builds referrals."),
    ms("buyers", "medium", "Which are SOCIAL influences on buying? Select all that apply.", ["Family members", "A respected pastor or community leader", "Friends in a njangi group", "The customer's own memory of a bad product"], [0, 1, 2], "Memory and past experience are psychological influences."),
    mc("buyers", "medium", "Which change most lowers the risk felt by a first-time online buyer?", ["Asking for full payment in advance to an unknown number", "Payment on delivery and a phone number that answers", "Removing the shop address", "Hiding reviews"], 1, "Payment on delivery and reachable staff reduce perceived risk."),
    tf("buyers", "medium", "The purchase decision stage can still be changed by unexpected problems such as the mobile money network being down.", true, "Obstacles at purchase can stop a sale even after the choice is made."),
    mc("buyers", "hard", "Food tastes and habits differ between the Littoral, the West and the North. Which group of influences is this?", ["Cultural", "Psychological", "Personal income only", "Technological"], 0, "Regional culture shapes preferences."),
    mc("cameroon", "easy", "Which city is Cameroon's economic capital and main port?", ["Yaoundé", "Douala", "Garoua", "Bamenda"], 1, "Douala is the economic capital and main port; Yaoundé is the political capital."),
    tf("cameroon", "easy", "French and English are both official languages of Cameroon.", true, "Cameroon has two official languages."),
    ms("cameroon", "medium", "Which are common ways Cameroonian customers pay small businesses? Select all that apply.", ["MTN Mobile Money", "Orange Money", "Cash on delivery", "Paper cheques for every street purchase"], [0, 1, 2], "Mobile money and cash dominate small purchases."),
    mc("cameroon", "medium", "Why should a brand use light images and short videos for many Cameroonian audiences?", ["Phones cannot show colour", "Many people buy data in small bundles and pay for every megabyte", "The law forbids long videos", "Long videos always look unprofessional"], 1, "Data cost matters; light content reaches more people."),
    mc("cameroon", "medium", "Which statement about the informal sector is most accurate for a marketer?", ["It can be ignored", "Informal traders can be both distributors and customers", "It only exists in villages", "It never uses mobile phones"], 1, "Informal traders sell, distribute and buy; marketers must reach them."),
    mc("cameroon", "medium", "Which channel do many Cameroonians use to ask a business for prices and send voice notes?", ["Fax", "WhatsApp", "Post office letters", "Billboards"], 1, "WhatsApp is the main conversation channel with businesses."),
    mc("cameroon", "medium", "A national campaign will run in Douala, Yaoundé, Bamenda and Buea. What should you do about language?", ["Use only French", "Prepare French and English versions", "Use only English", "Use no text at all"], 1, "Bamenda and Buea are mainly English-speaking; a national campaign needs both."),
    mc("cameroon", "hard", "An outreach officer collects phone numbers at a school fair. What should they do?", ["Post them in a public group", "Collect them with permission, keep them safe and use them only for the purpose explained", "Sell them to another company", "Add everyone to a broadcast list without asking"], 1, "Personal data must be collected with consent, kept secure and used for the stated purpose."),
    scn("basics", "hard", "A bakery in Mvog-Mbi has the best bread in the area but customers queue 20 minutes each morning and many leave.", "With little money, what should the owner do first?", ["Advertise on radio","Reduce waiting: pre-orders on WhatsApp and a second serving point at peak time","Raise prices","Change the bread"], 1, "Value includes time; fix the queue before spending on promotion."),
    scn("buyers", "hard", "A family is choosing a private school. The father reads the brochure, but the grandmother and the pastor's opinion count most. You are the school's outreach officer.", "What is the best approach?", ["Only send the father a price list","Invite the whole family to an open day and share testimonials from respected parents","Offer a discount only if they sign today","Call the pastor and pressure him"], 1, "A high-involvement purchase with social influences needs information and trust for the whole family."),
    scn("cameroon", "hard", "Your online clothing shop's videos are 4 minutes long in HD. Analytics show most viewers in Douala stop after 10 seconds.", "What is the best change?", ["Make videos longer","Short, light videos with the product and price in the first seconds, plus photos","Stop using video forever","Post only at midnight"], 1, "Low-data audiences need short, light content with the key information first."),
    scn("cameroon", "medium", "A Yaoundé distributor wants to reach market traders in Mokolo who have no websites and pay in cash or mobile money.", "What is the best channel?", ["Email newsletters","Visits to the market and a WhatsApp catalogue, with MoMo, Orange Money or cash","A LinkedIn campaign","Only a website with card payment"], 1, "Reach informal traders where and how they already buy."),
    scn("basics", "medium", "Two phone shops on the same street sell the same phone at the same price. One transfers your contacts and gives a 3-month guarantee.", "Why do most customers choose it?", ["It has a bigger sign","It gives more value for the same cost","It is further away","Customers choose randomly"], 1, "Extra service raises customer value."),
  ],
};
