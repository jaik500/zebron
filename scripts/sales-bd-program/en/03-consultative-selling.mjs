import { check, forLanguage, mc, ms, num, ord, text, tip } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("en");

export default {
  order: 3,
  id: "sales-bd-consultative-selling",
  title: "Consultative Selling: Questions, Listening and Proposals",
  summary: "Course 3 of 7 in the Zebron Sales and Business Development Program. Sell by solving problems: ask the right questions, listen, build value in FCFA, write clear quotes and proposals and pitch with confidence.",
  description:
    "Consultative (solution) selling means understanding the customer's problem so well that your proposal is the obvious answer. This course covers the questions to ask, active listening, showing value in money terms, writing a quote (devis) or proposal that gets accepted, and pitching to a trader, a director or a panel, in French or English.\n\nEach module ends with a real-problem exercise. Businesses and people in the examples are fictional.",
  level: "intermediate",
  cover: "sunrise",
  outcomes: [
    "Explain the difference between product pushing and consultative selling",
    "Ask situation, problem, impact and value questions",
    "Listen actively and confirm understanding",
    "Show value in FCFA: savings, extra income, reduced risk",
    "Write a clear quote or proposal and deliver a short, convincing pitch",
  ],
  skills: ["Consultative selling", "Questioning", "Active listening", "Value selling", "Proposals and pitching"],
  quiz: {
    name: "Sales and BD 3: Consultative Selling",
    slug: "sales-bd-consultative-selling",
    description: "Solution selling, questioning, listening, value in FCFA, quotes, proposals and pitches.",
    tags: ["sales", "consultative selling", "questioning", "proposals", "Cameroon"],
  },
  topics: [
    { key: "consultative", name: "Consultative selling and questions", description: "Solving problems, question types, situation-problem-impact-value." },
    { key: "listening", name: "Listening and value", description: "Active listening, confirming needs, showing value in money terms." },
    { key: "proposals", name: "Proposals and pitching", description: "Quotes (devis), proposals, presentations and pitches." },
  ],
  modules: [
    {
      id: "consultative",
      title: "Consultative Selling",
      lessons: [
        {
          id: "solving-problems",
          title: "From Pushing Products to Solving Problems",
          minutes: 7,
          blocks: [
            text(`
              ## Two kinds of seller

              The **product pusher** talks about the product, its features and its price, and hopes something sticks. The **consultative seller** asks about the customer's situation and problem first, then recommends what fits, even if it is a smaller sale or another product.

              Consultative selling wins because buyers trust advisers more than pushers, it leads to the right product (fewer complaints and returns), and it builds long relationships and referrals.

              ## Features, advantages, benefits

              - **Feature:** what the product *is* ("this freezer uses 30% less electricity").
              - **Advantage:** what it *does* ("it costs less to run").
              - **Benefit:** what it *means for this customer* ("your monthly electricity bill drops by about 9,000 FCFA, and the freezer pays for the difference in price within a year").

              Customers buy benefits. You can only state a benefit once you know the customer's situation.
            `),
            tip("If you cannot finish the sentence \"for you, this means…\", you do not know the customer well enough yet."),
            check("\"This freezer keeps food frozen for 30 hours during a power cut, so you lose less stock\" is mainly a…", ["Feature only", "Benefit tied to the customer's problem", "Price objection", "Closing question"], 1, "It links what the product does to the customer's problem: losing stock during power cuts."),
          ],
        },
        {
          id: "asking-questions",
          title: "Asking the Right Questions",
          minutes: 8,
          blocks: [
            text(`
              ## Open and closed questions

              **Open** questions start with what, how, why, tell me: they get the customer talking ("How do you manage deliveries today?"). **Closed** questions get yes/no or a fact: use them to confirm ("So you need delivery before 8 a.m.?").

              ## A simple sequence

              1. **Situation:** the facts. "How many shops do you supply? How do customers pay you?"
              2. **Problem:** what is not working. "What happens when your supplier is late?"
              3. **Impact:** what the problem costs. "How many sales do you lose on those days? What does that cost in a month?"
              4. **Value:** what solving it would be worth. "If deliveries were always on time, what would that change for you?"

              Impact and value questions let **the customer** state the cost of the problem and the worth of the solution. A customer who says "I lose about 150,000 FCFA a month" has given you the reason to buy.

              ## Good habits

              Prepare your questions, ask one at a time, do not interrupt, note the answers and never ask what you could have found out before the meeting.
            `),
            tip("Aim for the customer to talk about 70% of the time in a discovery meeting."),
            scenarioCheck("You sell accounting software. In the first two minutes with the owner of a hardware store in Mvog-Mbi, he says: \"My cashiers make mistakes and I never know my real stock.\"", "What is your best next move?", ["Start the full product demonstration", "Ask how the mistakes and stock problems affect him and what they cost him each month", "Give the price at once", "Tell him competitors' software is bad"], 1, "Explore impact first: once he states the cost, your solution has a clear value."),
            exercise({
              title: "Write my discovery questions",
              situation: "You have a meeting next week with a prospect who could become one of your biggest customers.",
              diagnose: ["Write what you already know about the prospect (do your homework: their business, size, customers).", "List what you do not know and need to know."],
              plan: ["Write two situation, two problem, two impact and one value question, in the language of the meeting.", "Decide which closed questions will confirm the key facts."],
              act: ["Use them in the meeting; take notes.", "Within 24 hours, send a short summary of what you understood."],
              measure: ["Did the prospect state a cost of the problem in FCFA?", "Did you get a clear next step? Note one question that worked and one that did not."],
            }),
          ],
        },
      ],
    },
    {
      id: "listening-value",
      title: "Listening and Value",
      lessons: [
        {
          id: "active-listening",
          title: "Active Listening",
          minutes: 7,
          blocks: [
            text(`
              ## What active listening is

              Active listening means **showing and proving that you understood**. It builds trust and avoids proposing the wrong thing.

              - **Attend:** phone away, eye contact suitable to the person, nod, short sounds ("hmm", "I see").
              - **Encourage:** "Tell me more about that." "And then?"
              - **Paraphrase:** "If I understand well, your trucks wait two days at the port and your customers in Garoua complain."
              - **Summarise and confirm:** "So there are three issues: delays, damaged goods and late payments. Which matters most?"
              - **Note emotions:** frustration, worry, pride. "That must be stressful at month-end."

              ## Respect and culture

              Use titles (*Monsieur le Directeur*, *Madame*, *Chief*), follow local greeting customs, let senior people speak first, and accept that some customers take time to build a relationship before talking business. In bilingual meetings, check which language each person prefers and summarise key points in both if needed.
            `),
            tip("Before you present anything, summarise the customer's problem and ask \"Did I understand correctly?\""),
            scenarioCheck("During a meeting with an English-speaking director in Buea and his French-speaking finance manager, you notice the finance manager stops following the discussion.", "What should you do?", ["Continue in English to finish faster", "Summarise the key points in French for the finance manager and check which language each prefers", "Ask the finance manager to leave", "Switch fully to French and ignore the director"], 1, "Make sure every decision-maker understands; summarising in both languages respects both."),
          ],
        },
        {
          id: "showing-value",
          title: "Showing Value in FCFA",
          minutes: 8,
          blocks: [
            text(`
              ## Value, not price

              Customers compare **value** (what they gain) with **price** (what they pay). Help them see value in money and in their own words:

              - **Savings:** less fuel, less electricity, fewer breakdowns, less waste.
              - **More income:** more customers served, longer opening hours, higher prices they can charge.
              - **Lower risk:** fewer losses, theft, counterfeits, fines, unhappy customers.
              - **Time:** hours saved for the owner or staff.

              ## A simple calculation

              A generator dealer: *"Your shop closes about 6 hours a week because of power cuts. You told me you sell about 8,000 FCFA an hour in the evening. That is about 48,000 FCFA of sales a week, almost 200,000 FCFA a month. This generator costs 450,000 FCFA plus fuel. If you keep even half those sales, it pays for itself within a few months."*

              Use the customer's own numbers, be conservative, and never invent figures. If you cannot prove a saving, do not promise it.

              ## Return on investment

              **Payback time** = cost ÷ monthly gain. A machine that costs 600,000 FCFA and saves 100,000 FCFA a month pays back in 6 months.
            `),
            tip("Write the value calculation on paper with the customer. Numbers they help produce are numbers they believe."),
            check("A machine costs 900,000 FCFA and saves 150,000 FCFA a month. What is the payback time?", ["3 months", "6 months", "9 months", "15 months"], 1, "900,000 ÷ 150,000 = 6 months."),
            scenarioCheck("A customer says your solar kit at 350,000 FCFA is too expensive. He spends about 35,000 FCFA a month on fuel for his small generator, which the kit would replace.", "What is the best answer?", ["Drop the price to 200,000 FCFA", "Show him with his own figures that the kit pays for itself in about 10 months and then saves him money every month", "Tell him the price is fixed and leave", "Promise it will last 50 years"], 1, "Value based on his own fuel spend (350,000 ÷ 35,000 = 10 months) answers the price concern without cutting margin or overpromising."),
            exercise({
              title: "Put a value on my offer",
              situation: "Customers say your product is too expensive compared with cheaper options.",
              diagnose: ["List the savings, extra income, lower risks and time your product gives a typical customer.", "Find real numbers: ask three customers what they spent or lost before."],
              plan: ["Write a one-page value calculation in FCFA, with payback time.", "Prepare it in French and English."],
              act: ["Use it with the next five prospects who say \"too expensive\"."],
              measure: ["How many bought? At what discount, if any?", "Which numbers convinced them most?"],
            }),
          ],
        },
      ],
    },
    {
      id: "proposals-pitching",
      title: "Proposals and Pitching",
      lessons: [
        {
          id: "quotes-proposals",
          title: "Quotes (Devis) and Proposals",
          minutes: 8,
          blocks: [
            text(`
              ## A clear quote

              A quote (*devis*, *facture proforma*) should show:

              - Your company's name, contacts and, for formal customers, your registration and tax identification details.
              - The customer's name, the date and a reference number.
              - Each item: description, quantity, unit price, total.
              - Taxes where they apply, delivery costs, the **total in FCFA**.
              - **Terms:** validity (for example 15 or 30 days), delivery time and place, payment terms (deposit, balance, mobile money or transfer details), warranty.
              - Signature or stamp where the customer expects it.

              Check every number twice. A wrong total ruins trust.

              ## A proposal for larger deals

              For bigger sales, add a short proposal: (1) the customer's situation and problem in their words, (2) your recommended solution, (3) the value in FCFA, (4) why you (references, experience), (5) price, options and terms, (6) next steps and contacts. Two to four pages is enough for most deals.

              ## Send it well

              Send it fast (within 24 to 48 hours), in a format the customer can open (PDF), in their language, and call to walk through it. A proposal sent without a call is often forgotten.
            `),
            tip("Offer two or three options (basic, recommended, premium). Customers then choose between your options, not between you and a competitor."),
            scenarioCheck("A hotel in Kribi asks three suppliers for a quote for bed linen. You send yours the same day as a clear PDF, then call the manager two days later.", "Why is the call the most important step?", ["It lets you raise the price", "It lets you check the quote is understood, answer questions and agree the next step before competitors do", "It is required by law", "It replaces the quote"], 1, "Following up turns a document into a conversation and a decision."),
          ],
        },
        {
          id: "pitching",
          title: "Pitching and Presenting",
          minutes: 8,
          blocks: [
            text(`
              ## A short structure

              Whether you have 2 minutes with a trader or 20 with a board:

              1. **Hook:** the customer's problem or goal. "You told us stock-outs cost you about 300,000 FCFA a month."
              2. **Solution:** what you propose, simply.
              3. **Proof:** a reference customer, a demonstration, a sample, a figure.
              4. **Value and price:** what they gain, what it costs, the terms.
              5. **Ask:** a clear next step. "Can we start with a trial order next Monday?"

              ## Delivery

              Practise aloud. Speak clearly, in the audience's language, without jargon. Show the product working if you can. Watch the audience and stop to take questions. Bring printed copies when electricity or projectors are uncertain.

              ## Panels and boards

              When several people decide, find out before who will attend and what each cares about (the director: results; the accountant: cost and payment; the technician: how it works). Address each concern in your presentation.
            `),
            tip("Prepare a 30-second version of your pitch. You will use it in corridors, markets and taxis more than in meeting rooms."),
            check("What should end every pitch?", ["A joke", "A clear request for a next step", "A list of all your products", "Your company history"], 1, "End with the ask: a trial, an order, a meeting, a decision date."),
            scenarioCheck("You will pitch your security services to the management committee of a Yaoundé company: the director general, the finance director and the head of logistics. You have 15 minutes.", "How should you prepare?", ["Use the same generic presentation you use for everyone", "Find out each person's concern beforehand and address results, cost and operations in a short structured pitch with a clear ask", "Speak only to the director general", "Spend 12 minutes on your company's history"], 1, "Tailor the pitch to each decision-maker's concern and end with a clear next step."),
            exercise({
              title: "My 2-minute pitch",
              situation: "You often meet potential customers by chance and fail to make them interested.",
              diagnose: ["Write the main problem your best customers had before buying from you.", "Note your best proof: a customer story, a figure or a demonstration."],
              plan: ["Write a pitch with the five parts (hook, solution, proof, value and price, ask), in French and English.", "Time it: under 2 minutes."],
              act: ["Practise it aloud ten times, then use it with ten real prospects."],
              measure: ["Count how many agreed to a next step.", "Change one part each week and see what improves."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // consultative
    mc("consultative", "easy", "What does a consultative seller do first?", ["Present the product", "Ask about the customer's situation and problem", "Give a discount", "Talk about competitors"], 1, "Understanding comes before recommending."),
    mc("consultative", "medium", "\"Your monthly fuel bill falls by about 20,000 FCFA\" is an example of a…", ["Feature", "Benefit", "Objection", "Gatekeeper"], 1, "A benefit says what the product means for this customer."),
    mc("consultative", "medium", "Which is an open question?", ["Do you need delivery?", "How do you manage deliveries today?", "Is your budget 500,000 FCFA?", "Are you the owner?"], 1, "Open questions get the customer talking; the others are closed."),
    ord("consultative", "medium", "Put the question sequence in order.", ["Situation", "Problem", "Impact", "Value"], "Facts, then what is wrong, what it costs, and what solving it is worth."),
    mc("consultative", "medium", "Why are impact questions powerful?", ["They make the meeting shorter", "The customer states the cost of the problem, which becomes their reason to buy", "They let you avoid talking about price", "They are closed questions"], 1, "When the customer quantifies the problem, value is clear."),
    tf("consultative", "medium", "A consultative seller may recommend a smaller purchase or another product if it fits the customer better.", true, "Fitting the need builds trust and long-term sales."),
    scn("consultative", "hard", "A restaurant owner in Limbe asks for your most expensive oven. From your questions you learn she cooks for about 40 people a day and has little space.", "What should you do?", ["Sell the most expensive oven: she asked for it", "Recommend the model that fits her volume and space, explaining why, and mention the larger one if she plans to grow", "Refuse to sell", "Sell both ovens"], 1, "Recommend what fits the need; it prevents complaints and builds trust."),
    // listening
    mc("listening", "easy", "\"If I understand well, your trucks wait two days at the port\" is an example of…", ["Interrupting", "Paraphrasing", "Closing", "Objection handling"], 1, "Paraphrasing shows you understood."),
    ms("listening", "medium", "Which are signs of active listening? Select all that apply.", ["Summarising and checking understanding", "Encouraging the customer to say more", "Looking at your phone while they speak", "Noting the customer's concerns"], [0, 1, 3], "Phones down; summarise, encourage and note."),
    mc("listening", "medium", "Roughly how much of a discovery meeting should the customer do the talking?", ["10%", "30%", "About 70%", "None"], 2, "The customer should talk most of the time in discovery."),
    num("listening", "medium", "A machine costs 1,200,000 FCFA and saves the customer 200,000 FCFA a month. What is the payback time in months?", 6, 0, "1,200,000 ÷ 200,000 = 6 months."),
    mc("listening", "medium", "Which value argument is strongest?", ["\"Everyone loves it\"", "A calculation in FCFA using the customer's own figures", "\"It is the best in the world\"", "\"It is new\""], 1, "Customers believe numbers they helped produce."),
    tf("listening", "easy", "If you cannot prove a saving, it is fine to promise it anyway to win the sale.", false, "Never promise what you cannot prove; it destroys trust and can be misleading advertising."),
    scn("listening", "medium", "A pharmacy owner in Garoua tells you about expired stock, theft and long queues, and seems tired and worried.", "What is the best next step before you present anything?", ["Present your full product range", "Summarise the three problems, acknowledge that it sounds stressful, and ask which matters most to her", "Give your price list", "Tell her other pharmacies have it worse"], 1, "Summarise, acknowledge and prioritise before proposing."),
    // proposals
    ms("proposals", "medium", "What should a quote (devis) include? Select all that apply.", ["Items, quantities, unit prices and total in FCFA", "Validity, delivery and payment terms", "Your company contacts and reference number", "Your competitors' prices"], [0, 1, 2], "A clear quote gives items, totals, terms and who you are; competitors' prices do not belong."),
    mc("proposals", "easy", "What is the best thing to do after sending a quote?", ["Wait", "Call to walk through it and agree the next step", "Send it again every day", "Lower the price"], 1, "A follow-up call turns the quote into a conversation."),
    mc("proposals", "medium", "Why offer two or three options in a proposal?", ["To confuse the customer", "So the customer chooses between your options rather than between you and a competitor", "Because the law requires it", "To hide the price"], 1, "Options give choice inside your offer."),
    ord("proposals", "medium", "Put the parts of a short pitch in order.", ["Hook: the customer's problem", "Solution", "Proof", "Value and price", "Ask for a next step"], "Problem, solution, proof, value and price, then the ask."),
    tf("proposals", "easy", "When power and projectors are uncertain, it is wise to bring printed copies of your presentation.", true, "Printed copies keep the meeting going if the equipment fails."),
    scn("proposals", "medium", "Your quote for 2,500,000 FCFA of office furniture to a Douala insurance company has an addition error the client noticed.", "What is the best response?", ["Ignore it", "Thank them, send a corrected quote at once, and check your process so it does not happen again", "Blame your assistant in front of the client", "Keep the wrong total since it is higher"], 1, "Correct quickly and honestly; accuracy is part of trust."),
    scn("proposals", "hard", "A school board in Ebolowa will choose a supplier of textbooks. The principal wants quality, the bursar wants payment after fees come in, and the parents' association wants low prices.", "Which proposal is best?", ["One price, no options, payment on delivery", "Two options (standard and premium editions) with clear prices, payment in two instalments aligned with fee collection, and references from other schools", "The cheapest books possible, whatever the quality", "A gift for the principal"], 1, "It addresses quality, payment timing and price, with proof; gifts to officials are inappropriate."),
    scnMs("proposals", "hard", "You have 10 minutes to pitch a cold-chain solution to a fish wholesaler's management at the Youpwé landing area.", "Which elements belong in your pitch? Select all that apply.", ["Their losses from spoiled fish in FCFA, as they told you", "A reference from another wholesaler or a demonstration", "A clear trial offer and next step", "A long history of your company's founders"], [0, 1, 2], "Problem, proof and ask; long histories waste the time."),
  ],
};
