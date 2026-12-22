import { check, mc, ms, num, ord, text, tf, tip } from "../../lib/program-helpers.mjs";
import { balance } from "../balance.mjs";

export default balance({
  order: 9,
  id: "marketing-plans-budgets-roi",
  title: "Stratégie marketing, plans, budgets et retour sur investissement",
  summary: "Cours 9 sur 9 du Programme Zebron Marketing et Marketing digital. Bâtir une stratégie et un plan marketing avec SWOT, objectifs SMART et indicateurs, fixer un budget en FCFA, mesurer le ROI, le CAC et la CLV, et faire un marketing responsable selon les règles camerounaises de protection du consommateur et des données.",
  description:
    "Le cours avancé rassemble tout. Il couvre l'analyse stratégique (PESTEL, SWOT, concurrents et stratégies de croissance), la rédaction d'un plan marketing avec des objectifs SMART, le choix d'indicateurs et d'un tableau de bord, la fixation et la répartition d'un budget en FCFA, le calcul du retour sur investissement (ROI), du coût d'acquisition client (CAC) et de la valeur vie client (CLV), et un marketing éthique et légal au Cameroun (protection du consommateur, données personnelles, publicité honnête). Il se termine par un cas complet fictif : la campagne de prospection d'un centre de formation à Douala et Yaoundé.\n\nLa leçon juridique est une introduction générale, pas un conseil juridique : vérifiez les textes en vigueur et les recommandations officielles, ou consultez un avocat, avant de vous y fier. Toutes les entreprises et tous les chiffres des exemples sont fictifs.",
  level: "advanced",
  cover: "navy",
  outcomes: [
    "Analyser le marché avec PESTEL et SWOT et choisir une stratégie de croissance",
    "Rédiger un plan marketing avec objectifs SMART, actions, calendrier et indicateurs",
    "Fixer et répartir un budget marketing en FCFA",
    "Calculer le ROI, le CAC, la CLV et le ratio CLV/CAC, et décider quoi garder",
    "Faire un marketing honnête et respecter les règles de protection du consommateur et des données personnelles au Cameroun",
  ],
  skills: ["Stratégie marketing", "Planification marketing", "Budget", "Analyse du ROI", "Indicateurs et tableaux de bord", "Éthique et conformité marketing"],
  quiz: {
    name: "Marketing : stratégie, plans, budgets et ROI",
    slug: "marketing-plans-budgets-roi",
    description: "Analyse stratégique, plans marketing, budgets, ROI, CAC, CLV, éthique et règles camerounaises.",
    tags: ["marketing", "plan marketing", "budget", "roi", "indicateurs", "swot", "protection des données", "cameroun"],
  },
  topics: [
    { key: "strategy", name: "Stratégie et planification", description: "PESTEL, SWOT, stratégies de croissance, objectifs SMART et plan marketing." },
    { key: "budget-roi", name: "Budgets et ROI", description: "Méthodes budgétaires, répartition, ROI, CAC, CLV et tableaux de bord." },
    { key: "ethics-law", name: "Éthique, droit et cas final", description: "Marketing honnête, protection du consommateur et des données, et un cas complet." },
  ],
  modules: [
    {
      id: "strategy",
      title: "La stratégie et le plan marketing",
      lessons: [
        {
          id: "analysis",
          title: "PESTEL, SWOT et stratégies de croissance",
          minutes: 9,
          blocks: [
            text(`
              ## PESTEL : la vue d'ensemble

              - **Politique** : priorités de l'État, sécurité régionale, marchés publics.
              - **Économique** : revenus, inflation, coût du carburant et du transport, le FCFA (arrimé à l'euro), crédit.
              - **Socioculturel** : population jeune, urbanisation, langues, religion, décisions familiales.
              - **Technologique** : smartphones, prix des données, mobile money, couverture réseau, coupures d'électricité.
              - **Environnemental** : saisons des pluies et routes, climat, règles sur les déchets et le plastique.
              - **Légal** : protection du consommateur, données personnelles, publicité, autorisations sectorielles, fiscalité.

              ## SWOT

              Les **forces** et **faiblesses** sont internes à l'entreprise (équipe, produit, argent, réputation). Les **opportunités** et **menaces** sont externes (tendances du marché, concurrents, règles). Utilisez le SWOT pour décider : s'appuyer sur les forces pour saisir les opportunités (F–O), corriger les faiblesses que les menaces exploiteraient (F–M).

              ## Stratégies de croissance (Ansoff)

              | | Produits existants | Nouveaux produits |
              | --- | --- | --- |
              | **Marchés existants** | Pénétration du marché (vendre plus aux segments actuels) | Développement de produits |
              | **Nouveaux marchés** | Développement de marché (nouvelle ville, nouveau segment, diaspora) | Diversification (risque le plus élevé) |
            `),
            tip("Un SWOT n'est utile que s'il se termine par des décisions. Écrivez trois actions en dessous."),
            check("Un centre de soutien scolaire de Douala ouvre le même programme à Yaoundé. Quelle stratégie d'Ansoff est-ce ?", ["Pénétration du marché", "Développement de marché", "Développement de produits", "Diversification"], 1, "Produit existant, nouveau marché : développement de marché."),
            check("Situation : votre centre de Douala est fort en enseignement et faible en présence en ligne ; un nouveau concurrent fait beaucoup de publicité sur TikTok. Quelle action SWOT est la meilleure ?", ["Ignorer TikTok", "Corriger la faiblesse que la menace exploite : créer une présence simple sur TikTok et WhatsApp qui montre vos résultats d'enseignement", "Baisser les prix de moitié", "Fermer le centre"], 1, "F–M : corrigez la faiblesse que la menace exploiterait, en vous appuyant sur votre force."),
          ],
        },
        {
          id: "marketing-plan",
          title: "Rédiger le plan marketing",
          minutes: 9,
          blocks: [
            text(`
              ## La structure

              1. **Résumé** (une page, écrit en dernier).
              2. **Analyse de la situation** : marché, clients, concurrents, PESTEL, SWOT.
              3. **Objectifs** : objectifs SMART.
              4. **Segments cibles et positionnement**.
              5. **Marketing mix et actions** : produit, prix, distribution, promotion (et personnel, processus, preuves physiques), canal par canal.
              6. **Plan d'action et calendrier** : qui fait quoi, quand.
              7. **Budget**.
              8. **Indicateurs et contrôles** : comment mesurer et quand faire le point.
              9. **Risques et plans de secours**.

              ## Des objectifs SMART

              **S**pécifiques, **M**esurables, **A**tteignables, **R**éalistes et pertinents, **T**emporellement définis.

              Faible : « Augmenter les ventes. » SMART : « Gagner 300 nouveaux apprenants payants à Douala et Yaoundé entre le 1er septembre et le 30 novembre, avec un coût moyen par apprenant inférieur à 5 000 FCFA. »

              ## Les indicateurs clés

              Choisissez quelques **indicateurs clés de performance** (KPI) liés à chaque objectif : prospects, taux de conversion, CPA, ventes, taux de réachat, NPS. Distinguez les **indicateurs avancés** (discussions ouvertes, visites faites ; ils annoncent les résultats) des **indicateurs de résultat** (chiffre d'affaires ; ils confirment les résultats). Faites le point chaque semaine pendant les campagnes et chaque mois en général.
            `),
            tip("Un plan est un document vivant : revoyez-le chaque mois et changez les actions qui ne marchent pas, pas les objectifs à la première difficulté."),
            check("Quel objectif est SMART ?", ["Être la meilleure marque du Cameroun", "Avoir plus d'abonnés bientôt", "Atteindre 500 commandes payées à Yaoundé d'ici le 31 mars avec un CPA inférieur à 2 000 FCFA", "Améliorer le marketing"], 2, "Il est précis, mesurable, daté et vérifiable."),
            check("Situation : l'objectif de votre plan est « grandir beaucoup sur les réseaux sociaux ». Le responsable le refuse. Quelle est la meilleure réécriture ?", ["« Devenir célèbre »", "« Obtenir 400 commandes payées via les réseaux sociaux à Douala d'ici le 31 mai, avec un CPA inférieur à 2 500 FCFA »", "« Publier tous les jours »", "« Grandir plus vite que les autres »"], 1, "SMART : spécifique, mesurable, atteignable, pertinent, daté."),
          ],
        },
      ],
    },
    {
      id: "budget-roi",
      title: "Budgets et ROI",
      lessons: [
        {
          id: "budgets",
          title: "Fixer et répartir le budget",
          minutes: 8,
          blocks: [
            text(`
              ## Les méthodes

              - **Pourcentage des ventes** : une part fixe du chiffre d'affaires attendu (simple ; mais réduit le marketing quand les ventes baissent).
              - **Alignement sur la concurrence** : dépenser comme les concurrents (ils peuvent se tromper).
              - **Selon les moyens** : ce qui reste (courant dans les petites entreprises ; imprévisible).
              - **Objectifs et tâches** : lister les tâches nécessaires pour atteindre chaque objectif, les chiffrer, les additionner. La méthode la plus logique.

              ## Répartir

              Répartissez le budget entre les canaux et dans le temps, et gardez une **réserve** (par exemple 10 à 15 %) à mettre sur ce qui marche. Un simple tableau : canal, action, mois, coût en FCFA, résultat attendu, coût par résultat.

              > **Exemple fictif.** Budget de 1 500 000 FCFA sur trois mois : publicités Facebook et Instagram 450 000 ; contenus et publicités TikTok 300 000 ; transport et matériel des chargés de prospection 350 000 ; prospectus et banderoles 150 000 ; SMS 75 000 ; réserve 175 000.

              ## Les coûts cachés

              Production de contenus (téléphone, données, éclairage), temps du personnel, transport, impression, frais des plateformes et des paiements, frais de change et bancaires sur les paiements publicitaires, lots et échantillons.
            `),
            tip("Toutes les deux semaines, déplacez de l'argent des canaux au coût par résultat le plus élevé vers ceux au coût le plus bas."),
            check("Quelle méthode budgétaire part des objectifs et des tâches nécessaires pour les atteindre ?", ["Pourcentage des ventes", "Alignement sur la concurrence", "Selon les moyens", "Objectifs et tâches"], 3, "La méthode objectifs et tâches chiffre le travail nécessaire pour chaque objectif."),
            check("Situation : vous avez 1 000 000 FCFA pour 3 mois et aucune donnée encore sur le canal qui marche. Quelle est la meilleure répartition ?", ["Tout sur un seul canal", "Répartir sur 3 ou 4 canaux, garder une réserve de 10 à 15 %, et déplacer l'argent vers le meilleur CAC toutes les deux semaines", "Tout dépenser la première semaine", "Tout garder en réserve"], 1, "Testez, mesurez, puis soutenez ce qui marche."),
          ],
        },
        {
          id: "roi-cac-clv",
          title: "ROI, CAC et CLV",
          minutes: 9,
          blocks: [
            text(`
              ## Le retour sur investissement

              **ROI marketing = (marge brute issue de la campagne − coût de la campagne) ÷ coût de la campagne × 100.**

              Utilisez la **marge brute** (chiffre d'affaires moins le coût des marchandises), pas le chiffre d'affaires, sinon vous surestimez les résultats.

              > **Exemple fictif.** Une campagne a coûté 200 000 FCFA et apporté 1 000 000 FCFA de ventes avec une marge brute de 40 %. Marge brute : 400 000 FCFA. ROI = (400 000 − 200 000) ÷ 200 000 × 100 = **100 %**.

              ## Le coût d'acquisition client

              **CAC = coût total du marketing et de la vente ÷ nouveaux clients gagnés.** 600 000 FCFA dépensés pour 150 nouveaux clients : CAC = 4 000 FCFA.

              ## La valeur vie client

              **CLV ≈ panier moyen × commandes par an × années de relation × marge brute.** Un client qui commande 5 000 FCFA deux fois par mois (24 fois par an) pendant 2 ans avec une marge de 30 % : 5 000 × 24 × 2 × 30 % = **72 000 FCFA**.

              ## Les mettre ensemble

              Comparez la **CLV au CAC**. Un ratio d'environ 3 pour 1 ou plus est un repère courant pour une activité saine ; en dessous de 1 pour 1, vous perdez de l'argent sur chaque client. Regardez aussi le **délai de récupération** : le temps qu'il faut pour que la marge d'un client couvre son CAC.

              ## L'attribution

              Les clients voient souvent plusieurs canaux avant d'acheter. Demandez « Comment avez-vous entendu parler de nous ? », utilisez des liens UTM et des codes, et comparez des périodes avec et sans campagne. Attention : le dernier clic ne raconte pas toute l'histoire.
            `),
            tip("Calculez toujours le ROI sur la marge, pas sur les ventes."),
            check("Dépense de 300 000 FCFA, 100 nouveaux clients. Quel est le CAC ?", ["300 FCFA", "3 000 FCFA", "30 000 FCFA", "3 000 000 FCFA"], 1, "CAC = 300 000 ÷ 100 = 3 000 FCFA."),
            check("Situation : canal A : CAC 2 000 FCFA, les clients achètent une fois (CLV 1 500 FCFA). Canal B : CAC 4 000 FCFA, les clients restent (CLV 16 000 FCFA). Quel est le meilleur investissement ?", ["A : il est moins cher", "B : le ratio CLV/CAC est de 4 pour 1, alors que A perd de l'argent", "Les deux se valent", "Aucun"], 1, "Comparez la valeur au coût, pas seulement le coût."),
          ],
        },
      ],
    },
    {
      id: "ethics-law",
      title: "Éthique, droit et cas final",
      lessons: [
        {
          id: "ethics-law-cameroon",
          title: "Marketing honnête, consommateurs et données personnelles au Cameroun",
          minutes: 9,
          blocks: [
            text(`
              ## Un marketing honnête

              Ne trompez pas sur le prix, la qualité, l'origine, les résultats ou la disponibilité ; ne cachez pas de frais ; n'inventez ni avis, ni rareté, ni « anciens » prix ; n'exploitez pas la peur ou le manque d'information des gens ; soyez prudent avec les promesses de santé, d'argent et d'éducation ; respectez les enfants et les personnes vulnérables. L'honnêteté est aussi rentable : la confiance est votre bien le plus précieux.

              ## La protection du consommateur

              Le Cameroun dispose d'une **loi-cadre sur la protection du consommateur, la loi n° 2011/012 du 6 mai 2011**. Elle fixe des principes généraux qui protègent les intérêts économiques, la santé et la sécurité des consommateurs, notamment l'information et un traitement équitable. Des règles sectorielles (alimentation, médicaments, télécoms, finance, publicité) s'y ajoutent. Vérifiez les textes applicables à votre secteur et les recommandations du ministère compétent (par exemple le ministère du Commerce) avant toute campagne aux affirmations fortes.

              ## Les données personnelles

              Le Cameroun a adopté la **loi n° 2024/017 du 23 décembre 2024 relative à la protection des données à caractère personnel**, qui crée une autorité de protection des données et a donné aux organisations une période de transition (dont la fin est annoncée pour juin 2026). Ses textes d'application et les recommandations de l'autorité sont peut-être encore en cours : vérifiez la position officielle actuelle. Bonnes pratiques conformes à l'esprit de la loi :

              - ne recueillir des données personnelles que pour un but clair, et seulement ce qui est nécessaire ;
              - obtenir un **accord clair** pour les messages marketing, et permettre facilement de refuser ou d'arrêter ;
              - dire aux gens qui vous êtes, pourquoi vous recueillez leurs données et combien de temps vous les gardez ;
              - protéger les données et limiter qui peut les voir ; ne jamais les vendre ou les partager sans base légale ;
              - répondre aux personnes qui demandent à voir, corriger ou supprimer leurs données.

              Cette leçon est une information générale, **pas un conseil juridique**. Pour une vraie entreprise, lisez les textes officiels ou consultez un juriste qualifié.

              ## Les autres règles

              Les politiques des plateformes (Meta, Google, TikTok, WhatsApp), les règles des télécoms pour les SMS en masse, et les lois d'autres pays quand vous ciblez la diaspora (par exemple le RGPD de l'Union européenne pour les publics en Europe) peuvent aussi s'appliquer.
            `),
            tip("Avant une campagne, demandez-vous : serais-je à l'aise si un client, un journaliste et un régulateur lisaient tous les messages que nous envoyons ?"),
            check("Quelle est une bonne pratique pour les données personnelles d'une liste marketing ?", ["Acheter des numéros à une autre entreprise", "Obtenir un accord clair, recueillir seulement le nécessaire, protéger les données et permettre de se désinscrire", "Ajouter tout votre répertoire à une liste de diffusion", "Garder les données pour toujours sans le dire à personne"], 1, "Accord, minimisation, sécurité et désinscription sont des principes de base."),
            check("Situation : un collègue propose la publicité « Emploi garanti après notre formation » pour augmenter les inscriptions, mais le centre ne peut pas garantir d'emploi. Quelle est la meilleure décision ?", ["L'utiliser : ça marche", "Refuser ; dire ce qui est vrai, par exemple « accompagnement dans la recherche d'emploi et entraînement aux entretiens »", "L'utiliser en petits caractères", "L'utiliser seulement en anglais"], 1, "Les affirmations trompeuses trahissent la confiance des consommateurs et les principes de leur protection."),
          ],
        },
        {
          id: "capstone",
          title: "Cas final : la campagne de prospection d'un centre de formation",
          minutes: 10,
          blocks: [
            text(`
              ## La situation (fictive)

              *Savana Skills*, un centre de formation de Douala, propose des formations de 3 mois aux compétences numériques (75 000 FCFA, payables en trois fois par MoMo ou Orange Money). Il veut ouvrir une antenne à Yaoundé et recruter deux chargés de prospection.

              **Objectif (SMART) :** 300 nouveaux apprenants payants (200 à Douala, 100 à Yaoundé) du 1er septembre au 30 novembre.

              **Segments :** jeunes sortant de l'école (18–25 ans) et leurs parents ; jeunes travailleurs qui veulent de nouvelles compétences ; petites entreprises qui forment leur personnel.

              **Positionnement :** « Des compétences numériques pratiques en 3 mois, enseignées en français et en anglais, avec un accompagnement dans la recherche d'emploi, dès 25 000 FCFA par mois. »
            `),
            text(`
              ## Le plan

              | Canal | Action | Budget (FCFA) |
              | --- | --- | --- |
              | TikTok et Instagram | Témoignages d'apprenants et courts conseils, petits tests publicitaires | 300 000 |
              | Facebook | Publicités clic vers WhatsApp pour les 18–35 ans à Douala et Yaoundé, groupes de parents | 400 000 |
              | Prospection | Visites dans les lycées, universités, églises et associations ; prospectus avec codes QR | 350 000 |
              | WhatsApp Business | Catalogue, réponses rapides, étiquettes, suivi en moins d'une heure | (temps du personnel) |
              | SMS | Rappels aux personnes qui ont manifesté leur intérêt (avec accord) | 50 000 |
              | Événements | Ateliers ouverts et gratuits de 2 heures dans chaque ville | 200 000 |
              | Réserve | | 200 000 |
              | **Total** | | **1 500 000** |

              ## Les chiffres

              Marge brute par apprenant après le formateur et le matériel : 40 % de 75 000 = 30 000 FCFA. CAC visé : 1 500 000 ÷ 300 = **5 000 FCFA**. Si les 300 s'inscrivent : marge brute 300 × 30 000 = 9 000 000 FCFA ; ROI = (9 000 000 − 1 500 000) ÷ 1 500 000 × 100 = **500 %**.

              ## Les contrôles

              Tableau de bord hebdomadaire : discussions, visites, participants aux ateliers ouverts, inscriptions, premiers versements payés, CAC par canal, et part des apprenants qui paient les trois versements. Après la 4e semaine, mettre la réserve sur le canal au CAC le plus bas. Données : un accord sur chaque formulaire ; contacts conservés dans un seul fichier protégé.
            `),
            tip("Dans votre propre plan, écrivez les hypothèses à côté de chaque chiffre pour pouvoir les vérifier quand les vrais résultats arrivent."),
            check("Dans le cas, le budget est de 1 500 000 FCFA pour 300 apprenants. Quel est le CAC visé ?", ["500 FCFA", "5 000 FCFA", "50 000 FCFA", "300 FCFA"], 1, "1 500 000 ÷ 300 = 5 000 FCFA."),
            check("Situation : à la 4e semaine du cas, la prospection amène des apprenants à 3 500 FCFA chacun et TikTok à 9 000 FCFA, mais les apprenants venus de TikTok paient plus souvent les trois versements. Quelle est la meilleure prochaine étape ?", ["Tout mettre aveuglément sur la prospection", "Comparer le coût par apprenant qui paie en totalité, puis mettre la réserve sur le meilleur canal", "Arrêter de mesurer", "Couper les deux"], 1, "Jugez sur le résultat qui compte : les apprenants qui paient tout."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("strategy", "easy", "Dans un SWOT, quels éléments sont internes à l'entreprise ?", ["Les opportunités et les menaces", "Les forces et les faiblesses", "Seulement les menaces", "Seulement les opportunités"], 1, "Les forces et faiblesses sont internes ; les opportunités et menaces sont externes."),
    mc("strategy", "medium", "La hausse du coût du carburant et du transport relève de quel facteur PESTEL ?", ["Politique", "Économique", "Socioculturel", "Légal"], 1, "Les coûts et les prix sont des facteurs économiques."),
    mc("strategy", "medium", "Quelle stratégie d'Ansoff comporte le plus de risque ?", ["La pénétration du marché", "Le développement de marché", "Le développement de produits", "La diversification"], 3, "De nouveaux produits sur de nouveaux marchés, c'est le plus risqué."),
    mc("strategy", "medium", "Vendre plus de votre produit existant à vos segments existants, c'est…", ["La pénétration du marché", "La diversification", "Le développement de marché", "Le développement de produits"], 0, "Produit existant, marché existant : pénétration."),
    ms("strategy", "medium", "Que signifie SMART ? Plusieurs réponses possibles.", ["Spécifique", "Mesurable", "Temporellement défini (daté)", "Coûteux"], [0, 1, 2], "SMART = Spécifique, Mesurable, Atteignable, Réaliste et pertinent, Temporellement défini."),
    mc("strategy", "medium", "Quelle partie d'un plan marketing est en général écrite en dernier ?", ["Le résumé", "Le SWOT", "Le budget", "Les indicateurs"], 0, "Le résumé synthétise un plan terminé."),
    mc("strategy", "hard", "Lequel est un indicateur avancé pour une campagne de vente ?", ["Le chiffre d'affaires du trimestre dernier", "Le nombre de discussions WhatsApp ouvertes cette semaine", "Le bénéfice annuel", "La part de marché de l'an dernier"], 1, "Les indicateurs avancés annoncent les résultats ; les discussions précèdent les ventes."),
    ord("strategy", "medium", "Remettez ces parties d'un plan marketing dans un ordre logique.", ["Analyse de la situation", "Objectifs", "Segments cibles et positionnement", "Marketing mix et actions", "Budget", "Indicateurs et contrôles"], "Analyser, fixer les objectifs, choisir les cibles, planifier les actions, budgéter, puis mesurer."),
    mc("budget-roi", "easy", "Quelle méthode budgétaire utilise l'argent qui reste ?", ["Objectifs et tâches", "Selon les moyens", "Alignement sur la concurrence", "Pourcentage des ventes"], 1, "La méthode selon les moyens dépense ce qui reste."),
    mc("budget-roi", "medium", "Pourquoi garder une réserve dans un budget marketing ?", ["Pour payer les primes du personnel", "Pour déplacer l'argent vers les actions qui marchent le mieux", "Parce que les plateformes l'exigent", "Pour éviter de dépenser"], 1, "Une réserve permet de soutenir ce qui marche."),
    num("budget-roi", "medium", "Une campagne a coûté 100 000 FCFA et produit 500 000 FCFA de ventes avec une marge brute de 30 %. Quel est le ROI en pourcentage ?", 50, 0.5, "Marge brute = 150 000 ; ROI = (150 000 − 100 000) ÷ 100 000 × 100 = 50 %."),
    num("budget-roi", "medium", "Le marketing et la vente ont coûté 800 000 FCFA et gagné 200 nouveaux clients. Quel est le CAC en FCFA ?", 4000, 0, "800 000 ÷ 200 = 4 000 FCFA."),
    num("budget-roi", "hard", "Panier moyen 10 000 FCFA, 12 commandes par an, 3 ans, marge brute 25 %. Quelle est la CLV en FCFA ?", 90000, 0, "10 000 × 12 × 3 × 25 % = 90 000 FCFA."),
    mc("budget-roi", "medium", "La CLV est de 30 000 FCFA et le CAC de 10 000 FCFA. Quel est le ratio CLV/CAC ?", ["1 pour 3", "3 pour 1", "1 pour 1", "30 pour 1"], 1, "30 000 ÷ 10 000 = 3, soit un ratio de 3 pour 1."),
    tf("budget-roi", "medium", "Le ROI doit être calculé sur le chiffre d'affaires plutôt que sur la marge brute.", false, "Le chiffre d'affaires surestime les résultats ; utilisez la marge brute."),
    mc("budget-roi", "hard", "La CLV est de 6 000 FCFA et le CAC de 9 000 FCFA. Qu'est-ce que cela signifie ?", ["Chaque nouveau client est très rentable", "L'entreprise perd de l'argent sur chaque nouveau client", "Le ratio est de 3 pour 1", "Le CAC ne compte pas"], 1, "Une CLV inférieure au CAC signifie que chaque client coûte plus qu'il ne rapporte."),
    mc("budget-roi", "medium", "Pourquoi l'attribution au dernier clic est-elle incomplète ?", ["Les clients voient souvent plusieurs canaux avant d'acheter", "Elle compte trop de clics", "Elle est illégale", "Elle ne marche que sur TikTok"], 0, "Les contacts précédents influencent aussi l'achat."),
    mc("ethics-law", "easy", "Quelle loi camerounaise est la loi-cadre sur la protection du consommateur ?", ["La loi n° 2011/012 du 6 mai 2011", "La loi n° 2024/017 du 23 décembre 2024", "L'Acte uniforme OHADA sur l'arbitrage", "Il n'y en a pas"], 0, "La loi n° 2011/012 du 6 mai 2011 est la loi-cadre sur la protection du consommateur."),
    mc("ethics-law", "easy", "De quoi traite la loi n° 2024/017 du 23 décembre 2024 ?", ["De la circulation routière", "De la protection des données à caractère personnel", "Des mines", "Du football"], 1, "C'est la loi camerounaise sur la protection des données personnelles."),
    ms("ethics-law", "medium", "Quelles sont de bonnes pratiques en matière de données personnelles pour le marketing ? Plusieurs réponses possibles.", ["Ne recueillir que les données nécessaires", "Obtenir un accord clair pour les messages marketing", "Permettre facilement de se désinscrire", "Vendre votre fichier clients pour gagner plus"], [0, 1, 2], "Vendre des fichiers sans base légale brise la confiance et l'esprit de la loi."),
    mc("ethics-law", "medium", "Quelle pratique publicitaire est trompeuse ?", ["Afficher le prix complet avec les frais", "Inventer des avis de clients", "Des conditions de paiement échelonné claires", "De vraies photos du produit"], 1, "Les faux avis trompent les consommateurs."),
    tf("ethics-law", "medium", "Cibler des publics en Europe peut faire entrer en jeu d'autres règles de protection des données, comme le RGPD de l'Union européenne.", true, "Les règles du pays du public peuvent aussi s'appliquer."),
    mc("ethics-law", "medium", "Dans le cas final, pourquoi le prix de la formation est-il présenté « dès 25 000 FCFA par mois » ?", ["Pour cacher le total", "Parce qu'il est payé en trois versements sur un total de 75 000 FCFA, ce qui le rend accessible à plus d'apprenants", "Parce que le prix change chaque jour", "C'est une erreur"], 1, "75 000 FCFA en trois versements font 25 000 FCFA par mois ; le total doit quand même être clairement indiqué."),
    num("ethics-law", "hard", "Dans le cas final, 300 apprenants apportent chacun 30 000 FCFA de marge brute et la campagne coûte 1 500 000 FCFA. Quel est le ROI en pourcentage ?", 500, 0.5, "Marge brute 9 000 000 ; ROI = (9 000 000 − 1 500 000) ÷ 1 500 000 × 100 = 500 %."),
    mc("ethics-law", "hard", "À la 4e semaine de la campagne du cas final, la prospection a un CAC de 3 500 FCFA et TikTok de 9 000 FCFA. Que doit faire l'équipe de la réserve ?", ["La mettre sur TikTok", "La déplacer vers la prospection, le canal au CAC le plus bas, en vérifiant la qualité", "Ne plus jamais rien dépenser", "La partager à parts égales sans regarder"], 1, "Soutenez le canal au coût par résultat le plus bas."),
    mc("strategy", "hard", "Situation : une boulangerie à succès de Douala hésite entre (a) une deuxième boutique à Yaoundé et (b) une activité d'application de mobile money. Laquelle est la moins risquée selon Ansoff, et pourquoi ?", ["(b) : nouveaux marchés et nouveaux produits sont plus sûrs", "(a) : le développement de marché utilise un produit existant, alors que (b) est une diversification", "Les deux se valent", "Aucune n'a de risque"], 1, "La diversification (nouveau produit, nouveau marché) est la plus risquée."),
    mc("budget-roi", "hard", "Situation : une campagne de 250 000 FCFA apporte 1 500 000 FCFA de ventes avec une marge brute de 20 %. Quel est le ROI ?", ["500 %", "20 %", "-50 %", "100 %"], 1, "Marge brute 300 000 FCFA ; (300 000 − 250 000) ÷ 250 000 = 20 %."),
    mc("budget-roi", "medium", "Situation : votre responsable juge une campagne uniquement sur le chiffre d'affaires : « Nous avons vendu 2 millions de FCFA ! » Que faut-il ajouter pour bien la juger ?", ["Rien", "La marge brute, le coût de la campagne, le ROI et le CAC", "Le nombre de mentions « J'aime »", "Les couleurs des publicités"], 1, "Le chiffre d'affaires seul surestime le succès."),
    mc("ethics-law", "hard", "Situation : un partenaire vous propose 3 000 numéros de téléphone « recueillis lors d'événements » pour une campagne SMS. Vous ne savez pas si les gens ont donné leur accord. Que faites-vous ?", ["Les utiliser", "Ne pas les utiliser ; construire votre propre liste avec un accord clair et une désinscription facile", "En utiliser la moitié", "Les utiliser en cachant votre nom"], 1, "Sans accord, la liste trahit la confiance et les principes de protection des données."),
    mc("ethics-law", "medium", "Situation : vous prévoyez une campagne e-mail vers des clients de la diaspora en France. Quelles règles devez-vous vérifier ?", ["Seulement les règles camerounaises", "Les règles camerounaises et le RGPD de l'Union européenne, plus les politiques de la plateforme d'e-mail", "Aucune", "Seulement les couleurs de la plateforme"], 1, "Les règles du lieu où se trouve le public peuvent aussi s'appliquer."),
  ],
});
