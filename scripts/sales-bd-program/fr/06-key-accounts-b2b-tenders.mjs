import { check, forLanguage, mc, ms, num, ord, text, tip } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("fr");

export default {
  order: 6,
  id: "sales-bd-key-accounts-b2b",
  title: "Grands comptes, vente B2B et marchés publics",
  summary: "Cours 6 sur 7 du programme Zebron Vente et Développement commercial. Gérer et développer les grands comptes, vendre aux entreprises (documents, cycles longs, délais de paiement) et soumissionner aux marchés publics au Cameroun de façon honnête et correcte.",
  description:
    "Quelques gros clients apportent souvent l'essentiel du chiffre d'affaires d'une entreprise, et les entreprises et organismes publics n'achètent pas comme les particuliers. Ce cours traite de la gestion des grands comptes, de la vente aux entreprises (dossier fournisseur, bons de commande, factures, paiements à 30 ou 90 jours) et des marchés publics au Cameroun : où les appels d'offres sont publiés, les principaux modes de passation, comment lire un dossier d'appel d'offres et soumissionner, et comment rester loin de la corruption.\n\nLes informations sur les marchés publics se limitent à ce que confirment les sources officielles (MINMAP et ARMP) ; lisez toujours le dossier d'appel d'offres et les textes officiels pour chaque soumission. Chaque module se termine par un exercice sur un problème réel. Les entreprises et les personnes des exemples sont fictives.",
  level: "advanced",
  cover: "sunrise",
  outcomes: [
    "Identifier les grands comptes et rédiger un plan de compte",
    "Développer les grands comptes en maîtrisant le risque de dépendance",
    "Vendre aux entreprises : dossier fournisseur, bons de commande, factures et délais de paiement",
    "Trouver et lire les appels d'offres publics au Cameroun et préparer une offre conforme",
    "Soumissionner avec intégrité et reconnaître les risques de corruption",
  ],
  skills: ["Gestion des grands comptes", "Vente B2B", "Marchés publics", "Préparation des offres", "Intégrité des affaires"],
  quiz: {
    name: "Vente et DC 6 : grands comptes, B2B et marchés publics",
    slug: "sales-bd-key-accounts-b2b",
    description: "Grands comptes, vente aux entreprises et marchés publics au Cameroun (MINMAP, ARMP, COLEPS).",
    tags: ["vente", "grands comptes", "B2B", "marchés publics", "appels d'offres", "Cameroun"],
  },
  topics: [
    { key: "accounts", name: "Grands comptes", description: "La règle des 80/20, plans de compte, cartes des relations, croissance et risque de dépendance." },
    { key: "b2b", name: "Vendre aux entreprises", description: "Dossier fournisseur, bons de commande, factures, délais de paiement, cycles longs." },
    { key: "tenders", name: "Marchés publics", description: "Code des marchés publics, MINMAP, ARMP, COLEPS, modes de passation, offres et intégrité." },
  ],
  modules: [
    {
      id: "key-accounts",
      title: "Les grands comptes",
      lessons: [
        {
          id: "identifying-key-accounts",
          title: "Identifier et planifier les grands comptes",
          minutes: 8,
          blocks: [
            text(`
              ## La règle des 80/20

              Dans beaucoup d'entreprises, environ **20 % des clients apportent environ 80 % du chiffre d'affaires** (la proportion varie). Ce sont vos **grands comptes**, avec les clients qui pourraient le devenir. Ils méritent plus de temps, un plan et souvent une personne dédiée.

              Classez les clients par chiffre d'affaires et par marge sur les 12 derniers mois, et ajoutez le potentiel de croissance et la valeur stratégique (un nom connu qui en attire d'autres, un nouveau secteur ou une nouvelle région).

              ## Un plan de compte

              Pour chaque grand compte, une ou deux pages :

              1. **Le client :** activité, objectifs, difficultés, façon d'acheter, calendrier budgétaire.
              2. **Carte des relations :** toutes les personnes qui influencent les achats (utilisateurs, techniciens, achats, finances, direction), leur attitude envers vous (allié, neutre, opposant) et qui, dans votre entreprise, connaît chacune.
              3. **Ce qu'il achète chez vous et chez les concurrents** (votre part de ses dépenses).
              4. **Objectifs de l'année :** chiffre d'affaires, nouveaux produits, nouveaux sites.
              5. **Actions :** rendez-vous, propositions, améliorations du service, avec dates et responsables.
              6. **Risques :** départ d'un contact clé, retards de paiement, offre d'un concurrent.
            `),
            tip("Ne dépendez jamais d'un seul contact dans un grand compte. Connaissez-y au moins trois personnes."),
            check("Pourquoi une carte des relations est-elle utile pour un grand compte ?", ["Elle remplace le contrat", "Elle montre toutes les personnes qui influencent les achats et ce que chacune pense de vous", "Elle liste les prix des concurrents", "La loi l'exige"], 1, "Les grands comptes ont beaucoup d'influenceurs ; la carte montre avec qui travailler."),
            scenarioCheck("Votre plus gros client, un dépôt de brasserie à Douala, achète tout par un responsable des achats que vous connaissez bien. Vous apprenez qu'il part dans une autre entreprise le mois prochain.", "Que devez-vous faire en premier ?", ["Rien : le compte est sûr", "Rencontrer bientôt son responsable et le nouvel acheteur, avec l'aide de votre contact, et renforcer les liens avec les utilisateurs et les finances", "Le suivre dans sa nouvelle entreprise et abandonner le dépôt", "Offrir tout de suite une grosse remise au dépôt"], 1, "Élargissez la relation avant le départ du seul contact ; cela protège le compte."),
          ],
        },
        {
          id: "growing-key-accounts",
          title: "Développer les grands comptes et gérer la dépendance",
          minutes: 8,
          blocks: [
            text(`
              ## Grandir en servant

              - **Revues régulières :** chaque trimestre, faites le point sur les livraisons, la qualité, les problèmes, les paiements et les prochains besoins.
              - **Niveaux de service :** convenez des délais de livraison, des délais de réponse et de qui appeler, et respectez-les.
              - **Une plus grande part de ses dépenses :** proposez les produits qu'il achète ailleurs, de nouveaux sites ou régions où il est présent.
              - **Des idées :** apportez des moyens d'économiser ou de vendre plus ; les grands comptes apprécient les fournisseurs qui les aident à grandir.

              ## Le risque de dépendre d'un seul client

              Si un client représente 50 % de votre chiffre d'affaires, le perdre, ou subir un long retard de ses paiements, peut couler votre entreprise. Surveillez la part de vos premiers clients et continuez à en développer d'autres. Avec les gros clients qui paient en retard, négociez des acomptes, des paiements échelonnés ou des délais plus courts, et ne laissez jamais le montant dû dépasser ce que vous pourriez perdre sans couler.

              ## Un traitement juste

              Les grands comptes ont un meilleur service et parfois de meilleurs prix pour le volume, mais **jamais d'avantages personnels secrets** pour leur personnel. Tout reste dans l'accord d'entreprise à entreprise.
            `),
            tip("Calculez chaque mois : quelle part de votre chiffre d'affaires vient de votre plus gros client ? Au-delà d'environ un tiers, prévoyez de diversifier."),
            check("Un client apporte 45 % de votre chiffre d'affaires. Quel est le principal risque ?", ["Aucun : les gros clients sont toujours sûrs", "Le perdre, ou un long retard de ses paiements, pourrait couler l'entreprise", "Vous aurez trop de trésorerie", "Vos prix sont trop bas"], 1, "Une forte dépendance envers un client est un risque sérieux ; continuez à en développer d'autres."),
            scenarioCheck("Une entreprise de nettoyage de Yaoundé réalise 60 % de son chiffre d'affaires avec une banque, qui paie maintenant avec 90 jours de retard. L'entreprise a du mal à payer les salaires.", "Quel est le meilleur plan ?", ["Abandonner la banque immédiatement", "Négocier avec la banque une facturation mensuelle avec des délais plus courts ou des paiements échelonnés, relancer strictement les factures, et gagner d'autres clients pour réduire la dépendance", "Demander au personnel d'attendre ses salaires jusqu'à ce que la banque paie", "Baisser les prix pour la banque pour qu'elle reste contente"], 1, "Protégez la trésorerie avec le grand compte et réduisez la dépendance en développant d'autres clients."),
            exercise({
              title: "Planifier mon client le plus important",
              situation: "Un ou deux clients font l'essentiel de vos ventes, et vous les gérez au jour le jour sans plan.",
              diagnose: ["Classez les clients par chiffre d'affaires et par marge sur 12 mois ; calculez la part des trois premiers.", "Pour le plus gros, dessinez la carte des relations et listez ce qu'il achète aux concurrents."],
              plan: ["Écrivez un plan de compte de deux pages : objectifs, actions datées, risques.", "Prévoyez une action pour réduire votre dépendance envers ce client."],
              act: ["Organisez une revue avec le client ce trimestre et réalisez les deux premières actions."],
              measure: ["Suivez le chiffre d'affaires, les délais de paiement et le nombre de contacts que vous connaissez dans le compte.", "Suivez chaque mois la part du premier client dans le chiffre d'affaires."],
            }),
          ],
        },
      ],
    },
    {
      id: "b2b",
      title: "Vendre aux entreprises",
      lessons: [
        {
          id: "b2b-documents-process",
          title: "Dossier fournisseur, commandes et factures",
          minutes: 8,
          blocks: [
            text(`
              ## Devenir fournisseur

              Beaucoup d'entreprises tiennent une **liste de fournisseurs agréés**. Pour y entrer, vous fournissez en général un dossier fournisseur : immatriculation de l'entreprise (par exemple au registre du commerce, RCCM), numéro d'identifiant unique (NIU), coordonnées bancaires, attestation de situation fiscale sur demande, références et documents produits. Tenez-les à jour et prêts à envoyer : un document expiré peut vous coûter une affaire.

              ## Les documents d'une vente

              1. **Demande de prix** du client.
              2. Votre **devis** (ou facture proforma).
              3. Le **bon de commande** du client : ne livrez pas de grosse commande sans lui.
              4. Le **bon de livraison**, signé à la livraison.
              5. La **facture**, identique à la commande et à la livraison, avec les mentions dont le comptable du client a besoin.
              6. Le **paiement** par virement ou chèque, souvent à 30, 60 ou 90 jours après la facture.

              Les factures sont souvent payées en retard parce qu'un document manque ou ne correspond pas. Vérifiez avant d'envoyer.

              ## Des cycles de vente longs

              Les achats d'entreprise peuvent prendre des semaines ou des mois : budgets, plusieurs validations, essais. Restez en contact avec des informations utiles, suivez chaque opportunité dans votre pipeline et connaissez le calendrier budgétaire du client.
            `),
            tip("Demandez une fois au comptable du client : « Que doit contenir notre facture pour que vous la payiez à temps ? » Puis faites-le à chaque fois."),
            scenarioCheck("Vous avez livré il y a deux mois 3 000 000 FCFA de matériel informatique à une entreprise de Douala. Le comptable dit que votre facture ne peut pas être payée parce qu'elle indique une quantité différente du bon de commande.", "Que devez-vous faire ?", ["Attendre : ils finiront par payer", "Vérifier la commande, le bon de livraison et la facture, émettre une facture corrigée conforme à la commande et à la livraison, et confirmer avec le comptable ce qu'il faut d'autre", "Menacer de reprendre le matériel", "Renvoyer la même facture"], 1, "Les factures doivent correspondre à la commande et à la livraison ; corriger le document est le moyen le plus rapide d'être payé."),
          ],
        },
        {
          id: "b2b-relationships-terms",
          title: "Relations B2B, contrats et délais de paiement",
          minutes: 8,
          blocks: [
            text(`
              ## Les contrats

              Pour les fournitures régulières ou importantes, un contrat écrit ou un accord-cadre fixe les prix (et comment ils peuvent changer), les volumes, la livraison, la qualité, les délais de paiement, les pénalités, la garantie et le règlement des litiges. L'Acte uniforme de l'OHADA relatif au droit commercial général, qui s'applique au Cameroun, fixe des règles communes pour la vente entre professionnels ; faites-vous conseiller pour les gros contrats.

              ## Délais de paiement et trésorerie

              Un délai de 60 jours sur une commande de 10 000 000 FCFA signifie que vous financez votre client pendant deux mois. Planifiez votre propre trésorerie : pourrez-vous payer vos fournisseurs et votre personnel entre-temps ? Options : un acompte, des paiements échelonnés, un délai plus court contre une petite remise, ou un financement de votre banque.

              ## Les relations en B2B

              Les entreprises achètent aussi à des personnes. Soyez fiable, réglez vite les problèmes, tenez vos promesses et construisez des relations à plusieurs niveaux. Cadeaux : suivez la politique du client (beaucoup d'entreprises interdisent les cadeaux à leurs acheteurs) ; de petits objets publicitaires offerts ouvertement sont en général acceptables ; de l'argent ou des cadeaux personnels de valeur pour influencer un achat ne le sont pas.
            `),
            tip("Avant d'accepter de longs délais de paiement, calculez combien de trésorerie il vous faut pour porter le client jusqu'au paiement."),
            scenarioCheck("Une entreprise de services miniers de Douala vous propose un contrat d'un an pour fournir des chaussures de sécurité : 4 000 000 FCFA par mois, payés 90 jours après facture. Vos propres fournisseurs veulent être payés à 30 jours.", "Quel est le principal risque et la meilleure réponse ?", ["Aucun risque : c'est un gros contrat", "Vous financeriez environ trois mois de fournitures (environ 12 000 000 FCFA) avant le premier paiement ; négociez des délais plus courts ou des paiements échelonnés, ou organisez un financement avant de signer", "Refuser tous les clients entreprises", "Signer, puis livrer moins pour économiser la trésorerie"], 1, "Les longs délais créent un besoin de trésorerie ; réglez-le avant de signer, jamais en ne respectant pas le contrat."),
            exercise({
              title: "Être payé plus vite par les entreprises",
              situation: "Vos clients entreprises paient en retard et vous passez des heures à relancer les factures.",
              diagnose: ["Listez vos clients entreprises avec leur délai moyen de paiement.", "Pour les trois plus lents, trouvez pourquoi : documents manquants, étapes de validation, problèmes de trésorerie."],
              plan: ["Créez une liste de contrôle de ce dont chaque client a besoin sur les factures et avec les livraisons.", "Choisissez un changement de conditions : acompte, paiements échelonnés, petite remise pour paiement rapide."],
              act: ["Appliquez la liste de contrôle à chaque facture et proposez les nouvelles conditions aux clients les plus lents."],
              measure: ["Suivez chaque mois le délai moyen de paiement et le total dû."],
            }),
          ],
        },
      ],
    },
    {
      id: "public-tenders",
      title: "Les marchés publics au Cameroun",
      lessons: [
        {
          id: "public-procurement-basics",
          title: "Comment fonctionnent les marchés publics",
          minutes: 9,
          blocks: [
            text(`
              ## Les règles et les institutions

              Les achats publics au Cameroun suivent le **Code des marchés publics**, institué par le **décret n° 2018/366 du 20 juin 2018**. Deux institutions comptent le plus pour un fournisseur :

              - Le **MINMAP** (*Ministère des Marchés Publics*), dont le rôle principal est d'organiser et de superviser le fonctionnement du système des marchés publics (minmap.cm).
              - L'**ARMP** (*Agence de Régulation des Marchés Publics*), qui publie le **Journal des Marchés Publics (JDM)** et des informations sur les marchés publics (armp.cm). L'ARMP délivre aussi un **Certificat de Non Exclusion (CNE)**.

              La plateforme de passation électronique que l'ARMP et le MINMAP appellent **COLEPS** se trouve sur marchespublics.cm.

              ## Les modes de passation

              Les avis publiés par l'ARMP comprennent des catégories comme les **appels d'offres nationaux et internationaux**, l'**appel d'offres restreint**, le **gré à gré** et la **demande de cotation**. Le mode applicable et ses conditions sont fixés par le Code ; lisez-le, ainsi que l'avis, dans chaque cas.

              ## Le dossier d'appel d'offres

              Chaque appel d'offres a un **dossier d'appel d'offres (DAO)**. Il fixe tout : qui peut soumissionner, les pièces administratives exigées, les spécifications techniques, la présentation de l'offre financière, l'éventuelle caution de soumission, la date limite et le lieu (ou la plateforme) de dépôt, et la méthode d'évaluation. **Une offre à laquelle manque une seule pièce exigée, ou qui arrive en retard, peut être rejetée**, quel que soit son prix.
            `),
            tip("Lisez tout le DAO deux fois et faites la liste de chaque pièce et de chaque exigence avant d'écrire quoi que ce soit."),
            check("Quelle institution publie le Journal des Marchés Publics (JDM) ?", ["Le MINMAP", "L'ARMP", "Le ministère du Commerce", "La BEAC"], 1, "L'ARMP, l'Agence de Régulation des Marchés Publics, publie le JDM."),
            scenarioCheck("Une jeune entreprise informatique de Yaoundé veut répondre à l'appel d'offres d'un ministère pour des ordinateurs. Elle n'a jamais soumissionné et la date limite est dans trois semaines.", "Que doit-elle faire en premier ?", ["Appeler un responsable du ministère pour qu'il l'aide à gagner", "Obtenir le dossier d'appel d'offres, le lire entièrement et lister chaque pièce, spécification et délai à respecter", "Préparer le prix le plus bas possible et l'envoyer", "Attendre le prochain appel d'offres"], 1, "La conformité au DAO décide si l'offre sera même examinée ; commencez par une liste complète."),
          ],
        },
        {
          id: "bidding-with-integrity",
          title: "Préparer une offre et soumissionner avec intégrité",
          minutes: 9,
          blocks: [
            text(`
              ## Préparer l'offre

              1. **Décidez s'il faut soumissionner :** pouvez-vous fournir la spécification, dans les délais, à un prix qui couvre votre coût complet, avec la trésorerie pour attendre le paiement ?
              2. **Rassemblez tôt les pièces administratives :** certaines demandent des jours ou des semaines.
              3. **Offre technique :** répondez à chaque exigence dans l'ordre du DAO, avec des preuves (catalogues, certificats, références, CV du personnel).
              4. **Offre financière :** utilisez le format exigé, vérifiez chaque chiffre et chaque total, incluez les taxes comme demandé.
              5. **Vérifiez et déposez :** utilisez une liste de contrôle, faites relire par une deuxième personne et déposez avant la date limite de la façon prévue par le DAO.

              ## Après la soumission

              Les résultats sont publiés ou communiqués comme le prévoient le DAO et le Code. Si vous perdez, demandez les raisons quand les règles le permettent et améliorez votre prochaine offre. Si vous gagnez, livrez exactement ce qui est prévu au contrat : la bonne exécution des marchés publics vous donne les références nécessaires pour les suivants.

              ## L'intégrité

              N'offrez jamais d'argent, de cadeaux ou de faveurs aux agents publics ou aux évaluateurs, ne vous entendez jamais sur les prix avec des concurrents, ne présentez jamais de faux documents. Ce sont des infractions qui peuvent mener à l'exclusion des marchés publics et à des poursuites. La Commission Nationale Anti-Corruption du Cameroun lutte contre la corruption. Si quelqu'un vous demande un pot-de-vin, refusez, gardez une trace et signalez-le par les voies officielles.

              Prévoyez les délais de paiement des marchés publics : le paiement suit la validation des documents et peut prendre du temps. Assurez-vous que votre trésorerie peut porter le marché.
            `),
            tip("Un bon marché public bien exécuté vaut plus que trois marchés gagnés par des raccourcis : les références et un dossier propre sont vos meilleurs atouts."),
            scenarioCheck("Pendant que vous préparez une offre pour la fourniture de bancs scolaires à une commune, une personne qui se dit proche de la commission d'évaluation propose de « garantir » votre succès contre 10 % de la valeur du marché.", "Que devez-vous faire ?", ["Accepter : le marché est important", "Refuser, garder une trace écrite de l'approche, la signaler par les voies officielles et concourir avec une offre conforme et bien chiffrée", "Négocier le pourcentage à 5 %", "Demander à un concurrent de partager le coût"], 1, "C'est une sollicitation de pot-de-vin ; refusez, gardez une trace, signalez et soumissionnez honnêtement."),
            exercise({
              title: "Préparer ma première offre publique",
              situation: "Votre entreprise pourrait fournir un organisme public (une commune, un hôpital, une école ou un ministère) mais n'a jamais soumissionné.",
              diagnose: ["Trouvez des avis en cours dans votre secteur sur armp.cm (JDM) ou sur la plateforme COLEPS.", "Pour un avis, obtenez le DAO et listez chaque exigence que vous remplissez et que vous ne remplissez pas."],
              plan: ["Faites une liste des pièces avec le temps nécessaire pour obtenir chacune, et un calendrier à rebours depuis la date limite.", "Calculez votre coût complet, le prix que vous proposeriez et la trésorerie nécessaire jusqu'au paiement."],
              act: ["Préparez un dossier d'offre complet (même si vous décidez de ne pas le déposer cette fois) et faites-le vérifier par quelqu'un par rapport au DAO."],
              measure: ["Comptez les éléments manquants trouvés à la vérification.", "Notez ce que vous préparerez à l'avance pour le prochain appel d'offres."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // accounts
    mc("accounts", "easy", "Que suggère la règle des 80/20 sur les clients ?", ["Tous les clients apportent le même chiffre d'affaires", "Une petite part des clients apporte souvent l'essentiel du chiffre d'affaires", "80 % des clients paient en retard", "20 % des produits ne sont jamais rentables"], 1, "Souvent, environ 20 % des clients apportent environ 80 % du chiffre d'affaires."),
    ms("accounts", "medium", "Qu'est-ce qui a sa place dans un plan de grand compte ? Choisissez toutes les bonnes réponses.", ["Les objectifs du client et sa façon d'acheter", "Une carte des relations", "Des objectifs, des actions et des risques", "Vos projets de vacances personnels"], [0, 1, 2], "Un plan couvre le client, les relations, les objectifs, les actions et les risques."),
    mc("accounts", "medium", "Pourquoi connaître plusieurs personnes dans un grand compte ?", ["Pour inviter plus de monde aux fêtes", "Pour ne pas perdre le compte quand un contact part", "Parce qu'un seul contact ne suffit jamais pour signer", "Ce n'est pas nécessaire"], 1, "Dépendre d'un seul contact est un risque majeur."),
    num("accounts", "medium", "Votre chiffre d'affaires total est de 50 000 000 FCFA et votre plus gros client en apporte 20 000 000. Quel pourcentage du chiffre d'affaires représente-t-il ?", 40, 0, "20 000 000 ÷ 50 000 000 = 40 %."),
    tf("accounts", "medium", "Donner des avantages personnels secrets au personnel d'un grand compte est une façon acceptable de garder le compte.", false, "Les avantages relèvent de l'accord d'entreprise à entreprise, jamais de cadeaux personnels secrets."),
    scn("accounts", "medium", "Un grand compte, une chaîne de supermarchés, a subi trois retards de livraison de votre part ce trimestre et est mécontent.", "Que devez-vous faire ?", ["Attendre qu'il oublie", "Demander une revue, expliquer honnêtement les causes, présenter un plan correctif daté et convenir de la façon dont vous rendrez compte des progrès", "Offrir une grosse remise sans corriger la cause", "Accuser votre transporteur devant lui"], 1, "Assumez le problème, corrigez la cause et convenez de la façon de montrer les progrès."),
    scn("accounts", "hard", "Votre plus gros client, 55 % du chiffre d'affaires, demande une baisse de prix de 15 % et des délais de paiement de 120 jours, sinon il change de fournisseur.", "Quelle est la meilleure réponse ?", ["Tout accepter pour garder le client", "Calculer l'effet sur la marge et la trésorerie, négocier des échanges (volume, durée du contrat, paiements échelonnés) dans votre seuil de rupture, et accélérer la conquête d'autres clients", "Refuser de discuter", "Baisser discrètement la qualité pour se permettre la remise"], 1, "Négociez dans vos limites et réduisez la dépendance ; baisser la qualité en secret est malhonnête."),
    // b2b
    ord("b2b", "medium", "Mettez les documents d'une vente à une entreprise dans l'ordre.", ["Demande de prix", "Devis", "Bon de commande", "Bon de livraison", "Facture", "Paiement"], "Demande, devis, commande, livraison, facture, paiement."),
    mc("b2b", "easy", "Qu'est-ce qu'un bon de commande ?", ["Un bon de livraison", "Le document par lequel le client passe commande", "Un reçu", "Une déclaration d'impôts"], 1, "Le bon de commande est l'ordre d'achat du client."),
    mc("b2b", "medium", "Pourquoi les factures aux entreprises sont-elles souvent payées en retard ?", ["Les entreprises ne paient jamais", "Un document manque ou ne correspond pas à la commande et à la livraison", "Les factures doivent être manuscrites", "Le paiement est toujours à 180 jours"], 1, "Des documents manquants ou non conformes bloquent la validation et le paiement."),
    ms("b2b", "medium", "Que peut demander une entreprise dans un dossier fournisseur ? Choisissez toutes les bonnes réponses.", ["L'immatriculation de l'entreprise (par exemple RCCM)", "Le numéro d'identifiant unique (NIU)", "Les coordonnées bancaires et des références", "Les listes de clients de vos concurrents"], [0, 1, 2], "Immatriculation, numéro fiscal, coordonnées bancaires et références sont habituels."),
    num("b2b", "hard", "Vous livrez 5 000 000 FCFA par mois à un client qui paie 60 jours après chaque facture mensuelle. Environ combien le client vous doit-il en permanence, en FCFA ?", 10000000, 0, "Environ deux mois de fournitures : 2 × 5 000 000 = 10 000 000 FCFA."),
    tf("b2b", "medium", "Beaucoup d'entreprises interdisent à leurs acheteurs d'accepter des cadeaux ; les fournisseurs doivent suivre la politique du client.", true, "Respectez la politique du client en matière de cadeaux ; de petits objets publicitaires offerts ouvertement sont en général le maximum acceptable."),
    scn("b2b", "medium", "Une entreprise de logistique de Douala veut vous inscrire parmi ses fournisseurs agréés et demande vos documents. Votre attestation fiscale a expiré le mois dernier.", "Que devez-vous faire ?", ["Envoyer celle qui a expiré et espérer", "La renouveler rapidement, envoyer le dossier complet dès que possible et dire à l'entreprise quand l'attendre", "Changer la date sur l'ancienne attestation", "Refuser d'entrer sur la liste"], 1, "Gardez des documents valides ; modifier un document est une fraude."),
    // tenders
    mc("tenders", "medium", "Quel décret a institué le Code des marchés publics du Cameroun ?", ["Le décret n° 2018/366 du 20 juin 2018", "Le décret n° 1990/001", "La loi n° 2020/100", "Il n'y a pas de code"], 0, "Le décret n° 2018/366 du 20 juin 2018 a institué le Code des marchés publics."),
    mc("tenders", "easy", "Quel est le rôle principal du MINMAP ?", ["Percevoir les droits de douane", "Organiser et superviser le système des marchés publics", "Émettre la monnaie", "Immatriculer les entreprises"], 1, "Le MINMAP, ministère des Marchés publics, organise et supervise les marchés publics."),
    mc("tenders", "medium", "Qu'est-ce que le DAO ?", ["Un formulaire fiscal", "Le dossier d'appel d'offres, qui fixe les règles, les pièces et les spécifications d'un appel d'offres", "Une garantie bancaire", "Un registre des entreprises"], 1, "Le dossier d'appel d'offres fixe tout pour la soumission."),
    ms("tenders", "medium", "Quels modes de passation figurent dans les avis de l'ARMP ? Choisissez toutes les bonnes réponses.", ["L'appel d'offres national", "L'appel d'offres restreint", "La demande de cotation", "La vente aux enchères par SMS"], [0, 1, 2], "Les catégories de l'ARMP comprennent les appels d'offres nationaux et internationaux, restreints, le gré à gré et la demande de cotation."),
    tf("tenders", "easy", "Une offre à laquelle manque une pièce exigée, ou qui arrive après la date limite, peut être rejetée même si son prix est le plus bas.", true, "La conformité au dossier d'appel d'offres passe en premier."),
    mc("tenders", "medium", "Quelle est une bonne raison de ne pas soumissionner à un marché public ?", ["Le DAO est long", "Vous ne pouvez pas fournir la spécification à temps ou porter la trésorerie jusqu'au paiement", "L'acheteur est un organisme public", "D'autres entreprises vont soumissionner"], 1, "Soumissionnez seulement si vous pouvez exécuter et financer le marché."),
    scn("tenders", "hard", "Deux concurrents proposent que vous vous mettiez d'accord à trois sur celui qui déposera le prix le plus bas pour un appel d'offres d'hôpital, et de vous partager le travail ensuite.", "Que devez-vous faire ?", ["Accepter pour réduire le risque", "Refuser : s'entendre avec des concurrents sur les offres est une collusion illégale ; préparez votre propre offre indépendante", "Accepter mais déposer en secret un prix un peu plus bas", "Renoncer pour toujours aux marchés publics"], 1, "L'entente sur les offres est illégale et mène à l'exclusion et aux poursuites. Soumissionnez de façon indépendante."),
    scnMs("tenders", "medium", "Vous préparez une offre pour la fourniture de mobilier de bureau à une commune, avec une date limite dans 10 jours.", "Quelles étapes sont justes ? Choisissez toutes les bonnes réponses.", ["Faire la liste de chaque pièce et exigence du DAO", "Commencer à obtenir les pièces administratives qui prennent du temps", "Faire vérifier le dossier par une deuxième personne par rapport au DAO avant le dépôt", "Demander à un employé de la commune de modifier les spécifications pour les adapter à vos produits"], [0, 1, 2], "Préparez-vous sérieusement et honnêtement ; demander à un agent d'adapter les spécifications est de la corruption."),
  ],
};
