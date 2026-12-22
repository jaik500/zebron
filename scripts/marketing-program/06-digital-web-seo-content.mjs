import { check, mc, ms, ord, text, tf, tip } from "../lib/program-helpers.mjs";
import { balance } from "./balance.mjs";

export default balance({
  order: 6,
  id: "marketing-digital-web-seo-content",
  title: "Digital Marketing Foundations: Websites, SEO and Content",
  summary: "Course 6 of 9 in the Zebron Marketing and Digital Marketing Program. The digital customer journey, owned, earned and paid media, light mobile websites and landing pages, Google Business Profile, SEO in French and English, and content that low-data audiences actually see.",
  description:
    "The first Digital Marketing course. It explains the digital customer journey and the difference between owned, earned and paid media; how to build a fast, light, mobile-first website or landing page; how to get found on Google (Google Business Profile, local search, keywords in French and English, basic on-page SEO); and how to plan content that works for low-data audiences in Cameroon: a content calendar, formats, storytelling and respect for copyright.\n\nAll businesses in the examples are fictional.",
  level: "intermediate",
  cover: "slate",
  outcomes: [
    "Map the digital customer journey and choose owned, earned and paid media",
    "Plan a light, mobile-first website or landing page that converts",
    "Set up and optimise a Google Business Profile for local search",
    "Apply basic SEO in French and English",
    "Plan and write content for low-data audiences with a content calendar",
  ],
  skills: ["Digital strategy", "Landing pages", "Local SEO", "Keyword research", "Content marketing", "Copywriting"],
  quiz: {
    name: "Digital Marketing: Websites, SEO and Content",
    slug: "marketing-digital-web-seo-content",
    description: "Digital journey, media types, websites and landing pages, local SEO and content marketing.",
    tags: ["digital marketing", "seo", "website", "landing page", "content marketing", "google business profile", "cameroon"],
  },
  topics: [
    { key: "digital-basics", name: "Digital marketing basics", description: "The digital journey, owned, earned and paid media, and websites." },
    { key: "seo", name: "SEO and local search", description: "Google Business Profile, keywords and on-page SEO." },
    { key: "content", name: "Content marketing", description: "Content planning, formats, writing and copyright." },
  ],
  modules: [
    {
      id: "digital-basics",
      title: "Digital Basics and Websites",
      lessons: [
        {
          id: "digital-journey",
          title: "The Digital Journey and Media Types",
          minutes: 8,
          blocks: [
            text(`
              ## The digital customer journey

              A common model: **Awareness** (they discover you: a TikTok video, a shared post) → **Consideration** (they compare: your page, reviews, WhatsApp questions) → **Conversion** (they order and pay) → **Retention** (they buy again) → **Advocacy** (they recommend you). In Cameroon, the journey often jumps between channels: seen on Facebook, asked on WhatsApp, paid by MoMo, collected in the shop.

              ## Owned, earned and paid media

              | Type | What it is | Examples |
              | --- | --- | --- |
              | **Owned** | Channels you control | Website, WhatsApp Business catalogue, your Facebook page, your email and SMS lists |
              | **Earned** | Attention others give you | Shares, reviews, press articles, word of mouth, influencer mentions you did not pay for |
              | **Paid** | Attention you buy | Facebook and Instagram ads, Google ads, paid influencers, sponsored posts |

              A healthy plan uses all three. Social platforms can change their rules or close an account at any time, so build some **owned** assets (a website, your own customer list with consent) too.
            `),
            tip("Ask every new customer where they first saw you, and record it: it tells you which channel starts the journey."),
            check("A customer's unpaid review on Google is which type of media?", ["Owned", "Earned", "Paid", "None"], 1, "Attention others give you freely is earned media."),
            check("Scenario: All your sales come from one Facebook page. What is the best way to reduce the risk of losing everything if the page is blocked?", ["Do nothing","Build owned assets too: a simple website and a customer list with consent","Open ten fake pages","Stop using Facebook"], 1, "Owned media you control reduce platform risk."),
          ],
        },
        {
          id: "websites-landing-pages",
          title: "Light Websites and Landing Pages",
          minutes: 9,
          blocks: [
            text(`
              ## Do you need a website?

              Many small businesses start with a WhatsApp Business catalogue and a Facebook page. A website adds credibility (especially with companies and the diaspora), can be found on Google, and is an asset you own. It can be a single page.

              ## Mobile-first and light

              Most visitors arrive on phones, often on slow or costly data. So:

              - Design for a small screen first; big buttons; readable text.
              - **Compress images** (aim for well under 200 KB each) and avoid autoplay video.
              - Keep pages fast: few scripts and fonts; test with Google's PageSpeed Insights.
              - Show the essentials at the top: what you offer, price or "from" price, location, and a **WhatsApp button** (a wa.me link) and phone number.

              ## A landing page that converts

              One page, one goal (an order, a registration, a call). Structure: a clear **headline** with the benefit; a short explanation; proof (testimonials with permission, photos, numbers); the offer and price; **one call to action** repeated ("Order on WhatsApp", "Register now"); answers to common questions (delivery, payment by MoMo/Orange Money, returns). Remove menus and links that distract from the goal.

              ## Language

              Offer French and English versions for national audiences, with a clear switch, rather than mixing both on one line.
            `),
            tip("Open your own site on a cheap phone with mobile data. If it is slow for you, it is slow for your customers."),
            check("What should a landing page have?", ["Many different goals and menus", "One clear goal and one repeated call to action", "Only a logo", "Heavy autoplay videos"], 1, "Focus increases conversions."),
            check("Scenario: Your landing page takes 12 seconds to load on mobile data and has 3 offers and 5 buttons. Visitors leave. What is the best fix?", ["Add more photos","Compress images, keep one offer and one WhatsApp call to action","Add a video","Add more menus"], 1, "Fast pages with one goal convert better."),
          ],
        },
      ],
    },
    {
      id: "seo",
      title: "SEO and Local Search",
      lessons: [
        {
          id: "local-search",
          title: "Google Business Profile and Local Search",
          minutes: 8,
          blocks: [
            text(`
              ## Be on the map

              When someone searches "pharmacie de garde Bonamoussadi" or "phone repair Molyko Buea", Google shows nearby businesses on a map. A free **Google Business Profile** puts you there.

              ## Set it up well

              - Exact business name (no extra keywords stuffed in).
              - Correct category, address or service area, and a **pin placed exactly** (many Cameroonian addresses are landmarks: "after Carrefour Ndokoti, opposite the total station"; describe them clearly).
              - Phone number and WhatsApp, opening hours (update them on holidays), website or Facebook link.
              - Real photos of the shop, products and team.
              - Products or services with prices where you can.

              ## Reviews

              Ask happy customers for a review and reply to every review, positive or negative, politely. Never buy or write fake reviews: they break Google's policies and can get the profile suspended.
            `),
            tip("Post a photo or update on your Business Profile every week or two; active, complete profiles tend to look more trustworthy to searchers."),
            check("Which helps a Google Business Profile most?", ["Adding many keywords to the business name", "Accurate details, a correct map pin, real photos and replies to reviews", "Buying fake reviews", "Leaving opening hours empty"], 1, "Accurate, complete and honest profiles work best and follow Google's rules."),
            check("Scenario: Your pharmacy doesn't appear on Google Maps when people search nearby. What is the best first action?", ["Buy fake reviews","Create and complete a Google Business Profile with a correct pin, hours and photos","Add keywords to the name","Print flyers"], 1, "A complete, accurate profile puts you on the map."),
          ],
        },
        {
          id: "seo-basics",
          title: "Keywords and On-Page SEO",
          minutes: 9,
          blocks: [
            text(`
              ## How search engines work (simply)

              Search engines **crawl** pages, **index** them, then **rank** them for each search by how relevant, useful and trustworthy they seem. SEO (search engine optimisation) helps them understand and trust your pages. It is free traffic, but slow: results usually take weeks or months.

              ## Keywords in two languages

              Find the words customers actually type, in **French and English**: "traiteur mariage Douala" and "wedding caterer Douala"; "cours de répétition Yaoundé" and "home lessons Yaoundé". Use Google's search suggestions, "People also ask", and Google Search Console once your site is live. Prefer specific, local phrases (**long-tail keywords**) over broad words like "food".

              ## On-page basics

              - **Title tag**: the main keyword and the place, under about 60 characters.
              - **Meta description**: a short, honest summary that makes people click (it does not directly change ranking).
              - One clear **H1** heading, then H2 subheadings.
              - Useful text that answers the question, with the keyword used naturally (no stuffing).
              - Descriptive image file names and **alt text**.
              - Links between your own pages; mobile-friendly and fast.

              ## Off-page

              Links from trusted sites (local news, partners, associations, directories such as Zebron's resources directory where relevant) help. Never buy link packages.
            `),
            tip("Write one page per main service and city rather than one page for everything."),
            check("Which is a long-tail keyword?", ["food", "wedding caterer Bonapriso Douala", "shop", "Cameroon"], 1, "Long-tail keywords are specific phrases with clear intent."),
            check("Scenario: Your site has one page for all services in Douala and Yaoundé, in French only. English searches never find you. What is the best plan?", ["Repeat keywords many times","One page per main service and city, with French and English versions","Delete the site","Use only images"], 1, "Specific pages and both languages match real searches."),
          ],
        },
      ],
    },
    {
      id: "content",
      title: "Content Marketing",
      lessons: [
        {
          id: "content-planning",
          title: "Planning Content",
          minutes: 8,
          blocks: [
            text(`
              ## Content with a purpose

              Content marketing means giving useful, interesting or entertaining material so people trust you before they buy. Mix types, for example:

              - **Educate**: "How to choose a good second-hand phone", "3 ways to keep your wax colours bright".
              - **Inspire / entertain**: behind the scenes, customer stories (with permission), local humour that respects people.
              - **Prove**: before/after, testimonials, numbers.
              - **Sell**: offers, new arrivals, prices.

              A common guide is to keep most posts useful or entertaining and a minority directly selling.

              ## The content calendar

              A simple table: date, channel, topic, format, language, who makes it, status. Plan around the Cameroonian calendar: **rentrée scolaire** (September), **Christmas and New Year**, **Fête nationale (20 May)**, **Youth Day (11 February)**, Women's Day (8 March), Ramadan and Eid, **Tabaski**, Easter, local festivals (for example Ngondo in Douala), the football season and major matches.

              ## Content pillars

              Choose 3–5 themes you always talk about (for a tutoring centre: study tips, exam dates, student success stories, parents' advice). They keep content consistent and on-brand.
            `),
            tip("Batch your work: shoot photos and short videos for two weeks in one afternoon, then schedule them."),
            check("What is a content calendar?", ["A list of public holidays only", "A plan of what to publish, when, where, in which format and language, and by whom", "A list of customers' birthdays", "The shop's opening hours"], 1, "It organises all planned content."),
            check("Scenario: A school's page posts only \"Register now\" adverts and engagement is falling. What is the best change to the content plan?", ["Post more adverts","Add useful posts: study tips, exam dates, student stories, around content pillars","Stop posting","Post only memes"], 1, "Useful content builds trust; selling posts then work better."),
          ],
        },
        {
          id: "writing-formats",
          title: "Writing, Formats and Copyright",
          minutes: 8,
          blocks: [
            text(`
              ## Formats for low-data audiences

              - **Images** with short text: light and fast. Always compress.
              - **Short vertical videos** (15–60 seconds): powerful, but keep them short and add captions (many watch without sound).
              - **Carousels** and **text posts** with a strong first line.
              - **Voice notes and audio** on WhatsApp: personal and natural for many customers.

              ## Writing that works

              Use a hook in the first line; one idea per post; simple words; short sentences; a clear call to action ("Write 'INFO' on WhatsApp"). The **AIDA** model helps: **Attention, Interest, Desire, Action**. Write French and English versions separately, or caption each language clearly; use Pidgin only when it suits the brand and audience.

              ## Copyright and honesty

              Do not use photos, music or videos you do not have the right to use: take your own, use free licensed libraries, or ask permission. Music on platform videos should come from the platform's licensed library. Show real products: edited photos that hide flaws mislead customers. Never post images of children without their parents' permission.
            `),
            tip("Read your first line aloud. If it would not make you stop scrolling, rewrite it."),
            check("Which content choice suits a low-data audience best?", ["A 10-minute HD video with autoplay", "A compressed image with short text, or a short captioned video", "A 50 MB PDF brochure", "A heavy animated website"], 1, "Light formats reach more people at lower cost to them."),
            check("Scenario: For a Youth Day post you want to use a popular song and a photo of pupils. What should you do?", ["Use them freely","Use licensed music from the platform's library and get parents' permission for the photo","Blur the photo only","Use a song from YouTube"], 1, "Respect copyright and children's privacy."),
          ],
        },
      ],
    },
  ],
  questions: [
    ord("digital-basics", "medium", "Put the stages of the digital customer journey in order.", ["Awareness", "Consideration", "Conversion", "Retention", "Advocacy"], "Customers discover, compare, buy, return and recommend."),
    mc("digital-basics", "easy", "Your own website and WhatsApp Business catalogue are…", ["Owned media", "Earned media", "Paid media", "Traditional media"], 0, "Channels you control are owned media."),
    mc("digital-basics", "easy", "A sponsored Facebook post is…", ["Owned media", "Earned media", "Paid media", "Free media"], 2, "Attention you buy is paid media."),
    tf("digital-basics", "medium", "Relying only on one social platform is risky because the platform can change its rules or close accounts.", true, "Owned assets reduce this risk."),
    mc("digital-basics", "medium", "Why should websites for Cameroonian audiences be light?", ["Heavy sites rank first on Google", "Many visitors use phones with slow or costly data", "Light sites cannot show images", "Browsers block heavy sites"], 1, "Speed and data cost matter for most visitors."),
    ms("digital-basics", "medium", "What should be visible at the top of a small business landing page? Select all that apply.", ["What you offer", "A WhatsApp button or phone number", "Location or delivery area", "The full company history since 1990"], [0, 1, 2], "Essentials first; long history can come later or not at all."),
    mc("digital-basics", "medium", "Which tool tests how fast a web page loads?", ["Google PageSpeed Insights", "WhatsApp Status", "A spreadsheet", "Google Translate"], 0, "PageSpeed Insights measures page speed."),
    mc("digital-basics", "hard", "A landing page has five menus, three offers and four buttons going to different places. What is the main problem?", ["It is too short", "Too many goals distract visitors from the one action you want", "It has no logo", "Nothing"], 1, "One page, one goal."),
    mc("seo", "easy", "What does SEO stand for?", ["Search engine optimisation", "Social engagement online", "Sales and email operations", "Secure electronic order"], 0, "Search engine optimisation."),
    mc("seo", "medium", "Which free tool helps a shop appear on Google Maps for local searches?", ["Google Business Profile", "A paid TikTok ad", "Email newsletter", "A printed flyer"], 0, "Google Business Profile lists you in local results."),
    tf("seo", "medium", "Buying fake reviews can get a Google Business Profile suspended.", true, "Fake reviews break Google's policies."),
    mc("seo", "medium", "Why plan keywords in both French and English in Cameroon?", ["Google only works in English", "Customers search in both languages", "French keywords are illegal", "It doubles ranking automatically"], 1, "Audiences search in the language they use."),
    mc("seo", "medium", "Which is a good title tag for a caterer's page?", ["Home", "Wedding Caterer in Douala | Traiteur mariage – Ndolé Express", "Welcome to our website we are the best", "Page 1"], 1, "It includes the service, the city and the brand."),
    mc("seo", "medium", "Alt text on images helps…", ["Search engines and people using screen readers understand the image", "Images load slower", "Hide the image", "Increase data use"], 0, "Alt text describes images for search engines and accessibility."),
    ord("seo", "medium", "Put the basic steps search engines take in order.", ["Crawl pages", "Index them", "Rank them for each search"], "Search engines crawl, index, then rank."),
    mc("seo", "hard", "Which is keyword stuffing?", ["Using the main keyword naturally in the title and text", "Repeating \"cheap phone Douala\" twenty times in one paragraph", "Writing a clear H1", "Adding alt text"], 1, "Unnatural repetition is stuffing and can harm rankings."),
    tf("seo", "medium", "SEO results usually take weeks or months to appear.", true, "SEO is slow but builds lasting free traffic."),
    mc("content", "easy", "AIDA stands for…", ["Attention, Interest, Desire, Action", "Advertising, Income, Data, Analytics", "Audience, Image, Design, Ads", "Awareness, Interest, Discount, Alert"], 0, "AIDA: Attention, Interest, Desire, Action."),
    mc("content", "medium", "Content pillars are…", ["The legs of a camera stand", "3–5 themes a brand regularly talks about", "Paid ads only", "Photo filters"], 1, "Pillars keep content consistent."),
    ms("content", "medium", "Which Cameroonian dates are useful in a content calendar? Select all that apply.", ["Rentrée scolaire in September", "Fête nationale on 20 May", "Youth Day on 11 February", "A random date with no meaning for the audience"], [0, 1, 2], "Plan around moments that matter to the audience."),
    mc("content", "medium", "Many people watch videos without sound. What should you add?", ["Captions", "Longer intros", "Louder music", "Nothing"], 0, "Captions carry the message without sound."),
    mc("content", "medium", "Which first line is the strongest hook?", ["Hello everyone, good morning, how are you today", "Is your phone battery dead by noon? Here are 3 fixes.", "Post number 47", "Our company was created in 2015"], 1, "It speaks to a problem and promises value."),
    tf("content", "easy", "You may use any photo you find on Google Images in your ads.", false, "Most images are protected by copyright; use your own, licensed or permitted images."),
    mc("content", "hard", "You want to post photos of pupils at a school event. What must you do?", ["Post them: it is good publicity", "Get the parents' permission first", "Blur only the teachers", "Post them in a closed group without asking"], 1, "Children's images need parental permission."),
    mc("content", "medium", "Which balance of posts is a common guide?", ["Only selling posts", "Mostly useful or entertaining content, with a minority of direct selling", "No posts about products ever", "Only memes"], 1, "Value first builds trust; selling posts then work better."),
    mc("digital-basics", "hard", "Scenario: A diaspora customer in Paris wants to buy a gift for her mother in Bafoussam, but your only channel is a market stall. What is the best digital step?", ["Nothing","A simple online page with WhatsApp ordering, delivery to Bafoussam, and international payment options","A billboard in Bafoussam","An SMS to her mother"], 1, "Owned online channels reach the diaspora."),
    mc("seo", "hard", "Scenario: Your profile name is \"Best Cheap Pharmacy Douala 24h Open Medicines\". Google may suspend it. What should you do?", ["Add more keywords","Use the exact business name and put details in the description and categories","Create a second profile","Remove the address"], 1, "Keyword stuffing in the name breaks Google's guidelines."),
    mc("seo", "medium", "Scenario: A caterer wants to be found by couples planning weddings in Douala. Which keyword is best to target?", ["food","traiteur mariage Douala / wedding caterer Douala","Cameroon","restaurant"], 1, "Specific long-tail keywords match intent."),
    mc("content", "hard", "Scenario: Your 3-minute HD videos get few views; your audience uses small data bundles. What is the best change?", ["Make 10-minute videos","Short vertical videos with captions and compressed images","Only post PDFs","Post less"], 1, "Light formats reach low-data audiences."),
    mc("content", "medium", "Scenario: Your content calendar for September is empty. Which theme fits a stationery shop best?", ["Christmas gifts","The rentrée scolaire: supply lists, packs and back-to-school tips","Summer holidays abroad","Nothing"], 1, "Plan content around moments that matter to the audience."),
  ],
});
