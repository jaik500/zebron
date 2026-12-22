import { check, forLanguage, mc, ms, num, ord, text, tip } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("fr");

export default {
  order: 3,
  id: "sales-bd-consultative-selling",
  title: "La vente conseil : questions, écoute et propositions",
  summary: "Cours 3 sur 7 du programme Zebron Vente et Développement commercial. Vendre en résolvant des problèmes : poser les bonnes questions, écouter, montrer la valeur en FCFA, rédiger des devis et propositions clairs et présenter avec assurance.",
  description:
    "La vente conseil (vente de solutions) consiste à comprendre si bien le problème du client que votre proposition devient la réponse évidente. Ce cours couvre les questions à poser, l'écoute active, la valeur exprimée en argent, la rédaction d'un devis ou d'une proposition qui est acceptée, et la présentation à un commerçant, un directeur ou un comité, en français ou en anglais.\n\nChaque module se termine par un exercice sur un problème réel. Les entreprises et les personnes des exemples sont fictives.",
  level: "intermediate",
  cover: "sunrise",
  outcomes: [
    "Expliquer la différence entre pousser un produit et vendre en conseil",
    "Poser des questions de situation, de problème, d'impact et de valeur",
    "Écouter activement et confirmer sa compréhension",
    "Montrer la valeur en FCFA : économies, revenus supplémentaires, risque réduit",
    "Rédiger un devis ou une proposition clairs et faire une présentation courte et convaincante",
  ],
  skills: ["Vente conseil", "Questionnement", "Écoute active", "Vente par la valeur", "Propositions et présentations"],
  quiz: {
    name: "Vente et DC 3 : la vente conseil",
    slug: "sales-bd-consultative-selling",
    description: "Vente de solutions, questionnement, écoute, valeur en FCFA, devis, propositions et présentations.",
    tags: ["vente", "vente conseil", "questionnement", "propositions", "Cameroun"],
  },
  topics: [
    { key: "consultative", name: "Vente conseil et questions", description: "Résoudre des problèmes, types de questions, situation-problème-impact-valeur." },
    { key: "listening", name: "Écoute et valeur", description: "Écoute active, confirmation des besoins, valeur exprimée en argent." },
    { key: "proposals", name: "Propositions et présentations", description: "Devis, propositions, présentations et argumentaires." },
  ],
  modules: [
    {
      id: "consultative",
      title: "La vente conseil",
      lessons: [
        {
          id: "solving-problems",
          title: "De pousser un produit à résoudre des problèmes",
          minutes: 7,
          blocks: [
            text(`
              ## Deux types de vendeurs

              Le **pousseur de produit** parle du produit, de ses caractéristiques et de son prix, et espère que quelque chose accroche. Le **vendeur conseil** s'informe d'abord sur la situation et le problème du client, puis recommande ce qui convient, même si c'est une vente plus petite ou un autre produit.

              La vente conseil gagne parce que les acheteurs font plus confiance aux conseillers qu'aux pousseurs, qu'elle mène au bon produit (moins de réclamations et de retours) et qu'elle construit des relations durables et des recommandations.

              ## Caractéristiques, avantages, bénéfices

              - **Caractéristique :** ce que le produit *est* (« ce congélateur consomme 30 % d'électricité en moins »).
              - **Avantage :** ce qu'il *fait* (« il coûte moins cher à faire fonctionner »).
              - **Bénéfice :** ce que cela *signifie pour ce client* (« votre facture d'électricité baisse d'environ 9 000 FCFA par mois, et le congélateur rembourse la différence de prix en moins d'un an »).

              Les clients achètent des bénéfices. Vous ne pouvez énoncer un bénéfice qu'une fois la situation du client connue.
            `),
            tip("Si vous ne pouvez pas finir la phrase « pour vous, cela signifie… », vous ne connaissez pas encore assez le client."),
            check("« Ce congélateur garde les aliments congelés 30 heures pendant une coupure, donc vous perdez moins de stock » est surtout…", ["Une simple caractéristique", "Un bénéfice lié au problème du client", "Une objection sur le prix", "Une question de conclusion"], 1, "Cela relie ce que fait le produit au problème du client : perdre du stock pendant les coupures."),
          ],
        },
        {
          id: "asking-questions",
          title: "Poser les bonnes questions",
          minutes: 8,
          blocks: [
            text(`
              ## Questions ouvertes et fermées

              Les questions **ouvertes** commencent par quoi, comment, pourquoi, racontez-moi : elles font parler le client (« Comment gérez-vous les livraisons aujourd'hui ? »). Les questions **fermées** appellent oui/non ou un fait : utilisez-les pour confirmer (« Donc vous avez besoin d'être livré avant 8 h ? »).

              ## Une séquence simple

              1. **Situation :** les faits. « Combien de boutiques approvisionnez-vous ? Comment vos clients vous paient-ils ? »
              2. **Problème :** ce qui ne marche pas. « Que se passe-t-il quand votre fournisseur est en retard ? »
              3. **Impact :** ce que coûte le problème. « Combien de ventes perdez-vous ces jours-là ? Combien cela fait-il sur un mois ? »
              4. **Valeur :** ce que vaudrait la solution. « Si les livraisons étaient toujours à l'heure, qu'est-ce que cela changerait pour vous ? »

              Les questions d'impact et de valeur laissent **le client** dire ce que coûte le problème et ce que vaut la solution. Un client qui dit « Je perds environ 150 000 FCFA par mois » vous a donné la raison d'acheter.

              ## Bonnes habitudes

              Préparez vos questions, posez-en une à la fois, n'interrompez pas, notez les réponses et ne demandez jamais ce que vous auriez pu savoir avant le rendez-vous.
            `),
            tip("Visez que le client parle environ 70 % du temps dans un rendez-vous de découverte."),
            scenarioCheck("Vous vendez un logiciel de comptabilité. Dans les deux premières minutes avec le propriétaire d'une quincaillerie de Mvog-Mbi, il dit : « Mes caissiers font des erreurs et je ne connais jamais mon vrai stock. »", "Quelle est votre meilleure action suivante ?", ["Commencer la démonstration complète du produit", "Demander comment ces erreurs et problèmes de stock l'affectent et combien ils lui coûtent chaque mois", "Donner tout de suite le prix", "Lui dire que le logiciel des concurrents est mauvais"], 1, "Explorez d'abord l'impact : une fois qu'il chiffre le coût, votre solution a une valeur claire."),
            exercise({
              title: "Écrire mes questions de découverte",
              situation: "Vous avez rendez-vous la semaine prochaine avec un prospect qui pourrait devenir l'un de vos plus gros clients.",
              diagnose: ["Écrivez ce que vous savez déjà du prospect (renseignez-vous : son activité, sa taille, ses clients).", "Listez ce que vous ne savez pas et devez savoir."],
              plan: ["Écrivez deux questions de situation, deux de problème, deux d'impact et une de valeur, dans la langue du rendez-vous.", "Décidez quelles questions fermées confirmeront les faits clés."],
              act: ["Utilisez-les pendant le rendez-vous ; prenez des notes.", "Dans les 24 heures, envoyez un court résumé de ce que vous avez compris."],
              measure: ["Le prospect a-t-il chiffré le coût du problème en FCFA ?", "Avez-vous obtenu une prochaine étape claire ? Notez une question qui a marché et une qui n'a pas marché."],
            }),
          ],
        },
      ],
    },
    {
      id: "listening-value",
      title: "Écoute et valeur",
      lessons: [
        {
          id: "active-listening",
          title: "L'écoute active",
          minutes: 7,
          blocks: [
            text(`
              ## Ce qu'est l'écoute active

              L'écoute active consiste à **montrer et prouver que vous avez compris**. Elle crée la confiance et évite de proposer la mauvaise chose.

              - **Être attentif :** téléphone rangé, regard adapté à la personne, hochements de tête, petites relances (« hmm », « je vois »).
              - **Encourager :** « Dites-m'en plus. » « Et ensuite ? »
              - **Reformuler :** « Si je comprends bien, vos camions attendent deux jours au port et vos clients de Garoua se plaignent. »
              - **Résumer et confirmer :** « Il y a donc trois problèmes : les retards, les marchandises abîmées et les paiements tardifs. Lequel compte le plus ? »
              - **Noter les émotions :** frustration, inquiétude, fierté. « Cela doit être stressant en fin de mois. »

              ## Respect et culture

              Utilisez les titres (*Monsieur le Directeur*, *Madame*, *Chief*), respectez les usages locaux de salutation, laissez parler les aînés d'abord, et acceptez que certains clients prennent le temps de créer une relation avant de parler affaires. Dans les réunions bilingues, vérifiez la langue préférée de chacun et résumez les points clés dans les deux langues si nécessaire.
            `),
            tip("Avant de présenter quoi que ce soit, résumez le problème du client et demandez « Ai-je bien compris ? »"),
            scenarioCheck("Pendant une réunion avec un directeur anglophone à Buea et sa directrice financière francophone, vous remarquez que la directrice financière ne suit plus la discussion.", "Que devez-vous faire ?", ["Continuer en anglais pour finir plus vite", "Résumer les points clés en français pour la directrice financière et vérifier la langue que chacun préfère", "Demander à la directrice financière de sortir", "Passer entièrement au français et ignorer le directeur"], 1, "Assurez-vous que chaque décideur comprend ; résumer dans les deux langues respecte les deux."),
          ],
        },
        {
          id: "showing-value",
          title: "Montrer la valeur en FCFA",
          minutes: 8,
          blocks: [
            text(`
              ## La valeur, pas le prix

              Les clients comparent la **valeur** (ce qu'ils gagnent) au **prix** (ce qu'ils paient). Aidez-les à voir la valeur en argent et avec leurs propres mots :

              - **Économies :** moins de carburant, moins d'électricité, moins de pannes, moins de pertes.
              - **Plus de revenus :** plus de clients servis, des horaires plus longs, des prix plus élevés qu'ils peuvent pratiquer.
              - **Moins de risque :** moins de pertes, de vols, de contrefaçons, d'amendes, de clients mécontents.
              - **Du temps :** des heures gagnées pour le propriétaire ou le personnel.

              ## Un calcul simple

              Un vendeur de groupes électrogènes : *« Votre boutique ferme environ 6 heures par semaine à cause des coupures. Vous m'avez dit vendre environ 8 000 FCFA par heure le soir. Cela fait environ 48 000 FCFA de ventes par semaine, près de 200 000 FCFA par mois. Ce groupe coûte 450 000 FCFA plus le carburant. Si vous gardez même la moitié de ces ventes, il se rembourse en quelques mois. »*

              Utilisez les chiffres du client, soyez prudent et n'inventez jamais de chiffres. Si vous ne pouvez pas prouver une économie, ne la promettez pas.

              ## Retour sur investissement

              **Délai de récupération** = coût ÷ gain mensuel. Une machine qui coûte 600 000 FCFA et fait économiser 100 000 FCFA par mois se rembourse en 6 mois.
            `),
            tip("Faites le calcul de valeur sur papier avec le client. Il croit les chiffres qu'il a aidé à produire."),
            check("Une machine coûte 900 000 FCFA et fait économiser 150 000 FCFA par mois. Quel est le délai de récupération ?", ["3 mois", "6 mois", "9 mois", "15 mois"], 1, "900 000 ÷ 150 000 = 6 mois."),
            scenarioCheck("Un client trouve votre kit solaire à 350 000 FCFA trop cher. Il dépense environ 35 000 FCFA par mois de carburant pour son petit groupe électrogène, que le kit remplacerait.", "Quelle est la meilleure réponse ?", ["Baisser le prix à 200 000 FCFA", "Lui montrer avec ses propres chiffres que le kit se rembourse en environ 10 mois, puis lui fait économiser de l'argent chaque mois", "Lui dire que le prix est fixe et partir", "Promettre qu'il durera 50 ans"], 1, "La valeur calculée sur sa dépense de carburant (350 000 ÷ 35 000 = 10 mois) répond au prix sans réduire la marge ni promettre trop."),
            exercise({
              title: "Chiffrer la valeur de mon offre",
              situation: "Les clients disent que votre produit est trop cher par rapport à des options moins chères.",
              diagnose: ["Listez les économies, revenus supplémentaires, risques réduits et le temps que votre produit apporte à un client type.", "Trouvez de vrais chiffres : demandez à trois clients ce qu'ils dépensaient ou perdaient avant."],
              plan: ["Écrivez un calcul de valeur d'une page en FCFA, avec le délai de récupération.", "Préparez-le en français et en anglais."],
              act: ["Utilisez-le avec les cinq prochains prospects qui disent « c'est trop cher »."],
              measure: ["Combien ont acheté ? Avec quelle remise, s'il y en a eu ?", "Quels chiffres les ont le plus convaincus ?"],
            }),
          ],
        },
      ],
    },
    {
      id: "proposals-pitching",
      title: "Propositions et présentations",
      lessons: [
        {
          id: "quotes-proposals",
          title: "Devis et propositions",
          minutes: 8,
          blocks: [
            text(`
              ## Un devis clair

              Un devis (ou *facture proforma*) doit indiquer :

              - Le nom et les coordonnées de votre entreprise et, pour les clients formels, vos références d'immatriculation et d'identification fiscale.
              - Le nom du client, la date et un numéro de référence.
              - Chaque article : désignation, quantité, prix unitaire, total.
              - Les taxes applicables, les frais de livraison, le **total en FCFA**.
              - **Les conditions :** validité (par exemple 15 ou 30 jours), délai et lieu de livraison, conditions de paiement (acompte, solde, coordonnées mobile money ou bancaires), garantie.
              - Signature ou cachet si le client l'attend.

              Vérifiez chaque chiffre deux fois. Un total faux ruine la confiance.

              ## Une proposition pour les grosses affaires

              Pour les ventes importantes, ajoutez une courte proposition : (1) la situation et le problème du client avec ses mots, (2) la solution recommandée, (3) la valeur en FCFA, (4) pourquoi vous (références, expérience), (5) prix, options et conditions, (6) prochaines étapes et contacts. Deux à quatre pages suffisent pour la plupart des affaires.

              ## Bien l'envoyer

              Envoyez-la vite (sous 24 à 48 heures), dans un format que le client peut ouvrir (PDF), dans sa langue, et appelez pour la parcourir avec lui. Une proposition envoyée sans appel est souvent oubliée.
            `),
            tip("Proposez deux ou trois options (de base, recommandée, haut de gamme). Le client choisit alors entre vos options, pas entre vous et un concurrent."),
            scenarioCheck("Un hôtel de Kribi demande un devis à trois fournisseurs pour du linge de lit. Vous envoyez le vôtre le jour même en PDF clair, puis vous appelez le gérant deux jours plus tard.", "Pourquoi l'appel est-il l'étape la plus importante ?", ["Il permet d'augmenter le prix", "Il permet de vérifier que le devis est compris, de répondre aux questions et de convenir de la prochaine étape avant les concurrents", "La loi l'exige", "Il remplace le devis"], 1, "Le suivi transforme un document en conversation et en décision."),
          ],
        },
        {
          id: "pitching",
          title: "Présenter et convaincre",
          minutes: 8,
          blocks: [
            text(`
              ## Une structure courte

              Que vous ayez 2 minutes avec un commerçant ou 20 avec un conseil d'administration :

              1. **Accroche :** le problème ou l'objectif du client. « Vous nous avez dit que les ruptures de stock vous coûtent environ 300 000 FCFA par mois. »
              2. **Solution :** ce que vous proposez, simplement.
              3. **Preuve :** un client de référence, une démonstration, un échantillon, un chiffre.
              4. **Valeur et prix :** ce qu'il gagne, ce que cela coûte, les conditions.
              5. **Demande :** une prochaine étape claire. « Pouvons-nous commencer par une commande d'essai lundi prochain ? »

              ## La présentation

              Entraînez-vous à voix haute. Parlez clairement, dans la langue du public, sans jargon. Montrez le produit en marche si possible. Observez le public et arrêtez-vous pour les questions. Apportez des copies imprimées quand l'électricité ou le projecteur sont incertains.

              ## Comités et conseils

              Quand plusieurs personnes décident, sachez à l'avance qui sera présent et ce qui compte pour chacun (le directeur : les résultats ; le comptable : le coût et le paiement ; le technicien : le fonctionnement). Répondez à chaque préoccupation dans votre présentation.
            `),
            tip("Préparez une version de 30 secondes de votre argumentaire. Vous l'utiliserez plus souvent dans les couloirs, les marchés et les taxis que dans les salles de réunion."),
            check("Par quoi chaque présentation doit-elle se terminer ?", ["Une blague", "Une demande claire de prochaine étape", "La liste de tous vos produits", "L'histoire de votre entreprise"], 1, "Terminez par la demande : un essai, une commande, un rendez-vous, une date de décision."),
            scenarioCheck("Vous allez présenter vos services de sécurité au comité de direction d'une entreprise de Yaoundé : le directeur général, la directrice financière et le responsable logistique. Vous avez 15 minutes.", "Comment vous préparer ?", ["Utiliser la même présentation générale que pour tout le monde", "Connaître à l'avance la préoccupation de chacun et traiter résultats, coût et opérations dans une présentation courte et structurée, avec une demande claire", "Ne parler qu'au directeur général", "Passer 12 minutes sur l'histoire de votre entreprise"], 1, "Adaptez la présentation aux préoccupations de chaque décideur et terminez par une prochaine étape claire."),
            exercise({
              title: "Mon argumentaire de 2 minutes",
              situation: "Vous rencontrez souvent par hasard des clients potentiels et n'arrivez pas à les intéresser.",
              diagnose: ["Écrivez le principal problème qu'avaient vos meilleurs clients avant d'acheter chez vous.", "Notez votre meilleure preuve : une histoire de client, un chiffre ou une démonstration."],
              plan: ["Écrivez un argumentaire en cinq parties (accroche, solution, preuve, valeur et prix, demande), en français et en anglais.", "Chronométrez-le : moins de 2 minutes."],
              act: ["Répétez-le dix fois à voix haute, puis utilisez-le avec dix vrais prospects."],
              measure: ["Comptez combien ont accepté une prochaine étape.", "Changez une partie chaque semaine et voyez ce qui s'améliore."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // consultative
    mc("consultative", "easy", "Que fait d'abord un vendeur conseil ?", ["Présenter le produit", "S'informer sur la situation et le problème du client", "Faire une remise", "Parler des concurrents"], 1, "Comprendre vient avant recommander."),
    mc("consultative", "medium", "« Votre facture mensuelle de carburant baisse d'environ 20 000 FCFA » est un exemple de…", ["Caractéristique", "Bénéfice", "Objection", "Filtre"], 1, "Un bénéfice dit ce que le produit signifie pour ce client."),
    mc("consultative", "medium", "Laquelle est une question ouverte ?", ["Avez-vous besoin d'une livraison ?", "Comment gérez-vous les livraisons aujourd'hui ?", "Votre budget est-il de 500 000 FCFA ?", "Êtes-vous le propriétaire ?"], 1, "Les questions ouvertes font parler le client ; les autres sont fermées."),
    ord("consultative", "medium", "Mettez la séquence de questions dans l'ordre.", ["Situation", "Problème", "Impact", "Valeur"], "Les faits, ce qui ne va pas, ce que cela coûte, puis ce que vaut la solution."),
    mc("consultative", "medium", "Pourquoi les questions d'impact sont-elles puissantes ?", ["Elles raccourcissent le rendez-vous", "Le client chiffre le coût du problème, qui devient sa raison d'acheter", "Elles évitent de parler du prix", "Ce sont des questions fermées"], 1, "Quand le client chiffre le problème, la valeur devient claire."),
    tf("consultative", "medium", "Un vendeur conseil peut recommander un achat plus petit ou un autre produit s'il convient mieux au client.", true, "Répondre au vrai besoin crée la confiance et des ventes à long terme."),
    scn("consultative", "hard", "Une restauratrice de Limbe demande votre four le plus cher. Grâce à vos questions, vous apprenez qu'elle cuisine pour environ 40 personnes par jour et a peu de place.", "Que devez-vous faire ?", ["Vendre le four le plus cher : elle l'a demandé", "Recommander le modèle adapté à son volume et à sa place en expliquant pourquoi, et mentionner le plus grand si elle prévoit de grandir", "Refuser de vendre", "Vendre les deux fours"], 1, "Recommandez ce qui répond au besoin ; cela évite les réclamations et crée la confiance."),
    // listening
    mc("listening", "easy", "« Si je comprends bien, vos camions attendent deux jours au port » est un exemple de…", ["Interruption", "Reformulation", "Conclusion", "Traitement d'objection"], 1, "La reformulation montre que vous avez compris."),
    ms("listening", "medium", "Quels sont des signes d'écoute active ? Choisissez toutes les bonnes réponses.", ["Résumer et vérifier sa compréhension", "Encourager le client à en dire plus", "Regarder son téléphone pendant qu'il parle", "Noter les préoccupations du client"], [0, 1, 3], "Téléphone rangé ; résumer, encourager et noter."),
    mc("listening", "medium", "Environ quelle part d'un rendez-vous de découverte le client devrait-il parler ?", ["10 %", "30 %", "Environ 70 %", "Pas du tout"], 2, "Le client doit parler la plus grande partie du temps en découverte."),
    num("listening", "medium", "Une machine coûte 1 200 000 FCFA et fait économiser 200 000 FCFA par mois au client. Quel est le délai de récupération en mois ?", 6, 0, "1 200 000 ÷ 200 000 = 6 mois."),
    mc("listening", "medium", "Quel argument de valeur est le plus fort ?", ["« Tout le monde l'adore »", "Un calcul en FCFA avec les propres chiffres du client", "« C'est le meilleur du monde »", "« C'est nouveau »"], 1, "Les clients croient les chiffres qu'ils ont aidé à produire."),
    tf("listening", "easy", "Si vous ne pouvez pas prouver une économie, vous pouvez quand même la promettre pour gagner la vente.", false, "Ne promettez jamais ce que vous ne pouvez pas prouver ; cela détruit la confiance et peut constituer une publicité trompeuse."),
    scn("listening", "medium", "Une pharmacienne de Garoua vous parle de stock périmé, de vols et de longues files d'attente, et semble fatiguée et inquiète.", "Quelle est la meilleure étape avant de présenter quoi que ce soit ?", ["Présenter toute votre gamme", "Résumer les trois problèmes, reconnaître que cela semble stressant et lui demander lequel compte le plus", "Donner votre liste de prix", "Lui dire que d'autres pharmacies vont plus mal"], 1, "Résumez, reconnaissez et hiérarchisez avant de proposer."),
    // proposals
    ms("proposals", "medium", "Que doit contenir un devis ? Choisissez toutes les bonnes réponses.", ["Articles, quantités, prix unitaires et total en FCFA", "Validité, conditions de livraison et de paiement", "Les coordonnées de votre entreprise et un numéro de référence", "Les prix de vos concurrents"], [0, 1, 2], "Un devis clair donne articles, totaux, conditions et qui vous êtes ; les prix des concurrents n'y ont pas leur place."),
    mc("proposals", "easy", "Que faire de mieux après l'envoi d'un devis ?", ["Attendre", "Appeler pour le parcourir et convenir de la prochaine étape", "Le renvoyer chaque jour", "Baisser le prix"], 1, "Un appel de suivi transforme le devis en conversation."),
    mc("proposals", "medium", "Pourquoi proposer deux ou trois options dans une proposition ?", ["Pour embrouiller le client", "Pour que le client choisisse entre vos options plutôt qu'entre vous et un concurrent", "Parce que la loi l'exige", "Pour cacher le prix"], 1, "Les options donnent le choix à l'intérieur de votre offre."),
    ord("proposals", "medium", "Mettez les parties d'un argumentaire court dans l'ordre.", ["Accroche : le problème du client", "Solution", "Preuve", "Valeur et prix", "Demande d'une prochaine étape"], "Problème, solution, preuve, valeur et prix, puis la demande."),
    tf("proposals", "easy", "Quand l'électricité et le projecteur sont incertains, il est sage d'apporter des copies imprimées de votre présentation.", true, "Les copies imprimées permettent de continuer si le matériel tombe en panne."),
    scn("proposals", "medium", "Votre devis de 2 500 000 FCFA de mobilier de bureau pour une compagnie d'assurance de Douala contient une erreur d'addition que le client a remarquée.", "Quelle est la meilleure réponse ?", ["L'ignorer", "Remercier, envoyer tout de suite un devis corrigé et revoir votre méthode pour que cela ne se reproduise pas", "Accuser votre assistant devant le client", "Garder le total faux puisqu'il est plus élevé"], 1, "Corrigez vite et honnêtement ; l'exactitude fait partie de la confiance."),
    scn("proposals", "hard", "Le conseil d'un établissement scolaire d'Ebolowa va choisir un fournisseur de manuels. Le proviseur veut de la qualité, l'intendant veut payer après la rentrée des frais, et l'association des parents veut des prix bas.", "Quelle proposition est la meilleure ?", ["Un seul prix, aucune option, paiement à la livraison", "Deux options (édition standard et premium) avec des prix clairs, un paiement en deux tranches alignées sur la rentrée des frais, et des références d'autres écoles", "Les manuels les moins chers possible, quelle que soit la qualité", "Un cadeau pour le proviseur"], 1, "Elle répond à la qualité, au calendrier de paiement et au prix, avec des preuves ; les cadeaux aux responsables sont déplacés."),
    scnMs("proposals", "hard", "Vous avez 10 minutes pour présenter une solution de chaîne du froid à la direction d'un grossiste en poisson du débarcadère de Youpwé.", "Quels éléments ont leur place dans votre présentation ? Choisissez toutes les bonnes réponses.", ["Leurs pertes en FCFA dues au poisson avarié, telles qu'ils vous les ont dites", "Une référence d'un autre grossiste ou une démonstration", "Une offre d'essai claire et une prochaine étape", "Une longue histoire des fondateurs de votre entreprise"], [0, 1, 2], "Problème, preuve et demande ; les longues histoires font perdre du temps."),
  ],
};
