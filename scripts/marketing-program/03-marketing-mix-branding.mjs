import { check, mc, ms, ord, text, tf, tip } from "../lib/program-helpers.mjs";
import { balance } from "./balance.mjs";

export default balance({
  order: 3,
  id: "marketing-mix-product-branding",
  title: "The Marketing Mix, Products and Branding",
  summary: "Course 3 of 9 in the Zebron Marketing and Digital Marketing Program. The 4Ps and 7Ps, product levels and life cycle, new products, and how to build a trusted brand in Cameroon's bilingual market.",
  description:
    "The marketing mix is the set of decisions you control: **product, price, place and promotion**, plus **people, process and physical evidence** for services. This course covers the mix as a whole, product decisions (levels, ranges, packaging, the product life cycle, launching new products) and branding: name, identity, brand promise, bilingual brands and building trust.\n\nPricing and distribution get their own course (course 4). All businesses in the examples are fictional.",
  level: "beginner",
  cover: "violet",
  outcomes: [
    "Explain the 4Ps and the 7Ps and keep them consistent with your positioning",
    "Describe product levels, product ranges and packaging decisions",
    "Use the product life cycle to plan marketing",
    "Plan a small product launch and test",
    "Build a brand identity and promise that customers trust",
  ],
  skills: ["Marketing mix", "Product management", "Product life cycle", "Branding", "Packaging"],
  quiz: {
    name: "Marketing: Marketing Mix, Products and Branding",
    slug: "marketing-mix-product-branding",
    description: "The 4Ps and 7Ps, product decisions, the product life cycle and branding.",
    tags: ["marketing", "marketing mix", "4ps", "7ps", "branding", "product", "cameroon"],
  },
  topics: [
    { key: "mix", name: "The marketing mix", description: "The 4Ps, the 7Ps for services and consistency." },
    { key: "product", name: "Product decisions", description: "Product levels, ranges, packaging, life cycle and new products." },
    { key: "branding", name: "Branding", description: "Brand identity, promise, equity and trust." },
  ],
  modules: [
    {
      id: "mix",
      title: "The Marketing Mix",
      lessons: [
        {
          id: "four-ps",
          title: "The 4Ps",
          minutes: 7,
          blocks: [
            text(`
              ## Four decisions you control

              | P | Questions |
              | --- | --- |
              | **Product** | What exactly do we sell? Quality, features, sizes, packaging, guarantee, service. |
              | **Price** | How much? Discounts, instalments, payment methods (cash, MoMo, Orange Money, bank). |
              | **Place** | Where and how do customers get it? Shops, markets, distributors, delivery, online. |
              | **Promotion** | How do people hear about it and why should they buy? Ads, social media, sales visits, events, word of mouth. |

              ## Consistency

              The 4Ps must tell **one story**. A "premium" skin-care brand sold in torn sachets at the lowest price, next to cheap imports, confuses customers. A "low price for everyone" brand that only sells in a Bonapriso boutique misses its target.

              ## From the customer's side: the 4Cs

              Some marketers look at the same mix from the customer's view: **Customer value** (product), **Cost** (price plus time and effort), **Convenience** (place) and **Communication** (two-way, not only promotion).
            `),
            tip("Write your positioning statement at the top of the page, then check each P against it."),
            check("Which P covers whether a customer can pay with Orange Money in instalments?", ["Product", "Price", "Place", "Promotion"], 1, "Payment terms and methods are part of price."),
            check("Scenario: A new \"premium\" soap brand is priced at 1,500 FCFA, but it is sold in plain plastic bags next to cheap imports at a roadside table. Sales are poor. What is the best fix?", ["Cut the price to 300 FCFA","Make the mix consistent: quality packaging and selected shops that fit a premium price","Advertise more on radio","Change the name"], 1, "The Ps contradict each other; align place and packaging with the premium price."),
          ],
        },
        {
          id: "seven-ps",
          title: "The 7Ps for Services",
          minutes: 7,
          blocks: [
            text(`
              ## Why services need more

              Services (training, salons, transport, banking, health, repairs) are **intangible** (you cannot touch them before buying), **inseparable** (made and consumed at the same time, often with the customer present), **variable** (quality depends on who serves and when) and **perishable** (an empty seat on today's bus to Yaoundé cannot be sold tomorrow).

              ## Three more Ps

              - **People**: everyone the customer meets: the receptionist, the moto driver, the person answering WhatsApp. Train them, because they *are* the service.
              - **Process**: how the service is delivered: booking, waiting time, steps, follow-up. Simple, fast, predictable.
              - **Physical evidence**: what customers can see that proves quality: a clean salon, uniforms, a certificate, a receipt, reviews, a professional WhatsApp Business profile.

              > **Fictional example.** *Bastos Beauty* (Yaoundé) improved bookings by adding a WhatsApp booking menu (process), training staff to greet in French and English (people) and posting before/after photos with clients' permission (physical evidence).
            `),
            tip("Because services are variable, write simple service standards: greeting, reply time, cleanliness, what to say when there is a delay."),
            check("Before-and-after photos and a clean waiting room are examples of which P?", ["Price", "Physical evidence", "Process", "Place"], 1, "They are tangible proof of an intangible service."),
            check("Scenario: A Yaoundé salon gets complaints that results differ depending on who serves the client. What is the best first step?", ["Raise prices","Write service standards and train every stylist on them","Hire more stylists","Delete the complaints"], 1, "Services are variable; standards and training reduce variation."),
          ],
        },
      ],
    },
    {
      id: "product",
      title: "Product Decisions",
      lessons: [
        {
          id: "product-levels",
          title: "Product Levels, Ranges and Packaging",
          minutes: 8,
          blocks: [
            text(`
              ## Three product levels

              1. **Core benefit**: what the customer really buys. A solar lamp's core benefit is light (and safety, study time) after dark.
              2. **Actual product**: features, quality, design, brand name, packaging.
              3. **Augmented product**: extra services: delivery, installation, guarantee, after-sales, credit.

              Competition is often won at the **augmented** level: two phone shops sell the same model, but one installs your apps, transfers your contacts and gives a 3-month guarantee.

              ## Ranges and sizes

              A **product line** is a group of related products; **width** is how many lines you have; **depth** is how many versions in each line. In Cameroon, **small sizes** (sachets, single sticks, small bottles) let low-income or daily-paid customers buy what they can afford today. Many big brands sell their best volumes in the smallest packs.

              ## Packaging and labels

              Packaging protects, informs and sells. Labels should be clear and in the languages your buyers read (French and English for national brands), with the ingredients, quantity, expiry date, producer's contact and instructions. Check the labelling rules that apply to your product category with the competent authority (for example the standards agency ANOR for standards and the Ministry of Commerce for consumer matters).
            `),
            tip("Ask: what would make a customer travel past two competitors to buy from you? It is usually in the augmented product."),
            check("Free installation and a 1-year guarantee on a solar kit are part of which level?", ["Core benefit", "Actual product", "Augmented product", "Price"], 2, "Extra services form the augmented product."),
            check("Scenario: Two shops sell the same 50,000 FCFA phone. You want to win without cutting price. What is the best action?", ["Cut price anyway","Add services at the augmented level: setup, contact transfer, a 3-month guarantee","Remove the box","Sell only at night"], 1, "Competition is often won on the augmented product."),
          ],
        },
        {
          id: "life-cycle-new-products",
          title: "The Product Life Cycle and New Products",
          minutes: 8,
          blocks: [
            text(`
              ## Four stages

              | Stage | Sales | Marketing focus |
              | --- | --- | --- |
              | **Introduction** | low, slow | awareness, trial, educate; few competitors |
              | **Growth** | rising fast | build preference, expand distribution, competitors arrive |
              | **Maturity** | flat, highest | defend share, differentiate, new uses, loyalty, cost control |
              | **Decline** | falling | reduce costs, renew, or withdraw |

              ## Launching a new product

              1. **Idea generation**: from customer complaints, staff, competitors, other countries.
              2. **Screening**: drop ideas that do not fit your customers, skills or money.
              3. **Concept test**: describe it to target customers; do they understand and want it?
              4. **Business analysis**: costs, price, expected sales, profit.
              5. **Development** of a sample or first version.
              6. **Test market**: one neighbourhood or one city first.
              7. **Launch** (commercialisation) with a clear plan.

              Test small before betting big: a test in one Douala neighbourhood costs far less than a failed national launch.
            `),
            tip("A minimum viable product (the simplest version customers will pay for) lets you learn quickly with little money."),
            check("Sales are flat and at their highest, and competitors are many. Which stage is this?", ["Introduction", "Growth", "Maturity", "Decline"], 2, "Maturity: high, flat sales and strong competition."),
            check("Scenario: Your yoghurt brand's sales are flat, many competitors exist, and loyal customers still buy. What is the best focus?", ["Launch awareness campaigns as if it were new","Defend share: differentiate, reward loyalty, find new uses, control costs","Withdraw immediately","Double the price"], 1, "Flat sales with many rivals is maturity."),
          ],
        },
      ],
    },
    {
      id: "branding",
      title: "Building a Brand",
      lessons: [
        {
          id: "brand-identity",
          title: "Brand Identity and Promise",
          minutes: 8,
          blocks: [
            text(`
              ## What a brand is

              A **brand** is a name, sign or design that identifies your offer, **and** the set of expectations people have about it. The logo is the label; the brand is the promise behind it, built by every experience.

              ## Elements of identity

              - **Name**: easy to say in French and English (and local languages), easy to spell on WhatsApp, available as a page name and, if needed, a web domain. Check that it means nothing embarrassing in local languages or Pidgin.
              - **Logo and colours**: simple, readable on a small phone screen and in black and white (photocopied flyers).
              - **Tone of voice**: how you write and speak: friendly, respectful, consistent.
              - **Tagline**: a short phrase that captures the promise.

              ## Brand promise

              One sentence the whole team can repeat and deliver: *"Your parcel in Yaoundé the next day, or your delivery fee back."* Every broken promise costs more trust than any advert can buy back.

              ## Protecting the brand

              In Cameroon, trade marks are registered through the **African Intellectual Property Organization (OAPI)**, whose registration covers its member states. Registering protects your name and logo against copies.
            `),
            tip("Before choosing a name, search it on Facebook, TikTok and WhatsApp Business to see whether someone else already uses it."),
            check("Which is the best description of a brand?", ["Only the logo", "The name and identity plus the expectations customers have about the offer", "The company's bank account", "The product's price"], 1, "A brand is identity plus the promise customers expect."),
            check("Scenario: You picked the brand name \"Kmer Glow\" for a skin cream. Before printing 5,000 labels, what is the best check?", ["None: print now","Search the name on social media and OAPI, and test how it sounds in French, English and local languages","Ask only your best friend","Make the logo bigger"], 1, "Check availability, meaning and protection before spending on print."),
          ],
        },
        {
          id: "brand-trust",
          title: "Brand Equity, Trust and Bilingual Brands",
          minutes: 7,
          blocks: [
            text(`
              ## Brand equity

              **Brand equity** is the extra value a brand name adds: people pay more, try new products from it more easily, and forgive small mistakes. It grows from **awareness** (people know you), **associations** (what they think of you), **perceived quality** and **loyalty**.

              ## Trust in practice

              Trust is the most valuable asset of a young brand. Build it with: a real address and phone number; fast, polite replies; honest photos (no stolen images); clear prices; receipts; delivering what you promised; handling complaints well; customer reviews and testimonials **used with permission**.

              ## Bilingual brands

              For national audiences, keep one identity with **two language versions**: the same logo and colours, captions in French and English, staff who can answer in both. Translate meaning, not word for word, and have a native speaker check every text. Never treat one language as second-class.

              ## Personal brand

              Outreach and sales staff also carry a personal brand: punctual, prepared, honest and respectful. People buy from people they trust.
            `),
            tip("Collect a short testimonial (text or voice note) from every happy customer, and ask clearly whether you may share it."),
            check("Which builds trust for a young brand?", ["Using product photos copied from a foreign website", "Clear prices, a reachable phone number and keeping promises", "Hiding the shop address", "Deleting all negative comments without replying"], 1, "Honesty, reachability and kept promises build trust."),
            check("Scenario: A customer posts that your product photo did not match what she received. Others are watching. What best protects trust?", ["Delete her post","Apologise, offer a fix, and use real photos from now on","Say she is lying","Ignore it"], 1, "Honesty and fixing the cause rebuild trust."),
          ],
        },
      ],
    },
  ],
  questions: [
    ord("mix", "easy", "Put the 4Ps in their usual order.", ["Product", "Price", "Place", "Promotion"], "The usual order is Product, Price, Place, Promotion."),
    mc("mix", "easy", "Which P covers delivery and where customers can buy?", ["Product", "Price", "Place", "Promotion"], 2, "Place is distribution: where and how customers get the product."),
    ms("mix", "medium", "Which are the three extra Ps for services? Select all that apply.", ["People", "Process", "Physical evidence", "Packaging"], [0, 1, 2], "The 7Ps add People, Process and Physical evidence."),
    mc("mix", "medium", "An empty seat on today's bus cannot be sold tomorrow. Which feature of services is this?", ["Intangibility", "Perishability", "Inseparability", "Variability"], 1, "Unused service capacity is lost: perishability."),
    mc("mix", "medium", "Service quality changes depending on which staff member serves you. This is…", ["Variability", "Perishability", "Ownership", "Intangibility"], 0, "Variability is why services need standards and training."),
    tf("mix", "medium", "A premium brand sold at the lowest price in torn packaging is an example of an inconsistent marketing mix.", true, "The Ps contradict the premium position."),
    mc("mix", "medium", "In the 4Cs view, which C corresponds to Place?", ["Cost", "Convenience", "Communication", "Customer value"], 1, "Convenience is the customer's view of place."),
    mc("mix", "hard", "A clinic's booking steps, waiting time and follow-up messages belong to which P?", ["People", "Process", "Physical evidence", "Promotion"], 1, "How the service is delivered is process."),
    mc("product", "easy", "The core benefit of a solar lamp is…", ["Its plastic casing", "Light after dark (and the study time and safety it brings)", "Its brand name", "Its box"], 1, "The core benefit is what the customer really buys."),
    mc("product", "medium", "Why do many brands sell sachets and small packs in Cameroon?", ["They are cheaper to make per gram", "Daily-paid and low-income customers can afford small amounts today", "The law requires it", "Big packs cannot be transported"], 1, "Small sizes match how many customers earn and spend."),
    mc("product", "medium", "The number of versions inside one product line is its…", ["Width", "Depth", "Length of life cycle", "Price range"], 1, "Depth is the number of versions in a line; width is the number of lines."),
    ms("product", "medium", "What should a product label usually show? Select all that apply.", ["Quantity", "Expiry date where relevant", "Producer's contact", "The owner's personal bank PIN"], [0, 1, 2], "Labels inform buyers; never personal secrets."),
    ord("product", "medium", "Put the product life cycle stages in order.", ["Introduction", "Growth", "Maturity", "Decline"], "Products go through introduction, growth, maturity and decline."),
    mc("product", "medium", "In which stage should marketing focus on awareness and getting people to try the product?", ["Introduction", "Maturity", "Decline", "None"], 0, "In introduction few people know the product yet."),
    mc("product", "medium", "Sales are rising fast and new competitors are arriving. Which stage is this?", ["Introduction", "Growth", "Maturity", "Decline"], 1, "Fast growth attracts competitors."),
    ord("product", "hard", "Put these new-product steps in order.", ["Idea generation", "Screening", "Concept test", "Business analysis", "Test market", "Launch"], "Ideas are screened, tested as concepts, analysed, test-marketed, then launched."),
    tf("product", "medium", "Testing a new product in one neighbourhood before a national launch reduces risk.", true, "A small test shows problems while they are cheap to fix."),
    mc("branding", "easy", "Which organisation registers trade marks for Cameroon?", ["OAPI (African Intellectual Property Organization)", "The World Bank", "MTN", "The post office"], 0, "Cameroon is a member of OAPI, which registers trade marks for its member states."),
    mc("branding", "medium", "Brand equity is…", ["The number of logos a company owns", "The extra value a brand name adds, such as willingness to pay more", "The company's office building", "Its advertising budget"], 1, "Equity comes from awareness, associations, perceived quality and loyalty."),
    mc("branding", "medium", "What should you check before choosing a brand name in Cameroon?", ["Only that you like it", "That it is easy to say and spell, has no bad meaning locally, and is not already used", "That it is as long as possible", "That it is only in one language"], 1, "Names must work for your audiences and be available."),
    mc("branding", "medium", "A good logo for Cameroonian audiences should…", ["Only work in full colour on large screens", "Be readable on small phone screens and in black and white", "Contain long sentences", "Change every month"], 1, "Logos are seen on phones and photocopies."),
    tf("branding", "medium", "You may share a customer's testimonial publicly without asking them.", false, "Always ask permission before sharing a testimonial."),
    mc("branding", "medium", "The best way to make a bilingual brand is to…", ["Translate word for word with a free tool and publish", "Keep one identity and write both languages for meaning, checked by native speakers", "Use only French everywhere", "Create two unrelated brands"], 1, "One brand, two well-written language versions."),
    mc("branding", "hard", "A brand promises next-day delivery to Yaoundé but often takes four days. What is the main long-term effect?", ["Higher brand equity", "Lost trust that advertising cannot easily buy back", "Lower costs", "Nothing"], 1, "Broken promises destroy trust and equity."),
    ms("branding", "medium", "Which build brand equity? Select all that apply.", ["Awareness", "Positive associations", "Perceived quality", "Frequent broken promises"], [0, 1, 2], "Broken promises reduce equity."),
    mc("mix", "hard", "Scenario: A driving school's ads are great, but learners wait weeks for a lesson slot and the car is dirty. Which Ps should it fix first?", ["Promotion and price","Process and physical evidence","Only product","Place only"], 1, "Booking delays are process; a dirty car is physical evidence."),
    mc("product", "hard", "Scenario: Low-income customers in Garoua say your 1-litre cooking oil is too expensive to buy at once. What is the best product decision?", ["Stop selling there","Add small sizes they can afford today, with clear labels","Raise the price","Only sell 5-litre cans"], 1, "Small sizes match how many customers earn and spend."),
    mc("product", "medium", "Scenario: You have an idea for a new snack. With a small budget, what is the best next step?", ["A national launch","Make a small batch and test it in one neighbourhood","Build a factory","Skip customer feedback"], 1, "Test small before betting big."),
    mc("branding", "hard", "Scenario: Your brand sells in Douala and Buea. Captions are machine-translated into English and contain errors. English-speaking customers comment that the brand \"doesn't care about them\". What is the best fix?", ["Use only French","Have a native English speaker write or check the English texts","Remove captions","Reply in French"], 1, "Both languages deserve the same quality."),
    mc("branding", "medium", "Scenario: A happy customer sends a voice note praising your service. You want to use it in an advert. What should you do first?", ["Post it immediately","Ask her permission and explain where it will be used","Change her words","Post it with her phone number"], 1, "Testimonials are used only with permission."),
  ],
});
