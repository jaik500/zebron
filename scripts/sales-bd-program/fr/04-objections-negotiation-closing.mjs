import { check, forLanguage, mc, ms, num, ord, text, tip } from "../../lib/program-helpers.mjs";

const { tf, scenarioCheck, scn, scnMs, exercise } = forLanguage("fr");

export default {
  order: 4,
  id: "sales-bd-objections-negotiation-closing",
  title: "Objections, négociation, conclusion et encaissement",
  summary: "Cours 4 sur 7 du programme Zebron Vente et Développement commercial. Traiter les objections, négocier sans brader sa marge, conclure, fixer les conditions de paiement et encaisser, et faire revenir les clients.",
  description:
    "« C'est cher. » « Je vais réfléchir. » « Je paie à la fin du mois. » Ce cours vous prépare aux moments qui décident d'une vente au Cameroun : objections, marchandage, conclusion, accord sur le paiement (espèces, mobile money, acompte, crédit), recouvrement de ce qui vous est dû et transformation d'une vente en relation durable.\n\nChaque module se termine par un exercice sur un problème réel. Les entreprises et les personnes des exemples sont fictives.",
  level: "intermediate",
  cover: "sunrise",
  outcomes: [
    "Traiter les objections de prix, de confiance, de calendrier et d'autorité avec une méthode claire",
    "Préparer une négociation : objectifs, seuil de rupture, alternatives et concessions à échanger",
    "Conclure avec assurance et fixer des conditions de paiement claires et écrites",
    "Gérer le risque de crédit, relancer les retards de paiement et connaître les voies légales",
    "Fidéliser les clients par le suivi, le service et les offres de réachat",
  ],
  skills: ["Traitement des objections", "Négociation", "Conclusion", "Crédit et recouvrement", "Fidélisation"],
  quiz: {
    name: "Vente et DC 4 : objections, négociation et conclusion",
    slug: "sales-bd-objections-negotiation-closing",
    description: "Objections, négociation, conclusion, conditions de paiement, recouvrement et fidélisation au Cameroun.",
    tags: ["vente", "négociation", "objections", "conclusion", "recouvrement", "Cameroun"],
  },
  topics: [
    { key: "objections", name: "Traitement des objections", description: "Types d'objections et la méthode écouter-reconnaître-explorer-répondre." },
    { key: "negotiation", name: "Négociation", description: "Préparation, seuil de rupture, alternatives, échange de concessions, marchandage." },
    { key: "closing", name: "Conclusion, paiement et fidélisation", description: "Conclusion, conditions de paiement, crédit, recouvrement, suivi et fidélité." },
  ],
  modules: [
    {
      id: "objections",
      title: "Traiter les objections",
      lessons: [
        {
          id: "objection-method",
          title: "Une méthode pour les objections",
          minutes: 7,
          blocks: [
            text(`
              ## Les objections sont des informations

              Une objection vous dit ce qui sépare le client d'un oui. La plupart sont de cinq types : **prix** (« c'est trop cher »), **confiance** (« je ne connais pas votre entreprise »), **besoin** (« je n'en ai pas besoin »), **calendrier** (« pas maintenant ») et **autorité** (« je dois demander à mon patron / à mon mari / au conseil »).

              ## Écouter, reconnaître, explorer, répondre

              1. **Écoutez** jusqu'au bout sans interrompre.
              2. **Reconnaissez :** « Je comprends, c'est une somme importante. »
              3. **Explorez :** trouvez la vraie préoccupation. « Trop cher par rapport à quoi ? » « Que vous faudrait-il voir pour être sûr ? »
              4. **Répondez** à la vraie préoccupation : valeur, preuve, options, conditions.
              5. **Vérifiez :** « Est-ce que cela répond à votre préoccupation ? »

              La première objection n'est souvent pas la vraie. « Je vais réfléchir » peut vouloir dire « je ne suis pas sûr que ça marche », « je n'ai pas l'argent avant vendredi » ou « il me faut l'accord de mon associé ».
            `),
            tip("Ne vous disputez jamais avec une objection. Posez une question à son sujet."),
            check("Un client dit « Je vais réfléchir ». Quelle est la meilleure première réponse ?", ["« D'accord, au revoir. »", "« Bien sûr. Pour vous aider à réfléchir, sur quoi avez-vous encore un doute ? »", "« Le prix augmente demain. »", "« Vous allez le regretter. »"], 1, "Explorez la vraie préoccupation derrière une objection vague, poliment et sans pression."),
          ],
        },
        {
          id: "common-objections",
          title: "Les objections fréquentes au Cameroun",
          minutes: 8,
          blocks: [
            text(`
              ## « C'est cher »

              Explorez : par rapport à quoi, et pour quel budget ? Puis répondez par la **valeur** (économies, durabilité, garantie), par des **options** (un format plus petit, une version de base) ou par des **conditions** (acompte et solde, paiement en fin de mois avec un accord). Ne baissez le prix qu'en échange de quelque chose (leçon 3).

              ## « Le monsieur du marché le vend moins cher »

              Vérifiez s'il s'agit de la même chose : authentique ou contrefait, même quantité, garantie, livraison, service après-vente. Expliquez honnêtement la différence ; n'insultez jamais un concurrent.

              ## « Je ne vous connais pas »

              Apportez des preuves : des clients qu'il connaît, votre boutique ou votre bureau, votre immatriculation, une commande d'essai, une garantie, un paiement à la livraison pour la première commande.

              ## « Je vais payer plus tard » / « Je paie à la fin du mois »

              C'est une demande de paiement, pas un refus. Décidez selon vos règles de crédit (module 3) : un acompte, une date d'échéance écrite ou une première commande plus petite.

              ## « Je dois demander à mon patron »

              Aidez-le à vendre pour vous : un court résumé, le devis, un calcul de valeur, et demandez si vous pouvez rencontrer le décideur ensemble.
            `),
            tip("Gardez une liste des dix objections que vous entendez le plus, avec votre meilleure réponse à chacune. Mettez-la à jour chaque mois."),
            scenarioCheck("Une commerçante du Marché Central dit que votre riz est plus cher que celui d'un autre fournisseur de 1 000 FCFA par sac de 25 kg. Vous savez que vos sacs ont le poids exact et que ceux de l'autre fournisseur sont souvent en dessous.", "Quelle est la meilleure réponse ?", ["Traiter l'autre fournisseur de voleur", "Reconnaître la différence de prix, puis proposer de peser les deux sacs devant elle pour qu'elle compare ce qu'elle reçoit vraiment", "Baisser tout de suite votre prix de 1 500 FCFA", "Lui dire d'acheter chez l'autre fournisseur"], 1, "Une preuve de la vraie valeur répond à l'objection de prix sans insulter personne ni brader la marge."),
            exercise({
              title: "Mon guide des objections",
              situation: "Vous perdez des ventes au moment des objections et ne savez pas quoi répondre.",
              diagnose: ["Pendant deux semaines, notez chaque objection entendue, mot pour mot, et si vous avez gagné la vente.", "Classez-les en prix, confiance, besoin, calendrier et autorité."],
              plan: ["Pour les cinq plus fréquentes, écrivez une question pour explorer et une réponse (valeur, preuve, option ou conditions)."],
              act: ["Utilisez votre guide pendant les deux semaines suivantes."],
              measure: ["Comparez le nombre de ventes gagnées après une objection avant et après.", "Gardez les réponses qui marchent et réécrivez les autres."],
            }),
          ],
        },
      ],
    },
    {
      id: "negotiation",
      title: "La négociation",
      lessons: [
        {
          id: "preparing-negotiation",
          title: "Préparer une négociation",
          minutes: 8,
          blocks: [
            text(`
              ## Avant de négocier, décidez

              - **Votre objectif :** le prix et les conditions que vous visez.
              - **Votre seuil de rupture :** le prix le plus bas ou les pires conditions que vous acceptez. En dessous, vous perdez de l'argent ou prenez trop de risque. Connaissez vos coûts (cours 5) pour le fixer.
              - **Votre alternative :** ce que vous ferez sans accord (un autre client, garder le stock). Une bonne alternative vous rend plus calme et plus fort.
              - **La position probable de l'autre :** ses besoins, ses alternatives, ses délais.
              - **Ce que vous pouvez échanger :** livraison, quantité, délai de paiement, emballage, formation, garantie.

              ## Échangez, ne donnez pas

              Ne faites jamais une concession pour rien. Liez-la à quelque chose que vous obtenez : *« Je peux faire 4 500 au lieu de 5 000 le carton **si** vous en prenez 50 et payez la moitié maintenant. »*

              ## Des concessions qui vous coûtent peu

              Une livraison sur votre tournée habituelle, un échantillon gratuit, une semaine de garantie en plus, une date de livraison souple peuvent valoir beaucoup pour le client et vous coûter peu. Une baisse de prix sort directement de votre marge.
            `),
            tip("Écrivez votre prix de rupture avant le rendez-vous, pas pendant."),
            scenarioCheck("L'acheteur d'un supermarché de Yaoundé demande 10 % de remise sur votre jus. Votre marge est de 15 % et le supermarché serait votre plus gros client.", "Quelle est la meilleure approche ?", ["Accorder tout de suite 10 % pour gagner le compte", "Proposer une remise plus petite en échange d'une commande plus grosse, d'un bon emplacement en rayon ou d'un paiement plus rapide, en restant au-dessus de votre seuil de rupture", "Refuser de parler du prix", "Accepter 10 % et baisser la qualité du jus"], 1, "Échangez les concessions contre de la valeur et restez au-dessus du seuil ; baisser la qualité en secret est malhonnête."),
          ],
        },
        {
          id: "negotiating-in-practice",
          title: "Marchandage, entreprises et conditions écrites",
          minutes: 8,
          blocks: [
            text(`
              ## Le marchandage au marché

              Sur beaucoup de marchés, le marchandage est attendu et cordial. Commencez par un prix juste que vous pouvez justifier, gardez une marge de manœuvre, avancez par petits pas et gardez une relation chaleureuse (« Pour vous, comme client fidèle… »). Si vous acceptez toujours la première contre-offre, les clients apprennent à pousser plus fort.

              ## Négocier avec les entreprises

              Les entreprises négocient le **coût total et les conditions** : prix, délais de livraison, délais de paiement (30, 60, 90 jours), pénalités, garantie, service après-vente. Un délai de paiement de 30 jours a un coût pour vous (votre argent est immobilisé) : traitez-le comme une concession.

              ## Restez éthique

              Pas de mensonges sur les coûts ou d'autres offres, pas de manœuvres de pression, pas de paiements secrets au personnel de l'autre partie. Fermeté sur les sujets, respect des personnes.

              ## Mettez-le par écrit

              Confirmez l'accord par écrit le jour même : un devis signé, un bon de commande, un contrat pour les grosses affaires, ou au moins un message WhatsApp ou un e-mail avec les articles, le prix, les quantités, la date de livraison et les conditions de paiement, et le « OK » du client. Dans le droit OHADA des affaires, qui s'applique au Cameroun et dans 16 autres États, les actes de commerce se prouvent par tous moyens à l'égard des commerçants, mais une trace écrite claire évite la plupart des litiges.
            `),
            tip("Terminez chaque négociation par : « Je confirme ce que nous avons convenu… », puis envoyez-le par écrit."),
            scenarioCheck("Après une heure de marchandage, un quincaillier de Bafoussam accepte oralement d'acheter 200 sacs de ciment à votre prix, livrés vendredi, paiement moitié à la livraison et moitié sous 15 jours.", "Que devez-vous faire maintenant ?", ["Lui serrer la main et partir", "Résumer les conditions à voix haute, puis les envoyer par écrit (bon de commande ou WhatsApp) et lui demander de confirmer", "Livrer tout de suite sans aucune trace", "Augmenter le prix maintenant qu'il a accepté"], 1, "Une confirmation écrite des articles, du prix, de la livraison et du paiement évite les litiges."),
            exercise({
              title: "Négocier ma prochaine grosse commande",
              situation: "Un gros client veut un prix plus bas et des délais de paiement plus longs, et vous avez peur de le perdre.",
              diagnose: ["Calculez votre coût et votre marge par unité et votre prix de rupture.", "Listez vos alternatives en cas d'échec."],
              plan: ["Listez ce que vous pouvez échanger (quantité, livraison, délai de paiement, emballage) et ce que chaque élément vous coûte.", "Écrivez votre offre de départ et deux échanges possibles."],
              act: ["Négociez en échangeant chaque concession contre une contrepartie.", "Confirmez l'accord par écrit le jour même."],
              measure: ["Comparez la marge finale à votre objectif et à votre seuil de rupture.", "Notez la concession que le client a le plus appréciée."],
            }),
          ],
        },
      ],
    },
    {
      id: "closing-payment",
      title: "Conclure, encaisser et garder ses clients",
      lessons: [
        {
          id: "closing-payment-terms",
          title: "Conclure et fixer les conditions de paiement",
          minutes: 8,
          blocks: [
            text(`
              ## Signes que le client est prêt

              Des questions sur la livraison, les couleurs, les quantités ou le paiement ; des hochements de tête ; il demande l'avis de quelqu'un ; il revient sur le prix après avoir accepté la valeur.

              ## Façons de conclure

              - **Directe :** « Je prépare la commande de 30 cartons ? »
              - **Alternative :** « Vous préférez être livré mardi ou jeudi ? »
              - **Récapitulative :** « Vous avez A, B et C pour 480 000 FCFA, livrés vendredi. On y va ? »
              - **Essai :** « Commençons par 10 cartons cette semaine. »

              Évitez la fausse pression (« le prix augmente demain » quand ce n'est pas vrai). Les clients qui se sentent piégés ne reviennent pas.

              ## Convenez du mode de paiement

              Décidez avant de livrer :

              - **Espèces ou mobile money à la livraison :** le plus sûr pour les nouveaux clients ; vérifiez le paiement sur votre propre compte.
              - **Acompte et solde :** pour les commandes fabriquées ou importées spécialement, par exemple 50 % à la commande.
              - **Crédit :** seulement pour les clients connus, avec une limite et une échéance écrites (leçon suivante).
              - **Facture et virement :** pour les entreprises et organismes publics, avec tous les documents dont ils ont besoin pour payer.
            `),
            tip("Demandez la commande. Beaucoup de vendeurs perdent des ventes simplement parce qu'ils ne la demandent jamais."),
            check("« Vous préférez être livré mardi ou jeudi ? » est une conclusion…", ["Directe", "Alternative", "D'essai", "Une objection de prix"], 1, "Elle propose de choisir entre deux façons de dire oui."),
            scenarioCheck("Un tailleur de Nkongsamba reçoit une commande de 120 uniformes scolaires sur mesure d'une école privée, pour 1 800 000 FCFA au total. Il n'a jamais travaillé avec cette école.", "Quelles conditions de paiement sont les meilleures ?", ["Paiement total après la livraison", "Un acompte à la commande (par exemple 50 %) pour couvrir les tissus, et le solde à la livraison, par écrit", "Aucun accord : on peut faire confiance aux écoles", "Paiement total en espèces uniquement, sans reçu"], 1, "Un acompte protège sur une commande sur mesure ; des conditions écrites et des reçus protègent les deux parties."),
          ],
        },
        {
          id: "collections-retention",
          title: "Crédit, recouvrement et fidélisation",
          minutes: 9,
          blocks: [
            text(`
              ## Les règles de crédit

              Les retards de paiement sont l'un des plus gros problèmes des entreprises camerounaises. Fixez vos règles avant d'accorder un crédit :

              - Crédit seulement aux clients qui ont un **bon historique de paiement** avec vous, en commençant petit.
              - Une **limite de crédit** par client et une **date d'échéance** pour chaque facture, par écrit.
              - **Arrêt de tout nouveau crédit** quand un client est en retard.
              - Jamais plus de crédit que ce que vous pouvez vous permettre de perdre.

              ## Recouvrer

              1. Un **rappel** aimable quelques jours avant l'échéance.
              2. Le jour de l'échéance, un appel : « Je vous appelle pour la facture 045 de 350 000 FCFA qui arrive à échéance aujourd'hui. Comment souhaitez-vous payer, MoMo ou virement ? »
              3. Après l'échéance : relances fermes, visite, **plan de paiement écrit** si le client est en difficulté.
              4. En dernier recours : une mise en demeure écrite et la voie légale. L'OHADA a un Acte uniforme portant organisation des **procédures simplifiées de recouvrement** ; un avocat ou un huissier peut vous conseiller.

              Restez poli et professionnel ; ne menacez jamais et n'humiliez jamais un client en public. Gardez une trace de chaque promesse de paiement.

              ## La fidélisation

              Garder un client coûte beaucoup moins cher que d'en trouver un nouveau. Appelez après la livraison pour vérifier la satisfaction, réglez vite les problèmes, retenez ce qu'il achète et quand, proposez la commande suivante avant qu'il ne soit en rupture, remerciez les clients fidèles et demandez leur avis.
            `),
            tip("Chaque lundi, regardez la liste de ceux qui vous doivent de l'argent, du plus ancien au plus récent, et appelez les cinq premiers."),
            scenarioCheck("Un client de Bertoua vous doit 600 000 FCFA, avec 45 jours de retard. Il dit que les affaires sont lentes et veut une nouvelle livraison à crédit.", "Quelle est la meilleure réponse ?", ["Livrer de nouveau à crédit pour le garder content", "Suspendre le nouveau crédit, proposer un plan écrit pour payer les 600 000 FCFA en plusieurs fois, et ne livrer de nouvelles marchandises que contre espèces ou mobile money jusqu'à ce qu'il soit à jour", "Publier son nom sur Facebook comme mauvais payeur", "Envoyer quelqu'un prendre des marchandises dans sa boutique"], 1, "Protégez votre trésorerie, aidez-le à payer avec un plan écrit réaliste, et restez légal et respectueux."),
            exercise({
              title: "Me faire payer ce qu'on me doit",
              situation: "Des clients vous doivent de l'argent et certaines factures ont plusieurs mois.",
              diagnose: ["Listez chaque facture impayée : client, montant en FCFA, échéance, jours de retard.", "Notez les clients souvent en retard et pourquoi."],
              plan: ["Écrivez vos règles de crédit (qui, limite, échéance, quand le crédit s'arrête).", "Prévoyez un calendrier de rappels et d'appels, et un modèle de plan de paiement."],
              act: ["Appelez cette semaine chaque client en retard et convenez d'une date ou d'un plan, par écrit."],
              measure: ["Suivez chaque semaine pendant un mois le total dû et le retard moyen.", "Notez combien vous avez encaissé."],
            }),
          ],
        },
      ],
    },
  ],
  questions: [
    // objections
    ms("objections", "medium", "Quels sont des types d'objections fréquents ? Choisissez toutes les bonnes réponses.", ["Le prix", "La confiance", "Le calendrier", "La météo"], [0, 1, 2], "Prix, confiance, besoin, calendrier et autorité sont les principaux types."),
    ord("objections", "medium", "Mettez la méthode de traitement des objections dans l'ordre.", ["Écouter", "Reconnaître", "Explorer la vraie préoccupation", "Répondre", "Vérifier"], "Écouter, reconnaître, explorer, répondre, puis vérifier."),
    mc("objections", "easy", "Quelle est la meilleure attitude face à une objection ?", ["Argumenter jusqu'à ce que le client soit d'accord", "La traiter comme une information et poser une question à son sujet", "L'ignorer", "Baisser tout de suite le prix"], 1, "Les objections montrent ce qui bloque ; explorez-les."),
    mc("objections", "medium", "« C'est trop cher. » Quelle est une bonne question pour explorer ?", ["« Pourquoi êtes-vous si radin ? »", "« Par rapport à quoi ? »", "« Vous le voulez ou pas ? »", "« Tout le monde le paie. »"], 1, "Trouvez à quoi le client compare et quel budget il a."),
    tf("objections", "medium", "« Je paie à la fin du mois » est en général une demande sur les conditions de paiement, pas un refus.", true, "Traitez-la comme une question de paiement et appliquez vos règles de crédit."),
    scn("objections", "medium", "Une nouvelle cliente à Kumba dit : « Je ne connais pas votre entreprise. Comment savoir que vous allez livrer ? »", "Quelle est la meilleure réponse ?", ["« Faites-moi confiance. »", "Apporter des preuves : des noms de clients qu'elle connaît, l'adresse de votre boutique et votre immatriculation, et un paiement à la livraison pour la première commande", "Exiger le paiement total à l'avance", "Mettre fin à la conversation"], 1, "On répond à une objection de confiance par des preuves et moins de risque."),
    scn("objections", "hard", "Un directeur dit qu'il doit consulter le conseil avant d'acheter votre système de sécurité à 4 000 000 FCFA. Le conseil se réunit dans deux semaines.", "Que devez-vous faire ?", ["Attendre deux semaines sans contact", "Lui remettre un résumé d'une page, le devis et le calcul de valeur, lui demander ce que le conseil voudra savoir et proposer de leur présenter", "Offrir 30 % de remise s'il décide aujourd'hui", "Le contourner en allant voir un membre du conseil"], 1, "Aidez votre contact à vendre en interne et essayez d'atteindre les décideurs avec lui."),
    // negotiation
    mc("negotiation", "easy", "Qu'est-ce qu'un seuil de rupture ?", ["Le meilleur prix que vous espérez", "Le prix le plus bas ou les pires conditions que vous accepterez", "La sortie de la boutique", "Le budget du client"], 1, "En dessous, l'affaire ne vaut pas la peine."),
    mc("negotiation", "medium", "Quelle est la meilleure façon de faire une concession ?", ["La faire au début pour montrer sa bonne volonté", "L'échanger contre quelque chose : une plus grosse commande, un paiement plus rapide, un contrat plus long", "La faire chaque fois que le client fronce les sourcils", "Ne jamais faire de concession"], 1, "Échangez, ne donnez pas."),
    mc("negotiation", "medium", "Pourquoi un délai de paiement de 60 jours est-il une concession pour le vendeur ?", ["Ce n'en est pas une", "L'argent du vendeur est immobilisé et le risque d'impayé augmente", "Il augmente le prix", "Il est illégal"], 1, "Le crédit coûte de la trésorerie et du risque au vendeur."),
    num("negotiation", "hard", "Vous vendez un carton à 5 000 FCFA pour un coût de 4 250 FCFA. Un client demande 4 500 FCFA. Quelle sera votre marge par carton, en FCFA ?", 250, 0, "4 500 − 4 250 = 250 FCFA, un tiers de votre marge initiale de 750 FCFA."),
    tf("negotiation", "easy", "Mentir sur l'offre d'un autre client pour faire pression sur un acheteur est une négociation acceptable.", false, "Négocier fermement est normal ; mentir ne l'est pas."),
    scn("negotiation", "medium", "Une acheteuse veut un prix plus bas sur 100 sacs d'engrais. La livraison à son village est sur votre tournée habituelle du jeudi et ne vous coûte presque rien de plus.", "Quelle est la meilleure concession ?", ["Une baisse de prix de 15 %", "La livraison gratuite le jeudi en échange du maintien de votre prix", "De l'engrais gratuit", "Accepter un paiement dans six mois"], 1, "Offrez une concession précieuse pour elle et bon marché pour vous, et gardez votre prix."),
    scn("negotiation", "medium", "Vous avez conclu une affaire par téléphone avec une entreprise de Douala : 500 cartons à 4 800 FCFA, livraison sous 10 jours, paiement à 30 jours.", "Que devez-vous faire immédiatement ?", ["Rien jusqu'à la livraison", "Envoyer une confirmation écrite de chaque condition (bon de commande, e-mail ou WhatsApp) et demander leur confirmation ou leur bon de commande", "Augmenter la quantité", "Livrer la moitié"], 1, "Une confirmation écrite des articles, du prix, de la livraison et du paiement évite les litiges."),
    // closing
    mc("closing", "easy", "Lequel est un signal d'achat ?", ["Le client regarde l'heure et part", "Le client demande quand vous pouvez livrer", "Le client ne répond plus", "Le client dit qu'il a acheté ailleurs"], 1, "Les questions sur la livraison ou le paiement montrent que le client se prépare."),
    mc("closing", "medium", "« Vous avez A, B et C pour 480 000 FCFA, livrés vendredi. On y va ? » est une conclusion…", ["Récapitulative", "D'essai", "Une objection", "Une question de filtre"], 0, "Elle résume l'affaire et demande la décision."),
    ms("closing", "medium", "Quelles règles de crédit sont saines ? Choisissez toutes les bonnes réponses.", ["Une limite de crédit par client", "Une date d'échéance écrite sur chaque facture", "L'arrêt de tout nouveau crédit quand un client est en retard", "Le crédit à chaque nouveau client pour le gagner"], [0, 1, 2], "Le crédit est réservé aux clients connus, avec limites et échéances."),
    mc("closing", "medium", "Un client a 30 jours de retard. Quelle action est appropriée ?", ["L'humilier sur les réseaux sociaux", "Appeler poliment, convenir d'une date de paiement ou d'un plan écrit, et suspendre le nouveau crédit", "Prendre des marchandises dans sa boutique", "Oublier la dette"], 1, "Une relance ferme et polie et un plan écrit ; jamais d'actions illégales ou humiliantes."),
    tf("closing", "medium", "L'OHADA a un Acte uniforme sur les procédures simplifiées de recouvrement des créances, qu'un avocat peut utiliser quand un client refuse de payer.", true, "L'Acte uniforme de l'OHADA organise les procédures simplifiées de recouvrement et les voies d'exécution."),
    mc("closing", "easy", "Pourquoi la fidélisation compte-t-elle ?", ["Garder un client coûte en général beaucoup moins cher qu'en trouver un nouveau", "Elle ne compte pas", "La loi l'exige", "Elle augmente les prix"], 0, "Les clients fidèles apportent des ventes et des recommandations à faible coût."),
    scn("closing", "hard", "Un client de longue date de Ngaoundéré, toujours à l'heure depuis trois ans, demande 30 jours de crédit pour une commande de 900 000 FCFA à cause d'un problème de trésorerie passager. Sa limite de crédit chez vous est de 1 000 000 FCFA et il ne doit rien aujourd'hui.", "Quelle est la meilleure réponse ?", ["Refuser tout crédit", "Accepter dans sa limite, avec l'échéance et le montant par écrit, et le relancer avant l'échéance", "Lui demander le double du prix", "Accepter 120 jours sans aucun document"], 1, "Il est dans vos règles et a un bon historique : accordez le crédit, par écrit, et assurez le suivi."),
    scnMs("closing", "medium", "Vous livrez 50 sacs de riz à un nouveau client qui paie par MTN Mobile Money.", "Quelles étapes vous protègent ? Choisissez toutes les bonnes réponses.", ["Vérifier que le paiement est arrivé sur votre propre compte avant de décharger", "Remettre un reçu ou un bon de livraison avec le montant et la référence", "Accepter la capture d'écran du client comme preuve", "Noter le paiement dans votre tableau de ventes"], [0, 1, 3], "Vérifiez sur votre compte, documentez, enregistrez ; les captures peuvent être fausses."),
  ],
};
