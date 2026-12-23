import { kit } from "../kit.mjs";

export default function build(language) {
  const { t, text, tip, check, mc, ms, ord, tf, scenarioCheck, scn, vocab, vocabCheck, glossary, exercise, videos } = kit(language);
  return {
    order: 3,
    id: "customer-service-complaints",
    title: t("Complaints and Difficult Customers", "Réclamations et clients difficiles"),
    summary: t(
      "Course 3 of 7 in the Zebron Customer Service Program. Why complaints help, a step-by-step method to handle them, de-escalating angry customers, setting limits safely, escalation and finding the root cause.",
      "Cours 3 sur 7 du programme Zebron Service client. Pourquoi les réclamations aident, une méthode pas à pas pour les traiter, désamorcer la colère, poser des limites en sécurité, l'escalade et la recherche de la cause racine.",
    ),
    description: t(
      "A complaint is a customer giving you a second chance. This course teaches a clear method to handle complaints (listen, apologise, solve, thank, and record), how to calm an angry customer, how to deal with shouting, threats and abuse while staying safe and respectful, when and how to escalate, what compensation is fair, and how to find the root cause so the same complaint does not come back.\n\nExamples come from Cameroonian banks, telecom agencies, shops and offices. It ends with a glossary in English and French and vocabulary scenarios.",
      "Une réclamation, c'est un client qui vous donne une seconde chance. Ce cours enseigne une méthode claire pour traiter les réclamations (écouter, s'excuser, résoudre, remercier et enregistrer), comment calmer un client en colère, comment réagir aux cris, aux menaces et aux insultes en restant en sécurité et respectueux, quand et comment faire une escalade, quel dédommagement est juste, et comment trouver la cause racine pour que la même réclamation ne revienne pas.\n\nLes exemples viennent de banques, d'agences télécoms, de boutiques et de bureaux camerounais. Il se termine par un glossaire en français et en anglais et par du vocabulaire en situation.",
    ),
    level: "intermediate",
    cover: "teal",
    outcomes: t(
      [
        "Treat complaints as useful information and handle them with a clear method",
        "Calm angry customers with de-escalation techniques",
        "Set respectful limits with abusive customers and stay safe",
        "Escalate the right cases at the right time, with the right information",
        "Choose fair solutions and find the root cause of repeated complaints",
      ],
      [
        "Voir les réclamations comme une information utile et les traiter avec une méthode claire",
        "Calmer les clients en colère avec des techniques de désamorçage",
        "Poser des limites respectueuses aux clients abusifs et rester en sécurité",
        "Faire l'escalade des bons dossiers au bon moment, avec les bonnes informations",
        "Choisir des solutions justes et trouver la cause racine des réclamations répétées",
      ],
    ),
    skills: t(
      ["Complaint handling", "De-escalation", "Conflict management", "Escalation", "Root cause analysis"],
      ["Traitement des réclamations", "Désamorçage", "Gestion des conflits", "Escalade", "Analyse des causes"],
    ),
    quiz: {
      name: t("Customer Service 3: Complaints and Difficult Customers", "Service client 3 : réclamations et clients difficiles"),
      slug: "customer-service-complaints",
      description: t("Complaint handling method, de-escalation, limits and safety, escalation, compensation and root causes.", "Méthode de traitement des réclamations, désamorçage, limites et sécurité, escalade, dédommagement et causes racines."),
      tags: t(["customer service", "complaints", "de-escalation", "escalation"], ["service client", "réclamations", "désamorçage", "escalade"]),
    },
    topics: [
      { key: "complaints", name: t("Handling complaints", "Traiter les réclamations"), description: t("Why complaints help, complaint or request, the handling method and recording.", "Pourquoi les réclamations aident, réclamation ou demande, la méthode de traitement et l'enregistrement.") },
      { key: "difficult", name: t("Angry and difficult customers", "Clients en colère et difficiles"), description: t("De-escalation, venting, limits, abuse, threats and safety.", "Désamorçage, laisser s'exprimer, limites, insultes, menaces et sécurité.") },
      { key: "resolution", name: t("Escalation, solutions and root causes", "Escalade, solutions et causes racines"), description: t("When to escalate, fair compensation, follow-up and root cause analysis.", "Quand faire une escalade, dédommagement juste, suivi et analyse des causes racines.") },
    ],
    modules: [
      {
        id: "handling-complaints",
        title: t("Handling Complaints", "Traiter les réclamations"),
        lessons: [
          {
            id: "complaints-are-a-gift",
            title: t("Why Complaints Help", "Pourquoi les réclamations aident"),
            minutes: 7,
            blocks: [
              ...videos(3),
              text(t(`
                ## The customers who do not complain

                Most unhappy customers **never complain**: they simply leave and tell their friends, their church group or a WhatsApp group. A customer who complains is telling you what is wrong and giving you a chance to keep them. Thank them for it.

                ## Complaint or request?

                - A **request** (*demande*) asks for something normal: a statement, a new SIM, information on fees.
                - A **complaint** (*réclamation*) says something went wrong: a promise was not kept, a product failed, money is missing, someone was rude.

                Treat both well, but a complaint needs more: acknowledgement, a solution, often a follow-up, and a **record** so the business can learn.

                ## Record every complaint

                Write every complaint in a **complaint log** (*registre des réclamations*) or as a **ticket** (*ticket*) in the system: date, customer, channel, what happened, what was done, who owns it, status. Without records, the same problem returns and nobody sees the pattern.
              `, `
                ## Les clients qui ne se plaignent pas

                La plupart des clients mécontents **ne se plaignent jamais** : ils partent et le racontent à leurs amis, à leur groupe d'église ou dans un groupe WhatsApp. Un client qui se plaint vous dit ce qui ne va pas et vous donne une chance de le garder. Remerciez-le.

                ## Réclamation ou demande ?

                - Une **demande** (*request*) porte sur quelque chose de normal : un relevé, une nouvelle carte SIM, une information sur les frais.
                - Une **réclamation** (*complaint*) dit que quelque chose s'est mal passé : une promesse non tenue, un produit défectueux, de l'argent manquant, une impolitesse.

                Traitez bien les deux, mais une réclamation demande plus : un accusé de réception, une solution, souvent un suivi, et un **enregistrement** pour que l'entreprise apprenne.

                ## Enregistrer chaque réclamation

                Notez chaque réclamation dans un **registre des réclamations** (*complaint log*) ou comme **ticket** dans le système : date, client, canal, ce qui s'est passé, ce qui a été fait, qui en est responsable, statut. Sans trace, le même problème revient et personne ne voit la tendance.
              `)),
              tip(t("Start every complaint with \"Thank you for telling us\": it changes the mood at once.", "Commencez chaque réclamation par « Merci de nous le dire » : l'ambiance change aussitôt.")),
              check(
                t("Why should a business thank a customer who complains?", "Pourquoi une entreprise doit-elle remercier un client qui se plaint ?"),
                t(["Because it is the law", "Because most unhappy customers leave without saying anything; a complaint is a chance to fix it", "To end the conversation faster", "Because the customer is always right"], ["Parce que c'est la loi", "Parce que la plupart des clients mécontents partent sans rien dire ; une réclamation est une chance de corriger", "Pour finir la conversation plus vite", "Parce que le client a toujours raison"]),
                1,
                t("A complaint is information and a second chance.", "Une réclamation est une information et une seconde chance."),
              ),
              vocabCheck(
                t("One customer at a telecom shop asks for a printed list of her calls. Another says she was charged twice for the same data bundle.", "Une cliente d'une boutique télécom demande la liste imprimée de ses appels. Une autre dit qu'on lui a facturé deux fois le même forfait Internet."),
                t("How should each be classified, and why?", "Comment classer chacune, et pourquoi ?"),
                t(["Both are complaints, because both customers want something", "The first is a request (something normal); the second is a complaint (something went wrong)", "Both are requests, because nobody shouted", "The first is a complaint; the second is a request"], ["Les deux sont des réclamations, puisque les deux clientes veulent quelque chose", "La première est une demande (quelque chose de normal) ; la seconde une réclamation (quelque chose s'est mal passé)", "Les deux sont des demandes, puisque personne n'a crié", "La première est une réclamation ; la seconde une demande"]),
                1,
                t("A request asks for a normal service; a complaint reports a failure, here a double charge. Shouting has nothing to do with it.", "Une demande porte sur un service normal ; une réclamation signale un échec, ici une double facturation. Les cris n'ont rien à voir."),
              ),
            ],
          },
          {
            id: "complaint-method",
            title: t("A Method for Every Complaint", "Une méthode pour chaque réclamation"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Listen, apologise, solve, thank (and record)

                A simple method many teams use is **LAST**: **L**isten, **A**pologise, **S**olve, **T**hank. Add one step at the end: **record**.

                1. **Listen** fully, without interrupting; let the customer explain. Paraphrase to check.
                2. **Apologise** for the experience: "I am sorry this happened." Apologising for how the customer feels is not admitting guilt before you check; it shows you care.
                3. **Solve:** check the facts, explain the options and agree on the solution and the **time**. If you cannot solve it now, say who will, by when, and how you will tell the customer.
                4. **Thank** the customer for raising it and for their patience.
                5. **Record** it in the log or ticket, with the outcome.

                ## What not to say

                | Avoid | Say instead |
                | --- | --- |
                | "That is impossible." | "Let me check what happened." |
                | "It is the system." | "The system had a problem; here is what I will do." |
                | "You should have read the conditions." | "Let me explain the conditions and see what we can do." |
                | "Calm down!" | "I understand, and I want to fix this with you." |
              `, `
                ## Écouter, s'excuser, résoudre, remercier (et enregistrer)

                Une méthode simple utilisée par beaucoup d'équipes est **LAST** (de l'anglais *Listen, Apologise, Solve, Thank*) : **écouter, s'excuser, résoudre, remercier**. Ajoutez une étape à la fin : **enregistrer**.

                1. **Écouter** jusqu'au bout, sans interrompre ; laisser le client expliquer. Reformuler pour vérifier.
                2. **S'excuser** pour l'expérience vécue : « Je suis désolé que cela vous soit arrivé. » S'excuser pour ce que ressent le client n'est pas reconnaître une faute avant de vérifier ; cela montre que vous vous en souciez.
                3. **Résoudre :** vérifier les faits, expliquer les options et convenir de la solution et du **délai**. Si vous ne pouvez pas régler maintenant, dites qui le fera, quand, et comment le client sera informé.
                4. **Remercier** le client d'avoir signalé le problème et de sa patience.
                5. **Enregistrer** dans le registre ou le ticket, avec le résultat.

                ## Ce qu'il ne faut pas dire

                | À éviter | À dire plutôt |
                | --- | --- |
                | « C'est impossible. » | « Je vérifie ce qui s'est passé. » |
                | « C'est le système. » | « Le système a eu un problème ; voici ce que je vais faire. » |
                | « Vous auriez dû lire les conditions. » | « Je vous explique les conditions et je regarde ce qu'on peut faire. » |
                | « Calmez-vous ! » | « Je comprends, et je veux régler cela avec vous. » |
              `)),
              tip(t("Never end a complaint conversation without a time: \"by 4 pm today\", \"by Thursday\".", "Ne terminez jamais une réclamation sans délai : « avant 16 heures aujourd'hui », « d'ici jeudi ».")),
              check(
                t("What does the A in LAST stand for?", "Que signifie le A de LAST ?"),
                t(["Argue", "Apologise", "Accept everything", "Ask for ID"], ["Argumenter", "S'excuser (Apologise)", "Tout accepter", "Demander la pièce d'identité"]),
                1,
                t("Listen, Apologise, Solve, Thank.", "Listen, Apologise, Solve, Thank : écouter, s'excuser, résoudre, remercier."),
              ),
              scenarioCheck(
                t("A customer at a Bafoussam electronics shop says the blender she bought three days ago stopped working. The agent wants to help but is not sure the warranty covers it.", "Une cliente d'un magasin d'électroménager de Bafoussam dit que le mixeur acheté il y a trois jours ne marche plus. L'agent veut aider mais n'est pas sûr que la garantie le couvre."),
                t("What should the agent say first?", "Que doit dire l'agent en premier ?"),
                t(["\"That is impossible, our products are good.\"", "\"I am sorry it stopped working so soon. Let me look at it and check the warranty with you.\"", "\"You must have used it badly.\"", "\"Come back next week.\""], ["« C'est impossible, nos produits sont bons. »", "« Je suis désolé qu'il soit tombé en panne si vite. Je le regarde et je vérifie la garantie avec vous. »", "« Vous avez dû mal l'utiliser. »", "« Revenez la semaine prochaine. »"]),
                1,
                t("Apologise for the experience and move to checking the facts; denial and blame make things worse.", "S'excuser pour l'expérience et passer à la vérification ; nier ou accuser aggrave la situation."),
              ),
            ],
          },
        ],
      },
      {
        id: "difficult-customers",
        title: t("Angry and Difficult Customers", "Clients en colère et difficiles"),
        lessons: [
          {
            id: "de-escalation",
            title: t("De-escalation: Calming an Angry Customer", "Le désamorçage : calmer un client en colère"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Why customers get angry

                Anger usually covers **fear or frustration**: money that seems lost, a sick child waiting, a long journey for nothing, being sent from office to office. The customer is angry at the situation; you are the person in front of them.

                ## De-escalation

                **De-escalation** (*désamorçage* or *désescalade*) means lowering the tension so the problem can be solved:

                1. **Stay calm** and keep your voice lower and slower than the customer's.
                2. **Let them vent** (*laisser le client s'exprimer*): do not interrupt the first minute of anger. Most people calm down when they feel heard.
                3. **Acknowledge the feeling** with an empathy statement: "I can see you are very upset, and I understand why."
                4. **Move somewhere quieter** if possible: a side desk, an office, away from the queue.
                5. **Focus on what you can do**, not on what you cannot: "Here is what I can do right now."
                6. **Give choices**: choices give back a sense of control ("I can call the branch now, or you can wait 20 minutes for the supervisor").

                Never say "calm down", never argue about the customer's tone, never take the anger personally.
              `, `
                ## Pourquoi les clients se fâchent

                La colère cache souvent **la peur ou la frustration** : de l'argent qui semble perdu, un enfant malade qui attend, un long trajet pour rien, être renvoyé de bureau en bureau. Le client est en colère contre la situation ; vous êtes la personne en face.

                ## Le désamorçage

                Le **désamorçage** ou la **désescalade** (*de-escalation*) consiste à faire baisser la tension pour pouvoir régler le problème :

                1. **Restez calme** et gardez une voix plus basse et plus lente que celle du client.
                2. **Laissez le client s'exprimer** (*venting*) : n'interrompez pas la première minute de colère. La plupart des gens se calment quand ils se sentent écoutés.
                3. **Reconnaissez le sentiment** avec une phrase d'empathie : « Je vois que vous êtes très contrarié, et je comprends pourquoi. »
                4. **Allez dans un endroit plus calme** si possible : un bureau à part, loin de la file.
                5. **Parlez de ce que vous pouvez faire**, pas de ce que vous ne pouvez pas faire : « Voici ce que je peux faire tout de suite. »
                6. **Proposez des choix** : ils redonnent un sentiment de contrôle (« Je peux appeler l'agence maintenant, ou vous pouvez attendre le superviseur 20 minutes »).

                Ne dites jamais « calmez-vous », ne discutez pas du ton du client, ne prenez pas la colère pour vous.
              `)),
              tip(t("Breathe out slowly before you answer an angry customer: your calm is contagious.", "Expirez lentement avant de répondre à un client en colère : votre calme est contagieux.")),
              check(
                t("What should you do during the first minute of a customer's anger?", "Que faire pendant la première minute de colère d'un client ?"),
                t(["Interrupt to explain the policy", "Let them vent without interrupting, then acknowledge the feeling", "Tell them to calm down", "Call security at once"], ["L'interrompre pour expliquer la règle", "Le laisser s'exprimer sans l'interrompre, puis reconnaître le sentiment", "Lui dire de se calmer", "Appeler la sécurité tout de suite"]),
                1,
                t("Letting customers vent, then acknowledging, lowers the tension.", "Laisser le client s'exprimer, puis reconnaître son sentiment, fait baisser la tension."),
              ),
              scenarioCheck(
                t("A man arrives at a microfinance branch in Bertoua shouting that his savings have disappeared. Other customers in the queue are watching and getting nervous.", "Un homme arrive dans une agence de microfinance de Bertoua en criant que son épargne a disparu. Les autres clients de la file regardent et s'inquiètent."),
                t("What is the best first move?", "Quelle est la meilleure première action ?"),
                t(["Shout back so he stops", "Stay calm, acknowledge his worry, invite him to a side desk and check his account with him", "Ask him to join the queue like everyone else", "Tell the other customers he is lying"], ["Crier plus fort pour qu'il s'arrête", "Rester calme, reconnaître son inquiétude, l'inviter à un bureau à part et vérifier son compte avec lui", "Lui demander de faire la queue comme tout le monde", "Dire aux autres clients qu'il ment"]),
                1,
                t("Calm, empathy and a quieter place lower the tension and protect the other customers.", "Le calme, l'empathie et un endroit plus tranquille font baisser la tension et protègent les autres clients."),
              ),
            ],
          },
          {
            id: "limits-safety",
            title: t("Limits, Abuse and Safety", "Limites, insultes et sécurité"),
            minutes: 7,
            blocks: [
              text(t(`
                ## Anger is not abuse

                A customer may be loud and upset; you de-escalate. **Abusive behaviour** (*comportement abusif*) is different: insults, threats, discriminatory words, touching, throwing things. Nobody has to accept abuse.

                ## Setting a limit

                1. **Name the behaviour, calmly, once:** "I want to help you, but I cannot continue if you insult me."
                2. **Offer the way forward:** "If we speak calmly, I will solve this with you now."
                3. If it continues, **end or hand over**: call your supervisor, or end the call politely ("I am ending this call now; you can call back or come to the branch").
                4. **Record** what happened.

                ## Safety first

                - If there is a **threat of violence**, do not argue: move away, call security or your supervisor, follow the company's procedure, and call the police when needed.
                - Never follow a customer outside alone, and never let money or keys be taken under pressure.
                - After a hard incident, talk to your supervisor: managers should support staff, not blame them.
              `, `
                ## La colère n'est pas l'insulte

                Un client peut parler fort et être contrarié ; vous désamorcez. Le **comportement abusif** (*abusive behaviour*) est autre chose : insultes, menaces, propos discriminatoires, contacts physiques, objets lancés. Personne n'a à accepter d'être maltraité.

                ## Poser une limite

                1. **Nommez le comportement, calmement, une fois :** « Je veux vous aider, mais je ne peux pas continuer si vous m'insultez. »
                2. **Proposez la suite :** « Si nous parlons calmement, je règle cela avec vous tout de suite. »
                3. Si cela continue, **arrêtez ou passez la main** : appelez votre superviseur, ou terminez poliment l'appel (« Je mets fin à l'appel ; vous pouvez rappeler ou venir à l'agence »).
                4. **Enregistrez** ce qui s'est passé.

                ## La sécurité d'abord

                - En cas de **menace de violence**, ne discutez pas : éloignez-vous, appelez la sécurité ou votre superviseur, suivez la procédure de l'entreprise et appelez la police si nécessaire.
                - Ne suivez jamais seul un client dehors, et ne cédez jamais de l'argent ou des clés sous la pression.
                - Après un incident difficile, parlez-en à votre superviseur : les responsables doivent soutenir le personnel, pas le blâmer.
              `)),
              tip(t("Agree with your team on one sentence for setting a limit, so everyone says it the same calm way.", "Convenez en équipe d'une phrase pour poser une limite, afin que tous la disent avec le même calme.")),
              check(
                t("A customer is loud because his card was swallowed by the ATM. Is this abuse?", "Un client parle fort parce que sa carte a été avalée par le distributeur. Est-ce un comportement abusif ?"),
                t(["Yes: any loud voice is abuse", "No: he is upset; de-escalate. Abuse means insults, threats or violence", "Yes, if other customers hear him", "No, nothing a customer does is abuse"], ["Oui : toute voix forte est un abus", "Non : il est contrarié ; désamorcez. L'abus, ce sont les insultes, les menaces ou la violence", "Oui, si d'autres clients l'entendent", "Non, rien de ce que fait un client n'est un abus"]),
                1,
                t("Distinguish an upset customer from abusive behaviour; respond differently to each.", "Distinguez un client contrarié d'un comportement abusif ; répondez différemment à chacun."),
              ),
              scenarioCheck(
                t("On the phone, a customer starts insulting a call centre agent in Douala with ethnic slurs. The agent has already asked once, calmly, for respect.", "Au téléphone, un client se met à insulter une téléconseillère de Douala avec des propos ethniques. Elle a déjà demandé une fois, calmement, du respect."),
                t("What should she do now?", "Que doit-elle faire maintenant ?"),
                t(["Insult him back", "End the call politely as the procedure allows, then record the incident and tell her supervisor", "Stay silent and accept it", "Promise him a refund to stop the insults"], ["L'insulter à son tour", "Mettre fin poliment à l'appel comme la procédure le permet, puis enregistrer l'incident et prévenir son superviseur", "Se taire et accepter", "Lui promettre un remboursement pour qu'il arrête"]),
                1,
                t("After one calm warning, ending the call and recording it is right; rewarding abuse teaches it.", "Après un avertissement calme, mettre fin à l'appel et l'enregistrer est juste ; récompenser l'abus l'encourage."),
              ),
            ],
          },
        ],
      },
      {
        id: "resolution",
        title: t("Escalation, Solutions and Root Causes", "Escalade, solutions et causes racines"),
        lessons: [
          {
            id: "escalation",
            title: t("When and How to Escalate", "Quand et comment faire une escalade"),
            minutes: 8,
            blocks: [
              text(t(`
                ## What escalation is

                **Escalation** (*escalade*) means passing a case to a higher level (a supervisor, a specialist team, head office) because it needs more authority, more knowledge or more speed than the first level has. It is not giving up; the first agent stays informed and the customer is told what happens.

                ## When to escalate

                - The solution is above your authority (a large refund, an exception to policy).
                - It needs a specialist (fraud, a technical fault, a legal question).
                - The agreed time (the SLA) is about to be missed.
                - Safety, a threat or a serious risk to the company's reputation.
                - The customer asks for a manager after you have tried: say yes politely.

                ## How to escalate well

                Pass on **everything** so the customer does not repeat: who, what happened, what was checked, what was promised, the deadline. Tell the customer who will contact them and when. Follow up until it is closed.

                Support is often organized in **levels** (*niveaux*): **level 1** (first contact: counter, call centre), **level 2** (specialists), **level 3** (experts, suppliers, head office). Each level should solve what it can and pass on clearly.
              `, `
                ## Ce qu'est l'escalade

                L'**escalade** (*escalation*) consiste à transmettre un dossier à un niveau supérieur (superviseur, équipe spécialisée, siège) parce qu'il demande plus d'autorité, de connaissances ou de rapidité que le premier niveau n'en a. Ce n'est pas abandonner ; le premier agent reste informé et le client sait ce qui se passe.

                ## Quand faire une escalade

                - La solution dépasse votre autorité (un gros remboursement, une exception à la règle).
                - Il faut un spécialiste (fraude, panne technique, question juridique).
                - Le délai convenu (le SLA) va être dépassé.
                - La sécurité, une menace ou un risque sérieux pour la réputation de l'entreprise.
                - Le client demande un responsable après vos efforts : acceptez poliment.

                ## Bien faire une escalade

                Transmettez **tout** pour que le client ne répète rien : qui, ce qui s'est passé, ce qui a été vérifié, ce qui a été promis, l'échéance. Dites au client qui le contactera et quand. Suivez jusqu'à la clôture.

                L'assistance est souvent organisée en **niveaux** (*levels*) : **niveau 1** (premier contact : guichet, centre d'appels), **niveau 2** (spécialistes), **niveau 3** (experts, fournisseurs, siège). Chaque niveau règle ce qu'il peut et transmet clairement.
              `)),
              tip(t("Write escalations so someone who has never met the customer can act without calling them back.", "Rédigez vos escalades pour qu'une personne qui n'a jamais vu le client puisse agir sans le rappeler.")),
              check(
                t("Which case should be escalated?", "Quel dossier faut-il faire remonter ?"),
                t(["A customer asking for opening hours", "A suspected fraud on a customer's account", "A customer asking for a pen", "A customer who wants a printed receipt"], ["Un client qui demande les horaires", "Une fraude suspectée sur le compte d'un client", "Un client qui demande un stylo", "Un client qui veut un reçu imprimé"]),
                1,
                t("Fraud needs specialists; simple requests are handled at level 1.", "La fraude demande des spécialistes ; les demandes simples se traitent au niveau 1."),
              ),
              vocabCheck(
                t("A level 1 agent cannot approve a 400,000 FCFA refund. She writes the full story, what she checked and the customer's deadline into the ticket, sends it to the branch manager and tells the customer he will be called by 5 pm.", "Une agente de niveau 1 ne peut pas approuver un remboursement de 400 000 FCFA. Elle écrit toute l'histoire, ce qu'elle a vérifié et l'échéance du client dans le ticket, l'envoie au directeur d'agence et dit au client qu'il sera appelé avant 17 heures."),
                t("What has she done, and what does it mean?", "Qu'a-t-elle fait, et que signifie le terme ?"),
                t(["A cold transfer: passing the customer on without information", "An escalation: passing the case to a higher level with all the information, while keeping the customer informed", "Churn: losing the customer", "Venting: letting the customer express anger"], ["Un transfert à froid : passer le client sans information", "Une escalade : transmettre le dossier à un niveau supérieur avec toutes les informations, en gardant le client informé", "L'attrition : perdre le client", "Laisser s'exprimer : laisser le client dire sa colère"]),
                1,
                t("Passing a case above her authority, fully documented, with the customer informed, is a good escalation. A cold transfer passes no information.", "Transmettre un dossier qui dépasse son autorité, bien documenté, avec le client informé, c'est une bonne escalade. Un transfert à froid ne transmet aucune information."),
              ),
            ],
          },
          {
            id: "solutions-root-cause",
            title: t("Fair Solutions, Follow-up and Root Causes", "Solutions justes, suivi et causes racines"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Fair solutions

                First **fix the problem** (refund the double charge, replace the faulty product, correct the bill). Then, when the customer lost time, money or face, consider **compensation** (*dédommagement* or *geste commercial*): a discount, free delivery, a free month, a sincere letter. Keep it proportionate and within policy, and treat similar cases the same way.

                ## Follow-up

                **Follow-up** (*suivi*): call or message after the solution to check it worked. "Good morning, Mrs Ewane, this is Paul from the agency. Did the refund of 12,500 FCFA reach your account?" It takes one minute and often turns an unhappy customer into a loyal one.

                ## Root causes

                Solving one complaint helps one customer. Finding the **root cause** (*cause racine*) helps all of them. Ask **"why?" five times**:

                1. Why did the customer complain? Her electricity token did not arrive.
                2. Why? The payment went to the wrong meter number.
                3. Why? The agent typed it by hand.
                4. Why? The number on the customer's card was hard to read.
                5. Why? The cards are printed small and fade. → **Root cause:** fix the card format and confirm the number aloud before paying.

                Review the complaint log every week or month: which complaints come back most? Fix the top one first.
              `, `
                ## Des solutions justes

                D'abord **réglez le problème** (rembourser la double facturation, remplacer le produit défectueux, corriger la facture). Ensuite, si le client a perdu du temps, de l'argent ou la face, envisagez un **dédommagement** ou un **geste commercial** (*compensation*) : une remise, une livraison offerte, un mois gratuit, une lettre sincère. Restez proportionné et dans les règles, et traitez les cas semblables de la même façon.

                ## Le suivi

                Le **suivi** (*follow-up*) : appelez ou écrivez après la solution pour vérifier qu'elle a marché. « Bonjour Madame Ewane, Paul de l'agence. Le remboursement de 12 500 FCFA est-il bien arrivé sur votre compte ? » Cela prend une minute et transforme souvent un client mécontent en client fidèle.

                ## Les causes racines

                Régler une réclamation aide un client. Trouver la **cause racine** (*root cause*) les aide tous. Demandez **« pourquoi ? » cinq fois** :

                1. Pourquoi la cliente s'est-elle plainte ? Son code électricité n'est pas arrivé.
                2. Pourquoi ? Le paiement est allé sur un mauvais numéro de compteur.
                3. Pourquoi ? L'agent l'a tapé à la main.
                4. Pourquoi ? Le numéro sur la carte de la cliente était difficile à lire.
                5. Pourquoi ? Les cartes sont imprimées petit et s'effacent. → **Cause racine :** changer le format de la carte et confirmer le numéro à voix haute avant de payer.

                Relisez le registre des réclamations chaque semaine ou chaque mois : quelles réclamations reviennent le plus ? Corrigez d'abord la première.
              `)),
              tip(t("Add a \"cause\" column to your complaint log and fill it for every complaint.", "Ajoutez une colonne « cause » à votre registre des réclamations et remplissez-la pour chaque réclamation.")),
              check(
                t("What should come first when a customer was charged twice?", "Que faut-il faire en premier quand un client a été facturé deux fois ?"),
                t(["A large gift", "Fix the problem: refund the double charge", "Explain that systems make mistakes", "Offer a new product"], ["Un gros cadeau", "Régler le problème : rembourser la double facturation", "Expliquer que les systèmes se trompent", "Proposer un nouveau produit"]),
                1,
                t("Fix first; compensation, if any, comes after.", "D'abord régler ; le dédommagement éventuel vient après."),
              ),
              scenarioCheck(
                t("A telecom agency in Kumba receives about 30 complaints a week about data bundles that \"disappear\". Agents refund each customer, but the complaints never fall.", "Une agence télécom de Kumba reçoit environ 30 réclamations par semaine sur des forfaits Internet qui « disparaissent ». Les agents remboursent chaque client, mais les réclamations ne baissent jamais."),
                t("What is the best next step?", "Quelle est la meilleure étape suivante ?"),
                t(["Refund faster", "Use the complaint log to find the root cause (for example apps using data in the background, or unclear bundle rules), fix it and explain it to customers", "Stop refunding", "Hire more agents to handle the complaints"], ["Rembourser plus vite", "Utiliser le registre des réclamations pour trouver la cause racine (par exemple des applications qui consomment en arrière-plan, ou des règles de forfait peu claires), la corriger et l'expliquer aux clients", "Arrêter de rembourser", "Embaucher plus d'agents pour traiter les réclamations"]),
                1,
                t("Repeated complaints call for root cause analysis; faster refunds or more staff treat only the symptoms.", "Des réclamations répétées appellent une analyse des causes ; rembourser plus vite ou embaucher ne traite que les symptômes."),
              ),
            ],
          },
        ],
      },
      {
        id: "complaints-vocabulary",
        title: t("Vocabulary", "Vocabulaire"),
        lessons: [
          {
            id: "complaints-glossary",
            title: t("Key Terms: Complaints and Difficult Customers", "Les mots clés : réclamations et clients difficiles"),
            minutes: 6,
            blocks: [
              glossary(t("Glossary", "Glossaire"), [
                ["complaint", "réclamation", "A customer saying that something went wrong.", "Un client qui signale que quelque chose s'est mal passé."],
                ["request", "demande", "A customer asking for a normal service or information.", "Un client qui demande un service normal ou une information."],
                ["complaint log", "registre des réclamations", "The record of every complaint, its owner, outcome and cause.", "La trace de chaque réclamation, de son responsable, de son résultat et de sa cause."],
                ["ticket", "ticket", "A record of one customer case in the system, with a number and a status.", "La trace d'un dossier client dans le système, avec un numéro et un statut."],
                ["LAST method", "méthode LAST", "Listen, Apologise, Solve, Thank: a method for handling complaints.", "Écouter, s'excuser, résoudre, remercier : une méthode pour traiter les réclamations."],
                ["de-escalation", "désamorçage (désescalade)", "Lowering the tension so the problem can be solved.", "Faire baisser la tension pour pouvoir régler le problème."],
                ["venting", "laisser le client s'exprimer", "Letting an upset customer express the anger without interruption.", "Laisser un client contrarié exprimer sa colère sans l'interrompre."],
                ["abusive behaviour", "comportement abusif", "Insults, threats, discrimination or violence: not acceptable.", "Insultes, menaces, discrimination ou violence : inacceptable."],
                ["escalation", "escalade", "Passing a case to a higher level, with all the information, while keeping the customer informed.", "Transmettre un dossier à un niveau supérieur, avec toutes les informations, en gardant le client informé."],
                ["support levels (level 1, 2, 3)", "niveaux d'assistance (niveau 1, 2, 3)", "First contact, specialists and experts, each solving what it can.", "Premier contact, spécialistes et experts, chacun réglant ce qu'il peut."],
                ["compensation", "dédommagement (geste commercial)", "Something given to make up for lost time, money or face, after fixing the problem.", "Ce qui est offert pour compenser du temps, de l'argent ou la face perdus, après avoir réglé le problème."],
                ["follow-up", "suivi", "Contacting the customer after the solution to check it worked.", "Recontacter le client après la solution pour vérifier qu'elle a marché."],
                ["root cause", "cause racine", "The deepest reason a problem happens; fixing it stops the problem coming back.", "La raison profonde d'un problème ; la corriger empêche le problème de revenir."],
              ]),
              tip(t("For each term, think of one real case you have seen.", "Pour chaque terme, pensez à un cas réel que vous avez vu.")),
              vocabCheck(
                t("A week after replacing a faulty fridge, a shop in Douala calls the customer: \"Good evening, Mr Tchoua, is the new fridge cooling well?\"", "Une semaine après avoir remplacé un réfrigérateur défectueux, une boutique de Douala appelle le client : « Bonsoir Monsieur Tchoua, le nouveau réfrigérateur refroidit-il bien ? »"),
                t("What is the shop doing, and what does it mean?", "Que fait la boutique, et que signifie le terme ?"),
                t(["Compensation: giving something to make up for the problem", "Follow-up: contacting the customer after the solution to check it worked", "Escalation: passing the case to a higher level", "Venting: letting the customer express anger"], ["Le dédommagement : offrir quelque chose pour compenser le problème", "Le suivi : recontacter le client après la solution pour vérifier qu'elle a marché", "L'escalade : transmettre le dossier à un niveau supérieur", "Laisser s'exprimer : laisser le client dire sa colère"]),
                1,
                t("Checking after the solution is follow-up. Nothing is given, passed up or vented.", "Vérifier après la solution, c'est le suivi. Rien n'est offert, transmis ou exprimé."),
              ),
              exercise({
                title: t("Find one root cause", "Trouver une cause racine"),
                situation: t("Take the complaint you hear most often at work (or as a customer of a service you use).", "Prenez la réclamation que vous entendez le plus souvent au travail (ou en tant que client d'un service que vous utilisez)."),
                diagnose: t(["Write the complaint in one sentence.", "Ask \"why?\" five times and write each answer.", "Check your answers with two colleagues or customers."], ["Écrivez la réclamation en une phrase.", "Demandez « pourquoi ? » cinq fois et notez chaque réponse.", "Vérifiez vos réponses avec deux collègues ou clients."]),
                plan: t(["Choose one action that removes the root cause, with who does it and the cost in FCFA."], ["Choisissez une action qui supprime la cause racine, avec qui la fait et le coût en FCFA."]),
                act: t(["Propose it to your supervisor or try it for a month."], ["Proposez-la à votre superviseur ou essayez-la pendant un mois."]),
                measure: t(["Count that complaint each week before and after."], ["Comptez cette réclamation chaque semaine, avant et après."]),
              }),
            ],
          },
        ],
      },
    ],
    questions: [
      // complaints
      mc("complaints", "easy", t("What do most unhappy customers do?", "Que font la plupart des clients mécontents ?"), t(["Complain loudly", "Leave without complaining and tell others", "Write a letter to the director", "Nothing at all"], ["Se plaindre bruyamment", "Partir sans se plaindre et le raconter aux autres", "Écrire au directeur", "Rien du tout"]), 1, t("Most leave silently, which is why a complaint is a chance.", "La plupart partent en silence ; c'est pourquoi une réclamation est une chance.")),
      ord("complaints", "medium", t("Put the steps of handling a complaint in order.", "Remettez dans l'ordre les étapes du traitement d'une réclamation."), t(["Listen", "Apologise for the experience", "Solve, with a time", "Thank the customer", "Record it"], ["Écouter", "S'excuser pour l'expérience", "Résoudre, avec un délai", "Remercier le client", "Enregistrer"]), t("LAST, then record.", "LAST, puis enregistrer.")),
      tf("complaints", "medium", t("Apologising for a customer's experience means admitting the company was at fault before checking.", "S'excuser pour l'expérience d'un client revient à reconnaître la faute de l'entreprise avant de vérifier."), false, t("Apologising for the experience shows care; the facts are checked next.", "S'excuser pour l'expérience montre de l'attention ; les faits sont vérifiés ensuite.")),
      mc("complaints", "medium", t("Which sentence is best when the system caused the problem?", "Quelle phrase est la meilleure quand le système a causé le problème ?"), t(["\"It is the system, not me.\"", "\"The system had a problem; here is what I will do for you.\"", "\"Systems always fail.\"", "\"Call the IT team yourself.\""], ["« C'est le système, pas moi. »", "« Le système a eu un problème ; voici ce que je vais faire pour vous. »", "« Les systèmes tombent toujours en panne. »", "« Appelez vous-même l'informatique. »"]), 1, t("Own the problem and move to action.", "Prenez le problème en charge et passez à l'action.")),
      scn("complaints", "medium", t("A customer emails a hotel in Kribi: the air conditioning in his room did not work for two nights. The receptionist replies: \"Noted.\"", "Un client écrit à un hôtel de Kribi : la climatisation de sa chambre n'a pas marché pendant deux nuits. La réceptionniste répond : « Noté. »"), t("What would a better reply include?", "Que contiendrait une meilleure réponse ?"), t(["Nothing more: it was acknowledged", "An apology, what the hotel will do (repair, room change or partial refund), a time, thanks, and a record in the complaint log", "A copy of the hotel rules", "A request for him to stop complaining"], ["Rien de plus : c'est bien reçu", "Des excuses, ce que l'hôtel va faire (réparation, changement de chambre ou remboursement partiel), un délai, des remerciements, et un enregistrement dans le registre", "Une copie du règlement de l'hôtel", "Une demande d'arrêter de se plaindre"]), 1, t("A complaint needs apology, solution, time, thanks and a record.", "Une réclamation demande des excuses, une solution, un délai, des remerciements et un enregistrement.")),
      vocab("complaints", "medium", t("A supervisor at a bank sees that every complaint is written with a number, date, channel, owner and status, and that she can see which ones are still open.", "Une superviseure de banque voit que chaque réclamation est enregistrée avec un numéro, une date, un canal, un responsable et un statut, et qu'elle peut voir celles qui sont encore ouvertes."), t("What is each of these records called, and what is it?", "Comment s'appelle chacune de ces traces, et qu'est-ce que c'est ?"), t(["A ticket: a record of one customer case with a number and a status", "An SLA: a contract with the customer", "A canned response: a prepared answer", "A moment of truth: the first greeting"], ["Un ticket : la trace d'un dossier client avec un numéro et un statut", "Un SLA : un contrat avec le client", "Une réponse type : une réponse préparée", "Un moment de vérité : le premier accueil"]), 0, t("A numbered record with an owner and status is a ticket. The other terms describe a promise, a prepared answer and a key contact.", "Une trace numérotée avec un responsable et un statut est un ticket. Les autres termes décrivent une promesse, une réponse préparée et un contact clé.")),
      vocab("complaints", "hard", t("A customer service manager in Yaoundé says: \"Each of these 200 complaints was solved, but I cannot tell which problems come back, because nothing is written down.\"", "Un responsable du service client à Yaoundé dit : « Chacune de ces 200 réclamations a été réglée, mais je ne sais pas quels problèmes reviennent, parce que rien n'est écrit. »"), t("Which tool is missing, and what is it?", "Quel outil manque, et qu'est-ce que c'est ?"), t(["A complaint log: the record of every complaint, its owner, outcome and cause", "An empathy statement: a sentence about feelings", "A warm transfer: introducing the customer to a colleague", "Compensation: a gift to the customer"], ["Un registre des réclamations : la trace de chaque réclamation, de son responsable, de son résultat et de sa cause", "Une phrase d'empathie : une phrase sur les sentiments", "Un transfert accompagné : présenter le client à un collègue", "Un dédommagement : un cadeau au client"]), 0, t("Without a complaint log, patterns stay invisible. The other options help single conversations, not the overview.", "Sans registre des réclamations, les tendances restent invisibles. Les autres options aident une conversation, pas la vue d'ensemble.")),
      ms("complaints", "medium", t("What should a complaint record include? Select all that apply.", "Que doit contenir l'enregistrement d'une réclamation ? Choisissez toutes les bonnes réponses."), t(["Date and channel", "What happened and what was done", "Who owns it and the status", "The agent's personal opinion of the customer"], ["La date et le canal", "Ce qui s'est passé et ce qui a été fait", "Le responsable et le statut", "L'avis personnel de l'agent sur le client"]), [0, 1, 2], t("Facts, actions, owner and status; not personal opinions.", "Des faits, des actions, un responsable et un statut ; pas d'opinions personnelles.")),
      // difficult
      mc("difficult", "easy", t("What often lies behind a customer's anger?", "Qu'y a-t-il souvent derrière la colère d'un client ?"), t(["A wish to hurt the agent", "Fear or frustration about the situation", "Boredom", "A desire for free products"], ["L'envie de blesser l'agent", "La peur ou la frustration face à la situation", "L'ennui", "L'envie de produits gratuits"]), 1, t("Anger usually covers fear or frustration; respond to that.", "La colère cache souvent la peur ou la frustration ; répondez à cela.")),
      ms("difficult", "medium", t("Which help de-escalate an angry customer? Select all that apply.", "Qu'est-ce qui aide à calmer un client en colère ? Choisissez toutes les bonnes réponses."), t(["A calm, slower voice", "Saying \"Calm down!\"", "Acknowledging the feeling", "Offering choices"], ["Une voix calme et plus lente", "Dire « Calmez-vous ! »", "Reconnaître le sentiment", "Proposer des choix"]), [0, 2, 3], t("\"Calm down\" usually makes it worse; the others lower tension.", "« Calmez-vous » aggrave souvent les choses ; les autres font baisser la tension.")),
      tf("difficult", "easy", t("Staff must accept insults and threats from customers as part of the job.", "Le personnel doit accepter les insultes et les menaces des clients comme faisant partie du travail."), false, t("Nobody has to accept abuse: set a limit, hand over or end, and record.", "Personne n'a à accepter d'être maltraité : posez une limite, passez la main ou arrêtez, et enregistrez.")),
      scn("difficult", "medium", t("A mother at a hospital pharmacy in Garoua shouts because the medicine for her child is out of stock. She has travelled two hours.", "Une mère crie à la pharmacie d'un hôpital de Garoua parce que le médicament de son enfant est en rupture. Elle a voyagé deux heures."), t("What is the best response?", "Quelle est la meilleure réaction ?"), t(["Tell her shouting will not help", "Let her speak, acknowledge her worry, then offer options: an equivalent the doctor approves, another pharmacy nearby, or reserving the next delivery", "Ask her to leave", "Promise it will arrive tomorrow without checking"], ["Lui dire que crier ne sert à rien", "La laisser parler, reconnaître son inquiétude, puis proposer des options : un équivalent validé par le médecin, une autre pharmacie proche, ou réserver la prochaine livraison", "Lui demander de partir", "Promettre que le médicament arrivera demain sans vérifier"]), 1, t("Venting, empathy and real options de-escalate; false promises make the next visit worse.", "Laisser s'exprimer, l'empathie et de vraies options désamorcent ; les fausses promesses aggravent la visite suivante.")),
      scn("difficult", "hard", t("A customer at a money transfer agency threatens to \"come back with his boys\" if he does not get his money today. The agent feels unsafe.", "Un client d'une agence de transfert d'argent menace de « revenir avec ses gars » s'il n'a pas son argent aujourd'hui. L'agent ne se sent pas en sécurité."), t("What should the agent do?", "Que doit faire l'agent ?"), t(["Give him the money from the till to calm him", "Not argue, move away, alert security or the supervisor and follow the company's safety procedure, then record the incident", "Threaten him back", "Laugh it off and continue"], ["Lui donner l'argent de la caisse pour le calmer", "Ne pas discuter, s'éloigner, alerter la sécurité ou le superviseur et suivre la procédure de sécurité de l'entreprise, puis enregistrer l'incident", "Le menacer à son tour", "En rire et continuer"]), 1, t("With a threat, safety comes first; never hand over money under pressure.", "Face à une menace, la sécurité passe d'abord ; ne cédez jamais d'argent sous la pression.")),
      vocab("difficult", "medium", t("An agent lets an upset customer talk for a full minute about the long queue and the lost morning, without interrupting, before saying anything.", "Un agent laisse un client contrarié parler pendant une minute entière de la longue file et de sa matinée perdue, sans l'interrompre, avant de dire quoi que ce soit."), t("What is the agent allowing, and why?", "Qu'est-ce que l'agent permet, et pourquoi ?"), t(["Escalation: so the customer goes to a manager", "Venting: letting the customer express the anger, because people calm down when they feel heard", "Abusive behaviour: because customers may insult staff", "A cold transfer: so the customer starts again"], ["L'escalade : pour que le client voie un responsable", "Laisser s'exprimer : laisser le client dire sa colère, parce qu'on se calme quand on se sent écouté", "Le comportement abusif : parce que les clients peuvent insulter le personnel", "Un transfert à froid : pour que le client recommence"]), 1, t("Letting the customer speak without interrupting is venting, a step of de-escalation. It is not abuse, which means insults or threats.", "Laisser le client parler sans l'interrompre, c'est le laisser s'exprimer, une étape du désamorçage. Ce n'est pas un abus, qui désigne les insultes ou les menaces.")),
      vocab("difficult", "hard", t("At a crowded telecom agency, an agent speaks slower and lower than a shouting customer, says \"I see why you are upset\", invites him to a side desk and offers two options.", "Dans une agence télécom bondée, un agent parle plus lentement et plus bas qu'un client qui crie, dit « Je comprends que vous soyez contrarié », l'invite à un bureau à part et lui propose deux options."), t("Which concept describes what the agent is doing, and what does it mean?", "Quel concept décrit ce que fait l'agent, et que signifie-t-il ?"), t(["Service recovery: winning the customer back after a failure", "De-escalation: lowering the tension so the problem can be solved", "Upselling: selling more", "Root cause analysis: finding why problems happen"], ["La reconquête : regagner le client après un échec", "Le désamorçage : faire baisser la tension pour pouvoir régler le problème", "La vente additionnelle : vendre plus", "L'analyse des causes : trouver pourquoi les problèmes arrivent"]), 1, t("Calm voice, empathy, a quieter place and choices are de-escalation techniques. Service recovery comes later, once the problem is solved.", "Voix calme, empathie, endroit plus calme et choix sont des techniques de désamorçage. La reconquête vient plus tard, une fois le problème réglé.")),
      mc("difficult", "medium", t("What is the first step in setting a limit with an insulting customer?", "Quelle est la première étape pour poser une limite à un client qui insulte ?"), t(["End the call at once", "Name the behaviour calmly, once, and offer the way forward", "Insult him back", "Ignore it"], ["Raccrocher tout de suite", "Nommer le comportement calmement, une fois, et proposer la suite", "L'insulter à son tour", "L'ignorer"]), 1, t("Name it once, offer the way forward; end or hand over if it continues.", "Nommez-le une fois, proposez la suite ; arrêtez ou passez la main si cela continue.")),
      // resolution
      mc("resolution", "easy", t("What is escalation?", "Qu'est-ce que l'escalade ?"), t(["Giving up on a customer", "Passing a case to a higher level with all the information, while keeping the customer informed", "Raising prices", "Sending the customer to another company"], ["Abandonner un client", "Transmettre un dossier à un niveau supérieur avec toutes les informations, en gardant le client informé", "Augmenter les prix", "Envoyer le client chez un concurrent"]), 1, t("Escalation brings more authority or knowledge; it is not giving up.", "L'escalade apporte plus d'autorité ou de compétence ; ce n'est pas un abandon.")),
      ms("resolution", "medium", t("When should a case be escalated? Select all that apply.", "Quand faut-il faire remonter un dossier ? Choisissez toutes les bonnes réponses."), t(["The solution is above your authority", "A suspected fraud", "The customer asks for opening hours", "The agreed deadline is about to be missed"], ["La solution dépasse votre autorité", "Une fraude suspectée", "Le client demande les horaires", "Le délai convenu va être dépassé"]), [0, 1, 3], t("Opening hours are a level 1 request.", "Les horaires relèvent d'une demande de niveau 1.")),
      tf("resolution", "medium", t("Compensation should come before fixing the problem itself.", "Le dédommagement doit venir avant la correction du problème lui-même."), false, t("Fix first; compensation, if needed, comes after.", "D'abord corriger ; le dédommagement éventuel vient après.")),
      scn("resolution", "medium", t("A supermarket in Douala delivered a customer's order three hours late, and the frozen food had thawed. The customer had guests that evening.", "Un supermarché de Douala a livré la commande d'une cliente avec trois heures de retard, et les surgelés avaient décongelé. La cliente recevait des invités ce soir-là."), t("What is the fairest response?", "Quelle est la réponse la plus juste ?"), t(["Apologise only", "Apologise, replace or refund the spoiled items, and offer proportionate compensation such as free delivery on the next order, then follow up", "Refund the whole year of orders", "Tell her deliveries are often late"], ["S'excuser seulement", "S'excuser, remplacer ou rembourser les articles abîmés, et proposer un dédommagement proportionné comme la livraison offerte la prochaine fois, puis faire un suivi", "Rembourser toute une année de commandes", "Lui dire que les livraisons sont souvent en retard"]), 1, t("Fix, then compensate proportionately, then follow up.", "Corriger, puis dédommager de façon proportionnée, puis faire un suivi.")),
      vocab("resolution", "medium", t("After five refunds for the same problem, a team asks \"why?\" again and again and discovers that the payment form lets agents type a meter number without checking it.", "Après cinq remboursements pour le même problème, une équipe demande « pourquoi ? » encore et encore et découvre que le formulaire de paiement laisse les agents taper un numéro de compteur sans le vérifier."), t("What has the team found, and what does it mean?", "Qu'a trouvé l'équipe, et que signifie le terme ?"), t(["The root cause: the deepest reason, which, once fixed, stops the problem coming back", "A symptom: what the customer sees", "Compensation: what the customer gets", "A ticket: a case number"], ["La cause racine : la raison profonde, qui, une fois corrigée, empêche le problème de revenir", "Un symptôme : ce que voit le client", "Le dédommagement : ce que reçoit le client", "Un ticket : un numéro de dossier"]), 0, t("Asking why repeatedly leads to the root cause. The failed payment is the symptom; refunds are the remedy.", "Demander pourquoi plusieurs fois mène à la cause racine. Le paiement échoué est le symptôme ; les remboursements sont le remède.")),
      vocab("resolution", "hard", t("A customer's internet problem is first handled at the shop counter, then by the technical team, and finally by the network supplier's engineers.", "Le problème Internet d'un client est d'abord traité au comptoir de la boutique, puis par l'équipe technique, et enfin par les ingénieurs du fournisseur de réseau."), t("How is this support organized, and what does it mean?", "Comment cette assistance est-elle organisée, et que signifie le terme ?"), t(["Omnichannel: the same answer on every channel", "Support levels: level 1 first contact, level 2 specialists, level 3 experts and suppliers", "A cold transfer: passing the problem without explanation", "Churn: the customer leaving"], ["L'omnicanal : la même réponse sur chaque canal", "Les niveaux d'assistance : niveau 1 premier contact, niveau 2 spécialistes, niveau 3 experts et fournisseurs", "Un transfert à froid : passer le problème sans explication", "L'attrition : le client qui part"]), 1, t("Counter, technical team and supplier are levels 1, 2 and 3 of support. Nothing says the case moved without explanation.", "Comptoir, équipe technique et fournisseur sont les niveaux 1, 2 et 3 de l'assistance. Rien n'indique que le dossier est passé sans explication.")),
      scn("resolution", "hard", t("A customer asks to speak to the manager after an agent has explained the policy twice. The agent is sure the answer will be the same.", "Un client demande à parler au responsable après que l'agent a expliqué la règle deux fois. L'agent est sûr que la réponse sera la même."), t("What should the agent do?", "Que doit faire l'agent ?"), t(["Refuse: the manager will say the same", "Agree politely, brief the manager fully so the customer does not repeat, and tell the customer when the manager will see him", "Tell the customer the manager is absent", "Ask the customer to write a letter"], ["Refuser : le responsable dira la même chose", "Accepter poliment, informer complètement le responsable pour que le client ne répète pas, et dire au client quand le responsable le recevra", "Dire au client que le responsable est absent", "Demander au client d'écrire une lettre"]), 1, t("A request for a manager after a fair try is a reason to escalate; refusing or lying destroys trust.", "Une demande de responsable après un vrai effort justifie l'escalade ; refuser ou mentir détruit la confiance.")),
      mc("resolution", "medium", t("Why call a customer a few days after solving their complaint?", "Pourquoi appeler un client quelques jours après avoir réglé sa réclamation ?"), t(["To sell more", "To check the solution worked and show care, which builds loyalty", "Because the law requires it", "To ask them to complain less"], ["Pour vendre plus", "Pour vérifier que la solution a marché et montrer de l'attention, ce qui fidélise", "Parce que la loi l'impose", "Pour lui demander de moins se plaindre"]), 1, t("Follow-up confirms the fix and turns a complaint into loyalty.", "Le suivi confirme la solution et transforme une réclamation en fidélité.")),
    ],
  };
}
