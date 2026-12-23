import { scenarioGuideLesson } from "../../lib/scenario-guide.mjs";
import { vocabularyGuideLesson } from "../../lib/vocabulary-guide.mjs";
import { kit } from "../kit.mjs";

const SCENARIO_EXAMPLE = {
  en: {
    situation:
      "Brenda works at the counter of a small supermarket in Molyko, Buea. The power has been cut for an hour, the card machine and the till are off, and eight customers are waiting. One of them says loudly that he will never come back.",
    ask: "What should Brenda do first?",
    options: [
      "Tell everyone to come back tomorrow",
      "Explain calmly what is happening, how long it may take, and offer the options that still work (cash with a handwritten receipt, mobile money confirmed on the shop phone)",
      "Serve only the customer who is shouting",
      "Wait silently until the power comes back",
    ],
    best: 1,
    notes: [
      "**Goal:** keep serving customers and keep their trust. **Constraints:** no power, no card machine, a queue, one angry customer.",
      "Sending everyone away loses sales and goodwill when some payments still work.",
      "Serving the loudest customer first is unfair to the others and teaches customers to shout.",
      "Silence makes waiting feel longer and angrier.",
      "Informing people and offering what still works respects every constraint: it is the **best** first step.",
    ],
  },
  fr: {
    situation:
      "Brenda travaille à la caisse d'un petit supermarché de Molyko, à Buea. Le courant est coupé depuis une heure, le terminal de paiement et la caisse sont éteints, et huit clients attendent. L'un d'eux dit à voix haute qu'il ne reviendra jamais.",
    ask: "Que doit faire Brenda en premier ?",
    options: [
      "Dire à tout le monde de revenir demain",
      "Expliquer calmement ce qui se passe et combien de temps cela peut durer, et proposer ce qui marche encore (espèces avec reçu écrit à la main, mobile money vérifié sur le téléphone de la boutique)",
      "Servir seulement le client qui crie",
      "Attendre en silence le retour du courant",
    ],
    best: 1,
    notes: [
      "**Objectif :** continuer à servir et garder la confiance des clients. **Contraintes :** pas de courant, pas de terminal, une file, un client en colère.",
      "Renvoyer tout le monde fait perdre des ventes et la confiance alors que certains paiements marchent encore.",
      "Servir d'abord celui qui crie est injuste pour les autres et apprend aux clients à crier.",
      "Le silence rend l'attente plus longue et plus irritante.",
      "Informer et proposer ce qui marche encore respecte toutes les contraintes : c'est la **meilleure** première étape.",
    ],
  },
};

export default function build(language) {
  const { t, text, tip, check, mc, ms, ord, tf, scenarioCheck, scn, vocab, vocabCheck, glossary, exercise, videos } = kit(language);
  return {
    order: 1,
    id: "customer-service-foundations",
    title: t("Customer Service Foundations", "Les bases du service client"),
    summary: t(
      "Course 1 of 7 in the Zebron Customer Service Program. How to answer scenario and vocabulary questions, what customer service is, the customer journey, service in Cameroon (queues, power cuts, network outages, cash and mobile money, three languages) and the attitude of a service professional.",
      "Cours 1 sur 7 du programme Zebron Service client. Comment répondre aux questions de mise en situation et de vocabulaire, ce qu'est le service client, le parcours client, le service au Cameroun (files d'attente, coupures de courant, pannes de réseau, espèces et mobile money, trois langues) et l'attitude d'un professionnel du service.",
    ),
    description: t(
      "Good service keeps customers, brings new ones by word of mouth and makes work calmer for everyone. This course gives you the foundations: what customer service is, who your customers are (inside and outside the company), the customer journey and its moments of truth, what customers expect, and how service works in Cameroon, with queues, power cuts, network outages, cash and mobile money, and customers who speak French, English or Pidgin.\n\nIt starts with two short guides: **how to answer scenario questions** and **how to answer vocabulary scenario questions**. Every course ends with a glossary of the trade's words in English and French.\n\nThe businesses and people in the examples are fictional. The methods work in Cameroon and in the United States alike. The final exam is drawn from this course's questions in the Test Center.",
      "Un bon service garde les clients, en attire de nouveaux par le bouche-à-oreille et rend le travail plus serein pour tous. Ce cours pose les bases : ce qu'est le service client, qui sont vos clients (dans l'entreprise et à l'extérieur), le parcours client et ses moments de vérité, ce que les clients attendent, et comment le service fonctionne au Cameroun, avec les files d'attente, les coupures de courant, les pannes de réseau, les espèces et le mobile money, et des clients qui parlent français, anglais ou pidgin.\n\nIl commence par deux guides courts : **comment répondre aux questions de mise en situation** et **comment répondre aux questions de vocabulaire en situation**. Chaque cours se termine par un glossaire des mots du métier en français et en anglais.\n\nLes entreprises et les personnes des exemples sont fictives. Les méthodes valent au Cameroun comme aux États-Unis. L'examen final est tiré des questions de ce cours dans le Test Center.",
    ),
    level: "beginner",
    cover: "teal",
    outcomes: t(
      [
        "Answer scenario and vocabulary questions with a clear method",
        "Explain what customer service is and who internal and external customers are",
        "Describe the customer journey, its touchpoints and moments of truth",
        "Serve well in Cameroonian conditions: queues, power cuts, network outages, cash and mobile money, three languages",
        "Show ownership, empathy and professional ethics in every contact",
      ],
      [
        "Répondre aux questions de mise en situation et de vocabulaire avec une méthode claire",
        "Expliquer ce qu'est le service client et qui sont les clients internes et externes",
        "Décrire le parcours client, ses points de contact et ses moments de vérité",
        "Bien servir dans les conditions camerounaises : files d'attente, coupures, pannes de réseau, espèces et mobile money, trois langues",
        "Faire preuve de prise en charge, d'empathie et d'éthique professionnelle à chaque contact",
      ],
    ),
    skills: t(
      ["Customer service fundamentals", "Customer journey", "Service in Cameroon", "Scenario reasoning", "Service vocabulary"],
      ["Bases du service client", "Parcours client", "Service au Cameroun", "Raisonnement en situation", "Vocabulaire du service"],
    ),
    quiz: {
      name: t("Customer Service 1: Foundations", "Service client 1 : les bases"),
      slug: "customer-service-foundations",
      description: t(
        "Scenario and vocabulary method, what customer service is, the customer journey, service in Cameroon and professional attitude.",
        "Méthode des mises en situation et du vocabulaire, le service client, le parcours client, le service au Cameroun et l'attitude professionnelle.",
      ),
      tags: t(["customer service", "Cameroon", "scenario", "vocabulary"], ["service client", "Cameroun", "mise en situation", "vocabulaire"]),
    },
    topics: [
      { key: "basics", name: t("Service and the customer journey", "Le service et le parcours client"), description: t("What service is, internal and external customers, the journey, touchpoints and moments of truth.", "Le service, les clients internes et externes, le parcours, les points de contact et les moments de vérité.") },
      { key: "cameroon", name: t("Service in Cameroon", "Le service au Cameroun"), description: t("Queues, power cuts, network outages, cash and mobile money, languages, formal and informal settings.", "Files d'attente, coupures, pannes de réseau, espèces et mobile money, langues, cadres formels et informels.") },
      { key: "standards", name: t("Expectations, standards and attitude", "Attentes, normes et attitude"), description: t("Customer expectations, service standards, ownership, empathy, ethics and consumer rights.", "Attentes des clients, normes de service, prise en charge, empathie, éthique et droits du consommateur.") },
    ],
    modules: [
      {
        id: "start-here",
        title: t("Start Here", "Pour commencer"),
        lessons: [
          {
            id: "welcome",
            title: t("Welcome to the Customer Service Program", "Bienvenue dans le programme Service client"),
            minutes: 5,
            blocks: [
              ...videos("welcome", 1),
              text(t(`
                ## What you will learn

                This program takes you from the basics of customer service to leading a service team, in seven short courses:

                1. **Customer Service Foundations** (this course)
                2. **Communication and Active Listening** in person, on the phone, on WhatsApp, by email and on social media
                3. **Complaints and Difficult Customers**: de-escalation and solving the problem
                4. **Service in Banks, Telecoms, Retail, Hospitality and Public Offices**
                5. **Mobile Money and Digital Support**: tickets, fraud, data protection
                6. **Measuring Service**: CSAT, NPS, first-contact resolution, SLAs
                7. **Service Recovery, Loyalty and Leading a Service Team**

                ## How the program works

                - Each lesson ends with **cards**: short questions, many of them real situations from Cameroon. They are also the course flashcards.
                - Each course ends with a **glossary** of the trade's words in English and French, and **vocabulary scenarios** that check you can recognise and explain each term.
                - Each course has a **final exam**; pass it to open the next course. After course 7, take the **certification exam**.
                - The whole program exists in English and in French: use **Lire en français / Read in English** at the top of the course page.
              `, `
                ## Ce que vous allez apprendre

                Ce programme vous mène des bases du service client à la direction d'une équipe de service, en sept cours courts :

                1. **Les bases du service client** (ce cours)
                2. **Communication et écoute active** en face à face, au téléphone, sur WhatsApp, par e-mail et sur les réseaux sociaux
                3. **Réclamations et clients difficiles** : désamorcer et régler le problème
                4. **Le service dans les banques, les télécoms, le commerce, l'hôtellerie et les services publics**
                5. **Mobile money et assistance numérique** : tickets, fraude, protection des données
                6. **Mesurer le service** : CSAT, NPS, résolution au premier contact, SLA
                7. **Reconquête, fidélisation et direction d'une équipe de service**

                ## Comment fonctionne le programme

                - Chaque leçon se termine par des **cartes** : de courtes questions, souvent des situations réelles du Cameroun. Ce sont aussi les fiches de révision du cours.
                - Chaque cours se termine par un **glossaire** des mots du métier en français et en anglais, et par du **vocabulaire en situation** qui vérifie que vous savez reconnaître et expliquer chaque terme.
                - Chaque cours a un **examen final** ; réussissez-le pour ouvrir le cours suivant. Après le cours 7, passez l'**examen de certification**.
                - Tout le programme existe en français et en anglais : utilisez **Lire en français / Read in English** en haut de la page du cours.
              `)),
              tip(t("Keep a small notebook for this program: write down one service situation you see each day, good or bad, and what you would do.", "Gardez un petit carnet pour ce programme : notez chaque jour une situation de service que vous voyez, bonne ou mauvaise, et ce que vous feriez.")),
              check(
                t("What must you do to open course 2 of the program?", "Que faut-il faire pour ouvrir le cours 2 du programme ?"),
                t(["Nothing: all courses are open at once", "Pass the final exam of course 1", "Pay a fee", "Finish the certification exam first"], ["Rien : tous les cours sont ouverts d'un coup", "Réussir l'examen final du cours 1", "Payer des frais", "Passer d'abord l'examen de certification"]),
                1,
                t("Courses open in order: each course's final exam must be passed before the next one opens.", "Les cours s'ouvrent dans l'ordre : l'examen final de chaque cours doit être réussi pour ouvrir le suivant."),
              ),
            ],
          },
          scenarioGuideLesson(language, { example: SCENARIO_EXAMPLE[language] }),
          vocabularyGuideLesson(language),
        ],
      },
      {
        id: "service-basics",
        title: t("What Customer Service Is", "Ce qu'est le service client"),
        lessons: [
          {
            id: "what-service-is",
            title: t("Customers, Service and the Customer Journey", "Clients, service et parcours client"),
            minutes: 8,
            blocks: [
              text(t(`
                ## What customer service is

                **Customer service** is all the help and care a business gives its customers before, during and after a purchase: answering questions, solving problems, keeping promises and making people feel respected. It is not only the job of the "customer service" desk: the guard at the gate, the cashier, the delivery rider and the accountant who sends invoices all give service.

                ## Internal and external customers

                - **External customers** buy or use what the business offers: a family opening a bank account, a trader buying airtime, a hotel guest.
                - **Internal customers** are colleagues who depend on your work: the agent who needs the IT team to unblock an account, the cashier who needs the stock team to refill a shelf. Poor internal service always reaches the external customer in the end.

                ## The customer journey

                The **customer journey** (*parcours client*) is every step a customer goes through with you: hearing about you, asking, buying, paying, using, getting help, coming back. Each place where the customer meets you is a **touchpoint** (*point de contact*): the sign outside, the WhatsApp number, the queue, the counter, the receipt, the phone line.

                A **moment of truth** (*moment de vérité*) is a touchpoint that decides what the customer thinks of you: the first greeting, the moment a problem appears, the way a refund is handled. Win the moments of truth and customers forgive small faults.
              `, `
                ## Ce qu'est le service client

                Le **service client** regroupe toute l'aide et l'attention qu'une entreprise apporte à ses clients avant, pendant et après un achat : répondre aux questions, régler les problèmes, tenir les promesses et faire en sorte que chacun se sente respecté. Ce n'est pas seulement le travail du guichet « service client » : le vigile à l'entrée, la caissière, le livreur à moto et le comptable qui envoie les factures rendent tous un service.

                ## Clients internes et externes

                - Les **clients externes** achètent ou utilisent ce que l'entreprise propose : une famille qui ouvre un compte bancaire, une commerçante qui achète du crédit de communication, un client d'hôtel.
                - Les **clients internes** sont les collègues qui dépendent de votre travail : le conseiller qui a besoin de l'équipe informatique pour débloquer un compte, la caissière qui a besoin du magasin pour remplir un rayon. Un mauvais service interne finit toujours par toucher le client externe.

                ## Le parcours client

                Le **parcours client** (*customer journey*) est l'ensemble des étapes qu'un client vit avec vous : entendre parler de vous, se renseigner, acheter, payer, utiliser, demander de l'aide, revenir. Chaque endroit où le client vous rencontre est un **point de contact** (*touchpoint*) : l'enseigne, le numéro WhatsApp, la file d'attente, le guichet, le reçu, la ligne téléphonique.

                Un **moment de vérité** (*moment of truth*) est un point de contact qui décide de ce que le client pense de vous : le premier accueil, l'instant où un problème survient, la façon dont un remboursement est traité. Gagnez les moments de vérité et les clients pardonnent les petits défauts.
              `)),
              tip(t("Walk through your own business as a customer: from the street to the receipt. Write down every touchpoint you meet.", "Parcourez votre propre entreprise comme un client : de la rue jusqu'au reçu. Notez chaque point de contact rencontré.")),
              check(
                t("Who is an internal customer?", "Qui est un client interne ?"),
                t(["A tourist staying at the hotel", "A colleague who depends on your work to serve customers", "A supplier's delivery driver", "A competitor's customer"], ["Un touriste qui loge à l'hôtel", "Un collègue qui dépend de votre travail pour servir les clients", "Le livreur d'un fournisseur", "Le client d'un concurrent"]),
                1,
                t("Internal customers are colleagues who need your work to do theirs.", "Les clients internes sont les collègues qui ont besoin de votre travail pour faire le leur."),
              ),
              vocabCheck(
                t("A telecom shop in Yaoundé notices that customers who are greeted within a minute of entering rate the visit far better, even when they wait longer at the counter.", "Une boutique télécom de Yaoundé remarque que les clients accueillis dans la minute qui suit leur entrée notent bien mieux leur visite, même quand ils attendent plus longtemps au guichet."),
                t("Which concept explains this, and what does it mean?", "Quel concept explique cela, et que signifie-t-il ?"),
                t(
                  ["A moment of truth: a contact that decides what the customer thinks of the business", "An SLA: a contract that fixes the price of a service", "Churn: customers who greet staff", "An internal customer: a visitor who enters the shop"],
                  ["Un moment de vérité : un contact qui décide de ce que le client pense de l'entreprise", "Un SLA : un contrat qui fixe le prix d'un service", "L'attrition : les clients qui saluent le personnel", "Un client interne : un visiteur qui entre dans la boutique"],
                ),
                0,
                t("The greeting is a moment of truth: it shapes the whole opinion. An SLA is an agreed service level, churn is customers leaving, and an internal customer is a colleague.", "L'accueil est un moment de vérité : il façonne toute l'opinion. Un SLA est un niveau de service convenu, l'attrition est le départ des clients, et un client interne est un collègue."),
              ),
            ],
          },
          {
            id: "service-in-cameroon",
            title: t("Service in Cameroon: Queues, Outages, Cash and Languages", "Le service au Cameroun : files, pannes, espèces et langues"),
            minutes: 9,
            blocks: [
              text(t(`
                ## The conditions you work in

                Service in Cameroon happens in real conditions that customers know well:

                - **Queues** at banks, telecom agencies, hospitals and public offices, especially at month-end, at school opening (*la rentrée*) and before holidays.
                - **Power cuts**: tills, card machines and computers stop; generators take time or are not available.
                - **Network outages**: mobile money, internet and phone lines can be slow or down for minutes or hours.
                - **Cash and mobile money side by side**: many customers pay with MTN Mobile Money or Orange Money, others only with cash; change (*la monnaie*) is often short.
                - **Three languages at the counter**: French, English and, often, Pidgin English, plus local languages.
                - **Formal and informal settings**: a bank hall with numbered tickets and a market stall where the relationship is everything.

                Customers do not expect miracles. They expect to be **informed, treated fairly and given a solution or a clear next step**.

                ## What good service looks like here

                1. **Inform early:** "The network is down since 10 o'clock; we expect it back within the hour. You can wait, pay cash, or leave your number and we will call you."
                2. **Be fair in the queue:** first come, first served, with clear priority rules (elderly people, pregnant women, people with disabilities) that everyone can see.
                3. **Offer what still works:** cash with a handwritten receipt, a call-back, another branch, an appointment.
                4. **Speak the customer's language** when you can, and find a colleague when you cannot. Switching to Pidgin with a customer who speaks it can calm a tense moment; use it with respect, never to mock.
                5. **Keep a record** of what was promised during an outage, and keep the promise when service returns.

                The same rules apply in the United States: inform, be fair, offer options, keep promises. Only the details change.
              `, `
                ## Les conditions dans lesquelles vous travaillez

                Au Cameroun, le service se rend dans des conditions réelles que les clients connaissent bien :

                - **Les files d'attente** dans les banques, les agences télécoms, les hôpitaux et les services publics, surtout en fin de mois, à la rentrée et avant les fêtes.
                - **Les coupures de courant** : caisses, terminaux de paiement et ordinateurs s'arrêtent ; le groupe électrogène tarde ou manque.
                - **Les pannes de réseau** : le mobile money, Internet et le téléphone peuvent être lents ou coupés pendant des minutes ou des heures.
                - **Espèces et mobile money côte à côte** : beaucoup de clients paient avec MTN Mobile Money ou Orange Money, d'autres seulement en espèces ; la monnaie manque souvent.
                - **Trois langues au guichet** : le français, l'anglais et souvent le pidgin, sans oublier les langues locales.
                - **Des cadres formels et informels** : un hall de banque avec des tickets numérotés et un étal au marché où la relation est tout.

                Les clients n'attendent pas de miracle. Ils attendent d'être **informés, traités équitablement et de recevoir une solution ou une prochaine étape claire**.

                ## À quoi ressemble un bon service ici

                1. **Informer tôt :** « Le réseau est coupé depuis 10 heures ; nous attendons son retour dans l'heure. Vous pouvez patienter, payer en espèces ou laisser votre numéro et nous vous rappelons. »
                2. **Être juste dans la file :** premier arrivé, premier servi, avec des règles de priorité claires (personnes âgées, femmes enceintes, personnes handicapées) affichées pour tous.
                3. **Proposer ce qui marche encore :** espèces avec reçu écrit à la main, rappel, autre agence, rendez-vous.
                4. **Parler la langue du client** quand vous le pouvez, et appeler un collègue quand vous ne le pouvez pas. Passer au pidgin avec un client qui le parle peut apaiser un moment tendu ; faites-le avec respect, jamais pour vous moquer.
                5. **Noter** ce qui a été promis pendant une panne, et tenir la promesse quand le service revient.

                Les mêmes règles valent aux États-Unis : informer, être juste, proposer des options, tenir ses promesses. Seuls les détails changent.
              `)),
              tip(t("Prepare an \"outage card\" at every counter: what to say, what still works, how to record a call-back.", "Préparez une « fiche panne » à chaque guichet : quoi dire, ce qui marche encore, comment noter un rappel.")),
              check(
                t("During a network outage, what do customers expect most?", "Pendant une panne de réseau, qu'attendent surtout les clients ?"),
                t(["A miracle repair within a minute", "To be informed, treated fairly and given a solution or a clear next step", "To be sent away without explanation", "A free gift for everyone"], ["Une réparation miracle en une minute", "Être informés, traités équitablement et recevoir une solution ou une prochaine étape claire", "Être renvoyés sans explication", "Un cadeau pour tout le monde"]),
                1,
                t("Information, fairness and a next step matter more than perfection.", "L'information, l'équité et une prochaine étape comptent plus que la perfection."),
              ),
              scenarioCheck(
                t("At a telecom agency in Bamenda, an older customer speaks only Pidgin and is getting upset because the agent answers in French.", "Dans une agence télécom de Bamenda, une cliente âgée ne parle que le pidgin et s'énerve parce que l'agent lui répond en français."),
                t("What is the best response?", "Quelle est la meilleure réaction ?"),
                t(
                  ["Keep speaking French: it is an official language", "Switch to Pidgin or English if the agent can, or bring a colleague who speaks it, and explain the solution simply", "Ask her to come back with a relative", "Write the answer on paper in French"],
                  ["Continuer en français : c'est une langue officielle", "Passer au pidgin ou à l'anglais si l'agent le peut, ou faire venir un collègue qui le parle, et expliquer la solution simplement", "Lui demander de revenir avec un proche", "Écrire la réponse en français sur un papier"],
                ),
                1,
                t("Serving in the customer's language removes the barrier and shows respect; the other answers keep the barrier or send her away.", "Servir dans la langue du client lève la barrière et montre du respect ; les autres réponses gardent la barrière ou la renvoient."),
              ),
            ],
          },
        ],
      },
      {
        id: "service-standards",
        title: t("Expectations, Standards and Attitude", "Attentes, normes et attitude"),
        lessons: [
          {
            id: "expectations-standards",
            title: t("What Customers Expect and Service Standards", "Ce que les clients attendent et les normes de service"),
            minutes: 8,
            blocks: [
              text(t(`
                ## What customers expect

                Studies of service around the world find the same five expectations again and again:

                | Expectation | What it means | Example |
                | --- | --- | --- |
                | **Reliability** | Doing what you promised, right the first time | The repaired phone is ready on the day you said |
                | **Responsiveness** | Willingness to help quickly | WhatsApp messages answered within the hour |
                | **Assurance** | Competence and courtesy that inspire trust | The agent knows the procedure and explains it |
                | **Empathy** | Individual care and attention | Remembering a regular customer's name and needs |
                | **Tangibles** | What customers see: place, people, documents | A clean waiting area, a clear price list, a proper receipt |

                **Reliability matters most**: a smile does not replace a broken promise.

                ## Service standards

                A **service standard** is a clear, measurable rule for how service is given, so every customer gets the same quality whoever serves them. Good standards are specific:

                - Weak: "Answer the phone quickly."
                - Strong: "Answer within three rings, greet with the company name and your name, and offer help."

                When a business promises a service level to a customer or a partner, in writing, with a measure and a time (for example "repairs within 5 working days" or "80% of calls answered within 30 seconds"), that promise is a **service level agreement (SLA)**. Course 6 covers SLAs in detail.
              `, `
                ## Ce que les clients attendent

                Partout dans le monde, les études sur le service retrouvent les cinq mêmes attentes :

                | Attente | Ce que cela veut dire | Exemple |
                | --- | --- | --- |
                | **Fiabilité** | Faire ce qui a été promis, bien du premier coup | Le téléphone réparé est prêt le jour annoncé |
                | **Réactivité** | La volonté d'aider rapidement | Les messages WhatsApp ont une réponse dans l'heure |
                | **Assurance** | Compétence et courtoisie qui inspirent confiance | Le conseiller connaît la procédure et l'explique |
                | **Empathie** | Attention et soin personnalisés | Se souvenir du nom et des besoins d'un client fidèle |
                | **Éléments tangibles** | Ce que le client voit : lieu, personnel, documents | Une salle d'attente propre, des prix affichés, un vrai reçu |

                **La fiabilité compte le plus** : un sourire ne remplace pas une promesse non tenue.

                ## Les normes de service

                Une **norme de service** est une règle claire et mesurable sur la façon de servir, pour que chaque client reçoive la même qualité quelle que soit la personne qui le sert. Les bonnes normes sont précises :

                - Faible : « Répondre vite au téléphone. »
                - Forte : « Décrocher avant la troisième sonnerie, saluer avec le nom de l'entreprise et votre nom, et proposer votre aide. »

                Quand une entreprise promet par écrit un niveau de service à un client ou à un partenaire, avec une mesure et un délai (par exemple « réparation en 5 jours ouvrables » ou « 80 % des appels décrochés en moins de 30 secondes »), cette promesse est un **accord de niveau de service (SLA)**. Le cours 6 traite les SLA en détail.
              `)),
              tip(t("Turn one vague rule in your workplace into a strong standard: who, what, how fast, how it is checked.", "Transformez une règle vague de votre lieu de travail en norme forte : qui, quoi, en combien de temps, comment on vérifie.")),
              check(
                t("Which of the five service expectations matters most to customers?", "Laquelle des cinq attentes compte le plus pour les clients ?"),
                t(["Tangibles", "Reliability", "Decoration", "Speed of speech"], ["Les éléments tangibles", "La fiabilité", "La décoration", "La vitesse de parole"]),
                1,
                t("Reliability, doing what you promised, comes first.", "La fiabilité, faire ce qui a été promis, passe avant tout."),
              ),
              scenarioCheck(
                t("A pharmacy in Bonabéri wants every customer to be welcomed the same way, whoever is at the counter. The owner's current rule is \"be nice\".", "Une pharmacie de Bonabéri veut que chaque client soit accueilli de la même façon, quelle que soit la personne au comptoir. La règle actuelle du propriétaire est « soyez gentils »."),
                t("What is the best improvement?", "Quelle est la meilleure amélioration ?"),
                t(
                  ["Keep \"be nice\": it is enough", "Write a specific standard: greet within 30 seconds, ask how you can help, explain the dosage and give a receipt", "Hire only very nice people", "Put up a poster that says \"we are nice\""],
                  ["Garder « soyez gentils » : cela suffit", "Écrire une norme précise : saluer en moins de 30 secondes, demander comment aider, expliquer la posologie et donner un reçu", "N'embaucher que des gens très gentils", "Afficher « nous sommes gentils »"],
                ),
                1,
                t("A specific, measurable standard gives the same service whoever serves; vague rules and posters do not.", "Une norme précise et mesurable donne le même service quel que soit le vendeur ; les règles vagues et les affiches non."),
              ),
            ],
          },
          {
            id: "ownership-empathy-ethics",
            title: t("Ownership, Empathy and Ethics", "Prise en charge, empathie et éthique"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Ownership

                **Ownership** means treating the customer's problem as yours until it is solved or clearly handed over. A person with ownership never says "That is not my department" and stops; they say "I will find the right person and call you back by 3 pm", and they do.

                ## Empathy

                **Empathy** is understanding how the customer feels and showing it. It is not agreeing with everything; it is recognising the feeling before solving the problem. An **empathy statement** (*phrase d'empathie*) puts it into words:

                - "I understand how worrying it is when money leaves your account and does not arrive."
                - "You came all the way from Mbalmayo for this; I am sorry you had to wait."

                Avoid empty phrases said without care ("We apologise for any inconvenience") and never blame the customer.

                ## Ethics and customer rights

                A service professional tells the truth, treats every customer equally whatever their language, region, ethnic group, religion or income, protects customers' personal data, and never asks for or accepts a personal payment (*un petit quelque chose*) to serve someone faster. Cameroon's framework law on consumer protection (Law No. 2011/012 of 6 May 2011) gives consumers rights, including to information, safety and redress; your company's rules tell you how to apply them.
              `, `
                ## La prise en charge

                La **prise en charge** (*ownership*) consiste à traiter le problème du client comme le vôtre jusqu'à ce qu'il soit réglé ou clairement transmis. Une personne qui prend en charge ne dit jamais « Ce n'est pas mon service » pour s'arrêter là ; elle dit « Je trouve la bonne personne et je vous rappelle avant 15 heures », et elle le fait.

                ## L'empathie

                L'**empathie** consiste à comprendre ce que ressent le client et à le lui montrer. Ce n'est pas être d'accord avec tout ; c'est reconnaître le sentiment avant de régler le problème. Une **phrase d'empathie** (*empathy statement*) le dit avec des mots :

                - « Je comprends que c'est inquiétant quand l'argent quitte votre compte et n'arrive pas. »
                - « Vous êtes venu de Mbalmayo exprès ; je suis désolé que vous ayez dû attendre. »

                Évitez les phrases vides dites sans attention (« Nous nous excusons pour la gêne occasionnée ») et ne blâmez jamais le client.

                ## Éthique et droits du client

                Un professionnel du service dit la vérité, traite chaque client de la même façon quels que soient sa langue, sa région, son ethnie, sa religion ou ses revenus, protège les données personnelles des clients, et ne demande ni n'accepte jamais de paiement personnel (« un petit quelque chose ») pour servir quelqu'un plus vite. La loi-cadre camerounaise sur la protection du consommateur (loi n° 2011/012 du 6 mai 2011) donne des droits aux consommateurs, notamment à l'information, à la sécurité et à la réparation ; les règles de votre entreprise disent comment les appliquer.
              `)),
              tip(t("Replace \"That is not my department\" with \"Let me find the right person for you\".", "Remplacez « Ce n'est pas mon service » par « Je vous trouve la bonne personne »."),),
              check(
                t("Which sentence shows ownership?", "Quelle phrase montre la prise en charge ?"),
                t(["\"That is not my department.\"", "\"I will find the right person and call you back by 3 pm.\"", "\"Come back tomorrow.\"", "\"Everybody has this problem.\""], ["« Ce n'est pas mon service. »", "« Je trouve la bonne personne et je vous rappelle avant 15 heures. »", "« Revenez demain. »", "« Tout le monde a ce problème. »"]),
                1,
                t("Ownership means keeping the problem until it is solved or clearly handed over, with a promise you keep.", "Prendre en charge, c'est garder le problème jusqu'à sa solution ou sa transmission claire, avec une promesse tenue."),
              ),
              scenarioCheck(
                t("At a busy council office, a man offers the clerk 2,000 FCFA to move his file to the top of the pile.", "Dans une mairie très fréquentée, un homme propose 2 000 FCFA à l'agent pour faire passer son dossier en haut de la pile."),
                t("What should the clerk do?", "Que doit faire l'agent ?"),
                t(
                  ["Accept: it is a small amount", "Refuse politely, explain the order of service and when his file will be handled", "Accept and share it with colleagues", "Ignore him without a word"],
                  ["Accepter : c'est une petite somme", "Refuser poliment, expliquer l'ordre de traitement et quand son dossier sera traité", "Accepter et partager avec les collègues", "L'ignorer sans un mot"],
                ),
                1,
                t("A personal payment to jump the queue is corruption and unfair to others. Refuse politely and give clear information.", "Un paiement personnel pour passer devant est de la corruption et une injustice pour les autres. Refusez poliment et informez clairement."),
              ),
            ],
          },
        ],
      },
      {
        id: "foundations-vocabulary",
        title: t("Vocabulary", "Vocabulaire"),
        lessons: [
          {
            id: "foundations-glossary",
            title: t("Key Terms: Service Foundations", "Les mots clés : les bases du service"),
            minutes: 7,
            blocks: [
              glossary(t("Glossary", "Glossaire"), [
                ["customer service", "service client", "All the help and care given to customers before, during and after a purchase.", "Toute l'aide et l'attention apportées aux clients avant, pendant et après un achat."],
                ["external customer", "client externe", "A person or organization that buys or uses what the business offers.", "Une personne ou une organisation qui achète ou utilise ce que l'entreprise propose."],
                ["internal customer", "client interne", "A colleague or team that depends on your work.", "Un collègue ou une équipe qui dépend de votre travail."],
                ["customer journey", "parcours client", "Every step a customer goes through with the business, from first hearing of it to coming back.", "Toutes les étapes que vit un client avec l'entreprise, du premier contact au retour."],
                ["touchpoint", "point de contact", "Any place or moment where the customer meets the business.", "Tout lieu ou moment où le client rencontre l'entreprise."],
                ["moment of truth", "moment de vérité", "A contact that decides what the customer thinks of the business.", "Un contact qui décide de ce que le client pense de l'entreprise."],
                ["service standard", "norme de service", "A clear, measurable rule for how service is given.", "Une règle claire et mesurable sur la façon de servir."],
                ["service level agreement (SLA)", "accord de niveau de service (SLA)", "A written promise of a measurable service level, such as a response time.", "Une promesse écrite d'un niveau de service mesurable, par exemple un délai de réponse."],
                ["ownership", "prise en charge", "Treating the customer's problem as yours until it is solved or clearly handed over.", "Traiter le problème du client comme le sien jusqu'à sa solution ou sa transmission claire."],
                ["empathy statement", "phrase d'empathie", "A sentence that recognises how the customer feels before solving the problem.", "Une phrase qui reconnaît ce que ressent le client avant de régler le problème."],
                ["reliability", "fiabilité", "Doing what was promised, right the first time.", "Faire ce qui a été promis, bien du premier coup."],
                ["queue management", "gestion des files d'attente", "Organizing waiting fairly and visibly: order, priorities, information.", "Organiser l'attente de façon juste et visible : ordre, priorités, information."],
              ]),
              tip(t("Learn each term in both languages: in Cameroon, customers and colleagues use both.", "Apprenez chaque terme dans les deux langues : au Cameroun, clients et collègues utilisent les deux.")),
              vocabCheck(
                t("Two branches of the same bank serve customers very differently: one greets and explains, the other does not. Head office writes \"greet within 30 seconds, give your name, explain the next step\" for every branch.", "Deux agences de la même banque servent les clients très différemment : l'une accueille et explique, l'autre non. Le siège écrit pour toutes les agences « saluer en moins de 30 secondes, donner son nom, expliquer l'étape suivante »."),
                t("What has head office created, and what is it?", "Qu'a créé le siège, et qu'est-ce que c'est ?"),
                t(
                  ["A service standard: a clear, measurable rule for how service is given", "A customer journey: a trip customers take between branches", "Churn: customers moving between branches", "An empathy statement: a sentence about feelings"],
                  ["Une norme de service : une règle claire et mesurable sur la façon de servir", "Un parcours client : un trajet des clients entre les agences", "L'attrition : des clients qui changent d'agence", "Une phrase d'empathie : une phrase sur les sentiments"],
                ),
                0,
                t("A specific, measurable rule for every branch is a service standard. The other terms exist but describe something else.", "Une règle précise et mesurable pour toutes les agences est une norme de service. Les autres termes existent mais décrivent autre chose."),
              ),
              vocabCheck(
                t("A customer says: \"I have been sent to three offices already.\" The agent answers: \"I will stay with your file until it is solved, and I will call you tomorrow at 10 am.\"", "Un client dit : « On m'a déjà envoyé dans trois bureaux. » L'agent répond : « Je garde votre dossier jusqu'à ce qu'il soit réglé, et je vous appelle demain à 10 heures. »"),
                t("Which concept is the agent showing, and what does it mean?", "Quel concept l'agent montre-t-il, et que signifie-t-il ?"),
                t(
                  ["Escalation: sending the customer to a fourth office", "Ownership: treating the customer's problem as yours until it is solved or clearly handed over", "Upselling: offering a more expensive service", "Tangibles: the look of the office"],
                  ["L'escalade : envoyer le client dans un quatrième bureau", "La prise en charge : traiter le problème du client comme le sien jusqu'à sa solution ou sa transmission claire", "La vente additionnelle : proposer un service plus cher", "Les éléments tangibles : l'aspect du bureau"],
                ),
                1,
                t("Keeping the file and promising a call-back is ownership. Escalation passes a case to a higher level with a reason, which is not what happens here.", "Garder le dossier et promettre un rappel, c'est la prise en charge. L'escalade transmet un dossier à un niveau supérieur avec une raison, ce qui n'est pas le cas ici."),
              ),
              exercise({
                title: t("Map one customer journey", "Cartographier un parcours client"),
                situation: t("Choose a service you use often: a bank, a telecom agency, a pharmacy, a hospital, a public office or a shop.", "Choisissez un service que vous utilisez souvent : une banque, une agence télécom, une pharmacie, un hôpital, un service public ou une boutique."),
                diagnose: t(
                  ["List every touchpoint from the moment you decide to go until you leave.", "Mark the moments of truth: where did you feel respected or ignored?", "Note any outage, queue or language problem and how it was handled."],
                  ["Listez chaque point de contact, du moment où vous décidez d'y aller jusqu'à votre départ.", "Marquez les moments de vérité : où vous êtes-vous senti respecté ou ignoré ?", "Notez toute panne, file ou difficulté de langue et la façon dont elle a été gérée."],
                ),
                plan: t(["Choose the weakest moment of truth.", "Write one specific service standard that would fix it."], ["Choisissez le moment de vérité le plus faible.", "Écrivez une norme de service précise qui l'améliorerait."]),
                act: t(["If it is your workplace, try the standard for two weeks. If not, share it politely with the manager."], ["Si c'est votre lieu de travail, appliquez la norme pendant deux semaines. Sinon, proposez-la poliment au responsable."]),
                measure: t(["Ask five customers how the visit felt before and after.", "Write one sentence on what changed."], ["Demandez à cinq clients comment s'est passée leur visite, avant et après.", "Écrivez une phrase sur ce qui a changé."]),
              }),
            ],
          },
        ],
      },
    ],
    questions: [
      // basics
      mc("basics", "easy", t("Who gives customer service in a business?", "Qui rend le service client dans une entreprise ?"), t(["Only the customer service desk", "Everyone whose work reaches the customer: guard, cashier, rider, accountant", "Only the manager", "Only the marketing team"], ["Seulement le guichet du service client", "Toute personne dont le travail touche le client : vigile, caissière, livreur, comptable", "Seulement le responsable", "Seulement l'équipe marketing"]), 1, t("Every person whose work reaches the customer gives service.", "Toute personne dont le travail touche le client rend un service.")),
      mc("basics", "easy", t("What is a touchpoint?", "Qu'est-ce qu'un point de contact ?"), t(["A discount", "Any place or moment where the customer meets the business", "A type of payment", "The manager's office"], ["Une remise", "Tout lieu ou moment où le client rencontre l'entreprise", "Un moyen de paiement", "Le bureau du responsable"]), 1, t("Touchpoints include the sign, the phone line, the queue, the counter and the receipt.", "L'enseigne, la ligne téléphonique, la file, le guichet et le reçu sont des points de contact.")),
      ord("basics", "medium", t("Put these steps of a customer journey in order.", "Remettez ces étapes d'un parcours client dans l'ordre."), t(["Hears about the business", "Asks for information", "Buys and pays", "Uses the product or service", "Gets help after the purchase", "Comes back or recommends"], ["Entend parler de l'entreprise", "Se renseigne", "Achète et paie", "Utilise le produit ou le service", "Reçoit de l'aide après l'achat", "Revient ou recommande"]), t("Discover, ask, buy, use, get help, return: service matters at every step.", "Découvrir, se renseigner, acheter, utiliser, être aidé, revenir : le service compte à chaque étape.")),
      tf("basics", "easy", t("Poor service between colleagues (internal customers) never affects external customers.", "Un mauvais service entre collègues (clients internes) ne touche jamais les clients externes."), false, t("Internal service problems always reach the external customer in the end.", "Les problèmes de service interne finissent toujours par toucher le client externe.")),
      scn("basics", "medium", t("At a hotel in Kribi, guests complain that their rooms are not ready at check-in. Reception blames housekeeping; housekeeping says reception never tells them when guests leave.", "Dans un hôtel de Kribi, les clients se plaignent que leur chambre n'est pas prête à l'arrivée. La réception accuse le service d'étage ; le service d'étage dit que la réception ne l'informe jamais des départs."), t("What is the best first fix?", "Quelle est la meilleure première solution ?"), t(["Give every guest a discount", "Agree a simple internal rule: reception tells housekeeping about each departure at once, and housekeeping confirms when the room is ready", "Fire the housekeeping manager", "Ask guests to arrive later"], ["Accorder une remise à chaque client", "Convenir d'une règle interne simple : la réception signale chaque départ aussitôt, et le service d'étage confirme quand la chambre est prête", "Licencier le responsable du service d'étage", "Demander aux clients d'arriver plus tard"]), 1, t("The cause is poor internal service between two teams; fixing the hand-over solves the guests' problem.", "La cause est un mauvais service interne entre deux équipes ; corriger la transmission règle le problème des clients.")),
      vocab("basics", "medium", t("A clinic in Garoua finds that patients judge the whole visit by how the receptionist greets them, even when the doctor is excellent.", "Une clinique de Garoua constate que les patients jugent toute la visite sur l'accueil de la réceptionniste, même quand le médecin est excellent."), t("Which concept describes the greeting here, and what does it mean?", "Quel concept décrit l'accueil ici, et que signifie-t-il ?"), t(["Moment of truth: a contact that decides what the customer thinks of the business", "Service level agreement: the price of the consultation", "Internal customer: the doctor", "Churn: patients who stay"], ["Moment de vérité : un contact qui décide de ce que le client pense de l'entreprise", "Accord de niveau de service : le prix de la consultation", "Client interne : le médecin", "Attrition : les patients qui restent"]), 0, t("The greeting shapes the whole opinion: it is a moment of truth. An SLA is a promised service level, an internal customer is a colleague who depends on you, and churn is customers leaving.", "L'accueil façonne toute l'opinion : c'est un moment de vérité. Un SLA est un niveau de service promis, un client interne est un collègue qui dépend de vous, et l'attrition est le départ des clients.")),
      vocab("basics", "medium", t("A new mobile money agent draws every step her customers go through: seeing her sign, asking about fees, waiting, giving their ID, receiving the cash and the confirmation message.", "Une nouvelle agente mobile money dessine toutes les étapes que vivent ses clients : voir son enseigne, demander les frais, attendre, donner leur pièce d'identité, recevoir l'argent et le message de confirmation."), t("What has she drawn, and what is it?", "Qu'a-t-elle dessiné, et qu'est-ce que c'est ?"), t(["A service level agreement: a contract with the operator", "The customer journey: every step a customer goes through with the business", "A ticket: a record of one problem", "Churn: the list of lost customers"], ["Un accord de niveau de service : un contrat avec l'opérateur", "Le parcours client : toutes les étapes que vit un client avec l'entreprise", "Un ticket : la trace d'un problème", "L'attrition : la liste des clients perdus"]), 1, t("All the steps from first sight to the confirmation form the customer journey. The other terms are real but describe a contract, a single problem record or lost customers.", "Toutes les étapes, de la première vue à la confirmation, forment le parcours client. Les autres termes existent mais décrivent un contrat, la trace d'un problème ou des clients perdus.")),
      vocab("basics", "hard", t("The IT team of a microfinance office takes three days to reset agents' passwords, so customers wait at the counter while agents cannot log in.", "L'équipe informatique d'un établissement de microfinance met trois jours à réinitialiser les mots de passe des agents ; les clients attendent au guichet pendant que les agents ne peuvent pas se connecter."), t("Which concept is the IT team neglecting, and what does it mean?", "Quel concept l'équipe informatique néglige-t-elle, et que signifie-t-il ?"), t(["External customers: people who buy from the business", "Internal customers: colleagues who depend on its work to serve customers", "Tangibles: the look of the office", "Net Promoter Score: willingness to recommend"], ["Les clients externes : les personnes qui achètent à l'entreprise", "Les clients internes : les collègues qui dépendent de son travail pour servir les clients", "Les éléments tangibles : l'aspect du bureau", "Le Net Promoter Score : l'envie de recommander"]), 1, t("The agents are the IT team's internal customers; slow internal service reaches the people at the counter. External customers are affected, but they are not the IT team's direct customers here.", "Les agents sont les clients internes de l'équipe informatique ; un service interne lent touche les personnes au guichet. Les clients externes en souffrent, mais ils ne sont pas ici les clients directs de l'équipe informatique.")),
      // cameroon
      mc("cameroon", "easy", t("When are queues usually longest at banks and telecom agencies in Cameroon?", "Quand les files d'attente sont-elles généralement les plus longues dans les banques et agences télécoms au Cameroun ?"), t(["In the middle of the month only", "At month-end, at la rentrée and before holidays", "Never", "Only on Sundays"], ["Seulement au milieu du mois", "En fin de mois, à la rentrée et avant les fêtes", "Jamais", "Seulement le dimanche"]), 1, t("Salaries, school fees and festive spending bring crowds at these times: plan staff for them.", "Salaires, frais de scolarité et dépenses de fête attirent du monde à ces moments : prévoyez le personnel en conséquence.")),
      ms("cameroon", "medium", t("During a power cut, which options can a shop still offer? Select all that apply.", "Pendant une coupure de courant, quelles options une boutique peut-elle encore proposer ? Choisissez toutes les bonnes réponses."), t(["Cash with a handwritten receipt", "Mobile money checked on the shop's phone", "Taking the customer's number for a call-back", "Telling customers it is their fault"], ["Les espèces avec un reçu écrit à la main", "Le mobile money vérifié sur le téléphone de la boutique", "Noter le numéro du client pour le rappeler", "Dire aux clients que c'est leur faute"]), [0, 1, 2], t("Offer what still works and a next step; never blame the customer.", "Proposez ce qui marche encore et une prochaine étape ; ne blâmez jamais le client.")),
      tf("cameroon", "easy", t("Customers mostly expect to be informed, treated fairly and given a next step during an outage, rather than an instant repair.", "Pendant une panne, les clients attendent surtout d'être informés, traités équitablement et de recevoir une prochaine étape, plutôt qu'une réparation immédiate."), true, t("Information, fairness and a next step calm most customers.", "L'information, l'équité et une prochaine étape apaisent la plupart des clients.")),
      scn("cameroon", "medium", t("The mobile money network has been down for 40 minutes at a supermarket in Bastos. Customers at the till do not know what is happening.", "Le réseau mobile money est coupé depuis 40 minutes dans un supermarché de Bastos. Les clients à la caisse ne savent pas ce qui se passe."), t("What should the supervisor do first?", "Que doit faire le superviseur en premier ?"), t(["Close the tills until the network returns", "Announce the outage, the expected time, and the options: cash, card if it works, or keeping the shopping aside", "Tell cashiers to say nothing", "Accept customers' payment screenshots"], ["Fermer les caisses jusqu'au retour du réseau", "Annoncer la panne, le délai prévu et les options : espèces, carte si elle marche, ou mettre les courses de côté", "Dire aux caissiers de ne rien dire", "Accepter les captures d'écran de paiement des clients"]), 1, t("Informing and offering options keeps trust and sales; screenshots can be fake and silence makes waiting worse.", "Informer et proposer des options préserve la confiance et les ventes ; les captures d'écran peuvent être fausses et le silence aggrave l'attente.")),
      scn("cameroon", "hard", t("In a crowded bank hall in Douala, a pregnant woman and an elderly man stand in the general queue. Some customers grumble when staff move them forward.", "Dans le hall bondé d'une banque de Douala, une femme enceinte et un homme âgé sont dans la file générale. Des clients grognent quand le personnel les fait passer devant."), t("What is the best long-term solution?", "Quelle est la meilleure solution durable ?"), t(["Stop giving priority to avoid complaints", "Display clear priority rules at the entrance and apply them the same way to everyone", "Give priority only to customers the staff know", "Let customers vote on who goes first"], ["Ne plus donner de priorité pour éviter les plaintes", "Afficher des règles de priorité claires à l'entrée et les appliquer de la même façon pour tous", "Donner la priorité seulement aux clients que le personnel connaît", "Faire voter les clients sur qui passe en premier"]), 1, t("Visible, consistent rules make priority fair and accepted; favouritism or no rules create conflict.", "Des règles visibles et constantes rendent la priorité juste et acceptée ; le favoritisme ou l'absence de règles créent des conflits.")),
      mc("cameroon", "medium", t("A customer at a Limbe agency speaks Pidgin. What is the best way to use Pidgin in service?", "Un client d'une agence de Limbe parle pidgin. Quelle est la meilleure façon d'utiliser le pidgin dans le service ?"), t(["Never use it at work", "Use it with respect when the customer prefers it, to make communication easier", "Use it to make jokes about the customer", "Use it only with friends"], ["Ne jamais l'utiliser au travail", "L'utiliser avec respect quand le client le préfère, pour faciliter la communication", "L'utiliser pour plaisanter sur le client", "L'utiliser seulement avec des amis"]), 1, t("Speaking the customer's language, respectfully, removes barriers.", "Parler la langue du client, avec respect, lève les barrières.")),
      vocab("cameroon", "medium", t("A telecom agency in Ngaoundéré prints numbered tickets, shows the number being served on a screen and posts priority rules for elderly and disabled customers.", "Une agence télécom de Ngaoundéré imprime des tickets numérotés, affiche le numéro servi sur un écran et des règles de priorité pour les personnes âgées et handicapées."), t("Which practice is this, and what does it mean?", "De quelle pratique s'agit-il, et que signifie-t-elle ?"), t(["Queue management: organizing waiting fairly and visibly", "Upselling: selling more to waiting customers", "Churn: customers who leave the queue", "Escalation: sending customers to head office"], ["La gestion des files d'attente : organiser l'attente de façon juste et visible", "La vente additionnelle : vendre plus aux clients qui attendent", "L'attrition : les clients qui quittent la file", "L'escalade : envoyer les clients au siège"]), 0, t("Tickets, a display and visible priorities are queue management. The other terms describe selling, losing customers and passing cases upward.", "Tickets, affichage et priorités visibles relèvent de la gestion des files d'attente. Les autres termes décrivent la vente, la perte de clients et la transmission vers le haut.")),
      vocab("cameroon", "hard", t("A restaurant in Bafoussam promised a family a free dessert because their order was delayed by a power cut. The waiter wrote it on the order slip so the next shift would keep the promise.", "Un restaurant de Bafoussam a promis un dessert offert à une famille dont la commande a été retardée par une coupure. Le serveur l'a noté sur le bon de commande pour que l'équipe suivante tienne la promesse."), t("Which quality of service is the waiter protecting, and what does it mean?", "Quelle qualité du service le serveur protège-t-il, et que signifie-t-elle ?"), t(["Tangibles: the look of the restaurant", "Reliability: doing what was promised", "Responsiveness: the speed of the kitchen", "Assurance: the chef's diploma"], ["Les éléments tangibles : l'aspect du restaurant", "La fiabilité : faire ce qui a été promis", "La réactivité : la rapidité de la cuisine", "L'assurance : le diplôme du chef"]), 1, t("Recording the promise so it is kept is reliability. Responsiveness is willingness to help quickly and assurance is competence that inspires trust; neither is the point here.", "Noter la promesse pour qu'elle soit tenue, c'est la fiabilité. La réactivité est la volonté d'aider vite et l'assurance la compétence qui inspire confiance ; ce n'est pas le sujet ici.")),
      // standards
      mc("standards", "easy", t("Which is a strong service standard?", "Laquelle est une norme de service forte ?"), t(["\"Be quick.\"", "\"Answer within three rings, greet with the company name and your name, and offer help.\"", "\"Do your best.\"", "\"Customers are important.\""], ["« Soyez rapides. »", "« Décrocher avant la troisième sonnerie, saluer avec le nom de l'entreprise et votre nom, et proposer votre aide. »", "« Faites de votre mieux. »", "« Les clients sont importants. »"]), 1, t("Strong standards are specific and measurable.", "Les normes fortes sont précises et mesurables.")),
      ms("standards", "medium", t("Which are among the five service expectations? Select all that apply.", "Lesquelles font partie des cinq attentes de service ? Choisissez toutes les bonnes réponses."), t(["Reliability", "Responsiveness", "Empathy", "The lowest price in town"], ["La fiabilité", "La réactivité", "L'empathie", "Le prix le plus bas de la ville"]), [0, 1, 2], t("The five are reliability, responsiveness, assurance, empathy and tangibles; price is not one of them.", "Les cinq sont la fiabilité, la réactivité, l'assurance, l'empathie et les éléments tangibles ; le prix n'en fait pas partie.")),
      tf("standards", "easy", t("A friendly smile can make up for a promise that was not kept.", "Un sourire aimable peut compenser une promesse non tenue."), false, t("Reliability matters most: a smile does not replace a kept promise.", "La fiabilité compte le plus : un sourire ne remplace pas une promesse tenue.")),
      scn("standards", "medium", t("A customer at a Yaoundé electronics shop asks whether the TV he bought last week can be exchanged. The agent does not know the policy.", "Un client d'un magasin d'électronique de Yaoundé demande si la télévision achetée la semaine dernière peut être échangée. L'agent ne connaît pas la règle."), t("What is the best answer?", "Quelle est la meilleure réponse ?"), t(["\"No, never.\"", "\"Let me check the exchange policy with my supervisor now; it will take two minutes.\"", "\"That is not my department.\"", "\"Yes, of course\", without checking"], ["« Non, jamais. »", "« Je vérifie tout de suite la règle d'échange avec mon superviseur ; cela prend deux minutes. »", "« Ce n'est pas mon service. »", "« Oui, bien sûr », sans vérifier"]), 1, t("Checking quickly shows ownership and avoids a false promise; guessing either way damages trust.", "Vérifier rapidement montre la prise en charge et évite une fausse promesse ; deviner, dans un sens ou dans l'autre, abîme la confiance.")),
      mc("standards", "medium", t("Which law sets out consumer rights in Cameroon?", "Quelle loi fixe les droits des consommateurs au Cameroun ?"), t(["There is no such law", "The framework law on consumer protection (Law No. 2011/012 of 6 May 2011)", "Only the company's own rules", "The labour code"], ["Il n'existe pas de telle loi", "La loi-cadre sur la protection du consommateur (loi n° 2011/012 du 6 mai 2011)", "Seulement les règles de l'entreprise", "Le code du travail"]), 1, t("The 2011 framework law protects consumers' rights, including to information, safety and redress.", "La loi-cadre de 2011 protège les droits des consommateurs, notamment à l'information, à la sécurité et à la réparation.")),
      vocab("standards", "medium", t("A customer whose transfer has failed says she is scared she has lost her rent money. Before checking anything, the agent says: \"I understand how worrying this is; let us find your money together.\"", "Une cliente dont le transfert a échoué dit qu'elle a peur d'avoir perdu l'argent de son loyer. Avant toute vérification, l'agent dit : « Je comprends que c'est inquiétant ; retrouvons votre argent ensemble. »"), t("What did the agent use, and what is it?", "Qu'a utilisé l'agent, et qu'est-ce que c'est ?"), t(["An empathy statement: a sentence that recognises how the customer feels before solving the problem", "An escalation: passing the case to a manager", "An SLA: a promised response time", "A script of excuses: blaming the network"], ["Une phrase d'empathie : une phrase qui reconnaît ce que ressent le client avant de régler le problème", "Une escalade : transmettre le dossier à un responsable", "Un SLA : un délai de réponse promis", "Un discours d'excuses : accuser le réseau"]), 0, t("Recognising the fear before solving is an empathy statement; nothing was passed on, promised in time or blamed.", "Reconnaître la peur avant de régler, c'est une phrase d'empathie ; rien n'a été transmis, promis en délai ou reproché.")),
      vocab("standards", "hard", t("A repair shop in Ebolowa writes on every receipt: \"Your phone will be ready within 3 working days, or the repair is 20% cheaper.\"", "Un atelier de réparation d'Ebolowa écrit sur chaque reçu : « Votre téléphone sera prêt sous 3 jours ouvrables, sinon la réparation coûte 20 % de moins. »"), t("Which concept is this, and what does it mean?", "De quel concept s'agit-il, et que signifie-t-il ?"), t(["Empathy: understanding the customer's feelings", "A service level agreement: a written promise of a measurable service level", "A moment of truth: the first greeting", "Churn: customers who do not come back"], ["L'empathie : comprendre ce que ressent le client", "Un accord de niveau de service : une promesse écrite d'un niveau de service mesurable", "Un moment de vérité : le premier accueil", "L'attrition : les clients qui ne reviennent pas"]), 1, t("A written, measurable promise with a time limit (and here a remedy) is an SLA. It is not about feelings, greetings or lost customers.", "Une promesse écrite et mesurable avec un délai (et ici une compensation) est un SLA. Elle ne porte ni sur les sentiments, ni sur l'accueil, ni sur les clients perdus.")),
      mc("standards", "medium", t("Which behaviour breaks professional service ethics?", "Quel comportement viole l'éthique professionnelle du service ?"), t(["Serving customers in the order they arrived", "Asking for \"un petit quelque chose\" to serve someone faster", "Explaining the fees before a transaction", "Keeping customers' details confidential"], ["Servir les clients dans leur ordre d'arrivée", "Demander « un petit quelque chose » pour servir quelqu'un plus vite", "Expliquer les frais avant une opération", "Garder confidentielles les données des clients"]), 1, t("A personal payment for faster service is corruption and unfair to other customers.", "Un paiement personnel pour un service plus rapide est de la corruption et une injustice pour les autres clients.")),
    ],
  };
}
