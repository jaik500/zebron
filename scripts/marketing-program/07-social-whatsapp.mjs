import { check, mc, ms, num, ord, text, tf, tip } from "../lib/program-helpers.mjs";
import { balance } from "./balance.mjs";

export default balance({
  order: 7,
  id: "marketing-social-media-whatsapp",
  title: "Social Media and WhatsApp Business Marketing",
  summary: "Course 7 of 9 in the Zebron Marketing and Digital Marketing Program. Choose platforms, run Facebook, Instagram, TikTok and LinkedIn well, sell through WhatsApp Business, manage communities and work with influencers honestly.",
  description:
    "Social media is where many Cameroonians discover brands, and WhatsApp is where they buy. This course covers choosing the right platforms for your audience; Facebook pages, groups and Marketplace; Instagram and TikTok short video; LinkedIn for business-to-business sales and recruitment; WhatsApp Business (profile, catalogue, labels, quick replies, Status, broadcast lists and the WhatsApp-to-mobile-money sales funnel); community management, crisis replies and influencer marketing.\n\nPlatform features change often: check each platform's current help pages. All businesses in the examples are fictional.",
  level: "intermediate",
  cover: "teal",
  outcomes: [
    "Choose social platforms that match the audience and goal",
    "Plan posts for Facebook, Instagram, TikTok and LinkedIn",
    "Set up WhatsApp Business and run a WhatsApp-to-mobile-money sales funnel",
    "Manage a community, comments and a social media crisis",
    "Work with influencers honestly and measure the results",
  ],
  skills: ["Social media strategy", "WhatsApp Business", "Short-form video", "Community management", "Influencer marketing", "Social commerce"],
  quiz: {
    name: "Digital Marketing: Social Media and WhatsApp Business",
    slug: "marketing-social-media-whatsapp",
    description: "Platforms, WhatsApp Business selling, community management and influencers.",
    tags: ["digital marketing", "social media", "whatsapp business", "facebook", "tiktok", "instagram", "linkedin", "cameroon"],
  },
  topics: [
    { key: "platforms", name: "Social platforms", description: "Choosing platforms; Facebook, Instagram, TikTok and LinkedIn." },
    { key: "whatsapp", name: "WhatsApp Business", description: "Profile, catalogue, labels, Status, broadcasts and the sales funnel." },
    { key: "community", name: "Community and influencers", description: "Engagement, moderation, crises and influencer marketing." },
  ],
  modules: [
    {
      id: "platforms",
      title: "Choosing and Using Platforms",
      lessons: [
        {
          id: "choose-platforms",
          title: "Choosing Platforms",
          minutes: 7,
          blocks: [
            text(`
              ## Start from the audience and goal

              Do not try to be everywhere. Ask: where does **my target** spend time, and what do I want them to do?

              | Platform | Strengths | Typical use |
              | --- | --- | --- |
              | **Facebook** | Very widely used; pages, groups, Marketplace, events, strong ad tools | Discovery, community, local sales, ads to precise audiences |
              | **WhatsApp** | Personal conversations, voice notes, catalogue, Status | Questions, orders, payment links, after-sales |
              | **TikTok** | Short vertical video, young audiences, fast reach | Awareness, trends, demonstrations, entertainment |
              | **Instagram** | Visual: photos, Reels, Stories | Fashion, beauty, food, events, lifestyle |
              | **LinkedIn** | Professionals and companies | B2B sales, partnerships, recruitment, thought leadership |
              | **YouTube** | Longer video, tutorials, search | How-to content, reviews (mind data costs) |

              Check current audience data (for example from the platforms' own ad tools, which estimate audience size by city and age) rather than guessing.

              ## One brand, adapted formats

              Keep the same identity on every platform, but adapt the format: a 20-second TikTok demonstration, a Facebook post with price and WhatsApp link, a LinkedIn article for companies.
            `),
            tip("Two platforms done well beat five done badly. Add a platform only when you can post and reply there consistently."),
            check("A company selling accounting software to businesses in Douala should give priority to…", ["LinkedIn and WhatsApp follow-up", "Only TikTok dances", "No social media", "Billboards only"], 0, "LinkedIn reaches professionals; WhatsApp continues the conversation."),
            check("Scenario: You sell accounting software to SMEs and have time for only two platforms. Which pair is best?", ["TikTok and Snapchat","LinkedIn and WhatsApp Business","Instagram and TikTok","None"], 1, "Professionals are on LinkedIn; WhatsApp continues the conversation."),
          ],
        },
        {
          id: "platform-tactics",
          title: "Facebook, Instagram, TikTok and LinkedIn Tactics",
          minutes: 9,
          blocks: [
            text(`
              ## Facebook

              A complete **Page** (category, phone, WhatsApp button, address, hours). Post regularly; use **Groups** (your own community, or relevant local groups whose rules allow business posts); list products on **Marketplace** where available; go **Live** for launches and Q&A. Reply to comments and messages quickly.

              ## Instagram

              Clean, consistent visuals; **Reels** for reach; **Stories** for daily updates, polls and questions; highlights for prices, delivery and reviews.

              ## TikTok

              Hook in the first 1–2 seconds; show the product in use; ride trends that fit your brand; post often; reply to comments with video. Respect TikTok's minimum age (13) and never target children with inappropriate content.

              ## LinkedIn

              A company page and active staff profiles; share useful insights, case studies, events and job offers; message decision-makers personally (no copy-paste spam).

              ## Organic reach and engagement

              Platforms show your posts only to part of your followers. Posts that get early **comments, shares and saves** travel further. Ask questions, reply to every comment, and post when your audience is online (check your page insights).

              **Engagement rate** = (reactions + comments + shares) ÷ reach × 100.
            `),
            tip("Film vertically, in good light, with clear sound. A phone is enough."),
            check("A post reached 2,000 people and got 80 reactions, 15 comments and 5 shares. What is its engagement rate?", ["2%", "5%", "10%", "50%"], 1, "(80 + 15 + 5) ÷ 2,000 × 100 = 5%."),
            check("Scenario: Your TikTok videos start with 8 seconds of logo animation. Views drop after 2 seconds. What is the best fix?", ["Make the logo longer","Start with the hook: the product in use or the problem it solves","Post less often","Remove captions"], 1, "The first seconds decide whether people keep watching."),
          ],
        },
      ],
    },
    {
      id: "whatsapp",
      title: "Selling with WhatsApp Business",
      lessons: [
        {
          id: "whatsapp-setup",
          title: "Setting Up WhatsApp Business",
          minutes: 8,
          blocks: [
            text(`
              ## The app

              The free **WhatsApp Business** app adds tools to WhatsApp:

              - **Business profile**: name, category, description, address, hours, website, catalogue link.
              - **Catalogue**: products or services with photos, prices and descriptions customers can browse and send to you.
              - **Labels**: organise chats (new customer, order received, paid, delivered, follow up).
              - **Quick replies**: saved answers to common questions (prices, delivery fees, payment numbers).
              - **Greeting** and **away** messages.
              - **Status**: photos and videos visible for 24 hours to your contacts who have also saved your number (depending on your privacy settings).
              - **Broadcast lists**: one message sent individually to many contacts; only people who have **saved your number** receive it, which encourages permission-based contact.

              Larger businesses can use the **WhatsApp Business Platform** (through Meta or an approved provider) for automated and high-volume messaging; business-initiated messages there use approved templates and may be charged.

              ## Rules

              Follow WhatsApp's Business and Commerce policies: get people's permission before messaging them, let them stop easily, and do not sell prohibited products. Accounts that many users block or report can be restricted.
            `),
            tip("Put your WhatsApp link (wa.me/237…) on every post, flyer, receipt and the shop door."),
            check("Who receives your WhatsApp broadcast messages?", ["Everyone with a phone in Cameroon", "Contacts on the list who have saved your number", "Only your groups", "Anyone who searches your name"], 1, "Broadcasts reach list members who have saved your number."),
            check("Scenario: Customers keep asking the same three questions on WhatsApp: price, delivery fee and payment number. Replies take hours. What is the best fix?", ["Stop answering","Set up quick replies, a catalogue and labels","Use a personal account","Answer once a day"], 1, "WhatsApp Business tools speed up replies."),
          ],
        },
        {
          id: "whatsapp-funnel",
          title: "The WhatsApp-to-Mobile-Money Funnel",
          minutes: 9,
          blocks: [
            text(`
              ## A typical funnel in Cameroon

              1. **Discovery**: a TikTok video, Facebook ad or post, Status, or a friend forwards your catalogue.
              2. **Click to chat**: "Message us on WhatsApp" button or wa.me link.
              3. **Conversation**: quick reply with prices and photos; answer questions (size, colour, delivery time).
              4. **Order confirmation**: summary message: items, total, delivery address/landmark, delivery fee, time.
              5. **Payment**: MTN MoMo or Orange Money to the business number (deposit or full), or payment on delivery; confirm receipt in your own account.
              6. **Delivery** and receipt.
              7. **Follow-up**: thank-you message, ask for feedback or a review, offer to add them to your updates list (with consent).

              ## Measure each step

              Count chats started, orders confirmed, payments received and repeat orders. If many chats but few orders, improve answers, prices or trust; if many orders but few payments, simplify payment or confirmation.

              > **Fictional example.** *KmerFresh Jus* (Bonamoussadi) got 400 chats in a month from a TikTok video, 120 confirmed orders and 100 paid deliveries. Chat-to-order conversion: 120 ÷ 400 = 30%; order-to-payment: 100 ÷ 120 ≈ 83%. They added a quick reply with the delivery fee per zone, and refusals dropped.
            `),
            tip("Reply speed sells. A customer who waits two hours has often already bought elsewhere."),
            check("400 chats produced 120 confirmed orders. What is the chat-to-order conversion rate?", ["12%", "30%", "40%", "83%"], 1, "120 ÷ 400 = 30%."),
            check("Scenario: Your funnel: 500 chats, 100 orders, 90 paid. Where should you work first?", ["Payment","The conversation: answers, prices and trust signals between chat and order","Delivery","Nothing"], 1, "Chat-to-order is 20%, the weakest step; order-to-payment is 90%."),
          ],
        },
      ],
    },
    {
      id: "community",
      title: "Community and Influencers",
      lessons: [
        {
          id: "community-management",
          title: "Community Management and Crises",
          minutes: 8,
          blocks: [
            text(`
              ## Managing the community

              - Reply to comments and messages quickly and politely, in the language the person used.
              - Set clear group rules (respect, no insults, no spam, no political or tribal attacks) and moderate fairly.
              - Hide or remove only spam, insults and scams; answer genuine criticism.
              - Protect personal data: never post a customer's number, address or order details publicly.
              - Watch for **fake pages** copying your brand and report them; tell customers your only official pages and payment numbers.

              ## When things go wrong

              A viral complaint, a product problem or an offensive post can become a crisis in hours.

              1. **Act fast**: acknowledge publicly that you have seen it and are checking.
              2. **Get the facts** internally.
              3. **Respond honestly**: apologise if you were wrong, explain what you are doing, offer a fix.
              4. **Move details to private** messages.
              5. **Learn**: change what caused it.

              Never delete fair criticism, argue in public or attack the person. Screenshots last forever.
            `),
            tip("Prepare a short crisis plan before you need it: who decides, who replies, and a holding message ready to adapt."),
            check("A video showing a problem with your product is spreading. What should you do first?", ["Delete all comments", "Acknowledge quickly that you have seen it and are checking the facts", "Wait a week", "Attack the person who posted it"], 1, "A fast, calm acknowledgement limits damage while you get the facts."),
            check("Scenario: A fake page using your logo asks customers to pay to a different MoMo number. What is the best response?", ["Ignore it","Report it, and post your only official pages and payment numbers","Pay the fake page","Delete your page"], 1, "Report and warn customers."),
          ],
        },
        {
          id: "influencers",
          title: "Influencer Marketing",
          minutes: 7,
          blocks: [
            text(`
              ## Choosing influencers

              Look beyond follower counts. Check: is their audience **your target** (city, age, language)? Is their **engagement** real (comments that talk about the content, not just emojis from the same accounts)? Do their values fit your brand? **Micro-influencers** (smaller, focused audiences) often bring better engagement and cost less than celebrities.

              ## Agreements

              Agree in writing: deliverables (number and type of posts), dates, key messages, what they must not say, the fee or products, who owns the content, and how results are measured.

              ## Honesty and disclosure

              Paid partnerships should be clearly shown as such (platforms provide "paid partnership" labels). The influencer should actually use the product; never ask them to make false claims (for example, health promises for a cosmetic).

              ## Measuring

              Give each influencer a **unique code or link** (for example a promo code or a separate WhatsApp link message) so you can count sales they bring, not only likes.
            `),
            tip("Start with a small paid test with two or three micro-influencers, then scale those that bring sales."),
            check("How can you measure sales from a specific influencer?", ["Count their followers", "Give them a unique promo code or link", "Ask them how they feel", "Count your own posts"], 1, "Unique codes or links attribute sales."),
            check("Scenario: Two influencers: A has 300,000 followers in Europe with emoji-only comments; B has 15,000 followers in Douala with real discussions. You sell in Douala. Which is the best choice?", ["A","B, with a unique code to measure sales","Neither ever","Both without measuring"], 1, "Audience fit and real engagement beat raw follower counts."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("platforms", "easy", "Which platform is best known for professionals and B2B relationships?", ["TikTok", "LinkedIn", "Instagram", "Snapchat"], 1, "LinkedIn is the professional network."),
    mc("platforms", "medium", "What is the first question when choosing social platforms?", ["Which platform is newest", "Where does my target audience spend time, and what do I want them to do?", "Which platform my friends use", "Which has the most colourful logo"], 1, "Audience and goal come first."),
    num("platforms", "medium", "A post reached 4,000 people and got 150 reactions, 40 comments and 10 shares. What is the engagement rate in percent?", 5, 0.05, "(150 + 40 + 10) ÷ 4,000 × 100 = 5%."),
    mc("platforms", "medium", "On TikTok, when should the hook appear?", ["After 30 seconds", "In the first 1–2 seconds", "Only in the caption", "At the end"], 1, "Viewers decide within seconds whether to keep watching."),
    tf("platforms", "medium", "Platforms usually show your posts to only part of your followers.", true, "Organic reach is limited; engagement helps posts travel further."),
    ms("platforms", "medium", "Which help a post's organic reach? Select all that apply.", ["Early comments and shares", "Posting when the audience is online", "Replying to comments", "Buying fake followers"], [0, 1, 2], "Fake followers reduce real engagement and break platform rules."),
    mc("platforms", "medium", "Which Instagram feature is designed for short daily updates that disappear after 24 hours?", ["Stories", "Highlights", "Bio", "Reels only"], 0, "Stories last 24 hours (unless saved as highlights)."),
    tf("platforms", "easy", "It is better to be active on two platforms done well than five done badly.", true, "Consistency matters more than presence everywhere."),
    mc("whatsapp", "easy", "Which WhatsApp Business feature lets customers browse your products with prices?", ["Catalogue", "Labels", "Away message", "Archived chats"], 0, "The catalogue shows products, photos and prices."),
    mc("whatsapp", "medium", "What are WhatsApp Business labels used for?", ["Organising chats by stage, such as new, paid or delivered", "Printing price tags", "Changing the app colour", "Blocking customers"], 0, "Labels organise conversations."),
    mc("whatsapp", "medium", "Who can see your WhatsApp Status updates?", ["Anyone on the internet", "Your contacts who have also saved your number, depending on your privacy settings", "Only groups", "Only Meta staff"], 1, "Status is visible to your contacts, according to your privacy settings."),
    ord("whatsapp", "medium", "Put the WhatsApp sales funnel steps in order.", ["Discovery (ad, post or Status)", "Click to chat", "Conversation and answers", "Order confirmation", "Payment by mobile money or on delivery", "Delivery and follow-up"], "Customers discover, chat, confirm, pay, receive and are followed up."),
    num("whatsapp", "medium", "120 confirmed orders produced 90 paid deliveries. What is the order-to-payment rate in percent?", 75, 0.5, "90 ÷ 120 = 75%."),
    mc("whatsapp", "medium", "Many chats start but few become orders. What should you improve first?", ["The delivery van", "Your answers, prices and trust signals in the conversation", "The number of ads", "Nothing"], 1, "A drop between chat and order points to the conversation."),
    tf("whatsapp", "medium", "You should get people's permission before sending them business messages on WhatsApp.", true, "WhatsApp's policies require opt-in, and it is good practice."),
    mc("whatsapp", "hard", "What should an order confirmation message include?", ["Only \"OK\"", "Items, total, delivery address or landmark, delivery fee and time", "Your personal problems", "The customer's PIN"], 1, "A full summary prevents disputes and refusals."),
    mc("whatsapp", "medium", "Which tool lets larger businesses automate high-volume WhatsApp messaging with approved templates?", ["WhatsApp Business Platform (API)", "A personal WhatsApp account", "SMS only", "Facebook Marketplace"], 0, "The Business Platform supports automation and templates."),
    mc("community", "easy", "Which comments may you hide or remove?", ["Any criticism", "Spam, insults and scams", "Questions about price", "Comments in English"], 1, "Answer genuine criticism; remove only abuse and spam."),
    ord("community", "medium", "Put the crisis response steps in order.", ["Acknowledge quickly", "Get the facts", "Respond honestly with a fix", "Move details to private messages", "Learn and change the cause"], "Fast acknowledgement, facts, honest response, privacy, learning."),
    mc("community", "medium", "A fake page copies your brand and asks customers to pay to another number. What should you do?", ["Ignore it", "Report it and tell customers your only official pages and payment numbers", "Copy their page", "Pay them to stop"], 1, "Reporting and warning customers protects them and your brand."),
    mc("community", "medium", "Micro-influencers often…", ["Have no followers", "Have smaller, focused audiences with good engagement at lower cost", "Are always more expensive than celebrities", "Cannot be measured"], 1, "Focused audiences often engage more."),
    ms("community", "medium", "What should an influencer agreement include? Select all that apply.", ["Deliverables and dates", "Fee or products", "Key messages and what not to say", "The influencer's account password"], [0, 1, 2], "Never ask for passwords."),
    tf("community", "medium", "Paid influencer posts should be clearly shown as paid partnerships.", true, "Disclosure is honest and expected by platforms."),
    mc("community", "hard", "An influencer has 200,000 followers but almost every comment is the same emoji from accounts with no photos. What does this suggest?", ["Excellent engagement", "Possibly fake or low-quality engagement", "A perfect partner", "Nothing"], 1, "Real engagement includes genuine comments from real accounts."),
    mc("community", "medium", "When you reply to a customer in your Facebook comments, which language should you use?", ["Always French", "Always English", "The language the customer used", "Pidgin only"], 2, "Answer people in their language."),
    mc("platforms", "hard", "Scenario: A post reached 5,000 people and got 200 reactions, 40 comments and 10 shares. Another reached 2,000 people with 150 reactions, 40 comments and 10 shares. Which has the better engagement rate?", ["The first (5%)","The second (10%)","Both are equal","Neither"], 1, "First: 250 ÷ 5,000 = 5%. Second: 200 ÷ 2,000 = 10%."),
    mc("whatsapp", "hard", "Scenario: You want to send a promotion by WhatsApp broadcast, but many customers never saved your number. What is the best approach?", ["Buy a list of numbers","Ask customers to save your number and opt in, and use Status and your catalogue meanwhile","Add everyone to a large group without asking","Send from many personal accounts"], 1, "Broadcasts reach people who saved your number; build an opt-in list."),
    mc("whatsapp", "medium", "Scenario: Customers often dispute what they ordered. What is the best habit?", ["Rely on memory","Send an order confirmation with items, total, delivery fee, address or landmark and time","Stop taking WhatsApp orders","Ask for payment by cheque"], 1, "A written confirmation prevents disputes."),
    mc("community", "hard", "Scenario: A video of a customer finding a hair in your food is spreading. What is the best first public response?", ["Delete all comments","Quickly acknowledge you have seen it, apologise, say you are checking and invite the customer to message you","Say it's fake","Stay silent for a week"], 1, "Act fast, honestly and move details to private."),
    mc("community", "medium", "Scenario: An influencer agrees to promote your cosmetics. She suggests saying they \"cure acne in 3 days\". What should you do?", ["Accept: it sells","Refuse false claims, agree honest messages and mark the post as a paid partnership","Ask her to hide that it is paid","Say nothing"], 1, "No false claims; disclose paid partnerships."),
  ],
});
