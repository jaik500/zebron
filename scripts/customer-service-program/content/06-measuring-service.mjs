import { num } from "../../lib/program-helpers.mjs";
import { kit } from "../kit.mjs";

export default function build(language) {
  const { t, text, tip, check, mc, ms, ord, tf, scenarioCheck, scn, vocab, vocabCheck, glossary, exercise, videos } = kit(language);
  return {
    order: 6,
    id: "customer-service-measuring",
    title: t("Measuring Service: CSAT, NPS, FCR and SLAs", "Mesurer le service : CSAT, NPS, FCR et SLA"),
    summary: t(
      "Course 6 of 7 in the Zebron Customer Service Program. Measuring satisfaction (CSAT, NPS, customer effort), operations (first-contact resolution, handle time, response and resolution times, backlog, abandonment) and service level agreements, and using the numbers well.",
      "Cours 6 sur 7 du programme Zebron Service client. Mesurer la satisfaction (CSAT, NPS, effort client), l'activité (résolution au premier contact, durée de traitement, délais de réponse et de résolution, stock en attente, abandon) et les accords de niveau de service, et bien utiliser les chiffres.",
    ),
    description: t(
      "What is not measured is not improved. This course explains the measures service teams use everywhere, in Cameroon and in the United States: satisfaction scores (CSAT), the Net Promoter Score (NPS), customer effort, first-contact resolution (FCR), average handle time, first response and resolution times, backlog and abandonment rate, and service level agreements (SLAs). You will calculate them, read them on a simple dashboard, set fair targets and avoid the traps (chasing a number instead of the customer).\n\nIt ends with a glossary in English and French and vocabulary scenarios. The businesses and people in the examples are fictional.",
      "Ce qui n'est pas mesuré ne s'améliore pas. Ce cours explique les mesures utilisées partout par les équipes de service, au Cameroun comme aux États-Unis : la satisfaction (CSAT), le Net Promoter Score (NPS), l'effort client, la résolution au premier contact (FCR), la durée moyenne de traitement, les délais de première réponse et de résolution, le stock en attente et le taux d'abandon, et les accords de niveau de service (SLA). Vous allez les calculer, les lire sur un tableau de bord simple, fixer des objectifs justes et éviter les pièges (courir après un chiffre au lieu du client).\n\nIl se termine par un glossaire en français et en anglais et par du vocabulaire en situation. Les entreprises et les personnes des exemples sont fictives.",
    ),
    level: "advanced",
    cover: "teal",
    outcomes: t(
      [
        "Calculate and explain CSAT, NPS and customer effort",
        "Measure first-contact resolution, handle time, response and resolution times, backlog and abandonment",
        "Write and follow service level agreements with clear, measurable targets",
        "Read a simple service dashboard and act on it",
        "Avoid measurement traps that hurt customers",
      ],
      [
        "Calculer et expliquer le CSAT, le NPS et l'effort client",
        "Mesurer la résolution au premier contact, la durée de traitement, les délais de réponse et de résolution, le stock en attente et l'abandon",
        "Rédiger et suivre des accords de niveau de service avec des objectifs clairs et mesurables",
        "Lire un tableau de bord simple du service et agir",
        "Éviter les pièges de mesure qui nuisent aux clients",
      ],
    ),
    skills: t(
      ["Service metrics", "CSAT and NPS", "First-contact resolution", "SLA management", "Service dashboards"],
      ["Indicateurs de service", "CSAT et NPS", "Résolution au premier contact", "Gestion des SLA", "Tableaux de bord du service"],
    ),
    quiz: {
      name: t("Customer Service 6: Measuring Service", "Service client 6 : mesurer le service"),
      slug: "customer-service-measuring",
      description: t("CSAT, NPS, customer effort, first-contact resolution, handle time, response and resolution times, SLAs and dashboards.", "CSAT, NPS, effort client, résolution au premier contact, durée de traitement, délais de réponse et de résolution, SLA et tableaux de bord."),
      tags: t(["customer service", "CSAT", "NPS", "SLA", "KPI"], ["service client", "CSAT", "NPS", "SLA", "KPI"]),
    },
    topics: [
      { key: "satisfaction", name: t("Satisfaction and loyalty measures", "Mesures de satisfaction et de fidélité"), description: t("CSAT, NPS, customer effort, surveys and the voice of the customer.", "CSAT, NPS, effort client, enquêtes et voix du client.") },
      { key: "operations", name: t("Operational measures", "Mesures d'activité"), description: t("First-contact resolution, handle time, response and resolution times, backlog, abandonment.", "Résolution au premier contact, durée de traitement, délais de réponse et de résolution, stock en attente, abandon.") },
      { key: "slas", name: t("SLAs, targets and dashboards", "SLA, objectifs et tableaux de bord"), description: t("Service level agreements, KPIs, dashboards and measurement traps.", "Accords de niveau de service, indicateurs clés, tableaux de bord et pièges de mesure.") },
    ],
    modules: [
      {
        id: "satisfaction-measures",
        title: t("Measuring Satisfaction and Loyalty", "Mesurer la satisfaction et la fidélité"),
        lessons: [
          {
            id: "csat-ces",
            title: t("CSAT and Customer Effort", "Le CSAT et l'effort client"),
            minutes: 8,
            blocks: [
              ...videos(6),
              text(t(`
                ## CSAT: customer satisfaction score

                **CSAT** (*Customer Satisfaction Score*; in French *score de satisfaction client*) measures satisfaction with **one interaction or service**, right after it: "How satisfied are you with the help you received today?" on a scale of 1 to 5.

                **CSAT = satisfied answers (4 or 5) ÷ all answers × 100.**

                Example: 200 customers answered; 160 gave 4 or 5. CSAT = 160 ÷ 200 × 100 = **80%**.

                ## Customer effort

                The **Customer Effort Score** (CES; *score d'effort client*) asks how easy it was: "How easy was it to solve your problem today?" Customers who had to travel twice, call three times or fill in the same form again are less loyal, even when the problem was finally solved. Reducing effort is one of the best ways to keep customers.

                ## Asking well

                - Ask **soon** after the interaction, by SMS, WhatsApp, a short call or a tablet at the counter.
                - Keep it **short**: one score question and one open question ("What could we do better?").
                - Ask in the customer's language.
                - **Read the comments**: the score says how much; the words say why. This is the **voice of the customer** (*voix du client*).
                - Close the loop: call back unhappy customers.
              `, `
                ## Le CSAT : score de satisfaction client

                Le **CSAT** (*Customer Satisfaction Score*, **score de satisfaction client**) mesure la satisfaction après **une interaction ou un service**, juste après : « Êtes-vous satisfait de l'aide reçue aujourd'hui ? » sur une échelle de 1 à 5.

                **CSAT = réponses satisfaites (4 ou 5) ÷ toutes les réponses × 100.**

                Exemple : 200 clients ont répondu ; 160 ont donné 4 ou 5. CSAT = 160 ÷ 200 × 100 = **80 %**.

                ## L'effort client

                Le **score d'effort client** (CES, *Customer Effort Score*) demande si c'était facile : « Était-il facile de régler votre problème aujourd'hui ? » Les clients qui ont dû se déplacer deux fois, appeler trois fois ou remplir encore le même formulaire sont moins fidèles, même quand le problème a fini par être réglé. Réduire l'effort est l'un des meilleurs moyens de garder les clients.

                ## Bien demander

                - Demandez **vite** après l'interaction, par SMS, WhatsApp, un court appel ou une tablette au guichet.
                - Restez **court** : une question de note et une question ouverte (« Que pourrions-nous mieux faire ? »).
                - Demandez dans la langue du client.
                - **Lisez les commentaires** : la note dit combien ; les mots disent pourquoi. C'est la **voix du client** (*voice of the customer*).
                - Bouclez : rappelez les clients mécontents.
              `)),
              tip(t("Read ten customer comments every week, not only the score.", "Lisez dix commentaires de clients chaque semaine, pas seulement la note.")),
              check(
                t("300 customers answered a survey; 240 gave 4 or 5 out of 5. What is the CSAT?", "300 clients ont répondu à une enquête ; 240 ont donné 4 ou 5 sur 5. Quel est le CSAT ?"),
                t(["60%", "80%", "75%", "90%"], ["60 %", "80 %", "75 %", "90 %"]),
                1,
                t("240 ÷ 300 × 100 = 80%.", "240 ÷ 300 × 100 = 80 %."),
              ),
              vocabCheck(
                t("After solving a problem, a bank asks: \"How easy was it to get your issue solved today?\" Customers who had to come twice give the lowest scores.", "Après avoir réglé un problème, une banque demande : « Était-il facile de régler votre problème aujourd'hui ? » Les clients venus deux fois donnent les notes les plus basses."),
                t("What is the bank measuring, and what does it mean?", "Que mesure la banque, et que signifie le terme ?"),
                t(["NPS: willingness to recommend", "Customer effort (CES): how easy it was for the customer to get the problem solved", "Average handle time: the length of the contact", "Churn: customers leaving"], ["Le NPS : l'envie de recommander", "L'effort client (CES) : la facilité pour le client de faire régler son problème", "La durée moyenne de traitement : la longueur du contact", "L'attrition : les clients qui partent"]),
                1,
                t("\"How easy was it\" measures customer effort, not recommendation (NPS) or contact length (handle time).", "« Était-il facile » mesure l'effort client, pas la recommandation (NPS) ni la durée du contact (durée de traitement)."),
              ),
            ],
          },
          {
            id: "nps",
            title: t("NPS: Would You Recommend Us?", "Le NPS : nous recommanderiez-vous ?"),
            minutes: 8,
            blocks: [
              text(t(`
                ## The question

                The **Net Promoter Score** (NPS) asks: "On a scale of 0 to 10, how likely are you to recommend us to a friend or colleague?" It measures **loyalty to the whole relationship**, not one interaction.

                | Score | Group |
                | --- | --- |
                | 9 or 10 | **Promoters** (*promoteurs*): loyal, recommend you |
                | 7 or 8 | **Passives** (*passifs*): satisfied but could leave |
                | 0 to 6 | **Detractors** (*détracteurs*): unhappy, may speak badly of you |

                **NPS = % promoters − % detractors.** It goes from −100 to +100. Passives count in the total but in neither group.

                Example: 100 answers: 50 promoters, 30 passives, 20 detractors. NPS = 50% − 20% = **+30**.

                ## Using NPS well

                - Compare your NPS with **your own past** more than with other companies or countries: answers depend on culture and on how you ask.
                - Always ask **why** after the score, and call detractors back.
                - In Cameroon, word of mouth (family, church, associations, WhatsApp groups) is powerful: promoters bring customers, detractors send them away.
              `, `
                ## La question

                Le **Net Promoter Score** (NPS) demande : « Sur une échelle de 0 à 10, quelle est la probabilité que vous nous recommandiez à un ami ou à un collègue ? » Il mesure **la fidélité à toute la relation**, pas une seule interaction.

                | Note | Groupe |
                | --- | --- |
                | 9 ou 10 | **Promoteurs** (*promoters*) : fidèles, vous recommandent |
                | 7 ou 8 | **Passifs** (*passives*) : satisfaits mais pourraient partir |
                | 0 à 6 | **Détracteurs** (*detractors*) : mécontents, peuvent dire du mal de vous |

                **NPS = % de promoteurs − % de détracteurs.** Il va de −100 à +100. Les passifs comptent dans le total mais dans aucun des deux groupes.

                Exemple : 100 réponses : 50 promoteurs, 30 passifs, 20 détracteurs. NPS = 50 % − 20 % = **+30**.

                ## Bien utiliser le NPS

                - Comparez votre NPS avec **votre propre passé** plus qu'avec d'autres entreprises ou pays : les réponses dépendent de la culture et de la façon de demander.
                - Demandez toujours **pourquoi** après la note, et rappelez les détracteurs.
                - Au Cameroun, le bouche-à-oreille (famille, église, associations, groupes WhatsApp) est puissant : les promoteurs amènent des clients, les détracteurs les font fuir.
              `)),
              tip(t("Call three detractors every week and ask what would make them give a 9.", "Appelez trois détracteurs chaque semaine et demandez ce qui leur ferait donner 9.")),
              check(
                t("Which customers are promoters in NPS?", "Quels clients sont des promoteurs dans le NPS ?"),
                t(["Those who answer 7 or 8", "Those who answer 9 or 10", "Those who answer 0 to 6", "All customers"], ["Ceux qui répondent 7 ou 8", "Ceux qui répondent 9 ou 10", "Ceux qui répondent de 0 à 6", "Tous les clients"]),
                1,
                t("9 and 10 are promoters; 7 and 8 passives; 0 to 6 detractors.", "9 et 10 sont des promoteurs ; 7 et 8 des passifs ; 0 à 6 des détracteurs."),
              ),
              vocabCheck(
                t("A microfinance institution asks members once a year: \"From 0 to 10, would you advise a friend to save with us?\" It subtracts the share of 0–6 answers from the share of 9–10 answers.", "Un établissement de microfinance demande une fois par an à ses membres : « De 0 à 10, conseilleriez-vous à un ami d'épargner chez nous ? » Il soustrait la part des réponses 0–6 de la part des réponses 9–10."),
                t("Which measure is this, and what does it show?", "De quelle mesure s'agit-il, et que montre-t-elle ?"),
                t(["CSAT: satisfaction with one interaction", "NPS: loyalty and willingness to recommend the organization", "First-contact resolution: problems solved the first time", "Abandonment rate: calls dropped in the queue"], ["Le CSAT : la satisfaction après une interaction", "Le NPS : la fidélité et l'envie de recommander l'organisation", "La résolution au premier contact : problèmes réglés du premier coup", "Le taux d'abandon : les appels abandonnés en attente"]),
                1,
                t("0–10 recommendation and promoters minus detractors is NPS. CSAT asks about one interaction, usually from 1 to 5.", "Recommandation de 0 à 10 et promoteurs moins détracteurs, c'est le NPS. Le CSAT porte sur une interaction, souvent de 1 à 5."),
              ),
            ],
          },
        ],
      },
      {
        id: "operational-measures",
        title: t("Operational Measures", "Mesures d'activité"),
        lessons: [
          {
            id: "fcr-handle-time",
            title: t("First-contact Resolution and Handle Time", "Résolution au premier contact et durée de traitement"),
            minutes: 8,
            blocks: [
              text(t(`
                ## First-contact resolution (FCR)

                **First-contact resolution** (*résolution au premier contact*) is the share of problems solved in the **first** contact, without the customer having to call back, come back or be called back.

                **FCR = problems solved at the first contact ÷ all problems × 100.**

                Example: 300 problems this week, 210 solved at the first contact: FCR = **70%**.

                FCR matters because every repeat contact costs the customer time, transport and airtime, and costs the business staff time. It improves with good training, a reliable knowledge base, and giving agents the authority to solve common problems.

                ## Average handle time (AHT)

                **Average handle time** (*durée moyenne de traitement*, DMT) is the average time spent per contact: talking, holding and the work after the contact (notes, ticket). It helps plan staff. But **a short handle time is not a goal in itself**: an agent who rushes customers to keep AHT low causes call-backs, and FCR falls. Watch AHT and FCR together.

                ## Response and resolution times

                - **First response time** (*délai de première réponse*): how long until the customer gets a first human answer (on WhatsApp, email, social media or a ticket).
                - **Resolution time** (*délai de résolution*): how long until the problem is solved.
              `, `
                ## La résolution au premier contact (FCR)

                La **résolution au premier contact** (*first-contact resolution*, FCR) est la part des problèmes réglés dès le **premier** contact, sans que le client doive rappeler, revenir ou être rappelé.

                **FCR = problèmes réglés au premier contact ÷ tous les problèmes × 100.**

                Exemple : 300 problèmes cette semaine, 210 réglés au premier contact : FCR = **70 %**.

                La FCR compte parce que chaque nouveau contact coûte au client du temps, du transport et du crédit, et à l'entreprise du temps de personnel. Elle s'améliore avec une bonne formation, une base de connaissances fiable, et en donnant aux agents le pouvoir de régler les problèmes courants.

                ## La durée moyenne de traitement (DMT)

                La **durée moyenne de traitement** (DMT, *average handle time*, AHT) est le temps moyen passé par contact : conversation, attente et travail après le contact (notes, ticket). Elle aide à prévoir le personnel. Mais **une durée courte n'est pas un but en soi** : un agent qui presse les clients pour garder une DMT basse provoque des rappels, et la FCR baisse. Surveillez la DMT et la FCR ensemble.

                ## Délais de réponse et de résolution

                - **Délai de première réponse** (*first response time*) : le temps avant que le client reçoive une première réponse humaine (sur WhatsApp, par e-mail, sur les réseaux sociaux ou par ticket).
                - **Délai de résolution** (*resolution time*) : le temps avant que le problème soit réglé.
              `)),
              tip(t("Ask every customer \"Is this the first time you contact us about this?\" and note the answer: it gives you FCR.", "Demandez à chaque client « Est-ce la première fois que vous nous contactez pour cela ? » et notez la réponse : vous obtenez la FCR.")),
              check(
                t("An agent cuts calls short to lower his average handle time. What usually happens?", "Un agent écourte les appels pour baisser sa durée moyenne de traitement. Que se passe-t-il en général ?"),
                t(["Customers are happier", "Customers call back, so first-contact resolution falls", "Nothing changes", "NPS rises"], ["Les clients sont plus contents", "Les clients rappellent, et la résolution au premier contact baisse", "Rien ne change", "Le NPS monte"]),
                1,
                t("Rushing customers creates repeat contacts; watch AHT and FCR together.", "Presser les clients crée des rappels ; surveillez la DMT et la FCR ensemble."),
              ),
              vocabCheck(
                t("A customer calls a Douala bank for the third time about the same blocked card. Each time a different agent says it will be solved \"soon\".", "Un client appelle une banque de Douala pour la troisième fois au sujet de la même carte bloquée. À chaque fois, un agent différent dit que ce sera réglé « bientôt »."),
                t("Which measure is the team failing on, and what does it mean?", "Sur quelle mesure l'équipe échoue-t-elle, et que signifie-t-elle ?"),
                t(["NPS: willingness to recommend", "First-contact resolution: solving the problem in the first contact, without a call back", "Average handle time: the shortest possible call", "Abandonment rate: calls dropped before an answer"], ["Le NPS : l'envie de recommander", "La résolution au premier contact : régler le problème dès le premier contact, sans rappel", "La durée moyenne de traitement : l'appel le plus court possible", "Le taux d'abandon : les appels raccrochés avant une réponse"]),
                1,
                t("Three contacts for one problem means first-contact resolution failed. Handle time is the average time per contact, not \"the shortest call\".", "Trois contacts pour un problème signifie que la résolution au premier contact a échoué. La durée de traitement est le temps moyen par contact, pas « l'appel le plus court »."),
              ),
            ],
          },
          {
            id: "backlog-abandonment",
            title: t("Backlog, Abandonment and Volume", "Stock en attente, abandon et volume"),
            minutes: 7,
            blocks: [
              text(t(`
                ## Backlog

                The **backlog** (*stock de tickets en attente* or *backlog*) is the number of open cases not yet solved. A growing backlog means more cases come in than the team can solve: customers wait longer, complain more and call again, which grows the backlog further.

                Act early: find the cause (a product fault, an outage, a new rule), add hands at peak times, solve the oldest and most urgent first, and tell waiting customers where things stand.

                ## Abandonment rate

                The **abandonment rate** (*taux d'abandon*) is the share of callers (or chat users) who hang up or leave **before** reaching an agent.

                **Abandonment rate = abandoned calls ÷ all calls received × 100.**

                A high rate means queues are too long, or callers fear the cost of waiting (airtime). Offer a call-back, announce the waiting time, and staff for the peaks.

                ## Volume and peaks

                Count contacts by hour, day and channel. In Cameroon, peaks follow **month-end, la rentrée, festive seasons, outages and promotions**. Plan staff, opening hours and messages for them.
              `, `
                ## Le stock en attente

                Le **stock de tickets en attente** ou **backlog** est le nombre de dossiers ouverts pas encore réglés. Un stock qui grandit signifie que plus de dossiers arrivent que l'équipe ne peut en régler : les clients attendent plus, se plaignent plus et rappellent, ce qui fait encore grandir le stock.

                Agissez tôt : trouvez la cause (un défaut de produit, une panne, une nouvelle règle), ajoutez des bras aux heures de pointe, réglez d'abord les plus anciens et les plus urgents, et dites aux clients en attente où en sont les choses.

                ## Le taux d'abandon

                Le **taux d'abandon** (*abandonment rate*) est la part des appelants (ou utilisateurs du chat) qui raccrochent ou partent **avant** d'atteindre un agent.

                **Taux d'abandon = appels abandonnés ÷ tous les appels reçus × 100.**

                Un taux élevé signifie que les files sont trop longues, ou que les appelants craignent le coût de l'attente (le crédit). Proposez un rappel, annoncez le temps d'attente et prévoyez le personnel pour les pointes.

                ## Volume et pointes

                Comptez les contacts par heure, par jour et par canal. Au Cameroun, les pointes suivent **la fin du mois, la rentrée, les fêtes, les pannes et les promotions**. Prévoyez le personnel, les horaires et les messages en conséquence.
              `)),
              tip(t("Put the backlog number on the team board every morning, with the oldest open case.", "Affichez chaque matin le stock en attente sur le tableau de l'équipe, avec le plus ancien dossier ouvert.")),
              check(
                t("A call centre received 1,000 calls; 150 callers hung up before an agent answered. What is the abandonment rate?", "Un centre d'appels a reçu 1 000 appels ; 150 appelants ont raccroché avant qu'un agent réponde. Quel est le taux d'abandon ?"),
                t(["1.5%", "15%", "85%", "150%"], ["1,5 %", "15 %", "85 %", "150 %"]),
                1,
                t("150 ÷ 1,000 × 100 = 15%.", "150 ÷ 1 000 × 100 = 15 %."),
              ),
              scenarioCheck(
                t("After a network outage in Yaoundé, a telecom's open tickets jump from 200 to 1,400 in two days. Agents work in order of arrival, and urgent business lines wait as long as everyone else.", "Après une panne de réseau à Yaoundé, les tickets ouverts d'un opérateur passent de 200 à 1 400 en deux jours. Les agents travaillent dans l'ordre d'arrivée, et les lignes professionnelles urgentes attendent autant que les autres."),
                t("What is the best plan?", "Quel est le meilleur plan ?"),
                t(["Close old tickets without solving them", "Inform all affected customers about the outage, group tickets with the same cause, set priorities for urgent cases and add staff until the backlog falls", "Stop accepting new tickets", "Wait for customers to give up"], ["Clore les anciens tickets sans les régler", "Informer tous les clients touchés de la panne, regrouper les tickets de même cause, fixer des priorités pour les cas urgents et renforcer l'équipe jusqu'à la baisse du stock", "Ne plus accepter de nouveaux tickets", "Attendre que les clients abandonnent"]),
                1,
                t("One cause, many tickets: inform, group, prioritise and add capacity; never hide the backlog.", "Une cause, beaucoup de tickets : informer, regrouper, prioriser et renforcer ; ne jamais cacher le stock."),
              ),
            ],
          },
        ],
      },
      {
        id: "slas-dashboards",
        title: t("SLAs, Targets and Dashboards", "SLA, objectifs et tableaux de bord"),
        lessons: [
          {
            id: "slas",
            title: t("Service Level Agreements", "Les accords de niveau de service"),
            minutes: 8,
            blocks: [
              text(t(`
                ## What an SLA is

                A **service level agreement** (SLA; *accord de niveau de service*) is a written agreement on a **measurable level of service**, with a target and a time. It can be with customers ("repairs within 5 working days"), with a business client ("the bank's ATMs are repaired within 4 hours"), or between internal teams.

                A good SLA says:

                - **What** is measured: first response, resolution, availability.
                - **The target:** "80% of calls answered within 30 seconds", "95% of complaints resolved within 5 working days".
                - **How it is measured** and reported, and **when the clock stops** (for example while waiting for the customer's document).
                - **What happens** if it is missed: escalation, a remedy, a review.

                ## Realistic and honest

                Set targets you can meet in real conditions (power cuts, network outages, peaks) and measure honestly. A promise of "24-hour resolution" that is missed half the time does more harm than an honest "3 working days" that is kept.

                Watch SLAs **before** they are missed: a ticket close to its deadline should be escalated (course 3).
              `, `
                ## Ce qu'est un SLA

                Un **accord de niveau de service** (SLA, *service level agreement*) est un accord écrit sur un **niveau de service mesurable**, avec un objectif et un délai. Il peut lier l'entreprise à ses clients (« réparation sous 5 jours ouvrables »), à un client professionnel (« les distributeurs de la banque sont réparés en 4 heures ») ou des équipes internes entre elles.

                Un bon SLA précise :

                - **Ce qui** est mesuré : première réponse, résolution, disponibilité.
                - **L'objectif :** « 80 % des appels décrochés en moins de 30 secondes », « 95 % des réclamations réglées en 5 jours ouvrables ».
                - **Comment** c'est mesuré et rapporté, et **quand le chronomètre s'arrête** (par exemple pendant l'attente d'un document du client).
                - **Ce qui se passe** en cas d'échec : escalade, compensation, revue.

                ## Réaliste et honnête

                Fixez des objectifs atteignables dans les conditions réelles (coupures, pannes de réseau, pointes) et mesurez honnêtement. Une promesse de « résolution en 24 heures » manquée une fois sur deux fait plus de mal qu'un « 3 jours ouvrables » honnête et tenu.

                Surveillez les SLA **avant** qu'ils soient manqués : un ticket proche de son échéance doit être remonté (cours 3).
              `)),
              tip(t("For every SLA, name one person who checks it every day.", "Pour chaque SLA, désignez une personne qui le vérifie chaque jour.")),
              check(
                t("Which is a well-written SLA target?", "Lequel est un objectif de SLA bien écrit ?"),
                t(["\"We answer fast.\"", "\"80% of calls answered within 30 seconds, measured every week.\"", "\"Customers are our priority.\"", "\"We try our best.\""], ["« Nous répondons vite. »", "« 80 % des appels décrochés en moins de 30 secondes, mesuré chaque semaine. »", "« Les clients sont notre priorité. »", "« Nous faisons de notre mieux. »"]),
                1,
                t("A target, a time and a measure make an SLA.", "Un objectif, un délai et une mesure font un SLA."),
              ),
              vocabCheck(
                t("A security company's contract with a supermarket in Bonapriso says: \"Alarm faults are fixed within 4 hours, 24 hours a day; each missed case reduces the monthly fee by 2%.\"", "Le contrat d'une société de sécurité avec un supermarché de Bonapriso dit : « Les pannes d'alarme sont réparées en 4 heures, 24 heures sur 24 ; chaque cas manqué réduit le forfait mensuel de 2 %. »"),
                t("What is this clause, and what does it mean?", "Qu'est-ce que cette clause, et que signifie-t-elle ?"),
                t(["A CSAT survey: a satisfaction question", "A service level agreement: a written, measurable service level with a target, a time and a remedy", "A knowledge base: internal answers", "A backlog: open cases"], ["Une enquête CSAT : une question de satisfaction", "Un accord de niveau de service : un niveau de service écrit et mesurable avec un objectif, un délai et une compensation", "Une base de connaissances : des réponses internes", "Un stock en attente : des dossiers ouverts"]),
                1,
                t("A written target (4 hours), a scope (24/7) and a remedy (2%) make an SLA.", "Un objectif écrit (4 heures), un périmètre (24 h/24) et une compensation (2 %) font un SLA."),
              ),
            ],
          },
          {
            id: "dashboards-traps",
            title: t("Dashboards and Measurement Traps", "Tableaux de bord et pièges de mesure"),
            minutes: 8,
            blocks: [
              text(t(`
                ## A simple service dashboard

                A **dashboard** (*tableau de bord*) shows the few **key performance indicators** (KPIs; *indicateurs clés de performance*) that matter, on one page, updated regularly. A small team can do it on paper or in a spreadsheet:

                | KPI | This week | Target | Trend |
                | --- | --- | --- | --- |
                | CSAT | 82% | 85% | ↑ |
                | First-contact resolution | 68% | 75% | → |
                | WhatsApp first response | 25 min | 15 min | ↓ |
                | Open tickets (backlog) | 140 | under 100 | ↑ |
                | Top complaint | Failed bill payments | | |

                Read it every week with the team: what improved, what got worse, **why**, and one action for next week.

                ## Traps

                - **Chasing the number, not the customer:** closing unsolved tickets, rushing calls, asking only happy customers to answer the survey. When a measure becomes a target, people may game it.
                - **Too many KPIs:** five well-chosen measures beat thirty nobody reads.
                - **Averages hide problems:** an average waiting time of 10 minutes can hide customers who waited 2 hours. Look at the worst cases too.
                - **Measures without action:** a dashboard is useful only if it leads to decisions.
                - **Blaming individuals for system problems:** if every agent misses the target, the cause is usually the process, the tools or the staffing.
              `, `
                ## Un tableau de bord simple du service

                Un **tableau de bord** (*dashboard*) montre les quelques **indicateurs clés de performance** (KPI, *key performance indicators*) qui comptent, sur une page, mis à jour régulièrement. Une petite équipe peut le tenir sur papier ou dans un tableur :

                | Indicateur | Cette semaine | Objectif | Tendance |
                | --- | --- | --- | --- |
                | CSAT | 82 % | 85 % | ↑ |
                | Résolution au premier contact | 68 % | 75 % | → |
                | Première réponse WhatsApp | 25 min | 15 min | ↓ |
                | Tickets ouverts (stock) | 140 | moins de 100 | ↑ |
                | Première réclamation | Paiements de factures échoués | | |

                Lisez-le chaque semaine avec l'équipe : ce qui s'est amélioré, ce qui s'est dégradé, **pourquoi**, et une action pour la semaine suivante.

                ## Les pièges

                - **Courir après le chiffre, pas le client :** clore des tickets non réglés, presser les appels, ne faire répondre à l'enquête que les clients contents. Quand une mesure devient un objectif, on peut être tenté de la truquer.
                - **Trop d'indicateurs :** cinq mesures bien choisies valent mieux que trente que personne ne lit.
                - **Les moyennes cachent les problèmes :** une attente moyenne de 10 minutes peut cacher des clients qui ont attendu 2 heures. Regardez aussi les pires cas.
                - **Des mesures sans action :** un tableau de bord n'est utile que s'il mène à des décisions.
                - **Blâmer les personnes pour des problèmes de système :** si tous les agents manquent l'objectif, la cause est en général le processus, les outils ou l'effectif.
              `)),
              tip(t("Choose five KPIs at most, and write next to each one the action you take when it goes red.", "Choisissez cinq indicateurs au plus, et notez à côté de chacun l'action à mener quand il passe au rouge.")),
              check(
                t("A team's average waiting time is 10 minutes, but some customers complain of waiting 2 hours. What should the manager do?", "L'attente moyenne d'une équipe est de 10 minutes, mais des clients se plaignent d'avoir attendu 2 heures. Que doit faire le responsable ?"),
                t(["Trust the average", "Look at the longest waits too, find when and why they happen, and fix that", "Stop measuring waiting time", "Ask customers to complain less"], ["Faire confiance à la moyenne", "Regarder aussi les attentes les plus longues, trouver quand et pourquoi elles arrivent, et corriger", "Arrêter de mesurer l'attente", "Demander aux clients de moins se plaindre"]),
                1,
                t("Averages hide the worst cases; look at them too.", "Les moyennes cachent les pires cas ; regardez-les aussi."),
              ),
              scenarioCheck(
                t("A retail chain gives a bonus to branches with the best CSAT. One branch starts giving the survey only to customers who look happy.", "Une chaîne de magasins donne une prime aux agences au meilleur CSAT. Une agence commence à ne proposer l'enquête qu'aux clients qui ont l'air contents."),
                t("What is the main problem, and the fix?", "Quel est le problème principal, et la solution ?"),
                t(["No problem: its CSAT is high", "The measure is being gamed; send the survey automatically to every customer (or a random sample) and look at complaints and repeat contacts too", "Remove all surveys", "Give the bonus to everyone"], ["Aucun problème : son CSAT est élevé", "La mesure est truquée ; envoyer l'enquête automatiquement à tous les clients (ou à un échantillon au hasard) et regarder aussi les réclamations et les recontacts", "Supprimer toutes les enquêtes", "Donner la prime à tout le monde"]),
                1,
                t("When a measure becomes a target it can be gamed; collect it fairly and balance it with other measures.", "Quand une mesure devient un objectif, elle peut être truquée ; recueillez-la honnêtement et équilibrez-la avec d'autres mesures."),
              ),
            ],
          },
        ],
      },
      {
        id: "measuring-vocabulary",
        title: t("Vocabulary", "Vocabulaire"),
        lessons: [
          {
            id: "measuring-glossary",
            title: t("Key Terms: Measuring Service", "Les mots clés : mesurer le service"),
            minutes: 7,
            blocks: [
              glossary(t("Glossary", "Glossaire"), [
                ["CSAT (customer satisfaction score)", "CSAT (score de satisfaction client)", "Share of satisfied answers (4 or 5 out of 5) after an interaction.", "Part des réponses satisfaites (4 ou 5 sur 5) après une interaction."],
                ["NPS (Net Promoter Score)", "NPS (Net Promoter Score)", "Percentage of promoters (9–10) minus percentage of detractors (0–6), from −100 to +100.", "Pourcentage de promoteurs (9–10) moins pourcentage de détracteurs (0–6), de −100 à +100."],
                ["promoter / passive / detractor", "promoteur / passif / détracteur", "NPS groups: 9–10, 7–8 and 0–6.", "Les groupes du NPS : 9–10, 7–8 et 0–6."],
                ["customer effort score (CES)", "score d'effort client (CES)", "How easy it was for the customer to get the problem solved.", "La facilité pour le client de faire régler son problème."],
                ["voice of the customer", "voix du client", "What customers say in their own words: comments, complaints, suggestions.", "Ce que disent les clients avec leurs mots : commentaires, réclamations, suggestions."],
                ["first-contact resolution (FCR)", "résolution au premier contact (FCR)", "Share of problems solved in the first contact, without a call back.", "Part des problèmes réglés dès le premier contact, sans rappel."],
                ["average handle time (AHT)", "durée moyenne de traitement (DMT)", "Average time spent per contact, including hold and after-contact work.", "Temps moyen passé par contact, attente et travail après le contact compris."],
                ["first response time", "délai de première réponse", "Time until the customer gets a first human answer.", "Temps avant la première réponse humaine au client."],
                ["resolution time", "délai de résolution", "Time until the problem is solved.", "Temps avant que le problème soit réglé."],
                ["backlog", "stock en attente (backlog)", "The number of open cases not yet solved.", "Le nombre de dossiers ouverts pas encore réglés."],
                ["abandonment rate", "taux d'abandon", "Share of callers who hang up before reaching an agent.", "Part des appelants qui raccrochent avant d'atteindre un agent."],
                ["service level agreement (SLA)", "accord de niveau de service (SLA)", "A written, measurable service level with a target and a time.", "Un niveau de service écrit et mesurable avec un objectif et un délai."],
                ["key performance indicator (KPI)", "indicateur clé de performance (KPI)", "One of the few measures that show whether service is on track.", "L'une des quelques mesures qui montrent si le service est sur la bonne voie."],
                ["dashboard", "tableau de bord", "One page showing the KPIs, targets and trends.", "Une page qui montre les indicateurs, les objectifs et les tendances."],
              ]),
              tip(t("Learn the formulas: CSAT, NPS, FCR and abandonment rate are all simple percentages.", "Apprenez les formules : CSAT, NPS, FCR et taux d'abandon sont tous de simples pourcentages.")),
              vocabCheck(
                t("Every Monday, a service manager in Garoua prints one page with five numbers: CSAT, FCR, first response time, open tickets and the top complaint, each with its target and an arrow up or down.", "Chaque lundi, un responsable du service à Garoua imprime une page avec cinq chiffres : CSAT, FCR, délai de première réponse, tickets ouverts et première réclamation, chacun avec son objectif et une flèche vers le haut ou le bas."),
                t("What is this page, and what does it show?", "Qu'est-ce que cette page, et que montre-t-elle ?"),
                t(["A complaint log: every complaint in detail", "A dashboard: the key performance indicators, targets and trends on one page", "An SLA: a contract with a client", "A ticket: one customer case"], ["Un registre des réclamations : chaque réclamation en détail", "Un tableau de bord : les indicateurs clés, les objectifs et les tendances sur une page", "Un SLA : un contrat avec un client", "Un ticket : un dossier client"]),
                1,
                t("A one-page view of KPIs, targets and trends is a dashboard.", "Une vue d'une page des indicateurs, des objectifs et des tendances, c'est un tableau de bord."),
              ),
              exercise({
                title: t("Build your first service dashboard", "Construire votre premier tableau de bord du service"),
                situation: t("Your team (or a service you know) has no regular measures.", "Votre équipe (ou un service que vous connaissez) n'a pas de mesures régulières."),
                diagnose: t(["List what you can count today without new tools: contacts per day, repeat contacts, complaints, waiting time, answers to one survey question."], ["Listez ce que vous pouvez compter dès aujourd'hui sans nouvel outil : contacts par jour, recontacts, réclamations, attente, réponses à une question d'enquête."]),
                plan: t(["Choose five KPIs, a realistic target for each, and who counts what."], ["Choisissez cinq indicateurs, un objectif réaliste pour chacun, et qui compte quoi."]),
                act: t(["Count for four weeks on paper or in a spreadsheet, and review it with the team each week."], ["Comptez pendant quatre semaines sur papier ou dans un tableur, et relisez-le chaque semaine avec l'équipe."]),
                measure: t(["Write which action each week's numbers led to, and whether the trend changed."], ["Notez à quelle action les chiffres de chaque semaine ont mené, et si la tendance a changé."]),
              }),
            ],
          },
        ],
      },
    ],
    questions: [
      // satisfaction
      mc("satisfaction", "easy", t("What does CSAT usually measure?", "Que mesure en général le CSAT ?"), t(["Loyalty to the whole relationship", "Satisfaction with one interaction or service", "The length of calls", "The number of staff"], ["La fidélité à toute la relation", "La satisfaction après une interaction ou un service", "La durée des appels", "Le nombre d'employés"]), 1, t("CSAT is asked right after an interaction.", "Le CSAT se demande juste après une interaction.")),
      num("satisfaction", "medium", t("200 customers answered an NPS survey: 90 promoters, 60 passives and 50 detractors. What is the NPS? (Answer as a number, for example 30.)", "200 clients ont répondu à une enquête NPS : 90 promoteurs, 60 passifs et 50 détracteurs. Quel est le NPS ? (Répondez par un nombre, par exemple 30.)"), 20, 0, t("Promoters 45% − detractors 25% = 20.", "Promoteurs 45 % − détracteurs 25 % = 20.")),
      num("satisfaction", "medium", t("400 customers rated a branch visit from 1 to 5; 300 gave 4 or 5. What is the CSAT in percent? (Answer as a number.)", "400 clients ont noté une visite en agence de 1 à 5 ; 300 ont donné 4 ou 5. Quel est le CSAT en pourcentage ? (Répondez par un nombre.)"), 75, 0, t("300 ÷ 400 × 100 = 75.", "300 ÷ 400 × 100 = 75.")),
      tf("satisfaction", "medium", t("In NPS, passives (7 or 8) are subtracted from promoters.", "Dans le NPS, les passifs (7 ou 8) sont soustraits des promoteurs."), false, t("Only detractors (0–6) are subtracted; passives count in the total only.", "Seuls les détracteurs (0–6) sont soustraits ; les passifs ne comptent que dans le total.")),
      scn("satisfaction", "medium", t("A hotel in Kribi has a CSAT of 88%, but many comments say \"breakfast cold\" and \"wifi weak\".", "Un hôtel de Kribi a un CSAT de 88 %, mais beaucoup de commentaires disent « petit-déjeuner froid » et « wifi faible »."), t("What should the manager do?", "Que doit faire le responsable ?"), t(["Nothing: 88% is good", "Act on the repeated comments (breakfast and wifi) and track whether they decrease", "Stop collecting comments", "Ask only regular guests"], ["Rien : 88 %, c'est bien", "Agir sur les commentaires répétés (petit-déjeuner et wifi) et suivre s'ils diminuent", "Arrêter de recueillir les commentaires", "N'interroger que les habitués"]), 1, t("The score says how much; the voice of the customer says what to fix.", "La note dit combien ; la voix du client dit quoi corriger.")),
      vocab("satisfaction", "medium", t("A clinic reads 150 written comments from patients and finds that the word \"waiting\" appears in 60 of them.", "Une clinique lit 150 commentaires écrits de patients et trouve le mot « attente » dans 60 d'entre eux."), t("What is the clinic listening to, and what is it?", "Qu'écoute la clinique, et qu'est-ce que c'est ?"), t(["The voice of the customer: what customers say in their own words", "Average handle time: time per contact", "An SLA: a written promise", "The backlog: open cases"], ["La voix du client : ce que disent les clients avec leurs mots", "La durée moyenne de traitement : le temps par contact", "Un SLA : une promesse écrite", "Le stock en attente : les dossiers ouverts"]), 0, t("Customers' own words are the voice of the customer; they explain the scores.", "Les mots des clients sont la voix du client ; ils expliquent les notes.")),
      vocab("satisfaction", "hard", t("In an NPS survey, a customer gives 8 out of 10. She is satisfied but says a cheaper competitor has just opened nearby.", "Dans une enquête NPS, une cliente donne 8 sur 10. Elle est satisfaite mais dit qu'un concurrent moins cher vient d'ouvrir à côté."), t("Which group is she in, and what does it mean?", "Dans quel groupe est-elle, et que signifie-t-il ?"), t(["A promoter: loyal and recommends you", "A passive: satisfied but could leave", "A detractor: unhappy and may speak badly of you", "An internal customer: a colleague"], ["Une promotrice : fidèle et vous recommande", "Une passive : satisfaite mais pourrait partir", "Une détractrice : mécontente et peut dire du mal de vous", "Une cliente interne : une collègue"]), 1, t("7 and 8 are passives: satisfied but not loyal, so at risk of leaving.", "7 et 8 sont des passifs : satisfaits mais pas fidèles, donc susceptibles de partir.")),
      ms("satisfaction", "medium", t("Which make a good satisfaction survey? Select all that apply.", "Qu'est-ce qui fait une bonne enquête de satisfaction ? Choisissez toutes les bonnes réponses."), t(["Asked soon after the interaction", "Short: one score and one open question", "Only in one language for everyone", "Followed by calls to unhappy customers"], ["Posée peu après l'interaction", "Courte : une note et une question ouverte", "Dans une seule langue pour tous", "Suivie d'appels aux clients mécontents"]), [0, 1, 3], t("Ask in the customer's language.", "Demandez dans la langue du client.")),
      // operations
      num("operations", "medium", t("A bank's call centre handled 500 problems this week; 350 were solved in the first contact. What is the first-contact resolution rate in percent? (Answer as a number.)", "Le centre d'appels d'une banque a traité 500 problèmes cette semaine ; 350 ont été réglés au premier contact. Quel est le taux de résolution au premier contact en pourcentage ? (Répondez par un nombre.)"), 70, 0, t("350 ÷ 500 × 100 = 70.", "350 ÷ 500 × 100 = 70.")),
      mc("operations", "easy", t("What does a growing backlog mean?", "Que signifie un stock en attente qui grandit ?"), t(["The team is solving more than it receives", "More cases come in than the team solves", "Customers are happier", "There are fewer complaints"], ["L'équipe règle plus qu'elle ne reçoit", "Il arrive plus de dossiers que l'équipe n'en règle", "Les clients sont plus contents", "Il y a moins de réclamations"]), 1, t("A rising backlog means demand is above capacity.", "Un stock qui monte signifie que la demande dépasse la capacité.")),
      tf("operations", "medium", t("The lowest possible average handle time is always the best result.", "La durée moyenne de traitement la plus basse possible est toujours le meilleur résultat."), false, t("Rushing creates call-backs; watch handle time with first-contact resolution.", "Presser crée des rappels ; surveillez la durée de traitement avec la résolution au premier contact.")),
      scn("operations", "medium", t("A telecom call centre in Douala has an abandonment rate of 30% at lunchtime. Callers say they hang up to save airtime.", "Un centre d'appels télécom de Douala a un taux d'abandon de 30 % à midi. Les appelants disent qu'ils raccrochent pour économiser leur crédit."), t("What is the best response?", "Quelle est la meilleure réaction ?"), t(["Close the line at lunchtime", "Add staff at lunchtime, announce the waiting time and offer a free call-back", "Make the hold music louder", "Tell callers to call at night"], ["Fermer la ligne à midi", "Renforcer l'équipe à midi, annoncer le temps d'attente et proposer un rappel gratuit", "Mettre la musique d'attente plus fort", "Dire aux appelants d'appeler la nuit"]), 1, t("Staff for the peak and offer call-backs so waiting costs customers nothing.", "Prévoyez le personnel pour la pointe et proposez des rappels pour que l'attente ne coûte rien aux clients.")),
      scn("operations", "hard", t("An insurance company's first-contact resolution is 45%. Agents say they can answer most questions but must send every refund under 10,000 FCFA to head office for approval.", "La résolution au premier contact d'une compagnie d'assurance est de 45 %. Les agents disent pouvoir répondre à la plupart des questions mais doivent envoyer au siège tout remboursement de moins de 10 000 FCFA pour approbation."), t("What is the best change?", "Quel est le meilleur changement ?"), t(["Ask agents to talk faster", "Give agents the authority (with clear rules and checks) to approve small refunds themselves", "Stop giving refunds", "Measure first-contact resolution less often"], ["Demander aux agents de parler plus vite", "Donner aux agents le pouvoir (avec des règles et des contrôles clairs) d'approuver eux-mêmes les petits remboursements", "Ne plus rembourser", "Mesurer moins souvent la résolution au premier contact"]), 1, t("Authority to solve common problems at the first contact is a key driver of FCR.", "Le pouvoir de régler les problèmes courants au premier contact est un levier clé de la FCR.")),
      vocab("operations", "medium", t("A customer sends a WhatsApp message to an online shop at 9:00 and receives the first answer from a person at 9:40.", "Un client envoie un message WhatsApp à une boutique en ligne à 9 h et reçoit la première réponse d'une personne à 9 h 40."), t("Which measure is 40 minutes here, and what does it mean?", "Quelle mesure vaut ici 40 minutes, et que signifie-t-elle ?"), t(["Resolution time: time until the problem is solved", "First response time: time until the first human answer", "Average handle time: average time per contact", "Abandonment rate: customers who leave"], ["Le délai de résolution : le temps avant que le problème soit réglé", "Le délai de première réponse : le temps avant la première réponse humaine", "La durée moyenne de traitement : le temps moyen par contact", "Le taux d'abandon : les clients qui partent"]), 1, t("The time to the first human answer is the first response time; the problem may not be solved yet.", "Le temps jusqu'à la première réponse humaine est le délai de première réponse ; le problème n'est peut-être pas encore réglé.")),
      vocab("operations", "hard", t("A call centre planner divides the total time agents spent talking, holding and writing notes on calls this week by the number of calls.", "Un planificateur de centre d'appels divise le temps total passé par les agents à parler, mettre en attente et écrire des notes sur les appels de la semaine par le nombre d'appels."), t("What is he calculating, and what is it for?", "Que calcule-t-il, et à quoi cela sert-il ?"), t(["First-contact resolution: problems solved first time", "Average handle time: the average time per contact, used to plan staff", "NPS: willingness to recommend", "The backlog: cases still open"], ["La résolution au premier contact : les problèmes réglés du premier coup", "La durée moyenne de traitement : le temps moyen par contact, utilisé pour prévoir le personnel", "Le NPS : l'envie de recommander", "Le stock en attente : les dossiers encore ouverts"]), 1, t("Total handling time divided by contacts is the average handle time.", "Le temps total de traitement divisé par le nombre de contacts est la durée moyenne de traitement.")),
      ord("operations", "medium", t("Put the steps for reducing a growing backlog in order.", "Remettez dans l'ordre les étapes pour réduire un stock en attente qui grandit."), t(["Find the cause of the extra cases", "Inform waiting customers", "Set priorities: urgent and oldest first", "Add capacity at peak times", "Check every day until it falls"], ["Trouver la cause des dossiers en plus", "Informer les clients en attente", "Fixer les priorités : urgents et plus anciens d'abord", "Renforcer la capacité aux heures de pointe", "Vérifier chaque jour jusqu'à la baisse"]), t("Cause, inform, prioritise, add capacity, check.", "Cause, information, priorités, renfort, vérification.")),
      // slas
      mc("slas", "easy", t("What must a good SLA include?", "Que doit contenir un bon SLA ?"), t(["A slogan", "What is measured, the target and time, how it is measured, and what happens if missed", "Only the price", "The names of happy customers"], ["Un slogan", "Ce qui est mesuré, l'objectif et le délai, la façon de mesurer, et ce qui se passe en cas d'échec", "Seulement le prix", "Les noms de clients contents"]), 1, t("Measure, target, method and consequence.", "Mesure, objectif, méthode et conséquence.")),
      num("slas", "hard", t("An SLA says 80% of calls must be answered within 30 seconds. This week, 1,200 calls came in and 900 were answered within 30 seconds. By how many percentage points did the team miss the target? (Answer as a number.)", "Un SLA dit que 80 % des appels doivent être décrochés en moins de 30 secondes. Cette semaine, 1 200 appels sont arrivés et 900 ont été décrochés en moins de 30 secondes. De combien de points l'équipe a-t-elle manqué l'objectif ? (Répondez par un nombre.)"), 5, 0, t("900 ÷ 1,200 = 75%; 80 − 75 = 5 points.", "900 ÷ 1 200 = 75 % ; 80 − 75 = 5 points.")),
      tf("slas", "medium", t("An honest \"3 working days\" that is kept is better than a \"24 hours\" promise that is often missed.", "Un « 3 jours ouvrables » honnête et tenu vaut mieux qu'une promesse de « 24 heures » souvent manquée."), true, t("Reliability builds trust; broken promises destroy it.", "La fiabilité construit la confiance ; les promesses non tenues la détruisent.")),
      scn("slas", "medium", t("Every agent in a team misses the first-response target on WhatsApp at weekends, when only one agent works.", "Tous les agents d'une équipe manquent l'objectif de première réponse sur WhatsApp le week-end, quand un seul agent travaille."), t("What should the manager conclude?", "Que doit conclure le responsable ?"), t(["All the agents are lazy", "It is a staffing problem: adjust weekend staffing, use an away message with hours, or set a realistic weekend target", "Remove the target", "Close WhatsApp at weekends without telling customers"], ["Tous les agents sont paresseux", "C'est un problème d'effectif : ajuster l'équipe du week-end, utiliser un message d'absence avec les horaires, ou fixer un objectif réaliste pour le week-end", "Supprimer l'objectif", "Fermer WhatsApp le week-end sans prévenir"]), 1, t("When everyone misses, look at the system, not individuals.", "Quand tout le monde échoue, regardez le système, pas les personnes.")),
      scn("slas", "hard", t("A ticket under a 5-day resolution SLA is on day 4, still waiting for a part from a supplier in Douala.", "Un ticket soumis à un SLA de résolution de 5 jours en est au jour 4, toujours en attente d'une pièce d'un fournisseur de Douala."), t("What should the agent do now?", "Que doit faire l'agent maintenant ?"), t(["Wait for day 6", "Escalate before the deadline, inform the customer of the new expected date and the reason, and offer an interim solution if possible", "Close the ticket to protect the SLA", "Change the ticket's date"], ["Attendre le jour 6", "Faire l'escalade avant l'échéance, informer le client de la nouvelle date prévue et de la raison, et proposer une solution provisoire si possible", "Clore le ticket pour protéger le SLA", "Changer la date du ticket"]), 1, t("Escalate before an SLA is missed and keep the customer informed; never falsify records.", "Faites l'escalade avant le dépassement du SLA et informez le client ; ne falsifiez jamais les données.")),
      vocab("slas", "medium", t("A service team chooses five numbers to follow every week (CSAT, FCR, first response time, backlog and abandonment rate) because they show whether service is on track.", "Une équipe de service choisit cinq chiffres à suivre chaque semaine (CSAT, FCR, délai de première réponse, stock en attente et taux d'abandon) parce qu'ils montrent si le service est sur la bonne voie."), t("What are these five numbers, and what are they?", "Que sont ces cinq chiffres, et qu'est-ce que c'est ?"), t(["Tickets: customer cases", "Key performance indicators (KPIs): the few measures that show whether service is on track", "SLAs: contracts with clients", "Canned responses: prepared answers"], ["Des tickets : des dossiers clients", "Des indicateurs clés de performance (KPI) : les quelques mesures qui montrent si le service est sur la bonne voie", "Des SLA : des contrats avec les clients", "Des réponses types : des réponses préparées"]), 1, t("A few chosen measures followed regularly are KPIs; an SLA is a written promise with a target.", "Quelques mesures choisies et suivies régulièrement sont des KPI ; un SLA est une promesse écrite avec un objectif.")),
      vocab("slas", "hard", t("To win a bonus, an agent closes tickets as soon as she answers, even when nothing is solved. Her \"tickets closed\" number is the best in the team, but customers call back.", "Pour gagner une prime, une agente clôt les tickets dès qu'elle répond, même quand rien n'est réglé. Son nombre de « tickets clos » est le meilleur de l'équipe, mais les clients rappellent."), t("Which trap is this, and what does it mean?", "De quel piège s'agit-il, et que signifie-t-il ?"), t(["Root cause analysis: finding why problems happen", "Gaming the measure: chasing the number instead of the customer once a measure becomes a target", "An SLA: a written service level", "Omnichannel: the same answer everywhere"], ["L'analyse des causes : trouver pourquoi les problèmes arrivent", "Truquer la mesure : courir après le chiffre au lieu du client quand une mesure devient un objectif", "Un SLA : un niveau de service écrit", "L'omnicanal : la même réponse partout"]), 1, t("Closing unsolved tickets to raise a number is gaming the measure; balance it with FCR and reopened tickets.", "Clore des tickets non réglés pour faire monter un chiffre, c'est truquer la mesure ; équilibrez-la avec la FCR et les tickets rouverts.")),
      ms("slas", "medium", t("Which are measurement traps? Select all that apply.", "Lesquels sont des pièges de mesure ? Choisissez toutes les bonnes réponses."), t(["Following thirty KPIs nobody reads", "Looking only at averages", "Reviewing the dashboard with the team every week", "Measuring without ever acting"], ["Suivre trente indicateurs que personne ne lit", "Ne regarder que les moyennes", "Relire le tableau de bord avec l'équipe chaque semaine", "Mesurer sans jamais agir"]), [0, 1, 3], t("Weekly team review is good practice; the others are traps.", "La revue hebdomadaire en équipe est une bonne pratique ; les autres sont des pièges.")),
    ],
  };
}
