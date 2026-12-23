import { kit } from "../kit.mjs";

export default function build(language) {
  const { t, text, tip, check, mc, ms, ord, tf, scenarioCheck, scn, vocab, vocabCheck, glossary, exercise, videos } = kit(language);
  return {
    order: 5,
    id: "customer-service-digital",
    title: t("Mobile Money and Digital Support", "Mobile money et assistance numérique"),
    summary: t(
      "Course 5 of 7 in the Zebron Customer Service Program. Serving mobile money customers (cash-in, cash-out, float, failed transfers, reversals), protecting them from fraud, and digital support: tickets, knowledge bases, chatbots, self-service and personal data.",
      "Cours 5 sur 7 du programme Zebron Service client. Servir les clients du mobile money (dépôt, retrait, float, transferts échoués, annulations), les protéger contre la fraude, et l'assistance numérique : tickets, bases de connaissances, chatbots, libre-service et données personnelles.",
    ),
    description: t(
      "Mobile money (MTN Mobile Money, Orange Money and others) is part of daily life in Cameroon, and so are its problems: a transfer sent to the wrong number, money that left but did not arrive, an agent with no float, a fraudster's call. This course teaches how to serve mobile money customers, how to handle failed transactions and reversal requests, how to recognise and prevent fraud (social engineering, phishing, fake messages), and how digital support works: tickets, knowledge bases, chatbots, self-service and the protection of personal data.\n\nOperators' own procedures, fees and limits change: always follow the current official rules of the operator or your company. The businesses and people in the examples are fictional.",
      "Le mobile money (MTN Mobile Money, Orange Money et d'autres) fait partie de la vie quotidienne au Cameroun, tout comme ses problèmes : un transfert envoyé au mauvais numéro, de l'argent parti mais pas arrivé, un agent sans float, l'appel d'un fraudeur. Ce cours enseigne comment servir les clients du mobile money, comment traiter les opérations échouées et les demandes d'annulation, comment reconnaître et prévenir la fraude (ingénierie sociale, hameçonnage, faux messages), et comment fonctionne l'assistance numérique : tickets, bases de connaissances, chatbots, libre-service et protection des données personnelles.\n\nLes procédures, frais et plafonds des opérateurs changent : suivez toujours les règles officielles en vigueur de l'opérateur ou de votre entreprise. Les entreprises et les personnes des exemples sont fictives.",
    ),
    level: "intermediate",
    cover: "teal",
    outcomes: t(
      [
        "Explain mobile money operations simply: cash-in, cash-out, transfers, fees and references",
        "Handle failed transactions and wrong transfers with the official reversal procedure",
        "Recognise social engineering, phishing and fake payment messages, and protect customers",
        "Use tickets, a knowledge base and chatbots to give fast, consistent digital support",
        "Protect customers' personal data in every channel",
      ],
      [
        "Expliquer simplement les opérations mobile money : dépôt, retrait, transfert, frais et références",
        "Traiter les opérations échouées et les transferts erronés avec la procédure officielle d'annulation",
        "Reconnaître l'ingénierie sociale, l'hameçonnage et les faux messages de paiement, et protéger les clients",
        "Utiliser les tickets, une base de connaissances et les chatbots pour une assistance numérique rapide et cohérente",
        "Protéger les données personnelles des clients sur tous les canaux",
      ],
    ),
    skills: t(
      ["Mobile money service", "Fraud prevention", "Ticketing", "Knowledge management", "Data protection"],
      ["Service mobile money", "Prévention de la fraude", "Gestion des tickets", "Gestion des connaissances", "Protection des données"],
    ),
    quiz: {
      name: t("Customer Service 5: Mobile Money and Digital Support", "Service client 5 : mobile money et assistance numérique"),
      slug: "customer-service-digital",
      description: t("Mobile money operations, failed transactions and reversals, fraud prevention, tickets, knowledge bases, chatbots and personal data.", "Opérations mobile money, opérations échouées et annulations, prévention de la fraude, tickets, bases de connaissances, chatbots et données personnelles."),
      tags: t(["customer service", "mobile money", "fraud", "digital support"], ["service client", "mobile money", "fraude", "assistance numérique"]),
    },
    topics: [
      { key: "momo", name: t("Serving mobile money customers", "Servir les clients du mobile money"), description: t("Cash-in, cash-out, float, fees, references, failed transfers and reversals.", "Dépôt, retrait, float, frais, références, transferts échoués et annulations.") },
      { key: "fraud", name: t("Fraud and customer protection", "Fraude et protection des clients"), description: t("Social engineering, phishing, fake messages, PINs and one-time codes.", "Ingénierie sociale, hameçonnage, faux messages, codes PIN et codes à usage unique.") },
      { key: "digital", name: t("Digital support tools", "Les outils de l'assistance numérique"), description: t("Tickets, knowledge bases, chatbots, self-service and personal data.", "Tickets, bases de connaissances, chatbots, libre-service et données personnelles.") },
    ],
    modules: [
      {
        id: "mobile-money",
        title: t("Serving Mobile Money Customers", "Servir les clients du mobile money"),
        lessons: [
          {
            id: "momo-basics",
            title: t("How Mobile Money Service Works", "Comment fonctionne le service mobile money"),
            minutes: 8,
            blocks: [
              ...videos(5),
              text(t(`
                ## The basic operations

                - **Cash-in** (*dépôt*): the customer gives cash to an agent, who sends the same value to the customer's mobile money account.
                - **Cash-out** (*retrait*): the customer sends value from the account to the agent, who gives cash.
                - **Transfer** (*transfert*): from one account to another, sometimes to another operator or a bank.
                - **Payments:** bills (electricity, water, TV), school fees, merchants, airtime.

                Each operation has a **transaction reference** (*référence* or *ID de transaction*) in the confirmation message. It is the key to every complaint: ask for it first.

                ## Agents and float

                An **agent** (*point de vente* or *agent mobile money*) needs two kinds of money: **cash** in the drawer and **float** (*float* or *liquidité électronique*), the electronic value on the agent account. An agent with no float cannot do a cash-in; an agent with no cash cannot do a cash-out. Saying "no network" when the real problem is no float or no cash misleads customers; say the truth and, if possible, direct them to the nearest agent who can serve them.

                ## Fees

                Fees depend on the operation, the amount and the operator, and they change. Show the **current official fee list** where customers can see it, tell the customer the fee before the operation, and never charge more than the official fee.
              `, `
                ## Les opérations de base

                - **Le dépôt** (*cash-in*) : le client remet des espèces à un agent, qui envoie la même valeur sur le compte mobile money du client.
                - **Le retrait** (*cash-out*) : le client envoie la valeur de son compte à l'agent, qui lui remet des espèces.
                - **Le transfert** : d'un compte à un autre, parfois vers un autre opérateur ou une banque.
                - **Les paiements :** factures (électricité, eau, télévision), frais de scolarité, commerçants, crédit de communication.

                Chaque opération a une **référence** ou un **ID de transaction** (*transaction reference*) dans le message de confirmation. C'est la clé de toute réclamation : demandez-la d'abord.

                ## Les agents et le float

                Un **agent mobile money** ou **point de vente** a besoin de deux sortes d'argent : des **espèces** dans le tiroir et du **float** (*liquidité électronique*), la valeur électronique sur le compte agent. Un agent sans float ne peut pas faire de dépôt ; un agent sans espèces ne peut pas faire de retrait. Dire « pas de réseau » quand le vrai problème est l'absence de float ou d'espèces trompe le client ; dites la vérité et, si possible, orientez-le vers l'agent le plus proche qui peut le servir.

                ## Les frais

                Les frais dépendent de l'opération, du montant et de l'opérateur, et ils changent. Affichez la **liste officielle des frais en vigueur** à la vue des clients, annoncez les frais avant l'opération, et ne facturez jamais plus que les frais officiels.
              `)),
              tip(t("Ask every complaining customer for the transaction reference, date, time, amount and the two numbers involved.", "Demandez à chaque client qui se plaint la référence de l'opération, la date, l'heure, le montant et les deux numéros concernés.")),
              check(
                t("An agent has cash but no float. Which operation can she not do?", "Une agente a des espèces mais pas de float. Quelle opération ne peut-elle pas faire ?"),
                t(["A cash-out (withdrawal)", "A cash-in (deposit)", "Greeting customers", "Showing the fee list"], ["Un retrait (cash-out)", "Un dépôt (cash-in)", "Saluer les clients", "Montrer la liste des frais"]),
                1,
                t("A cash-in sends electronic value to the customer, so it needs float.", "Un dépôt envoie de la valeur électronique au client ; il faut donc du float."),
              ),
              vocabCheck(
                t("A customer complains that his 20,000 FCFA payment to a school failed. The agent's first question is: \"Can you show me the confirmation message with the ID of the operation?\"", "Un client se plaint que son paiement de 20 000 FCFA à une école a échoué. La première question de l'agent est : « Pouvez-vous me montrer le message de confirmation avec l'ID de l'opération ? »"),
                t("What is the agent asking for, and why does it matter?", "Que demande l'agent, et pourquoi est-ce important ?"),
                t(["The float: the agent's electronic value", "The transaction reference: the unique ID of the operation, used to trace it", "The PIN: the customer's secret code", "The KYC form: an identity check"], ["Le float : la valeur électronique de l'agent", "La référence de transaction : l'identifiant unique de l'opération, qui permet de la retrouver", "Le code PIN : le code secret du client", "Le formulaire KYC : une vérification d'identité"]),
                1,
                t("The transaction reference identifies the operation so it can be traced. The PIN must never be asked for.", "La référence de transaction identifie l'opération pour qu'on puisse la retrouver. Le code PIN ne doit jamais être demandé."),
              ),
            ],
          },
          {
            id: "failed-transactions",
            title: t("Failed Transactions and Wrong Transfers", "Opérations échouées et transferts erronés"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Money left, but did not arrive

                This is the most stressful mobile money complaint. Method:

                1. **Reassure:** "Money in the system does not disappear; let us trace it."
                2. **Collect the facts:** reference, date and time, amount, sender and receiver numbers, the message received.
                3. **Check the status** with the tools your role allows (or the operator's support line). Often the operation is pending because of a network problem and completes or is returned automatically.
                4. **Open a ticket** if it is not solved at once, give the customer the ticket number and the official delay, and follow up.

                ## Money sent to the wrong number

                A **reversal** (*annulation* or *remboursement d'une opération*) returns a transfer sent by mistake. It is done **only through the operator's official procedure**, usually quickly after the mistake and when the money is still available on the receiving account. Tell the customer:

                - to contact the operator's official customer service **at once**, with the reference;
                - not to deal with strangers who promise to "recover" the money for a fee;
                - that the outcome is not guaranteed if the receiver has already withdrawn the money.

                ## "I sent you money by mistake, send it back"

                When someone calls a customer to say they sent money by mistake, the customer should **check the balance and the official message in their own account**, not a forwarded SMS. If the money really arrived, the safe route is the operator's official reversal procedure, not a direct "refund" to a number given by a stranger.
              `, `
                ## L'argent est parti, mais n'est pas arrivé

                C'est la réclamation mobile money la plus stressante. Méthode :

                1. **Rassurer :** « L'argent ne disparaît pas dans le système ; retrouvons-le. »
                2. **Recueillir les faits :** référence, date et heure, montant, numéros de l'expéditeur et du destinataire, message reçu.
                3. **Vérifier le statut** avec les outils que votre rôle permet (ou la ligne d'assistance de l'opérateur). Souvent, l'opération est en attente à cause du réseau et se termine ou revient automatiquement.
                4. **Ouvrir un ticket** si ce n'est pas réglé tout de suite, donner au client le numéro du ticket et le délai officiel, et assurer le suivi.

                ## L'argent envoyé au mauvais numéro

                Une **annulation** ou **remboursement d'une opération** (*reversal*) rend un transfert envoyé par erreur. Elle se fait **seulement par la procédure officielle de l'opérateur**, en général rapidement après l'erreur et quand l'argent est encore disponible sur le compte destinataire. Dites au client :

                - de contacter **tout de suite** le service client officiel de l'opérateur, avec la référence ;
                - de ne pas traiter avec des inconnus qui promettent de « récupérer » l'argent contre paiement ;
                - que le résultat n'est pas garanti si le destinataire a déjà retiré l'argent.

                ## « Je vous ai envoyé de l'argent par erreur, renvoyez-le »

                Quand quelqu'un appelle un client pour dire qu'il lui a envoyé de l'argent par erreur, le client doit **vérifier le solde et le message officiel dans son propre compte**, pas un SMS transféré. Si l'argent est vraiment arrivé, la voie sûre est la procédure officielle d'annulation de l'opérateur, pas un « remboursement » direct vers un numéro donné par un inconnu.
              `)),
              tip(t("Give every customer with a failed transaction a ticket number and a date when they will hear from you.", "Donnez à chaque client dont l'opération a échoué un numéro de ticket et une date à laquelle vous le recontacterez.")),
              check(
                t("A customer sent 50,000 FCFA to a wrong number ten minutes ago. What should she do?", "Une cliente a envoyé 50 000 FCFA à un mauvais numéro il y a dix minutes. Que doit-elle faire ?"),
                t(["Call the wrong number and insult the person", "Contact the operator's official customer service at once with the reference, to request a reversal", "Pay a stranger who promises to recover it", "Wait a month"], ["Appeler le mauvais numéro et insulter la personne", "Contacter tout de suite le service client officiel de l'opérateur avec la référence, pour demander une annulation", "Payer un inconnu qui promet de récupérer l'argent", "Attendre un mois"]),
                1,
                t("Act fast, through the official channel, with the reference.", "Agir vite, par le canal officiel, avec la référence."),
              ),
              scenarioCheck(
                t("A trader in Mokolo market says 100,000 FCFA left her account for a supplier in Garoua two hours ago, but the supplier has received nothing. She is crying and says it was her whole stock money.", "Une commerçante du marché Mokolo dit que 100 000 FCFA ont quitté son compte pour un fournisseur de Garoua il y a deux heures, mais le fournisseur n'a rien reçu. Elle pleure et dit que c'était tout l'argent de son stock."),
                t("What should the agent do first?", "Que doit faire l'agent en premier ?"),
                t(["Tell her the money is lost", "Reassure her, collect the reference, time, amount and both numbers, and check the operation's status", "Give her 100,000 FCFA from the till", "Tell her to go to Garoua"], ["Lui dire que l'argent est perdu", "La rassurer, recueillir la référence, l'heure, le montant et les deux numéros, et vérifier le statut de l'opération", "Lui donner 100 000 FCFA de la caisse", "Lui dire d'aller à Garoua"]),
                1,
                t("Reassure, collect the facts, trace the operation; then open a ticket if needed.", "Rassurer, recueillir les faits, retrouver l'opération ; puis ouvrir un ticket si nécessaire."),
              ),
            ],
          },
        ],
      },
      {
        id: "fraud",
        title: t("Fraud and Customer Protection", "Fraude et protection des clients"),
        lessons: [
          {
            id: "fraud-types",
            title: t("Social Engineering, Phishing and Fake Messages", "Ingénierie sociale, hameçonnage et faux messages"),
            minutes: 8,
            blocks: [
              text(t(`
                ## How fraudsters work

                Most mobile money and banking fraud does not break the system; it tricks people. This is **social engineering** (*ingénierie sociale*): using trust, fear or urgency to make someone give a code, send money or do an operation.

                Common tricks in Cameroon and elsewhere:

                - **Fake customer service:** "This is your operator; your account will be blocked. Give me the code you just received."
                - **Fake prize:** "You have won 500,000 FCFA. Send 10,000 FCFA in fees to receive it."
                - **Fake payment message:** an SMS or screenshot that looks like a payment, from a normal phone number, to make a seller release goods.
                - **"Sent by mistake":** see the previous lesson.
                - **Phishing** (*hameçonnage*): a link in an SMS, WhatsApp message or email to a fake page that asks for a PIN, password or card number.

                ## The golden rules to repeat to every customer

                1. **Never share your PIN, password or one-time code** (*code à usage unique*, OTP), with anyone, even someone who says they are from the operator or the bank. Real staff never ask for them.
                2. **Check payments in your own account**, never on a screenshot or a forwarded SMS.
                3. **Use only official numbers and channels** (printed on official documents and the official website or app).
                4. **Urgency is a warning sign:** "do it now or your account will be blocked" is how fraud sounds.
              `, `
                ## Comment travaillent les fraudeurs

                La plupart des fraudes au mobile money et à la banque ne cassent pas le système ; elles trompent les gens. C'est l'**ingénierie sociale** (*social engineering*) : utiliser la confiance, la peur ou l'urgence pour faire donner un code, envoyer de l'argent ou faire une opération.

                Ruses fréquentes, au Cameroun comme ailleurs :

                - **Le faux service client :** « Ici votre opérateur ; votre compte va être bloqué. Donnez-moi le code que vous venez de recevoir. »
                - **Le faux gain :** « Vous avez gagné 500 000 FCFA. Envoyez 10 000 FCFA de frais pour le recevoir. »
                - **Le faux message de paiement :** un SMS ou une capture d'écran qui ressemble à un paiement, venant d'un numéro ordinaire, pour qu'un vendeur livre la marchandise.
                - **« Envoyé par erreur » :** voir la leçon précédente.
                - **L'hameçonnage** (*phishing*) : un lien dans un SMS, un message WhatsApp ou un e-mail vers une fausse page qui demande un code PIN, un mot de passe ou un numéro de carte.

                ## Les règles d'or à répéter à chaque client

                1. **Ne partagez jamais votre code PIN, votre mot de passe ou un code à usage unique** (OTP), avec personne, même quelqu'un qui dit venir de l'opérateur ou de la banque. Le vrai personnel ne les demande jamais.
                2. **Vérifiez les paiements dans votre propre compte**, jamais sur une capture d'écran ou un SMS transféré.
                3. **N'utilisez que les numéros et canaux officiels** (imprimés sur les documents officiels et le site ou l'application officiels).
                4. **L'urgence est un signal d'alarme :** « faites-le maintenant ou votre compte sera bloqué », c'est ainsi que sonne la fraude.
              `)),
              tip(t("End every mobile money conversation with: \"Remember, we will never ask for your PIN.\"", "Terminez chaque conversation mobile money par : « Rappelez-vous, nous ne vous demanderons jamais votre code PIN. »")),
              check(
                t("Who may ask a customer for their mobile money PIN?", "Qui peut demander à un client son code PIN mobile money ?"),
                t(["The operator's customer service", "Nobody", "A bank agent", "A family member"], ["Le service client de l'opérateur", "Personne", "Un conseiller bancaire", "Un membre de la famille"]),
                1,
                t("The PIN is secret; no genuine service asks for it.", "Le code PIN est secret ; aucun vrai service ne le demande."),
              ),
              vocabCheck(
                t("A customer receives a call: \"Hello, this is customer service. A problem on your account will block it in 10 minutes. Read me the code that just arrived by SMS.\"", "Un client reçoit un appel : « Bonjour, ici le service client. Un problème sur votre compte va le bloquer dans 10 minutes. Lisez-moi le code qui vient d'arriver par SMS. »"),
                t("Which technique is being used, and what does it mean?", "Quelle technique est utilisée, et que signifie-t-elle ?"),
                t(["A reversal: returning a transfer sent by mistake", "Social engineering: using trust, fear or urgency to make someone give a code or send money", "Escalation: passing a case to a higher level", "A canned response: a prepared answer"], ["Une annulation : rendre un transfert envoyé par erreur", "L'ingénierie sociale : utiliser la confiance, la peur ou l'urgence pour faire donner un code ou envoyer de l'argent", "Une escalade : transmettre un dossier à un niveau supérieur", "Une réponse type : une réponse préparée"]),
                1,
                t("A fake staff member, fear of a block and a 10-minute deadline are social engineering. Real customer service never asks for the code.", "Un faux employé, la peur d'un blocage et un délai de 10 minutes, c'est de l'ingénierie sociale. Le vrai service client ne demande jamais le code."),
              ),
            ],
          },
          {
            id: "protecting-customers",
            title: t("Protecting Customers and Responding to Fraud", "Protéger les clients et réagir à la fraude"),
            minutes: 7,
            blocks: [
              text(t(`
                ## When a customer has been tricked

                Customers who were defrauded feel ashamed and angry. **Do not blame them** ("how could you give your code?"). Act fast:

                1. **Secure the account** according to the procedure: change the PIN, block the account or the SIM if needed.
                2. **Collect the facts:** references, times, numbers used by the fraudster, messages.
                3. **Open a ticket for the fraud team** at once (it is an escalation) and give the customer the number.
                4. **Explain the next steps honestly**, including that recovery is not guaranteed, and how to report to the police if the customer wishes.
                5. **Teach, kindly:** the golden rules, so it does not happen again.

                ## Protecting customers every day

                - Display the golden rules at every counter and in every agency.
                - Check identity carefully for sensitive operations (SIM swap, PIN reset, large withdrawals).
                - Warn customers when you see signs of a scam: an old person sending money to a "prize" number, a customer on the phone being told what to type.
                - Report suspicious numbers and patterns to your fraud team.
              `, `
                ## Quand un client a été trompé

                Les clients victimes de fraude ont honte et sont en colère. **Ne les blâmez pas** (« comment avez-vous pu donner votre code ? »). Agissez vite :

                1. **Sécurisez le compte** selon la procédure : changer le code PIN, bloquer le compte ou la SIM si nécessaire.
                2. **Recueillez les faits :** références, heures, numéros utilisés par le fraudeur, messages.
                3. **Ouvrez tout de suite un ticket pour l'équipe fraude** (c'est une escalade) et donnez le numéro au client.
                4. **Expliquez honnêtement la suite**, y compris que la récupération n'est pas garantie, et comment porter plainte à la police si le client le souhaite.
                5. **Expliquez, avec bienveillance :** les règles d'or, pour que cela ne se reproduise pas.

                ## Protéger les clients au quotidien

                - Affichez les règles d'or à chaque guichet et dans chaque agence.
                - Vérifiez l'identité avec soin pour les opérations sensibles (changement de SIM, réinitialisation du PIN, gros retraits).
                - Prévenez les clients quand vous voyez des signes d'arnaque : une personne âgée qui envoie de l'argent à un numéro « gagnant », un client au téléphone à qui l'on dicte quoi taper.
                - Signalez les numéros et les schémas suspects à votre équipe fraude.
              `)),
              tip(t("If a customer is on the phone while doing an operation and looks nervous, ask gently: \"Who is telling you to do this?\"", "Si un client est au téléphone pendant une opération et semble nerveux, demandez doucement : « Qui vous dit de faire cela ? »")),
              check(
                t("What should you NOT do with a customer who has been defrauded?", "Que ne faut-il PAS faire avec un client victime de fraude ?"),
                t(["Secure the account", "Blame him for giving his code", "Open a ticket for the fraud team", "Explain the next steps honestly"], ["Sécuriser le compte", "Lui reprocher d'avoir donné son code", "Ouvrir un ticket pour l'équipe fraude", "Expliquer honnêtement la suite"]),
                1,
                t("Blame adds shame and does not help; act fast and teach kindly.", "Le blâme ajoute de la honte et n'aide pas ; agissez vite et expliquez avec bienveillance."),
              ),
              scenarioCheck(
                t("At a mobile money agency in Bertoua, an elderly man is sending 30,000 FCFA \"to receive a 1,000,000 FCFA prize\" while someone on the phone tells him what to type.", "Dans une agence mobile money de Bertoua, un homme âgé envoie 30 000 FCFA « pour recevoir un gain de 1 000 000 FCFA » pendant que quelqu'un au téléphone lui dicte quoi taper."),
                t("What should the agent do?", "Que doit faire l'agent ?"),
                t(["Do the operation: it is his money", "Gently stop, explain that real prizes never ask for fees, advise him not to send, and report the number", "Laugh at him", "Ask for a commission to help"], ["Faire l'opération : c'est son argent", "Arrêter doucement, expliquer qu'un vrai gain ne demande jamais de frais, lui conseiller de ne pas envoyer, et signaler le numéro", "Se moquer de lui", "Demander une commission pour l'aider"]),
                1,
                t("Spotting and kindly stopping a scam protects the customer; it is part of service.", "Repérer et arrêter avec tact une arnaque protège le client ; cela fait partie du service."),
              ),
            ],
          },
        ],
      },
      {
        id: "digital-support",
        title: t("Digital Support Tools", "Les outils de l'assistance numérique"),
        lessons: [
          {
            id: "tickets-knowledge-base",
            title: t("Tickets and the Knowledge Base", "Les tickets et la base de connaissances"),
            minutes: 8,
            blocks: [
              text(t(`
                ## The ticketing system

                A **ticketing system** (*outil de gestion des tickets*) records every customer case as a **ticket**: a number, the customer, the channel, the problem, the owner, the **priority**, the **status** (new, in progress, waiting for customer, resolved, closed) and the history. It lets a team:

                - see every open case and who owns it, so nothing is forgotten;
                - hand over between shifts and channels without the customer repeating (omnichannel, course 2);
                - measure delays and volumes (course 6).

                A good ticket can be understood by a colleague who never met the customer: facts, references, what was checked, what was promised and when.

                ## The knowledge base

                A **knowledge base** (*base de connaissances*) is the team's library of answers: procedures, fees, product details, solutions to common problems, written once and kept up to date. It gives every agent the same, correct answer, helps new staff learn and can be published for customers (help pages, FAQs).

                Rules: one owner per article, a date of last check, simple words, and remove or update what is no longer true. A wrong article is worse than none.
              `, `
                ## L'outil de gestion des tickets

                Un **outil de gestion des tickets** (*ticketing system*) enregistre chaque dossier client comme un **ticket** : un numéro, le client, le canal, le problème, le responsable, la **priorité**, le **statut** (nouveau, en cours, en attente du client, résolu, clos) et l'historique. Il permet à une équipe :

                - de voir chaque dossier ouvert et son responsable, pour que rien ne soit oublié ;
                - de passer le relais entre équipes et canaux sans que le client ait à répéter (l'omnicanal, cours 2) ;
                - de mesurer les délais et les volumes (cours 6).

                Un bon ticket est compréhensible par un collègue qui n'a jamais vu le client : faits, références, ce qui a été vérifié, ce qui a été promis et quand.

                ## La base de connaissances

                Une **base de connaissances** (*knowledge base*) est la bibliothèque de réponses de l'équipe : procédures, frais, détails des produits, solutions aux problèmes fréquents, écrits une fois et tenus à jour. Elle donne à chaque agent la même réponse juste, aide les nouveaux à apprendre et peut être publiée pour les clients (pages d'aide, FAQ).

                Règles : un responsable par article, une date de dernière vérification, des mots simples, et retirer ou corriger ce qui n'est plus vrai. Un article faux est pire que pas d'article.
              `)),
              tip(t("When you solve a new kind of problem, write it in the knowledge base the same day.", "Quand vous réglez un nouveau type de problème, écrivez-le dans la base de connaissances le jour même.")),
              check(
                t("What is the status of a ticket where the agent is waiting for the customer to send a document?", "Quel est le statut d'un ticket quand l'agent attend que le client envoie un document ?"),
                t(["Closed", "Waiting for customer", "New", "Resolved"], ["Clos", "En attente du client", "Nouveau", "Résolu"]),
                1,
                t("The case is open but depends on the customer.", "Le dossier est ouvert mais dépend du client."),
              ),
              vocabCheck(
                t("Three agents of an insurance company give three different answers about the documents needed for a car claim. The manager writes one official answer, with a date, that all agents must use.", "Trois agents d'une compagnie d'assurance donnent trois réponses différentes sur les pièces nécessaires pour un sinistre automobile. Le responsable écrit une réponse officielle, datée, que tous les agents doivent utiliser."),
                t("Where should that answer live, and what is it?", "Où doit se trouver cette réponse, et qu'est-ce que c'est ?"),
                t(["In a ticket: the record of one customer case", "In the knowledge base: the team's library of correct, up-to-date answers", "In the complaint log: the list of complaints", "In a chatbot only"], ["Dans un ticket : la trace d'un dossier client", "Dans la base de connaissances : la bibliothèque de réponses justes et à jour de l'équipe", "Dans le registre des réclamations : la liste des réclamations", "Seulement dans un chatbot"]),
                1,
                t("A shared, dated answer for everyone belongs in the knowledge base. A ticket records one case, not the official answer.", "Une réponse partagée et datée pour tous a sa place dans la base de connaissances. Un ticket trace un dossier, pas la réponse officielle."),
              ),
            ],
          },
          {
            id: "chatbots-self-service-data",
            title: t("Chatbots, Self-service and Personal Data", "Chatbots, libre-service et données personnelles"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Self-service and chatbots

                **Self-service** (*libre-service*, *selfcare*) lets customers do simple things themselves, any time: check a balance, buy a bundle, download a statement, through an app, USSD menu, website or WhatsApp. A **chatbot** (*agent conversationnel*) answers common questions automatically.

                They are good for **simple, frequent requests**, and free agents for harder cases. They fail customers when:

                - there is **no easy way to reach a human** for complex or sensitive problems;
                - answers are wrong or out of date (they should come from the knowledge base);
                - they only work in one language, or need a smartphone and data the customer does not have.

                Always offer a clear path to a person, and keep phone and counter service for those who need it.

                ## Personal data

                Customers' **personal data** (*données personnelles*): names, numbers, ID documents, addresses, balances, transactions, health details. Protect them:

                - Collect only what is needed, through official channels.
                - Never post or forward them in personal WhatsApp groups, never take photos of customers' documents on your own phone.
                - Share only with the customer, or people they authorize, after identity checks.
                - Lock your screen when you leave your desk.
                - Report a data leak or a lost device to your supervisor at once.

                Cameroon, like the United States and many other countries, has rules on personal data; your company's policy tells you how to apply them.
              `, `
                ## Le libre-service et les chatbots

                Le **libre-service** (*self-service*, *selfcare*) permet aux clients de faire eux-mêmes les choses simples, à toute heure : consulter un solde, acheter un forfait, télécharger un relevé, par une application, un menu USSD, un site ou WhatsApp. Un **chatbot** (*agent conversationnel*) répond automatiquement aux questions fréquentes.

                Ils conviennent aux **demandes simples et fréquentes** et libèrent les agents pour les cas difficiles. Ils déçoivent les clients quand :

                - il n'y a **pas de moyen simple de joindre un humain** pour les problèmes complexes ou sensibles ;
                - les réponses sont fausses ou dépassées (elles doivent venir de la base de connaissances) ;
                - ils ne marchent que dans une langue, ou exigent un smartphone et des données que le client n'a pas.

                Proposez toujours un chemin clair vers une personne, et gardez le téléphone et le guichet pour ceux qui en ont besoin.

                ## Les données personnelles

                Les **données personnelles** (*personal data*) des clients : noms, numéros, pièces d'identité, adresses, soldes, opérations, informations de santé. Protégez-les :

                - Ne collectez que le nécessaire, par les canaux officiels.
                - Ne les publiez ni ne les transférez jamais dans des groupes WhatsApp personnels, ne photographiez jamais les pièces des clients avec votre propre téléphone.
                - Ne les partagez qu'avec le client, ou les personnes qu'il autorise, après vérification d'identité.
                - Verrouillez votre écran quand vous quittez votre poste.
                - Signalez tout de suite à votre superviseur une fuite de données ou un appareil perdu.

                Le Cameroun, comme les États-Unis et beaucoup d'autres pays, a des règles sur les données personnelles ; la politique de votre entreprise vous dit comment les appliquer.
              `)),
              tip(t("Test your own chatbot or app once a month as a customer: can you reach a human in under a minute?", "Testez une fois par mois votre propre chatbot ou application comme un client : pouvez-vous joindre un humain en moins d'une minute ?")),
              check(
                t("When does a chatbot fail customers?", "Quand un chatbot déçoit-il les clients ?"),
                t(["When it answers simple questions at night", "When there is no easy way to reach a human for complex problems", "When it gives the opening hours", "When it is fast"], ["Quand il répond la nuit aux questions simples", "Quand il n'y a pas de moyen simple de joindre un humain pour les problèmes complexes", "Quand il donne les horaires", "Quand il est rapide"]),
                1,
                t("Self-service must always offer a clear path to a person.", "Le libre-service doit toujours offrir un chemin clair vers une personne."),
              ),
              scenarioCheck(
                t("An agent in Douala takes photos of customers' ID cards with her own phone \"to work faster\" and shares them in a WhatsApp group with colleagues.", "Une agente de Douala photographie les pièces d'identité des clients avec son propre téléphone « pour aller plus vite » et les partage dans un groupe WhatsApp avec ses collègues."),
                t("What is the problem, and what should she do?", "Quel est le problème, et que doit-elle faire ?"),
                t(["No problem: colleagues can see them", "It exposes personal data; she should stop, delete them, use only the official system and tell her supervisor", "She should use a better camera", "She should share them only with her family"], ["Aucun problème : les collègues peuvent les voir", "Cela expose des données personnelles ; elle doit arrêter, les supprimer, utiliser seulement le système officiel et prévenir son superviseur", "Elle doit utiliser un meilleur appareil photo", "Elle doit les partager seulement avec sa famille"]),
                1,
                t("Personal data stays in official systems; a personal phone and group chats expose customers to fraud.", "Les données personnelles restent dans les systèmes officiels ; un téléphone personnel et des groupes de discussion exposent les clients à la fraude."),
              ),
            ],
          },
        ],
      },
      {
        id: "digital-vocabulary",
        title: t("Vocabulary", "Vocabulaire"),
        lessons: [
          {
            id: "digital-glossary",
            title: t("Key Terms: Mobile Money and Digital Support", "Les mots clés : mobile money et assistance numérique"),
            minutes: 6,
            blocks: [
              glossary(t("Glossary", "Glossaire"), [
                ["cash-in", "dépôt (cash-in)", "Giving cash to an agent to receive the same value on a mobile money account.", "Remettre des espèces à un agent pour recevoir la même valeur sur un compte mobile money."],
                ["cash-out", "retrait (cash-out)", "Sending value to an agent to receive cash.", "Envoyer de la valeur à un agent pour recevoir des espèces."],
                ["float", "float (liquidité électronique)", "The electronic value on an agent's account, needed for cash-ins.", "La valeur électronique sur le compte d'un agent, nécessaire pour les dépôts."],
                ["transaction reference", "référence (ID) de transaction", "The unique identifier of an operation, used to trace it.", "L'identifiant unique d'une opération, qui permet de la retrouver."],
                ["reversal", "annulation (remboursement d'une opération)", "Returning a transfer sent by mistake, through the operator's official procedure.", "Rendre un transfert envoyé par erreur, par la procédure officielle de l'opérateur."],
                ["social engineering", "ingénierie sociale", "Using trust, fear or urgency to make someone give a code or send money.", "Utiliser la confiance, la peur ou l'urgence pour faire donner un code ou envoyer de l'argent."],
                ["phishing", "hameçonnage", "A message with a link to a fake page that asks for secret details.", "Un message avec un lien vers une fausse page qui demande des informations secrètes."],
                ["one-time code (OTP)", "code à usage unique (OTP)", "A short code sent to confirm one operation; never to be shared.", "Un code court envoyé pour confirmer une opération ; à ne jamais partager."],
                ["ticketing system", "outil de gestion des tickets", "The tool that records every case as a ticket with an owner, priority and status.", "L'outil qui enregistre chaque dossier comme un ticket avec un responsable, une priorité et un statut."],
                ["priority", "priorité", "How urgent a ticket is, which decides the order of work.", "Le degré d'urgence d'un ticket, qui décide de l'ordre de traitement."],
                ["knowledge base", "base de connaissances", "The team's library of correct, up-to-date answers and procedures.", "La bibliothèque de réponses et de procédures justes et à jour de l'équipe."],
                ["chatbot", "chatbot (agent conversationnel)", "A program that answers common questions automatically.", "Un programme qui répond automatiquement aux questions fréquentes."],
                ["self-service", "libre-service (selfcare)", "Customers doing simple operations themselves through an app, USSD, web or WhatsApp.", "Les clients font eux-mêmes les opérations simples par une application, l'USSD, le web ou WhatsApp."],
                ["personal data", "données personnelles", "Any information about an identifiable person: name, number, ID, balance, health.", "Toute information sur une personne identifiable : nom, numéro, pièce, solde, santé."],
              ]),
              tip(t("Explain three of these terms to a family member in plain words: if they understand, you do too.", "Expliquez trois de ces termes à un proche avec des mots simples : s'il comprend, vous aussi."),),
              vocabCheck(
                t("An SMS says: \"Your Orange Money account is suspended. Click here to reactivate: http://orange-money-verify.example\" and the page asks for the PIN.", "Un SMS dit : « Votre compte Orange Money est suspendu. Cliquez ici pour le réactiver : http://orange-money-verify.example » et la page demande le code PIN."),
                t("What is this, and what does it mean?", "Qu'est-ce que c'est, et que signifie le terme ?"),
                t(["A reversal: returning a wrong transfer", "Phishing: a message with a link to a fake page that asks for secret details", "Self-service: the official app", "A knowledge base: official help pages"], ["Une annulation : rendre un transfert erroné", "L'hameçonnage : un message avec un lien vers une fausse page qui demande des informations secrètes", "Le libre-service : l'application officielle", "Une base de connaissances : les pages d'aide officielles"]),
                1,
                t("A link to a fake page asking for the PIN is phishing; official services never ask for the PIN.", "Un lien vers une fausse page qui demande le code PIN, c'est de l'hameçonnage ; les services officiels ne demandent jamais le PIN."),
              ),
              exercise({
                title: t("Build an anti-fraud card", "Créer une fiche anti-fraude"),
                situation: t("Your agency, shop or office serves many mobile money users who are not used to digital tools.", "Votre agence, boutique ou bureau sert beaucoup d'utilisateurs du mobile money peu habitués au numérique."),
                diagnose: t(["List the three scams your customers meet most often.", "Ask five customers whether they know the golden rules."], ["Listez les trois arnaques que vos clients rencontrent le plus.", "Demandez à cinq clients s'ils connaissent les règles d'or."]),
                plan: t(["Write a one-page card in French and English (and Pidgin if useful): the golden rules, the official numbers, what to do after a mistake or fraud."], ["Rédigez une fiche d'une page en français et en anglais (et en pidgin si utile) : les règles d'or, les numéros officiels, quoi faire après une erreur ou une fraude."]),
                act: t(["Display it and explain it to every customer for two weeks."], ["Affichez-la et expliquez-la à chaque client pendant deux semaines."]),
                measure: t(["Count fraud complaints and wrong-transfer cases before and after."], ["Comptez les plaintes pour fraude et les transferts erronés, avant et après."]),
              }),
            ],
          },
        ],
      },
    ],
    questions: [
      // momo
      mc("momo", "easy", t("What is a cash-out?", "Qu'est-ce qu'un retrait (cash-out) ?"), t(["Giving cash to receive electronic value", "Sending value to an agent to receive cash", "Buying airtime", "Opening an account"], ["Remettre des espèces pour recevoir de la valeur électronique", "Envoyer de la valeur à un agent pour recevoir des espèces", "Acheter du crédit", "Ouvrir un compte"]), 1, t("Cash-out turns electronic value into cash.", "Le retrait transforme la valeur électronique en espèces.")),
      mc("momo", "easy", t("What should you ask for first when a customer reports a failed operation?", "Que faut-il demander d'abord quand un client signale une opération échouée ?"), t(["The PIN", "The transaction reference, date, time, amount and numbers", "The customer's salary", "A photo of the customer"], ["Le code PIN", "La référence de l'opération, la date, l'heure, le montant et les numéros", "Le salaire du client", "Une photo du client"]), 1, t("The reference and details let you trace the operation; never ask for the PIN.", "La référence et les détails permettent de retrouver l'opération ; ne demandez jamais le PIN.")),
      tf("momo", "medium", t("An agent with no float should tell customers \"there is no network\" to avoid long explanations.", "Un agent sans float doit dire aux clients « il n'y a pas de réseau » pour éviter de longues explications."), false, t("Tell the truth and direct customers to an agent who can serve them.", "Dites la vérité et orientez les clients vers un agent qui peut les servir.")),
      ord("momo", "medium", t("Put the steps for a \"money left but did not arrive\" complaint in order.", "Remettez dans l'ordre les étapes d'une réclamation « l'argent est parti mais n'est pas arrivé »."), t(["Reassure the customer", "Collect the reference and details", "Check the operation's status", "Open a ticket if not solved", "Follow up with the customer"], ["Rassurer le client", "Recueillir la référence et les détails", "Vérifier le statut de l'opération", "Ouvrir un ticket si ce n'est pas réglé", "Assurer le suivi avec le client"]), t("Reassure, collect, check, ticket, follow up.", "Rassurer, recueillir, vérifier, ouvrir un ticket, suivre.")),
      scn("momo", "medium", t("A customer at an agency in Nkongsamba asks how much it costs to send 75,000 FCFA. The agent is not sure of the latest fees.", "Un client d'une agence de Nkongsamba demande combien coûte l'envoi de 75 000 FCFA. L'agent n'est pas sûr des derniers frais."), t("What should the agent do?", "Que doit faire l'agent ?"), t(["Guess a number", "Check the current official fee list (displayed or in the official app) and tell him before the operation", "Charge a round 2,000 FCFA", "Tell him fees do not matter"], ["Deviner un chiffre", "Vérifier la liste officielle des frais en vigueur (affichée ou dans l'application officielle) et la lui dire avant l'opération", "Facturer 2 000 FCFA tout rond", "Lui dire que les frais ne comptent pas"]), 1, t("Fees change: use the current official list and announce it before.", "Les frais changent : utilisez la liste officielle en vigueur et annoncez-la avant.")),
      scn("momo", "hard", t("A woman says a stranger called her: he sent 25,000 FCFA \"by mistake\" and asks her to send it back to another number. She shows a forwarded SMS.", "Une femme dit qu'un inconnu l'a appelée : il lui aurait envoyé 25 000 FCFA « par erreur » et lui demande de les renvoyer sur un autre numéro. Elle montre un SMS transféré."), t("What is the best advice?", "Quel est le meilleur conseil ?"), t(["Send the money back at once to the number he gave", "Check her own balance and official messages; if nothing arrived, send nothing; if money did arrive, use only the operator's official reversal procedure", "Send half", "Give the man her PIN so he can check"], ["Renvoyer tout de suite l'argent au numéro donné", "Vérifier son propre solde et les messages officiels ; si rien n'est arrivé, ne rien envoyer ; si l'argent est arrivé, passer seulement par la procédure officielle d'annulation de l'opérateur", "Envoyer la moitié", "Donner son code PIN à l'homme pour qu'il vérifie"]), 1, t("Forwarded SMS can be fake; only her own account and the official procedure are safe.", "Un SMS transféré peut être faux ; seuls son propre compte et la procédure officielle sont sûrs.")),
      vocab("momo", "medium", t("A customer brings 40,000 FCFA in notes to an agent in Kumba and asks for it to be put on her MTN Mobile Money account.", "Une cliente apporte 40 000 FCFA en billets à un agent de Kumba et demande qu'ils soient mis sur son compte MTN Mobile Money."), t("Which operation is this, and what does it need from the agent?", "De quelle opération s'agit-il, et que demande-t-elle à l'agent ?"), t(["A cash-out: the agent needs cash in the drawer", "A cash-in: the agent needs enough float (electronic value)", "A reversal: the agent needs the operator's approval", "A SIM swap: the agent needs a new SIM"], ["Un retrait : l'agent a besoin d'espèces dans le tiroir", "Un dépôt : l'agent a besoin d'assez de float (valeur électronique)", "Une annulation : l'agent a besoin de l'accord de l'opérateur", "Un changement de SIM : l'agent a besoin d'une nouvelle SIM"]), 1, t("Cash in exchange for electronic value is a cash-in, which uses the agent's float.", "Des espèces contre de la valeur électronique, c'est un dépôt, qui utilise le float de l'agent.")),
      vocab("momo", "hard", t("A customer sent 60,000 FCFA to a wrong number five minutes ago. The operator's customer service asks for the reference and starts the official procedure to return the money, explaining that it works only if the receiver has not withdrawn it.", "Un client a envoyé 60 000 FCFA à un mauvais numéro il y a cinq minutes. Le service client de l'opérateur demande la référence et lance la procédure officielle pour rendre l'argent, en expliquant qu'elle ne marche que si le destinataire ne l'a pas retiré."), t("What is being requested, and what does it mean?", "Qu'est-ce qui est demandé, et que signifie le terme ?"), t(["A cash-out: turning value into cash", "A reversal: returning a transfer sent by mistake through the official procedure", "Compensation: a gift for the trouble", "Phishing: a fake page"], ["Un retrait : transformer de la valeur en espèces", "Une annulation : rendre un transfert envoyé par erreur par la procédure officielle", "Un dédommagement : un cadeau pour le désagrément", "L'hameçonnage : une fausse page"]), 1, t("Returning a mistaken transfer through the operator is a reversal; it is not guaranteed once the money is withdrawn.", "Rendre un transfert erroné par l'opérateur, c'est une annulation ; elle n'est pas garantie une fois l'argent retiré.")),
      // fraud
      mc("fraud", "easy", t("Which is a warning sign of fraud?", "Lequel est un signal d'alarme de fraude ?"), t(["A receipt", "Urgency: \"do it now or your account will be blocked\"", "The official fee list", "A greeting"], ["Un reçu", "L'urgence : « faites-le maintenant ou votre compte sera bloqué »", "La liste officielle des frais", "Une salutation"]), 1, t("Pressure and urgency are classic fraud techniques.", "La pression et l'urgence sont des techniques classiques de fraude.")),
      ms("fraud", "medium", t("Which are golden rules to repeat to customers? Select all that apply.", "Lesquelles sont des règles d'or à répéter aux clients ? Choisissez toutes les bonnes réponses."), t(["Never share your PIN or one-time code", "Check payments in your own account", "Use only official numbers and channels", "Send fees to receive a prize"], ["Ne jamais partager son code PIN ou un code à usage unique", "Vérifier les paiements dans son propre compte", "N'utiliser que les numéros et canaux officiels", "Envoyer des frais pour recevoir un gain"]), [0, 1, 2], t("Real prizes never ask for fees.", "Un vrai gain ne demande jamais de frais.")),
      tf("fraud", "easy", t("A real bank or operator employee may ask for your one-time code to \"verify\" your account.", "Un vrai employé de banque ou d'opérateur peut demander votre code à usage unique pour « vérifier » votre compte."), false, t("No genuine staff member ever asks for a PIN or one-time code.", "Aucun vrai employé ne demande jamais un code PIN ou un code à usage unique.")),
      scn("fraud", "medium", t("A clothes seller in Bonamoussadi receives a screenshot of a 45,000 FCFA payment from a new customer, who asks the rider to leave with the goods at once.", "Une vendeuse de vêtements de Bonamoussadi reçoit d'un nouveau client la capture d'écran d'un paiement de 45 000 FCFA ; il demande au livreur de partir tout de suite avec la marchandise."), t("What should she do?", "Que doit-elle faire ?"), t(["Release the goods: the screenshot is proof", "Check that 45,000 FCFA has arrived in her own account before releasing the goods", "Ask for a second screenshot", "Stop accepting mobile money"], ["Remettre la marchandise : la capture est une preuve", "Vérifier que 45 000 FCFA sont arrivés sur son propre compte avant de remettre la marchandise", "Demander une seconde capture", "Ne plus accepter le mobile money"]), 1, t("Only her own account confirms payment; refusing mobile money would lose good customers.", "Seul son propre compte confirme le paiement ; refuser le mobile money ferait perdre de bons clients.")),
      scn("fraud", "hard", t("A customer comes to a bank in Yaoundé after giving his card details on a fake page. He is angry with himself and with the bank.", "Un client vient dans une banque de Yaoundé après avoir donné les données de sa carte sur une fausse page. Il est en colère contre lui-même et contre la banque."), t("What should the agent do first?", "Que doit faire l'agent en premier ?"), t(["Explain that it is his own fault", "Secure the account (block the card) according to the procedure, collect the facts and open a ticket for the fraud team", "Tell him to wait and see", "Give him a new card without blocking the old one"], ["Lui expliquer que c'est sa faute", "Sécuriser le compte (bloquer la carte) selon la procédure, recueillir les faits et ouvrir un ticket pour l'équipe fraude", "Lui dire d'attendre pour voir", "Lui donner une nouvelle carte sans bloquer l'ancienne"]), 1, t("Secure first, then facts and escalation; blame does not help.", "D'abord sécuriser, puis les faits et l'escalade ; le blâme n'aide pas.")),
      vocab("fraud", "medium", t("A customer receives an SMS with a 6-digit code he did not ask for, then a call asking him to read it out \"to cancel a wrong transaction\".", "Un client reçoit par SMS un code à 6 chiffres qu'il n'a pas demandé, puis un appel lui demandant de le lire « pour annuler une opération erronée »."), t("What is the code, and what should he know about it?", "Qu'est-ce que ce code, et que doit-il savoir ?"), t(["A transaction reference: it can be shared with anyone", "A one-time code (OTP): it confirms one operation and must never be shared", "A ticket number: it is given to the customer by support", "Float: the agent's electronic value"], ["Une référence de transaction : on peut la partager avec n'importe qui", "Un code à usage unique (OTP) : il confirme une opération et ne doit jamais être partagé", "Un numéro de ticket : le support le donne au client", "Le float : la valeur électronique de l'agent"]), 1, t("A one-time code confirms an operation; giving it lets the fraudster complete one. It is not a reference or a ticket number.", "Un code à usage unique confirme une opération ; le donner permet au fraudeur d'en faire une. Ce n'est ni une référence ni un numéro de ticket.")),
      vocab("fraud", "hard", t("A man phones an elderly customer pretending to be her grandson in trouble, cries, and asks her to send 80,000 FCFA at once to a friend's number.", "Un homme appelle une cliente âgée en se faisant passer pour son petit-fils en difficulté, pleure, et lui demande d'envoyer tout de suite 80 000 FCFA au numéro d'un ami."), t("Which technique is this, and what does it mean?", "Quelle technique est-ce, et que signifie-t-elle ?"), t(["Phishing: a fake web page", "Social engineering: using trust, fear or urgency to make someone send money", "A reversal: returning money sent by mistake", "Self-service: an operation done by the customer"], ["L'hameçonnage : une fausse page web", "L'ingénierie sociale : utiliser la confiance, la peur ou l'urgence pour faire envoyer de l'argent", "Une annulation : rendre de l'argent envoyé par erreur", "Le libre-service : une opération faite par le client"]), 1, t("Playing on family trust and urgency is social engineering; there is no link or fake page, so it is not phishing.", "Jouer sur la confiance familiale et l'urgence, c'est l'ingénierie sociale ; il n'y a ni lien ni fausse page, donc ce n'est pas de l'hameçonnage.")),
      mc("fraud", "medium", t("Which operations need especially careful identity checks?", "Quelles opérations demandent un contrôle d'identité particulièrement soigneux ?"), t(["Greeting a customer", "SIM swap, PIN reset and large withdrawals", "Giving the opening hours", "Showing the fee list"], ["Saluer un client", "Changement de SIM, réinitialisation du PIN et gros retraits", "Donner les horaires", "Montrer la liste des frais"]), 1, t("These operations give control of the account or the money.", "Ces opérations donnent le contrôle du compte ou de l'argent.")),
      // digital
      mc("digital", "easy", t("What does a ticket's status show?", "Que montre le statut d'un ticket ?"), t(["The customer's mood", "Where the case stands: new, in progress, waiting for customer, resolved, closed", "The agent's salary", "The product price"], ["L'humeur du client", "Où en est le dossier : nouveau, en cours, en attente du client, résolu, clos", "Le salaire de l'agent", "Le prix du produit"]), 1, t("Status shows the stage of the case.", "Le statut indique l'étape du dossier.")),
      ms("digital", "medium", t("What makes a good knowledge base article? Select all that apply.", "Qu'est-ce qui fait un bon article de base de connaissances ? Choisissez toutes les bonnes réponses."), t(["One owner", "A date of last check", "Simple words", "Old information kept just in case"], ["Un responsable", "Une date de dernière vérification", "Des mots simples", "Des informations anciennes gardées au cas où"]), [0, 1, 2], t("Out-of-date information must be removed or corrected.", "Les informations dépassées doivent être retirées ou corrigées.")),
      tf("digital", "medium", t("A chatbot should always offer customers a clear way to reach a person for complex problems.", "Un chatbot doit toujours offrir aux clients un moyen clair de joindre une personne pour les problèmes complexes."), true, t("Self-service without a path to a human fails customers.", "Un libre-service sans chemin vers un humain déçoit les clients.")),
      scn("digital", "medium", t("A telecom company launches a WhatsApp chatbot in French only. Complaints rise from the North-West and South-West regions.", "Une entreprise télécom lance un chatbot WhatsApp en français seulement. Les plaintes augmentent dans les régions du Nord-Ouest et du Sud-Ouest."), t("What is the best fix?", "Quelle est la meilleure solution ?"), t(["Remove the chatbot", "Offer the chatbot in English too, and a clear option to reach a human agent", "Ask customers to learn French", "Reply only by email"], ["Supprimer le chatbot", "Proposer aussi le chatbot en anglais, et une option claire pour joindre un agent humain", "Demander aux clients d'apprendre le français", "Répondre seulement par e-mail"]), 1, t("Serve customers in their language and keep a path to a person.", "Servez les clients dans leur langue et gardez un chemin vers une personne.")),
      scn("digital", "hard", t("A new agent closes tickets as soon as he replies to the customer, even when the problem is not solved. His numbers look excellent but customers keep calling back.", "Un nouvel agent clôt les tickets dès qu'il répond au client, même quand le problème n'est pas réglé. Ses chiffres semblent excellents mais les clients rappellent sans cesse."), t("What should the supervisor do?", "Que doit faire le superviseur ?"), t(["Reward him for closing so many tickets", "Explain that a ticket is resolved only when the problem is solved, coach him on statuses and check reopened tickets", "Hide the reopened tickets", "Ask customers to stop calling"], ["Le récompenser pour avoir clos tant de tickets", "Expliquer qu'un ticket n'est résolu que quand le problème est réglé, le former aux statuts et vérifier les tickets rouverts", "Cacher les tickets rouverts", "Demander aux clients d'arrêter d'appeler"]), 1, t("Closing unsolved tickets hides problems; statuses must reflect reality.", "Clore des tickets non réglés cache les problèmes ; les statuts doivent refléter la réalité.")),
      vocab("digital", "medium", t("Customers of a pay-TV company can renew their subscription, change their package and check their expiry date themselves, at any time, by dialling a USSD menu.", "Les clients d'une société de télévision payante peuvent renouveler leur abonnement, changer de formule et vérifier leur date d'expiration eux-mêmes, à toute heure, en composant un menu USSD."), t("What is this, and what does it mean?", "Qu'est-ce que c'est, et que signifie le terme ?"), t(["A knowledge base: the team's internal answers", "Self-service: customers doing simple operations themselves through an app, USSD, web or WhatsApp", "Escalation: passing the case to a higher level", "A ticket: the record of a case"], ["Une base de connaissances : les réponses internes de l'équipe", "Le libre-service : les clients font eux-mêmes les opérations simples par une application, l'USSD, le web ou WhatsApp", "L'escalade : transmettre le dossier à un niveau supérieur", "Un ticket : la trace d'un dossier"]), 1, t("Customers doing operations themselves through USSD is self-service.", "Les clients qui font eux-mêmes leurs opérations par USSD, c'est le libre-service.")),
      vocab("digital", "hard", t("In a call centre, a ticket about a blocked salary account is marked urgent and handled before a ticket asking for a copy of last year's statement.", "Dans un centre d'appels, un ticket sur un compte de salaire bloqué est marqué urgent et traité avant un ticket demandant une copie du relevé de l'an dernier."), t("Which field decides this order, and what does it mean?", "Quel champ décide de cet ordre, et que signifie-t-il ?"), t(["Status: the stage of the case", "Priority: how urgent a ticket is, which decides the order of work", "Reference: the transaction ID", "Channel: phone or WhatsApp"], ["Le statut : l'étape du dossier", "La priorité : le degré d'urgence d'un ticket, qui décide de l'ordre de traitement", "La référence : l'ID de la transaction", "Le canal : téléphone ou WhatsApp"]), 1, t("Urgency sets priority; status only shows the stage of each ticket.", "L'urgence fixe la priorité ; le statut indique seulement l'étape de chaque ticket.")),
      ms("digital", "medium", t("How should staff protect customers' personal data? Select all that apply.", "Comment le personnel doit-il protéger les données personnelles des clients ? Choisissez toutes les bonnes réponses."), t(["Lock the screen when leaving the desk", "Use only official systems for ID documents", "Share ID photos in a personal WhatsApp group", "Report a lost device at once"], ["Verrouiller l'écran en quittant le poste", "Utiliser seulement les systèmes officiels pour les pièces d'identité", "Partager des photos de pièces dans un groupe WhatsApp personnel", "Signaler tout de suite un appareil perdu"]), [0, 1, 3], t("Personal groups expose customers' data.", "Les groupes personnels exposent les données des clients.")),
    ],
  };
}
