import { check, courseVideo, forLanguage, mc, ms, ord, text, tip } from "../../lib/program-helpers.mjs";
import { scenarioGuideLesson } from "../../lib/scenario-guide.mjs";

const { tf, scenarioCheck, scn, exercise } = forLanguage("fr");

export default {
  order: 1,
  id: "sales-bd-foundations",
  title: "Vendre au Cameroun : les fondamentaux de la vente",
  summary: "Cours 1 sur 7 du programme Zebron Vente et Développement commercial. Répondre aux mises en situation, ce que sont la vente et le développement commercial, le fonctionnement du marché camerounais (espèces, mobile money, confiance, deux langues) et pourquoi les clients achètent.",
  description:
    "Vendre au Cameroun, c'est travailler avec les espèces et le mobile money, avec des entreprises formelles et informelles, avec des clients qui parlent français, anglais ou les deux, et avec des relations qui comptent autant que le prix. Ce cours pose les bases : ce que sont la vente et le développement commercial, les étapes d'une vente, le fonctionnement du marché camerounais et la façon dont les différents acheteurs décident.\n\nIl commence par un court guide sur **la façon de répondre aux questions de mise en situation** : la plupart des questions de ce programme décrivent une situation réelle, avec un budget en FCFA et des limites, et demandent la *meilleure* réponse.\n\nLes entreprises et les personnes des exemples sont fictives. Chaque module se termine par un exercice sur un problème réel : diagnostiquer, planifier, agir, mesurer. L'examen final est tiré des questions de ce cours dans le Test Center.",
  level: "beginner",
  cover: "sunrise",
  outcomes: [
    "Répondre aux mises en situation avec une méthode claire : objectif, contraintes, élimination, meilleure réponse",
    "Expliquer la différence entre vente et développement commercial, et les étapes d'une vente",
    "Vendre sur un marché d'espèces, de mobile money, de commerce informel et de deux langues officielles",
    "Expliquer comment les particuliers, les entreprises et les organismes publics décident d'acheter",
    "Reconnaître les limites éthiques et légales qu'un vendeur professionnel ne franchit pas",
  ],
  skills: ["Fondamentaux de la vente", "Marché camerounais", "Comportement d'achat", "Raisonnement en situation", "Éthique commerciale"],
  quiz: {
    name: "Vente et DC 1 : les fondamentaux de la vente",
    slug: "sales-bd-foundations",
    description: "Méthode des mises en situation, étapes de la vente, vendre au Cameroun (espèces, mobile money, confiance, langues) et comportement des acheteurs.",
    tags: ["vente", "développement commercial", "Cameroun", "mise en situation"],
  },
  topics: [
    { key: "basics", name: "Mises en situation et étapes de la vente", description: "Répondre aux mises en situation, vente et développement commercial, étapes d'une vente." },
    { key: "market", name: "Le marché camerounais", description: "Commerce formel et informel, espèces et mobile money, confiance, WhatsApp, langues et régions." },
    { key: "buyers", name: "Comprendre les acheteurs", description: "Besoins, pouvoir d'achat, risque, acheteurs particuliers, entreprises et publics, éthique." },
  ],
  modules: [
    {
      id: "start-here",
      title: "Pour commencer",
      lessons: [
        {
          id: "welcome-video",
          title: "Bienvenue dans le programme",
          minutes: 2,
          blocks: [courseVideo("zebron-sales-welcome-fr.mp4", "Bienvenue dans le programme Vente et Développement commercial (1 minute). Vidéo réalisée avec une voix IA."), check("Que faut-il pour obtenir le certificat du programme ?", ["Regarder seulement cette vidéo", "Terminer les sept cours et réussir l'examen final", "Payer des frais à la fin", "Terminer seulement le cours 1"], 1, "Le certificat demande les sept cours et la réussite de l'examen final dans le Test Center.")],
        },
        scenarioGuideLesson("fr"),
        {
          id: "what-selling-is",
          title: "Vente et développement commercial",
          minutes: 7,
          blocks: [
            text(`
              ## Ce qu'est la vente

              Vendre, c'est **aider un client à prendre une décision d'achat bonne pour lui et rentable pour vous**. Un bon vendeur découvre ce dont le client a besoin, montre comment l'offre répond à ce besoin, s'accorde sur les conditions et s'assure que le client est satisfait, pour qu'il rachète et vous recommande.

              ## Ce qu'est le développement commercial

              Le **développement commercial** crée les conditions de ventes futures : nouveaux marchés (une nouvelle ville, région ou un pays de la CEMAC), nouveaux groupes de clients, partenariats, distributeurs, marchés publics et nouvelles offres. La vente conclut les affaires d'aujourd'hui ; le développement commercial ouvre les portes de demain. Dans une petite entreprise, la même personne fait souvent les deux.

              | | Vente | Développement commercial |
              | --- | --- | --- |
              | Horizon | Cette semaine, ce mois | Cette année et au-delà |
              | Cible | Clients et affaires | Marchés, partenaires, canaux |
              | Mesure | Chiffre d'affaires, affaires gagnées, paiements encaissés | Nouveaux canaux, partenaires, marchés ouverts |
            `),
            text(`
              ## Les étapes d'une vente

              1. **Prospecter :** trouver les personnes et entreprises qui pourraient acheter.
              2. **Qualifier :** vérifier qu'elles ont un besoin, l'argent (ou un moyen de payer) et le pouvoir de décider.
              3. **Découvrir :** poser des questions et écouter pour comprendre le vrai problème.
              4. **Proposer :** présenter la solution, le prix et les conditions.
              5. **Traiter les objections et négocier.**
              6. **Conclure :** obtenir l'accord, la commande et le paiement ou un plan de paiement clair.
              7. **Livrer et suivre :** tenir la promesse, vérifier la satisfaction, demander la commande suivante et des recommandations.

              Une vente n'est pas terminée quand le client dit oui. **Au Cameroun, une vente est terminée quand vous êtes payé**, en espèces, par mobile money ou par virement, et que le client est assez satisfait pour racheter.
            `),
            tip("Écrivez les sept étapes sur une carte et, après chaque vente perdue, demandez-vous : à quelle étape cela a-t-il mal tourné ?"),
            check("Quelle activité relève du développement commercial plutôt que de la vente au quotidien ?", ["Appeler un client pour confirmer la commande du jour", "Signer un accord de distribution avec un grossiste de Bafoussam pour atteindre la région de l'Ouest", "Remettre un reçu à un client", "Répondre à une question de prix sur WhatsApp"], 1, "Ouvrir un nouveau canal ou une nouvelle région relève du développement commercial ; le reste fait partie de la vente du jour."),
            scenarioCheck("Paul a vendu 40 sacs de ciment à un entrepreneur de Yaoundé. L'entrepreneur a été livré mais n'a pas payé après trois semaines, et le responsable de Paul compte la vente comme faite.", "Du point de vue de la vente, qu'est-ce qui est vrai ?", ["La vente est terminée parce que la marchandise a été livrée", "La vente n'est pas terminée tant que Paul n'est pas payé et le client satisfait", "Paul doit reprendre le ciment immédiatement", "La vente ne compte que quand l'entrepreneur recommande"], 1, "Une vente est terminée quand elle est payée et que le client est satisfait ; la livraison seule ne suffit pas."),
          ],
        },
      ],
    },
    {
      id: "cameroon-market",
      title: "Le marché camerounais",
      lessons: [
        {
          id: "informal-cash-mobile-money",
          title: "Commerce informel, espèces et mobile money",
          minutes: 8,
          blocks: [
            text(`
              ## Formel et informel

              Une grande partie du commerce camerounais est **informelle** : commerçants des marchés, call-box et kiosques, *bayam-sellam*, moto-taximen, petits ateliers. Beaucoup sont de bons clients et partenaires, mais n'ont pas toujours d'entreprise enregistrée, de compte bancaire ou de comptabilité écrite. D'autres sont formels : sociétés enregistrées, supermarchés, écoles, hôpitaux, ministères et communes.

              Le vendeur s'adapte : les clients informels veulent souvent **de petites quantités, payer en espèces ou par mobile money, une livraison rapide et une personne de confiance** ; les clients formels veulent souvent **des devis, des factures, des bons de livraison, des documents fiscaux et un paiement par virement**, parfois à 30 ou 90 jours.

              ## Espèces et mobile money

              Les espèces restent courantes, et le **mobile money** (MTN Mobile Money et Orange Money) sert chaque jour à payer les fournisseurs, recevoir des paiements et envoyer de l'argent à la famille. Pour un vendeur :

              - Vous pouvez être payé à distance, immédiatement, sans compte bancaire.
              - **Vérifiez toujours le paiement sur votre propre compte** (message de l'opérateur ou application) avant de remettre la marchandise : les faux messages de paiement et les appels « Je vous ai envoyé par erreur, renvoyez-moi » sont des fraudes fréquentes.
              - Notez chaque paiement (date, client, montant, référence). Les relevés mobile money aident, mais un cahier de ventes ou un tableur vous dit qui vous doit encore de l'argent.
              - Il existe des frais de retrait et de transfert : vérifiez les tarifs en vigueur et intégrez-les dans vos prix, ou convenez de qui les paie.
            `),
            tip("Vérifiez le message officiel de l'opérateur ou votre application, jamais une capture d'écran envoyée par le client."),
            scenarioCheck("Un nouveau client à Akwa vous envoie une capture d'écran d'un paiement Orange Money de 75 000 FCFA et demande au livreur à moto de partir tout de suite avec la marchandise.", "Que devez-vous faire ?", ["Remettre la marchandise : la capture est une preuve", "Vérifier que les 75 000 FCFA sont arrivés sur votre propre compte Orange Money avant de remettre la marchandise", "Demander au client une deuxième capture", "Refuser désormais tout paiement mobile money"], 1, "Une capture peut être fausse ; seul votre compte confirme un paiement. Refuser le mobile money ferait perdre beaucoup de bons clients."),
          ],
        },
        {
          id: "trust-languages-regions",
          title: "Confiance, WhatsApp, langues et régions",
          minutes: 8,
          blocks: [
            text(`
              ## Confiance et relations

              Beaucoup d'acheteurs camerounais préfèrent acheter à quelqu'un qu'ils connaissent ou qui leur est recommandé par une personne de confiance : un parent, un membre de l'église ou de l'association, un collègue, un groupe de *njangi* ou de tontine. La confiance se construit en **tenant ses promesses** (délai, qualité, prix), en étant joignable et en étant honnête quand quelque chose ne va pas. Perdez-la et l'histoire circule vite.

              ## Vendre sur WhatsApp

              WhatsApp est la vitrine de nombreuses entreprises : catalogue, statuts, groupes et discussions directes. Bonnes pratiques :

              - Des photos claires, le **prix en FCFA**, ce qui est inclus, comment payer et recevoir la marchandise.
              - Répondez vite ; envoyez des notes vocales quand le client les préfère.
              - Demandez avant d'ajouter quelqu'un à une liste de diffusion ou à un groupe, et laissez-le partir facilement : le spam détruit la confiance.
              - Passez les affaires sérieuses à un appel ou à une visite, et confirmez les conditions finales par écrit.

              ## Deux langues, dix régions

              Le Cameroun a deux langues officielles, **le français et l'anglais**, et beaucoup de gens parlent aussi le pidgin et des langues locales. Saluer et vendre dans la langue du client est une marque de respect ; les offres écrites aux clients anglophones ou bilingues doivent exister dans la langue qu'ils lisent le mieux.

              Les dix régions diffèrent : habitudes d'achat, taille des villes, routes et coûts de transport, activités principales (port et industrie à Douala, administration à Yaoundé, agriculture et commerce à l'Ouest, élevage et commerce transfrontalier au Nord). Un plan qui marche à Douala peut devoir changer à Bamenda, Garoua ou Bertoua.
            `),
            tip("Avant une tournée dans une nouvelle région, demandez à un client ou partenaire local : qui achète, quand, comment on paie et comment la marchandise voyage."),
            scenarioCheck("Une entreprise de Douala vend des filtres à eau. Ses publications WhatsApp en français reçoivent beaucoup de réponses à Douala, mais presque aucune à Buea et Limbe, où elle a un nouveau revendeur.", "Quel est le meilleur premier changement ?", ["Arrêter de vendre dans le Sud-Ouest", "Publier aussi les offres en anglais, avec le contact du revendeur et le prix local", "Baisser le prix de 30 % dans le Sud-Ouest seulement", "Envoyer plus de messages en français aux mêmes contacts"], 1, "Buea et Limbe sont en grande partie anglophones ; publier en anglais avec le contact local lève la barrière de la langue avant de toucher au prix."),
            exercise({
              title: "Pourquoi mes clients achètent-ils moins ?",
              situation: "Choisissez une petite entreprise que vous connaissez (la vôtre, celle d'un proche ou une boutique de votre quartier). Ses ventes stagnent ou baissent depuis trois mois.",
              diagnose: ["Notez qui achète, quoi, à quelle fréquence et comment ils paient (espèces, MoMo, Orange Money, crédit).", "Demandez à cinq clients ce qu'ils aiment, ce qui leur manque et où ils achètent ailleurs.", "Notez tout problème de confiance : livraisons en retard, monnaie mal rendue, messages sans réponse."],
              plan: ["Choisissez une cause que vous pouvez corriger ce mois-ci avec vos moyens.", "Écrivez l'action, qui la fait et le budget en FCFA."],
              act: ["Faites-le pendant quatre semaines (par exemple : répondre à chaque message WhatsApp en moins d'une heure, ou proposer de plus petits conditionnements)."],
              measure: ["Comparez les ventes hebdomadaires et le nombre de clients fidèles avant et après.", "Écrivez une phrase sur ce que vous avez appris."],
            }),
          ],
        },
      ],
    },
    {
      id: "understanding-buyers",
      title: "Comprendre les acheteurs",
      lessons: [
        {
          id: "why-people-buy",
          title: "Pourquoi on achète : besoins, argent et risque",
          minutes: 8,
          blocks: [
            text(`
              ## Des besoins, pas des produits

              On n'achète pas un groupe électrogène ; on achète **de la lumière et une boutique qui reste ouverte pendant les coupures**. On n'achète pas de l'engrais ; on achète **une meilleure récolte**. Trouvez le besoin derrière la demande et vous vendrez le bon produit, ou un meilleur.

              ## L'argent : pouvoir d'achat et trésorerie

              Beaucoup de clients ont des revenus faibles ou irréguliers, payés au jour le jour ou en fin de mois. Cela façonne leurs achats :

              - **Petites unités :** sachets, cigarettes à l'unité, un *tas* de tomates, un quart de sac de riz. Vendre de plus petits formats à un prix unitaire juste peut ouvrir un marché.
              - **Calendrier :** les ventes montent en fin de mois, à la rentrée, avant les fêtes et après les récoltes.
              - **Épargne collective :** tontines et *njangi* permettent d'acheter de plus gros articles quand vient son tour.
              - **Paiement échelonné :** payer en plusieurs fois peut aider, si vous maîtrisez le risque (les cours 4 et 5 traitent du crédit).

              ## Le risque

              Chaque achat est un risque pour l'acheteur : Est-ce que ça marche ? Est-ce authentique ou contrefait ? Le vendeur sera-t-il encore là demain ? Réduisez le risque par des démonstrations, des échantillons, des garanties, des références de clients connus et une politique de retour claire.
            `),
            tip("Demandez « Qu'est-ce que cela va vous permettre de faire ? » avant de parler de votre produit."),
            scenarioCheck("Un agriculteur près de Foumbot veut un pesticide moins cher que celui que vous vendez. Il dit que sa récolte de l'an dernier était mauvaise et qu'il manque d'argent jusqu'à la vente de sa production.", "Quelle est la meilleure réponse ?", ["Lui vendre un produit bon marché sans étiquette du marché", "Comprendre sa culture et son problème, puis proposer un plus petit conditionnement ou un paiement après récolte avec un accord clair", "Refuser : votre produit a un seul prix", "Lui dire de revenir après la récolte"], 1, "Le besoin est de protéger la culture avec peu d'argent maintenant ; un petit format ou un paiement convenu après récolte y répond. Les produits sans étiquette sont dangereux et peuvent être illégaux."),
          ],
        },
        {
          id: "consumers-businesses-government",
          title: "Particuliers, entreprises et acheteurs publics",
          minutes: 8,
          blocks: [
            text(`
              ## Trois types d'acheteurs

              | | Particuliers (B2C) | Entreprises (B2B) | Organismes publics (B2G) |
              | --- | --- | --- | --- |
              | Qui décide | Une personne ou une famille | Plusieurs personnes : utilisateur, patron, comptable, acheteur | Une procédure d'achat fixée par la loi |
              | Ce qu'ils veulent | Rapport qualité-prix, confiance, commodité | Rentabilité, fiabilité, conditions de paiement | Conformité, rapport qualité-prix, documents |
              | Durée | De quelques minutes à quelques jours | De quelques jours à quelques mois | De quelques semaines à quelques mois |
              | Paiement | Espèces, mobile money | Virement, chèque, parfois crédit | Par virement, après validation des documents |

              ## Le groupe d'achat dans une entreprise

              Dans une entreprise, une vente implique souvent plusieurs personnes : l'**utilisateur** (qui s'en servira), le **prescripteur** (un ingénieur, un chef d'équipe), le **décideur** (propriétaire ou directeur), l'**acheteur** (service achats ou comptable qui paie) et parfois un **filtre** (une secrétaire qui contrôle l'accès). Sachez qui est chacun et ce qui compte pour chacun.

              ## Vendre de façon éthique et légale

              Un vendeur professionnel **dit la vérité** sur le produit, le prix et la livraison ; **n'offre pas de pots-de-vin ni de cadeaux personnels** pour obtenir un contrat (à un employé d'entreprise ou à un agent public) ; garde des traces écrites ; respecte les données personnelles des clients ; et refuse de vendre des produits contrefaits, périmés ou dangereux. Les gains rapides obtenus en trichant détruisent la confiance dont vit votre entreprise et peuvent mener à des poursuites.
            `),
            tip("Dessinez le groupe d'achat de votre plus gros prospect : une case par personne, avec ce qu'elle veut écrit dedans."),
            check("Dans un achat d'entreprise, la personne qui contrôle l'accès au directeur s'appelle…", ["Le prescripteur", "Le filtre", "L'utilisateur", "L'acheteur"], 1, "Le filtre (souvent une secrétaire ou une assistante) contrôle qui accède au décideur."),
            scenarioCheck("Le responsable des achats d'une clinique privée de Bonapriso laisse entendre que votre devis pour des gants serait retenu si vous lui donniez 5 % personnellement.", "Que devez-vous faire ?", ["Accepter discrètement : tout le monde le fait", "Refuser poliment, défendre votre offre sur sa valeur et, si cela continue, en parler à la direction de la clinique", "Augmenter votre prix de 5 % pour pouvoir le payer", "Accepter et payer les 5 % par mobile money pour qu'il n'y ait pas d'espèces"], 1, "Payer personnellement un acheteur est un pot-de-vin, quel que soit le moyen de paiement. Refusez, défendez la valeur de l'offre et alertez si nécessaire."),
            exercise({
              title: "Comprendre un acheteur",
              situation: "Choisissez un vrai client ou prospect : une famille, une boutique, une entreprise ou une école.",
              diagnose: ["Écrivez le vrai besoin derrière ce qu'il achète.", "Notez comment et quand il a de l'argent (au jour le jour, en fin de mois, après la récolte, après l'approbation d'un budget).", "Listez les risques qu'il voit à acheter chez vous."],
              plan: ["Choisissez un changement adapté à son argent et qui réduit son risque : un plus petit format, un échantillon, une garantie, une référence, une date de paiement."],
              act: ["Proposez-le à cet acheteur et à deux acheteurs semblables."],
              measure: ["Comptez combien ont accepté et combien ils ont payé en FCFA.", "Notez ce qu'ils ont dit, mot pour mot si possible."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // basics
    mc("basics", "easy", "Dans une mise en situation, que devez-vous chercher après avoir lu toute la situation ?", ["La réponse la plus longue", "L'objectif et les contraintes", "La réponse qui contient le plus de chiffres", "La première réponse"], 1, "Trouvez ce dont la personne a besoin (objectif) et les limites (budget, temps, loi, personnes) avant de choisir."),
    mc("basics", "medium", "Quelle réponse est le plus souvent fausse dans une mise en situation ?", ["Celle qui respecte le budget", "Celle qui est illégale ou contraire à l'éthique", "Celle qui commence par comprendre le problème", "Celle qui préserve la relation client"], 1, "Les options illégales ou contraires à l'éthique ne sont jamais la meilleure réponse, même si elles semblent efficaces."),
    mc("basics", "easy", "Sur quoi le développement commercial se concentre-t-il surtout ?", ["Conclure la commande du jour", "Les nouveaux marchés, partenaires et canaux pour les ventes futures", "Imprimer les reçus", "Nettoyer la boutique"], 1, "Le développement commercial ouvre de nouveaux marchés, partenaires et canaux ; la vente conclut les affaires du jour."),
    ord("basics", "medium", "Mettez ces étapes d'une vente dans l'ordre.", ["Prospecter", "Qualifier", "Découvrir le besoin", "Proposer", "Conclure", "Assurer le suivi"], "Trouver, qualifier, comprendre, proposer, conclure, puis suivre."),
    tf("basics", "easy", "Une vente est terminée dès que la marchandise est livrée, que le client ait payé ou non.", false, "Une vente est terminée quand elle est payée et que le client est satisfait."),
    scn("basics", "medium", "Grace vend des uniformes scolaires à Bafoussam. Elle dispose de 200 000 FCFA de promotion avant la rentrée et il reste trois semaines.", "Quel plan est le meilleur ?", ["Tout dépenser dans un panneau publicitaire à Yaoundé", "Rencontrer les directeurs des écoles voisines, partager sa liste de prix sur WhatsApp avec les groupes de parents (avec leur accord) et offrir une petite remise sur les commandes anticipées", "Attendre que les clients viennent", "Diviser ses prix par deux"], 1, "Ce plan atteint les bons acheteurs, respecte le budget et le délai, et préserve sa marge ; un panneau à Yaoundé rate son marché."),
    scn("basics", "hard", "Deux réponses d'une mise en situation semblent justes : l'une traite la cause pour 50 000 FCFA, l'autre masque le symptôme pour 20 000 FCFA. Le budget est de 60 000 FCFA.", "Laquelle choisir ?", ["L'option à 20 000 FCFA, parce qu'elle est moins chère", "L'option à 50 000 FCFA, parce qu'elle traite la cause dans le budget", "Aucune", "Les deux, même si cela dépasse le budget"], 1, "Dans le respect des contraintes, préférez la réponse qui traite la cause."),
    // market
    mc("market", "easy", "Quels sont les deux services de mobile money très utilisés au Cameroun ?", ["PayPal et Venmo", "MTN Mobile Money et Orange Money", "Seulement M-Pesa et Wave", "Apple Pay et Google Pay"], 1, "MTN Mobile Money et Orange Money sont utilisés chaque jour au Cameroun."),
    mc("market", "medium", "Comment confirmer un paiement mobile money avant de remettre la marchandise ?", ["Regarder la capture d'écran du client", "Vérifier le message de l'opérateur ou le solde de votre propre compte", "Demander au livreur", "Croire le client sur parole"], 1, "Seul votre compte confirme un paiement ; les captures peuvent être falsifiées."),
    ms("market", "medium", "De quoi les entreprises clientes formelles ont-elles souvent besoin de la part d'un fournisseur ? Choisissez toutes les bonnes réponses.", ["Un devis", "Une facture et un bon de livraison", "Un paiement uniquement en pièces", "Des documents fiscaux et d'entreprise"], [0, 1, 3], "Les acheteurs formels ont besoin de documents pour leur comptabilité et leurs contrôles."),
    tf("market", "easy", "Le Cameroun a deux langues officielles, le français et l'anglais.", true, "Le français et l'anglais sont les langues officielles."),
    scn("market", "medium", "Un client appelle : « Je vous ai envoyé 50 000 FCFA par erreur, renvoyez-les-moi s'il vous plaît. » Votre compte ne montre aucun nouveau dépôt.", "Que devez-vous faire ?", ["Renvoyer 50 000 FCFA tout de suite par politesse", "Vérifier votre propre relevé ; comme rien n'est arrivé, ne rien envoyer et rester attentif à la fraude", "Renvoyer la moitié", "Lui donner votre code secret pour vérifier"], 1, "C'est une fraude courante. Vérifiez votre propre compte et ne communiquez jamais votre code secret."),
    scn("market", "medium", "Une vendeuse de cosmétiques reçoit des commandes sur WhatsApp, mais beaucoup d'acheteurs disparaissent après avoir demandé le prix.", "Quelle est la meilleure première étape ?", ["Ne plus afficher les prix", "Publier des photos claires avec le prix en FCFA, ce qui est inclus, comment payer et recevoir la marchandise, puis relancer poliment", "Ajouter tous ses contacts à un grand groupe sans leur demander", "Doubler le prix pour paraître haut de gamme"], 1, "Une information claire réduit le doute ; le spam et les prix cachés détruisent la confiance."),
    mc("market", "medium", "Quelle affirmation sur la vente dans les régions du Cameroun est vraie ?", ["Toutes les régions achètent comme Douala", "Les habitudes d'achat, les coûts de transport et les activités principales diffèrent, donc les plans doivent être adaptés localement", "Seul Yaoundé compte", "Les prix doivent être identiques partout, quel que soit le coût du transport"], 1, "Les régions diffèrent ; adaptez produits, prix et logistique."),
    // buyers
    mc("buyers", "easy", "Un commerçant achète un groupe électrogène. Quel besoin satisfait-il le plus probablement ?", ["Posséder une machine", "Garder sa boutique ouverte et éclairée pendant les coupures", "Utiliser du carburant", "Impressionner les voisins"], 1, "Les clients achètent le résultat que le produit leur apporte."),
    mc("buyers", "medium", "Pourquoi les petits formats (sachets, petites bouteilles) se vendent-ils bien sur beaucoup de marchés camerounais ?", ["Ils sont toujours moins chers au kilo", "Ils correspondent aux petits budgets quotidiens des clients", "La loi les impose", "Ils sont plus faciles à contrefaire"], 1, "Beaucoup de clients achètent avec l'argent du jour ; les petites unités entrent dans leur budget, même si le prix unitaire est plus élevé."),
    ms("buyers", "medium", "Qu'est-ce qui réduit le risque perçu par l'acheteur ? Choisissez toutes les bonnes réponses.", ["Une démonstration ou un échantillon", "Une garantie ou une politique de retour claire", "Des références de clients qu'il connaît", "Refuser de donner un reçu"], [0, 1, 2], "Démonstrations, garanties et références créent la confiance ; refuser un reçu fait l'inverse."),
    mc("buyers", "medium", "Dans une entreprise, qui paie généralement la facture du fournisseur ?", ["L'utilisateur", "Le prescripteur", "L'acheteur ou le comptable", "Le filtre"], 2, "L'acheteur ou le comptable gère les achats et les paiements."),
    tf("buyers", "easy", "Offrir un paiement personnel au responsable des achats d'une entreprise pour gagner une commande est acceptable s'il est payé par mobile money.", false, "C'est un pot-de-vin, quel que soit le moyen de paiement."),
    scn("buyers", "medium", "Vous vendez des chaises de bureau. La responsable administrative d'une ONG de Yaoundé adore vos chaises, mais le directeur signe tous les achats et le comptable contrôle le budget.", "Que faire ensuite ?", ["Conclure l'affaire avec la responsable seule", "Demander à la responsable de vous aider à présenter au directeur, et préparer un devis clair pour le comptable", "Aller voir le directeur sans le dire à la responsable", "Baisser le prix avant que quelqu'un ne le demande"], 1, "Travaillez avec tout le groupe d'achat : votre alliée, le décideur et la personne qui contrôle le budget."),
    scn("buyers", "hard", "Une commerçante du marché Mokolo veut 30 cartons de concentré de tomate à crédit. Vous ne lui avez jamais vendu, elle n'a pas de références et votre trésorerie est serrée.", "Quelle est la meilleure réponse ?", ["Donner les 30 cartons à crédit pour la gagner", "Refuser de traiter avec elle", "Commencer par une petite commande payée en espèces ou par mobile money, bien livrer, puis passer au crédit quand elle aura payé à temps", "Lui demander de payer le double la prochaine fois"], 2, "Commencer petit construit la confiance des deux côtés sans risquer votre trésorerie."),
    mc("buyers", "medium", "Quand les ventes de fournitures scolaires augmentent-elles généralement au Cameroun ?", ["Au milieu de l'année scolaire", "Avant la rentrée", "Seulement à Noël", "Jamais"], 1, "Les familles achètent pour la rentrée ; prévoyez stock, trésorerie et promotion."),
  ],
};
