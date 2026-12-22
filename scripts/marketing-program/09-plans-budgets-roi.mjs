import { check, mc, ms, num, ord, text, tf, tip } from "../lib/program-helpers.mjs";
import { balance } from "./balance.mjs";

export default balance({
  order: 9,
  id: "marketing-plans-budgets-roi",
  title: "Marketing Strategy, Plans, Budgets and ROI",
  summary: "Course 9 of 9 in the Zebron Marketing and Digital Marketing Program. Build a marketing strategy and plan with SWOT, SMART goals and KPIs, set a budget in FCFA, measure ROI, CAC and CLV, and market responsibly under Cameroon's consumer and data protection rules.",
  description:
    "The advanced course brings everything together. It covers strategic analysis (PESTEL, SWOT, competitor and growth strategies), writing a marketing plan with SMART goals, choosing KPIs and building a dashboard, setting and allocating a budget in FCFA, calculating ROI, customer acquisition cost (CAC) and customer lifetime value (CLV), and marketing ethically and lawfully in Cameroon (consumer protection, personal data, honest advertising). It ends with a full fictional case: launching a training centre's outreach campaign in Douala and Yaoundé.\n\nThe legal lesson is a general introduction, not legal advice: check current texts and official guidance, or ask a lawyer, before relying on them. All businesses and figures in the examples are fictional.",
  level: "advanced",
  cover: "navy",
  outcomes: [
    "Analyse the market with PESTEL and SWOT and choose a growth strategy",
    "Write a marketing plan with SMART goals, tactics, timeline and KPIs",
    "Set and allocate a marketing budget in FCFA",
    "Calculate ROI, CAC, CLV and the CLV-to-CAC ratio and decide what to keep",
    "Market honestly and respect consumer and personal data protection rules in Cameroon",
  ],
  skills: ["Marketing strategy", "Marketing planning", "Budgeting", "ROI analysis", "KPIs and dashboards", "Marketing ethics and compliance"],
  quiz: {
    name: "Marketing: Strategy, Plans, Budgets and ROI",
    slug: "marketing-plans-budgets-roi",
    description: "Strategic analysis, marketing plans, budgets, ROI, CAC, CLV, ethics and Cameroon rules.",
    tags: ["marketing", "marketing plan", "budget", "roi", "kpi", "swot", "data protection", "cameroon"],
  },
  topics: [
    { key: "strategy", name: "Strategy and planning", description: "PESTEL, SWOT, growth strategies, SMART goals and the marketing plan." },
    { key: "budget-roi", name: "Budgets and ROI", description: "Budget methods, allocation, ROI, CAC, CLV and dashboards." },
    { key: "ethics-law", name: "Ethics, law and the capstone", description: "Honest marketing, consumer and data protection, and a full case." },
  ],
  modules: [
    {
      id: "strategy",
      title: "Strategy and the Marketing Plan",
      lessons: [
        {
          id: "analysis",
          title: "PESTEL, SWOT and Growth Strategies",
          minutes: 9,
          blocks: [
            text(`
              ## PESTEL: the big picture

              - **Political**: government priorities, regional security, public procurement.
              - **Economic**: incomes, inflation, fuel and transport costs, the FCFA (pegged to the euro), credit.
              - **Social**: young population, urbanisation, languages, religion, family decision-making.
              - **Technological**: smartphones, data prices, mobile money, network coverage, power cuts.
              - **Environmental**: rainy seasons and roads, climate, waste and plastic rules.
              - **Legal**: consumer protection, personal data, advertising, sector licences, tax.

              ## SWOT

              **Strengths** and **weaknesses** are inside the business (team, product, money, reputation). **Opportunities** and **threats** are outside (market trends, competitors, rules). Use SWOT to decide: build on strengths to seize opportunities (S–O), fix weaknesses that threats would exploit (W–T).

              ## Growth strategies (Ansoff)

              | | Existing products | New products |
              | --- | --- | --- |
              | **Existing markets** | Market penetration (sell more to current segments) | Product development |
              | **New markets** | Market development (new city, new segment, diaspora) | Diversification (highest risk) |
            `),
            tip("A SWOT is only useful if it ends with decisions. Write three actions under it."),
            check("A Douala tutoring centre opens the same programme in Yaoundé. Which Ansoff strategy is this?", ["Market penetration", "Market development", "Product development", "Diversification"], 1, "Existing product, new market: market development."),
            check("Scenario: Your Douala centre is strong in teaching, weak in online presence; a new competitor is advertising heavily on TikTok. Which SWOT action is best?", ["Ignore TikTok","Fix the weakness the threat exploits: build a simple TikTok and WhatsApp presence showing your teaching results","Cut prices by half","Close the centre"], 1, "W–T: fix the weakness the threat would exploit, using your strength."),
          ],
        },
        {
          id: "marketing-plan",
          title: "Writing the Marketing Plan",
          minutes: 9,
          blocks: [
            text(`
              ## The structure

              1. **Executive summary** (one page, written last).
              2. **Situation analysis**: market, customers, competitors, PESTEL, SWOT.
              3. **Objectives**: SMART goals.
              4. **Target segments and positioning**.
              5. **Marketing mix and tactics**: product, price, place, promotion (and people, process, physical evidence), channel by channel.
              6. **Action plan and timeline**: who does what, when.
              7. **Budget**.
              8. **KPIs and controls**: how you measure and when you review.
              9. **Risks and contingencies**.

              ## SMART goals

              **S**pecific, **M**easurable, **A**chievable, **R**elevant, **T**ime-bound.

              Weak: "Increase sales." SMART: "Win 300 new paying learners in Douala and Yaoundé between 1 September and 30 November, with an average cost per learner under 5,000 FCFA."

              ## KPIs

              Choose a few **key performance indicators** linked to each goal: leads, conversion rate, CPA, sales, repeat rate, NPS. Separate **leading indicators** (chats started, visits made; they predict results) from **lagging indicators** (revenue; they confirm results). Review weekly during campaigns and monthly overall.
            `),
            tip("A plan is a living document: review it every month and change tactics that are not working, not the goals at the first difficulty."),
            check("Which goal is SMART?", ["Be the best brand in Cameroon", "Get more followers soon", "Reach 500 paid orders in Yaoundé by 31 March at a CPA under 2,000 FCFA", "Improve marketing"], 2, "It is specific, measurable, time-bound and realistic to check."),
            check("Scenario: Your plan's goal is \"grow a lot on social media\". The manager rejects it. What is the best rewrite?", ["\"Be famous\"","\"Get 400 paid orders from social media in Douala by 31 May, at a CPA under 2,500 FCFA\"","\"Post every day\"","\"Grow faster than others\""], 1, "SMART: specific, measurable, achievable, relevant, time-bound."),
          ],
        },
      ],
    },
    {
      id: "budget-roi",
      title: "Budgets and ROI",
      lessons: [
        {
          id: "budgets",
          title: "Setting and Allocating the Budget",
          minutes: 8,
          blocks: [
            text(`
              ## Methods

              - **Percentage of sales**: a fixed share of expected revenue (simple; but cuts marketing when sales fall).
              - **Competitive parity**: spend like competitors (they may be wrong).
              - **Affordable**: what is left over (common in small businesses; unpredictable).
              - **Objective and task**: list the tasks needed to reach each goal, cost them, add them up. The most logical method.

              ## Allocating

              Spread the budget across channels and time, and keep a **reserve** (for example 10–15%) to put behind what works. A simple table: channel, tactic, month, cost in FCFA, expected result, cost per result.

              > **Fictional example.** Budget 1,500,000 FCFA for three months: Facebook and Instagram ads 450,000; TikTok content and ads 300,000; outreach staff transport and materials 350,000; flyers and banners 150,000; SMS 75,000; reserve 175,000.

              ## Hidden costs

              Content production (phone, data, lights), staff time, transport, printing, platform and payment fees, exchange and bank fees on ad payments, prizes and samples.
            `),
            tip("Move money every two weeks from the channels with the highest cost per result to those with the lowest."),
            check("Which budget method starts from goals and the tasks needed to reach them?", ["Percentage of sales", "Competitive parity", "Affordable", "Objective and task"], 3, "Objective and task costs the work needed for each goal."),
            check("Scenario: You have 1,000,000 FCFA for 3 months and no data yet on which channel works. What is the best allocation?", ["All on one channel","Spread across 3–4 channels, keep a 10–15% reserve, and move money to the best CAC every two weeks","Spend it all in week 1","Keep it all in reserve"], 1, "Test, measure, then back what works."),
          ],
        },
        {
          id: "roi-cac-clv",
          title: "ROI, CAC and CLV",
          minutes: 9,
          blocks: [
            text(`
              ## Return on investment

              **Marketing ROI = (gross profit from the campaign − campaign cost) ÷ campaign cost × 100.**

              Use **gross profit** (revenue minus the cost of the goods), not revenue, or you will overstate returns.

              > **Fictional example.** A campaign cost 200,000 FCFA and brought sales of 1,000,000 FCFA with a 40% gross margin. Gross profit: 400,000 FCFA. ROI = (400,000 − 200,000) ÷ 200,000 × 100 = **100%**.

              ## Customer acquisition cost

              **CAC = total marketing and sales cost ÷ new customers won.** 600,000 FCFA spent for 150 new customers: CAC = 4,000 FCFA.

              ## Customer lifetime value

              **CLV ≈ average order value × orders per year × years as a customer × gross margin.** A customer ordering 5,000 FCFA twice a month (24 times a year) for 2 years at a 30% margin: 5,000 × 24 × 2 × 30% = **72,000 FCFA**.

              ## Putting them together

              Compare **CLV with CAC**. A ratio of about 3:1 or better is a common rule of thumb for a healthy business; below 1:1 you lose money on each customer. Also look at the **payback period**: how long until a customer's profit covers their CAC.

              ## Attribution

              Customers often see several channels before buying. Ask "How did you hear about us?", use UTM links and codes, and compare periods with and without a campaign. Be careful: last click is not the whole story.
            `),
            tip("Always calculate ROI on profit, not on sales."),
            check("Spend 300,000 FCFA, 100 new customers. What is the CAC?", ["300 FCFA", "3,000 FCFA", "30,000 FCFA", "3,000,000 FCFA"], 1, "CAC = 300,000 ÷ 100 = 3,000 FCFA."),
            check("Scenario: Channel A: CAC 2,000 FCFA, customers buy once (CLV 1,500 FCFA). Channel B: CAC 4,000 FCFA, customers stay (CLV 16,000 FCFA). Which is the better investment?", ["A: it's cheaper","B: CLV/CAC is 4:1, while A loses money","Both equal","Neither"], 1, "Compare value with cost, not cost alone."),
          ],
        },
      ],
    },
    {
      id: "ethics-law",
      title: "Ethics, Law and the Capstone Case",
      lessons: [
        {
          id: "ethics-law-cameroon",
          title: "Honest Marketing, Consumers and Personal Data in Cameroon",
          minutes: 9,
          blocks: [
            text(`
              ## Honest marketing

              Do not mislead about price, quality, origin, results or availability; do not hide fees; do not fake reviews, scarcity or "before" prices; do not exploit fear or people's lack of information; be careful with health, money and education promises; respect children and vulnerable people. Honesty is also good business: trust is your most valuable asset.

              ## Consumer protection

              Cameroon has a **framework law on consumer protection, Law No. 2011/012 of 6 May 2011**. It sets general principles protecting consumers' economic interests, health and safety, including information and fair treatment. Sector rules (food, medicines, telecoms, finance, advertising) add more. Check the texts that apply to your sector and the guidance of the competent ministry (for example the Ministry of Commerce) before campaigns that make strong claims.

              ## Personal data

              Cameroon adopted **Law No. 2024/017 of 23 December 2024 on the protection of personal data**, which creates a data protection authority and gave organisations a transition period (reported to end in June 2026). Its implementing texts and the authority's guidance may still be developing, so check the current official position. Good practice that fits the law's purpose:

              - collect personal data only for a clear purpose, and only what you need;
              - get **clear consent** for marketing messages, and make it easy to say no or stop;
              - tell people who you are, why you collect their data and how long you keep it;
              - keep data secure and limit who can see it; never sell or share it without a lawful basis;
              - answer people who ask to see, correct or delete their data.

              This lesson is general information, **not legal advice**. For a real business, read the official texts or ask a qualified lawyer.

              ## Other rules

              Platform policies (Meta, Google, TikTok, WhatsApp), telecom rules for bulk SMS, and the laws of other countries when you target the diaspora (for example the EU's GDPR for audiences in Europe) may also apply.
            `),
            tip("Before a campaign, ask: would I be comfortable if a customer, a journalist and a regulator all read every message we send?"),
            check("Which is good personal data practice for a marketing list?", ["Buy numbers from another company", "Get clear consent, collect only what you need, keep it secure and let people opt out", "Add everyone from your phone to a broadcast list", "Keep data forever without telling anyone"], 1, "Consent, minimisation, security and opt-out are core principles."),
            check("Scenario: A colleague suggests the advert \"Guaranteed job after our course\" to boost sign-ups, but the centre cannot guarantee jobs. What is the best decision?", ["Use it: it works","Refuse; say what is true, such as \"job-search support and interview practice\"","Use it in small print","Use it only in English"], 1, "Misleading claims break consumer trust and protection principles."),
          ],
        },
        {
          id: "capstone",
          title: "Capstone Case: A Training Centre's Outreach Campaign",
          minutes: 10,
          blocks: [
            text(`
              ## The situation (fictional)

              *Savana Skills*, a training centre in Douala, offers 3-month digital skills courses (75,000 FCFA, payable in three MoMo or Orange Money instalments). It wants to open a Yaoundé branch and hire two outreach officers.

              **Goal (SMART):** 300 new paying learners (200 Douala, 100 Yaoundé) from 1 September to 30 November.

              **Segments:** school leavers (18–25) and their parents; young workers wanting new skills; small companies training staff.

              **Positioning:** "Practical digital skills in 3 months, taught in French and English, with job-search support, from 25,000 FCFA a month."
            `),
            text(`
              ## The plan

              | Channel | Tactic | Budget (FCFA) |
              | --- | --- | --- |
              | TikTok and Instagram | Student stories and short tips, small ad tests | 300,000 |
              | Facebook | Click-to-WhatsApp ads to 18–35 in Douala and Yaoundé, parents' groups | 400,000 |
              | Outreach | Visits to secondary schools, universities, churches and associations; flyers with QR codes | 350,000 |
              | WhatsApp Business | Catalogue, quick replies, labels, follow-up within 1 hour | (staff time) |
              | SMS | Reminders to people who registered interest (with consent) | 50,000 |
              | Events | Free 2-hour open workshops in each city | 200,000 |
              | Reserve | | 200,000 |
              | **Total** | | **1,500,000** |

              ## The numbers

              Gross margin per learner after the trainer and materials: 40% of 75,000 = 30,000 FCFA. Target CAC: 1,500,000 ÷ 300 = **5,000 FCFA**. If all 300 enrol: gross profit 300 × 30,000 = 9,000,000 FCFA; ROI = (9,000,000 − 1,500,000) ÷ 1,500,000 × 100 = **500%**.

              ## Controls

              Weekly dashboard: chats, visits, open-workshop attendees, registrations, first instalments paid, CAC per channel, and the share of learners who pay all three instalments. Move the reserve to the channel with the lowest CAC after week 4. Data: consent on every form; contacts kept in one protected file.
            `),
            tip("In your own plan, write the assumptions next to every number so you can check them as real results come in."),
            check("In the case, the budget is 1,500,000 FCFA for 300 learners. What is the target CAC?", ["500 FCFA", "5,000 FCFA", "50,000 FCFA", "300 FCFA"], 1, "1,500,000 ÷ 300 = 5,000 FCFA."),
            check("Scenario: In week 4 of the capstone, outreach brings learners at 3,500 FCFA each and TikTok at 9,000 FCFA, but TikTok learners pay all instalments more often. What is the best next step?", ["Move everything to outreach blindly","Compare cost per learner who pays in full, then move the reserve to the best channel","Stop measuring","Cut both"], 1, "Judge by the result that matters: fully paying learners."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("strategy", "easy", "In SWOT, which are internal to the business?", ["Opportunities and threats", "Strengths and weaknesses", "Only threats", "Only opportunities"], 1, "Strengths and weaknesses are internal; opportunities and threats are external."),
    mc("strategy", "medium", "Rising fuel and transport costs belong to which PESTEL factor?", ["Political", "Economic", "Social", "Legal"], 1, "Costs and prices are economic factors."),
    mc("strategy", "medium", "Which Ansoff strategy carries the highest risk?", ["Market penetration", "Market development", "Product development", "Diversification"], 3, "New products in new markets is the riskiest."),
    mc("strategy", "medium", "Selling more of your existing product to your existing segments is…", ["Market penetration", "Diversification", "Market development", "Product development"], 0, "Existing product, existing market: penetration."),
    ms("strategy", "medium", "What does SMART stand for? Select all that apply.", ["Specific", "Measurable", "Time-bound", "Expensive"], [0, 1, 2], "SMART = Specific, Measurable, Achievable, Relevant, Time-bound."),
    mc("strategy", "medium", "Which section of a marketing plan is usually written last?", ["The executive summary", "The SWOT", "The budget", "The KPIs"], 0, "The summary sums up a finished plan."),
    mc("strategy", "hard", "Which is a leading indicator for a sales campaign?", ["Revenue last quarter", "Number of WhatsApp chats started this week", "Annual profit", "Last year's market share"], 1, "Leading indicators predict results; chats come before sales."),
    ord("strategy", "medium", "Put these parts of a marketing plan in a logical order.", ["Situation analysis", "Objectives", "Target segments and positioning", "Marketing mix and tactics", "Budget", "KPIs and controls"], "Analyse, set goals, choose targets, plan tactics, budget, then measure."),
    mc("budget-roi", "easy", "Which budget method uses whatever money is left over?", ["Objective and task", "Affordable", "Competitive parity", "Percentage of sales"], 1, "The affordable method spends what remains."),
    mc("budget-roi", "medium", "Why keep a reserve in a marketing budget?", ["To pay staff bonuses", "To move money to the tactics that work best", "Because platforms require it", "To avoid spending"], 1, "A reserve lets you back winners."),
    num("budget-roi", "medium", "A campaign cost 100,000 FCFA and produced 500,000 FCFA in sales at a 30% gross margin. What is the ROI in percent?", 50, 0.5, "Gross profit = 150,000; ROI = (150,000 − 100,000) ÷ 100,000 × 100 = 50%."),
    num("budget-roi", "medium", "Marketing and sales cost 800,000 FCFA and won 200 new customers. What is the CAC in FCFA?", 4000, 0, "800,000 ÷ 200 = 4,000 FCFA."),
    num("budget-roi", "hard", "Average order 10,000 FCFA, 12 orders a year, 3 years, 25% gross margin. What is the CLV in FCFA?", 90000, 0, "10,000 × 12 × 3 × 25% = 90,000 FCFA."),
    mc("budget-roi", "medium", "CLV is 30,000 FCFA and CAC is 10,000 FCFA. What is the CLV-to-CAC ratio?", ["1:3", "3:1", "1:1", "30:1"], 1, "30,000 ÷ 10,000 = 3, a 3:1 ratio."),
    tf("budget-roi", "medium", "ROI should be calculated on revenue rather than gross profit.", false, "Using revenue overstates returns; use gross profit."),
    mc("budget-roi", "hard", "CLV is 6,000 FCFA and CAC is 9,000 FCFA. What does this mean?", ["Each new customer is very profitable", "The business loses money on each new customer", "The ratio is 3:1", "CAC does not matter"], 1, "CLV below CAC means each customer costs more than they bring."),
    mc("budget-roi", "medium", "Why is last-click attribution incomplete?", ["Customers often see several channels before buying", "It counts too many clicks", "It is illegal", "It only works on TikTok"], 0, "Earlier touches also influence the purchase."),
    mc("ethics-law", "easy", "Which Cameroonian law is the framework law on consumer protection?", ["Law No. 2011/012 of 6 May 2011", "Law No. 2024/017 of 23 December 2024", "The OHADA Uniform Act on arbitration", "There is none"], 0, "Law No. 2011/012 of 6 May 2011 is the framework law on consumer protection."),
    mc("ethics-law", "easy", "What is Law No. 2024/017 of 23 December 2024 about?", ["Road traffic", "The protection of personal data", "Mining", "Football"], 1, "It is Cameroon's personal data protection law."),
    ms("ethics-law", "medium", "Which are good personal data practices for marketing? Select all that apply.", ["Collect only the data you need", "Get clear consent for marketing messages", "Make it easy to opt out", "Sell your customer list to make extra money"], [0, 1, 2], "Selling lists without a lawful basis breaks trust and the law's purpose."),
    mc("ethics-law", "medium", "Which advertising practice is misleading?", ["Showing the full price with fees", "Inventing customer reviews", "Clear instalment terms", "Real product photos"], 1, "Fake reviews mislead consumers."),
    tf("ethics-law", "medium", "Targeting audiences in Europe may bring other data protection rules, such as the EU's GDPR, into play.", true, "Rules of the audience's country can also apply."),
    mc("ethics-law", "medium", "In the capstone case, why is the course price shown as \"from 25,000 FCFA a month\"?", ["To hide the total", "Because it is paid in three instalments of a 75,000 FCFA total, which makes it affordable to more learners", "Because the price changes daily", "It is a mistake"], 1, "75,000 FCFA in three instalments is 25,000 FCFA a month; the total must still be shown clearly."),
    num("ethics-law", "hard", "In the capstone, 300 learners each bring 30,000 FCFA of gross profit and the campaign costs 1,500,000 FCFA. What is the ROI in percent?", 500, 0.5, "Gross profit 9,000,000; ROI = (9,000,000 − 1,500,000) ÷ 1,500,000 × 100 = 500%."),
    mc("ethics-law", "hard", "After week 4 of the capstone campaign, outreach has a CAC of 3,500 FCFA and TikTok 9,000 FCFA. What should the team do with the reserve?", ["Put it into TikTok", "Move it to outreach, the channel with the lowest CAC, while checking quality", "Spend nothing ever again", "Split it equally without looking"], 1, "Back the channel with the lowest cost per result."),
    mc("strategy", "hard", "Scenario: A successful Douala bakery considers (a) a second shop in Yaoundé, or (b) a mobile-money app business. Which is lower risk under Ansoff, and why?", ["(b): new markets and products are safer","(a): market development uses an existing product, while (b) is diversification","Both are equal","Neither has risk"], 1, "Diversification (new product, new market) is the riskiest."),
    mc("budget-roi", "hard", "Scenario: A 250,000 FCFA campaign brings 1,500,000 FCFA in sales at a 20% gross margin. What is the ROI?", ["500%","20%","-50%","100%"], 1, "Gross profit 300,000 FCFA; (300,000 − 250,000) ÷ 250,000 = 20%."),
    mc("budget-roi", "medium", "Scenario: Your manager judges a campaign by revenue only: \"We sold 2 million FCFA!\" What should you add to judge it properly?", ["Nothing","Gross profit, campaign cost, ROI and CAC","The number of likes","The ad colours"], 1, "Revenue alone overstates success."),
    mc("ethics-law", "hard", "Scenario: A partner offers you 3,000 phone numbers \"collected at events\" for an SMS campaign. You don't know if people agreed. What should you do?", ["Use them","Don't use them; build your own list with clear consent and an easy opt-out","Use half","Use them but hide your name"], 1, "Without consent, the list breaks trust and data protection principles."),
    mc("ethics-law", "medium", "Scenario: You plan an email campaign to diaspora customers in France. Which rules should you check?", ["Only Cameroonian rules","Cameroonian rules and the EU's GDPR, plus the email platform's policies","None","Only the platform's colours"], 1, "Rules of the audience's location can apply too."),
  ],
});
