import { check, mc, ms, num, ord, text, tf, tip } from "../../lib/program-helpers.mjs";
import { balance } from "../balance.mjs";

export default balance({
  order: 4,
  id: "marketing-pricing-distribution",
  title: "Fixer les prix en FCFA et la distribution",
  summary: "Cours 4 sur 9 du Programme Zebron Marketing et Marketing digital. Fixer les prix en FCFA avec les coûts, les marges et le seuil de rentabilité, choisir une stratégie de prix, et amener les produits aux clients par les marchés, les distributeurs et la livraison.",
  description:
    "Le prix est le seul P qui fait rentrer de l'argent. Ce cours montre comment calculer le coût, le taux de marque, la marge et le seuil de rentabilité en FCFA ; les principales stratégies de prix (coût plus marge, valeur, concurrence, pénétration, écrémage, lots, paiement échelonné) ; et comment organiser la distribution au Cameroun : grossistes des grands marchés, détaillants et kiosques, distributeurs en région, votre propre boutique, livraison à moto et par agences de voyage, et vente en ligne.\n\nToutes les entreprises et tous les chiffres des exemples sont fictifs.",
  level: "beginner",
  cover: "sky",
  outcomes: [
    "Calculer le coût unitaire, le taux de majoration, la marge et le seuil de rentabilité en FCFA",
    "Choisir une stratégie de prix adaptée à votre positionnement",
    "Utiliser remises, lots et paiements échelonnés sans détruire le bénéfice",
    "Organiser des canaux de distribution pour les clients urbains et régionaux",
    "Organiser la livraison et le paiement à la livraison en toute sécurité",
  ],
  skills: ["Fixation des prix", "Seuil de rentabilité", "Marges", "Canaux de distribution", "Logistique de livraison"],
  quiz: {
    name: "Marketing : prix et distribution",
    slug: "marketing-pricing-distribution",
    description: "Coûts, marges, seuil de rentabilité, stratégies de prix et canaux de distribution au Cameroun.",
    tags: ["marketing", "prix", "fcfa", "seuil de rentabilité", "distribution", "cameroun"],
  },
  topics: [
    { key: "costs", name: "Coûts, marges et seuil de rentabilité", description: "Coût unitaire, majoration, marge et seuil de rentabilité en FCFA." },
    { key: "strategies", name: "Stratégies de prix", description: "Coût plus marge, valeur, concurrence, pénétration, écrémage, remises et paiement échelonné." },
    { key: "distribution", name: "Distribution", description: "Canaux, intermédiaires, livraison et paiement à la livraison." },
  ],
  modules: [
    {
      id: "costs",
      title: "Coûts, marges et seuil de rentabilité",
      lessons: [
        {
          id: "costs-margins",
          title: "Coûts, majoration et marge",
          minutes: 9,
          blocks: [
            text(`
              ## Connaître ses coûts

              - Les **coûts variables** changent avec chaque unité vendue : ingrédients, emballage, frais de livraison par commande, commission de vente.
              - Les **coûts fixes** restent les mêmes quel que soit le volume du mois : loyer, salaires, abonnement d'électricité, droit de place au marché.
              - **Coût unitaire** = coût variable par unité + (coûts fixes ÷ unités vendues).

              ## Majoration et marge sont différentes

              - La **majoration** (taux de marque sur coût) est le bénéfice rapporté au **coût** : (prix − coût) ÷ coût.
              - La **marge** est le bénéfice rapporté au **prix** : (prix − coût) ÷ prix.

              > **Exemple fictif.** Une bouteille de jus de bissap maison coûte 300 FCFA à fabriquer et se vend 500 FCFA. Bénéfice par bouteille : 200 FCFA. Majoration : 200 ÷ 300 = **66,7 %**. Marge : 200 ÷ 500 = **40 %**.

              Les détaillants parlent en général de marge ; confondre les deux est une erreur courante et coûteuse.

              ## Les prix en FCFA

              Choisissez des prix faciles à payer : des montants ronds (500, 1 000, 2 500, 5 000 FCFA) évitent les problèmes de monnaie. Rappelez-vous que certains moyens de paiement ont des frais : vérifiez les frais marchands et de retrait actuels de MoMo et d'Orange Money et incluez-les dans vos coûts ou vos prix.
            `),
            tip("Notez tous vos coûts pendant un mois complet avant de fixer vos prix définitifs. Les petits coûts (transport, crédit, sachets) s'additionnent."),
            check("Un produit coûte 2 000 FCFA et se vend 2 500 FCFA. Quelle est la marge ?", ["25 %", "20 %", "50 %", "500 %"], 1, "Marge = 500 ÷ 2 500 = 20 %. (La majoration est de 25 %.)"),
            check("Situation : un couturier vend ses robes 9 000 FCFA parce que le tissu coûte 6 000 FCFA. En fin de mois, il n'a aucun bénéfice. Qu'a-t-il le plus probablement oublié ?", ["Rien", "Les coûts fixes comme le loyer, l'assistant et l'électricité", "La couleur du tissu", "Le nom des clients"], 1, "Le coût unitaire inclut une part des coûts fixes."),
          ],
        },
        {
          id: "break-even",
          title: "Le seuil de rentabilité",
          minutes: 8,
          blocks: [
            text(`
              ## Le point mort

              Le **seuil de rentabilité** (ou point mort) est le nombre d'unités à vendre pour que les recettes totales égalent les coûts totaux (ni bénéfice, ni perte).

              **Seuil en unités = coûts fixes ÷ (prix − coût variable par unité)**

              Le dénominateur, prix − coût variable, est la **contribution** par unité : ce que chaque vente apporte pour payer les coûts fixes.

              > **Exemple fictif.** *Mboppi Wax*, un atelier de couture, paie 150 000 FCFA de coûts fixes par mois (loyer, une assistante, électricité). Une robe se vend 12 000 FCFA ; le tissu, le fil et les boutons coûtent 7 000 FCFA. Contribution : 5 000 FCFA. Seuil : 150 000 ÷ 5 000 = **30 robes par mois**. Chaque robe au-delà de la 30e rapporte 5 000 FCFA de bénéfice.

              ## Utiliser le seuil de rentabilité

              - Pour tester un prix : si le seuil exige 200 ventes par mois et que vous ne pouvez en faire que 80, le plan ne marche pas.
              - Pour juger une promotion : une remise de 10 % réduit la contribution, il faut donc plus de ventes juste pour gagner autant.
              - Pour planifier les dépenses marketing : une campagne de 50 000 FCFA doit apporter au moins 50 000 ÷ contribution ventes en plus pour être remboursée.
            `),
            tip("Avant toute remise, calculez combien de ventes supplémentaires il faut juste pour rester au même niveau."),
            check("Coûts fixes 100 000 FCFA par mois, prix 2 000 FCFA, coût variable 1 500 FCFA. Quel est le seuil de rentabilité ?", ["50 unités", "200 unités", "67 unités", "500 unités"], 1, "100 000 ÷ (2 000 − 1 500) = 200 unités."),
            check("Situation : coûts fixes 200 000 FCFA par mois, prix 5 000 FCFA, coût variable 3 000 FCFA. Vous pouvez fabriquer au plus 80 unités par mois. Quelle est la meilleure conclusion ?", ["Le plan fonctionne", "Le seuil est de 100 unités, au-dessus de votre capacité : changez le prix, les coûts ou la capacité", "Le seuil est de 40 unités", "Le bénéfice est garanti"], 1, "200 000 ÷ 2 000 = 100 unités, plus que ce que vous pouvez fabriquer."),
          ],
        },
      ],
    },
    {
      id: "strategies",
      title: "Stratégies de prix",
      lessons: [
        {
          id: "pricing-methods",
          title: "Coût, valeur et concurrence",
          minutes: 8,
          blocks: [
            text(`
              ## Trois points de départ

              - **Coût plus marge** : coût unitaire + une majoration choisie. Simple et sûr, mais ignore ce que les clients sont prêts à payer.
              - **Prix selon la concurrence** : se placer près des prix des concurrents. Courant sur les marchés où les acheteurs comparent d'étal en étal.
              - **Prix selon la valeur** : fixer le prix selon la valeur perçue par le client. Le plus rentable quand vous avez un vrai point de différence (rapidité, garantie, qualité, commodité).

              Bonne pratique : les coûts fixent le **plancher**, la valeur pour le client fixe le **plafond**, et les concurrents montrent où vous vous situez entre les deux.

              ## Stratégies de lancement

              - **Prix de pénétration** : commencer bas pour gagner vite beaucoup de clients (utile quand les clients sont sensibles au prix et que le volume réduit vos coûts). Difficile à augmenter ensuite.
              - **Écrémage** : commencer haut pour les premiers acheteurs, puis baisser (technologies nouvelles, produits uniques).

              ## Prix psychologiques et marchandage

              Un prix de 4 900 FCFA paraît plus bas que 5 000 FCFA, mais sur les marchés en espèces il pose des problèmes de monnaie ; beaucoup de vendeurs camerounais préfèrent les chiffres ronds. Là où le marchandage est attendu (marchés), les vendeurs partent souvent au-dessus de leur prix visé ; en boutique et en ligne, des **prix fixes et affichés** créent la confiance et font gagner du temps.
            `),
            tip("Si les clients ne négocient jamais et disent toujours oui tout de suite, votre prix est peut-être trop bas."),
            check("Une nouvelle application de données mobiles démarre avec des prix très bas pour gagner vite beaucoup d'utilisateurs. Quelle stratégie est-ce ?", ["L'écrémage", "Le prix de pénétration", "Le coût plus marge", "Le prix premium"], 1, "Commencer bas pour croître vite, c'est le prix de pénétration."),
            check("Situation : votre livraison est la plus rapide de la ville et les clients l'adorent. Les concurrents facturent 1 000 FCFA ; vous aussi. Quelle est la meilleure approche de prix ?", ["Baisser à 700 FCFA", "Prix selon la valeur : tester un prix un peu plus élevé pour une rapidité garantie", "Copier ce que font les rivaux", "La rendre gratuite"], 1, "Un vrai point de différence justifie un prix selon la valeur."),
          ],
        },
        {
          id: "discounts-instalments",
          title: "Remises, lots et paiement échelonné",
          minutes: 7,
          blocks: [
            text(`
              ## Les remises

              Utilisez les remises avec un but (écouler un vieux stock, récompenser la fidélité, faire essayer) et une **date limite**. Des remises permanentes apprennent aux clients à attendre et abîment votre marque.

              ## Lots et prix de quantité

              - **Lots** : un téléphone + une coque + un protège-écran à un seul prix ; un « pack rentrée scolaire ».
              - **Prix de quantité** : un prix unitaire plus bas pour les grossistes ou au carton.

              ## Paiement échelonné et paiement à l'usage

              Beaucoup de clients camerounais ne peuvent pas payer une grosse somme d'un coup. Les paiements échelonnés (frais de scolarité en trois fois, un kit solaire payé chaque jour ou chaque semaine par mobile money) ouvrent le marché à plus d'acheteurs. Écrivez clairement le plan : prix total, nombre et dates des paiements, ce qui se passe en cas de retard. Les frais cachés détruisent la confiance et peuvent enfreindre les règles de protection du consommateur.

              ## Promesses de prix et honnêteté

              Affichez le prix complet, livraison comprise, avant que le client paie. Les faux « avant 50 000 FCFA, maintenant 20 000 FCFA » sont malhonnêtes et nuisent à la marque.
            `),
            tip("Au lieu de baisser le prix, ajoutez de la valeur : livraison gratuite dans votre zone, un petit cadeau, une garantie plus longue."),
            check("Qu'est-ce qui rend un plan de paiement échelonné digne de confiance ?", ["Ne pas mentionner le prix total", "Un total écrit, des dates de paiement et des règles de retard claires", "Changer le montant chaque mois sans prévenir", "Ne l'expliquer qu'après le premier paiement"], 1, "Des conditions claires et écrites créent la confiance."),
            check("Situation : des parents ne peuvent pas payer 90 000 FCFA d'un coup pour une formation en septembre. Quelle est la meilleure offre ?", ["Une remise permanente de 50 %", "Trois paiements écrits de 30 000 FCFA par MoMo ou Orange Money, à des dates claires", "Paiement seulement en espèces en une fois", "Aucune offre"], 1, "Le paiement échelonné ouvre le marché tout en gardant le prix."),
          ],
        },
      ],
    },
    {
      id: "distribution",
      title: "Distribution",
      lessons: [
        {
          id: "channels",
          title: "Les canaux de distribution au Cameroun",
          minutes: 8,
          blocks: [
            text(`
              ## Niveaux de canal

              - **Direct** (niveau zéro) : producteur → client (votre boutique, commandes WhatsApp, porte-à-porte).
              - **Un niveau** : producteur → détaillant → client (supermarchés, boutiques, kiosques).
              - **Deux niveaux** : producteur → grossiste → détaillant → client. Typique des biens de consommation : les grossistes des marchés de Douala approvisionnent les détaillants de tout le pays.
              - **Trois niveaux** : un agent ou distributeur régional entre le producteur et le grossiste.

              Chaque intermédiaire prend une marge mais apporte de la valeur : stock, crédit, transport, des clients que vous n'atteindriez jamais seul.

              ## Intensité

              - **Intensive** : partout où c'est possible (savon, crédit téléphonique, boissons).
              - **Sélective** : quelques points de vente choisis (électronique, vêtements de marque).
              - **Exclusive** : un seul revendeur par zone (motos, certains produits de luxe).

              ## Travailler avec des distributeurs

              Mettez par écrit : prix et marges, conditions de crédit, commandes minimales, zone, retours, et votre soutien (affiches, formation, échantillons). Rendez-leur visite régulièrement ; un distributeur vend la marque qu'il voit le plus souvent.
            `),
            tip("Les petits commerçants choisissent souvent ce qu'ils stockent selon les conditions de crédit et la vitesse de vente du produit, pas selon la publicité."),
            check("Vendre du crédit téléphonique dans le plus grand nombre possible de kiosques et de boutiques, c'est…", ["La distribution exclusive", "La distribution sélective", "La distribution intensive", "La distribution directe"], 2, "Une large disponibilité partout, c'est la distribution intensive."),
            check("Situation : vous voulez placer votre jus dans beaucoup de petites boutiques de Bafoussam, mais vous ne pouvez pas toutes les visiter. Quel est le meilleur choix de canal ?", ["Vendre seulement depuis votre cuisine de Douala", "Travailler avec un distributeur local, avec un accord écrit", "Une distribution exclusive dans une seule boutique", "Arrêter de vendre là-bas"], 1, "Un intermédiaire apporte une portée que vous ne pouvez pas construire seul."),
          ],
        },
        {
          id: "delivery",
          title: "Livraison et paiement à la livraison",
          minutes: 7,
          blocks: [
            text(`
              ## Le dernier kilomètre

              En ville, les coursiers à moto et les services de livraison transportent la plupart des petites commandes. Entre les villes, les agences de voyage et de cars transportent souvent les colis. Fixez des zones et des frais de livraison clairs (par exemple : Akwa et Bonanjo, Bonamoussadi, Makepe, les PK) et des délais que vous pouvez tenir.

              ## Le paiement à la livraison

              Le paiement à la livraison réduit le risque de l'acheteur mais augmente le vôtre : commandes refusées, trajets perdus, manipulation d'espèces. Bonnes pratiques :

              - confirmez chaque commande par appel ou WhatsApp avant l'envoi ;
              - demandez un petit acompte par mobile money pour les commandes lointaines ou sur mesure ;
              - laissez le livreur encaisser par MoMo ou Orange Money pour éviter de transporter des espèces ;
              - enregistrez chaque livraison : commande, livreur, heure, montant, référence du paiement.

              ## Stock et disponibilité

              Une rupture de stock fait perdre des ventes et des clients au profit des concurrents. Suivez ce qui se vend, recommandez avant d'être à court, et dites honnêtement aux clients quand un article n'est pas disponible et quand il reviendra.
            `),
            tip("Suivez votre taux de refus (commandes refusées à la porte). S'il est élevé, améliorez la confirmation des commandes ou demandez des acomptes."),
            check("Qu'est-ce qui réduit les commandes refusées en paiement à la livraison ?", ["Envoyer les commandes sans les confirmer", "Confirmer chaque commande par appel ou WhatsApp avant l'envoi", "Augmenter les frais de livraison sans prévenir", "Changer de livreur chaque jour"], 1, "La confirmation écarte les commandes fantaisistes ou hésitantes."),
            check("Situation : 30 % de vos commandes payables à la livraison sont refusées à la porte. Quel est le meilleur changement ?", ["Arrêter de livrer", "Confirmer chaque commande par appel ou WhatsApp, et demander un petit acompte pour les zones éloignées", "Doubler les prix", "Changer de livreur chaque jour"], 1, "La confirmation et les acomptes réduisent les refus."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("costs", "easy", "Lequel est un coût fixe pour une petite boutique ?", ["L'emballage de chaque article vendu", "Le loyer mensuel", "Les frais de livraison par commande", "Les ingrédients"], 1, "Le loyer ne change pas avec le nombre d'unités vendues."),
    num("costs", "medium", "Un produit coûte 400 FCFA et se vend 600 FCFA. Quelle est la majoration en pourcentage ?", 50, 0.5, "Majoration = (600 − 400) ÷ 400 = 50 %."),
    num("costs", "medium", "Un produit coûte 400 FCFA et se vend 500 FCFA. Quelle est la marge en pourcentage ?", 20, 0.5, "Marge = (500 − 400) ÷ 500 = 20 %."),
    num("costs", "medium", "Les coûts fixes sont de 240 000 FCFA par mois. Un produit se vend 3 000 FCFA et son coût variable est de 1 800 FCFA. Combien d'unités faut-il vendre pour atteindre le seuil de rentabilité ?", 200, 0, "Contribution = 1 200 FCFA ; 240 000 ÷ 1 200 = 200 unités."),
    mc("costs", "medium", "Qu'est-ce que la contribution par unité ?", ["Le prix moins le coût variable par unité", "Le prix plus le coût fixe", "Les coûts fixes divisés par le prix", "La taxe sur chaque unité"], 0, "La contribution paie les coûts fixes, puis le bénéfice."),
    tf("costs", "medium", "La majoration et la marge d'un même produit ont toujours le même pourcentage.", false, "La majoration divise le bénéfice par le coût ; la marge par le prix, donc la majoration est plus élevée."),
    num("costs", "hard", "Une campagne coûte 60 000 FCFA. Chaque vente supplémentaire rapporte une contribution de 1 500 FCFA. Combien de ventes supplémentaires faut-il juste pour rembourser la campagne ?", 40, 0, "60 000 ÷ 1 500 = 40 ventes supplémentaires."),
    mc("costs", "medium", "Pourquoi beaucoup de vendeurs camerounais préfèrent-ils des prix ronds comme 1 000 ou 5 000 FCFA ?", ["La loi interdit les autres prix", "Ils évitent les problèmes de monnaie en espèces", "Ils sont toujours plus rentables", "Le mobile money n'accepte que des montants ronds"], 1, "Les montants ronds facilitent les paiements en espèces."),
    mc("strategies", "easy", "Le prix « coût plus marge » consiste à…", ["Copier les prix des concurrents", "Ajouter une majoration choisie au coût unitaire", "Fixer le prix selon ce que le client valorise", "Commencer haut et baisser ensuite"], 1, "Coût plus marge = coût + majoration."),
    mc("strategies", "medium", "Selon les bonnes pratiques, qu'est-ce qui fixe le plafond du prix ?", ["Vos coûts", "La valeur perçue par les clients", "Les impôts", "Le concurrent le moins cher"], 1, "Les coûts fixent le plancher ; la valeur perçue fixe le plafond."),
    mc("strategies", "medium", "Un nouveau gadget unique est lancé à un prix élevé pour les premiers acheteurs, puis baissé plus tard. C'est…", ["Le prix de pénétration", "L'écrémage", "La vente en lot", "Le coût plus marge"], 1, "L'écrémage prend d'abord les prix élevés aux premiers acheteurs."),
    mc("strategies", "medium", "Quel est le principal risque du prix de pénétration ?", ["Les clients n'achètent jamais", "Il est difficile d'augmenter les prix ensuite", "Il est illégal", "Il n'a besoin d'aucun client"], 1, "Les clients restent attachés au prix bas du lancement."),
    ms("strategies", "medium", "Quelles sont de bonnes raisons d'offrir une remise ? Plusieurs réponses possibles.", ["Écouler un vieux stock", "Récompenser les clients fidèles", "Faire essayer de nouveaux clients, avec une date limite", "Tous les jours, pour toujours, sans raison"], [0, 1, 2], "Les remises permanentes apprennent aux clients à attendre."),
    mc("strategies", "medium", "Un « pack rentrée scolaire » avec un cartable, des cahiers et des stylos à un seul prix est un exemple de…", ["Vente en lot", "Écrémage", "Distribution exclusive", "Coût fixe"], 0, "Plusieurs produits vendus ensemble à un seul prix, c'est un lot."),
    tf("strategies", "medium", "Le paiement échelonné peut ouvrir un marché aux clients qui ne peuvent pas payer une grosse somme d'un coup.", true, "Payer en plusieurs fois rend les gros achats possibles."),
    mc("strategies", "hard", "Les clients acceptent toujours votre prix tout de suite et ne négocient jamais. Que peut-on en penser ?", ["Votre prix est trop élevé", "Votre prix est peut-être trop bas", "Vous devez arrêter de vendre", "Vos coûts sont trop élevés"], 1, "L'absence totale de résistance signifie souvent que vous laissez de l'argent sur la table."),
    mc("strategies", "hard", "Quelle pratique est malhonnête et nuit à la marque ?", ["Afficher le prix complet avec la livraison avant le paiement", "Un faux « avant 50 000, maintenant 20 000 FCFA »", "Un prix de lot clair", "Une date limite sur une vraie promotion"], 1, "Les faux prix de référence trompent les clients."),
    ord("distribution", "medium", "Remettez dans l'ordre un canal à deux niveaux pour des biens de consommation.", ["Producteur", "Grossiste", "Détaillant", "Client"], "Les biens vont du producteur au grossiste, puis au détaillant et au client."),
    mc("distribution", "easy", "Vendre par vos propres commandes WhatsApp et livrer vous-même, c'est…", ["Un canal direct (niveau zéro)", "Un canal à deux niveaux", "La distribution exclusive", "Le commerce de gros"], 0, "Pas d'intermédiaire : un canal direct."),
    mc("distribution", "medium", "Une marque de motos donne à un seul revendeur le droit exclusif de vendre à Bafoussam. C'est…", ["La distribution intensive", "La distribution sélective", "La distribution exclusive", "La distribution directe"], 2, "Un revendeur par zone, c'est la distribution exclusive."),
    ms("distribution", "medium", "Que faut-il mettre par écrit avec un distributeur ? Plusieurs réponses possibles.", ["Les prix et les marges", "Les conditions de crédit", "La zone et les retours", "Les mots de passe personnels du distributeur"], [0, 1, 2], "Mettez par écrit les conditions commerciales, jamais des identifiants personnels."),
    mc("distribution", "medium", "Quelle valeur apportent les grossistes des grands marchés de Douala ?", ["Aucune : ils prennent seulement une marge", "Ils gardent du stock, accordent du crédit et atteignent les détaillants de tout le pays", "Ils conçoivent le produit", "Ils fixent les prix de l'État"], 1, "Les intermédiaires apportent stock, crédit, transport et portée."),
    mc("distribution", "medium", "Pour une commande lointaine ou sur mesure payable à la livraison, qu'est-ce qui réduit le risque du vendeur ?", ["Demander un petit acompte par mobile money", "Envoyer sans aucun contact", "Doubler le prix", "Refuser toutes les commandes"], 0, "Un acompte montre l'engagement et couvre une partie du coût."),
    tf("distribution", "medium", "Enregistrer pour chaque livraison le livreur, l'heure, le montant et la référence du paiement aide à éviter les pertes et les litiges.", true, "Les enregistrements rendent les problèmes traçables."),
    mc("distribution", "hard", "Beaucoup de commandes sont refusées à la porte. Que faut-il vérifier d'abord ?", ["Si les commandes sont confirmées avant l'envoi", "La couleur du logo", "L'âge du livreur", "Le nombre d'abonnés"], 0, "Une confirmation insuffisante est la cause habituelle des refus."),
    mc("costs", "hard", "Situation : une promotion fait passer votre prix de 2 000 à 1 800 FCFA. Le coût variable est de 1 200 FCFA. Avant, vous vendiez 300 unités. Combien devez-vous en vendre pour garder la même contribution totale ?", ["300", "400", "360", "450"], 1, "Avant : 300 × 800 = 240 000. Après : 600 par unité, donc 240 000 ÷ 600 = 400 unités."),
    mc("strategies", "hard", "Situation : une nouvelle application d'économie de données arrive sur un marché d'étudiants sensibles au prix, et ses coûts baissent quand le nombre d'utilisateurs augmente. Quelle stratégie de prix de lancement convient le mieux ?", ["L'écrémage", "Le prix de pénétration", "Le prix premium", "Aucun prix"], 1, "Des acheteurs sensibles au prix et des coûts qui baissent favorisent la pénétration."),
    mc("strategies", "medium", "Situation : votre boutique affiche « -50 % » toute l'année. Les clients refusent maintenant de payer le prix normal. Que s'est-il passé ?", ["Les clients se sont enrichis", "Les remises permanentes ont appris aux clients à attendre et ont abîmé la marque", "Les prix sont trop bas", "Rien"], 1, "Les remises ont besoin d'un but et d'une date limite."),
    mc("distribution", "hard", "Situation : vous vendez des motos et voulez un bon service après-vente dans chaque ville. Quelle intensité de distribution convient le mieux ?", ["Intensive : chaque kiosque", "Des revendeurs exclusifs ou sélectionnés capables d'assurer le service", "Les vendeurs ambulants", "Seulement en ligne"], 1, "Les produits complexes ont besoin de revendeurs choisis capables d'assurer le service."),
    mc("distribution", "medium", "Situation : un livreur montre la capture d'écran MoMo d'un client et veut remettre une commande de 60 000 FCFA. Que doit-il faire ?", ["La remettre", "Attendre que le paiement apparaisse sur le compte de l'entreprise", "Prendre des espèces à la place et les garder", "Annuler la commande"], 1, "Les captures d'écran peuvent être falsifiées ; vérifiez le compte."),
  ],
});
