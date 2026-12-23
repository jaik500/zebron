import { kit } from "../kit.mjs";

export default function build(language) {
  const { t, text, tip, check, mc, ms, ord, tf, scenarioCheck, scn, vocab, vocabCheck, glossary, exercise, videos } = kit(language);
  return {
    order: 7,
    id: "customer-service-recovery-leadership",
    title: t("Service Recovery, Loyalty and Leading a Service Team", "Reconquête, fidélisation et direction d'une équipe de service"),
    summary: t(
      "Course 7 of 7 in the Zebron Customer Service Program. Winning customers back after a failure, keeping them loyal (churn, retention, lifetime value), and building and leading a service team: hiring, training, coaching, staffing, quality and wellbeing.",
      "Cours 7 sur 7 du programme Zebron Service client. Regagner les clients après un échec, les fidéliser (attrition, rétention, valeur vie client), et construire et diriger une équipe de service : recrutement, formation, coaching, effectifs, qualité et bien-être.",
    ),
    description: t(
      "Every business fails sometimes. What customers remember is how you put it right. This course teaches service recovery (and why a well-handled failure can make customers more loyal), how to measure and reduce churn, the value of a loyal customer, loyalty programmes that work in Cameroon, and how to win back customers you lost. The second half is for supervisors and managers: hiring for attitude, training and coaching, planning staff for peaks, giving agents the power to act, monitoring quality fairly, preventing burnout and building a service culture.\n\nIt ends with a glossary in English and French and vocabulary scenarios. After this course, take the certification exam.",
      "Toute entreprise échoue parfois. Ce dont les clients se souviennent, c'est de la façon dont vous avez réparé. Ce cours enseigne le rattrapage de service, ou reconquête (et pourquoi un échec bien traité peut rendre les clients plus fidèles), comment mesurer et réduire l'attrition, la valeur d'un client fidèle, les programmes de fidélité qui marchent au Cameroun, et comment regagner les clients perdus. La seconde moitié s'adresse aux superviseurs et aux responsables : recruter pour l'attitude, former et accompagner, prévoir le personnel pour les pointes, donner aux agents le pouvoir d'agir, contrôler la qualité équitablement, prévenir l'épuisement et construire une culture de service.\n\nIl se termine par un glossaire en français et en anglais et par du vocabulaire en situation. Après ce cours, passez l'examen de certification.",
    ),
    level: "advanced",
    cover: "teal",
    outcomes: t(
      [
        "Recover from service failures in a way that rebuilds trust",
        "Measure churn and retention and explain customer lifetime value",
        "Design simple loyalty actions and win back lost customers",
        "Hire, train, coach and plan a service team",
        "Monitor quality fairly, empower agents and protect their wellbeing",
      ],
      [
        "Réparer un échec de service de façon à reconstruire la confiance",
        "Mesurer l'attrition et la rétention et expliquer la valeur vie client",
        "Concevoir des actions de fidélité simples et regagner les clients perdus",
        "Recruter, former, accompagner et planifier une équipe de service",
        "Contrôler la qualité équitablement, donner du pouvoir aux agents et protéger leur bien-être",
      ],
    ),
    skills: t(
      ["Service recovery", "Customer retention", "Loyalty programmes", "Team leadership", "Coaching and quality"],
      ["Rattrapage de service", "Rétention des clients", "Programmes de fidélité", "Direction d'équipe", "Coaching et qualité"],
    ),
    quiz: {
      name: t("Customer Service 7: Recovery, Loyalty and Leadership", "Service client 7 : reconquête, fidélisation et direction"),
      slug: "customer-service-recovery-leadership",
      description: t("Service recovery, churn and retention, lifetime value, loyalty, win-back, hiring, coaching, staffing, quality and team wellbeing.", "Rattrapage de service, attrition et rétention, valeur vie client, fidélité, reconquête, recrutement, coaching, effectifs, qualité et bien-être de l'équipe."),
      tags: t(["customer service", "service recovery", "loyalty", "leadership"], ["service client", "reconquête", "fidélisation", "management"]),
    },
    topics: [
      { key: "recovery", name: t("Service recovery", "Le rattrapage de service"), description: t("Putting failures right, the recovery paradox, apologies and remedies.", "Réparer les échecs, le paradoxe de la reconquête, les excuses et les remèdes.") },
      { key: "loyalty", name: t("Loyalty and retention", "Fidélité et rétention"), description: t("Churn, retention, lifetime value, loyalty programmes and win-back.", "Attrition, rétention, valeur vie client, programmes de fidélité et reconquête des clients perdus.") },
      { key: "leadership", name: t("Leading a service team", "Diriger une équipe de service"), description: t("Hiring, training, coaching, staffing, empowerment, quality monitoring and wellbeing.", "Recrutement, formation, coaching, effectifs, pouvoir d'agir, contrôle qualité et bien-être.") },
    ],
    modules: [
      {
        id: "service-recovery",
        title: t("Service Recovery", "Le rattrapage de service"),
        lessons: [
          {
            id: "recovery-basics",
            title: t("Putting Failures Right", "Réparer les échecs"),
            minutes: 8,
            blocks: [
              ...videos(7),
              text(t(`
                ## What service recovery is

                **Service recovery** (*rattrapage de service* or *reconquête après un incident*) is what a business does after it has failed a customer, to **fix the problem and rebuild the relationship**. It goes further than handling a complaint: it aims to leave the customer more confident than before the failure.

                ## The recovery paradox

                Research has often found that a customer whose problem was solved **quickly, fairly and warmly** can end up more loyal than a customer who never had a problem. This is called the **service recovery paradox** (*paradoxe de la reconquête*). It does not mean you should fail on purpose: it works only when recovery is excellent, and repeated failures destroy trust whatever you do.

                ## Five steps of recovery

                1. **Acknowledge and apologise** sincerely, as soon as you know, even before the customer complains if you can (for example, an SMS to all customers hit by an outage).
                2. **Fix the problem fast**, or give a clear plan and time.
                3. **Make amends** in proportion: compensation where the customer lost money, time or face (course 3).
                4. **Follow up** to check the customer is satisfied.
                5. **Fix the cause** so it does not happen again, and tell customers what you changed.

                Speed matters: the longer a customer waits for recovery, the less it works.
              `, `
                ## Ce qu'est le rattrapage de service

                Le **rattrapage de service** ou la **reconquête après un incident** (*service recovery*) est ce que fait une entreprise après avoir déçu un client, pour **régler le problème et reconstruire la relation**. C'est plus que traiter une réclamation : le but est que le client ait plus confiance qu'avant l'échec.

                ## Le paradoxe de la reconquête

                Des études ont souvent montré qu'un client dont le problème a été réglé **vite, équitablement et chaleureusement** peut devenir plus fidèle qu'un client qui n'a jamais eu de problème. C'est le **paradoxe de la reconquête** (*service recovery paradox*). Cela ne veut pas dire qu'il faut échouer exprès : cela ne marche que si le rattrapage est excellent, et les échecs répétés détruisent la confiance quoi que vous fassiez.

                ## Cinq étapes du rattrapage

                1. **Reconnaître et s'excuser** sincèrement, dès que vous savez, si possible avant même que le client se plaigne (par exemple, un SMS à tous les clients touchés par une panne).
                2. **Régler vite le problème**, ou donner un plan et un délai clairs.
                3. **Réparer** de façon proportionnée : un dédommagement quand le client a perdu de l'argent, du temps ou la face (cours 3).
                4. **Faire un suivi** pour vérifier que le client est satisfait.
                5. **Corriger la cause** pour que cela ne se reproduise pas, et dire aux clients ce que vous avez changé.

                La rapidité compte : plus le client attend le rattrapage, moins il marche.
              `)),
              tip(t("When you know customers are affected by a failure, tell them before they find out themselves.", "Quand vous savez que des clients sont touchés par un échec, dites-le-leur avant qu'ils le découvrent eux-mêmes.")),
              check(
                t("What is the service recovery paradox?", "Qu'est-ce que le paradoxe de la reconquête ?"),
                t(["Failing on purpose to look good", "A customer whose problem was solved quickly and warmly can become more loyal than one who never had a problem", "Recovery never works", "Customers always leave after a failure"], ["Échouer exprès pour bien paraître", "Un client dont le problème a été réglé vite et chaleureusement peut devenir plus fidèle qu'un client qui n'a jamais eu de problème", "Le rattrapage ne marche jamais", "Les clients partent toujours après un échec"]),
                1,
                t("Excellent recovery can increase loyalty; repeated failures do not.", "Un excellent rattrapage peut accroître la fidélité ; les échecs répétés, non."),
              ),
              scenarioCheck(
                t("A pay-TV company in Cameroon had a 6-hour signal outage during a national team football match. Thousands of subscribers are angry on social media.", "Une société de télévision payante au Cameroun a eu une coupure de signal de 6 heures pendant un match de l'équipe nationale. Des milliers d'abonnés sont en colère sur les réseaux sociaux."),
                t("What is the best recovery plan?", "Quel est le meilleur plan de rattrapage ?"),
                t(["Say nothing and wait for the anger to pass", "Apologise publicly and quickly, explain the cause, restore the signal, offer affected subscribers fair compensation (for example extra days) and explain what will prevent it next time", "Blame the weather", "Offer compensation only to those who complain loudest"], ["Ne rien dire et attendre que la colère passe", "S'excuser publiquement et vite, expliquer la cause, rétablir le signal, offrir aux abonnés touchés un dédommagement juste (par exemple des jours en plus) et expliquer ce qui l'évitera la prochaine fois", "Accuser la météo", "Dédommager seulement ceux qui crient le plus fort"]),
                1,
                t("Fast apology, fix, fair compensation for all affected and a fix of the cause: full recovery.", "Excuses rapides, réparation, dédommagement juste pour tous les touchés et correction de la cause : un rattrapage complet."),
              ),
            ],
          },
        ],
      },
      {
        id: "loyalty-retention",
        title: t("Loyalty and Retention", "Fidélité et rétention"),
        lessons: [
          {
            id: "churn-retention-value",
            title: t("Churn, Retention and Customer Lifetime Value", "Attrition, rétention et valeur vie client"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Churn and retention

                **Churn** (*attrition*, *taux de départ*) is the share of customers who **stop** buying or using your service over a period. **Retention** (*rétention* or *fidélisation*) is the share who **stay**.

                **Churn rate = customers lost during the period ÷ customers at the start × 100.**

                Example: a gym in Bonapriso had 400 members in January; 60 left by the end of March: churn = 60 ÷ 400 × 100 = **15%** for the quarter, retention **85%**.

                ## Why keeping customers pays

                Winning a new customer usually costs more than keeping an existing one (advertising, discounts, time). A loyal customer buys more over time, costs less to serve, and recommends you.

                **Customer lifetime value** (CLV; *valeur vie client*) estimates how much a customer brings over the whole relationship. A simple estimate: average spend per visit × visits per year × years as a customer. A family that spends 15,000 FCFA a week at a supermarket for 5 years is worth about 15,000 × 52 × 5 = **3,900,000 FCFA** in sales. Losing them over one bad answer is very expensive.

                ## Signs a customer may leave

                Fewer visits or purchases, repeated complaints, an unanswered problem, a competitor's offer, a detractor score in a survey. Watch for them and act early: a call, a solution, a sincere word.
              `, `
                ## Attrition et rétention

                L'**attrition** ou **taux de départ** (*churn*) est la part des clients qui **arrêtent** d'acheter ou d'utiliser votre service sur une période. La **rétention** ou **fidélisation** (*retention*) est la part de ceux qui **restent**.

                **Taux d'attrition = clients perdus sur la période ÷ clients au début × 100.**

                Exemple : une salle de sport de Bonapriso avait 400 membres en janvier ; 60 sont partis fin mars : attrition = 60 ÷ 400 × 100 = **15 %** sur le trimestre, rétention **85 %**.

                ## Pourquoi garder les clients rapporte

                Gagner un nouveau client coûte en général plus que garder un client existant (publicité, remises, temps). Un client fidèle achète plus avec le temps, coûte moins à servir et vous recommande.

                La **valeur vie client** (*customer lifetime value*, CLV) estime ce qu'un client rapporte sur toute la relation. Une estimation simple : dépense moyenne par visite × visites par an × années de relation. Une famille qui dépense 15 000 FCFA par semaine dans un supermarché pendant 5 ans représente environ 15 000 × 52 × 5 = **3 900 000 FCFA** de ventes. La perdre pour une mauvaise réponse coûte très cher.

                ## Les signes qu'un client peut partir

                Moins de visites ou d'achats, des réclamations répétées, un problème sans réponse, l'offre d'un concurrent, une note de détracteur dans une enquête. Surveillez-les et agissez tôt : un appel, une solution, un mot sincère.
              `)),
              tip(t("Make a list of your 20 best customers and call any who has not bought for a month.", "Faites la liste de vos 20 meilleurs clients et appelez ceux qui n'ont rien acheté depuis un mois.")),
              check(
                t("A business had 500 customers at the start of the year and lost 50 during the year. What is its churn rate?", "Une entreprise avait 500 clients au début de l'année et en a perdu 50 pendant l'année. Quel est son taux d'attrition ?"),
                t(["5%", "10%", "50%", "90%"], ["5 %", "10 %", "50 %", "90 %"]),
                1,
                t("50 ÷ 500 × 100 = 10%; retention is 90%.", "50 ÷ 500 × 100 = 10 % ; la rétention est de 90 %."),
              ),
              vocabCheck(
                t("A telecom notices that, out of 10,000 subscribers in a town, 1,200 stopped using their SIM over six months, many after unsolved network complaints.", "Un opérateur remarque que, sur 10 000 abonnés d'une ville, 1 200 ont arrêté d'utiliser leur SIM en six mois, beaucoup après des réclamations réseau non réglées."),
                t("Which concept is this, and what does it mean?", "De quel concept s'agit-il, et que signifie-t-il ?"),
                t(["Retention: customers who stay", "Churn: the share of customers who stop using the service over a period", "NPS: willingness to recommend", "Backlog: open tickets"], ["La rétention : les clients qui restent", "L'attrition : la part des clients qui arrêtent d'utiliser le service sur une période", "Le NPS : l'envie de recommander", "Le stock en attente : les tickets ouverts"]),
                1,
                t("Customers leaving over a period is churn (here 12%); retention is the 88% who stayed.", "Les clients qui partent sur une période, c'est l'attrition (ici 12 %) ; la rétention, ce sont les 88 % restés."),
              ),
            ],
          },
          {
            id: "loyalty-win-back",
            title: t("Loyalty Programmes and Winning Customers Back", "Programmes de fidélité et reconquête des clients perdus"),
            minutes: 7,
            blocks: [
              text(t(`
                ## Loyalty that works

                Loyalty is earned by **reliable service** first. A **loyalty programme** (*programme de fidélité*) can add to it, never replace it. Simple ideas that work in Cameroon:

                - A **stamp card**: the tenth haircut, wash or meal free.
                - **Points** on purchases, exchanged for products or airtime.
                - **Recognition:** greeting regulars by name, remembering their order, a small *cadeau* at festive times.
                - **Priority** for loyal customers where it is fair (a reserved delivery slot), never at the expense of urgent or vulnerable people.
                - **Personalisation:** an SMS or WhatsApp message on a birthday, with permission.

                Keep rules simple, explain them clearly, and keep every promise of the programme: a loyalty card that is refused "because the system is down" creates detractors.

                ## Winning back lost customers

                **Win-back** (*reconquête des clients perdus*) means contacting customers who have left:

                1. Find out **why** they left: ask, listen, do not argue.
                2. If the reason is fixed, **tell them** what changed.
                3. Make a **sincere, simple offer** to return.
                4. Accept a "no" politely: some customers will not come back, and their reasons are lessons.
              `, `
                ## Une fidélité qui marche

                La fidélité se gagne d'abord par un **service fiable**. Un **programme de fidélité** (*loyalty programme*) peut la renforcer, jamais la remplacer. Des idées simples qui marchent au Cameroun :

                - Une **carte à tampons** : la dixième coupe, le dixième lavage ou repas offert.
                - Des **points** sur les achats, échangés contre des produits ou du crédit.
                - La **reconnaissance :** saluer les habitués par leur nom, se souvenir de leur commande, un petit *cadeau* pendant les fêtes.
                - Une **priorité** pour les clients fidèles quand c'est juste (un créneau de livraison réservé), jamais aux dépens des personnes urgentes ou vulnérables.
                - La **personnalisation :** un SMS ou un message WhatsApp d'anniversaire, avec permission.

                Gardez des règles simples, expliquez-les clairement et tenez chaque promesse du programme : une carte de fidélité refusée « parce que le système est en panne » crée des détracteurs.

                ## Regagner les clients perdus

                La **reconquête des clients perdus** (*win-back*) consiste à recontacter les clients partis :

                1. Découvrez **pourquoi** ils sont partis : demandez, écoutez, ne discutez pas.
                2. Si la cause est corrigée, **dites-leur** ce qui a changé.
                3. Faites une **offre sincère et simple** pour revenir.
                4. Acceptez poliment un « non » : certains clients ne reviendront pas, et leurs raisons sont des leçons.
              `)),
              tip(t("Ask permission before adding a customer to SMS or WhatsApp messages, and make it easy to stop.", "Demandez la permission avant d'ajouter un client aux SMS ou messages WhatsApp, et rendez l'arrêt facile.")),
              check(
                t("What comes first in building customer loyalty?", "Qu'est-ce qui vient d'abord pour construire la fidélité ?"),
                t(["A points programme", "Reliable service", "Big discounts", "Daily advertising messages"], ["Un programme de points", "Un service fiable", "De grosses remises", "Des messages publicitaires quotidiens"]),
                1,
                t("Programmes add to loyalty but cannot replace reliable service.", "Les programmes renforcent la fidélité mais ne remplacent pas un service fiable."),
              ),
              vocabCheck(
                t("A car wash in Yaoundé calls customers who have not come for three months, asks why, explains that it now opens on Sundays (the main reason they left), and offers a free interior clean on their next visit.", "Une station de lavage de Yaoundé appelle les clients qui ne sont pas venus depuis trois mois, demande pourquoi, explique qu'elle ouvre désormais le dimanche (la raison principale de leur départ) et offre un nettoyage intérieur gratuit à la prochaine visite."),
                t("What is the car wash doing, and what does it mean?", "Que fait la station de lavage, et que signifie le terme ?"),
                t(["A loyalty programme: rewards for regular customers", "Win-back: contacting lost customers, learning why they left and inviting them back", "Upselling: selling a bigger wash", "Triage: serving by urgency"], ["Un programme de fidélité : des récompenses pour les habitués", "La reconquête des clients perdus : recontacter les clients partis, comprendre pourquoi et les inviter à revenir", "La vente additionnelle : vendre un lavage plus complet", "Le tri : servir par urgence"]),
                1,
                t("Contacting customers who left, fixing the reason and inviting them back is win-back; a loyalty programme rewards customers who stay.", "Recontacter les clients partis, corriger la cause et les inviter à revenir, c'est la reconquête ; un programme de fidélité récompense ceux qui restent."),
              ),
            ],
          },
        ],
      },
      {
        id: "leading-team",
        title: t("Building and Leading a Service Team", "Construire et diriger une équipe de service"),
        lessons: [
          {
            id: "hiring-training-staffing",
            title: t("Hiring, Training and Staffing", "Recruter, former et planifier"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Hire for attitude, train for skill

                Products and procedures can be taught; patience, honesty and care are harder to teach. When hiring service staff, look for:

                - **Attitude:** respect, patience, willingness to help, calm under pressure.
                - **Communication:** clear speech, listening, languages (French, English, Pidgin, local languages useful for your customers).
                - **Reliability and honesty.**

                Use **role plays** in interviews: "A customer says his money has disappeared. Show me what you would say."

                ## Training

                A new agent needs: the products and procedures, the tools (ticketing, knowledge base), the service standards, the complaint method, fraud rules and data protection, and time **shadowing** an experienced colleague. Then regular short refreshers: a 15-minute weekly session on one real case works better than one long annual training.

                ## Staffing for peaks

                **Staffing** (*planification des effectifs*) means having the right number of people at the right time. Use your volume data (course 6): more people at month-end, at la rentrée, at lunchtime, during promotions and after outages; fewer when it is quiet. Plan breaks so counters are never empty at peak times, and train people to cover more than one role.
              `, `
                ## Recruter pour l'attitude, former pour la compétence

                Les produits et les procédures s'apprennent ; la patience, l'honnêteté et l'attention s'apprennent plus difficilement. Pour recruter du personnel de service, cherchez :

                - **L'attitude :** respect, patience, envie d'aider, calme sous la pression.
                - **La communication :** élocution claire, écoute, langues (français, anglais, pidgin, langues locales utiles pour vos clients).
                - **La fiabilité et l'honnêteté.**

                Utilisez des **mises en situation** en entretien : « Un client dit que son argent a disparu. Montrez-moi ce que vous diriez. »

                ## La formation

                Un nouvel agent a besoin : des produits et procédures, des outils (tickets, base de connaissances), des normes de service, de la méthode de traitement des réclamations, des règles anti-fraude et de protection des données, et de temps **en binôme** avec un collègue expérimenté. Puis de courts rappels réguliers : une séance hebdomadaire de 15 minutes sur un cas réel marche mieux qu'une longue formation annuelle.

                ## Prévoir le personnel pour les pointes

                La **planification des effectifs** (*staffing*) consiste à avoir le bon nombre de personnes au bon moment. Servez-vous de vos données de volume (cours 6) : plus de monde en fin de mois, à la rentrée, à midi, pendant les promotions et après les pannes ; moins quand c'est calme. Planifiez les pauses pour que les guichets ne soient jamais vides aux heures de pointe, et formez les gens à tenir plus d'un poste.
              `)),
              tip(t("Every Monday, discuss one real customer case from last week with the team for 15 minutes.", "Chaque lundi, discutez 15 minutes en équipe d'un vrai cas client de la semaine passée.")),
              check(
                t("Why use role plays when hiring service staff?", "Pourquoi utiliser des mises en situation pour recruter du personnel de service ?"),
                t(["To fill time", "To see the candidate's attitude and communication in a real situation", "To test their typing speed", "Because it is required by law"], ["Pour occuper le temps", "Pour voir l'attitude et la communication du candidat dans une situation réelle", "Pour tester sa vitesse de frappe", "Parce que la loi l'exige"]),
                1,
                t("Role plays show how a person really reacts with a customer.", "Les mises en situation montrent comment une personne réagit vraiment face à un client."),
              ),
              scenarioCheck(
                t("A bank branch in Douala has long queues every month-end, while staff take their lunch breaks at the same time at 12:30.", "Une agence bancaire de Douala a de longues files chaque fin de mois, alors que le personnel prend sa pause déjeuner en même temps à 12 h 30."),
                t("What is the best first change?", "Quel est le meilleur premier changement ?"),
                t(["Close at lunchtime", "Stagger breaks, add staff (or open extra counters) at month-end using past volume data, and train back-office staff to help at the counter", "Ask customers to come another day", "Remove the lunch break"], ["Fermer à midi", "Échelonner les pauses, renforcer l'équipe (ou ouvrir des guichets en plus) en fin de mois d'après les volumes passés, et former le personnel du back-office pour aider au guichet", "Demander aux clients de venir un autre jour", "Supprimer la pause déjeuner"]),
                1,
                t("Staffing should follow demand: stagger breaks and plan for known peaks.", "Les effectifs doivent suivre la demande : échelonner les pauses et prévoir les pointes connues."),
              ),
            ],
          },
          {
            id: "coaching-quality-wellbeing",
            title: t("Coaching, Quality, Empowerment and Wellbeing", "Coaching, qualité, pouvoir d'agir et bien-être"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Quality monitoring

                **Quality monitoring** (*contrôle qualité*) checks real interactions against the service standards: listening to recorded calls (with customers informed, as the law and policy require), reading tickets and WhatsApp chats, or using a **mystery shopper** (*client mystère*) who visits as a normal customer. Use a simple checklist: greeting, listening, correct answer, empathy, clear next step, record.

                ## Coaching

                **Coaching** (*accompagnement* or *coaching*) turns quality checks into improvement: one-to-one, regular, private and specific.

                1. Start with what went well.
                2. Pick **one** thing to improve, with a real example.
                3. Ask the agent how they would do it differently; practise it.
                4. Agree on a check in a week.

                Praise in public, correct in private.

                ## Empowerment

                **Empowerment** (*pouvoir d'agir* or *autonomisation*) means giving agents the authority, within clear limits, to solve common problems without asking a manager: a small refund, a free delivery, an exception for an elderly customer. It raises first-contact resolution and agents' pride. Set the limits in writing and trust people.

                ## Wellbeing and burnout

                Service work is emotionally heavy: angry customers, long queues, outages that are not your fault. **Burnout** (*épuisement professionnel*) shows as exhaustion, cynicism and mistakes. Protect your team: real breaks, rotation away from the hardest channels, support after an abusive incident, fair targets, recognition, and a manager who listens.

                ## Service culture

                A **service culture** (*culture de service*) is when everyone, from the guard to the director, believes the customer's experience is their job. Leaders build it by example: they greet customers, answer complaints themselves sometimes, fix the processes agents complain about, and recognise good service.
              `, `
                ## Le contrôle qualité

                Le **contrôle qualité** (*quality monitoring*) compare de vraies interactions aux normes de service : écouter des appels enregistrés (clients informés, comme la loi et la politique de l'entreprise l'exigent), lire des tickets et des discussions WhatsApp, ou faire appel à un **client mystère** (*mystery shopper*) qui se présente comme un client ordinaire. Utilisez une grille simple : accueil, écoute, réponse juste, empathie, prochaine étape claire, enregistrement.

                ## Le coaching

                Le **coaching** ou **accompagnement** transforme les contrôles qualité en progrès : en tête-à-tête, régulier, privé et précis.

                1. Commencez par ce qui s'est bien passé.
                2. Choisissez **un seul** point à améliorer, avec un exemple réel.
                3. Demandez à l'agent comment il ferait autrement ; entraînez-vous.
                4. Convenez d'un point dans une semaine.

                Félicitez en public, corrigez en privé.

                ## Le pouvoir d'agir

                Le **pouvoir d'agir** ou l'**autonomisation** (*empowerment*) consiste à donner aux agents l'autorité, dans des limites claires, de régler les problèmes courants sans demander à un responsable : un petit remboursement, une livraison offerte, une exception pour un client âgé. Cela augmente la résolution au premier contact et la fierté des agents. Écrivez les limites et faites confiance aux personnes.

                ## Bien-être et épuisement

                Le travail de service pèse sur les émotions : clients en colère, longues files, pannes dont vous n'êtes pas responsable. L'**épuisement professionnel** (*burnout*) se voit par la fatigue, le cynisme et les erreurs. Protégez votre équipe : de vraies pauses, une rotation loin des canaux les plus durs, du soutien après un incident abusif, des objectifs justes, de la reconnaissance, et un responsable qui écoute.

                ## La culture de service

                Une **culture de service** (*service culture*), c'est quand chacun, du vigile au directeur, pense que l'expérience du client est son travail. Les dirigeants la construisent par l'exemple : ils saluent les clients, répondent parfois eux-mêmes aux réclamations, corrigent les processus dont les agents se plaignent, et reconnaissent le bon service.
              `)),
              tip(t("In each coaching session, choose only one thing to improve.", "À chaque séance de coaching, ne choisissez qu'un seul point à améliorer.")),
              check(
                t("What is the best rule for feedback to an agent?", "Quelle est la meilleure règle pour un retour à un agent ?"),
                t(["Correct in public, praise in private", "Praise in public, correct in private", "Never give feedback", "Only give feedback once a year"], ["Corriger en public, féliciter en privé", "Féliciter en public, corriger en privé", "Ne jamais faire de retour", "Faire un retour une fois par an"]),
                1,
                t("Public praise motivates; private correction protects dignity.", "Les félicitations en public motivent ; la correction en privé protège la dignité."),
              ),
              vocabCheck(
                t("A supermarket chain's written rule says agents may refund up to 10,000 FCFA or offer free delivery without asking a manager, if they record the reason in the ticket.", "La règle écrite d'une chaîne de supermarchés dit que les agents peuvent rembourser jusqu'à 10 000 FCFA ou offrir la livraison sans demander à un responsable, s'ils notent la raison dans le ticket."),
                t("Which concept is this, and what does it mean?", "De quel concept s'agit-il, et que signifie-t-il ?"),
                t(["Escalation: passing cases to a manager", "Empowerment: giving agents the authority, within clear limits, to solve common problems themselves", "Quality monitoring: checking interactions", "Churn: losing customers"], ["L'escalade : transmettre les dossiers à un responsable", "Le pouvoir d'agir (autonomisation) : donner aux agents l'autorité, dans des limites claires, de régler eux-mêmes les problèmes courants", "Le contrôle qualité : vérifier les interactions", "L'attrition : perdre des clients"]),
                1,
                t("Authority within written limits is empowerment; it reduces escalations and raises first-contact resolution.", "Une autorité dans des limites écrites, c'est le pouvoir d'agir ; il réduit les escalades et augmente la résolution au premier contact."),
              ),
            ],
          },
        ],
      },
      {
        id: "leadership-vocabulary",
        title: t("Vocabulary", "Vocabulaire"),
        lessons: [
          {
            id: "leadership-glossary",
            title: t("Key Terms: Recovery, Loyalty and Leadership", "Les mots clés : reconquête, fidélisation et direction"),
            minutes: 7,
            blocks: [
              glossary(t("Glossary", "Glossaire"), [
                ["service recovery", "rattrapage de service (reconquête)", "Fixing a failure and rebuilding the relationship with the customer.", "Réparer un échec et reconstruire la relation avec le client."],
                ["service recovery paradox", "paradoxe de la reconquête", "A customer whose problem was solved very well can become more loyal than one who never had a problem.", "Un client dont le problème a été très bien réglé peut devenir plus fidèle qu'un client qui n'a jamais eu de problème."],
                ["churn", "attrition (taux de départ)", "The share of customers who stop using the service over a period.", "La part des clients qui arrêtent d'utiliser le service sur une période."],
                ["retention", "rétention (fidélisation)", "The share of customers who stay over a period.", "La part des clients qui restent sur une période."],
                ["customer lifetime value (CLV)", "valeur vie client (CLV)", "What a customer brings over the whole relationship.", "Ce qu'un client rapporte sur toute la relation."],
                ["loyalty programme", "programme de fidélité", "Rewards and recognition for customers who keep buying.", "Des récompenses et une reconnaissance pour les clients qui continuent d'acheter."],
                ["win-back", "reconquête des clients perdus", "Contacting lost customers, learning why they left and inviting them back.", "Recontacter les clients partis, comprendre pourquoi et les inviter à revenir."],
                ["staffing", "planification des effectifs", "Having the right number of people at the right time.", "Avoir le bon nombre de personnes au bon moment."],
                ["shadowing", "travail en binôme", "A new agent learning by working alongside an experienced colleague.", "Un nouvel agent qui apprend en travaillant à côté d'un collègue expérimenté."],
                ["quality monitoring", "contrôle qualité", "Checking real interactions against the service standards.", "Comparer de vraies interactions aux normes de service."],
                ["mystery shopper", "client mystère", "A person who visits or calls as a normal customer to check the service.", "Une personne qui vient ou appelle comme un client ordinaire pour vérifier le service."],
                ["coaching", "coaching (accompagnement)", "Regular, private, specific help for an agent to improve one thing at a time.", "Une aide régulière, privée et précise pour qu'un agent progresse sur un point à la fois."],
                ["empowerment", "pouvoir d'agir (autonomisation)", "Authority, within clear limits, for agents to solve common problems themselves.", "L'autorité, dans des limites claires, pour que les agents règlent eux-mêmes les problèmes courants."],
                ["burnout", "épuisement professionnel", "Exhaustion, cynicism and mistakes after long emotional strain.", "Fatigue, cynisme et erreurs après une longue charge émotionnelle."],
                ["service culture", "culture de service", "When everyone in the organization sees the customer's experience as their job.", "Quand chacun dans l'organisation voit l'expérience du client comme son travail."],
              ]),
              tip(t("You now know about 90 terms of the trade in two languages: revise all seven glossaries before the certification exam.", "Vous connaissez maintenant environ 90 termes du métier dans deux langues : révisez les sept glossaires avant l'examen de certification.")),
              vocabCheck(
                t("A hotel group sends a person, unknown to staff, to book a room by phone, check in and complain about the noise, then report how each step was handled.", "Un groupe hôtelier envoie une personne, inconnue du personnel, réserver une chambre par téléphone, s'enregistrer et se plaindre du bruit, puis rendre compte du traitement de chaque étape."),
                t("Who is this person, and what is the role?", "Qui est cette personne, et quel est son rôle ?"),
                t(["A promoter: a loyal customer who recommends", "A mystery shopper: someone who acts as a normal customer to check the service", "An internal customer: a colleague", "A detractor: an unhappy customer"], ["Un promoteur : un client fidèle qui recommande", "Un client mystère : quelqu'un qui agit comme un client ordinaire pour vérifier le service", "Un client interne : un collègue", "Un détracteur : un client mécontent"]),
                1,
                t("Acting as a normal customer to check the service is the role of a mystery shopper, a quality monitoring tool.", "Agir comme un client ordinaire pour vérifier le service, c'est le rôle du client mystère, un outil de contrôle qualité."),
              ),
              exercise({
                title: t("Plan a service recovery and a team routine", "Préparer un rattrapage et une routine d'équipe"),
                situation: t("Think of the last serious failure in a service you run or know: an outage, a lost order, a wrong charge.", "Pensez au dernier échec sérieux d'un service que vous dirigez ou connaissez : une panne, une commande perdue, une erreur de facturation."),
                diagnose: t(["Who was affected, how did they find out, and how long did recovery take?", "What did customers lose: money, time, face?"], ["Qui a été touché, comment l'a-t-on appris, et combien de temps a pris le rattrapage ?", "Qu'ont perdu les clients : de l'argent, du temps, la face ?"]),
                plan: t(["Write the five recovery steps you would follow next time, with who does what and the cost in FCFA.", "Add one weekly team routine: a 15-minute case review or a coaching slot."], ["Écrivez les cinq étapes de rattrapage que vous suivriez la prochaine fois, avec qui fait quoi et le coût en FCFA.", "Ajoutez une routine d'équipe hebdomadaire : une revue de cas de 15 minutes ou un créneau de coaching."]),
                act: t(["Share the plan with your team or manager and start the routine."], ["Partagez le plan avec votre équipe ou votre responsable et lancez la routine."]),
                measure: t(["After a month: churn of affected customers, NPS or CSAT, and how the team feels."], ["Après un mois : attrition des clients touchés, NPS ou CSAT, et le ressenti de l'équipe."]),
              }),
            ],
          },
        ],
      },
    ],
    questions: [
      // recovery
      mc("recovery", "easy", t("What is service recovery?", "Qu'est-ce que le rattrapage de service ?"), t(["Recovering stolen goods", "Fixing a failure and rebuilding the relationship with the customer", "Recruiting new staff", "Reducing prices"], ["Récupérer des marchandises volées", "Réparer un échec et reconstruire la relation avec le client", "Recruter du personnel", "Baisser les prix"]), 1, t("Recovery goes beyond the fix: it rebuilds trust.", "Le rattrapage va au-delà de la réparation : il reconstruit la confiance.")),
      ord("recovery", "medium", t("Put the steps of service recovery in order.", "Remettez dans l'ordre les étapes du rattrapage de service."), t(["Acknowledge and apologise", "Fix the problem", "Make amends in proportion", "Follow up", "Fix the cause"], ["Reconnaître et s'excuser", "Régler le problème", "Réparer de façon proportionnée", "Faire un suivi", "Corriger la cause"]), t("Apologise, fix, make amends, follow up, prevent.", "S'excuser, régler, réparer, suivre, prévenir.")),
      tf("recovery", "medium", t("Because of the recovery paradox, a business can let failures happen on purpose to build loyalty.", "Grâce au paradoxe de la reconquête, une entreprise peut laisser des échecs arriver exprès pour fidéliser."), false, t("The paradox works only with excellent recovery, and repeated failures destroy trust.", "Le paradoxe ne marche qu'avec un excellent rattrapage, et les échecs répétés détruisent la confiance.")),
      mc("recovery", "medium", t("When is the best time to tell customers about a failure that affects them?", "Quel est le meilleur moment pour informer les clients d'un échec qui les touche ?"), t(["Never", "As soon as you know, if possible before they find out", "After a month", "Only if they complain"], ["Jamais", "Dès que vous le savez, si possible avant qu'ils le découvrent", "Après un mois", "Seulement s'ils se plaignent"]), 1, t("Early, honest information is the first step of recovery.", "Une information rapide et honnête est la première étape du rattrapage.")),
      scn("recovery", "medium", t("A caterer in Yaoundé delivered a wedding order two hours late because the van broke down. The family is furious and the event is over.", "Un traiteur de Yaoundé a livré une commande de mariage avec deux heures de retard parce que la camionnette est tombée en panne. La famille est furieuse et la fête est finie."), t("What is the best recovery?", "Quel est le meilleur rattrapage ?"), t(["Send the invoice as usual", "Visit or call the family, apologise sincerely, offer a significant refund for the lateness, follow up, and arrange a backup vehicle for future events", "Blame the van", "Offer a 2% discount on the next wedding"], ["Envoyer la facture comme d'habitude", "Rendre visite ou appeler la famille, s'excuser sincèrement, offrir un remboursement important pour le retard, faire un suivi, et prévoir un véhicule de secours pour les prochains événements", "Accuser la camionnette", "Offrir 2 % de remise sur le prochain mariage"]), 1, t("A big loss of face needs a sincere, proportionate remedy and a fix of the cause.", "Une grande perte de face demande un remède sincère et proportionné et la correction de la cause.")),
      vocab("recovery", "medium", t("After a hospital lost her test results, a patient was called by the manager, apologised to, retested for free the same day and called again with the results. She now recommends the hospital to everyone.", "Après que l'hôpital a perdu ses résultats d'analyse, une patiente a été appelée par le responsable, a reçu des excuses, a été réanalysée gratuitement le jour même et rappelée avec ses résultats. Elle recommande maintenant l'hôpital à tout le monde."), t("Which concept does her reaction show, and what does it mean?", "Quel concept sa réaction montre-t-elle, et que signifie-t-il ?"), t(["Churn: customers leaving after a failure", "The service recovery paradox: excellent recovery can make a customer more loyal than before", "Upselling: selling more tests", "Triage: urgent cases first"], ["L'attrition : des clients qui partent après un échec", "Le paradoxe de la reconquête : un excellent rattrapage peut rendre un client plus fidèle qu'avant", "La vente additionnelle : vendre plus d'analyses", "Le tri : les cas urgents d'abord"]), 1, t("More loyalty after an excellently handled failure is the service recovery paradox.", "Plus de fidélité après un échec très bien traité, c'est le paradoxe de la reconquête.")),
      vocab("recovery", "hard", t("A bank that wrongly charged 3,000 customers an extra fee sends each one an apology SMS, refunds them within 48 hours, adds a small credit for the trouble and explains the fix in the system.", "Une banque qui a facturé par erreur des frais à 3 000 clients envoie à chacun un SMS d'excuses, les rembourse en 48 heures, ajoute un petit crédit pour le désagrément et explique la correction du système."), t("What is the bank doing, and what does it mean?", "Que fait la banque, et que signifie le terme ?"), t(["A loyalty programme: rewarding regular customers", "Service recovery: fixing a failure and rebuilding the relationship", "Win-back: contacting customers who already left", "Quality monitoring: checking agents' calls"], ["Un programme de fidélité : récompenser les habitués", "Le rattrapage de service : réparer un échec et reconstruire la relation", "La reconquête des clients perdus : recontacter des clients déjà partis", "Le contrôle qualité : vérifier les appels des agents"]), 1, t("Apology, fast fix, amends and prevention after a failure are service recovery; the customers have not left, so it is not win-back.", "Excuses, réparation rapide, compensation et prévention après un échec, c'est le rattrapage de service ; les clients ne sont pas partis, donc ce n'est pas une reconquête de clients perdus.")),
      ms("recovery", "medium", t("Which make service recovery work? Select all that apply.", "Qu'est-ce qui fait marcher un rattrapage de service ? Choisissez toutes les bonnes réponses."), t(["Speed", "A sincere apology", "Fixing the cause", "Waiting for the customer to forget"], ["La rapidité", "Des excuses sincères", "La correction de la cause", "Attendre que le client oublie"]), [0, 1, 2], t("Waiting makes recovery weaker.", "Attendre affaiblit le rattrapage.")),
      // loyalty
      mc("loyalty", "easy", t("What does retention measure?", "Que mesure la rétention ?"), t(["Customers who leave", "Customers who stay over a period", "New customers", "Complaints"], ["Les clients qui partent", "Les clients qui restent sur une période", "Les nouveaux clients", "Les réclamations"]), 1, t("Retention is the share who stay; churn the share who leave.", "La rétention est la part qui reste ; l'attrition la part qui part.")),
      tf("loyalty", "easy", t("Keeping an existing customer usually costs less than winning a new one.", "Garder un client existant coûte en général moins cher que d'en gagner un nouveau."), true, t("Acquisition needs advertising, discounts and time.", "L'acquisition demande de la publicité, des remises et du temps.")),
      mc("loyalty", "medium", t("A customer spends 10,000 FCFA a week at a pharmacy and stays 4 years. Roughly what is her lifetime value in sales?", "Une cliente dépense 10 000 FCFA par semaine dans une pharmacie et reste 4 ans. Quelle est à peu près sa valeur vie client en ventes ?"), t(["40,000 FCFA", "2,080,000 FCFA", "520,000 FCFA", "10,000 FCFA"], ["40 000 FCFA", "2 080 000 FCFA", "520 000 FCFA", "10 000 FCFA"]), 1, t("10,000 × 52 weeks × 4 years = 2,080,000 FCFA.", "10 000 × 52 semaines × 4 ans = 2 080 000 FCFA.")),
      scn("loyalty", "medium", t("A hair salon in Bonamoussadi notices that several regular clients have not come for two months. One posted that she was kept waiting an hour twice.", "Un salon de coiffure de Bonamoussadi remarque que plusieurs clientes habituelles ne sont pas venues depuis deux mois. L'une a publié qu'on l'a fait attendre une heure deux fois."), t("What should the owner do first?", "Que doit faire la propriétaire en premier ?"), t(["Post a big discount for new clients", "Call the regular clients, ask why they stopped coming, fix the waiting problem (appointments) and tell them about it", "Ignore it", "Raise prices"], ["Publier une grosse remise pour les nouvelles clientes", "Appeler les habituées, demander pourquoi elles ne viennent plus, régler le problème d'attente (rendez-vous) et le leur dire", "L'ignorer", "Augmenter les prix"]), 1, t("Listen to lost customers, fix the cause, tell them: that is win-back.", "Écouter les clientes perdues, corriger la cause, le leur dire : c'est la reconquête.")),
      scn("loyalty", "hard", t("A supermarket launches a points card, but the cashiers often say \"the system is down, no points today\". Card members complain more than before.", "Un supermarché lance une carte à points, mais les caissiers disent souvent « le système est en panne, pas de points aujourd'hui ». Les membres se plaignent plus qu'avant."), t("What is the best fix?", "Quelle est la meilleure solution ?"), t(["Stop the programme without telling anyone", "Make sure every promise of the programme is kept: record points manually during outages and add them later, and explain the rule to members", "Give double points to customers who complain", "Tell members to come back when the system works"], ["Arrêter le programme sans prévenir", "Faire en sorte que chaque promesse du programme soit tenue : noter les points à la main pendant les pannes et les ajouter ensuite, et expliquer la règle aux membres", "Donner des points doubles à ceux qui se plaignent", "Dire aux membres de revenir quand le système marche"]), 1, t("A loyalty programme that breaks its promises creates detractors; keep the promise even in outages.", "Un programme de fidélité qui ne tient pas ses promesses crée des détracteurs ; tenez la promesse même en cas de panne.")),
      vocab("loyalty", "medium", t("A bakery stamps a card for every purchase; the tenth bread is free, and the baker greets card holders by name.", "Une boulangerie tamponne une carte à chaque achat ; le dixième pain est offert, et le boulanger salue les porteurs de carte par leur nom."), t("What is this, and what does it mean?", "Qu'est-ce que c'est, et que signifie le terme ?"), t(["Win-back: inviting lost customers back", "A loyalty programme: rewards and recognition for customers who keep buying", "Compensation: making up for a failure", "Upselling: selling bigger loaves"], ["La reconquête : inviter les clients perdus à revenir", "Un programme de fidélité : des récompenses et une reconnaissance pour les clients qui continuent d'acheter", "Le dédommagement : compenser un échec", "La vente additionnelle : vendre de plus gros pains"]), 1, t("Rewards for repeat buying are a loyalty programme; there is no failure to compensate and nobody has left.", "Des récompenses pour les achats répétés, c'est un programme de fidélité ; il n'y a ni échec à compenser ni client parti.")),
      vocab("loyalty", "hard", t("A school supplies shop estimates that a family buying 60,000 FCFA of supplies each rentrée for 8 years of their children's schooling brings about 480,000 FCFA.", "Une librairie scolaire estime qu'une famille qui achète 60 000 FCFA de fournitures à chaque rentrée pendant les 8 ans de scolarité de ses enfants rapporte environ 480 000 FCFA."), t("What has the shop estimated, and what does it mean?", "Qu'a estimé la librairie, et que signifie le terme ?"), t(["Churn: the share of families who leave", "Customer lifetime value: what a customer brings over the whole relationship", "NPS: willingness to recommend", "An SLA: a promised service level"], ["L'attrition : la part des familles qui partent", "La valeur vie client : ce qu'un client rapporte sur toute la relation", "Le NPS : l'envie de recommander", "Un SLA : un niveau de service promis"]), 1, t("Spend per year × years of relationship is customer lifetime value.", "Dépense par an × années de relation, c'est la valeur vie client.")),
      ms("loyalty", "medium", t("Which are signs that a customer may leave? Select all that apply.", "Lesquels sont des signes qu'un client peut partir ? Choisissez toutes les bonnes réponses."), t(["Fewer purchases than usual", "Repeated complaints", "A detractor score in a survey", "Greeting the staff warmly"], ["Moins d'achats que d'habitude", "Des réclamations répétées", "Une note de détracteur dans une enquête", "Saluer chaleureusement le personnel"]), [0, 1, 2], t("Watch for these signs and act early.", "Surveillez ces signes et agissez tôt.")),
      // leadership
      mc("leadership", "easy", t("What does \"hire for attitude, train for skill\" mean?", "Que veut dire « recruter pour l'attitude, former pour la compétence » ?"), t(["Hire only experienced people", "Choose people with the right attitude; products and procedures can be taught", "Never train staff", "Hire friends"], ["N'embaucher que des personnes expérimentées", "Choisir des personnes qui ont la bonne attitude ; les produits et procédures s'apprennent", "Ne jamais former le personnel", "Embaucher des amis"]), 1, t("Attitude is harder to teach than procedures.", "L'attitude s'enseigne plus difficilement que les procédures.")),
      tf("leadership", "medium", t("A short weekly session on one real case usually helps agents more than one long training per year.", "Une courte séance hebdomadaire sur un cas réel aide en général plus les agents qu'une longue formation par an."), true, t("Frequent, practical refreshers stick better.", "Des rappels fréquents et pratiques s'ancrent mieux.")),
      ord("leadership", "medium", t("Put the steps of a coaching session in order.", "Remettez dans l'ordre les étapes d'une séance de coaching."), t(["Start with what went well", "Pick one thing to improve, with an example", "Ask how the agent would do it differently", "Practise it", "Agree on a check in a week"], ["Commencer par ce qui s'est bien passé", "Choisir un point à améliorer, avec un exemple", "Demander comment l'agent ferait autrement", "S'entraîner", "Convenir d'un point dans une semaine"]), t("Positive, one point, ask, practise, check.", "Positif, un seul point, demander, s'entraîner, vérifier.")),
      scn("leadership", "medium", t("A call centre supervisor in Douala sees that one agent, usually excellent, has become cold with customers and makes many mistakes after weeks on the complaints line.", "Une superviseure de centre d'appels à Douala voit qu'un agent, d'habitude excellent, est devenu froid avec les clients et fait beaucoup d'erreurs après des semaines sur la ligne des réclamations."), t("What should she do?", "Que doit-elle faire ?"), t(["Give him a written warning", "Talk with him privately, consider signs of burnout, rotate him to a lighter channel for a while and check his workload and breaks", "Ignore it", "Move him to nights"], ["Lui donner un avertissement écrit", "Lui parler en privé, envisager des signes d'épuisement, le faire passer un temps sur un canal plus léger et vérifier sa charge et ses pauses", "L'ignorer", "Le mettre de nuit"]), 1, t("Cynicism and mistakes after long strain suggest burnout; support and rotation help.", "Le cynisme et les erreurs après une longue tension évoquent l'épuisement ; le soutien et la rotation aident.")),
      scn("leadership", "hard", t("A new service manager in a microfinance network finds that agents must call her for every refund, even 1,000 FCFA. Her phone rings all day and customers wait.", "Une nouvelle responsable du service dans un réseau de microfinance découvre que les agents doivent l'appeler pour chaque remboursement, même de 1 000 FCFA. Son téléphone sonne toute la journée et les clients attendent."), t("What is the best change?", "Quel est le meilleur changement ?"), t(["Stop answering her phone", "Write clear limits (for example refunds up to a set amount, with the reason recorded) that agents can apply themselves, and check a sample each week", "Forbid all refunds", "Ask customers to come back the next day"], ["Ne plus répondre au téléphone", "Écrire des limites claires (par exemple des remboursements jusqu'à un montant fixé, avec la raison notée) que les agents appliquent eux-mêmes, et vérifier un échantillon chaque semaine", "Interdire tous les remboursements", "Demander aux clients de revenir le lendemain"]), 1, t("Empowerment within written limits, with checks, frees the manager and serves customers faster.", "Le pouvoir d'agir dans des limites écrites, avec des contrôles, libère la responsable et sert les clients plus vite.")),
      vocab("leadership", "medium", t("A new teller at a bank spends her first two weeks sitting next to an experienced teller, watching, then serving customers while he watches her.", "Une nouvelle guichetière de banque passe ses deux premières semaines assise à côté d'un guichetier expérimenté, à observer, puis à servir les clients pendant qu'il l'observe."), t("Which training method is this, and what is it?", "Quelle méthode de formation est-ce, et qu'est-ce que c'est ?"), t(["Quality monitoring: checking calls against standards", "Shadowing: learning by working alongside an experienced colleague", "A mystery shopper: a fake customer", "Burnout: exhaustion"], ["Le contrôle qualité : comparer les appels aux normes", "Le travail en binôme : apprendre en travaillant à côté d'un collègue expérimenté", "Un client mystère : un faux client", "L'épuisement : la fatigue extrême"]), 1, t("Learning next to an experienced colleague is shadowing.", "Apprendre à côté d'un collègue expérimenté, c'est le travail en binôme.")),
      vocab("leadership", "hard", t("In a company, the guard greets visitors, the accountant answers billing questions kindly, the director reads complaints every week and fixes the processes agents complain about.", "Dans une entreprise, le vigile salue les visiteurs, la comptable répond aimablement aux questions de facturation, le directeur lit les réclamations chaque semaine et corrige les processus dont les agents se plaignent."), t("What does this show, and what does it mean?", "Qu'est-ce que cela montre, et que signifie le terme ?"), t(["Staffing: the right number of people at the right time", "A service culture: everyone sees the customer's experience as their job", "Escalation: passing cases up", "A loyalty programme: rewards for customers"], ["La planification des effectifs : le bon nombre de personnes au bon moment", "Une culture de service : chacun voit l'expérience du client comme son travail", "L'escalade : faire remonter les dossiers", "Un programme de fidélité : des récompenses pour les clients"]), 1, t("When everyone, from the guard to the director, owns the customer's experience, that is a service culture.", "Quand chacun, du vigile au directeur, prend en charge l'expérience du client, c'est une culture de service.")),
      ms("leadership", "medium", t("Which protect a service team's wellbeing? Select all that apply.", "Qu'est-ce qui protège le bien-être d'une équipe de service ? Choisissez toutes les bonnes réponses."), t(["Real breaks", "Support after an abusive incident", "Fair targets and recognition", "Blaming agents for outages"], ["De vraies pauses", "Du soutien après un incident abusif", "Des objectifs justes et de la reconnaissance", "Blâmer les agents pour les pannes"]), [0, 1, 2], t("Blaming agents for what they cannot control causes burnout.", "Blâmer les agents pour ce qu'ils ne contrôlent pas provoque l'épuisement.")),
    ],
  };
}
