/**
 * Seed "Building Zebron: From Plan to Platform", a private course for the
 * people who run Zebron: how the platform was planned, why it was built the
 * way it was, what went wrong, what running it takes, and what comes next.
 *
 * PRIVATE: it describes how Zebron works inside, so it is written to one
 * organization (Zebron's own) and never to the public catalog. The script
 * refuses to run without an organization.
 *
 * Facts come from docs/ZEBRON-CONTEXT.md, docs/CAMEROON-PLATFORM-PLAN.md,
 * docs/DATA-TENANCY-PLAN.md, ZEB-PLT-ARC-001 and -002, ZEB-INV-ARC-001,
 * ZEB-PLT-SOP-001, ZEB-OPS-SOP-001 and -002, and the release notes. Numbers
 * are dated 23 December 2026: update them when the course is revised.
 *
 * Usage (from the project root):
 *   node scripts/building-zebron-course/seed-building-zebron-course.mjs --organization=<id>            check only
 *   GCLOUD_PROJECT=<project> node ... --organization=<id> --apply [--overwrite]
 *
 * A new course starts as a draft; publish it in the organization's Courses.
 */
import { check, text, tip } from "../lib/program-helpers.mjs";
import { runCourseSeed } from "../lib/write-zebron-course.mjs";

const organizationId = process.argv.find((item) => item.startsWith("--organization="))?.split("=")[1];
if (!organizationId) {
  console.error("Give the organization that owns this private course: --organization=<organization id>");
  process.exit(1);
}

const COURSE = {
  id: "building-zebron",
  organizationId,
  title: "Building Zebron: From Plan to Platform",
  summary:
    "How Zebron was planned, designed, built, released and is run: the decisions, the reasons behind them, the mistakes, and the work still needed to make it succeed.",
  description:
    "This course is for the people who run Zebron. You do not need to be a programmer.\n\nIt follows the real story of the platform, from choosing the problem to serving customers after launch. Each lesson explains a choice we made, what else we could have done, why we thought our choice was best for our case, and what it cost us. It also covers what went wrong, because that is where most of the learning is.\n\nThe last modules look forward: the effort, content, adoption and money needed for Zebron to succeed.\n\nInternal to Zebron. Please do not share it outside the team.",
  topic: "Business",
  program: "",
  programOrder: null,
  level: "all",
  cover: "navy",
  outcomes: [
    "Explain what Zebron is, who it serves and what it chooses not to do",
    "Describe the main design decisions, the alternatives and the reasons",
    "Follow a change from idea to production, and know how to undo it",
    "Recognize the mistakes we made and the habits that prevent them",
    "Run the platform after launch: onboarding, support, incidents and routine checks",
    "Plan the content, adoption and pricing work that decides whether Zebron succeeds",
    "Judge which future idea deserves to be built next",
  ],
  skills: ["Product planning", "Platform design", "Decision making", "Release management", "Customer onboarding", "Platform operations", "Adoption planning"],
};

const MODULES = [
  {
    id: "m1-plan",
    title: "1. Start with the problem",
    lessons: [
      {
        id: "what-zebron-is",
        title: "What Zebron is, and how to use this course",
        minutes: 6,
        blocks: [
          text(`
            ## Two sides, one platform

            Zebron has two sides.

            - **The public side**, run by Zebron: jobs, courses, resources, the blog, RondConnect and more. Anyone can use it.
            - **The organization side**: businesses and schools apply, Zebron approves them, and each gets its own private space with the applications it needs, such as Zebron POS or Assets & Inventory.

            The public side brings people in. The organization side is meant to bring income. Keep both in mind: many decisions in this course come from balancing them.

            ## How each lesson works

            Most lessons answer four questions:

            1. What did we have to decide?
            2. What were the options?
            3. What did we choose, and why?
            4. What did that choice cost us?

            The fourth question matters. **Every good decision has a price.** If you can't name the price, you haven't understood the decision yet.

            ## Where the facts come from

            The facts come from Zebron's own design documents, release notes and records. Numbers are from 23 December 2026. Where our records do not give a reason, the lesson says so.
          `),
          check(
            "Why does Zebron have both a public side and an organization side?",
            ["The public side is only for testing", "The public side attracts people, and the organization side is meant to bring income", "Organizations are not allowed to see the public side", "They are two separate companies"],
            1,
            "The public side brings people to Zebron. The private spaces and applications for organizations are what customers are meant to pay for.",
          ),
        ],
      },
      {
        id: "choosing-market",
        title: "Choosing a problem and a market",
        minutes: 8,
        blocks: [
          text(`
            ## From "everything for everyone" to a direction

            Zebron grew many features: learning, jobs, community, quizzes. A wide platform is hard to explain and hard to sell. On **5 December 2026** a primary direction was approved: **a business software platform focused on Cameroon.**

            ## Why Cameroon first

            Focus shapes the product, not only its translation. Our standard for Cameroon says:

            | Need | What it means in the product |
            | --- | --- |
            | Language | French by default, English available |
            | Money | FCFA, in whole francs |
            | Payments | MTN Mobile Money and Orange Money |
            | Connection | Must keep working offline where it matters, starting with the till |
            | Price | Affordable plans in FCFA |

            A general product made elsewhere may do some of these. Doing all of them well, together, is our chance to be different.

            ## What the choice cost

            - Some earlier content was written for the United States and had to be separated by country.
            - Data protection law in Cameroon became our responsibility to understand.
            - Mobile Money needs a payment provider, which is still not chosen.

            ## Your turn

            Finish this sentence for one application: "**This helps ___ who struggle with ___, and today they solve it by ___.**" If the last blank is "nothing, they don't mind", it is not a strong problem.
          `),
          tip("Talk to five people who have the problem before you design anything. Ask what they did the last time it happened, not whether they like your idea."),
          check(
            "Which statement best shows that the Cameroon focus changed the product itself?",
            ["The logo was changed", "The home page mentions Cameroon", "The till keeps selling when the internet is down", "The courses are longer"],
            2,
            "Working offline changes how the software is built. That is a product decision, not decoration.",
          ),
        ],
      },
      {
        id: "scope",
        title: "Deciding what not to build",
        minutes: 7,
        blocks: [
          text(`
            ## The rule we wrote down

            The plan says: build on what already exists first, and create **new applications only when customers ask for them**. Human resources, accounting and customer management are listed as "candidates, not commitments".

            ## Write a "not planned" list

            The design of Assets & Inventory has a section called **non-goals**. It says the application will not do accounting, will not pay suppliers and will not order anything by itself unless the owner allows it.

            That list is useful because it:

            - ends long arguments early
            - tells a customer honestly what they are buying
            - protects the parts that matter from being rushed

            ## Being honest with ourselves

            We did not always follow the rule. The help desk was first a non-goal of the inventory design. It was later built, before any customer had asked for it. That was a choice the owner was free to make, but it used time that could have gone to a trial shop.

            This is the most common trap in software: **building feels like progress, even when nobody is waiting for the result.**

            ## Your turn

            List three things people have suggested for Zebron. For each one, write who asked, whether they would pay, and what would be delayed by building it.
          `),
          check(
            "What is the main benefit of a written \"non-goals\" list?",
            ["It makes clear what will not be built, so effort stays on what matters", "It replaces testing", "It is required by law", "It hides missing features from customers"],
            0,
            "Non-goals protect focus and make conversations with customers honest.",
          ),
        ],
      },
    ],
  },
  {
    id: "m2-design",
    title: "2. Design the platform",
    lessons: [
      {
        id: "three-levels",
        title: "One platform, many organizations",
        minutes: 8,
        blocks: [
          text(`
            ## Three levels

            | Level | What it holds |
            | --- | --- |
            | **Platform** | Accounts, organizations, roles, billing, notifications |
            | **Applications** | Courses, POS, Assets & Inventory, and others |
            | **Organizations** | The customers, who switch on the applications they need |

            Think of a market building. The platform is the building: doors, electricity, guards. Applications are the equipment a trader can rent. Organizations are the traders, each with a locked shop.

            ## Why share one building

            The alternative is one separate copy of Zebron per customer. We chose to share because:

            - a fix reaches every customer at once
            - one person needs only one account, even when they work for two organizations
            - a new customer can start without anyone installing anything
            - the running cost is shared

            ## What it costs

            Sharing makes one promise critical: **no organization may ever see another's data.** Every record carries the organization it belongs to, and the database checks that on every request. A mistake here would be the most serious kind of incident we have.

            It also means one bad release can affect everyone, which is why module 5 is about releasing safely.
          `),
          check(
            "What is the most important risk of many customers sharing one platform?",
            ["The colors may not match", "One organization could see another's data if a check is missing", "Customers must use the same password", "Only one customer can sign in at a time"],
            1,
            "Separation between organizations is the promise the whole model depends on.",
          ),
        ],
      },
      {
        id: "technology",
        title: "Choosing the technology",
        minutes: 9,
        blocks: [
          text(`
            ## What we use

            | Part | Choice | In plain words |
            | --- | --- | --- |
            | Website | Angular | The screens people use |
            | Database, sign-in, files | Google Firebase | Services Google runs for us |
            | Server work | Cloud Functions | Small programs that run only when needed |
            | Email | Resend | Sends and receives mail |
            | AI help | Google Gemini | Powers the help assistant |

            ## Why it fits our case

            Our records describe this choice but do not include a formal comparison with other technologies. Looking at it now, these are the reasons it suits a very small team:

            - **No servers to look after.** Google runs, repairs and secures the machines.
            - **Cost follows use.** With few visitors, the bill stays small.
            - **Offline support is built in**, which matters for Cameroon.
            - **Sign-in, files and database work together** from the first day.

            ## What it costs us

            - **We depend on Google.** Moving away would be a large project.
            - **Costs grow with use.** A badly written page that reads too many records costs money every time it opens.
            - **There are hard limits.** The next lesson shows one that changed our design.
            - **No data center in Cameroon.** Google does not offer one, which raises legal questions.

            ## The lesson to keep

            The best technology is not the most powerful one. It is the one your team can run well at two in the morning when something breaks.
          `),
          check(
            "Why does \"no servers to look after\" matter so much for Zebron?",
            ["It makes the website more colorful", "It means there are never any problems", "It removes the need for backups", "A very small team can spend its time on the product instead of on machines"],
            3,
            "Managed services trade some control for time. For a small team, time is the scarcer resource. Backups are still our job.",
          ),
        ],
      },
      {
        id: "where-data-lives",
        title: "Where the data lives: our biggest design decision",
        minutes: 10,
        blocks: [
          text(`
            ## The problem

            The database has a list of rules that decide who may read or change each record. Google limits its size to 256,000 bytes. On 7 December 2026 ours measured **255,601**. Rewriting it more compactly brought it down to 232,669. New business applications could not keep squeezing into the same file.

            ## Three options

            | | A. Same database | B. Own database, same project | C. Own project |
            | --- | --- | --- | --- |
            | One account for everything | Yes | Yes | Extra work |
            | Room for rules | No | Yes | Yes |
            | If something breaks | Everything is close together | Damage stays in one database | Fully separate |
            | Work to run it | Least | A little more | Everything twice |

            ## Our choice

            We chose **B**: each business application gets its own database inside the same project. The first one is in Paris. POS and Assets & Inventory share it, because a sale must lower the stock.

            **Why not A?** There was no room left.

            **Why not C?** It would duplicate billing, security and monitoring for no benefit today. The decision keeps C possible for a large customer who needs it.

            ## The second decision: who gets a private database?

            On 6 December 2026 we chose the **low-cost path**: organizations share an application's database, safely separated. A private database is something a customer can pay for later.

            ## The lesson to keep

            Choose the simplest option that solves today's problem **without closing the door** on tomorrow's.
          `),
          tip("When you compare options, write down the ones you rejected and why. In a year, someone will suggest them again."),
          check(
            "Why was option C, a separate project per application, not chosen?",
            ["Google does not allow it", "It would duplicate operations for no benefit today, and it stays possible later", "It has less room for rules", "It cannot be placed in Paris"],
            1,
            "Option C gives the strongest separation, but at a running cost we did not need yet.",
          ),
        ],
      },
      {
        id: "roles",
        title: "Roles: who may do what",
        minutes: 7,
        blocks: [
          text(`
            ## Five levels in each organization

            **Member → Staff → Manager → Administrator → Owner.** Each level can do everything the one before it can, and more. A cashier is usually Staff. A shop manager is a Manager.

            Zebron's own platform administrators are separate from these.

            ## Why levels instead of a long list of permissions

            We could have let each organization tick dozens of permissions per person. Levels are easier to explain, easier to check and harder to get wrong. A shop owner can understand them in a minute.

            **The cost** is less precision. So in December 2026 we added **application access**: for POS and Assets & Inventory, an administrator chooses the lowest role that can see, open, change and delete. Nothing changes until they change it.

            ## Two rules that never bend

            - **One person, one account.** Sharing an account means nobody knows who made a sale or a mistake.
            - **Give the lowest role that lets someone do their job.** Raising it later is easy. Undoing damage is not.

            ## Your turn

            For a shop with an owner, one manager and three cashiers, write the role of each person and one thing each should not be able to do.
          `),
          check(
            "Three cashiers want to share one account because it is faster. What is the best answer?",
            ["Yes, if they trust each other", "Yes, but change the password every week", "No, because sales and mistakes could no longer be traced to a person", "No, because only owners can sell"],
            2,
            "Separate accounts protect honest staff as much as the shop.",
          ),
        ],
      },
    ],
  },
  {
    id: "m3-build",
    title: "3. Build it",
    lessons: [
      {
        id: "environments",
        title: "Three places: computer, staging, production",
        minutes: 7,
        blocks: [
          text(`
            ## Why we never test on the live site

            | Place | What it is | Data |
            | --- | --- | --- |
            | **Development** | The builder's computer | Depends on what it is connected to |
            | **Staging** | A full copy of Zebron for testing | Invented organizations only |
            | **Production** | zebron.org | Real people |

            Staging shows an amber label, **Staging: test data only**, so nobody confuses the two. Its emails only go to our own team and a short list of approved addresses.

            ## The cost

            Staging must be kept up to date, and it takes patience: every change waits there first.

            ## Its limit

            Staging can't prove everything. The federal jobs import needs a real key that staging does not have. When that import had to be repaired, it was tested with invented listings and then released with the owner's agreement, because the live one was already failing every time.

            ## The lesson to keep

            When something can't be tested safely, **say so before releasing it**, and have a person decide.
          `),
          check(
            "A change cannot be fully tested on staging. What should happen?",
            ["Say clearly what was not tested and let the owner decide", "Release it quietly", "Delete the feature", "Test it with a real customer's data"],
            0,
            "Risk is acceptable when it is known and chosen. Hidden risk is not.",
          ),
        ],
      },
      {
        id: "trust-server",
        title: "Never trust the screen",
        minutes: 7,
        blocks: [
          text(`
            ## Hiding a button is not security

            A person with some technical skill can send requests to Zebron without using our screens. So every important check happens on our side, in two places:

            - **Database rules** decide who may read or change each record.
            - **Server functions** do the sensitive work, such as grading an exam, approving a purchase or deleting data.

            The screen also hides what you can't use, but only to be polite.

            ## A real example

            When we built application access, we tested it with a real cashier account on staging. The till was blocked. We then typed the page's address directly, and that was blocked too. Finally we switched the limit on while the till was open, and it closed by itself within seconds.

            That second test is the important one. Always ask: **what if someone skips the button?**

            ## The cost

            Every rule is written twice, once for the screen and once for the server, and both must agree. This takes longer, and it is worth it.
          `),
          check(
            "A manager cannot see the Delete button. What else must be true for this to be secure?",
            ["The button must be gray", "The manager must promise not to delete", "The page must be in French", "The server must also refuse the deletion"],
            3,
            "The screen is a convenience. The server is the lock.",
          ),
        ],
      },
      {
        id: "cameroon-design",
        title: "Designing for real conditions",
        minutes: 7,
        blocks: [
          text(`
            ## Start from the hardest day

            It is Saturday, the shop is full, the power has just come back and the internet has not. If the till works then, it works always.

            Designing for that day led to these choices:

            - **Phone first.** Pages are made for small screens, then widened.
            - **Offline where money moves.** Sales are saved on the device and sent later.
            - **Two languages everywhere.** French and English are written together, not added at the end.
            - **Light pages.** Each extra megabyte costs the visitor money.

            ## Where we fall short

            In December 2026 the home page scored about **40 out of 100** in a simulated test on a slow phone. We improved several things afterwards, but it has not been measured again since. This is an open job, not a success story.

            Some dates also still appear in English style on French pages.

            ## The lesson to keep

            Test with the phone your customer owns, not the one you own.
          `),
          check(
            "Which test best matches how our customers live?",
            ["A new computer on office internet", "An ordinary phone on a weak mobile connection", "A large television", "A printed picture of the page"],
            1,
            "If it is comfortable on an ordinary phone with a weak connection, it will be comfortable elsewhere.",
          ),
        ],
      },
      {
        id: "working-with-ai",
        title: "How a small team built so much",
        minutes: 8,
        blocks: [
          text(`
            ## The numbers

            Between 18 August and 23 December 2026, the project's history records **more than 860 saved changes**. From 5 to 23 December alone, about **100 releases** reached zebron.org.

            Much of this was written with an AI assistant, Claude, directed by the owner. The person decides what to build, approves designs, tests as a user and carries the responsibility. The assistant drafts, writes code, tests and documents.

            ## The habits that make it work

            1. **Write the design first.** Large features begin with a document the owner approves.
            2. **Every change updates its articles and training.** Nothing is finished until people can learn it.
            3. **Automated tests.** Nearly a thousand small checks run before a release.
            4. **Record decisions.** The next person, or the next AI session, starts with no memory. Documents are the memory.

            ## The risks

            - **Speed hides gaps.** Features arrived faster than people could try them. Several have passed automated tests but have never been used by a real manager or cashier.
            - **Confident mistakes.** An assistant can be wrong and sound sure. Ask for proof: what was tested, and what was not?
            - **One person knows everything.** If the owner is away, who decides? This course is part of the answer.
          `),
          check(
            "What is the biggest danger of building very quickly?",
            ["Features pile up faster than real people test and adopt them", "The computer becomes slow", "There are too many documents", "Customers dislike new things"],
            0,
            "Speed is only useful when testing and adoption keep up with it.",
          ),
        ],
      },
    ],
  },
  {
    id: "m4-cases",
    title: "4. Three stories from the build",
    lessons: [
      {
        id: "case-pos",
        title: "Zebron POS: selling without internet",
        minutes: 8,
        blocks: [
          text(`
            ## The question

            What should happen when a cashier sells something and the internet is down?

            ## The options

            1. **Refuse the sale.** Safe for the records, terrible for the shop.
            2. **Write it on paper** and type it in later. It works until someone forgets.
            3. **Save it on the device** and send it when the connection returns.

            We chose the third. Each sale is kept on the device and sent later, and it is built so that sending it twice still **counts it only once**.

            ## Why the till has its own address

            The till is a separate website from zebron.org. Browsers keep each site's saved data apart, so signing out of zebron.org can never erase sales that have not been sent yet.

            ## The price

            - A device that is lost before it reconnects takes its unsent sales with it.
            - A cashier needs the internet to sign in.
            - Stock can be briefly out of date between two tills.

            ## Why it is not on sale yet

            On 23 December 2026 the software works, but a lawyer's opinion on data protection, an accountant's check of tax and receipts, and a supervised trial day are still missing. **Working software is not the same as a product you can responsibly sell.**
          `),
          check(
            "Why must a sale that is sent twice be counted only once?",
            ["To make the receipt shorter", "To save paper", "Because a weak connection can cause the same sale to be sent again", "Because cashiers may only sell one item"],
            2,
            "On weak connections the device may not know the first attempt arrived, so it tries again. Counting twice would corrupt money and stock.",
          ),
        ],
      },
      {
        id: "case-inventory",
        title: "Assets & Inventory: a history, not a number",
        minutes: 8,
        blocks: [
          text(`
            ## The question

            If the screen says 40 bags of rice and the shelf holds 37, what happened?

            ## The easy way and our way

            The easy way is one number that anyone can edit. It is quick to build, and it can never answer the question.

            We store **movements** instead: received 50, sold 10, damaged 3. The quantity is the result. Nobody types over it. To correct it, you record a movement with a reason, and your name stays on it.

            It is the same idea as a bank statement. You trust the balance because you can read the lines.

            ## People approve, the machine prepares

            The system can notice low stock and **draft** a request. It does not buy. By default, purchases are approved by a manager up to 100,000 FCFA, by an administrator up to 1,000,000, and need a second approval above that. Nobody approves their own purchase request, not even an owner.

            ## Built in steps

            The design was split into phases: equipment, then stock, then problem reports, buying, reminders and a help desk. Each was tested and released before the next. A mistake in one step stays small.

            ## What we have not proven

            The phases were released within days of each other. Two-person approval has not yet been tried on screen by two real people. That is the next job, before building more.
          `),
          check(
            "Stock shows 40 but you count 37. What should you do in Zebron?",
            ["Type 37 over the 40", "Wait until next month", "Delete the product and add it again", "Record the difference as a movement with a reason"],
            3,
            "The correction becomes part of the history, so the question \"what happened?\" can still be answered.",
          ),
        ],
      },
      {
        id: "case-mistakes",
        title: "What went wrong, and what we learned",
        minutes: 10,
        blocks: [
          text(`
            ## 1. The import that stopped for a month

            Federal job listings stopped updating on 21 November 2026. The import ran out of memory every time it ran. It was repaired on 23 December.

            **Lesson:** a background task can fail in silence. Someone, or something, must check that it **succeeded**, not only that it was scheduled.

            ## 2. The backups that were not complete

            Weekly backups since 30 November had finished with problems, because a permission was missing. The first complete one was made by hand on 22 December.

            **Lesson:** a backup you have not checked is a hope, not a backup.

            ## 3. The protection that existed only on paper

            Our incident guide said the main database could be restored to any minute of the last 7 days. When we looked, that protection had never been switched on. It was turned on the same day.

            **Lesson:** documents describe what someone intended. Check the real system.

            ## 4. The duplicate companies

            Posting a job without a company number created a new employer each time. MTN Cameroon ended up with five records.

            **Lesson:** people leave optional boxes empty. Design for that.

            ## 5. Test data on the live site

            Test organizations collected on production until nobody was sure which were real. They were removed after a backup and an approved list.

            **Lesson:** test on staging, and write down any exception.

            ## The pattern

            None of these was a difficult technical problem. In each case, **nobody was looking.** That is why module 6 is about routine.
          `),
          check(
            "What do most of these incidents have in common?",
            ["Attackers caused them", "They went unnoticed because nobody was regularly checking", "They needed expensive tools to fix", "Customers caused them on purpose"],
            1,
            "Regular, simple checks would have found most of them within days.",
          ),
        ],
      },
    ],
  },
  {
    id: "m5-launch",
    title: "5. Launch safely",
    lessons: [
      {
        id: "release",
        title: "From idea to live, and back again",
        minutes: 7,
        blocks: [
          text(`
            ## The path of every change

            1. Build the change and update its articles, training and manuals.
            2. Run the automated tests.
            3. Put it on **staging** and try it as the people it affects.
            4. Release to **production** when it passes.
            5. Check the live site and its error log.
            6. Write a release note: what changed, what was tested, how to undo it.
            7. Import the new knowledge articles.

            The owner has given standing approval: what passes staging may go live. What fails, or could not be tested, is held and explained.

            ## Always know the way back

            Every version of the website is kept, so a broken release can be replaced by the previous one without rebuilding. **Before releasing, know how you will undo it.**

            Data is different. An old version of the website comes back in minutes, but deleted data does not. That is why deleting always needs a fresh backup and an exact, approved list.

            ## Small beats big

            Ten small releases are safer than one large one. When something breaks, there is only one place to look.
          `),
          check(
            "Which action needs the most care because it is hardest to undo?",
            ["Changing a color", "Releasing a new page", "Permanently deleting customer data", "Correcting a spelling mistake"],
            2,
            "Website versions can be swapped back. Deleted data can only come from a backup.",
          ),
        ],
      },
      {
        id: "security-backups",
        title: "Protecting the platform and its data",
        minutes: 7,
        blocks: [
          text(`
            ## Four layers

            | Layer | What it protects against |
            | --- | --- |
            | Roles and rules | The wrong person seeing or changing data |
            | Two-step sign-in for the team (check that everyone has it on) | A stolen password |
            | Backups and 7-day recovery | Mistakes and damage |
            | Audit log | Not knowing who did what |

            ## Our backups today

            - The **main database** is saved in full every Monday, and can be recovered to any minute of the last 7 days.
            - The **shop and equipment database** is saved every Sunday, and has the same 7-day recovery.
            - Both are protected against being deleted by mistake.

            ## The question that matters

            Not "do we have backups?" but **"when did we last restore one?"** We have not yet written down a full practice restore. Doing one on a test copy, and timing it, should come before the first paying customer.

            ## Secrets

            Passwords and keys never go in code, documents, chats or courses. The owner sets them in a protected place, and the team refers to them only by name.
          `),
          check(
            "What is the best proof that backups work?",
            ["The backup page is green", "The bill includes storage", "Nobody has complained", "A practice restore that succeeded"],
            3,
            "Only restoring proves that a backup can be used.",
          ),
        ],
      },
      {
        id: "law-terms",
        title: "Law, privacy and terms",
        minutes: 7,
        blocks: [
          text(`
            ## Two kinds of data

            - **The organization's data**: its sales, customers and staff. The organization decides what happens to it. Zebron looks after it on its behalf.
            - **Zebron's own data**: accounts, community posts, jobs. Zebron decides, and carries the responsibility.

            Knowing which is which tells you who must answer when a person asks to see or delete their information.

            ## Open legal work

            On 23 December 2026 these were not finished:

            - A Cameroonian lawyer's opinion on **Law No. 2024/017** on personal data, including storing data outside the country. Our databases are in the United States and Paris.
            - Terms that cover payment, refunds, liability and the customer's own data.
            - A privacy policy that covers staff, sales and equipment records, and how long they are kept.
            - An accountant's check of tax and receipts in the till.

            ## Why it can't wait

            It is tempting to sign customers first and tidy up later. But the first customer's data is real from the first minute. Doing the legal work once, before launch, costs far less than repairing trust afterwards.

            This lesson is not legal advice. It tells you which questions to ask a professional.
          `),
          check(
            "A shop uses Zebron POS. Who decides what happens to the shop's customer list?",
            ["The shop, while Zebron looks after it on the shop's behalf", "Zebron alone", "Google", "The cashier who typed it"],
            0,
            "The organization is responsible for its own data. Zebron handles it on the organization's instructions.",
          ),
        ],
      },
    ],
  },
  {
    id: "m6-service",
    title: "6. After launch: the service",
    lessons: [
      {
        id: "onboarding",
        title: "Welcoming a new organization",
        minutes: 7,
        blocks: [
          text(`
            ## Software is only half the product

            Customers do not pay for features. They pay for a problem that goes away. What happens in the **first two weeks** often decides whether that happens.

            ## The path

            1. The organization applies on Zebron.
            2. A platform administrator reviews it: is it real, and is the right person applying?
            3. It is approved, or refused with a clear reason.
            4. Zebron creates its space and switches on its applications.
            5. The owner completes the profile and invites the team.
            6. About a week later, **Zebron checks on them**.

            Step 6 is the easiest to skip and one of the most valuable.

            ## What good onboarding looks like

            - **One goal for week one**, for example "register your ten most valuable items".
            - **Their real data**, not examples.
            - **One trained person on their side** who can help the others.
            - **A visit or a call**, not only an email.

            ## Your turn

            Write the week-one goal for a school, a clinic and a shop. Each should be one sentence, and finished in a single afternoon.
          `),
          check(
            "Which week-one goal is best for a small clinic using Assets & Inventory?",
            ["Learn every feature", "Register the clinic's ten most valuable items and who holds them", "Read all the manuals", "Configure every approval rule"],
            1,
            "A small, real result builds the habit. Everything else can follow.",
          ),
        ],
      },
      {
        id: "support",
        title: "Support and incidents",
        minutes: 8,
        blocks: [
          text(`
            ## Three lines of help

            1. **Help people find by themselves**: articles, training and the help assistant.
            2. **A support ticket** answered by a person.
            3. **An incident**, when many people are affected.

            Every repeated question is a sign: improve the article, or better, improve the screen.

            ## How serious is it?

            | Level | Meaning | Respond |
            | --- | --- | --- |
            | **SEV-1** | Down, data exposed or lost, or money at risk | At once, any time |
            | **SEV-2** | Something important is broken for many, with no way around it | Within 2 hours |
            | **SEV-3** | Worse than usual, but there is a way around it | Next working day |

            One person's problem is normally a ticket, not an incident.

            ## Speaking to customers during a problem

            - Say what is affected and what still works.
            - Say when you will write again, and then do it, even without news.
            - Do not guess the cause.
            - Afterwards, explain what you changed so it does not return.

            ## An honest gap

            "At once, any time" is a promise. Today very few people can keep it. Before selling to a shop that opens on Sundays, decide **who answers on Sundays**.
          `),
          check(
            "One organization can see another organization's customers. Which level is it?",
            ["SEV-3", "SEV-2", "SEV-1", "A normal ticket"],
            2,
            "Exposed data is always the highest level, even if only one person noticed.",
          ),
        ],
      },
      {
        id: "routine",
        title: "The routine that prevents trouble",
        minutes: 7,
        blocks: [
          text(`
            ## A suggested routine

            Module 4 showed that most of our incidents went unnoticed. This routine is a recommendation built from them. Adjust it as you learn.

            **Every working day, about 10 minutes**
            - Open Control Center and look at what needs attention.
            - Read new support tickets and applications.

            **Every Monday, about 30 minutes**
            - Check that the weekly backup says **Healthy**.
            - Check that the federal jobs were updated in the last day.
            - Look at usage and cost.
            - Contact one organization and ask how it is going.

            **Every month, about 2 hours**
            - Remove access for people who left.
            - Read reviews and feedback, and pick one thing to improve.
            - Update articles that people found unclear.
            - Test the home page speed on a slow phone.

            **Every three months**
            - Practise restoring a backup on a test copy.
            - Review prices, costs and the roadmap.

            ## Give each line a name

            A task that belongs to everybody is done by nobody. Write **one name** beside each line, and one replacement.
          `),
          check(
            "What makes a routine check most likely to really happen?",
            ["Writing it in capital letters", "Asking everyone to do it", "Doing it only after an incident", "Giving it one named person and a replacement"],
            3,
            "Clear ownership is what turns a list into a habit.",
          ),
        ],
      },
    ],
  },
  {
    id: "m7-succeed",
    title: "7. Make it succeed",
    lessons: [
      {
        id: "effort",
        title: "The real effort ahead",
        minutes: 8,
        blocks: [
          text(`
            ## Where we stand

            On 23 December 2026 Zebron had **13 user accounts and no paying customer organization**. It also had 130 public courses, over 1,800 open jobs and several working applications.

            Read those two sentences together. **Building is no longer the main problem. Being used is.**

            ## Change where the time goes

            Until now, nearly all effort went into building. For the coming months, a healthier split would be something like this. It is a starting suggestion, not a measured rule:

            | Work | Share of time |
            | --- | --- |
            | Talking to customers, selling, visiting | 40% |
            | Helping the first customers succeed | 25% |
            | Content and communication | 15% |
            | Fixing and improving what exists | 15% |
            | New features | 5% |

            ## Roles to cover

            One person can hold several roles at the beginning, but every role needs a name:

            - **Decides** direction and priorities
            - **Sells** and visits customers
            - **Supports** and trains them
            - **Creates** content
            - **Maintains** the platform

            ## The uncomfortable part

            Building is comfortable, because the computer answers at once. Selling is slow and people say no. When you feel like adding a feature, ask: **am I avoiding a phone call?**
          `),
          check(
            "Based on the numbers above, what is Zebron's main challenge now?",
            ["Getting real organizations to use it regularly", "Not enough features", "Not enough courses", "The design of the logo"],
            0,
            "There is plenty to offer. Regular use by real customers is what is missing.",
          ),
        ],
      },
      {
        id: "content",
        title: "Content that brings people in",
        minutes: 7,
        blocks: [
          text(`
            ## What content is for

            Good content does one of three jobs:

            1. **Attract**: a person finds a job, a course or an answer on Zebron.
            2. **Convince**: a business owner sees that we understand their problem.
            3. **Teach**: a customer learns to use what they have.

            If a piece does none of these, do not make it.

            ## Fresh beats many

            Our federal jobs were out of date for a month. A visitor who finds old listings does not return. **It is better to keep ten things current than to publish a hundred and forget them.**

            ## A simple weekly plan

            - One useful article or video for business owners, in French, about a real problem: counting stock, preventing theft, keeping receipts.
            - One success or lesson from a real organization, with its permission.
            - One check of older content: correct it or remove it.

            ## From this course to a documentary

            This course can become a video series. Each module is one episode, and module 4 would make a good first one: people enjoy honest stories about what went wrong.

            Before filming, make a **public version**. Remove internal details about security, limits, customers and open weaknesses.
          `),
          tip("Record short videos on a phone in a real shop. A real counter with real noise convinces more than a perfect studio."),
          check(
            "What must happen before this course becomes a public video?",
            ["It must be translated into five languages", "Internal details about security, customers and weaknesses must be removed", "It must be made longer", "Nothing, it can be filmed as it is"],
            1,
            "This version is written for the team. A public one needs its own script.",
          ),
        ],
      },
      {
        id: "adoption",
        title: "Adoption: the first ten customers",
        minutes: 9,
        blocks: [
          text(`
            ## Start very small

            Begin with **two or three organizations you know personally**. You need customers who will tell you the truth and forgive a mistake.

            ## Step by step

            1. **List** five organizations where you know the person who decides.
            2. **Visit** and ask about their problems. Do not open the laptop yet.
            3. **Show one thing** that answers their biggest problem.
            4. **Agree** on a free trial of about 30 days, its end date and the price afterwards.
            5. **Set it up together**, with their real data.
            6. **Visit every week.** Watch them use it, and stay quiet.
            7. **Ask them to pay** at the end.

            Step 7 is the real test. Compliments are free.

            ## Numbers to watch

            | Number | Why it matters |
            | --- | --- |
            | Organizations active this week | Shows habit |
            | Days from sign-up to first real use | Shows how hard the start is |
            | Questions per organization | Shows what is unclear |
            | Trials that become paid | Shows real value |

            Avoid counting only sign-ups. An account that is never used again is not a success.

            ## The first target

            **One organization using Zebron every week without being reminded.** Then three. Then ten.

            ## Your turn

            Write the names of your five organizations, the person who decides, and the date you will call.
          `),
          check(
            "Which sign best shows that Zebron is valuable to an organization?",
            ["They said the demonstration was beautiful", "They created an account", "They followed our page", "They use it every week without reminders and agree to pay"],
            3,
            "Habit and payment are the strongest evidence. Everything else is encouragement.",
          ),
        ],
      },
      {
        id: "money",
        title: "Costs and prices",
        minutes: 8,
        blocks: [
          text(`
            ## What Zebron costs to run

            - **Google services**: grow with use, so they start small.
            - **Email, AI and other services**: also mostly by use.
            - **Professionals**: a lawyer and an accountant, before launch and from time to time.
            - **People's time**: by far the largest cost, and the one most often forgotten.

            Look up the current figures in the billing pages. Do not rely on numbers in a course.

            ## Where income can come from

            Paid applications for organizations are the main plan. Online subscription payment **is not built yet**, and Stripe is used only for donations. For the first customers, a written price and an ordinary invoice are enough.

            ## Setting the first price

            Do not start from our costs. Start from **what the problem costs the customer**. If a shop loses 30,000 FCFA a month through bad stock counts, a price well below that is easy to defend.

            1. Ask what the problem costs them today.
            2. Choose a simple monthly price in FCFA.
            3. Say it aloud to three owners and watch their reaction.
            4. Adjust it, then write it down.

            ## Free is dangerous

            Free forever teaches people that the work has no value. A free **trial with an end date** is different: it lowers the risk and keeps the value.
          `),
          check(
            "What is the best starting point for a first price?",
            ["The price of the most expensive competitor", "Whatever covers this month's bill", "What the problem costs the customer today", "Zero, for as long as possible"],
            2,
            "Customers compare the price with their problem, not with our expenses.",
          ),
        ],
      },
    ],
  },
  {
    id: "m8-future",
    title: "8. What comes next",
    lessons: [
      {
        id: "roadmap",
        title: "Choosing what to build next",
        minutes: 8,
        blocks: [
          text(`
            ## Ideas already on the table

            - Access control for Knowledge Center, Blog, Learning and Community
            - Employee payments
            - Mobile Money and subscriptions
            - A stronger Appointments application
            - Text messages (SMS)
            - Separate databases for the largest parts of the platform

            They are possibilities, not promises. Never sell a customer something from this list.

            ## Four questions

            Give each idea 0, 1 or 2 points per question:

            1. **Has a real customer asked for it?**
            2. **Would they pay, or leave without it?**
            3. **Does it help customers we already have?**
            4. **Can we build and support it with the people we have?**

            Six or more: plan it. Three to five: wait. Less than three: say no kindly.

            ## Try it

            | Idea | Asked | Pay | Helps now | Can do | Total |
            | --- | --- | --- | --- | --- | --- |
            | Example: a loyalty card for shops | 0 | 1 | 0 | 1 | 2 |

            With a score of 2, the answer today is no. If three shops ask for it next month, score it again.

            ## Some work skips the queue

            Security, legal duties, backups and anything that loses data are not ideas. They are the floor we stand on.
          `),
          check(
            "An idea scores 2 out of 8. What should you do?",
            ["Say no kindly for now, and score it again if customers ask", "Build it this weekend", "Promise it to a customer", "Delete it from every document"],
            0,
            "A low score today can change when real demand appears.",
          ),
        ],
      },
      {
        id: "capstone",
        title: "Final project: your 90-day plan",
        minutes: 25,
        blocks: [
          text(`
            ## Your task

            Write a plan of **one or two pages** for Zebron's next 90 days. Then present it to a colleague in ten minutes.

            ## What to include

            1. **The customer.** Which kind of organization, and which problem?
            2. **The offer.** Which one application, at what price, after what trial?
            3. **Five names** to contact, with dates.
            4. **The gaps** to close first: legal, tax, support, testing.
            5. **The weekly routine**, with one name per line.
            6. **One number** you will report every Friday.
            7. **Three things you will not do** in these 90 days.
            8. **The sign that you are wrong**: what would make you change the plan?

            ## Check your plan

            | Question | Good sign |
            | --- | --- |
            | Is it focused? | One application, one kind of customer |
            | Is it real? | Names and dates, not "soon" |
            | Is it honest? | It lists gaps and risks |
            | Is it measurable? | One clear number |
            | Is it affordable? | It fits the people and money we have |

            ## What to remember from this course

            - Every decision has a price. Name it.
            - Choose the simplest thing that keeps the door open.
            - Check the real system, not the document.
            - Say what was not tested.
            - Software succeeds when someone uses it next week without being asked.
          `),
          check(
            "Which 90-day target is the most useful?",
            ["Become the best platform in Africa", "Three schools use Assets & Inventory every week, and one pays, by 31 March", "Add as many features as possible", "Improve everything"],
            1,
            "It names the customer, the product, the behavior, the payment and the date.",
          ),
        ],
      },
    ],
  },
];

await runCourseSeed({ course: COURSE, modules: MODULES, script: "scripts/building-zebron-course/seed-building-zebron-course.mjs" });
