import { check, forLanguage, mc, ms, num, ord, text, tip } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("fr");

export default {
  order: 7,
  id: "sales-bd-teams-strategy",
  title: "Équipes commerciales, prévisions et stratégie de développement",
  summary: "Cours 7 sur 7 du programme Zebron Vente et Développement commercial. Diriger une équipe commerciale avec des objectifs et une rémunération justes, prévoir les ventes pour le stock et la trésorerie, choisir où grandir et entrer dans de nouvelles régions et marchés de la CEMAC, légalement et éthiquement.",
  description:
    "Le dernier cours passe de la vente à la construction d'une organisation commerciale et d'une stratégie de croissance. Il traite du recrutement, de la formation et de la rémunération des vendeurs, de la fixation des objectifs et de l'accompagnement, des prévisions à partir du pipeline et des saisons, de leur usage pour planifier le stock et la trésorerie, du choix des axes de croissance, et de l'entrée pas à pas dans une nouvelle région du Cameroun ou un pays de la CEMAC, avec intégrité à chaque niveau.\n\nChaque module se termine par un exercice sur un problème réel. Les entreprises et les personnes des exemples sont fictives.",
  level: "advanced",
  cover: "sunrise",
  outcomes: [
    "Recruter, former et rémunérer une équipe commerciale avec des commissions et des secteurs justes",
    "Fixer des objectifs SMART, suivre les indicateurs clés et accompagner les vendeurs",
    "Prévoir les ventes à partir du pipeline et des saisons, et planifier stock et trésorerie",
    "Choisir les axes de croissance : plus de clients, nouveaux produits, nouveaux marchés",
    "Planifier l'entrée dans une nouvelle région ou un marché de la CEMAC avec un test avant de passer à l'échelle",
  ],
  skills: ["Management commercial", "Objectifs et indicateurs", "Prévisions de ventes", "Stratégie de développement", "Entrée sur un marché"],
  quiz: {
    name: "Vente et DC 7 : équipes, prévisions et stratégie",
    slug: "sales-bd-teams-strategy",
    description: "Équipes commerciales, objectifs, commissions, prévisions, stratégie de croissance et entrée sur les marchés au Cameroun et dans la CEMAC.",
    tags: ["management commercial", "prévisions", "développement commercial", "entrée sur un marché", "CEMAC", "Cameroun"],
  },
  topics: [
    { key: "teams", name: "Équipes et objectifs", description: "Recrutement, formation, rémunération et commissions, secteurs, objectifs, indicateurs et accompagnement." },
    { key: "forecasting", name: "Prévisions", description: "Pipeline pondéré, saisonnalité, planification du stock et de la trésorerie." },
    { key: "strategy", name: "Stratégie et entrée sur un marché", description: "Axes de croissance, priorités, nouvelles régions, CEMAC, OHADA et intégrité." },
  ],
  modules: [
    {
      id: "teams-targets",
      title: "Équipes commerciales et objectifs",
      lessons: [
        {
          id: "building-sales-team",
          title: "Constituer et rémunérer une équipe commerciale",
          minutes: 8,
          blocks: [
            text(`
              ## Recruter

              Cherchez l'honnêteté, la fiabilité, la curiosité, l'énergie et la capacité d'écoute, plus que les « beaux parleurs ». Testez par un jeu de rôle : donnez une vraie objection et observez la réponse. Vérifiez les références. Parler les langues des clients (français, anglais, pidgin, une langue locale) est un vrai atout.

              ## Former

              Un nouveau vendeur doit connaître les produits, les prix et les conditions, les clients et la méthode (comment faire un devis, prendre une commande, vérifier un paiement mobile money, enregistrer une vente). Accompagnez-le en visite les premières semaines, puis laissez-le mener pendant que vous observez.

              ## Rémunérer

              Structures courantes : **salaire fixe**, **commission** (une part des ventes ou de la marge) ou **les deux**. Une part fixe donne de la sécurité ; une part variable récompense les résultats. Bonnes pratiques :

              - Payez la commission sur **la marge ou les ventes encaissées**, pas seulement sur les commandes : sinon les vendeurs poussent les remises et le crédit aux mauvais payeurs.
              - Gardez des règles simples et écrites ; payez à temps.
              - Respectez le droit du travail et les obligations de sécurité sociale pour les salariés ; faites-vous conseiller en cas de doute.

              ## Les secteurs

              Répartissez les clients par zone ou par type (boutiques, entreprises, organismes publics) pour que chaque vendeur connaisse ses clients et ne se batte pas avec ses collègues pour les mêmes.
            `),
            tip("Si la commission est payée sur les commandes, les vendeurs vendent. Si elle est payée sur l'argent encaissé, les vendeurs vendent et encaissent."),
            scenarioCheck("Vos trois vendeurs de Douala touchent une commission sur chaque commande. Les ventes augmentent, mais les factures impayées ont doublé et beaucoup de commandes comportent de grosses remises.", "Quel est le meilleur changement ?", ["Augmenter le taux de commission", "Payer la commission sur la marge des factures encaissées, avec des limites de remise claires", "Supprimer toute commission", "Licencier les vendeurs"], 1, "Lier la commission à la marge et à l'argent encaissé aligne les vendeurs sur la rentabilité et le paiement."),
          ],
        },
        {
          id: "targets-kpis-coaching",
          title: "Objectifs, indicateurs et accompagnement",
          minutes: 8,
          blocks: [
            text(`
              ## Des objectifs SMART

              Les objectifs doivent être **Spécifiques, Mesurables, Atteignables, Réalistes (pertinents) et Temporellement définis** : « Gagner 8 nouveaux snack-bars à Makepe et Logpom d'ici le 31 mars, chacun commandant au moins 10 casiers par semaine » plutôt que « vendre plus ». Construisez les objectifs à partir du pipeline et des taux de conversion (cours 2), pas à partir de souhaits.

              ## Indicateurs clés

              - **Activité :** visites, appels, devis envoyés.
              - **Pipeline :** valeur et nombre d'opportunités par étape.
              - **Résultats :** ventes, marge, nouveaux clients, panier moyen.
              - **Trésorerie :** montant encaissé, délais de paiement, montants en retard.
              - **Clients :** taux de réachat, réclamations.

              Revoyez quelques indicateurs chaque semaine avec chaque vendeur, pas cinquante.

              ## Accompagner

              Allez en visite, observez, puis demandez : « Qu'est-ce qui a bien marché ? Que feriez-vous autrement ? » Félicitez un comportement précis, corrigez une chose à la fois et convenez d'une action. Reconnaissez les bons résultats en public et traitez les problèmes en privé.

              ## L'intégrité dans l'équipe

              Dites clairement, par écrit, que les pots-de-vin, les fausses promesses, les fausses commandes et les remises cachées sont interdits, et appliquez la règle à tous, y compris aux meilleurs vendeurs.
            `),
            tip("Un objectif auquel personne ne croit démotive. Construisez-le avec le vendeur, à partir de son pipeline."),
            check("Quel objectif est SMART ?", ["« Vendre plus cette année »", "« Gagner 8 nouveaux restaurants clients à Bastos d'ici le 31 mars, chacun commandant chaque semaine »", "« Être le meilleur vendeur »", "« Faire beaucoup de visites »"], 1, "Il est spécifique, mesurable, daté et pertinent."),
            scenarioCheck("Votre meilleur vendeur atteint 150 % de son objectif, mais vous découvrez qu'il a promis aux clients des délais de livraison que l'entreprise ne peut pas tenir et a accordé des remises non autorisées.", "Que devez-vous faire ?", ["L'ignorer : les résultats sont excellents", "Reconnaître les résultats mais traiter le comportement en privé et fermement, corriger les promesses auprès des clients, et appliquer les mêmes règles qu'à tous", "Le licencier publiquement", "Augmenter son objectif"], 1, "Les règles s'appliquent à tous ; réglez les problèmes des clients et accompagnez le comportement."),
            exercise({
              title: "Fixer des objectifs auxquels mon équipe croit",
              situation: "Vos vendeurs n'atteignent pas leurs objectifs et les trouvent irréalistes, et vous ne savez pas bien ce qu'ils font chaque jour.",
              diagnose: ["Pour chaque vendeur, listez l'activité, le pipeline, les ventes, la marge et l'argent encaissé du dernier trimestre.", "Calculez leurs taux de conversion."],
              plan: ["Construisez les objectifs du prochain trimestre à partir de leur pipeline et de leurs taux, avec chaque vendeur.", "Choisissez cinq indicateurs hebdomadaires et une règle de commission liée à la marge et à l'encaissement."],
              act: ["Tenez une revue hebdomadaire de 20 minutes avec chaque vendeur et une visite d'accompagnement par mois."],
              measure: ["Suivez chaque mois les objectifs atteints, la marge et les montants en retard par vendeur."],
            }),
          ],
        },
      ],
    },
    {
      id: "forecasting",
      title: "Les prévisions",
      lessons: [
        {
          id: "forecasting-sales",
          title: "Prévoir les ventes",
          minutes: 8,
          blocks: [
            text(`
              ## Le pipeline pondéré

              Donnez à chaque étape du pipeline une **probabilité** fondée sur votre historique, par exemple : qualifié 10 %, besoins compris 25 %, devis envoyé 40 %, négociation 70 %. Multipliez la valeur de chaque opportunité par sa probabilité et additionnez.

              | Opportunité | Valeur (FCFA) | Étape | Probabilité | Pondéré (FCFA) |
              | --- | --- | --- | --- | --- |
              | Linge d'hôtel, Kribi | 2 000 000 | Négociation | 70 % | 1 400 000 |
              | Bancs scolaires, Ebolowa | 3 000 000 | Devis envoyé | 40 % | 1 200 000 |
              | Gants pour clinique, Douala | 1 000 000 | Qualifié | 10 % | 100 000 |
              | **Total** | | | | **2 700 000** |

              ## Saisons et historique

              Combinez le pipeline avec les mêmes mois de l'année dernière et les saisons connues : la rentrée, les fêtes de fin d'année, les récoltes, la saison des pluies (qui ralentit le transport et certaines activités), le ramadan et d'autres périodes religieuses, les cycles budgétaires des entreprises et des organismes publics.

              ## Soyez honnête

              Une prévision n'est ni un objectif ni un souhait. Des prévisions trop optimistes mènent à trop de stock et à des problèmes de trésorerie ; des prévisions trop prudentes mènent aux ruptures. Comparez chaque mois la prévision à ce qui s'est vraiment passé et ajustez vos probabilités.
            `),
            tip("Demandez « que doit-il se passer pour que cette affaire se conclue, et quand ? » avant de lui donner une forte probabilité."),
            check("Une opportunité de 5 000 000 FCFA est à une étape de probabilité 40 %. Quelle est sa valeur pondérée ?", ["500 000 FCFA", "2 000 000 FCFA", "4 000 000 FCFA", "5 000 000 FCFA"], 1, "5 000 000 × 0,40 = 2 000 000 FCFA."),
          ],
        },
        {
          id: "forecasts-stock-cash",
          title: "Utiliser les prévisions pour le stock et la trésorerie",
          minutes: 8,
          blocks: [
            text(`
              ## Le stock

              À partir de la prévision, décidez quoi acheter et quand, en tenant compte des délais (les importations par le port de Douala peuvent prendre des semaines ; les fournisseurs locaux quelques jours). Achetez plus avant les saisons fortes, moins avant les creuses, et gardez un stock de sécurité pour les meilleures ventes.

              ## La trésorerie

              Les ventes à crédit rentrent plus tard qu'elles ne se font. Un plan de trésorerie mensuel simple montre les entrées (ventes au comptant, mobile money, factures arrivant à échéance) et les sorties (fournisseurs, salaires, loyer, transport, impôts). Il vous avertit tôt quand une entreprise en croissance va manquer de trésorerie, une cause fréquente d'échec d'entreprises pourtant rentables.

              ## Des scénarios

              Préparez trois versions : **attendue**, **basse** (une grosse affaire perdue, une saison lente) et **haute**. Décidez à l'avance ce que vous ferez dans le cas bas : retarder un achat, encaisser plus vite, réduire les coûts, utiliser une ligne de crédit.
            `),
            tip("Regardez la trésorerie chaque semaine. Le bénéfice est une opinion ; la trésorerie est un fait."),
            scenarioCheck("Un grossiste en fournitures scolaires de Yaoundé prévoit de fortes ventes pour la rentrée. La plupart des écoles clientes paient 30 à 60 jours après la livraison, et le stock importé doit être commandé deux mois à l'avance.", "Que doit-il planifier en premier ?", ["Commander le plus possible et espérer", "Un plan de trésorerie pour les mois qui précèdent les paiements, puis dimensionner la commande d'importation selon la prévision et la trésorerie ou le financement disponibles", "Arrêter de faire crédit aux écoles", "Attendre la rentrée pour commander"], 1, "Le stock se commande à l'avance et se paie avant que les clients ne paient ; dimensionnez la commande selon la trésorerie et le financement."),
            exercise({
              title: "Prévoir le prochain trimestre",
              situation: "Vous êtes souvent en rupture pendant les mois chargés, en surstock pendant les mois creux, et la trésorerie est une surprise chaque mois.",
              diagnose: ["Listez vos opportunités ouvertes avec leur valeur et leur étape ; notez les ventes de l'an dernier pour les mêmes mois.", "Notez les saisons et événements qui influencent vos ventes."],
              plan: ["Calculez une prévision pondérée pour chaque mois, puis les versions basse et haute.", "Construisez à partir d'elle un plan de trésorerie mensuel et décidez des achats."],
              act: ["Utilisez la prévision pour passer les commandes et planifier les encaissements du trimestre."],
              measure: ["Chaque mois, comparez la prévision aux ventes et à la trésorerie réelles ; ajustez les probabilités."],
            }),
          ],
        },
      ],
    },
    {
      id: "strategy-market-entry",
      title: "Stratégie et entrée sur un marché",
      lessons: [
        {
          id: "bd-strategy",
          title: "Choisir où grandir",
          minutes: 8,
          blocks: [
            text(`
              ## Quatre axes de croissance

              | | Produits actuels | Nouveaux produits |
              | --- | --- | --- |
              | **Clients et marchés actuels** | Leur vendre plus (plus souvent, plus d'articles, meilleur service) | Développer de nouveaux produits pour eux |
              | **Nouveaux clients et marchés** | Porter les produits actuels vers de nouveaux clients, régions ou pays | Nouveaux produits pour nouveaux marchés (risque le plus élevé) |

              Commencez là où le risque est le plus faible et où vous avez des forces : en général vendre plus aux clients actuels, puis les produits actuels à de nouveaux clients ou régions.

              ## Choisir avec des faits

              Pour chaque option, estimez : la taille de l'opportunité en FCFA, la difficulté (concurrence, logistique, réglementation, langue), le coût, le délai avant rentabilité, et si vous avez les personnes et la trésorerie. Notez les options et choisissez-en une ou deux, pas dix.

              ## Les actions de développement commercial

              Partenariats avec des distributeurs ou des activités complémentaires, nouveaux canaux (en ligne, agents), nouveaux groupes de clients (entreprises, organismes publics, diaspora), marchés publics, associations et coopératives. Chacune a besoin d'un responsable, d'un budget, d'un calendrier et d'indicateurs.
            `),
            tip("Écrivez votre stratégie sur une page : où vous grandirez, comment, avec quel budget, et comment vous saurez que ça marche."),
            scenarioCheck("Une entreprise de Bafoussam fabrique de bonnes épices vendues seulement dans la région de l'Ouest. Elle a un petit budget et deux vendeurs.", "Quel axe de croissance doit-elle essayer d'abord ?", ["Développer une gamme de cosmétiques pour l'export", "Porter ses épices actuelles vers de nouveaux clients à Douala et Yaoundé par un grossiste dans chaque ville, à l'essai", "Ouvrir des boutiques dans les dix régions en même temps", "Changer tous ses produits"], 1, "Les produits actuels vers des marchés proches par des partenaires présentent moins de risque et conviennent au budget et à l'équipe."),
          ],
        },
        {
          id: "market-entry-cemac",
          title: "Entrer dans une nouvelle région ou un marché de la CEMAC",
          minutes: 9,
          blocks: [
            text(`
              ## Pas à pas

              1. **Étudier :** clients, concurrents, prix, canaux, logistique, langues et règles. Visitez, appelez, parlez aux commerçants et aux partenaires possibles.
              2. **Tester :** un essai petit et peu coûteux, par exemple un distributeur, une ville, trois mois, des indicateurs clairs.
              3. **Apprendre et ajuster :** produit, emballage, prix, conditions, partenaire.
              4. **Passer à l'échelle :** investir davantage seulement quand le test fonctionne.

              ## CEMAC et OHADA

              Le Cameroun fait partie de la **CEMAC** (Communauté Économique et Monétaire de l'Afrique Centrale) avec la Centrafrique, le Congo, le Gabon, la Guinée équatoriale et le Tchad. Les marchés voisins de la CEMAC sont des étapes naturelles pour les entreprises camerounaises, surtout depuis Douala, grand port de la sous-région. Chaque pays garde ses propres règles (immatriculation, impôts, normes des produits, formalités d'import et d'export) : vérifiez-les auprès de sources officielles et d'un partenaire ou conseiller local avant de vendre.

              L'**OHADA** (17 États membres, dont le Cameroun et les autres pays de la CEMAC) fournit un droit des affaires commun par des Actes uniformes, comme le droit commercial général et le recouvrement simplifié des créances, ce qui rend contrats et sociétés plus familiers d'un pays à l'autre.

              ## L'intégrité au-delà des frontières

              Le commerce transfrontalier apporte des risques de plus : paiements informels aux postes de contrôle et aux frontières, pression pour sous-déclarer les marchandises, partenaires qui prennent des raccourcis. Utilisez les voies et documents officiels, refusez et notez les demandes de pots-de-vin, choisissez des partenaires à la réputation propre, et prévoyez le coût et le temps des formalités légales. Une entreprise bâtie sur la corruption peut être perdue du jour au lendemain.
            `),
            tip("Avant d'entrer sur un marché, écrivez les trois choses qui vous feraient arrêter le test, et vérifiez-les chaque mois."),
            check("Quels pays sont, avec le Cameroun, membres de la CEMAC ?", ["Nigeria, Ghana, Sénégal, Côte d'Ivoire et Mali", "Centrafrique, Tchad, Congo, Guinée équatoriale et Gabon", "Kenya, Ouganda, Tanzanie, Rwanda et Burundi", "Maroc, Algérie, Tunisie, Libye et Égypte"], 1, "Les six membres de la CEMAC sont le Cameroun, la Centrafrique, le Tchad, le Congo, la Guinée équatoriale et le Gabon."),
            scenarioCheck("Une entreprise de cosmétiques de Douala veut vendre au Gabon. Un commerçant de Libreville propose d'acheter tout de suite un conteneur entier si l'entreprise facture la moitié de la valeur réelle pour réduire les droits d'importation.", "Quelle est la meilleure réponse ?", ["Accepter : c'est une grosse première commande", "Refuser la sous-facturation, proposer une première commande plus petite avec des documents corrects, et vérifier les règles d'importation du Gabon auprès de sources officielles et d'un conseiller", "Accepter mais facturer 75 % de la valeur", "Renoncer au Gabon"], 1, "Sous-déclarer est une fraude ; commencez par un test légal et plus petit, et vérifiez les règles."),
            exercise({
              title: "Planifier un test de marché",
              situation: "Votre entreprise marche bien dans sa ville et vous voulez grandir vers une nouvelle région du Cameroun ou un pays de la CEMAC.",
              diagnose: ["Étudiez le marché cible : clients, concurrents, prix en rayon, canaux, transport, langues et règles (sources officielles).", "Listez vos forces et les principaux risques."],
              plan: ["Écrivez un plan de test d'une page : où, quel partenaire, quels produits, prix, budget en FCFA, indicateurs à 3 mois et critères d'arrêt."],
              act: ["Menez le test avec un partenaire et visitez le marché au moins une fois."],
              measure: ["Chaque mois, suivez les ventes, la marge après transport, les paiements et les retours par rapport à vos indicateurs ; décidez d'arrêter, d'ajuster ou d'accélérer."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // teams
    mc("teams", "medium", "Pourquoi vaut-il mieux payer la commission sur la marge ou les ventes encaissées que seulement sur les commandes ?", ["C'est plus simple à calculer", "Cela empêche les vendeurs de pousser de grosses remises et du crédit à des clients qui ne paient pas", "Les vendeurs le préfèrent", "La loi l'exige"], 1, "La commission sur la marge et l'encaissement aligne les vendeurs sur la rentabilité et le recouvrement."),
    ms("teams", "medium", "Quelles qualités comptent le plus pour recruter un vendeur ? Choisissez toutes les bonnes réponses.", ["L'honnêteté et la fiabilité", "La capacité d'écoute", "Parler les langues des clients", "Parler le plus fort"], [0, 1, 2], "Honnêteté, écoute, fiabilité et langues comptent plus que parler beaucoup."),
    mc("teams", "easy", "Que signifie le T de SMART ?", ["Tenace", "Temporellement défini (daté)", "Total", "Tactique"], 1, "Spécifique, Mesurable, Atteignable, Réaliste, Temporellement défini."),
    mc("teams", "medium", "Quelle est la meilleure façon d'accompagner un vendeur après une visite ?", ["Tout critiquer devant le client", "Lui demander ce qui a bien marché et ce qu'il ferait autrement, puis convenir d'une action", "Ne rien dire", "Reprendre tous ses clients"], 1, "Des questions, un retour précis et une action à la fois."),
    tf("teams", "easy", "Les règles contre les pots-de-vin et les fausses promesses doivent aussi s'appliquer aux meilleurs vendeurs.", true, "Les règles d'intégrité s'appliquent à tous."),
    scn("teams", "medium", "Deux de vos vendeurs se disputent parce qu'ils visitent tous les deux les mêmes supermarchés de Yaoundé et réclament chacun les ventes.", "Quelle est la meilleure solution ?", ["Les laisser se concurrencer", "Définir par écrit des secteurs ou des listes de clients pour que chaque client ait un seul vendeur responsable", "Payer les deux commissions sur chaque vente", "Licencier un vendeur"], 1, "Des secteurs clairs évitent les conflits et le travail en double."),
    scn("teams", "hard", "Vous prévoyez de recruter vos deux premiers vendeurs à Douala avec un budget mensuel de 400 000 FCFA pour leur rémunération.", "Quel plan de rémunération est le meilleur ?", ["Commission seulement, sur les commandes", "Un salaire fixe modeste plus une commission sur la marge des ventes encaissées, dans des règles écrites conformes au droit du travail", "Un salaire fixe élevé sans objectifs", "Les payer en produits"], 1, "Une part fixe pour la sécurité, une part variable sur les ventes rentables et payées, et le respect de la loi."),
    // forecasting
    num("forecasting", "medium", "Une opportunité vaut 3 000 000 FCFA à une étape de probabilité 70 %. Quelle est sa valeur pondérée en FCFA ?", 2100000, 0, "3 000 000 × 0,70 = 2 100 000 FCFA."),
    num("forecasting", "hard", "Deux opportunités : 4 000 000 FCFA à 25 % et 2 000 000 FCFA à 50 %. Quel est le total du pipeline pondéré en FCFA ?", 2000000, 0, "4 000 000 × 0,25 + 2 000 000 × 0,50 = 1 000 000 + 1 000 000 = 2 000 000 FCFA."),
    mc("forecasting", "medium", "Quelle est la différence entre une prévision et un objectif ?", ["Aucune", "Une prévision est votre estimation honnête de ce qui va se passer ; un objectif est ce que vous visez", "Un objectif est toujours plus bas", "Une prévision est fixée par les clients"], 1, "Les confondre mène à de mauvaises décisions de stock et de trésorerie."),
    ms("forecasting", "medium", "Qu'est-ce qui peut créer des saisons de ventes au Cameroun ? Choisissez toutes les bonnes réponses.", ["La rentrée", "La saison des pluies", "Les fêtes de fin d'année", "La couleur de votre logo"], [0, 1, 2], "L'école, la météo, les fêtes, les récoltes, les périodes religieuses et les cycles budgétaires créent des saisons."),
    tf("forecasting", "medium", "Une entreprise rentable peut quand même échouer si elle manque de trésorerie.", true, "Les ventes à crédit et le stock immobilisent la trésorerie ; planifiez-la."),
    scn("forecasting", "medium", "Depuis six mois, vos prévisions dépassent de 40 % les ventes réelles, et votre entrepôt est plein de stock qui tourne lentement.", "Que devez-vous faire ?", ["Continuer à prévoir de la même façon", "Comparer prévisions et résultats réels par étape, baisser les probabilités pour qu'elles correspondent à votre historique, et réduire les commandes jusqu'à ce que le stock redevienne normal", "Arrêter de faire des prévisions", "Augmenter les prix"], 1, "Calibrez les probabilités sur les résultats réels et ajustez les achats."),
    // strategy
    mc("strategy", "medium", "Quel axe de croissance présente en général le risque le plus élevé ?", ["Vendre plus aux clients actuels", "Les produits actuels vers de nouveaux clients", "De nouveaux produits pour les clients actuels", "De nouveaux produits pour de nouveaux marchés"], 3, "Le produit et le marché sont tous deux inconnus."),
    mc("strategy", "easy", "Que faut-il faire avant de passer à l'échelle sur un nouveau marché ?", ["Un gros investissement", "Un petit test avec des indicateurs clairs", "Recruter 20 personnes", "Une campagne publicitaire nationale"], 1, "Étudier, tester, apprendre, puis passer à l'échelle."),
    ms("strategy", "medium", "Lesquels sont membres de la CEMAC ? Choisissez toutes les bonnes réponses.", ["Le Cameroun", "Le Gabon", "Le Tchad", "Le Nigeria"], [0, 1, 2], "CEMAC : Cameroun, Centrafrique, Tchad, Congo, Guinée équatoriale, Gabon. Le Nigeria n'en est pas membre."),
    mc("strategy", "medium", "Qu'est-ce que l'OHADA ?", ["Une banque camerounaise", "Une organisation de 17 États avec un droit des affaires commun (Actes uniformes)", "Un service de mobile money", "Un bureau de douane"], 1, "L'OHADA harmonise le droit des affaires par des Actes uniformes dans ses 17 États membres."),
    tf("strategy", "easy", "Sous-facturer des marchandises pour réduire les droits d'importation est une façon acceptable de gagner une première commande à l'export.", false, "C'est une fraude douanière qui met l'entreprise en danger."),
    ord("strategy", "medium", "Mettez les étapes d'entrée sur un marché dans l'ordre.", ["Étudier le marché", "Mener un petit test", "Apprendre et ajuster", "Passer à l'échelle"], "Étudier, tester, ajuster, puis passer à l'échelle."),
    scn("strategy", "hard", "Vous avez le budget pour un seul projet de croissance : (A) une nouvelle gamme de produits pour vos clients actuels, estimée à 6 000 000 FCFA par an, ou (B) vos produits actuels dans une nouvelle région par un distributeur, estimés à 8 000 000 FCFA par an. B demande moins d'investissement et votre équipe connaît bien les produits.", "Lequel choisir, et pourquoi ?", ["A, parce que les nouveaux produits sont toujours meilleurs", "B, parce qu'il a le rendement estimé le plus élevé, demande moins d'investissement et utilise des produits que l'équipe connaît", "Aucun", "Les deux à la fois avec le même budget"], 1, "B l'emporte sur le rendement, le coût et les capacités ; faites ensuite le point après un test."),
    scn("strategy", "medium", "À un poste de contrôle sur la route du Tchad, un agent demande à votre chauffeur un paiement informel pour laisser passer le camion, alors que tous les documents sont en règle.", "Quelle politique d'entreprise doit s'appliquer ?", ["Payer et l'ajouter au prix", "Le chauffeur refuse poliment, garde les documents et justificatifs prêts, note les détails et signale par les voies officielles ; l'entreprise le soutient", "Payer le double pour aller plus vite la prochaine fois", "Arrêter pour toujours les livraisons au Tchad"], 1, "Refuser, noter et signaler ; l'entreprise doit soutenir le personnel qui refuse les pots-de-vin."),
    scnMs("strategy", "hard", "Vous écrivez une stratégie d'une page pour l'année à venir.", "Que doit-elle contenir ? Choisissez toutes les bonnes réponses.", ["Où vous grandirez et comment", "Le budget en FCFA et le responsable de chaque action", "Des indicateurs pour savoir si ça marche", "La liste de toutes les idées possibles, sans priorités"], [0, 1, 2], "Une stratégie, ce sont des choix avec des responsables, des budgets et des indicateurs."),
  ],
};
