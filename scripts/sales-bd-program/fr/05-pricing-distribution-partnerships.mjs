import { check, forLanguage, mc, ms, num, ord, text, tip } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("fr");

export default {
  order: 5,
  id: "sales-bd-pricing-distribution",
  title: "Prix, marges, distribution et partenariats",
  summary: "Cours 5 sur 7 du programme Zebron Vente et Développement commercial. Fixer des prix en FCFA que les clients peuvent payer tout en gagnant une marge, atteindre les clients par les grossistes et distributeurs, résoudre les problèmes de transport et construire des partenariats.",
  description:
    "Beaucoup d'entreprises vendent beaucoup et perdent pourtant de l'argent, ou ont un bon produit qui n'atteint jamais les clients hors de leur ville. Ce cours traite du coût, de la marge et de la majoration, des prix pour des clients aux revenus faibles ou irréguliers, de la chaîne de distribution depuis les importateurs et grossistes de Douala et Yaoundé jusqu'aux détaillants des régions, de la logistique et du transport, et du choix et de la gestion des distributeurs et partenaires.\n\nChaque module se termine par un exercice sur un problème réel. Les entreprises et les personnes des exemples sont fictives.",
  level: "intermediate",
  cover: "sunrise",
  outcomes: [
    "Calculer le coût, la marge et la majoration, et fixer un prix plancher",
    "Fixer des prix pour un faible pouvoir d'achat sans détruire la marge",
    "Concevoir une chaîne de distribution avec des marges justes à chaque niveau",
    "Organiser la logistique et le transport dans les régions du Cameroun",
    "Choisir, contractualiser et gérer distributeurs et partenaires",
  ],
  skills: ["Prix", "Marges", "Distribution", "Logistique", "Partenariats"],
  quiz: {
    name: "Vente et DC 5 : prix, distribution et partenariats",
    slug: "sales-bd-pricing-distribution",
    description: "Coûts, marge et majoration, prix en FCFA, chaînes de distribution, logistique et partenaires.",
    tags: ["vente", "prix", "marge", "distribution", "partenariats", "Cameroun"],
  },
  topics: [
    { key: "pricing", name: "Prix et marges", description: "Coûts, marge, majoration, remises et prix pour un faible pouvoir d'achat." },
    { key: "distribution", name: "Distribution et logistique", description: "Canaux, grossistes, distributeurs, détaillants, transport et stock." },
    { key: "partnerships", name: "Partenariats", description: "Choisir, contractualiser et gérer distributeurs et partenaires." },
  ],
  modules: [
    {
      id: "pricing-margins",
      title: "Prix et marges",
      lessons: [
        {
          id: "cost-margin-markup",
          title: "Coût, marge et majoration",
          minutes: 9,
          blocks: [
            text(`
              ## Connaissez votre coût complet

              Le **coût complet** de ce que vous vendez comprend le prix d'achat et tout ce qu'il faut pour l'amener au client : transport, droits et taxes applicables, manutention, stockage, pertes et casse, emballage, frais de mobile money, et une part du loyer, des salaires et de l'électricité.

              ## Marge et majoration

              - **Marge brute** (FCFA) = prix de vente − coût.
              - **Taux de marge sur le prix** (%) = (prix − coût) ÷ **prix** × 100.
              - **Majoration sur le coût** (%) = (prix − coût) ÷ **coût** × 100.

              Exemple : coût 4 000 FCFA, prix 5 000 FCFA. Marge = 1 000 FCFA = **20 % du prix**, majoration = **25 % du coût**. Confondre les deux est une erreur courante et coûteuse.

              ## Les remises mangent vite la marge

              Avec 20 % de marge, une remise de 10 % (prix 4 500 FCFA) laisse 500 FCFA de marge, **la moitié** de ce que vous aviez. Pour gagner la même marge totale, il faut vendre **deux fois plus**.

              ## Les taxes

              Les entreprises formelles facturent et paient les taxes comme la TVA lorsqu'elles s'appliquent. Les prix aux entreprises se discutent souvent **hors taxes (HT)** et se facturent **toutes taxes comprises (TTC)**. Vérifiez les taux en vigueur et vos obligations auprès de l'administration fiscale (impots.cm) ou d'un comptable, et dites clairement si un prix est HT ou TTC.
            `),
            tip("Avant toute remise, demandez-vous : combien d'unités en plus dois-je vendre pour gagner la même marge ?"),
            check("Coût 8 000 FCFA, prix 10 000 FCFA. Quel est le taux de marge sur le prix ?", ["8 %", "20 %", "25 %", "80 %"], 1, "(10 000 − 8 000) ÷ 10 000 = 20 %. La majoration sur le coût serait de 25 %."),
            scenarioCheck("Joseph vend des accessoires de téléphone à Douala avec une marge de 25 %. Un concurrent baisse ses prix, et Joseph pense à une remise permanente de 20 % sur tout.", "Quel est le principal problème de son plan ?", ["Aucun : des prix plus bas gagnent toujours", "Sa marge passerait de 25 % à environ 6 %, il devrait donc vendre environ cinq fois plus d'unités pour gagner autant", "Les clients n'aiment pas les remises", "Les remises sont illégales"], 1, "Pour un prix de 100 FCFA et un coût de 75 FCFA, une baisse de 20 % laisse 5 FCFA sur un prix de 80 FCFA, environ 6 %. Il lui faudrait 25 ÷ 5 = 5 fois plus d'unités pour la même marge."),
          ],
        },
        {
          id: "pricing-low-purchasing-power",
          title: "Fixer des prix pour un faible pouvoir d'achat",
          minutes: 8,
          blocks: [
            text(`
              ## Être accessible et rentable

              - **Formats :** de petites unités (sachets, 250 g, portions individuelles) permettent d'acheter avec l'argent du jour. Le prix au kilo peut être plus élevé et rester juste, car l'emballage coûte plus.
              - **Prix ronds :** des prix qui correspondent à l'argent qu'on a en poche (100, 200, 500, 1 000 FCFA) facilitent l'achat.
              - **Bon, mieux, meilleur :** une version de base pour les petits budgets et une version premium pour les autres.
              - **Paiement échelonné :** acompte et versements pour les articles plus chers (avec les règles de crédit du cours 4).
              - **Lots :** des produits dont le client a besoin ensemble, à un prix un peu meilleur.
              - **Achats groupés :** associations, *njangi* ou coopératives achètent en volume pour leurs membres.

              ## À éviter

              - Vendre en dessous du coût complet pour « gagner le marché » : vous financez vos clients jusqu'à épuisement de votre trésorerie.
              - Réduire en cachette la quantité ou la qualité. Les clients le remarquent, et cela peut être illégal.
              - Des prix différents pour la même chose à des clients semblables sans raison : cela se sait vite.
            `),
            tip("Demandez aux clients combien ils peuvent dépenser par achat, puis concevez un format pour ce montant."),
            scenarioCheck("Une laiterie de Bafoussam vend son yaourt en bouteilles d'un litre à 2 000 FCFA. Beaucoup d'élèves et de travailleurs le trouvent trop cher pour eux, mais aiment son goût.", "Quelle est la meilleure option ?", ["Baisser le litre à 1 200 FCFA", "Ajouter un petit pot à un prix rond comme 300 FCFA avec une marge juste, en gardant la bouteille d'un litre", "Ajouter de l'eau au yaourt pour réduire les coûts", "Ignorer les élèves et les travailleurs"], 1, "Une plus petite unité à un prix facile ouvre le marché sans réduire la marge sur la grande bouteille ; diluer est malhonnête."),
            exercise({
              title: "Corriger mes prix",
              situation: "Votre activité tourne bien, mais il n'y a jamais assez d'argent en fin de mois.",
              diagnose: ["Calculez le coût complet de vos cinq meilleures ventes (transport, pertes, frais et part des charges compris).", "Calculez le taux de marge et la majoration de chaque produit."],
              plan: ["Repérez les produits vendus en dessous ou près du coût complet.", "Choisissez un changement : un nouveau prix, un format, un lot ou moins de remises."],
              act: ["Appliquez-le pendant un mois et expliquez-le honnêtement aux clients."],
              measure: ["Comparez les unités vendues, la marge totale en FCFA et la trésorerie en fin de mois, avant et après."],
            }),
          ],
        },
      ],
    },
    {
      id: "distribution-logistics",
      title: "Distribution et logistique",
      lessons: [
        {
          id: "distribution-channels",
          title: "Les canaux de distribution au Cameroun",
          minutes: 8,
          blocks: [
            text(`
              ## La chaîne

              Beaucoup de biens de consommation suivent ce chemin : **fabricant ou importateur → grossiste ou distributeur → demi-grossiste → détaillant (boutique, kiosque, comptoir de marché, bayam-sellam) → consommateur.** Les grands pôles de gros sont à Douala (par exemple autour de Mboppi et du Marché Central) et à Yaoundé (Mokolo, Mvog-Mbi), et les villes régionales ont leurs propres grossistes.

              ## Direct ou indirect

              | | Direct (vous vendez au client final) | Indirect (par des partenaires) |
              | --- | --- | --- |
              | Marge | Vous la gardez toute | Partagée le long de la chaîne |
              | Portée | Limitée par votre équipe et le transport | Large, grâce aux réseaux des partenaires |
              | Contrôle | Élevé : prix, service, marque | Plus faible : dépend des partenaires |
              | Coût | Votre personnel, vos boutiques, vos véhicules | Marges des partenaires, soutien, crédit |

              ## Les marges le long de la chaîne

              Chaque niveau a besoin d'une marge qui couvre ses coûts et son risque. Si le prix en rayon est de 1 000 FCFA, le détaillant, le demi-grossiste et le grossiste ont chacun besoin de leur part. **Fixez votre prix aux partenaires pour que le prix final en rayon soit payable par les consommateurs** et que chaque niveau gagne assez pour pousser votre produit.
            `),
            tip("Visitez quelques boutiques qui vendent votre produit et notez le prix en rayon. Il vous dit si votre chaîne fonctionne."),
            check("Quel est un avantage de la vente directe aux clients finaux ?", ["Une portée plus large sans coût", "Vous gardez toute la marge et contrôlez le prix et le service", "Pas besoin de personnel ni de transport", "Les partenaires portent le risque de crédit"], 1, "La vente directe garde la marge et le contrôle, mais la portée est limitée par votre équipe et votre transport."),
            scenarioCheck("Un fabricant de biscuits de Douala vend aux grossistes à 800 FCFA le paquet. À Ebolowa, les boutiques le vendent 1 500 FCFA et les ventes sont faibles. Grossistes et demi-grossistes ajoutent chacun une forte marge et le transport est cher.", "Que doit regarder le fabricant en premier ?", ["Arrêter de vendre à Ebolowa", "Les marges et les coûts de transport le long de la chaîne jusqu'à Ebolowa, pour rapprocher le prix en rayon de ce que les consommateurs paient pour des biscuits semblables", "Augmenter le prix aux grossistes", "Faire de la publicité à la télévision nationale"], 1, "Le prix en rayon est trop élevé à cause de la chaîne ; revoyez les marges et le transport (par exemple un dépositaire régional) avant de dépenser en promotion."),
          ],
        },
        {
          id: "logistics-transport",
          title: "Logistique et transport",
          minutes: 8,
          blocks: [
            text(`
              ## Les moyens de transport

              - **Motos et tricycles :** rapides en ville, peu chers pour les petites charges, peu protégés de la pluie.
              - **Agences de voyage et de bus :** envoi de colis entre villes à coût modéré ; emballez bien, gardez le reçu et donnez au client l'agence et l'heure.
              - **Camions et pick-up :** pour le volume ; organisez les chargements pour les remplir.
              - **Le train :** sur les lignes qui desservent Douala, Yaoundé et le Nord (Ngaoundéré), utile pour les marchandises lourdes.

              ## Prévoir les conditions réelles

              Les routes changent avec la **saison des pluies** ; certaines zones sont plus lentes ou plus chères à atteindre, et les conditions de sécurité varient selon les régions. Intégrez-le dans vos promesses de livraison et vos prix : promettez ce que vous pouvez tenir.

              ## Le stock

              Trop peu de stock fait perdre des ventes ; trop de stock immobilise la trésorerie et expose aux dégâts, aux vols et à la péremption. Suivez ce qui se vend, recommandez avant la rupture (comptez le délai de livraison), stockez au sec et en sécurité, et vendez d'abord le stock le plus ancien (*premier entré, premier sorti*), surtout pour l'alimentation, les cosmétiques et les médicaments.

              ## La livraison fait partie de la vente

              Confirmez l'adresse et un numéro de téléphone, convenez de l'heure de livraison, vérifiez la marchandise avec le client à la livraison, faites signer le bon de livraison ou obtenez un message de confirmation, et encaissez ou confirmez le paiement.
            `),
            tip("Ajoutez le coût du transport à votre prix par région, ou fixez un minimum de commande pour la livraison gratuite."),
            scenarioCheck("Une entreprise de Douala envoie ses produits à des clients de Bamenda par agence de voyage. Les clients se plaignent souvent que les colis arrivent en retard et abîmés, et beaucoup annulent.", "Quelle est la meilleure solution ?", ["Arrêter de vendre à Bamenda", "Améliorer l'emballage, choisir une agence fiable, envoyer à chaque client le reçu de l'agence et l'heure d'arrivée prévue, et envisager un dépositaire local", "Augmenter le prix pour couvrir les annulations", "Accuser les clients"], 1, "Corrigez la promesse de livraison : emballage, transporteur fiable, information claire et éventuellement un stock local."),
            exercise({
              title: "Atteindre les clients hors de ma ville",
              situation: "Des clients d'autres villes demandent votre produit, mais les livraisons sont lentes et chères et vous perdez de l'argent sur beaucoup de commandes.",
              diagnose: ["Listez les commandes hors de votre ville des deux derniers mois : ville, valeur, coût du transport, délai, problèmes.", "Calculez le coût du transport en % de chaque commande."],
              plan: ["Choisissez une amélioration : un minimum de commande, des livraisons groupées à jours fixes, un meilleur transporteur ou un dépositaire dans la ville principale.", "Fixez le prix ou la règle de livraison par région."],
              act: ["Appliquez-la pendant un mois et informez clairement les clients."],
              measure: ["Comparez délai de livraison, réclamations, annulations et marge par commande avant et après."],
            }),
          ],
        },
      ],
    },
    {
      id: "partnerships",
      title: "Partenariats",
      lessons: [
        {
          id: "choosing-distributors",
          title: "Choisir et contractualiser des distributeurs",
          minutes: 8,
          blocks: [
            text(`
              ## Ce qu'il faut regarder

              - **Portée :** les boutiques, zones et clients qu'il sert déjà.
              - **Capacité :** entrepôt, véhicules, vendeurs, trésorerie pour acheter le stock.
              - **Réputation :** interrogez ses clients et d'autres fournisseurs ; vérifiez comment il paie.
              - **Adéquation :** vend-il des marques concurrentes ? Poussera-t-il la vôtre ?
              - **Légalité :** enregistré, à jour de ses impôts, pas de produits contrefaits.

              ## Mettez l'accord par écrit

              Un accord de distribution doit couvrir : territoire et clients, exclusivité ou non, prix et remises, commandes minimales ou objectifs, conditions de paiement et limite de crédit, qui paie le transport, soutien marketing, stock et retours, utilisation de votre marque, comptes rendus (ventes par zone), durée et fin de l'accord. Faites-vous conseiller par un avocat pour les accords importants ou exclusifs.

              ## L'exclusivité

              L'exclusivité (un seul distributeur par zone) peut motiver un partenaire à investir, mais ne l'accordez qu'avec des **objectifs** : s'il ne les atteint pas, l'exclusivité prend fin.
            `),
            tip("Commencez par une période d'essai (par exemple trois mois) avec des objectifs clairs avant tout accord long ou exclusif."),
            scenarioCheck("Un grossiste de Garoua veut l'exclusivité de votre jus pour toute la région du Nord pendant cinq ans. Il a bonne réputation mais n'a jamais vendu de jus.", "Quelle est la meilleure réponse ?", ["Signer cinq ans d'exclusivité aujourd'hui", "Proposer un essai écrit (par exemple six mois) avec une exclusivité liée à des objectifs de vente, puis prolonger s'il les atteint", "Refuser de travailler avec lui", "Lui donner l'exclusivité pour tout le Cameroun"], 1, "L'exclusivité se mérite avec des objectifs et un essai, surtout avec un partenaire qui découvre le produit."),
          ],
        },
        {
          id: "managing-partners",
          title: "Gérer ses partenaires et grandir ensemble",
          minutes: 8,
          blocks: [
            text(`
              ## Aidez les partenaires à vendre

              Les partenaires vendent ce qui est facile et rentable à vendre. Aidez-les : formez leurs vendeurs, donnez des échantillons et du matériel de point de vente, partagez les listes de prix en français et en anglais, répondez vite, livrez à temps et visitez avec eux leurs meilleurs clients.

              ## Surveillez les chiffres

              Chaque mois, regardez les ventes par partenaire et par zone, les retards de paiement, les niveaux de stock, les prix en rayon et les réclamations. Discutez des problèmes tôt et ouvertement.

              ## D'autres partenariats

              - **Des agents commerciaux** payés à la commission, utiles pour entrer dans une nouvelle zone sans coûts fixes (accord écrit, commission claire, aucune promesse hors de vos conditions).
              - **Des activités complémentaires :** un installateur solaire avec un magasin d'électronique, un vendeur de fournitures scolaires avec une librairie.
              - **Des associations et coopératives** qui achètent pour leurs membres.
              - **Des partenaires de mobile money et de livraison** qui facilitent le paiement et la réception.

              ## Protégez votre marque

              La contrefaçon et les importations parallèles sont fréquentes. Marquez vos emballages, dites aux partenaires et aux clients comment reconnaître les vrais produits, et agissez vite avec les partenaires quand des faux apparaissent.
            `),
            tip("Un partenaire toujours en retard de paiement est un risque de crédit, pas seulement un client lent : appliquez vos règles de crédit."),
            scenarioCheck("Votre distributeur de Yaoundé vend bien mais paie avec 60 jours de retard et vend vos produits au-dessus du prix en rayon convenu, et les détaillants se plaignent.", "Quelle est la meilleure action ?", ["Ne rien faire : les ventes sont bonnes", "Rencontrer le distributeur, montrer les chiffres, rappeler les conditions convenues, fixer un plan daté pour les paiements et les prix, et appliquer votre accord si rien ne change", "Arrêter immédiatement de le livrer sans un mot", "Baisser vos prix à tous les autres distributeurs"], 1, "Traitez les problèmes ouvertement avec des faits, convenez d'un plan et utilisez l'accord écrit."),
            exercise({
              title: "Trouver mon premier distributeur",
              situation: "Vous voulez atteindre une région où vous n'avez ni clients ni équipe.",
              diagnose: ["Listez trois distributeurs ou agents possibles dans cette région.", "Vérifiez chacun : portée, capacité, réputation, adéquation, légalité (interrogez ses clients et fournisseurs)."],
              plan: ["Choisissez-en un et rédigez les conditions clés : territoire, prix, objectifs, paiement, soutien, période d'essai.", "Prévoyez le soutien que vous apporterez les trois premiers mois."],
              act: ["Signez un accord d'essai et lancez ensemble, avec une visite de ses principaux clients."],
              measure: ["Suivez chaque mois les ventes, les délais de paiement et les prix en rayon par rapport aux objectifs."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // pricing
    num("pricing", "medium", "Coût 6 000 FCFA, prix 8 000 FCFA. Quel est le taux de marge sur le prix, en pourcentage ?", 25, 0, "(8 000 − 6 000) ÷ 8 000 = 25 %."),
    num("pricing", "medium", "Coût 6 000 FCFA, prix 8 000 FCFA. Quelle est la majoration sur le coût, en pourcentage ? (Arrondissez à l'entier le plus proche.)", 33, 1, "(8 000 − 6 000) ÷ 6 000 ≈ 33 %."),
    mc("pricing", "easy", "Quels coûts font partie du coût complet d'un produit ? Choisissez la réponse la plus complète.", ["Le prix d'achat seulement", "Prix d'achat, transport, pertes, frais et une part des charges", "Le loyer seulement", "Les taxes seulement"], 1, "Le coût complet comprend tout ce qu'il faut pour amener le produit au client."),
    mc("pricing", "medium", "Avec 20 % de marge, une remise de 10 % réduit votre marge par unité d'environ…", ["10 %", "La moitié", "Un quart", "Rien"], 1, "La marge passe de 20 à 10 pour 100 du prix initial : elle est divisée par deux."),
    ms("pricing", "medium", "Quelles sont de bonnes façons de servir des clients à faible pouvoir d'achat ? Choisissez toutes les bonnes réponses.", ["De plus petits formats", "Des prix ronds (100, 500, 1 000 FCFA)", "Des options bon, mieux, meilleur", "Réduire en cachette la quantité dans l'emballage"], [0, 1, 2], "Réduire la quantité en cachette est malhonnête ; les autres sont des façons justes d'être accessible."),
    tf("pricing", "medium", "Un prix HT exclut les taxes ; un prix TTC les inclut.", true, "HT : hors taxes ; TTC : toutes taxes comprises."),
    scn("pricing", "hard", "Un nouveau concurrent vend en dessous du coût pour gagner des clients dans votre zone. Vous ne pouvez pas suivre ce prix sans perdre de l'argent.", "Quelle est la meilleure stratégie ?", ["Suivre le prix et perdre de l'argent jusqu'à ce que le concurrent parte", "Garder un prix juste, renforcer la valeur (service, fiabilité, crédit aux bons clients, livraison) et proposer une option de base si possible", "Répandre des rumeurs sur le concurrent", "Fermer l'entreprise"], 1, "Vendre sous le coût ne peut pas durer ; rivalisez sur la valeur et proposez des options accessibles sans détruire votre marge."),
    // distribution
    ord("distribution", "medium", "Mettez cette chaîne de distribution dans l'ordre.", ["Importateur ou fabricant", "Grossiste", "Demi-grossiste", "Détaillant", "Consommateur"], "La marchandise va de la source aux niveaux de gros, puis aux détaillants et aux consommateurs."),
    mc("distribution", "medium", "Quel est le principal avantage de la distribution indirecte (par des partenaires) ?", ["Vous gardez toute la marge", "Une portée plus large grâce aux réseaux des partenaires", "Un contrôle total des prix", "Aucun besoin de soutien"], 1, "Les partenaires étendent la portée ; vous partagez la marge et une partie du contrôle."),
    mc("distribution", "medium", "Pourquoi faut-il penser à la marge de chaque niveau quand vous fixez votre prix aux distributeurs ?", ["Ce n'est pas nécessaire", "Pour que le prix final en rayon soit abordable et que chaque niveau gagne assez pour pousser votre produit", "Pour rendre le produit le plus cher possible", "Parce que la loi fixe chaque marge"], 1, "Si un niveau gagne trop peu, il ne pousse pas votre produit ; si le prix en rayon est trop élevé, les consommateurs n'achètent pas."),
    mc("distribution", "easy", "Que signifie premier entré, premier sorti (PEPS) pour le stock ?", ["Vendre d'abord le stock le plus récent", "Vendre d'abord le stock le plus ancien", "Ne jamais vendre le vieux stock", "N'acheter qu'une fois par an"], 1, "Vendre d'abord le stock le plus ancien réduit la péremption et les dégâts."),
    tf("distribution", "easy", "Les promesses de livraison doivent tenir compte de la saison des pluies et de l'état des routes.", true, "Promettez ce que vous pouvez tenir dans les conditions réelles."),
    scn("distribution", "medium", "Votre boutique de Yaoundé est en rupture de votre meilleur produit chaque mois parce que les livraisons depuis Douala prennent une semaine et que vous ne commandez que quand le rayon est vide.", "Que devez-vous faire ?", ["Commander deux fois plus à chaque fois sans réfléchir", "Calculer les ventes hebdomadaires et recommander quand le stock descend à environ une semaine de ventes plus un petit stock de sécurité", "Arrêter de vendre ce produit", "Augmenter le prix jusqu'à ce qu'il se vende moins"], 1, "Recommandez avant la rupture, selon les ventes et le délai de livraison."),
    scn("distribution", "hard", "Une marque de cosmétiques vend seulement dans sa propre boutique de Bonapriso. La demande grandit à Bafoussam, Bamenda et Kribi, mais la marque a peu de trésorerie.", "Quelle est la meilleure façon de grandir ?", ["Ouvrir trois boutiques en propre d'un coup avec un prêt", "Trouver un distributeur ou agent fiable par ville, à l'essai, avec formation, objectifs et prix clairs", "Envoyer les produits par la poste à quiconque en demande", "Attendre d'avoir plus de trésorerie"], 1, "Les partenaires étendent la portée avec peu de capital ; l'essai et les objectifs limitent le risque."),
    // partnerships
    ms("partnerships", "medium", "Que faut-il vérifier avant de choisir un distributeur ? Choisissez toutes les bonnes réponses.", ["Sa portée et les clients qu'il sert", "Sa capacité : stockage, véhicules, personnel, trésorerie", "Sa réputation et son historique de paiement", "Sa couleur préférée"], [0, 1, 2], "Portée, capacité, réputation, adéquation et légalité comptent."),
    mc("partnerships", "medium", "Quand accorder l'exclusivité à un distributeur ?", ["Toujours, tout de suite", "Seulement avec des objectifs, idéalement après une période d'essai", "Jamais, en aucun cas", "Seulement s'il la demande deux fois"], 1, "L'exclusivité se mérite et se garde avec des objectifs."),
    ms("partnerships", "medium", "Qu'est-ce qui a sa place dans un accord de distribution écrit ? Choisissez toutes les bonnes réponses.", ["Le territoire et l'exclusivité", "Les prix, les objectifs et les conditions de paiement", "La façon dont l'accord prend fin", "Le code secret bancaire personnel du distributeur"], [0, 1, 2], "Territoire, prix, objectifs, paiement, soutien, durée et fin ; jamais de secrets comme un code."),
    mc("partnerships", "easy", "Comment un agent commercial est-il généralement payé ?", ["Un salaire fixe seulement", "Une commission sur les ventes qu'il réalise", "Seulement en produits gratuits", "Par le client"], 1, "Les agents travaillent en général à la commission définie par écrit."),
    tf("partnerships", "medium", "Un partenaire qui vend bien mais paie toujours en retard doit être géré avec vos règles de crédit.", true, "Le retard de paiement est un risque de crédit, quel que soit le volume des ventes."),
    scn("partnerships", "medium", "Des détaillants signalent des copies contrefaites de votre produit sur des marchés de Douala.", "Quelle est la meilleure première réponse ?", ["L'ignorer", "Dire aux partenaires et aux clients comment reconnaître les vrais produits, travailler avec les distributeurs pour remonter à la source, et envisager de meilleurs marquages sur l'emballage", "Baisser votre prix au niveau de la contrefaçon", "Arrêter de vendre à Douala"], 1, "Aidez les gens à reconnaître les vrais produits, remontez à la source et protégez votre marque."),
    scn("partnerships", "hard", "Un installateur de kits solaires et un magasin d'électronique de Bamenda envisagent un partenariat : le magasin vend les kits, l'installateur les installe.", "Qu'est-ce qui rend ce partenariat le plus susceptible de réussir ?", ["Une poignée de main et aucun détail", "Un accord écrit sur qui vend, qui installe, les prix, la commission ou le partage de marge, la garantie et le traitement des réclamations", "Le magasin double le prix", "Chacun garde ses clients secrets"], 1, "Des rôles, de l'argent et un service définis par écrit évitent les conflits entre partenaires."),
    scnMs("partnerships", "medium", "Vous voulez que les vendeurs de votre distributeur poussent davantage votre produit.", "Quelles actions aident ? Choisissez toutes les bonnes réponses.", ["Former leurs vendeurs sur le produit", "Donner des échantillons et du matériel de point de vente", "Livrer à temps et répondre vite", "Payer leurs vendeurs en secret sans que le distributeur le sache"], [0, 1, 2], "Soutenez les partenaires ouvertement ; les paiements secrets au personnel d'un partenaire sont contraires à l'éthique."),
  ],
};
