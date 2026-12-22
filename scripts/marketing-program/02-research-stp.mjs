import { check, mc, ms, num, ord, text, tf, tip } from "../lib/program-helpers.mjs";
import { balance } from "./balance.mjs";

export default balance({
  order: 2,
  id: "marketing-research-segmentation-positioning",
  title: "Customer Research, Segmentation, Targeting and Positioning",
  summary: "Course 2 of 9 in the Zebron Marketing and Digital Marketing Program. Find out what customers need with low-cost research, divide the market into segments, choose your targets and position your brand clearly.",
  description:
    "Good marketing starts with knowing the customer. This course shows how to run low-cost research in Cameroon (interviews, short surveys on WhatsApp and Google Forms, observation in markets, studying competitors), how to size a market, and how to use **segmentation, targeting and positioning (STP)** to decide who you serve and why they should choose you.\n\nAll businesses and people in the examples are fictional.",
  level: "beginner",
  cover: "teal",
  outcomes: [
    "Plan simple primary and secondary research with a clear question",
    "Write unbiased survey and interview questions",
    "Estimate the size of a market",
    "Segment a market and choose target segments",
    "Write a positioning statement and a value proposition",
  ],
  skills: ["Market research", "Survey design", "Market sizing", "Segmentation", "Targeting", "Positioning"],
  quiz: {
    name: "Marketing: Research, Segmentation and Positioning",
    slug: "marketing-research-segmentation-positioning",
    description: "Customer research, market sizing, segmentation, targeting and positioning.",
    tags: ["marketing", "market research", "segmentation", "targeting", "positioning", "cameroon"],
  },
  topics: [
    { key: "research", name: "Customer research", description: "Research questions, primary and secondary data, surveys and interviews." },
    { key: "segmentation", name: "Segmentation and targeting", description: "Segmentation bases, market sizing and choosing targets." },
    { key: "positioning", name: "Positioning", description: "Positioning statements, value propositions and competitors." },
  ],
  modules: [
    {
      id: "research",
      title: "Customer Research on a Small Budget",
      lessons: [
        {
          id: "research-basics",
          title: "Primary and Secondary Research",
          minutes: 8,
          blocks: [
            text(`
              ## Start with a question

              Research is only useful if it answers a decision. Write the decision first: *"Should we open a second shop in Yaoundé or deliver there from Douala?"* Then list what you need to know: how many likely customers, what they pay now, how they buy, who they buy from.

              ## Two kinds of data

              - **Secondary data** already exists: reports from the National Institute of Statistics (INS), ministries, the telecom regulator, chambers of commerce, competitors' websites and pages, news articles. Cheap and fast, but may be old or not exactly your question.
              - **Primary data** you collect yourself: interviews, surveys, observation, test sales. Fits your question, but costs time.

              Check secondary sources first, then collect primary data to fill the gaps.

              ## Qualitative and quantitative

              **Qualitative** research (interviews, group discussions, observation) tells you *why* and *how*. **Quantitative** research (surveys with many answers, sales data) tells you *how many* and *how much*. Use interviews to discover the right questions, then a survey to count.
            `),
            text(`
              ## Low-cost methods that work in Cameroon

              - **Talk to 10–15 customers** one by one, in person or by phone. Ask about their last purchase, not their opinions in general.
              - **Observe**: stand near a market stall at Marché Central or Mokolo for an hour and count who buys what, at what price, and how they pay.
              - **Mystery shopping**: visit or message competitors as a customer: prices, speed of reply, delivery.
              - **Short surveys** by WhatsApp link or Google Forms: 5–8 questions, in French and English, light to load.
              - **Test sales**: offer a small batch and see if people actually pay. What people do matters more than what they say.
            `),
            tip("Ask \"When did you last buy…? Where? How much did you pay?\" rather than \"Would you buy…?\" People are kind about the future and accurate about the past."),
            check("Which is secondary data?", ["Interviews you run with 12 shop owners", "A published report from the National Institute of Statistics", "A survey you send by WhatsApp", "Counting customers at a market stall"], 1, "Secondary data already exists; you did not collect it yourself."),
            check("Scenario: You must decide in two weeks whether to deliver to Yaoundé from Douala. You have 50,000 FCFA for research. What is the best plan?", ["A national survey company","Check existing data, then call 15 likely Yaoundé customers and try a small test delivery","Ask only your family","Guess"], 1, "Secondary data, a few interviews and a test fit the budget and the decision."),
          ],
        },
        {
          id: "good-questions",
          title: "Writing Good Questions",
          minutes: 7,
          blocks: [
            text(`
              ## Avoid bias

              | Problem | Bad question | Better question |
              | --- | --- | --- |
              | Leading | "Don't you agree our juice is the best?" | "How would you rate our juice from 1 to 5?" |
              | Double-barrelled | "Is our delivery fast and cheap?" | Two questions: speed, then price. |
              | Vague | "Do you buy often?" | "How many times did you buy last month?" |
              | Too personal too early | Income as question 1 | Ask sensitive questions last, and make them optional (use ranges). |

              ## Sampling

              A **sample** is the group you ask. It should look like your target customers. Surveying only your friends or only your current customers gives a biased picture. Write down who answered (city, age range, customer or not) so you can see who is missing.

              ## Respect and consent

              Explain who you are, why you are asking and how answers will be used. Ask before recording a voice note or keeping a phone number. Keep answers confidential and only collect what you need.
            `),
            tip("Test your survey on three people before sending it to 300. Any question they hesitate on needs rewriting."),
            check("\"Is our service friendly and fast?\" is a poor question because…", ["It is too short", "It asks two things at once", "It is in English", "It uses a rating scale"], 1, "Double-barrelled questions mix two ideas, so the answer is unclear."),
            check("Scenario: Your draft survey asks: \"Don't you think our fast and cheap delivery is the best in Douala?\" What is the best fix?", ["Keep it","Split it into neutral questions: one on speed, one on price, with rating scales","Make it longer","Ask it only to staff"], 1, "Remove the leading wording and the two-in-one question."),
          ],
        },
      ],
    },
    {
      id: "segmentation",
      title: "Segmentation and Targeting",
      lessons: [
        {
          id: "segmenting",
          title: "Dividing the Market into Segments",
          minutes: 8,
          blocks: [
            text(`
              ## Why segment

              Not everyone wants the same thing. A **segment** is a group of customers with similar needs who respond to marketing in a similar way. Serving a clear segment well beats serving everyone badly.

              ## Common bases

              - **Geographic**: region, city, neighbourhood (Bonamoussadi vs Bépanda), urban vs rural.
              - **Demographic**: age, gender, income, education, job, family size, language.
              - **Psychographic**: lifestyle, values, interests (fashion-conscious, religious, health-focused).
              - **Behavioural**: how they buy and use: frequency, loyalty, occasion (*rentrée scolaire*, Christmas, Ramadan, weddings), benefit sought, payment habit (MoMo users, cash only).
              - For business customers (B2B): sector, company size, location, who decides.

              ## A good segment is…

              **Measurable** (you can estimate its size), **substantial** (big and profitable enough), **accessible** (you can reach it with your channels), **differentiable** (it responds differently from other segments) and **actionable** (you can build an offer for it).
            `),
            tip("Behavioural segments are often the most useful: \"parents buying school supplies in August and September\" tells you what, when and how."),
            check("\"Parents preparing for the rentrée scolaire\" is mainly which kind of segmentation?", ["Geographic", "Behavioural (occasion)", "Psychographic only", "B2B"], 1, "It is based on a buying occasion."),
            check("Scenario: A tutoring centre wants new pupils. Data shows parents decide in August–September, and most pay by MoMo. Which segment is the most useful to target?", ["All people in Cameroon","Parents of secondary pupils in your districts, preparing for the rentrée, who pay by mobile money","Teenagers on TikTok in other countries","Retired people"], 1, "A specific behavioural and geographic segment you can reach."),
          ],
        },
        {
          id: "sizing-targeting",
          title: "Sizing the Market and Choosing Targets",
          minutes: 9,
          blocks: [
            text(`
              ## A simple sizing method

              Estimate step by step and write down every assumption:

              1. Number of people or businesses in the area (from INS data, council data, counts).
              2. Share who have the need.
              3. Share who can pay.
              4. How often they buy and how much they spend each time.

              > **Fictional example.** A tutoring centre in Yaoundé estimates 20,000 secondary-school pupils in its districts; 10% have parents who would pay for tutoring; each pays 15,000 FCFA a month for 9 months. Market: 20,000 × 10% × 15,000 × 9 = **270,000,000 FCFA a year**. If the centre can realistically win 2% of that, its target is 5,400,000 FCFA a year.

              ## TAM, SAM, SOM

              - **TAM** (total available market): everyone who could need it.
              - **SAM** (serviceable available market): the part you can actually reach with your offer and channels.
              - **SOM** (serviceable obtainable market): the share you can realistically win soon.
            `),
            text(`
              ## Targeting strategies

              - **Undifferentiated** (mass): one offer for all. Works for basic products such as salt.
              - **Differentiated**: different offers for several segments (a bank with student and business accounts).
              - **Concentrated** (niche): focus on one segment, ideal for small businesses with limited budgets.
              - **Micromarketing**: tailored to a neighbourhood or even an individual.

              Choose targets by **attractiveness** (size, growth, profit, competition) and **fit** (your skills, money and channels).
            `),
            tip("A new business with little money usually does best by dominating one small segment first, then growing."),
            check("A new bakery decides to serve only offices in Bonanjo with morning deliveries. Which targeting strategy is this?", ["Undifferentiated", "Concentrated (niche)", "Differentiated", "Mass marketing"], 1, "Focusing on one segment is concentrated targeting."),
            check("Scenario: A new phone-repair kiosk has 200,000 FCFA a month for marketing. Big chains serve everyone. What is the best targeting strategy?", ["Mass marketing across Cameroon","Concentrate on one segment, such as students near the university, with fast repairs","Five segments at once","No targeting"], 1, "A niche lets a small business win with limited means."),
          ],
        },
      ],
    },
    {
      id: "positioning",
      title: "Positioning Your Brand",
      lessons: [
        {
          id: "positioning-statement",
          title: "Positioning and the Value Proposition",
          minutes: 8,
          blocks: [
            text(`
              ## What positioning is

              **Positioning** is the place your brand holds in the customer's mind compared with competitors. You do not fully control it, but you shape it with everything you do: product, price, where you sell, how you speak.

              ## A positioning statement

              > For **[target segment]** who **[need]**, **[brand]** is the **[category]** that **[main benefit]**, because **[reason to believe]**.

              *Fictional example:* "For busy office workers in Douala who have no time to go out at lunch, Ndolé Express is the home-style lunch delivery that arrives at your desk in 30 minutes, because we cook in Akwa and deliver by moto from 11:30."

              ## Value proposition

              The short promise you show customers: what you offer, for whom, and why it is better. It must be **clear**, **specific** and **true**. "Quality and good prices" says nothing; "School uniforms sewn to measure in 5 days, from 8,000 FCFA, paid in two MoMo instalments" says a lot.
            `),
            tip("Points of difference must matter to the customer and be hard for competitors to copy."),
            check("Which is the strongest value proposition?", ["Best quality, best price", "We are the number one", "Phone repairs in 1 hour at Ndokoti, with a 3-month guarantee", "Excellence and professionalism"], 2, "It is specific, checkable and relevant to the customer."),
            check("Scenario: Your positioning statement says \"quality and good prices\". Customers can't say how you differ from others. What is the best rewrite?", ["Add \"excellence\"","State the target, the main benefit and proof, e.g. \"repairs in 1 hour with a 3-month guarantee\"","Use a longer slogan","Remove positioning"], 1, "Specific, provable benefits position a brand."),
          ],
        },
        {
          id: "competitors-map",
          title: "Competitors and Perceptual Maps",
          minutes: 7,
          blocks: [
            text(`
              ## Know your competitors

              Competitors include **direct** rivals (other shops selling the same thing), **indirect** ones (a different product meeting the same need: street food vs a restaurant), and **doing nothing**. For each, note price, quality, location, speed, channels and what customers say about them.

              ## Perceptual map

              Draw two axes that matter to customers (for example **price** and **speed of delivery**) and place each competitor. Gaps on the map may be opportunities, but check that customers actually want what is in the gap.

              ## Points of parity and difference

              **Points of parity**: what you must have just to be considered (clean food, working phone number, MoMo payment). **Points of difference**: why you are chosen (fastest delivery, bilingual staff, after-sales visits).

              ## Repositioning

              If your position is weak or out of date, you can reposition, but it takes time and consistent proof. Changing the logo is not repositioning; changing what customers experience is.
            `),
            tip("Read your competitors' Facebook and Google reviews. Their customers' complaints are your opportunities."),
            check("Accepting MoMo and Orange Money payment, when every competitor already does, is a…", ["Point of difference", "Point of parity", "Positioning statement", "Segment"], 1, "It is expected; without it you are not considered, but it does not make you stand out."),
            check("Scenario: On a perceptual map of Douala lunch delivery, no one offers \"healthy and fast\". What should you do before launching into that gap?", ["Launch at once","Check with target customers that they want it and will pay enough","Copy the cheapest rival","Ignore it"], 1, "A gap is only an opportunity if there is demand."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("research", "easy", "What should you write down first when planning research?", ["The survey questions", "The decision the research must help you make", "The number of answers you want", "The logo of the survey"], 1, "Research starts with the decision and the question it must answer."),
    mc("research", "easy", "Which is primary data?", ["A competitor's annual report", "A government statistics report", "Interviews you hold with customers", "A news article about your sector"], 2, "Primary data is collected by you for your own question."),
    mc("research", "medium", "Which research mainly tells you WHY customers behave as they do?", ["Qualitative research such as interviews", "A count of sales", "A large rating-scale survey only", "Tax records"], 0, "Qualitative methods explore reasons and meanings."),
    tf("research", "medium", "What people actually do (for example, paying for a test batch) is more reliable than what they say they would do.", true, "Behaviour beats stated intentions."),
    mc("research", "medium", "Which survey question is leading?", ["How many times did you buy juice last week?", "Don't you agree that our juice is delicious?", "Which city do you live in?", "How would you rate our delivery from 1 to 5?"], 1, "It pushes the respondent toward one answer."),
    mc("research", "medium", "Where should sensitive questions such as income go in a survey?", ["First", "Last, and optional, ideally with ranges", "In the title", "Nowhere: always force an answer"], 1, "Sensitive questions go at the end and are optional."),
    ms("research", "medium", "Which are good low-cost research methods? Select all that apply.", ["Observing buyers at a market stall", "Mystery shopping competitors", "A short WhatsApp survey link", "Guessing from your own preferences"], [0, 1, 2], "Guessing is not research."),
    mc("research", "hard", "You survey only your own WhatsApp contacts about a new product. What is the main problem?", ["The survey is too short", "The sample is biased and may not represent target customers", "WhatsApp cannot send links", "There is no problem"], 1, "A convenience sample of friends is not representative."),
    tf("research", "easy", "Before collecting a phone number or recording a voice note, you should ask permission.", true, "Consent and respect are part of ethical research."),
    mc("segmentation", "easy", "A segment is…", ["Every person in the country", "A group of customers with similar needs who respond similarly to marketing", "A type of advertisement", "A price list"], 1, "Segments group customers with similar needs and responses."),
    mc("segmentation", "easy", "Segmenting by neighbourhood (Bonamoussadi, Bépanda, Bastos) is…", ["Geographic segmentation", "Psychographic segmentation", "Behavioural segmentation", "Undifferentiated marketing"], 0, "Location-based segmentation is geographic."),
    mc("segmentation", "medium", "Segmenting by lifestyle and values is…", ["Demographic", "Psychographic", "Geographic", "B2B"], 1, "Lifestyle, values and interests are psychographic."),
    ms("segmentation", "medium", "Which make a segment useful? Select all that apply.", ["Measurable", "Accessible through your channels", "Substantial enough to be profitable", "Impossible to reach"], [0, 1, 2], "Useful segments are measurable, substantial, accessible, differentiable and actionable."),
    num("segmentation", "medium", "A district has 8,000 households. 25% need a water filter and half of those can afford one at 20,000 FCFA (bought once). What is the market size in FCFA?", 20000000, 0, "8,000 × 25% = 2,000; × 50% = 1,000 households; × 20,000 FCFA = 20,000,000 FCFA."),
    mc("segmentation", "medium", "SOM means…", ["The whole market that could need the product", "The share of the market you can realistically win soon", "A type of segment", "The total cost of marketing"], 1, "SOM is the serviceable obtainable market."),
    ord("segmentation", "medium", "Put the market levels in order from largest to smallest.", ["TAM (total available market)", "SAM (serviceable available market)", "SOM (serviceable obtainable market)"], "TAM includes SAM, which includes SOM."),
    mc("segmentation", "medium", "A bank offers a student account and a separate business account. Which targeting strategy is this?", ["Undifferentiated", "Differentiated", "Concentrated", "Micromarketing"], 1, "Different offers for several segments is differentiated targeting."),
    mc("segmentation", "hard", "A small new business with little money should usually start with…", ["Mass marketing to the whole country", "A concentrated focus on one well-chosen segment", "Five segments at once", "No targeting at all"], 1, "A niche lets a small business win with limited resources."),
    mc("positioning", "easy", "Positioning is…", ["Where the shop is located on the street", "The place your brand holds in customers' minds compared with competitors", "The price list", "The number of employees"], 1, "Positioning is about perception relative to competitors."),
    mc("positioning", "medium", "Which part of a positioning statement gives customers a reason to believe the promise?", ["The target segment", "The category", "The proof (\"because…\")", "The brand name"], 2, "The \"because\" part gives the reason to believe."),
    mc("positioning", "medium", "A street food stall is which kind of competitor for a sit-down restaurant?", ["Direct", "Indirect: a different product meeting the same need", "Not a competitor", "A supplier"], 1, "It meets the same need (a meal) in a different way."),
    tf("positioning", "medium", "Changing your logo is enough to reposition your brand.", false, "Repositioning needs changes in what customers experience, consistently over time."),
    mc("positioning", "medium", "What is a perceptual map used for?", ["Planning delivery routes", "Placing brands on two dimensions customers care about to see positions and gaps", "Counting stock", "Drawing a shop floor plan"], 1, "It shows how brands are seen on key attributes."),
    mc("positioning", "hard", "A gap appears on your perceptual map: luxury quality at the lowest price. What should you do first?", ["Launch immediately", "Check whether customers want it and whether it can be profitable", "Ignore all gaps", "Copy the market leader"], 1, "Gaps may exist because nobody wants that position or it can't be profitable."),
    ms("positioning", "medium", "Which make a value proposition strong? Select all that apply.", ["Specific", "True and provable", "Relevant to the target customer", "Vague words like \"excellence\""], [0, 1, 2], "Vague words do not differentiate."),
    mc("research", "hard", "Scenario: 85% of people in your WhatsApp poll say they would buy your new juice, but only 10 of 200 bottles sell in the test week. What is the best conclusion?", ["The poll is right; wait longer","Trust the sales behaviour and find out why people didn't buy (price, taste, place)","Stop all research","Ask the same people again"], 1, "Actual behaviour beats stated intentions."),
    mc("segmentation", "hard", "Scenario: A district has 10,000 households. 20% need tutoring and 40% of those can pay 20,000 FCFA a month for 9 months. You expect to win 5%. What is your realistic yearly target?", ["7,200,000 FCFA","144,000,000 FCFA","720,000 FCFA","36,000,000 FCFA"], 0, "Market: 10,000 × 20% × 40% = 800 households × 20,000 × 9 = 144,000,000 FCFA a year; 5% of it is 7,200,000 FCFA."),
    mc("segmentation", "medium", "Scenario: A bank wants to reach both students and small traders. Their needs and channels are very different. What is the best strategy?", ["One message for everyone","Differentiated: a student offer and a trader offer with different channels","Ignore traders","Concentrate only on students forever"], 1, "Different segments with different needs get different offers."),
    mc("positioning", "hard", "Scenario: Every competitor accepts MoMo, delivers and has a Facebook page. You also do all three. What will make customers choose you?", ["Accepting MoMo","A real point of difference that matters to them, such as same-day delivery with a guarantee","Having a Facebook page","Lower quality"], 1, "Points of parity are needed; points of difference win."),
    mc("research", "medium", "Scenario: You want to know how often market traders restock and how they pay. Many cannot fill in online forms. What is the best method?", ["An email survey","Short in-person interviews and observation at the market","A LinkedIn poll","A long online form"], 1, "Pick a method that fits the people you study."),
  ],
});
