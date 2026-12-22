import { forLanguage, mc, ms, num, ord, text, tip, check } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("fr");

export default {
  order: 2,
  id: "sales-bd-prospecting-pipeline",
  title: "Prospection, génération de leads et pipeline commercial",
  summary: "Cours 2 sur 7 du programme Zebron Vente et Développement commercial. Trouver et qualifier des clients au Cameroun (marchés, réseaux, WhatsApp, visites), gérer un pipeline commercial et tenir un fichier clients simple.",
  description:
    "Pas de prospects, pas de ventes. Ce cours montre comment définir vos meilleurs clients, où les trouver au Cameroun (marchés comme Mboppi et Mokolo, associations, bureaux, écoles, en ligne), comment les aborder par visite, appel ou WhatsApp sans les déranger, comment qualifier les leads pour passer votre temps là où les ventes sont probables, et comment tenir un pipeline avec un cahier, un tableur ou un CRM.\n\nChaque module se termine par un exercice sur un problème réel. Les entreprises et les personnes des exemples sont fictives.",
  level: "beginner",
  cover: "sunrise",
  outcomes: [
    "Décrire un profil de client idéal et choisir les bonnes sources de leads",
    "Aborder les prospects par visite, téléphone et WhatsApp avec respect et une raison claire",
    "Qualifier les leads sur le besoin, l'argent, le pouvoir de décision et le calendrier",
    "Construire et revoir un pipeline commercial avec des taux de conversion",
    "Tenir des fiches clients simples et exactes et protéger les données des clients",
  ],
  skills: ["Prospection", "Génération de leads", "Qualification", "Pipeline commercial", "CRM"],
  quiz: {
    name: "Vente et DC 2 : prospection et pipeline",
    slug: "sales-bd-prospecting-pipeline",
    description: "Clients idéaux, sources de leads au Cameroun, approches, qualification, pipeline et CRM.",
    tags: ["vente", "prospection", "pipeline", "CRM", "Cameroun"],
  },
  topics: [
    { key: "prospecting", name: "Prospection", description: "Profil de client idéal, sources de leads, visites, appels et WhatsApp." },
    { key: "qualifying", name: "Qualification et recommandations", description: "Besoin, argent, autorité, calendrier ; recommandations et réseaux." },
    { key: "pipeline", name: "Pipeline et CRM", description: "Étapes du pipeline, taux de conversion, fiches et protection des données." },
  ],
  modules: [
    {
      id: "prospecting",
      title: "Trouver des clients",
      lessons: [
        {
          id: "ideal-customer-lead-sources",
          title: "Votre client idéal et où le trouver",
          minutes: 8,
          blocks: [
            text(`
              ## Profil de client idéal

              Votre **profil de client idéal** décrit les clients qui achètent le plus, paient à temps et sont les plus faciles à servir. Regardez vos dix meilleurs clients et notez ce qu'ils ont en commun : type (boutique, restaurant, école, entreprise, famille), taille, lieu, ce qu'ils achètent, à quelle fréquence et comment ils paient.

              Exemple : *« Snack-bars et petits restaurants de Bonamoussadi et Makepe qui achètent 10 à 30 casiers de boissons par semaine, paient en espèces ou par mobile money et veulent être livrés avant 11 h. »*

              ## Sources de leads au Cameroun

              - **Marchés et zones commerciales :** Mboppi et le Marché Central à Douala, Mokolo et Mvog-Mbi à Yaoundé, les marchés régionaux les jours de marché. Parcourez-les, notez les boutiques qui correspondent à votre profil, parlez aux propriétaires.
              - **Réseaux :** associations, églises et mosquées, anciens élèves, groupes de *njangi*, groupes professionnels (chauffeurs, coiffeurs, mécaniciens, enseignants).
              - **Organisations :** écoles, cliniques, hôtels, ONG, entreprises des zones industrielles (Bassa, Bonabéri), communes.
              - **En ligne :** statuts et groupes WhatsApp, pages et marketplace Facebook, TikTok, annuaires d'entreprises.
              - **Événements :** foires commerciales, événements religieux et communautaires, journées portes ouvertes des écoles.
              - **Vos clients :** les recommandations sont en général les meilleurs leads (leçon 3).
            `),
            tip("Un lead est une personne ou une entreprise qui pourrait acheter. Un prospect est un lead dont vous avez vérifié qu'il correspond à votre profil."),
            scenarioCheck("Ernest vend des produits d'entretien industriels. Il a publié pendant deux semaines dans un grand groupe Facebook d'étudiants et n'a eu aucune commande.", "Que doit-il changer en premier ?", ["Publier plus souvent dans le même groupe", "Définir ses clients idéaux (hôtels, cliniques, usines, restaurants) et les visiter ou les appeler à Bassa, Bonabéri et Akwa", "Baisser ses prix pour les étudiants", "Arrêter de prospecter et attendre les recommandations"], 1, "Les étudiants achètent rarement des produits d'entretien industriels. Partez du profil de client idéal, puis choisissez les sources où se trouvent ces clients."),
          ],
        },
        {
          id: "approaching-prospects",
          title: "Visites, appels et approches sur WhatsApp",
          minutes: 8,
          blocks: [
            text(`
              ## Préparez une raison

              Chaque approche a besoin d'une **raison qui compte pour le prospect**, pas pour vous : « Beaucoup de snack-bars de Makepe manquent de boissons fraîches le vendredi soir ; nous livrons avant 17 h » vaut mieux que « Nous vendons des boissons ».

              ## Les visites

              Les visites créent la confiance le plus vite. Passez à un moment calme (pas quand la boutique est pleine), saluez comme il faut, demandez le propriétaire ou le gérant par son nom, soyez bref, laissez une liste de prix ou une carte avec votre numéro et votre WhatsApp, et convenez d'une prochaine étape.

              ## Les appels

              Présentez-vous et présentez votre entreprise en une phrase, donnez la raison de l'appel, posez une question et demandez un court rendez-vous ou l'autorisation d'envoyer des informations. Respectez un « non ».

              ## WhatsApp

              Écrivez aux personnes qui vous ont donné leur numéro ou demandé des informations. Un message clair : qui vous êtes, pourquoi vous écrivez, une offre utile, comment répondre. N'ajoutez pas d'inconnus à des groupes ; proposez une liste de diffusion qu'ils peuvent rejoindre et quitter.

              ## Langue et ton

              Commencez dans la langue du prospect (français, anglais ou pidgin quand c'est approprié), utilisez les titres et des salutations respectueuses, et adaptez-vous à la personne : une commerçante du marché et un directeur d'hôpital attendent des styles différents.
            `),
            tip("Organisez vos visites par quartier : dix boutiques dans une même rue en une matinée coûtent moins de transport que dix boutiques dans toute la ville."),
            scenarioCheck("Vous voulez rencontrer le propriétaire d'un restaurant très fréquenté de Bastos. Vous arrivez à 13 h et le restaurant est plein.", "Que devez-vous faire ?", ["Insister pour voir le propriétaire tout de suite", "Laisser une carte, demander quand le propriétaire est généralement disponible et revenir à ce moment-là", "Renoncer à ce restaurant", "Commencer à présenter aux serveurs pendant le service"], 1, "Abordez le prospect à un moment qui lui convient ; le service de midi est le pire moment."),
            exercise({
              title: "Remplir ma semaine avec les bons prospects",
              situation: "Vous avez une semaine et 25 000 FCFA de transport et de données pour trouver de nouveaux clients pour un produit que vous connaissez.",
              diagnose: ["Écrivez votre profil de client idéal en une phrase.", "Listez trois sources de leads où se trouvent ces clients, et une source que vous avez essayée sans succès."],
              plan: ["Choisissez un quartier et planifiez visites, appels et messages pour chaque jour.", "Écrivez la raison du contact qui compte pour ces clients."],
              act: ["Faites au moins 20 contacts et notez chacun (nom, numéro, besoin, prochaine étape)."],
              measure: ["Comptez les contacts, conversations, rendez-vous et commandes.", "Calculez votre coût par rendez-vous en FCFA."],
            }),
          ],
        },
      ],
    },
    {
      id: "qualifying",
      title: "Qualification et recommandations",
      lessons: [
        {
          id: "qualifying-leads",
          title: "Qualifier les leads : besoin, argent, autorité, calendrier",
          minutes: 7,
          blocks: [
            text(`
              ## Pourquoi qualifier

              Le temps et le transport coûtent de l'argent. **Qualifier**, c'est vérifier tôt si un lead a des chances d'acheter, pour consacrer l'essentiel de votre temps aux meilleurs.

              ## Quatre questions

              | | Demandez-vous | Exemple de question au prospect |
              | --- | --- | --- |
              | **Besoin** | A-t-il un problème que nous résolvons ? | « Comment faites-vous aujourd'hui ? Combien cela vous coûte-t-il ? » |
              | **Argent** | Peut-il payer, maintenant ou selon un plan ? | « Quel budget avez-vous prévu ? » « Comment payez-vous habituellement vos fournisseurs ? » |
              | **Autorité** | Qui décide et qui paie ? | « Qui d'autre participera à la décision ? » |
              | **Calendrier** | Quand achètera-t-il ? | « Pour quand en avez-vous besoin ? » |

              Au Cameroun, la question de l'argent porte autant sur la **trésorerie** que sur le budget : une école paie après la rentrée des frais de scolarité ; un organisme public après le déblocage de son budget ; un commerçant après le jour de marché.

              ## Chaud, tiède, froid

              Classez chaque lead : **chaud** (besoin, argent, décideur, achat proche), **tiède** (une partie de ces éléments), **froid** (aucun pour l'instant). Donnez votre temps aux leads chauds maintenant, un suivi régulier aux tièdes, des messages utiles de temps en temps aux froids.
            `),
            tip("Un lead qui ne vous dit rien sur le budget ni sur la décision n'est pas encore qualifié : gardez-le tiède, pas chaud."),
            scenarioCheck("L'intendante d'un lycée de Bamenda aime vos lampes solaires et en veut 200 pour les internes, mais dit que le conseil décidera en mars, après la rentrée des frais du deuxième trimestre. Nous sommes en décembre.", "Comment classer et gérer ce lead ?", ["Chaud : pousser pour une commande cette semaine", "Tiède : confirmer le besoin, préparer un devis pour le conseil et prévoir un suivi avant la réunion de mars", "Froid : l'abandonner", "Chaud : livrer les lampes maintenant à crédit"], 1, "Le besoin et l'intérêt sont clairs, mais l'autorité et le calendrier sont plus tard : gardez-le tiède et préparez la date de décision."),
          ],
        },
        {
          id: "referrals-networks",
          title: "Recommandations et réseaux",
          minutes: 7,
          blocks: [
            text(`
              ## Les recommandations

              Une recommandation est une présentation faite par un client satisfait. Elle apporte la **confiance**, donc les prospects recommandés achètent plus souvent et plus vite. Demandez au bon moment : après une livraison réussie ou un problème que vous avez résolu.

              - « Qui d'autre dans votre association pourrait en avoir besoin ? »
              - « Pourriez-vous me présenter au gérant de l'autre agence ? »

              Remerciez la personne, dites-lui ce qui s'est passé et, si vous offrez une récompense (une remise, un petit cadeau), qu'elle soit **ouverte et honnête** : remercier un client particulier pour une recommandation est normal ; un paiement caché à un employé qui influence les achats de son propre employeur ne l'est pas.

              ## Réseaux et associations

              Les associations professionnelles, les groupes d'anciens élèves, les *njangi* et les groupes religieux vous mettent devant beaucoup de personnes qui se font déjà confiance. Donnez avant de demander : partagez des informations utiles, aidez à organiser, soutenez modestement. On achète aux membres qui contribuent, pas à ceux qui ne font que vendre.
            `),
            tip("Demandez un nom à chaque client satisfait. Dix clients, dix noms."),
            scenarioCheck("Une coiffeuse de Biyem-Assi achète vos produits capillaires depuis un an et en est très contente.", "Quelle est la meilleure façon d'obtenir des recommandations de sa part ?", ["Attendre qu'elle parle de vous", "Lui demander après une bonne livraison quelles propriétaires de salons elle connaît, et offrir un remerciement ouvert comme une remise sur sa prochaine commande", "Payer secrètement son assistante pour qu'elle vous recommande", "Ajouter toutes ses clientes à votre groupe WhatsApp"], 1, "Demandez au bon moment, à une cliente satisfaite, avec un remerciement honnête."),
            exercise({
              title: "Transformer mes clients en recommandations",
              situation: "Vos ventes dépendent de quelques clients et les nouveaux prospects mettent du temps à vous faire confiance.",
              diagnose: ["Listez vos dix clients les plus satisfaits.", "Notez les réseaux auxquels chacun appartient (association, marché, église, métier)."],
              plan: ["Écrivez la phrase que vous utiliserez pour demander une recommandation, en français et en anglais.", "Choisissez un remerciement honnête que vous pouvez vous permettre."],
              act: ["Demandez aux dix ce mois-ci et contactez chaque nom reçu dans les 48 heures."],
              measure: ["Comptez les noms reçus, les rendez-vous et les commandes venant des recommandations.", "Comparez le temps d'achat des prospects recommandés avec celui des autres."],
            }),
          ],
        },
      ],
    },
    {
      id: "pipeline-crm",
      title: "Pipeline et fichier clients",
      lessons: [
        {
          id: "sales-pipeline",
          title: "Le pipeline commercial",
          minutes: 8,
          blocks: [
            text(`
              ## Les étapes

              Un **pipeline** montre chaque opportunité ouverte et l'étape qu'elle a atteinte, par exemple :

              1. Lead
              2. Qualifié
              3. Rendez-vous / besoins compris
              4. Devis envoyé
              5. Négociation
              6. Gagné (payé) ou perdu

              Pour chaque opportunité, notez la valeur en FCFA, la prochaine étape et sa date.

              ## Taux de conversion

              Un **taux de conversion** est la part des opportunités qui passent d'une étape à la suivante. Si 40 leads qualifiés donnent 10 devis et 4 ventes, alors 25 % des leads qualifiés deviennent des devis, 40 % des devis deviennent des ventes, et **10 % des leads qualifiés deviennent des ventes**.

              Utilisez ces taux pour planifier : pour gagner 6 ventes par mois à 10 %, il vous faut environ **60 leads qualifiés**. Utilisez-les pour trouver l'étape faible : beaucoup de devis mais peu de ventes signifie que le problème est dans la proposition, le prix ou le suivi, pas dans la prospection.

              ## Revue hebdomadaire

              Chaque semaine : placez chaque affaire à sa vraie étape, retirez les affaires mortes, fixez une prochaine étape pour chacune et vérifiez que le pipeline est assez rempli pour l'objectif du mois suivant.
            `),
            tip("Une affaire sans prochaine étape ni date n'est pas dans votre pipeline, elle est dans votre mémoire."),
            check("40 leads qualifiés donnent 4 ventes. Quel est le taux de conversion de lead qualifié à vente ?", ["4 %", "10 %", "25 %", "40 %"], 1, "4 ÷ 40 = 0,10, soit 10 %."),
            scenarioCheck("Brenda envoie beaucoup de devis chaque mois à des entreprises de Douala mais en gagne très peu. Son nombre de leads est bon.", "Où doit-elle regarder en premier ?", ["La prospection : il lui faut plus de leads", "Ses devis et son suivi : prix, clarté, rapidité, et si elle appelle après l'envoi", "Elle doit arrêter d'envoyer des devis", "Sa photo de profil WhatsApp"], 1, "La conversion faible se situe entre devis et vente : le problème est dans la proposition ou le suivi."),
          ],
        },
        {
          id: "crm-records",
          title: "CRM : cahier, tableur ou logiciel",
          minutes: 7,
          blocks: [
            text(`
              ## Commencez simple

              Un **CRM** (gestion de la relation client) est tout système qui suit les clients et les affaires. Commencez par ce que vous utiliserez vraiment :

              - **Un cahier :** ça marche, mais c'est difficile à consulter et facile à perdre.
              - **Un tableur** (Google Sheets ou Excel) : une ligne par opportunité, des colonnes pour le nom, le téléphone, l'activité, le quartier, le besoin, l'étape, la valeur en FCFA, la prochaine étape, la date, l'état du paiement.
              - **Un logiciel de CRM :** utile quand plusieurs vendeurs partagent des clients ; beaucoup ont des offres gratuites et des applications mobiles.

              ## Quoi noter

              Les coordonnées, ce que le client a acheté et quand, comment il a payé, ce qu'il dit avoir besoin, les promesses faites (par lui et par vous) et la prochaine étape. Après chaque appel ou visite, mettez la fiche à jour le jour même.

              ## Protégez les données des clients

              Les numéros et informations des clients sont des données personnelles. Gardez-les en sécurité (mot de passe sur le téléphone et les fichiers), utilisez-les seulement pour ce que le client attend, ne vendez ni ne partagez de listes, et supprimez ce dont vous n'avez plus besoin. Quand un vendeur quitte l'entreprise, le fichier clients reste à l'entreprise.
            `),
            tip("Ajoutez une colonne « état du paiement » (payé, payé en partie, date d'échéance) à votre tableau de ventes : c'est votre liste de recouvrement."),
            scenarioCheck("Un commercial quitte votre entreprise et demande à emporter sa liste de numéros de clients chez son nouvel employeur, un concurrent.", "Qu'est-ce qui est juste ?", ["Le laisser faire : c'est lui qui a trouvé les clients", "Le fichier appartient à l'entreprise et les données des clients ne doivent pas aller à un concurrent ; gardez la liste et informez ses clients de leur nouveau contact", "Lui vendre la liste", "Supprimer complètement la liste"], 1, "Le fichier clients est une donnée de l'entreprise et une donnée personnelle ; il reste à l'entreprise et n'est pas partagé avec un concurrent."),
            exercise({
              title: "Construire mon pipeline",
              situation: "Vos clients et prospects sont dans votre tête, votre téléphone et des bouts de papier, et vous ne savez jamais quoi faire ensuite.",
              diagnose: ["Listez toutes les opportunités ouvertes dont vous vous souvenez et leur valeur en FCFA.", "Notez celles qui n'ont pas de prochaine étape."],
              plan: ["Créez un tableur avec les colonnes de cette leçon.", "Choisissez vos étapes et un moment de revue hebdomadaire."],
              act: ["Saisissez toutes les opportunités et fixez une prochaine étape et une date pour chacune.", "Revoyez-le chaque semaine pendant un mois."],
              measure: ["Calculez vos taux de conversion à chaque étape.", "Trouvez votre étape la plus faible et écrivez une action pour l'améliorer."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // prospecting
    mc("prospecting", "easy", "Que décrit un profil de client idéal ?", ["Toutes les personnes au Cameroun", "Les clients qui achètent le plus, paient à temps et sont faciles à servir", "Vos concurrents", "Vos propres compétences"], 1, "Il décrit les clients qui vous conviennent le mieux pour savoir qui chercher."),
    mc("prospecting", "easy", "Quelle est généralement la meilleure source de nouveaux leads ?", ["Des messages envoyés au hasard", "Les recommandations de clients satisfaits", "L'achat de listes de numéros", "Les publications dans des groupes sans rapport"], 1, "Les recommandations apportent la confiance et convertissent mieux."),
    ms("prospecting", "medium", "Quelles sont de bonnes sources de leads pour une entreprise qui vend des produits d'entretien aux entreprises de Douala ? Choisissez toutes les bonnes réponses.", ["Hôtels et cliniques", "Usines de Bassa et Bonabéri", "Restaurants", "Un groupe WhatsApp d'élèves du primaire"], [0, 1, 2], "Les acheteurs professionnels de produits d'entretien sont les hôtels, cliniques, usines et restaurants."),
    mc("prospecting", "medium", "Qu'est-ce qui rend un message d'approche efficace ?", ["Une longue liste de tous vos produits", "Une raison qui compte pour le prospect et une prochaine étape claire", "Des majuscules", "Ajouter la personne à un groupe sans lui demander"], 1, "Partez du problème du prospect et rendez la prochaine étape facile."),
    tf("prospecting", "easy", "Il est de bonne pratique d'ajouter des personnes à votre groupe WhatsApp de vente sans leur demander.", false, "Demandez d'abord et laissez les gens partir facilement ; le spam détruit la confiance."),
    scn("prospecting", "medium", "Michel dispose de 10 000 FCFA de transport cette semaine pour visiter des prospects à Yaoundé.", "Quel plan est le meilleur ?", ["Visiter un prospect par jour dans un quartier différent à chaque fois", "Regrouper les visites par quartier : un quartier par matinée, avec des appels pour prendre rendez-vous avant", "Prendre des taxis au hasard", "Tout dépenser en données et ne rien faire d'autre"], 1, "Regrouper les visites par quartier économise transport et temps."),
    scn("prospecting", "hard", "Un fournisseur de mobilier scolaire veut se développer dans l'Extrême-Nord mais n'y a jamais vendu et a un petit budget.", "Quelle est la meilleure première étape ?", ["Louer une grande boutique à Maroua", "Demander des contacts à ses clients et partenaires actuels, appeler des chefs d'établissement pour comprendre comment ils achètent, puis planifier une tournée", "Envoyer par la poste la liste de prix de Douala à toutes les écoles", "Baisser les prix dans tout le pays"], 1, "Comprenez le marché local à faible coût par les réseaux et les appels avant de dépenser pour être présent."),
    // qualifying
    mc("qualifying", "easy", "À quoi sert la qualification d'un lead ?", ["À être poli", "À vérifier tôt si le lead a des chances d'acheter pour bien utiliser votre temps", "À collecter des données personnelles", "À fixer le prix"], 1, "La qualification vous aide à vous concentrer sur les leads les plus susceptibles d'acheter."),
    ms("qualifying", "medium", "Quels éléments vérifier pour qualifier un lead ? Choisissez toutes les bonnes réponses.", ["Le besoin", "L'argent (ou un moyen de payer)", "L'autorité pour décider", "L'équipe de football préférée du prospect"], [0, 1, 2], "Besoin, argent, autorité et calendrier ; le football n'en fait pas partie."),
    mc("qualifying", "medium", "Un lead a un besoin clair et de l'argent, mais ne décidera que dans quatre mois. Comment le classer ?", ["Chaud", "Tiède", "Froid", "Perdu"], 1, "Certains critères sont remplis mais le calendrier est plus tard : tiède."),
    mc("qualifying", "medium", "Quand demander une recommandation à un client ?", ["Avant le premier rendez-vous", "Juste après une livraison réussie ou un problème résolu", "Quand il vous doit de l'argent", "Jamais"], 1, "Les moments de satisfaction donnent envie de vous recommander."),
    tf("qualifying", "medium", "Payer secrètement un employé d'une entreprise pour qu'il recommande vos produits à son propre employeur est une récompense de recommandation acceptable.", false, "C'est un avantage caché donné à un employé, contraire à l'éthique ; les remerciements doivent être ouverts."),
    scn("qualifying", "medium", "Le gérant d'une clinique dit : « Envoyez-moi un devis », mais refuse de dire quel budget il a, qui décide ou quand il veut acheter.", "Que devez-vous faire ?", ["Le traiter comme chaud et l'appeler tous les jours", "Envoyer un devis court, puis demander un rendez-vous pour comprendre le besoin, le processus de décision et le calendrier", "Refuser d'envoyer quoi que ce soit", "Envoyer le prix le plus élevé possible"], 1, "Le lead n'est pas encore qualifié ; utilisez le devis pour ouvrir la conversation et qualifier."),
    scn("qualifying", "hard", "Vous avez 30 leads et du temps pour seulement 10 visites cette semaine.", "Comment choisir ?", ["Visiter les 10 plus proches", "Visiter les leads qui ont le besoin le plus clair, les moyens de payer, un décideur que vous pouvez rencontrer et la date d'achat la plus proche", "Visiter ceux qui ont répondu le plus vite sur WhatsApp", "Visiter seulement les plus grandes entreprises"], 1, "Les critères de qualification vous disent où votre temps a le plus de chances de produire des ventes."),
    // pipeline
    num("pipeline", "medium", "Il vous faut 8 ventes le mois prochain. Votre conversion de lead qualifié à vente est de 20 %. Combien de leads qualifiés vous faut-il ?", 40, 0, "8 ÷ 0,20 = 40 leads qualifiés."),
    num("pipeline", "medium", "30 devis ont donné 6 ventes. Quel est le taux de conversion devis-vente, en pourcentage ?", 20, 0, "6 ÷ 30 = 0,20, soit 20 %."),
    ord("pipeline", "easy", "Mettez ces étapes du pipeline dans l'ordre.", ["Lead", "Qualifié", "Besoins compris", "Devis envoyé", "Négociation", "Gagné"], "Les leads sont qualifiés, les besoins compris, un devis est envoyé, négocié et gagné."),
    mc("pipeline", "medium", "Que doit avoir chaque affaire d'un pipeline ?", ["Une remise", "Une prochaine étape et une date", "Un cadeau", "Une photo"], 1, "Sans prochaine étape ni date, l'affaire n'est pas gérée."),
    mc("pipeline", "medium", "Beaucoup de leads, beaucoup de rendez-vous, très peu de devis. Où est l'étape faible ?", ["La prospection", "Le passage du rendez-vous au devis : découverte et qualification", "La livraison", "Le recouvrement"], 1, "La perte se produit entre le rendez-vous et le devis."),
    tf("pipeline", "easy", "Les numéros de téléphone des clients sont des données personnelles qui doivent être protégées et ne pas être vendues.", true, "Protégez les données des clients et utilisez-les seulement comme ils s'y attendent."),
    scn("pipeline", "medium", "Votre tableau de ventes montre 1 200 000 FCFA de factures livrées mais non payées, sans aucune date d'échéance notée.", "Quelle est la meilleure première action ?", ["L'ignorer jusqu'à la fin de l'année", "Ajouter un état de paiement et une date d'échéance pour chaque facture et contacter les clients en retard", "Arrêter de vendre", "Supprimer les anciennes factures du tableau"], 1, "Noter les échéances et relancer transforme le tableau en liste de recouvrement."),
    scnMs("pipeline", "hard", "Vous dirigez trois vendeurs qui gardent les coordonnées des clients sur leur propre téléphone. L'un d'eux vient de partir avec ses contacts.", "Quelles actions devez-vous prendre ? Choisissez toutes les bonnes réponses.", ["Garder le fichier clients dans un système partagé de l'entreprise", "Contacter les clients du vendeur parti pour leur présenter leur nouveau contact", "Demander aux vendeurs de mettre les fiches à jour le jour même après chaque visite", "Publier la liste des clients sur Facebook pour trouver un nouveau vendeur"], [0, 1, 2], "Un fichier d'entreprise protège l'activité ; publier les données des clients est une violation."),
  ],
};
