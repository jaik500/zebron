import { check, mc, ms, num, ord, text, tf, tip } from "../lib/program-helpers.mjs";
import { balance } from "./balance.mjs";

export default balance({
  order: 8,
  id: "marketing-ads-email-analytics-ecommerce",
  title: "Paid Ads, Email and SMS, Analytics and E-commerce",
  summary: "Course 8 of 9 in the Zebron Marketing and Digital Marketing Program. Run Meta, Google and TikTok ads on FCFA budgets, use email and SMS with consent, measure with analytics and UTM links, and sell online with mobile money checkout.",
  description:
    "This course turns digital marketing into measurable results. It covers paid advertising (objectives, audiences, creatives, budgets in FCFA, CPM, CPC, CTR, CPA and A/B tests on Meta, Google and TikTok), email and SMS marketing with consent, analytics (Google Analytics, page insights, UTM links, conversion tracking and funnels) and e-commerce in Cameroon: marketplaces, your own online shop, mobile money checkout, delivery and returns.\n\nAd platforms change their tools and prices often: check current help pages before you spend. All businesses and figures in the examples are fictional.",
  level: "intermediate",
  cover: "sunrise",
  outcomes: [
    "Plan and run a small paid campaign with a clear objective and FCFA budget",
    "Calculate CPM, CPC, CTR, conversion rate and CPA",
    "Run email and SMS campaigns with consent and an easy opt-out",
    "Track results with UTM links, analytics and conversion funnels",
    "Set up online selling with mobile money checkout, delivery and returns",
  ],
  skills: ["Paid social", "Search ads", "Ad metrics", "Email marketing", "SMS marketing", "Web analytics", "E-commerce"],
  quiz: {
    name: "Digital Marketing: Ads, Email, Analytics and E-commerce",
    slug: "marketing-ads-email-analytics-ecommerce",
    description: "Paid ads, ad metrics, email and SMS, analytics and e-commerce.",
    tags: ["digital marketing", "facebook ads", "google ads", "email marketing", "sms", "analytics", "e-commerce", "cameroon"],
  },
  topics: [
    { key: "ads", name: "Paid advertising", description: "Objectives, audiences, creatives, budgets and ad metrics." },
    { key: "email-sms", name: "Email and SMS marketing", description: "Lists, consent, campaigns and opt-outs." },
    { key: "analytics-ecommerce", name: "Analytics and e-commerce", description: "UTM links, funnels, analytics tools and online selling." },
  ],
  modules: [
    {
      id: "ads",
      title: "Paid Advertising",
      lessons: [
        {
          id: "ads-setup",
          title: "Objectives, Audiences and Creatives",
          minutes: 9,
          blocks: [
            text(`
              ## Choose the objective first

              Ad platforms optimise for what you ask: **awareness** (many people see it), **traffic** (clicks), **engagement**, **leads** (sign-ups), **messages** (WhatsApp or Messenger chats) or **sales**. For many Cameroonian small businesses, a **click-to-WhatsApp** (messages) objective works well because buying happens in the chat.

              ## The main platforms

              - **Meta** (Facebook and Instagram) ads: targeting by location, age, interests and behaviour; click-to-WhatsApp ads.
              - **Google Ads**: search ads shown to people already searching ("plombier Douala"), plus YouTube and display ads.
              - **TikTok** ads: reach for young audiences with short video.

              ## Audiences

              Define **location** carefully (city or a radius around your shop or delivery zone), age, language, and interests. Use **custom audiences** (people who engaged with your page, visited your site, or a customer list uploaded *only* if customers consented) and **lookalike** audiences similar to your best customers.

              ## Creatives

              One clear message per ad; the product in use; the price or "from" price; a strong first second in video; captions; a clear call to action; French or English matched to the audience. Follow advertising policies: no misleading claims, no prohibited products.
            `),
            tip("Boosting a post is the quickest way to start, but Ads Manager gives you more control over objectives, audiences and placements."),
            check("Customers mostly buy by chatting. Which ad objective often fits best?", ["Awareness only", "Messages (click-to-WhatsApp)", "Video views only", "Page likes"], 1, "A messages objective brings people straight into the sales conversation."),
            check("Scenario: Your customers decide in WhatsApp chats. You have 30,000 FCFA for a Facebook campaign. Which objective is best?", ["Page likes","Messages (click-to-WhatsApp)","Video views","Reach in another country"], 1, "Optimise for the action that leads to sales."),
          ],
        },
        {
          id: "ads-metrics",
          title: "Budgets, Metrics and Testing",
          minutes: 9,
          blocks: [
            text(`
              ## Budgets in FCFA

              Start small (for example a few thousand FCFA a day for a week), learn, then put more money behind what works. Remember that platforms usually bill in a set currency by card or another accepted method; check exchange and bank fees, and the payment methods available in Cameroon.

              ## Key metrics

              - **Impressions**: how many times the ad was shown. **Reach**: how many different people saw it.
              - **CPM** (cost per thousand impressions) = spend ÷ impressions × 1,000.
              - **CTR** (click-through rate) = clicks ÷ impressions × 100.
              - **CPC** (cost per click) = spend ÷ clicks.
              - **Conversion rate** = conversions ÷ clicks × 100.
              - **CPA** (cost per acquisition / per result) = spend ÷ conversions.
              - **ROAS** (return on ad spend) = revenue from ads ÷ ad spend.

              > **Fictional example.** A 50,000 FCFA campaign got 100,000 impressions, 1,000 clicks and 50 orders. CPM = 500 FCFA; CTR = 1%; CPC = 50 FCFA; conversion rate = 5%; CPA = 1,000 FCFA per order.

              ## A/B testing

              Change **one thing at a time** (image, headline, audience) between two versions, run them at the same time with similar budgets, and keep the winner. Let tests run long enough to have enough results before deciding.

              ## Watch the right number

              Likes are cheap. Judge campaigns by **cost per result that matters** (chats, orders, sign-ups) and by profit.
            `),
            tip("Compare CPA with your profit per order. If an order earns you 3,000 FCFA and costs 4,000 FCFA in ads, the campaign loses money unless customers buy again."),
            check("Spend 30,000 FCFA, 600 clicks. What is the CPC?", ["50 FCFA", "500 FCFA", "20 FCFA", "18,000 FCFA"], 0, "CPC = 30,000 ÷ 600 = 50 FCFA."),
            check("Scenario: Ad A: 40,000 FCFA, 20 orders. Ad B: 40,000 FCFA, 50 orders. Profit per order is 1,500 FCFA. What is the best decision?", ["Keep both equally","Move budget to B (CPA 800 FCFA); stop or fix A (CPA 2,000 FCFA, a loss per order)","Keep A for its nice picture","Stop all ads"], 1, "Judge ads by cost per result against profit."),
          ],
        },
      ],
    },
    {
      id: "email-sms",
      title: "Email and SMS Marketing",
      lessons: [
        {
          id: "email",
          title: "Email Marketing",
          minutes: 8,
          blocks: [
            text(`
              ## When email works in Cameroon

              Email is strong for **business customers**, professionals, students applying for opportunities, and the **diaspora**. Many everyday consumers check WhatsApp more than email, so combine channels.

              ## Build a permission list

              Collect addresses only with **clear consent** (a sign-up form that says what people will receive and how often). No buying lists: they damage deliverability and break trust (and may break data protection rules). Send a welcome email right away.

              ## A good campaign

              - **Subject line**: short and specific ("Your 3-day training starts Monday at Akwa").
              - **Preview text** that adds to the subject.
              - One main message and one **call to action** button.
              - Light design: small images, readable on phones.
              - A visible **unsubscribe** link and your organisation's name and contact.

              ## Metrics

              **Open rate** (opens ÷ delivered; less reliable today because some email apps open messages automatically), **click rate** (clicks ÷ delivered), **unsubscribe rate**, **bounce rate**. Segment lists (customers, prospects, companies, diaspora) and send what is relevant to each.
            `),
            tip("Send a test to yourself on a phone before every campaign: check links, images and spelling in both languages."),
            check("Which is the best way to build an email list?", ["Buy a list of 10,000 addresses", "A sign-up form with clear consent about what people will receive", "Copy addresses from business cards without asking", "Scrape websites"], 1, "Permission-based lists perform better and respect people."),
            check("Scenario: You bought a list of 5,000 emails. Half bounce and many mark you as spam. What is the best way forward?", ["Buy a bigger list","Stop using it; build a permission list with a sign-up form and a welcome email","Send more often","Remove the unsubscribe link"], 1, "Permission lists perform and respect people."),
          ],
        },
        {
          id: "sms",
          title: "SMS Marketing",
          minutes: 7,
          blocks: [
            text(`
              ## Why SMS

              SMS works on **every phone**, without data or a smartphone, and is read quickly. It suits reminders (appointments, payments due, exam dates), short offers and alerts, and reaches rural and older audiences.

              ## Doing it right

              - Send only to people who **agreed** to receive messages, and include an easy way to stop (for example "Reply STOP" where your provider supports it).
              - Show who is sending (a sender name where your provider offers one).
              - Keep it short: one standard SMS holds about **160 characters** in basic Latin characters; accents and special characters may reduce that, and longer messages are billed as several.
              - Send at reasonable hours, not late at night.
              - Use a bulk SMS provider; compare prices per SMS in FCFA, delivery reports and support. Telecom regulations apply to bulk messaging; check the provider's terms and rules from the telecom regulator (ART).

              ## Example

              "KmerFresh: -20% sur tous les jus ce samedi à Bonamoussadi. Commandez: wa.me/2376XXXXXXXX. STOP au 8XXX" (fictional; always use the real opt-out your provider gives).
            `),
            tip("Track SMS results with a short, specific link or a code customers mention when ordering."),
            check("Why is SMS useful for rural or older audiences?", ["It needs a smartphone and data", "It works on every phone without internet", "It is always free", "It allows long videos"], 1, "SMS reaches basic phones without data."),
            check("Scenario: You need to remind 800 learners in rural areas about an exam date. Many have basic phones. What is the best channel?", ["Email","SMS to those who agreed, short, with an opt-out","TikTok","A website banner"], 1, "SMS reaches basic phones without data."),
          ],
        },
      ],
    },
    {
      id: "analytics-ecommerce",
      title: "Analytics and E-commerce",
      lessons: [
        {
          id: "analytics",
          title: "Measuring with Analytics and UTM Links",
          minutes: 9,
          blocks: [
            text(`
              ## Tools

              - **Google Analytics** on your website: visitors, sources, pages, conversions.
              - **Google Search Console**: how your site appears in search, and which searches bring visitors.
              - **Meta Business Suite / page insights**, **TikTok analytics**, **WhatsApp Business** statistics.
              - A simple **spreadsheet** for orders, sources and revenue.

              ## UTM links

              Add UTM parameters to links so analytics knows where visitors came from:

              \`https://example.cm/offre?utm_source=facebook&utm_medium=paid&utm_campaign=rentree2027\`

              - **utm_source**: the site or platform (facebook, tiktok, newsletter, flyer).
              - **utm_medium**: the type (paid, social, email, sms, qr).
              - **utm_campaign**: the campaign name.

              Use QR codes with UTM links on flyers to measure offline promotion.

              ## Funnels and conversions

              Define the **conversion** (an order, a WhatsApp click, a registration) and track it. Look at the funnel: visits → product views → WhatsApp clicks or add to cart → orders. The biggest drop shows where to work first.

              ## Privacy

              Tell visitors what you track (a privacy notice), collect only what you need, and respect consent rules that apply in Cameroon and in your visitors' countries.
            `),
            tip("Name campaigns consistently (lower case, no spaces): you will thank yourself when you compare months."),
            check("Which UTM parameter tells you the type of channel, such as paid, email or sms?", ["utm_source", "utm_medium", "utm_campaign", "utm_content"], 1, "utm_medium is the channel type."),
            check("Scenario: You run flyers, Facebook ads and an email at the same time and can't tell which brings visitors. What is the best fix?", ["Guess","Use UTM links for each channel and QR codes on flyers","Stop all three","Use the same link everywhere"], 1, "UTM links show where visitors come from."),
          ],
        },
        {
          id: "ecommerce",
          title: "E-commerce in Cameroon",
          minutes: 9,
          blocks: [
            text(`
              ## Ways to sell online

              - **Social commerce**: WhatsApp catalogue, Facebook and Instagram shops or Marketplace, TikTok.
              - **Marketplaces and classifieds**: platforms where many sellers list products (check their fees, delivery and payment rules).
              - **Your own online shop**: a website with a catalogue and checkout (site builders or e-commerce platforms that support local payments).

              ## Checkout with mobile money

              Customers expect **MTN MoMo** and **Orange Money**. Online shops connect through **payment aggregators** or the operators' merchant services, which let customers confirm payment on their phone. Compare fees, settlement times, supported operators and support. Always show the **total** (product + delivery) before payment, and send confirmation.

              ## Trust elements

              Real photos, clear prices in FCFA, delivery zones and times, payment options (including payment on delivery where you can), a **return and refund policy**, contact details, reviews, and a secure site (HTTPS).

              ## Operations

              Stock that matches the website; packaging that protects; a delivery partner; a process for returns; customer service on WhatsApp. Selling to the diaspora may also need international payment options and delivery to family in Cameroon ("buy here, deliver to Mum in Bafoussam").
            `),
            tip("Start with social commerce and payment on delivery; add a full online shop when order volume justifies it."),
            check("Which builds trust on an online shop?", ["No return policy", "Clear FCFA prices, delivery times, a return policy and contact details", "Stock photos of products you don't sell", "Hidden delivery fees"], 1, "Transparency reduces the buyer's risk."),
            check("Scenario: Many visitors add to cart on your shop but few pay. Checkout only accepts international cards. What is the best change?", ["Remove the cart","Add MoMo and Orange Money through an aggregator, and payment on delivery where possible","Raise prices","Hide delivery fees"], 1, "Offer the payment methods customers use."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("ads", "easy", "What should you choose first when creating an ad campaign?", ["The colour of the ad", "The campaign objective", "The number of hashtags", "The font"], 1, "Platforms optimise for the objective you choose."),
    mc("ads", "medium", "Google search ads are shown to…", ["People already searching for related words", "Only your followers", "Random people with no interest", "People without internet"], 0, "Search ads match what people are searching for."),
    mc("ads", "medium", "A lookalike audience is…", ["People similar to an existing audience such as your best customers", "Your competitors' staff", "People who look like your logo", "Only your family"], 0, "Platforms find new people resembling a source audience."),
    num("ads", "medium", "Spend 40,000 FCFA for 80,000 impressions. What is the CPM in FCFA?", 500, 0, "CPM = 40,000 ÷ 80,000 × 1,000 = 500 FCFA."),
    num("ads", "medium", "An ad got 50,000 impressions and 750 clicks. What is the CTR in percent?", 1.5, 0.01, "CTR = 750 ÷ 50,000 × 100 = 1.5%."),
    num("ads", "medium", "Spend 60,000 FCFA produced 40 orders. What is the CPA in FCFA?", 1500, 0, "CPA = 60,000 ÷ 40 = 1,500 FCFA per order."),
    num("ads", "hard", "Ads cost 100,000 FCFA and brought 350,000 FCFA in revenue. What is the ROAS (revenue ÷ ad spend)?", 3.5, 0.01, "ROAS = 350,000 ÷ 100,000 = 3.5."),
    mc("ads", "medium", "In an A/B test you should…", ["Change several things at once", "Change one thing at a time and run both versions together", "Run version A in January and B in June", "Stop after one hour"], 1, "One change, same time, enough results."),
    tf("ads", "medium", "Page likes are the best measure of whether an ad campaign is profitable.", false, "Judge by cost per meaningful result and profit."),
    mc("ads", "hard", "Profit per order is 3,000 FCFA and CPA is 4,000 FCFA. What is true?", ["The campaign is very profitable", "Each order loses money on the first sale unless customers buy again", "CPA does not matter", "Profit is 7,000 FCFA per order"], 1, "CPA above profit per order means a loss on the first purchase."),
    mc("email-sms", "easy", "Every marketing email should include…", ["A visible unsubscribe link", "The customer's password", "Ten different offers", "No sender name"], 0, "People must be able to stop receiving emails easily."),
    tf("email-sms", "medium", "Buying email lists is a good way to grow quickly.", false, "Bought lists hurt deliverability and trust and may break data protection rules."),
    mc("email-sms", "medium", "Which audience is often reached well by email?", ["Business customers and the diaspora", "People without phones", "Only children", "Nobody"], 0, "Professionals, companies and the diaspora use email."),
    mc("email-sms", "medium", "About how many basic Latin characters fit in one standard SMS?", ["60", "160", "500", "1,000"], 1, "One standard SMS holds about 160 basic characters."),
    ms("email-sms", "medium", "Which are good SMS practices? Select all that apply.", ["Send only to people who agreed", "Include an easy way to stop", "Send at reasonable hours", "Send at 2 a.m. for attention"], [0, 1, 2], "Consent, opt-out and timing respect recipients."),
    mc("email-sms", "medium", "Why is the open rate less reliable today?", ["Emails cannot be opened", "Some email apps open messages automatically, inflating opens", "It is always zero", "It counts only spam"], 1, "Automatic opens make open rates less accurate; clicks are more reliable."),
    mc("email-sms", "hard", "Which subject line is strongest?", ["Newsletter #12", "Your 3-day training starts Monday at Akwa", "Hello!!!", "Important important important"], 1, "Specific and relevant subjects get opened."),
    mc("analytics-ecommerce", "easy", "Which UTM parameter usually names the platform, such as facebook or newsletter?", ["utm_source", "utm_medium", "utm_campaign", "utm_term"], 0, "utm_source names the source."),
    mc("analytics-ecommerce", "medium", "How can you measure visits from a printed flyer?", ["You cannot", "Put a QR code with a UTM link on it", "Count the paper left", "Ask the printer"], 1, "QR codes with UTM links connect offline to online data."),
    mc("analytics-ecommerce", "medium", "Which tool shows the search queries that bring visitors to your site?", ["Google Search Console", "WhatsApp Status", "A calculator", "Facebook Marketplace"], 0, "Search Console reports queries and search performance."),
    ord("analytics-ecommerce", "medium", "Put a typical online shop funnel in order.", ["Visit", "Product view", "Add to cart or WhatsApp click", "Order"], "Customers visit, view, add or click, then order."),
    mc("analytics-ecommerce", "medium", "Online shops in Cameroon usually accept MoMo and Orange Money through…", ["Payment aggregators or operators' merchant services", "Customers' PINs sent by email", "Paper cheques", "Nothing: it is impossible"], 0, "Aggregators and merchant services connect checkout to mobile money."),
    ms("analytics-ecommerce", "medium", "Which build trust on an online shop? Select all that apply.", ["A return and refund policy", "Clear delivery zones and times", "Contact details", "Hidden fees added after payment"], [0, 1, 2], "Hidden fees destroy trust."),
    tf("analytics-ecommerce", "medium", "You should show the total price including delivery before the customer pays.", true, "Showing the full total is honest and reduces disputes."),
    mc("analytics-ecommerce", "hard", "Your funnel: 2,000 visits, 800 product views, 100 WhatsApp clicks, 60 orders. Which step has the lowest conversion rate?", ["Visits to product views", "Product views to WhatsApp clicks", "WhatsApp clicks to orders", "All steps are equal"], 1, "Visits to views 40%, views to clicks 12.5%, clicks to orders 60%: views to clicks is the weakest step."),
    mc("ads", "hard", "Scenario: A campaign spent 80,000 FCFA and brought 40 orders of 10,000 FCFA at a 30% gross margin. Is it profitable on the first sale?", ["Yes: 400,000 FCFA in sales","Yes: gross profit 120,000 FCFA is more than 80,000 FCFA spent","No: it lost money","It cannot be known"], 1, "40 × 10,000 × 30% = 120,000 FCFA gross profit > 80,000 FCFA."),
    mc("ads", "medium", "Scenario: You want to know whether a photo or a video ad works better. What is the best test?", ["Run the photo in May and the video in July","Run both at the same time with similar budgets and the same audience","Change the audience and the creative together","Ask a friend"], 1, "A/B tests change one thing and run together."),
    mc("email-sms", "hard", "Scenario: Your SMS reads: \"Grand promotion!!! Visit us\" with no sender name, sent at 11 p.m. Results are poor and people complain. What is the best rewrite?", ["Send it again at 2 a.m.","Sender name, a specific offer and date, a short link and an opt-out, sent in the daytime","Make it 500 characters","Remove the opt-out"], 1, "Clear, consented, timely SMS work better."),
    mc("analytics-ecommerce", "hard", "Scenario: 3,000 visits, 1,200 product views, 600 WhatsApp clicks, 60 orders. Which step should you improve first?", ["Visits to views (40%)","Views to clicks (50%)","Clicks to orders (10%)","None"], 2, "Clicks to orders is the weakest step: improve replies, prices or trust in the chat."),
    mc("analytics-ecommerce", "medium", "Scenario: A customer abroad wants to pay online for delivery to her family in Bamenda. What should your shop offer?", ["Only cash on delivery","International payment options and clear delivery to Bamenda, with the total shown before payment","Nothing","Bank transfer with hidden fees"], 1, "Serve diaspora buyers with suitable payment and clear totals."),
  ],
});
