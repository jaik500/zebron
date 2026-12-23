import { kit } from "../kit.mjs";

export default function build(language) {
  const { t, text, tip, check, mc, ms, ord, tf, scenarioCheck, scn, vocab, vocabCheck, glossary, exercise, videos } = kit(language);
  return {
    order: 4,
    id: "customer-service-sectors",
    title: t("Service in Banks, Telecoms, Retail, Hospitality and Public Offices", "Le service dans les banques, les télécoms, le commerce, l'hôtellerie et les services publics"),
    summary: t(
      "Course 4 of 7 in the Zebron Customer Service Program. What service looks like in banks and microfinance, telecom agencies (MTN, Orange and others), shops and markets, hotels and restaurants, hospitals and public offices.",
      "Cours 4 sur 7 du programme Zebron Service client. Le service dans les banques et la microfinance, les agences télécoms (MTN, Orange et autres), les boutiques et les marchés, les hôtels et les restaurants, les hôpitaux et les services publics.",
    ),
    description: t(
      "The rules of good service are the same everywhere, but each sector has its own customers, risks and words. This course looks at service in banks and microfinance (identity checks, confidentiality, statements), telecom agencies (SIM swaps, airtime, data bundles, network coverage), shops, supermarkets and markets (prices, change, returns, upselling), hotels and restaurants (check-in, guests, special requests) and public offices and hospitals (citizens and users, documents, fairness, waiting).\n\nThe businesses and people in the examples are fictional. It ends with a glossary in English and French and vocabulary scenarios.",
      "Les règles du bon service sont les mêmes partout, mais chaque secteur a ses clients, ses risques et ses mots. Ce cours étudie le service dans les banques et la microfinance (vérification d'identité, confidentialité, relevés), les agences télécoms (changement de SIM, crédit de communication, forfaits Internet, couverture réseau), les boutiques, supermarchés et marchés (prix, monnaie, retours, vente additionnelle), les hôtels et restaurants (enregistrement, clients, demandes particulières) et les services publics et hôpitaux (usagers, documents, équité, attente).\n\nLes entreprises et les personnes des exemples sont fictives. Il se termine par un glossaire en français et en anglais et par du vocabulaire en situation.",
    ),
    level: "intermediate",
    cover: "teal",
    outcomes: t(
      [
        "Serve bank and microfinance customers with identity checks, confidentiality and clear explanations",
        "Handle common telecom requests: SIM swaps, airtime, data bundles and coverage problems",
        "Serve well in shops, supermarkets and markets: prices, change, returns and honest upselling",
        "Welcome and look after hotel and restaurant guests",
        "Serve citizens and patients fairly in public offices and hospitals",
      ],
      [
        "Servir les clients des banques et de la microfinance avec vérification d'identité, confidentialité et explications claires",
        "Traiter les demandes télécoms courantes : changement de SIM, crédit, forfaits Internet et problèmes de couverture",
        "Bien servir dans les boutiques, supermarchés et marchés : prix, monnaie, retours et vente additionnelle honnête",
        "Accueillir et prendre soin des clients d'hôtels et de restaurants",
        "Servir équitablement les usagers et les patients dans les services publics et les hôpitaux",
      ],
    ),
    skills: t(
      ["Banking service", "Telecom service", "Retail service", "Hospitality", "Public service"],
      ["Service bancaire", "Service télécom", "Service en magasin", "Hôtellerie", "Service public"],
    ),
    quiz: {
      name: t("Customer Service 4: Service by Sector", "Service client 4 : le service par secteur"),
      slug: "customer-service-sectors",
      description: t("Service in banks and microfinance, telecoms, retail and markets, hospitality, public offices and hospitals.", "Le service dans les banques et la microfinance, les télécoms, le commerce et les marchés, l'hôtellerie, les services publics et les hôpitaux."),
      tags: t(["customer service", "banking", "telecom", "retail", "hospitality", "public service"], ["service client", "banque", "télécoms", "commerce", "hôtellerie", "service public"]),
    },
    topics: [
      { key: "finance-telecom", name: t("Banks, microfinance and telecoms", "Banques, microfinance et télécoms"), description: t("Identity checks, confidentiality, statements, SIM swaps, airtime, data and coverage.", "Vérification d'identité, confidentialité, relevés, changement de SIM, crédit, data et couverture.") },
      { key: "retail-hospitality", name: t("Retail, markets and hospitality", "Commerce, marchés et hôtellerie") , description: t("Prices, change, returns, upselling, check-in, guests and special requests.", "Prix, monnaie, retours, vente additionnelle, enregistrement, clients et demandes particulières.") },
      { key: "public", name: t("Public offices and hospitals", "Services publics et hôpitaux"), description: t("Citizens and users, documents, fairness, waiting, patients and confidentiality.", "Usagers, documents, équité, attente, patients et confidentialité.") },
    ],
    modules: [
      {
        id: "finance-telecom",
        title: t("Banks, Microfinance and Telecoms", "Banques, microfinance et télécoms"),
        lessons: [
          {
            id: "banks-microfinance",
            title: t("Banks and Microfinance", "Banques et microfinance"),
            minutes: 8,
            blocks: [
              ...videos(4),
              text(t(`
                ## What bank customers need

                People bring their money and their worries to a bank or a microfinance institution (*établissement de microfinance*, EMF): salaries, school fees, savings for a project, money from family abroad. They need **safety, clear information and respect**, whatever the size of their account.

                ## Identity checks (KYC)

                Banks must **know their customer**: this is **KYC** (*Know Your Customer*; in French *connaissance du client*). Before opening an account or doing some operations, staff check an identity document (national ID card, passport, residence permit) and sometimes proof of address or income. Banks in the CEMAC zone are supervised by the regional banking commission, **COBAC**.

                Customers sometimes see KYC as a nuisance. Explain **why**: "We check your ID to protect your money: nobody else can open an account or withdraw in your name."

                ## Confidentiality

                A customer's balance, loans and transactions are **confidential** (*confidentialité*). Never discuss them with a relative, a colleague, an employer or anyone on the phone without the procedure for checking identity. Speak quietly at the counter.

                ## Explaining products and fees

                Explain fees, interest and conditions **before** the customer signs: "This account costs 2,500 FCFA a month; a withdrawal at another bank's ATM costs extra." Give the customer an **account statement** (*relevé de compte*) when asked, and help them read it.
              `, `
                ## Ce dont les clients des banques ont besoin

                Les gens confient leur argent et leurs inquiétudes à une banque ou à un établissement de microfinance (EMF) : salaires, frais de scolarité, épargne pour un projet, argent envoyé par la famille à l'étranger. Ils ont besoin de **sécurité, d'informations claires et de respect**, quelle que soit la taille de leur compte.

                ## La vérification d'identité (KYC)

                Les banques doivent **connaître leur client** : c'est le **KYC** (de l'anglais *Know Your Customer* ; en français *connaissance du client*). Avant d'ouvrir un compte ou de faire certaines opérations, le personnel vérifie une pièce d'identité (carte nationale d'identité, passeport, titre de séjour) et parfois un justificatif de domicile ou de revenus. Les banques de la zone CEMAC sont contrôlées par la commission bancaire régionale, la **COBAC**.

                Les clients voient parfois le KYC comme une gêne. Expliquez **pourquoi** : « Nous vérifions votre pièce d'identité pour protéger votre argent : personne d'autre ne peut ouvrir un compte ou retirer à votre nom. »

                ## La confidentialité

                Le solde, les crédits et les opérations d'un client sont **confidentiels** (*confidentiality*). N'en parlez jamais avec un proche, un collègue, un employeur ou quelqu'un au téléphone sans la procédure de vérification d'identité. Parlez bas au guichet.

                ## Expliquer les produits et les frais

                Expliquez les frais, les intérêts et les conditions **avant** la signature : « Ce compte coûte 2 500 FCFA par mois ; un retrait au distributeur d'une autre banque est payant en plus. » Donnez au client un **relevé de compte** (*account statement*) quand il le demande, et aidez-le à le lire.
              `)),
              tip(t("Prepare a one-page list of your fees in plain words, in French and in English, and hand it out.", "Préparez une liste d'une page de vos frais en mots simples, en français et en anglais, et distribuez-la.")),
              check(
                t("A man calls a bank saying he is a customer's brother and asks for her balance. What should the agent do?", "Un homme appelle une banque en disant être le frère d'une cliente et demande son solde. Que doit faire l'agent ?"),
                t(["Give it: family can know", "Refuse politely: account details are confidential and only shared with the customer after identity checks", "Give only an approximate amount", "Ask him to come to the branch and give it there"], ["Le donner : la famille peut savoir", "Refuser poliment : les données du compte sont confidentielles et partagées seulement avec la cliente après vérification d'identité", "Donner seulement un montant approximatif", "Lui demander de venir à l'agence et le lui donner là-bas"]),
                1,
                t("Confidentiality protects the customer, including from relatives.", "La confidentialité protège la cliente, y compris face à ses proches."),
              ),
              vocabCheck(
                t("A young trader wants to open a savings account at an EMF in Bafoussam. The agent asks for her national ID card and explains that it protects her money from anyone using her name.", "Une jeune commerçante veut ouvrir un compte d'épargne dans un EMF de Bafoussam. L'agent lui demande sa carte nationale d'identité et explique que cela protège son argent contre quiconque utiliserait son nom."),
                t("Which concept is the agent applying, and what does it mean?", "Quel concept l'agent applique-t-il, et que signifie-t-il ?"),
                t(["Upselling: offering a bigger account", "KYC (know your customer): checking the customer's identity before opening an account or doing some operations", "An SLA: a promised delay", "Churn: customers leaving the EMF"], ["La vente additionnelle : proposer un plus gros compte", "Le KYC (connaissance du client) : vérifier l'identité du client avant d'ouvrir un compte ou de faire certaines opérations", "Un SLA : un délai promis", "L'attrition : les clients qui quittent l'EMF"]),
                1,
                t("Checking identity before opening an account is KYC, and explaining why turns a rule into good service. Nothing is being sold or promised in time here.", "Vérifier l'identité avant d'ouvrir un compte, c'est le KYC ; expliquer pourquoi transforme une règle en bon service. Rien n'est vendu ni promis en délai ici."),
              ),
            ],
          },
          {
            id: "telecoms",
            title: t("Telecom Agencies: SIM, Airtime, Data and Coverage", "Agences télécoms : SIM, crédit, data et couverture"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Busy agencies, everyday needs

                Telecom agencies and their resellers (MTN, Orange, Camtel and others) serve huge numbers of people: new SIM cards and identification, **airtime** (*crédit de communication*), **data bundles** (*forfaits Internet*), mobile money accounts, lost phones, network problems. Many customers depend on their line to work and to receive money.

                ## SIM swap: a moment of risk

                A **SIM swap** (*changement* or *remplacement de carte SIM*) moves a phone number to a new SIM, for a lost or damaged card. It is also a favourite trick of fraudsters, who take over the number to empty the mobile money account. So agencies must **check identity carefully** (the ID that was used to register the line, and the company's other checks) and never skip a step because the customer is in a hurry or "knows the manager".

                ## Coverage and network problems

                When a customer complains about **coverage** (*couverture réseau*) or slow internet:

                1. Listen and ask where and when: home, office, village, at night?
                2. Check simple causes: the bundle has expired, the phone settings, a full phone memory.
                3. Check known outages in the area, and tell the customer honestly.
                4. If it continues, open a ticket for the technical team with the exact place and times.

                Customers who are not satisfied can complain to the operator's official channels and, if needed, to the telecom regulator (ART, *Agence de Régulation des Télécommunications*).

                ## Bundles and fees

                Explain clearly what a bundle includes, how long it lasts and what happens when it ends. Many complaints ("my data disappeared") come from rules that were never explained.
              `, `
                ## Des agences chargées, des besoins quotidiens

                Les agences télécoms et leurs revendeurs (MTN, Orange, Camtel et d'autres) servent un très grand nombre de personnes : nouvelles cartes SIM et identification, **crédit de communication** (*airtime*), **forfaits Internet** (*data bundles*), comptes mobile money, téléphones perdus, problèmes de réseau. Beaucoup de clients dépendent de leur ligne pour travailler et recevoir de l'argent.

                ## Le changement de SIM : un moment à risque

                Un **changement** ou **remplacement de carte SIM** (*SIM swap*) transfère un numéro sur une nouvelle SIM, pour une carte perdue ou abîmée. C'est aussi une ruse favorite des fraudeurs, qui prennent le contrôle du numéro pour vider le compte mobile money. Les agences doivent donc **vérifier l'identité avec soin** (la pièce utilisée pour identifier la ligne, et les autres contrôles de l'entreprise) et ne jamais sauter une étape parce que le client est pressé ou « connaît le chef ».

                ## Couverture et problèmes de réseau

                Quand un client se plaint de la **couverture réseau** (*coverage*) ou d'un Internet lent :

                1. Écoutez et demandez où et quand : maison, bureau, village, la nuit ?
                2. Vérifiez les causes simples : forfait expiré, réglages du téléphone, mémoire pleine.
                3. Vérifiez les pannes connues dans la zone, et dites-le honnêtement au client.
                4. Si cela continue, ouvrez un ticket pour l'équipe technique avec le lieu exact et les heures.

                Les clients insatisfaits peuvent se plaindre par les canaux officiels de l'opérateur et, si nécessaire, auprès du régulateur des télécommunications (ART, Agence de Régulation des Télécommunications).

                ## Forfaits et frais

                Expliquez clairement ce que comprend un forfait, combien de temps il dure et ce qui se passe à la fin. Beaucoup de réclamations (« mes données ont disparu ») viennent de règles jamais expliquées.
              `)),
              tip(t("Never skip an identity step on a SIM swap, even for a customer you think you know.", "Ne sautez jamais une étape d'identification pour un changement de SIM, même pour un client que vous pensez connaître.")),
              check(
                t("Why must a SIM swap be checked carefully?", "Pourquoi faut-il bien contrôler un changement de SIM ?"),
                t(["Because SIM cards are expensive", "Because fraudsters use SIM swaps to take over numbers and empty mobile money accounts", "Because the law forbids new SIMs", "It does not need checking"], ["Parce que les cartes SIM sont chères", "Parce que les fraudeurs utilisent les changements de SIM pour prendre des numéros et vider des comptes mobile money", "Parce que la loi interdit les nouvelles SIM", "Il n'y a rien à contrôler"]),
                1,
                t("A SIM swap gives control of the number and often of the money linked to it.", "Un changement de SIM donne le contrôle du numéro et souvent de l'argent qui y est lié."),
              ),
              scenarioCheck(
                t("A customer in a hurry at an agency in Ebolowa wants a SIM swap for \"his\" number but has no ID, only a photo of an ID on his phone. He says he knows the agency manager.", "Un client pressé dans une agence d'Ebolowa veut un changement de SIM pour « son » numéro mais n'a pas de pièce d'identité, seulement une photo de pièce sur son téléphone. Il dit connaître le chef d'agence."),
                t("What should the agent do?", "Que doit faire l'agent ?"),
                t(["Do it: the manager is a friend", "Politely explain the identity check that protects his number and money, and say exactly what he must bring", "Do it if he pays extra", "Refuse without explanation"], ["Le faire : le chef est un ami", "Expliquer poliment le contrôle d'identité qui protège son numéro et son argent, et dire exactement ce qu'il doit apporter", "Le faire s'il paie en plus", "Refuser sans explication"]),
                1,
                t("Follow the identity procedure, explain why, and give a clear next step; skipping it helps fraudsters.", "Suivez la procédure d'identification, expliquez pourquoi et donnez une prochaine étape claire ; la sauter aide les fraudeurs."),
              ),
            ],
          },
        ],
      },
      {
        id: "retail-hospitality",
        title: t("Retail, Markets and Hospitality", "Commerce, marchés et hôtellerie"),
        lessons: [
          {
            id: "retail-markets",
            title: t("Shops, Supermarkets and Markets", "Boutiques, supermarchés et marchés"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Prices, change and receipts

                - **Show prices clearly.** Customers distrust hidden prices and "it depends who is asking".
                - **Change** (*la monnaie*): when change is short, say it before the customer pays, and offer options (round down in the customer's favour, mobile money for the difference). Never give sweets instead of change without asking.
                - **Receipts:** give one every time; it protects the customer and the shop.

                ## Returns and exchanges

                Have a clear, written **return policy** (*politique de retour*): which products, how many days, in what state, with which proof. Explain it at the time of sale for expensive items. Apply it the same way for everyone.

                ## Honest upselling and cross-selling

                - **Upselling** (*vente additionnelle* or *montée en gamme*): suggesting a better or bigger version ("the 2-year warranty version").
                - **Cross-selling** (*vente croisée*): suggesting something that goes with the purchase ("a surge protector for the new TV, because of power cuts").

                Both are good service **when they help the customer**. Pushing what the customer does not need, or hiding that it costs more, destroys trust.

                ## In the market

                In markets, service is personal: greeting, remembering regular customers, a fair *cadeau* (a little extra) for a loyal buyer, honest weights. Bargaining is normal; respect is too. A trader known for honest weights and polite words keeps customers for years.
              `, `
                ## Prix, monnaie et reçus

                - **Affichez clairement les prix.** Les clients se méfient des prix cachés et du « ça dépend de qui demande ».
                - **La monnaie** (*change*) : quand elle manque, dites-le avant que le client paie, et proposez des options (arrondir en faveur du client, mobile money pour la différence). Ne donnez jamais des bonbons à la place de la monnaie sans demander.
                - **Les reçus :** donnez-en un à chaque fois ; il protège le client et la boutique.

                ## Retours et échanges

                Ayez une **politique de retour** (*return policy*) claire et écrite : quels produits, combien de jours, dans quel état, avec quelle preuve. Expliquez-la au moment de la vente pour les articles chers. Appliquez-la de la même façon pour tous.

                ## Vente additionnelle et vente croisée honnêtes

                - La **vente additionnelle** ou **montée en gamme** (*upselling*) : proposer une version meilleure ou plus grande (« la version avec garantie de 2 ans »).
                - La **vente croisée** (*cross-selling*) : proposer ce qui va avec l'achat (« un parasurtenseur pour la nouvelle télé, à cause des coupures »).

                Les deux sont du bon service **quand elles aident le client**. Pousser ce dont le client n'a pas besoin, ou cacher que cela coûte plus cher, détruit la confiance.

                ## Au marché

                Au marché, le service est personnel : saluer, se souvenir des habitués, un juste *cadeau* (un petit supplément) pour un client fidèle, des pesées honnêtes. Le marchandage est normal ; le respect aussi. Une commerçante connue pour ses pesées honnêtes et ses mots polis garde ses clients pendant des années.
              `)),
              tip(t("Before suggesting an extra product, ask yourself: would I advise it to my own sister?", "Avant de proposer un produit en plus, demandez-vous : le conseillerais-je à ma propre sœur ?")),
              check(
                t("When should a cashier say that there is no change?", "Quand une caissière doit-elle dire qu'il n'y a pas de monnaie ?"),
                t(["After the customer pays", "Before the customer pays, with options", "Never", "Only if the customer asks"], ["Après le paiement du client", "Avant le paiement du client, avec des options", "Jamais", "Seulement si le client demande"]),
                1,
                t("Telling customers before they pay, with options, avoids conflict.", "Le dire avant le paiement, avec des options, évite les conflits."),
              ),
              vocabCheck(
                t("A customer buys a new freezer in Douala. The seller suggests a voltage stabiliser, explaining that power cuts and surges can damage the motor.", "Un client achète un nouveau congélateur à Douala. Le vendeur lui propose un stabilisateur de tension, en expliquant que les coupures et les surtensions peuvent abîmer le moteur."),
                t("What is the seller doing, and what does it mean?", "Que fait le vendeur, et que signifie le terme ?"),
                t(["Upselling: selling a bigger freezer", "Cross-selling: suggesting a product that goes with the purchase", "Churn: losing the customer", "Compensation: a gift after a problem"], ["La vente additionnelle : vendre un plus gros congélateur", "La vente croisée : proposer un produit qui va avec l'achat", "L'attrition : perdre le client", "Le dédommagement : un cadeau après un problème"]),
                1,
                t("A related product that protects the purchase is cross-selling. Upselling would be a bigger or better freezer.", "Un produit complémentaire qui protège l'achat, c'est la vente croisée. La vente additionnelle serait un congélateur plus grand ou meilleur."),
              ),
            ],
          },
          {
            id: "hospitality",
            title: t("Hotels, Restaurants and Tourism", "Hôtels, restaurants et tourisme"),
            minutes: 7,
            blocks: [
              text(t(`
                ## Guests, not just customers

                In hospitality, the customer is a **guest** (*client*, sometimes *hôte*): they sleep, eat and relax in your care. Service is personal and visible from the first minute.

                - **Check-in** (*enregistrement* or *check-in*): a warm welcome, the name used, the room and price confirmed, the wifi, breakfast times, and what to do in a power cut (generator hours, water).
                - **Special requests:** a quiet room, a meal without pepper, an early breakfast for a flight. Write them down and pass them on to the team who will act.
                - **Anticipation:** offering before being asked (an umbrella in the rainy season, water after a long road trip from Yaoundé to Kribi).
                - **Check-out:** a clear bill with no surprises, thanks, an invitation to come back and to leave a review.

                ## Restaurants

                Greet and seat quickly, give the menu with prices, say honestly when a dish is not available or will take long, check once that everything is fine, and bring the bill when asked, without making guests wait for change.

                ## Tourists and visitors

                Foreign visitors and visitors from other regions may not know local prices, transport or customs. Explain patiently, recommend honestly (never only where you get a commission without saying so) and keep them safe.
              `, `
                ## Des hôtes, pas seulement des clients

                Dans l'hôtellerie, le client est un **hôte** (*guest*) : il dort, mange et se repose sous votre responsabilité. Le service est personnel et visible dès la première minute.

                - **L'enregistrement** ou **check-in** : un accueil chaleureux, le nom utilisé, la chambre et le prix confirmés, le wifi, les horaires du petit-déjeuner, et quoi faire en cas de coupure (heures du groupe électrogène, eau).
                - **Les demandes particulières :** une chambre calme, un repas sans piment, un petit-déjeuner tôt pour un vol. Notez-les et transmettez-les à l'équipe qui agira.
                - **L'anticipation :** proposer avant qu'on demande (un parapluie à la saison des pluies, de l'eau après un long trajet de Yaoundé à Kribi).
                - **Le départ** (*check-out*) : une facture claire sans surprise, des remerciements, une invitation à revenir et à laisser un avis.

                ## Les restaurants

                Accueillez et installez vite, donnez la carte avec les prix, dites honnêtement quand un plat manque ou sera long, vérifiez une fois que tout va bien, et apportez l'addition quand on la demande, sans faire attendre pour la monnaie.

                ## Touristes et visiteurs

                Les visiteurs étrangers ou venus d'autres régions peuvent ne pas connaître les prix, les transports ou les coutumes. Expliquez patiemment, recommandez honnêtement (jamais seulement là où vous touchez une commission sans le dire) et veillez à leur sécurité.
              `)),
              tip(t("Keep a \"guest notes\" book at reception: special requests, names, birthdays, preferences.", "Tenez un cahier « notes clients » à la réception : demandes particulières, noms, anniversaires, préférences.")),
              check(
                t("What should a hotel tell guests at check-in in an area with frequent power cuts?", "Que doit dire un hôtel à l'enregistrement dans une zone où les coupures sont fréquentes ?"),
                t(["Nothing, to avoid worrying them", "What to expect: generator hours and what to do in a power cut", "That power cuts never happen", "To bring their own generator"], ["Rien, pour ne pas les inquiéter", "Ce qui les attend : heures du groupe électrogène et quoi faire en cas de coupure", "Que les coupures n'arrivent jamais", "D'apporter leur propre groupe électrogène"]),
                1,
                t("Informing in advance avoids a bad surprise and complaints.", "Informer à l'avance évite une mauvaise surprise et des plaintes."),
              ),
              scenarioCheck(
                t("A guest at a hotel in Limbe asked at check-in for a 5 am breakfast because of an early flight from Douala. At 5 am, the kitchen is closed: nobody passed on the request.", "Un client d'un hôtel de Limbe a demandé à l'enregistrement un petit-déjeuner à 5 heures à cause d'un vol tôt depuis Douala. À 5 heures, la cuisine est fermée : personne n'a transmis la demande."),
                t("What is the best immediate response, and the lesson?", "Quelle est la meilleure réaction immédiate, et la leçon ?"),
                t(["Apologise and say nothing can be done", "Apologise, prepare something to take away (fruit, bread, coffee) and, afterwards, make sure special requests are written and passed on to the team that acts", "Blame the kitchen in front of the guest", "Offer a discount on a future stay only"], ["S'excuser et dire qu'on ne peut rien faire", "S'excuser, préparer quelque chose à emporter (fruits, pain, café) et, ensuite, faire en sorte que les demandes particulières soient notées et transmises à l'équipe qui agit", "Accuser la cuisine devant le client", "Proposer seulement une remise sur un prochain séjour"]),
                1,
                t("Solve what you can now, then fix the hand-over that caused it.", "Réglez ce qui peut l'être maintenant, puis corrigez la transmission qui a causé le problème."),
              ),
            ],
          },
        ],
      },
      {
        id: "public-health",
        title: t("Public Offices and Hospitals", "Services publics et hôpitaux"),
        lessons: [
          {
            id: "public-offices",
            title: t("Serving Citizens in Public Offices", "Servir les usagers dans les services publics"),
            minutes: 8,
            blocks: [
              text(t(`
                ## Users, not favours

                In a council, a tax office, a civil status office, a school or a ministry, the people you serve are **users** (*usagers*) and citizens. Public service is a right, not a favour. Good public service is:

                - **Fair:** the same rules and order for everyone, whatever their language, region, wealth or connections.
                - **Clear:** the list of documents, fees and delays displayed, in French and English, so people do not travel twice.
                - **Honest:** official fees only, with an official receipt. No "quick" fee in the pocket.
                - **Respectful of time:** a realistic waiting time announced, appointments where possible, and the file followed up.

                ## The incomplete file

                Many users arrive with a missing document. Explain exactly what is missing and why, write it down for them, and if possible accept the rest of the file so they only bring the missing piece. "Come back tomorrow" without explanation wastes a day's work and transport money.

                ## Waiting time

                Long queues are often unavoidable. What makes them bearable: knowing the order, knowing the expected **waiting time** (*temps d'attente*), seating, and being treated with respect when your turn comes.
              `, `
                ## Des usagers, pas des faveurs

                Dans une mairie, un centre des impôts, un centre d'état civil, une école ou un ministère, les personnes que vous servez sont des **usagers** (*users*) et des citoyens. Le service public est un droit, pas une faveur. Un bon service public est :

                - **Équitable :** les mêmes règles et le même ordre pour tous, quels que soient la langue, la région, la richesse ou les relations.
                - **Clair :** la liste des pièces, des frais et des délais affichée, en français et en anglais, pour que personne ne se déplace deux fois.
                - **Honnête :** seulement les frais officiels, avec un reçu officiel. Pas de frais « rapides » dans la poche.
                - **Respectueux du temps :** un temps d'attente réaliste annoncé, des rendez-vous si possible, et le suivi du dossier.

                ## Le dossier incomplet

                Beaucoup d'usagers arrivent avec une pièce manquante. Expliquez exactement ce qui manque et pourquoi, écrivez-le pour eux et, si possible, acceptez le reste du dossier pour qu'ils n'apportent que la pièce manquante. « Revenez demain » sans explication fait perdre une journée de travail et l'argent du transport.

                ## Le temps d'attente

                Les longues files sont souvent inévitables. Ce qui les rend supportables : connaître l'ordre, connaître le **temps d'attente** (*waiting time*) prévu, pouvoir s'asseoir, et être traité avec respect quand vient son tour.
              `)),
              tip(t("Post a checklist of documents for your three most common files at the entrance.", "Affichez à l'entrée la liste des pièces pour vos trois dossiers les plus fréquents.")),
              check(
                t("What makes public service fair?", "Qu'est-ce qui rend un service public équitable ?"),
                t(["Serving relatives first", "The same rules and order for everyone", "Serving people who pay a little extra first", "Serving only French speakers"], ["Servir d'abord les proches", "Les mêmes règles et le même ordre pour tous", "Servir d'abord ceux qui paient un petit supplément", "Servir seulement les francophones"]),
                1,
                t("Fairness means equal rules and order for every user.", "L'équité, ce sont les mêmes règles et le même ordre pour chaque usager."),
              ),
              scenarioCheck(
                t("A woman has travelled from a village near Mbouda to the civil status office for a birth certificate copy. One document is missing. The clerk is about to say \"come back tomorrow\".", "Une femme a voyagé d'un village près de Mbouda jusqu'au centre d'état civil pour une copie d'acte de naissance. Une pièce manque. L'agent s'apprête à dire « revenez demain »."),
                t("What is the better response?", "Quelle est la meilleure réponse ?"),
                t(["\"Come back tomorrow\"", "Explain exactly what is missing, write it down, keep the rest of the file if allowed and say what she must bring and when", "Ask for a fee to skip the document", "Send her to another office"], ["« Revenez demain »", "Expliquer exactement ce qui manque, l'écrire, garder le reste du dossier si c'est permis et dire ce qu'elle doit apporter et quand", "Demander des frais pour se passer de la pièce", "L'envoyer dans un autre bureau"]),
                1,
                t("Clear, written information saves her a wasted second journey; unofficial fees are corruption.", "Une information claire et écrite lui évite un second voyage inutile ; des frais non officiels sont de la corruption."),
              ),
            ],
          },
          {
            id: "hospitals",
            title: t("Patients and Families in Hospitals and Clinics", "Patients et familles dans les hôpitaux et cliniques"),
            minutes: 7,
            blocks: [
              text(t(`
                ## Service when people are frightened

                In a hospital, health centre or clinic, people are sick, in pain or worried about someone they love. Service matters even more:

                - **Triage first:** the most urgent cases are seen first; explain this kindly to people who wait longer.
                - **Information:** tell families what is happening and how long it may take; silence feels like abandonment.
                - **Costs:** explain fees and what must be paid before an operation or medicine, clearly and with respect. Never humiliate a family that cannot pay at once; show them the options the hospital allows.
                - **Confidentiality:** a patient's illness is private. Do not discuss it in corridors, with visitors who are not authorized, or on social media.
                - **Respect and dignity:** greet, use the patient's name, explain before touching or moving them, and protect their privacy.

                Reception, cashiers and guards are part of patient care: the way they welcome people shapes the whole experience.
              `, `
                ## Servir quand les gens ont peur

                Dans un hôpital, un centre de santé ou une clinique, les gens sont malades, ont mal ou s'inquiètent pour un proche. Le service compte encore plus :

                - **Le tri d'abord :** les cas les plus urgents passent en premier ; expliquez-le avec douceur à ceux qui attendent plus longtemps.
                - **L'information :** dites aux familles ce qui se passe et combien de temps cela peut prendre ; le silence ressemble à l'abandon.
                - **Les coûts :** expliquez les frais et ce qu'il faut payer avant une opération ou un médicament, clairement et avec respect. N'humiliez jamais une famille qui ne peut pas payer tout de suite ; montrez-lui les options que l'hôpital permet.
                - **La confidentialité :** la maladie d'un patient est privée. N'en parlez pas dans les couloirs, avec des visiteurs non autorisés ou sur les réseaux sociaux.
                - **Respect et dignité :** saluez, utilisez le nom du patient, expliquez avant de le toucher ou de le déplacer, et protégez son intimité.

                L'accueil, la caisse et les vigiles font partie des soins : leur façon d'accueillir façonne toute l'expérience.
              `)),
              tip(t("Every 30 minutes, tell waiting families something, even \"no news yet, the doctor is still with him\".", "Toutes les 30 minutes, dites quelque chose aux familles qui attendent, même « pas encore de nouvelles, le médecin est toujours avec lui »."),),
              check(
                t("Why are some patients seen before others who arrived earlier?", "Pourquoi certains patients passent-ils avant d'autres arrivés plus tôt ?"),
                t(["Because they know the staff", "Because of triage: the most urgent cases are seen first", "Because they paid more", "Because of their language"], ["Parce qu'ils connaissent le personnel", "À cause du tri : les cas les plus urgents passent en premier", "Parce qu'ils ont payé plus", "À cause de leur langue"]),
                1,
                t("Triage is based on urgency; explain it kindly.", "Le tri se fonde sur l'urgence ; expliquez-le avec douceur."),
              ),
              vocabCheck(
                t("A visitor asks a nurse in a Yaoundé clinic what illness his colleague has. The nurse answers politely that she can only share medical information with the patient or the people the patient authorizes.", "Un visiteur demande à une infirmière d'une clinique de Yaoundé de quelle maladie souffre son collègue. L'infirmière répond poliment qu'elle ne peut partager les informations médicales qu'avec le patient ou les personnes qu'il autorise."),
                t("Which principle is the nurse respecting, and what does it mean?", "Quel principe l'infirmière respecte-t-elle, et que signifie-t-il ?"),
                t(["Triage: seeing the most urgent first", "Confidentiality: private information is shared only with the person or those they authorize", "Upselling: offering more services", "Escalation: passing the case up"], ["Le tri : voir d'abord les plus urgents", "La confidentialité : les informations privées ne sont partagées qu'avec la personne ou ceux qu'elle autorise", "La vente additionnelle : proposer plus de services", "L'escalade : faire remonter le dossier"]),
                1,
                t("Protecting medical information is confidentiality. Triage is about order of care, not information.", "Protéger les informations médicales, c'est la confidentialité. Le tri concerne l'ordre des soins, pas l'information."),
              ),
            ],
          },
        ],
      },
      {
        id: "sectors-vocabulary",
        title: t("Vocabulary", "Vocabulaire"),
        lessons: [
          {
            id: "sectors-glossary",
            title: t("Key Terms: Service by Sector", "Les mots clés : le service par secteur"),
            minutes: 6,
            blocks: [
              glossary(t("Glossary", "Glossaire"), [
                ["KYC (know your customer)", "KYC (connaissance du client)", "Checking a customer's identity before opening an account or doing some operations.", "Vérifier l'identité d'un client avant d'ouvrir un compte ou de faire certaines opérations."],
                ["confidentiality", "confidentialité", "Sharing private information only with the person or those they authorize.", "Ne partager les informations privées qu'avec la personne ou ceux qu'elle autorise."],
                ["account statement", "relevé de compte", "The list of a customer's transactions and balance over a period.", "La liste des opérations et du solde d'un client sur une période."],
                ["microfinance institution (MFI)", "établissement de microfinance (EMF)", "A financial institution offering savings and small loans, often to people banks do not reach.", "Un établissement financier qui propose épargne et petits crédits, souvent à ceux que les banques n'atteignent pas."],
                ["SIM swap", "changement (remplacement) de carte SIM", "Moving a phone number to a new SIM card; a moment of fraud risk.", "Transférer un numéro sur une nouvelle carte SIM ; un moment à risque de fraude."],
                ["airtime", "crédit de communication", "Prepaid credit for calls and SMS.", "Crédit prépayé pour les appels et les SMS."],
                ["data bundle", "forfait Internet (forfait data)", "A prepaid amount of internet data valid for a set time.", "Une quantité prépayée de données Internet valable pendant une durée fixée."],
                ["network coverage", "couverture réseau", "Where and how well the mobile network works.", "Où et à quel point le réseau mobile fonctionne."],
                ["upselling", "vente additionnelle (montée en gamme)", "Suggesting a better or bigger version of what the customer is buying.", "Proposer une version meilleure ou plus grande de ce que le client achète."],
                ["cross-selling", "vente croisée", "Suggesting a product that goes with the purchase.", "Proposer un produit qui va avec l'achat."],
                ["return policy", "politique de retour", "The written rules for returning or exchanging products.", "Les règles écrites pour rendre ou échanger des produits."],
                ["guest / check-in", "client (hôte) / enregistrement", "The hotel customer / the welcome and registration on arrival.", "Le client de l'hôtel / l'accueil et l'enregistrement à l'arrivée."],
                ["user (of a public service)", "usager", "A citizen using a public service, as a right.", "Un citoyen qui utilise un service public, comme un droit."],
                ["triage", "tri (triage)", "Seeing patients in order of urgency, not arrival.", "Voir les patients par ordre d'urgence, pas d'arrivée."],
              ]),
              tip(t("Pick the sector you work in and learn its terms first.", "Choisissez votre secteur et apprenez d'abord ses termes.")),
              vocabCheck(
                t("A customer says: \"I bought 1 GB on Monday and today it says I have nothing left, but I barely used my phone.\" The agent explains it was valid for 3 days only.", "Un client dit : « J'ai acheté 1 Go lundi et aujourd'hui il ne me reste rien, alors que j'ai à peine utilisé mon téléphone. » L'agent explique qu'il n'était valable que 3 jours."),
                t("Which product is at the heart of the complaint, and what is it?", "Quel produit est au cœur de la réclamation, et qu'est-ce que c'est ?"),
                t(["Airtime: credit for calls and SMS", "A data bundle: a prepaid amount of internet data valid for a set time", "An account statement: a list of transactions", "A SIM swap: a new SIM card"], ["Le crédit de communication : du crédit pour les appels et SMS", "Un forfait Internet : une quantité prépayée de données valable pendant une durée fixée", "Un relevé de compte : une liste d'opérations", "Un changement de SIM : une nouvelle carte SIM"]),
                1,
                t("The complaint is about a data bundle's validity; explaining validity at sale time would have avoided it.", "La réclamation porte sur la validité d'un forfait Internet ; expliquer la validité à la vente l'aurait évitée."),
              ),
              exercise({
                title: t("Audit one service point", "Évaluer un point de service"),
                situation: t("Visit (or think of) a bank, a telecom agency, a shop, a hotel or a public office you know well.", "Visitez (ou pensez à) une banque, une agence télécom, une boutique, un hôtel ou un service public que vous connaissez bien."),
                diagnose: t(["Are prices, fees, documents and delays displayed, in both languages?", "Is the order of service fair and visible?", "Is private information protected at the counter?"], ["Les prix, frais, pièces et délais sont-ils affichés, dans les deux langues ?", "L'ordre de service est-il équitable et visible ?", "Les informations privées sont-elles protégées au guichet ?"]),
                plan: t(["Choose the one change that would help most users, and what it would cost in FCFA."], ["Choisissez le changement qui aiderait le plus d'usagers, et son coût en FCFA."]),
                act: t(["Write it as a one-page proposal for the manager."], ["Rédigez-le comme une proposition d'une page pour le responsable."]),
                measure: t(["Say how you would know it worked: fewer second visits, shorter waits, fewer complaints."], ["Dites comment vous sauriez que cela a marché : moins de seconds passages, des attentes plus courtes, moins de réclamations."]),
              }),
            ],
          },
        ],
      },
    ],
    questions: [
      // finance-telecom
      mc("finance-telecom", "easy", t("Why do banks ask for an identity document before opening an account?", "Pourquoi les banques demandent-elles une pièce d'identité avant d'ouvrir un compte ?"), t(["To slow customers down", "To know their customer and protect the money from people using another's name", "To sell more products", "Because the ID card is kept forever"], ["Pour ralentir les clients", "Pour connaître leur client et protéger l'argent contre ceux qui utilisent le nom d'un autre", "Pour vendre plus de produits", "Parce que la pièce est gardée pour toujours"]), 1, t("KYC protects customers and the bank.", "Le KYC protège les clients et la banque.")),
      mc("finance-telecom", "medium", t("Which body supervises banks in the CEMAC zone, including Cameroon?", "Quel organisme contrôle les banques de la zone CEMAC, dont le Cameroun ?"), t(["ART", "COBAC", "The World Bank", "The council"], ["L'ART", "La COBAC", "La Banque mondiale", "La mairie"]), 1, t("COBAC is the regional banking commission of Central Africa; ART regulates telecoms.", "La COBAC est la commission bancaire régionale d'Afrique centrale ; l'ART régule les télécoms.")),
      tf("finance-telecom", "easy", t("An agent may skip identity checks on a SIM swap when the customer says he knows the manager.", "Un agent peut sauter le contrôle d'identité pour un changement de SIM quand le client dit connaître le chef."), false, t("Never skip identity checks: SIM swaps are a common fraud route.", "Ne sautez jamais le contrôle d'identité : le changement de SIM est une voie de fraude courante.")),
      scn("finance-telecom", "medium", t("A customer at a bank in Bonanjo is surprised by a 7,500 FCFA charge on his statement. He says nobody told him about account fees.", "Un client d'une banque de Bonanjo est surpris par des frais de 7 500 FCFA sur son relevé. Il dit que personne ne l'a informé des frais de tenue de compte."), t("What is the best response?", "Quelle est la meilleure réaction ?"), t(["Tell him fees are normal everywhere", "Go through the statement with him, explain each fee in plain words, check whether it was explained at opening, and give him the written fee list", "Refund all fees forever", "Ask him to close his account"], ["Lui dire que les frais sont normaux partout", "Parcourir le relevé avec lui, expliquer chaque frais en mots simples, vérifier s'il a été informé à l'ouverture, et lui donner la liste écrite des frais", "Rembourser tous les frais pour toujours", "Lui demander de fermer son compte"]), 1, t("Explain clearly, check the facts and give written information; fees should be explained before, not discovered after.", "Expliquez clairement, vérifiez les faits et donnez une information écrite ; les frais doivent être expliqués avant, pas découverts après.")),
      scn("finance-telecom", "hard", t("Several customers in a quarter of Bamenda complain to a telecom agency that internet has been very slow every evening for a week.", "Plusieurs clients d'un quartier de Bamenda se plaignent auprès d'une agence télécom que l'Internet est très lent chaque soir depuis une semaine."), t("What should the agency do?", "Que doit faire l'agence ?"), t(["Tell each customer to restart the phone and leave it there", "Check simple causes with each customer, then open one ticket for the technical team with the quarter, the times and the number of complaints, and tell customers honestly what is known", "Offer everyone a new phone", "Say the problem does not exist"], ["Dire à chaque client de redémarrer son téléphone et s'arrêter là", "Vérifier les causes simples avec chaque client, puis ouvrir un ticket pour l'équipe technique avec le quartier, les heures et le nombre de plaintes, et informer honnêtement les clients de ce que l'on sait", "Offrir à tous un nouveau téléphone", "Dire que le problème n'existe pas"]), 1, t("A pattern in one area at the same hours points to a network problem: escalate with precise details and keep customers informed.", "Une tendance dans un quartier aux mêmes heures indique un problème de réseau : faites remonter avec des détails précis et informez les clients.")),
      vocab("finance-telecom", "medium", t("A mother asks a bank agent for the list of all payments made from her account in November, to check the school fees she paid.", "Une mère demande à un conseiller bancaire la liste de tous les paiements faits depuis son compte en novembre, pour vérifier les frais de scolarité qu'elle a payés."), t("What document does she need, and what is it?", "De quel document a-t-elle besoin, et qu'est-ce que c'est ?"), t(["An account statement: the list of transactions and balance over a period", "A KYC form: an identity check", "A return policy: rules for returns", "A data bundle: internet credit"], ["Un relevé de compte : la liste des opérations et du solde sur une période", "Un formulaire KYC : une vérification d'identité", "Une politique de retour : les règles de retour", "Un forfait Internet : du crédit Internet"]), 0, t("The list of transactions over a period is the account statement.", "La liste des opérations sur une période est le relevé de compte.")),
      vocab("finance-telecom", "hard", t("A fraudster gets a new SIM for a trader's number by showing a fake ID, then empties her mobile money account within an hour.", "Un fraudeur obtient une nouvelle SIM pour le numéro d'une commerçante en montrant une fausse pièce, puis vide son compte mobile money en une heure."), t("Which operation was abused, and what is it?", "Quelle opération a été détournée, et qu'est-ce que c'est ?"), t(["A data bundle: internet credit", "A SIM swap: moving a phone number to a new SIM card", "Airtime: prepaid call credit", "An account statement: a list of transactions"], ["Un forfait Internet : du crédit Internet", "Un changement de SIM : transférer un numéro sur une nouvelle carte SIM", "Le crédit de communication : du crédit d'appel prépayé", "Un relevé de compte : une liste d'opérations"]), 1, t("Taking over a number through a new SIM is SIM swap fraud; careful identity checks prevent it.", "Prendre un numéro par une nouvelle SIM, c'est la fraude au changement de SIM ; un contrôle d'identité soigneux l'empêche.")),
      ms("finance-telecom", "medium", t("When a customer complains about poor coverage, which steps help? Select all that apply.", "Quand un client se plaint d'une mauvaise couverture, quelles étapes aident ? Choisissez toutes les bonnes réponses."), t(["Ask where and when it happens", "Check simple causes like an expired bundle", "Tell the customer it is his imagination", "Open a ticket with the exact place and times if it continues"], ["Demander où et quand cela arrive", "Vérifier les causes simples comme un forfait expiré", "Dire au client qu'il l'imagine", "Ouvrir un ticket avec le lieu exact et les heures si cela continue"]), [0, 1, 3], t("Listen, check simple causes, escalate with details; never dismiss the customer.", "Écouter, vérifier les causes simples, faire remonter avec des détails ; ne jamais rejeter le client.")),
      // retail-hospitality
      mc("retail-hospitality", "easy", t("Why should a shop give a receipt every time?", "Pourquoi une boutique doit-elle donner un reçu à chaque fois ?"), t(["It is decoration", "It protects both the customer and the shop", "To use paper", "Only for expensive items"], ["C'est de la décoration", "Il protège à la fois le client et la boutique", "Pour utiliser du papier", "Seulement pour les articles chers"]), 1, t("A receipt is proof for returns, warranties and accounts.", "Le reçu est une preuve pour les retours, les garanties et les comptes.")),
      tf("retail-hospitality", "medium", t("Upselling is good service only when the better version really helps the customer and its price is clear.", "La vente additionnelle n'est du bon service que si la meilleure version aide vraiment le client et que son prix est clair."), true, t("Honest upselling helps; pushing unneeded products destroys trust.", "La vente additionnelle honnête aide ; pousser des produits inutiles détruit la confiance.")),
      scn("retail-hospitality", "medium", t("A supermarket cashier in Biyem-Assi has no coins. A customer's bill is 4,850 FCFA and he pays with a 5,000 FCFA note.", "Une caissière d'un supermarché de Biyem-Assi n'a plus de pièces. La facture d'un client est de 4 850 FCFA et il paie avec un billet de 5 000 FCFA."), t("What is the best response?", "Quelle est la meilleure réaction ?"), t(["Give him sweets instead of the 150 FCFA without asking", "Tell him before he pays, and offer options: rounding down in his favour, mobile money for the difference, or adding a small item he wants", "Keep the change", "Refuse the sale"], ["Lui donner des bonbons à la place des 150 FCFA sans demander", "Le lui dire avant le paiement et proposer des options : arrondir en sa faveur, mobile money pour la différence, ou ajouter un petit article qu'il veut", "Garder la monnaie", "Refuser la vente"]), 1, t("Be transparent and let the customer choose; keeping change or forcing sweets is unfair.", "Soyez transparent et laissez le client choisir ; garder la monnaie ou imposer des bonbons est injuste.")),
      scn("retail-hospitality", "hard", t("A customer returns a phone to a shop in Akwa after 10 days. The written return policy allows 7 days, but the phone has a clear factory fault.", "Un client rapporte un téléphone dans une boutique d'Akwa après 10 jours. La politique de retour écrite permet 7 jours, mais le téléphone a un défaut de fabrication évident."), t("What is the best response?", "Quelle est la meilleure réaction ?"), t(["Refuse: 7 days is 7 days", "Explain that the return period is over but that the warranty covers factory faults, and start the warranty repair or exchange", "Give a full refund and change the policy for everyone", "Tell him to buy a new phone"], ["Refuser : 7 jours, c'est 7 jours", "Expliquer que le délai de retour est passé mais que la garantie couvre les défauts de fabrication, et lancer la réparation ou l'échange sous garantie", "Rembourser entièrement et changer la règle pour tout le monde", "Lui dire d'acheter un nouveau téléphone"]), 1, t("A different rule, the warranty, applies to factory faults; use the right policy rather than refusing.", "Une autre règle, la garantie, s'applique aux défauts de fabrication ; utilisez la bonne règle au lieu de refuser.")),
      vocab("retail-hospitality", "medium", t("A customer asks for the 32-inch TV. The seller shows the 43-inch model for 40,000 FCFA more, explaining clearly the price difference and that the family's living room is large.", "Un client demande la télévision 32 pouces. Le vendeur montre le modèle 43 pouces pour 40 000 FCFA de plus, en expliquant clairement la différence de prix et que le salon de la famille est grand."), t("What is the seller doing, and what does it mean?", "Que fait le vendeur, et que signifie le terme ?"), t(["Cross-selling: a product that goes with the purchase", "Upselling: suggesting a better or bigger version of what the customer is buying", "Compensation: a gift after a problem", "Triage: serving in order of urgency"], ["La vente croisée : un produit qui va avec l'achat", "La vente additionnelle : proposer une version meilleure ou plus grande de ce que le client achète", "Le dédommagement : un cadeau après un problème", "Le tri : servir par ordre d'urgence"]), 1, t("A bigger version of the same product is upselling; done honestly, with the price clear, it is good service.", "Une version plus grande du même produit, c'est la vente additionnelle ; faite honnêtement, avec le prix clair, c'est du bon service.")),
      vocab("retail-hospitality", "hard", t("On arrival, a hotel receptionist in Kribi welcomes a family by name, confirms the room and price, explains the generator hours and breakfast times, and gives the wifi code.", "À l'arrivée, une réceptionniste d'hôtel à Kribi accueille une famille par son nom, confirme la chambre et le prix, explique les heures du groupe électrogène et du petit-déjeuner, et donne le code wifi."), t("Which moment is this, and what does it include?", "De quel moment s'agit-il, et que comprend-il ?"), t(["Check-out: the bill and goodbye", "Check-in: the welcome and registration on arrival, with the key information", "Escalation: passing the family to a manager", "Upselling: offering a bigger room"], ["Le départ (check-out) : la facture et l'au revoir", "L'enregistrement (check-in) : l'accueil et l'inscription à l'arrivée, avec les informations clés", "L'escalade : passer la famille à un responsable", "La vente additionnelle : proposer une plus grande chambre"]), 1, t("Welcome, confirmation and key information on arrival are the check-in. Check-out is the departure.", "Accueil, confirmation et informations clés à l'arrivée constituent l'enregistrement. Le check-out est le départ.")),
      ms("retail-hospitality", "medium", t("What should a written return policy say? Select all that apply.", "Que doit dire une politique de retour écrite ? Choisissez toutes les bonnes réponses."), t(["Which products can be returned", "How many days", "In what state and with what proof", "Which customers the manager likes"], ["Quels produits peuvent être rendus", "Combien de jours", "Dans quel état et avec quelle preuve", "Quels clients le responsable apprécie"]), [0, 1, 2], t("Clear rules applied to everyone.", "Des règles claires appliquées à tous.")),
      mc("retail-hospitality", "medium", t("A restaurant in Bastos runs out of the dish a guest ordered. When should the waiter say so?", "Un restaurant de Bastos n'a plus le plat commandé par un client. Quand le serveur doit-il le dire ?"), t(["After 40 minutes, when the kitchen remembers", "As soon as he knows, with a suggestion of a similar dish", "Never: bring another dish without asking", "Only if the guest asks"], ["Après 40 minutes, quand la cuisine s'en souvient", "Dès qu'il le sait, en proposant un plat proche", "Jamais : apporter un autre plat sans demander", "Seulement si le client demande"]), 1, t("Say it at once and offer an alternative; waiting or switching dishes silently breaks trust.", "Dites-le tout de suite et proposez une autre option ; attendre ou changer de plat en silence abîme la confiance.")),
      // public
      mc("public", "easy", t("In a public office, the people served are…", "Dans un service public, les personnes servies sont…"), t(["Favour-seekers", "Users and citizens with a right to the service", "Only taxpayers who pay extra", "Customers of the clerk"], ["Des demandeurs de faveurs", "Des usagers et citoyens qui ont droit au service", "Seulement les contribuables qui paient un supplément", "Les clients personnels de l'agent"]), 1, t("Public service is a right, not a favour.", "Le service public est un droit, pas une faveur.")),
      tf("public", "easy", t("Displaying the list of documents and official fees helps users avoid a second journey.", "Afficher la liste des pièces et des frais officiels aide les usagers à éviter un second déplacement."), true, t("Clear information saves users time and money.", "Une information claire fait gagner du temps et de l'argent aux usagers.")),
      scn("public", "medium", t("At a tax office in Douala, the queue is two hours long. Users do not know whether to wait or come back.", "Dans un centre des impôts de Douala, la file dure deux heures. Les usagers ne savent pas s'ils doivent attendre ou revenir."), t("What would help most today?", "Qu'est-ce qui aiderait le plus aujourd'hui ?"), t(["Close early", "Announce the expected waiting time, check files in the queue for missing documents, and offer appointments for later where possible", "Serve people who know staff first", "Say nothing"], ["Fermer plus tôt", "Annoncer le temps d'attente prévu, vérifier les dossiers dans la file pour repérer les pièces manquantes, et proposer des rendez-vous quand c'est possible", "Servir d'abord ceux qui connaissent le personnel", "Ne rien dire"]), 1, t("Information, early file checks and appointments make waiting fair and useful.", "L'information, la vérification précoce des dossiers et les rendez-vous rendent l'attente équitable et utile.")),
      scn("public", "hard", t("A hospital cashier in Yaoundé sees a family who cannot pay the full deposit for an urgent operation today. Other families are waiting.", "Une caissière d'hôpital à Yaoundé voit une famille qui ne peut pas payer tout l'acompte d'une opération urgente aujourd'hui. D'autres familles attendent."), t("What is the best response?", "Quelle est la meilleure réaction ?"), t(["Tell them loudly that without money there is no operation", "Speak to them privately and respectfully, explain the amount and the options the hospital allows (part payment, social service), and inform the medical team", "Ask them for a personal payment to speed things up", "Ignore them and serve the next family"], ["Leur dire à voix haute que sans argent il n'y a pas d'opération", "Leur parler en privé et avec respect, expliquer le montant et les options que l'hôpital permet (paiement partiel, service social), et informer l'équipe médicale", "Leur demander un paiement personnel pour accélérer", "Les ignorer et servir la famille suivante"]), 1, t("Dignity, privacy and the hospital's real options; never humiliate or ask for bribes.", "Dignité, discrétion et les vraies options de l'hôpital ; jamais d'humiliation ni de pot-de-vin.")),
      vocab("public", "medium", t("At an emergency unit in Douala, a man with a bleeding head wound is seen before a woman with a mild cough who arrived an hour earlier.", "Aux urgences d'un hôpital de Douala, un homme avec une plaie à la tête qui saigne passe avant une femme avec une toux légère arrivée une heure plus tôt."), t("Which principle decides the order, and what does it mean?", "Quel principe décide de l'ordre, et que signifie-t-il ?"), t(["Queue management: first come, first served", "Triage: seeing patients in order of urgency, not arrival", "Upselling: offering better care to those who pay", "Confidentiality: keeping illnesses private"], ["La gestion des files : premier arrivé, premier servi", "Le tri : voir les patients par ordre d'urgence, pas d'arrivée", "La vente additionnelle : de meilleurs soins pour ceux qui paient", "La confidentialité : garder les maladies privées"]), 1, t("Urgency, not arrival time, decides: that is triage. Queue management with first come, first served applies to ordinary counters.", "L'urgence, pas l'heure d'arrivée, décide : c'est le tri. La gestion des files au premier arrivé s'applique aux guichets ordinaires.")),
      vocab("public", "hard", t("A council clerk says to a woman: \"You do not need to thank me; this certificate is your right. Here is your official receipt for the 1,000 FCFA fee.\"", "Un agent de mairie dit à une femme : « Vous n'avez pas à me remercier ; ce certificat est votre droit. Voici votre reçu officiel pour les 1 000 FCFA de frais. »"), t("How does the clerk see the woman, and what does the term mean?", "Comment l'agent voit-il cette femme, et que signifie le terme ?"), t(["As a guest: a hotel customer", "As a user: a citizen using a public service as a right", "As an internal customer: a colleague", "As a promoter: someone who recommends the council"], ["Comme une hôte : une cliente d'hôtel", "Comme une usagère : une citoyenne qui utilise un service public comme un droit", "Comme une cliente interne : une collègue", "Comme une promotrice : quelqu'un qui recommande la mairie"]), 1, t("Public service users receive a service by right, with official fees and receipts. The other terms belong to other settings.", "Les usagers d'un service public reçoivent un service de droit, avec frais et reçus officiels. Les autres termes appartiennent à d'autres contextes.")),
      ms("public", "medium", t("What makes a good public service? Select all that apply.", "Qu'est-ce qui fait un bon service public ? Choisissez toutes les bonnes réponses."), t(["Fair order for everyone", "Official fees with official receipts", "Documents and delays displayed", "Faster service for those who pay the clerk"], ["Un ordre équitable pour tous", "Des frais officiels avec reçus officiels", "Les pièces et délais affichés", "Un service plus rapide pour ceux qui paient l'agent"]), [0, 1, 2], t("Paying the clerk is corruption; the others are good practice.", "Payer l'agent, c'est de la corruption ; le reste est une bonne pratique.")),
      ord("public", "medium", t("Put the steps for handling an incomplete file in order.", "Remettez dans l'ordre les étapes pour un dossier incomplet."), t(["Check the file with the user", "Explain exactly what is missing and why", "Write the missing item down for the user", "Keep the rest of the file if the rules allow", "Say when and where to bring the missing item"], ["Vérifier le dossier avec l'usager", "Expliquer exactement ce qui manque et pourquoi", "Écrire la pièce manquante pour l'usager", "Garder le reste du dossier si les règles le permettent", "Dire quand et où apporter la pièce manquante"]), t("Check, explain, write, keep what you can, give a clear next step.", "Vérifier, expliquer, écrire, garder ce qui peut l'être, donner une prochaine étape claire.")),
    ],
  };
}
