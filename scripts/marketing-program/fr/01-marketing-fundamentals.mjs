import { check, courseVideo, forLanguage, mc, ms, ord, text, tip } from "../../lib/program-helpers.mjs";
import { scenarioGuideLesson } from "../../lib/scenario-guide.mjs";

const { tf, scenarioCheck, scn } = forLanguage("fr");

export default {
  order: 1,
  id: "marketing-fundamentals-cameroon",
  title: "Les fondamentaux du marketing et le marché camerounais",
  summary: "Cours 1 sur 9 du Programme Zebron Marketing et Marketing digital. Comment répondre aux mises en situation, ce qu'est le marketing, comment les clients décident, et comment fonctionne le marché camerounais : commerce formel et informel, Douala et Yaoundé, deux langues et le mobile money.",
  description:
    "Commencez ici. Ce cours explique ce qu'est vraiment le marketing (bien plus que la publicité), les idées de base que tout marketeur utilise (besoins, désirs, demande, valeur, échange), comment les gens décident d'acheter, et comment fonctionne le marché au Cameroun : secteurs formel et informel, grands marchés de Douala et de Yaoundé, publics bilingues français et anglais, mobile money et achats sur WhatsApp.\n\nIl commence par un court guide sur **la manière de répondre aux mises en situation** : beaucoup de questions de ce programme décrivent une situation réelle avec un objectif, un budget en FCFA et des limites, et demandent la *meilleure* réponse, pas seulement une réponse juste.\n\nToutes les entreprises et personnes des exemples sont fictives.",
  level: "beginner",
  cover: "sunrise",
  outcomes: [
    "Répondre aux mises en situation avec une méthode claire : objectif, contraintes, élimination, meilleur choix",
    "Expliquer ce qu'est le marketing et en quoi il diffère de la vente et de la publicité",
    "Utiliser les notions de base : besoins, désirs, demande, valeur, satisfaction et échange",
    "Décrire les étapes que traverse un client avant et après l'achat",
    "Décrire les principales caractéristiques du marché camerounais et ce qu'elles impliquent pour un marketeur",
    "Expliquer le rôle d'un chargé de marketing ou de prospection dans une entreprise en croissance",
  ],
  skills: ["Notions de marketing", "Valeur client", "Comportement d'achat", "Marché camerounais", "Métiers du marketing"],
  quiz: {
    name: "Marketing : fondamentaux et marché camerounais",
    slug: "marketing-fundamentals-cameroon",
    description: "Notions de base du marketing, comportement d'achat et marché camerounais.",
    tags: ["marketing", "cameroun", "fondamentaux", "valeur client", "comportement d'achat"],
  },
  topics: [
    { key: "basics", name: "Ce qu'est le marketing", description: "Besoins, désirs, valeur, échange et orientations marketing." },
    { key: "buyers", name: "Comment les clients décident", description: "Le processus d'achat et ce qui l'influence." },
    { key: "cameroon", name: "Le marché camerounais", description: "Commerce formel et informel, villes, langues, mobile money et rôle du marketeur." },
  ],
  modules: [
    {
      id: "basics",
      title: "Ce qu'est le marketing",
      lessons: [
        {
          id: "welcome-video",
          title: "Bienvenue dans le programme",
          minutes: 2,
          blocks: [courseVideo("zebron-marketing-welcome-fr.mp4", "Bienvenue dans le programme Marketing et Marketing digital (1 minute). Vidéo réalisée avec une voix IA."), check("Que faut-il pour obtenir le certificat du programme ?", ["Regarder seulement cette vidéo", "Terminer les neuf cours et réussir l'examen final", "Payer des frais à la fin", "Terminer seulement le cours 1"], 1, "Le certificat demande les neuf cours et la réussite de l'examen final dans le Test Center.")],
        },
        scenarioGuideLesson("fr"),
        {
          id: "what-is-marketing",
          title: "Le marketing, c'est créer de la valeur pour les clients",
          minutes: 8,
          blocks: [
            text(`
              ## Plus que de la publicité

              Beaucoup pensent que le marketing, ce sont les affiches, les spots radio et les publications Facebook. Ce n'est que la **promotion**, une petite partie. Le **marketing**, c'est tout le travail qui consiste à comprendre ce dont les clients ont besoin, à créer une offre qui répond mieux à ce besoin que les autres choix, à la rendre facile à trouver et à acheter, à la faire connaître, et à garder les clients satisfaits pour qu'ils reviennent et vous recommandent.

              Une définition simple : **le marketing consiste à créer, communiquer et livrer de la valeur aux clients, de façon rentable pour l'entreprise.**

              ## Les notions de base

              - **Besoins** : exigences humaines de base : se nourrir, être en sécurité, appartenir à un groupe, être respecté, apprendre.
              - **Désirs** : la forme précise que prend un besoin, selon la culture et le revenu. La faim est un besoin ; *un plat de ndolé avec du plantain* est un désir.
              - **Demande** : un désir accompagné de la capacité et de la volonté de payer.
              - **Valeur** : ce que le client reçoit (avantages) comparé à ce que cela lui coûte (argent, temps, effort, risque).
              - **Satisfaction** : à quel point l'expérience correspond à ce que le client attendait.
              - **Échange** : le client donne quelque chose (souvent de l'argent) et reçoit quelque chose qui a plus de valeur pour lui.
            `),
            text(`
              ## C'est le client qui décide de la valeur

              Une course en moto-taxi à travers Douala aux heures de pointe peut valoir plus, pour une infirmière en retard pour sa garde, qu'un taxi climatisé coincé dans les embouteillages. Ce n'est pas l'entreprise qui décide de la valeur : **c'est le client**, en comparant votre offre à ses autres choix, y compris celui de ne rien faire.

              > **Exemple fictif.** *Ndolé Express*, une petite cuisine d'Akwa à Douala, ne vendait qu'au comptoir. La propriétaire a remarqué que les employés de bureau avaient peu de temps à midi. Elle a commencé à prendre les commandes sur WhatsApp jusqu'à 11 h et à livrer avant 12 h 30, avec paiement par MTN MoMo ou Orange Money. Même nourriture, plus de valeur : le client gagne du temps et de l'effort.
            `),
            tip("Quand vous présentez votre produit, parlez de l'avantage pour le client (« votre déjeuner au bureau en 30 minutes »), pas seulement de ses caractéristiques (« nous cuisinons du ndolé »)."),
            check("Quelle phrase décrit le mieux le marketing ?", ["Uniquement la publicité à la radio et sur les réseaux sociaux", "Créer, communiquer et livrer de la valeur aux clients de façon rentable", "Vendre le plus possible quels que soient les besoins du client", "Fixer le prix le plus bas du marché"], 1, "La promotion n'est qu'une partie ; le marketing couvre toute la valeur que reçoit le client."),
            scenarioCheck("une vendeuse de jus à Bonamoussadi vend des bouteilles à 500 FCFA à son étal. Les employés de bureau voisins disent n'avoir pas le temps de venir. Son budget est faible.", "Quelle est la meilleure première action ?", ["Baisser le prix à 300 FCFA", "Prendre les commandes sur WhatsApp et livrer les bureaux à midi", "Imprimer des panneaux publicitaires coûteux", "Changer la recette du jus"], 1, "Le problème est le temps et la commodité, pas le prix ni le goût. La livraison ajoute de la valeur pour un faible coût."),
          ],
        },
        {
          id: "marketing-orientations",
          title: "Les façons de voir le marché",
          minutes: 7,
          blocks: [
            text(`
              ## Cinq orientations

              | Orientation | L'entreprise croit que… | Risque |
              | --- | --- | --- |
              | **Production** | Les clients veulent ce qui est bon marché et disponible. | Ignore ce que les clients veulent vraiment. |
              | **Produit** | Les clients veulent la meilleure qualité et le plus de fonctions. | Un excellent produit que personne n'a demandé (« myopie marketing »). |
              | **Vente** | Il faut pousser fort les clients à acheter. | Ventes uniques, clients mécontents, mauvais bouche-à-oreille. |
              | **Marketing** | Il faut découvrir les besoins des clients et y répondre mieux que les concurrents. | Demande de la recherche et de la patience. |
              | **Marketing sociétal** | Servir les clients *et* le bien à long terme de la société. | Demande un vrai engagement, pas des slogans. |

              ## Pourquoi l'orientation marketing l'emporte

              Garder un client coûte en général moins cher que d'en trouver un nouveau, et les clients satisfaits en amènent d'autres. Au Cameroun, où le **bouche-à-oreille** dans les familles, les églises, les *tontines* (njangi) et les groupes WhatsApp circule vite, un seul client déçu peut en parler à des centaines de personnes en une journée.
            `),
            tip("La vente part de ce que vous avez ; le marketing part de ce dont le client a besoin."),
            check("Une entreprise fabrique un téléphone très avancé sans jamais demander aux clients ce dont ils ont besoin. De quelle orientation s'agit-il ?", ["Marketing", "Produit", "Marketing sociétal", "Vente"], 1, "Se concentrer sur les fonctions du produit sans connaître le client, c'est l'orientation produit."),
            scenarioCheck("le patron d'un magasin de chaussures demande à son personnel de pousser chaque client à acheter l'ancien stock, quelle que soit sa pointure. Les ventes montent ce mois-ci, mais les plaintes aussi.", "Quel est le meilleur conseil ?", ["Continuer à pousser : les ventes montent", "Aider les clients à trouver ce qui correspond à leur besoin, et écouler l'ancien stock avec une offre honnête", "Ne plus jamais vendre l'ancien stock", "Cacher les plaintes"], 1, "L'orientation vente gagne une fois et perd des clients ; répondez aux besoins et écoulez le stock honnêtement."),
          ],
        },
      ],
    },
    {
      id: "buyers",
      title: "Comment les clients décident",
      lessons: [
        {
          id: "buying-process",
          title: "Le processus d'achat",
          minutes: 8,
          blocks: [
            text(`
              ## Cinq étapes

              1. **Reconnaissance du besoin** : le client remarque un problème (« la batterie de mon téléphone est vide à midi »).
              2. **Recherche d'information** : il demande à des amis, regarde sur Facebook, visite une boutique, pose la question dans un groupe WhatsApp.
              3. **Évaluation des solutions** : il compare marques, prix, garantie, lieu d'achat.
              4. **Décision d'achat** : il choisit, mais peut encore changer d'avis (l'avis d'un ami, une surprise sur le prix, pas de monnaie sur un billet de 10 000 FCFA, réseau mobile money en panne).
              5. **Comportement après l'achat** : satisfait ou non ; il recommande, se plaint, rapporte le produit ou se tait.

              Le marketing agit à **chaque** étape : faire prendre conscience du besoin, être facile à trouver pendant la recherche, se démarquer dans la comparaison, lever les obstacles au moment de l'achat et assurer le suivi ensuite.

              ## Faible et forte implication

              Un sachet d'eau ou du crédit téléphonique s'achète vite, par habitude. Une moto, une école pour un enfant ou un terrain à Yaoundé sont des achats à **forte implication** : longue recherche, beaucoup d'avis, discussions en famille. Prévoyez plus d'information, de preuves et de patience pour ces produits.
            `),
            tip("Le doute après un gros achat est normal. Un message de remerciement et une prise de nouvelles quelques jours plus tard le réduisent et rapportent des recommandations."),
            check("Un client compare trois marques de lampe solaire selon le prix et la garantie. Quelle étape est-ce ?", ["Reconnaissance du besoin", "Évaluation des solutions", "Comportement après l'achat", "Décision d'achat"], 1, "Comparer les options, c'est l'étape d'évaluation."),
            scenarioCheck("des clients s'intéressent à vos kits solaires sur WhatsApp mais ne répondent plus quand on leur demande de payer d'avance les 150 000 FCFA à un numéro qu'ils ne connaissent pas.", "Quel est le meilleur changement ?", ["Ne plus répondre sur WhatsApp", "Proposer le paiement à la livraison ou un petit acompte, avec l'adresse de la boutique et un reçu", "Augmenter le prix", "Demander un paiement par chèque bancaire"], 1, "L'obstacle est le risque au moment de l'achat ; réduisez-le."),
          ],
        },
        {
          id: "influences",
          title: "Ce qui influence les acheteurs",
          minutes: 7,
          blocks: [
            text(`
              ## Quatre groupes d'influences

              - **Culturelles** : culture, région, langue, religion. Les goûts alimentaires diffèrent entre le Littoral, l'Ouest et le Nord ; le français et l'anglais déterminent la façon de chercher et de lire.
              - **Sociales** : famille, amis, communauté et leaders d'opinion. Dans beaucoup de familles camerounaises, les gros achats se décident ensemble, et les aînés, les pasteurs ou les commerçants respectés influencent les choix.
              - **Personnelles** : âge, métier, revenu, mode de vie. Un étudiant à Buea et un fonctionnaire à Yaoundé n'achètent pas de la même façon.
              - **Psychologiques** : motivation, perception, croyances et expériences passées (la confiance se construit lentement et se perd vite).

              ## Confiance et risque

              Beaucoup d'acheteurs craignent les contrefaçons, la mauvaise qualité ou de payer une commande en ligne qui n'arrive jamais. C'est pourquoi le **paiement à la livraison en espèces ou par mobile money**, des avis visibles, une vraie adresse, un numéro qui répond et des règles de retour claires font tous augmenter les ventes.
            `),
            tip("Demandez aux nouveaux clients : « Comment avez-vous entendu parler de nous ? » La réponse montre quelles influences comptent le plus."),
            check("Une jeune femme achète une crème parce que la responsable de sa chorale la lui recommande. Quelle influence est la plus forte ?", ["Sociale (leader d'opinion)", "Psychologique (mémoire)", "Économique (taux de change)", "Technologique"], 0, "Les recommandations de personnes respectées sont des influences sociales."),
            scenarioCheck("vous lancez une crème pour les femmes de 25 à 40 ans à Yaoundé. Votre étude montre qu'elles font plus confiance aux conseils des femmes de leurs groupes d'église qu'aux publicités.", "Avec 100 000 FCFA, quel est le meilleur usage ?", ["Un seul spot radio", "Des échantillons gratuits et une courte présentation aux groupes de femmes des églises, avec l'accord des responsables", "Des affiches dans une école de garçons", "Une publicité à la télévision"], 1, "L'influence sociale est la plus forte ici ; utilisez-la avec respect."),
          ],
        },
      ],
    },
    {
      id: "cameroon",
      title: "Le marché camerounais",
      lessons: [
        {
          id: "cameroon-market",
          title: "Les caractéristiques du marché camerounais",
          minutes: 9,
          blocks: [
            text(`
              ## Formel et informel

              Une grande partie du commerce se fait dans le **secteur informel** : étals de marché, vendeurs ambulants (*sauveteurs*), petits kiosques, couturiers, mécaniciens et activités à domicile, souvent sans marque déposée ni site web. Le secteur formel comprend les supermarchés, les banques, les opérateurs télécoms, les écoles et les entreprises enregistrées. Un marketeur au Cameroun doit toucher **les deux** : les entreprises formelles sont des clients et des partenaires ; les commerçants informels sont souvent vos distributeurs et vos clients.

              ## Villes et régions

              **Douala** est la capitale économique et le principal port : grands marchés (Marché Central, Mboppi, Sandaga, Ndokoti), circulation dense, commerce rapide. **Yaoundé**, la capitale politique, compte beaucoup de fonctionnaires, d'universités et d'ambassades (marchés Mokolo, Mfoundi). Les autres villes (Bafoussam, Garoua, Bamenda, Buea, Limbe, Kribi) et les zones rurales ont d'autres revenus, langues et habitudes. Un message qui marche à Bonapriso ne marchera pas forcément à Garoua.

              ## Deux langues officielles

              Le français et l'anglais sont tous deux langues officielles ; la majorité parle français, et les régions du Nord-Ouest et du Sud-Ouest sont surtout anglophones. Beaucoup parlent aussi des langues locales et le pidgin. Choisissez la langue de chaque campagne **selon son public**, et pour les campagnes nationales, produisez les deux.
            `),
            text(`
              ## Mobile money et WhatsApp

              **MTN Mobile Money (MoMo)** et **Orange Money** sont les moyens par lesquels beaucoup de gens paient, épargnent et envoient de l'argent, même sans compte bancaire. Un tunnel de vente au Cameroun se termine souvent par « payez par MoMo ou Orange Money » ou « payez à la livraison », pas par un formulaire de carte bancaire.

              **WhatsApp** est le principal canal pour parler aux entreprises : les gens y demandent les prix, voient les photos des produits, envoient des notes vocales et confirment leurs commandes. Facebook est très utilisé pour découvrir des entreprises ; TikTok progresse vite chez les jeunes.

              ## Données et téléphones

              Beaucoup utilisent des téléphones Android bon marché et achètent la connexion par petits forfaits. Les vidéos lourdes et les sites lents leur coûtent de l'argent. Des images légères, des vidéos courtes, un texte clair et des pages rapides touchent plus de monde.
            `),
            tip("Prévoyez les deux mondes : un catalogue WhatsApp et le mobile money pour la plupart des clients, une facture et un virement pour les entreprises."),
            check("Pourquoi beaucoup de ventes en ligne au Cameroun se terminent-elles par le mobile money ou le paiement à la livraison ?", ["Le paiement par carte est interdit", "Beaucoup de clients paient par MoMo ou Orange Money et veulent éviter les risques avec des vendeurs inconnus", "Le mobile money est gratuit pour tous", "Les banques refusent les boutiques en ligne"], 1, "Le mobile money est très utilisé, et payer à la livraison réduit le risque pour l'acheteur."),
            scenarioCheck("une entreprise de Douala veut vendre des cartables à Bamenda, Buea et Douala en août.", "Quel plan est le meilleur ?", ["Des publicités uniquement en français", "Des messages en français et en anglais, le mobile money et le paiement à la livraison, lancés avant la rentrée", "Un site uniquement en anglais avec paiement par carte", "Attendre novembre"], 1, "La langue, les habitudes de paiement et le calendrier comptent tous."),
          ],
        },
        {
          id: "marketer-role",
          title: "Le chargé de marketing et de prospection",
          minutes: 6,
          blocks: [
            text(`
              ## En quoi consiste le travail

              Dans une entreprise en croissance, un chargé de marketing ou de prospection :

              - trouve et visite des clients et partenaires potentiels (écoles, églises, entreprises, associations) ;
              - représente la marque lors d'événements, sur les marchés et dans les foires ;
              - publie et répond sur les réseaux sociaux et WhatsApp ;
              - recueille les avis et les coordonnées (avec autorisation) ;
              - rend compte des résultats : personnes touchées, inscriptions, ventes, coût.

              ## Les habitudes des bons marketeurs

              Écoutez plus que vous ne parlez ; notez ce que disent les clients ; respectez le temps et la vie privée des gens ; ne promettez jamais ce que l'entreprise ne peut pas livrer ; mesurez ce que vous faites ; apprenez de ce qui ne marche pas. Soyez honnête : un mensonge en marketing est une dette que votre entreprise paiera plus tard.
            `),
            tip("Tenez un petit journal quotidien : qui vous avez rencontré, ce dont ils avaient besoin, ce que vous avez promis, et la prochaine étape."),
            check("Le rapport d'un chargé de prospection devrait contenir…", ["Uniquement le nombre de prospectus imprimés", "Les personnes touchées, les inscriptions ou ventes, et ce que cela a coûté", "Ses opinions personnelles sur les concurrents", "Les numéros des clients publiés en public"], 1, "Les résultats et le coût montrent si le travail porte ses fruits."),
            scenarioCheck("lors d'une foire scolaire, un parent vous donne son numéro pour recevoir l'emploi du temps des formations. Un collègue veut ajouter tous les numéros collectés à un groupe de promotions pour un autre produit.", "Que faites-vous ?", ["Les ajouter : plus de portée", "N'utiliser les numéros que pour l'emploi du temps, comme promis, et demander avant tout autre usage", "Partager la liste avec les amis du collègue", "Supprimer votre propre fichier"], 1, "Les données personnelles ne servent qu'à l'usage auquel les personnes ont consenti."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("basics", "easy", "Lequel de ces éléments est un BESOIN plutôt qu'un DÉSIR ?", ["Une bouteille d'une boisson gazeuse précise", "Quelque chose à boire", "Un plat de poulet DG", "Une paire de baskets de marque"], 1, "La soif (quelque chose à boire) est un besoin de base ; une marque précise est un désir."),
    mc("basics", "easy", "La demande, c'est…", ["Tout souhait d'une personne", "Un désir accompagné de la capacité et de la volonté de payer", "La production totale d'une usine", "Le prix fixé par l'État"], 1, "La demande exige à la fois le désir et la capacité de payer."),
    mc("basics", "medium", "Qui décide de la valeur d'un produit ?", ["L'usine", "Le client, en comparant avantages, coûts et autres choix", "Le directeur marketing", "Les impôts"], 1, "La valeur est perçue par le client."),
    ms("basics", "medium", "Quels coûts un client prend-il en compte pour juger la valeur ? Plusieurs réponses possibles.", ["Le prix", "Le temps passé à se déplacer pour acheter", "Le risque que le produit soit une contrefaçon", "La marge bénéficiaire du vendeur"], [0, 1, 2], "Les clients pèsent l'argent, le temps, l'effort et le risque ; ils connaissent rarement la marge du vendeur."),
    mc("basics", "medium", "Une entreprise pousse fort les clients à acheter tout son stock, sans se soucier qu'ils reviennent. De quelle orientation s'agit-il ?", ["Marketing", "Vente", "Marketing sociétal", "Production"], 1, "Pousser agressivement le stock existant, c'est l'orientation vente."),
    mc("basics", "medium", "Quelle orientation se concentre sur les besoins des clients et aussi sur le bien à long terme de la société ?", ["Production", "Produit", "Vente", "Marketing sociétal"], 3, "Le marketing sociétal ajoute l'intérêt à long terme de la société."),
    tf("basics", "easy", "La promotion (publicité, publications, affiches) n'est qu'une partie du marketing.", true, "Le marketing couvre aussi le produit, le prix, la distribution, le service et plus encore."),
    tf("basics", "medium", "Garder un client existant coûte en général moins cher que d'en gagner un nouveau.", true, "La fidélisation coûte en général moins que la conquête, et les clients fidèles en recommandent d'autres."),
    mc("basics", "hard", "Une cuisine ajoute les commandes WhatsApp et la livraison mais garde la même nourriture et le même prix. Qu'est-ce qui a changé ?", ["Rien : le produit est le même", "La valeur : les clients gagnent du temps et de l'effort", "Seulement le coût pour l'entreprise", "Le besoin du client"], 1, "Réduire le temps et l'effort augmente la valeur que reçoivent les clients."),
    ord("buyers", "easy", "Remettez les étapes du processus d'achat dans l'ordre.", ["Reconnaissance du besoin", "Recherche d'information", "Évaluation des solutions", "Décision d'achat", "Comportement après l'achat"], "C'est le processus d'achat classique en cinq étapes."),
    mc("buyers", "easy", "Un client demande dans un groupe WhatsApp quelle boutique vend de bons panneaux solaires. Quelle étape est-ce ?", ["Reconnaissance du besoin", "Recherche d'information", "Décision d'achat", "Comportement après l'achat"], 1, "Demander des recommandations, c'est chercher de l'information."),
    mc("buyers", "medium", "Lequel est un achat à forte implication pour la plupart des familles ?", ["Un sachet d'eau", "Du crédit téléphonique", "Le choix d'une école privée pour un enfant", "Une baguette de pain"], 2, "Le choix d'une école coûte cher, dure longtemps et implique toute la famille."),
    mc("buyers", "medium", "Un acheteur doute après avoir payé une moto chère. Quelle est la meilleure chose que le vendeur puisse faire ?", ["Rien : la vente est faite", "Le recontacter, le remercier et confirmer la garantie et le service", "Proposer la même moto moins chère à ses voisins", "Bloquer son numéro"], 1, "Le suivi réduit le doute après l'achat et amène des recommandations."),
    ms("buyers", "medium", "Lesquelles sont des influences SOCIALES sur l'achat ? Plusieurs réponses possibles.", ["Les membres de la famille", "Un pasteur ou un responsable communautaire respecté", "Les amis d'une tontine (njangi)", "Le souvenir personnel du client d'un mauvais produit"], [0, 1, 2], "Le souvenir et l'expérience passée sont des influences psychologiques."),
    mc("buyers", "medium", "Quel changement réduit le plus le risque ressenti par un premier acheteur en ligne ?", ["Demander le paiement total d'avance à un numéro inconnu", "Le paiement à la livraison et un numéro qui répond", "Supprimer l'adresse de la boutique", "Cacher les avis"], 1, "Le paiement à la livraison et une équipe joignable réduisent le risque perçu."),
    tf("buyers", "medium", "La décision d'achat peut encore être changée par un problème imprévu, par exemple une panne du réseau mobile money.", true, "Un obstacle au moment de l'achat peut empêcher la vente même après le choix."),
    mc("buyers", "hard", "Les goûts et habitudes alimentaires diffèrent entre le Littoral, l'Ouest et le Nord. De quel groupe d'influences s'agit-il ?", ["Culturelles", "Psychologiques", "Revenu personnel uniquement", "Technologiques"], 0, "La culture régionale façonne les préférences."),
    mc("cameroon", "easy", "Quelle ville est la capitale économique et le principal port du Cameroun ?", ["Yaoundé", "Douala", "Garoua", "Bamenda"], 1, "Douala est la capitale économique et le principal port ; Yaoundé est la capitale politique."),
    tf("cameroon", "easy", "Le français et l'anglais sont tous deux langues officielles du Cameroun.", true, "Le Cameroun a deux langues officielles."),
    ms("cameroon", "medium", "Comment les clients camerounais paient-ils couramment les petites entreprises ? Plusieurs réponses possibles.", ["MTN Mobile Money", "Orange Money", "Espèces à la livraison", "Chèque papier pour chaque achat dans la rue"], [0, 1, 2], "Le mobile money et les espèces dominent les petits achats."),
    mc("cameroon", "medium", "Pourquoi une marque devrait-elle utiliser des images légères et des vidéos courtes pour beaucoup de publics camerounais ?", ["Les téléphones n'affichent pas les couleurs", "Beaucoup achètent la connexion par petits forfaits et paient chaque mégaoctet", "La loi interdit les longues vidéos", "Les longues vidéos ont toujours l'air peu professionnelles"], 1, "Le coût des données compte ; un contenu léger touche plus de monde."),
    mc("cameroon", "medium", "Quelle affirmation sur le secteur informel est la plus juste pour un marketeur ?", ["On peut l'ignorer", "Les commerçants informels peuvent être à la fois distributeurs et clients", "Il n'existe que dans les villages", "Il n'utilise jamais de téléphone"], 1, "Les commerçants informels vendent, distribuent et achètent ; il faut les toucher."),
    mc("cameroon", "medium", "Quel canal beaucoup de Camerounais utilisent-ils pour demander des prix à une entreprise et envoyer des notes vocales ?", ["Le fax", "WhatsApp", "Les lettres par la poste", "Les panneaux publicitaires"], 1, "WhatsApp est le principal canal de conversation avec les entreprises."),
    mc("cameroon", "medium", "Une campagne nationale se déroulera à Douala, Yaoundé, Bamenda et Buea. Que faire pour la langue ?", ["Uniquement le français", "Préparer une version française et une version anglaise", "Uniquement l'anglais", "Aucun texte"], 1, "Bamenda et Buea sont surtout anglophones ; une campagne nationale a besoin des deux."),
    mc("cameroon", "hard", "Un chargé de prospection recueille des numéros de téléphone lors d'une foire scolaire. Que doit-il faire ?", ["Les publier dans un groupe public", "Les recueillir avec autorisation, les garder en sécurité et les utiliser uniquement pour l'usage annoncé", "Les vendre à une autre entreprise", "Ajouter tout le monde à une liste de diffusion sans demander"], 1, "Les données personnelles doivent être recueillies avec consentement, protégées et utilisées pour l'usage annoncé."),
    scn("basics", "hard", "une boulangerie de Mvog-Mbi a le meilleur pain du quartier, mais les clients font 20 minutes de queue chaque matin et beaucoup repartent.", "Avec peu d'argent, que doit faire la propriétaire d'abord ?", ["Faire de la publicité à la radio", "Réduire l'attente : précommandes sur WhatsApp et un second point de service aux heures de pointe", "Augmenter les prix", "Changer le pain"], 1, "La valeur inclut le temps ; réglez la queue avant de dépenser en promotion."),
    scn("buyers", "hard", "une famille choisit une école privée. Le père lit la brochure, mais l'avis de la grand-mère et du pasteur compte le plus. Vous êtes le chargé de prospection de l'école.", "Quelle est la meilleure approche ?", ["Envoyer seulement la liste des prix au père", "Inviter toute la famille à une journée portes ouvertes et partager des témoignages de parents respectés", "Offrir une remise seulement s'ils signent aujourd'hui", "Appeler le pasteur et faire pression sur lui"], 1, "Un achat à forte implication avec des influences sociales demande de l'information et de la confiance pour toute la famille."),
    scn("cameroon", "hard", "les vidéos de votre boutique de vêtements en ligne durent 4 minutes en HD. Les statistiques montrent que la plupart des spectateurs à Douala arrêtent après 10 secondes.", "Quel est le meilleur changement ?", ["Faire des vidéos plus longues", "Des vidéos courtes et légères montrant le produit et le prix dès les premières secondes, plus des photos", "Ne plus jamais utiliser la vidéo", "Publier seulement à minuit"], 1, "Les publics à faible connexion ont besoin de contenus courts et légers avec l'essentiel au début."),
    scn("cameroon", "medium", "un distributeur de Yaoundé veut toucher les commerçants du marché Mokolo, qui n'ont pas de site web et paient en espèces ou par mobile money.", "Quel est le meilleur canal ?", ["Des lettres d'information par e-mail", "Des visites au marché et un catalogue WhatsApp, avec MoMo, Orange Money ou espèces", "Une campagne LinkedIn", "Seulement un site web avec paiement par carte"], 1, "Touchez les commerçants informels là où et comme ils achètent déjà."),
    scn("basics", "medium", "deux boutiques de la même rue vendent le même téléphone au même prix. L'une transfère vos contacts et donne une garantie de 3 mois.", "Pourquoi la plupart des clients la choisissent-ils ?", ["Elle a une plus grande enseigne", "Elle donne plus de valeur pour le même coût", "Elle est plus loin", "Les clients choisissent au hasard"], 1, "Un service en plus augmente la valeur pour le client."),
  ],
};
