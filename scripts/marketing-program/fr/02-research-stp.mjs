import { check, mc, ms, num, ord, text, tf, tip } from "../../lib/program-helpers.mjs";
import { balance } from "../balance.mjs";

export default balance({
  order: 2,
  id: "marketing-research-segmentation-positioning",
  title: "Étude des clients, segmentation, ciblage et positionnement",
  summary: "Cours 2 sur 9 du Programme Zebron Marketing et Marketing digital. Découvrir les besoins des clients avec des études peu coûteuses, diviser le marché en segments, choisir vos cibles et positionner clairement votre marque.",
  description:
    "Un bon marketing commence par la connaissance du client. Ce cours montre comment mener des études peu coûteuses au Cameroun (entretiens, courts questionnaires sur WhatsApp et Google Forms, observation sur les marchés, étude des concurrents), comment estimer la taille d'un marché, et comment utiliser la **segmentation, le ciblage et le positionnement (SCP)** pour décider qui vous servez et pourquoi ils devraient vous choisir.\n\nToutes les entreprises et personnes des exemples sont fictives.",
  level: "beginner",
  cover: "teal",
  outcomes: [
    "Préparer une étude primaire et secondaire simple avec une question claire",
    "Rédiger des questions d'enquête et d'entretien sans biais",
    "Estimer la taille d'un marché",
    "Segmenter un marché et choisir des segments cibles",
    "Rédiger une déclaration de positionnement et une proposition de valeur",
  ],
  skills: ["Étude de marché", "Conception de questionnaires", "Taille de marché", "Segmentation", "Ciblage", "Positionnement"],
  quiz: {
    name: "Marketing : étude, segmentation et positionnement",
    slug: "marketing-research-segmentation-positioning",
    description: "Étude des clients, taille de marché, segmentation, ciblage et positionnement.",
    tags: ["marketing", "étude de marché", "segmentation", "ciblage", "positionnement", "cameroun"],
  },
  topics: [
    { key: "research", name: "Étude des clients", description: "Question d'étude, données primaires et secondaires, questionnaires et entretiens." },
    { key: "segmentation", name: "Segmentation et ciblage", description: "Critères de segmentation, taille de marché et choix des cibles." },
    { key: "positioning", name: "Positionnement", description: "Déclarations de positionnement, propositions de valeur et concurrents." },
  ],
  modules: [
    {
      id: "research",
      title: "Étudier les clients avec un petit budget",
      lessons: [
        {
          id: "research-basics",
          title: "Études primaires et secondaires",
          minutes: 8,
          blocks: [
            text(`
              ## Partir d'une question

              Une étude n'est utile que si elle aide à prendre une décision. Écrivez d'abord la décision : *« Faut-il ouvrir une deuxième boutique à Yaoundé ou livrer depuis Douala ? »* Puis listez ce que vous devez savoir : combien de clients probables, ce qu'ils paient aujourd'hui, comment ils achètent, auprès de qui.

              ## Deux types de données

              - Les **données secondaires** existent déjà : rapports de l'Institut national de la statistique (INS), des ministères, du régulateur des télécoms, des chambres de commerce, sites et pages des concurrents, articles de presse. Peu coûteuses et rapides, mais parfois anciennes ou pas exactement adaptées à votre question.
              - Les **données primaires**, vous les recueillez vous-même : entretiens, questionnaires, observation, ventes test. Adaptées à votre question, mais elles demandent du temps.

              Consultez d'abord les sources secondaires, puis recueillez des données primaires pour combler les manques.

              ## Qualitatif et quantitatif

              L'étude **qualitative** (entretiens, discussions de groupe, observation) vous dit *pourquoi* et *comment*. L'étude **quantitative** (questionnaires avec beaucoup de réponses, données de vente) vous dit *combien*. Utilisez les entretiens pour trouver les bonnes questions, puis un questionnaire pour compter.
            `),
            text(`
              ## Des méthodes peu coûteuses qui marchent au Cameroun

              - **Parler à 10–15 clients**, un par un, en personne ou par téléphone. Interrogez-les sur leur dernier achat, pas sur leurs opinions en général.
              - **Observer** : restez une heure près d'un étal au Marché Central ou à Mokolo et comptez qui achète quoi, à quel prix et comment ils paient.
              - **Client mystère** : visitez ou écrivez aux concurrents comme un client : prix, rapidité de réponse, livraison.
              - **Courts questionnaires** par lien WhatsApp ou Google Forms : 5 à 8 questions, en français et en anglais, légers à charger.
              - **Ventes test** : proposez un petit lot et voyez si les gens paient vraiment. Ce que les gens font compte plus que ce qu'ils disent.
            `),
            tip("Demandez « Quand avez-vous acheté… pour la dernière fois ? Où ? Combien avez-vous payé ? » plutôt que « Achèteriez-vous… ? ». Les gens sont gentils sur l'avenir et précis sur le passé."),
            check("Laquelle est une donnée secondaire ?", ["Des entretiens que vous menez avec 12 commerçants", "Un rapport publié par l'Institut national de la statistique", "Un questionnaire que vous envoyez par WhatsApp", "Compter les clients d'un étal de marché"], 1, "Une donnée secondaire existe déjà ; vous ne l'avez pas recueillie vous-même."),
            check("Situation : vous devez décider dans deux semaines s'il faut livrer Yaoundé depuis Douala. Vous avez 50 000 FCFA pour l'étude. Quel est le meilleur plan ?", ["Un institut de sondage national", "Consulter les données existantes, puis appeler 15 clients probables de Yaoundé et faire une petite livraison test", "Demander seulement à votre famille", "Deviner"], 1, "Données secondaires, quelques entretiens et un test correspondent au budget et à la décision."),
          ],
        },
        {
          id: "good-questions",
          title: "Rédiger de bonnes questions",
          minutes: 7,
          blocks: [
            text(`
              ## Éviter les biais

              | Problème | Mauvaise question | Meilleure question |
              | --- | --- | --- |
              | Orientée | « Vous êtes d'accord que notre jus est le meilleur ? » | « Quelle note donnez-vous à notre jus, de 1 à 5 ? » |
              | Double | « Notre livraison est-elle rapide et pas chère ? » | Deux questions : la rapidité, puis le prix. |
              | Vague | « Achetez-vous souvent ? » | « Combien de fois avez-vous acheté le mois dernier ? » |
              | Trop personnelle trop tôt | Le revenu en question 1 | Posez les questions sensibles à la fin, de façon facultative (avec des tranches). |

              ## L'échantillon

              L'**échantillon**, c'est le groupe que vous interrogez. Il doit ressembler à vos clients cibles. N'interroger que vos amis ou vos clients actuels donne une image biaisée. Notez qui a répondu (ville, tranche d'âge, client ou non) pour voir qui manque.

              ## Respect et consentement

              Expliquez qui vous êtes, pourquoi vous posez ces questions et à quoi serviront les réponses. Demandez avant d'enregistrer une note vocale ou de garder un numéro. Gardez les réponses confidentielles et ne recueillez que ce dont vous avez besoin.
            `),
            tip("Testez votre questionnaire sur trois personnes avant de l'envoyer à 300. Toute question qui les fait hésiter doit être réécrite."),
            check("« Notre service est-il aimable et rapide ? » est une mauvaise question parce que…", ["Elle est trop courte", "Elle demande deux choses à la fois", "Elle est en anglais", "Elle utilise une échelle de notes"], 1, "Une question double mélange deux idées : la réponse n'est pas claire."),
            check("Situation : votre projet de questionnaire demande : « Ne pensez-vous pas que notre livraison rapide et pas chère est la meilleure de Douala ? » Quelle est la meilleure correction ?", ["La garder", "La diviser en questions neutres : une sur la rapidité, une sur le prix, avec des échelles de notes", "La rallonger", "La poser seulement au personnel"], 1, "Supprimez la formulation orientée et la question double."),
          ],
        },
      ],
    },
    {
      id: "segmentation",
      title: "Segmentation et ciblage",
      lessons: [
        {
          id: "segmenting",
          title: "Diviser le marché en segments",
          minutes: 8,
          blocks: [
            text(`
              ## Pourquoi segmenter

              Tout le monde ne veut pas la même chose. Un **segment** est un groupe de clients aux besoins semblables qui réagissent de façon semblable au marketing. Bien servir un segment clair vaut mieux que mal servir tout le monde.

              ## Critères courants

              - **Géographiques** : région, ville, quartier (Bonamoussadi ou Bépanda), urbain ou rural.
              - **Démographiques** : âge, sexe, revenu, études, métier, taille de la famille, langue.
              - **Psychographiques** : mode de vie, valeurs, centres d'intérêt (attentif à la mode, religieux, soucieux de sa santé).
              - **Comportementaux** : façon d'acheter et d'utiliser : fréquence, fidélité, occasion (*rentrée scolaire*, Noël, Ramadan, mariages), avantage recherché, habitude de paiement (utilisateurs de MoMo, espèces uniquement).
              - Pour les clients entreprises (B2B) : secteur, taille, localisation, qui décide.

              ## Un bon segment est…

              **Mesurable** (on peut estimer sa taille), **substantiel** (assez grand et rentable), **accessible** (on peut le toucher avec ses canaux), **différenciable** (il réagit autrement que les autres segments) et **exploitable** (on peut construire une offre pour lui).
            `),
            tip("Les segments comportementaux sont souvent les plus utiles : « les parents qui achètent les fournitures en août et septembre » vous dit quoi, quand et comment."),
            check("« Les parents qui préparent la rentrée scolaire » relève surtout de quelle segmentation ?", ["Géographique", "Comportementale (occasion)", "Psychographique uniquement", "B2B"], 1, "Elle repose sur une occasion d'achat."),
            check("Situation : un centre de soutien scolaire veut de nouveaux élèves. Les données montrent que les parents décident en août-septembre et que la plupart paient par MoMo. Quel segment est le plus utile à cibler ?", ["Tous les habitants du Cameroun", "Les parents d'élèves du secondaire de vos quartiers qui préparent la rentrée et paient par mobile money", "Des adolescents sur TikTok dans d'autres pays", "Les retraités"], 1, "Un segment comportemental et géographique précis que vous pouvez toucher."),
          ],
        },
        {
          id: "sizing-targeting",
          title: "Estimer le marché et choisir les cibles",
          minutes: 9,
          blocks: [
            text(`
              ## Une méthode simple pour estimer la taille

              Estimez étape par étape et notez chaque hypothèse :

              1. Nombre de personnes ou d'entreprises dans la zone (données de l'INS, de la mairie, comptages).
              2. Part de ceux qui ont le besoin.
              3. Part de ceux qui peuvent payer.
              4. Fréquence d'achat et montant dépensé à chaque fois.

              > **Exemple fictif.** Un centre de soutien scolaire à Yaoundé estime à 20 000 le nombre d'élèves du secondaire dans ses quartiers ; 10 % ont des parents prêts à payer des cours ; chacun paie 15 000 FCFA par mois pendant 9 mois. Marché : 20 000 × 10 % × 15 000 × 9 = **270 000 000 FCFA par an**. Si le centre peut raisonnablement en gagner 2 %, son objectif est de 5 400 000 FCFA par an.

              ## TAM, SAM, SOM

              - **TAM** (marché total) : tous ceux qui pourraient en avoir besoin.
              - **SAM** (marché disponible) : la partie que vous pouvez réellement toucher avec votre offre et vos canaux.
              - **SOM** (marché accessible) : la part que vous pouvez raisonnablement gagner bientôt.
            `),
            text(`
              ## Stratégies de ciblage

              - **Indifférenciée** (de masse) : une offre pour tous. Convient aux produits de base comme le sel.
              - **Différenciée** : des offres différentes pour plusieurs segments (une banque avec des comptes étudiants et des comptes entreprises).
              - **Concentrée** (de niche) : se concentrer sur un segment, idéale pour les petites entreprises au budget limité.
              - **Micromarketing** : adaptée à un quartier, voire à une personne.

              Choisissez vos cibles selon leur **attractivité** (taille, croissance, rentabilité, concurrence) et leur **adéquation** (vos compétences, votre argent, vos canaux).
            `),
            tip("Une nouvelle entreprise qui a peu d'argent réussit souvent mieux en dominant d'abord un petit segment, puis en grandissant."),
            check("Une nouvelle boulangerie décide de ne servir que les bureaux de Bonanjo avec des livraisons le matin. Quelle stratégie de ciblage est-ce ?", ["Indifférenciée", "Concentrée (de niche)", "Différenciée", "Marketing de masse"], 1, "Se concentrer sur un segment, c'est le ciblage concentré."),
            check("Situation : un nouveau kiosque de réparation de téléphones a 200 000 FCFA par mois pour le marketing. Les grandes chaînes servent tout le monde. Quelle est la meilleure stratégie de ciblage ?", ["Le marketing de masse dans tout le Cameroun", "Se concentrer sur un segment, par exemple les étudiants près de l'université, avec des réparations rapides", "Cinq segments à la fois", "Aucun ciblage"], 1, "Une niche permet à une petite entreprise de gagner avec peu de moyens."),
          ],
        },
      ],
    },
    {
      id: "positioning",
      title: "Positionner votre marque",
      lessons: [
        {
          id: "positioning-statement",
          title: "Positionnement et proposition de valeur",
          minutes: 8,
          blocks: [
            text(`
              ## Ce qu'est le positionnement

              Le **positionnement** est la place qu'occupe votre marque dans l'esprit du client par rapport aux concurrents. Vous ne le contrôlez pas entièrement, mais vous le façonnez par tout ce que vous faites : produit, prix, lieux de vente, façon de parler.

              ## Une déclaration de positionnement

              > Pour **[segment cible]** qui **[besoin]**, **[marque]** est **[catégorie]** qui **[avantage principal]**, parce que **[raison d'y croire]**.

              *Exemple fictif :* « Pour les employés de bureau pressés de Douala qui n'ont pas le temps de sortir à midi, Ndolé Express est la livraison de repas faits maison qui arrive à votre bureau en 30 minutes, parce que nous cuisinons à Akwa et livrons à moto dès 11 h 30. »

              ## Proposition de valeur

              La promesse courte que vous montrez aux clients : ce que vous offrez, à qui, et pourquoi c'est mieux. Elle doit être **claire**, **précise** et **vraie**. « Qualité et bons prix » ne dit rien ; « Uniformes scolaires cousus sur mesure en 5 jours, dès 8 000 FCFA, payables en deux fois par MoMo » dit beaucoup.
            `),
            tip("Les points de différence doivent compter pour le client et être difficiles à copier pour les concurrents."),
            check("Quelle est la proposition de valeur la plus forte ?", ["Meilleure qualité, meilleur prix", "Nous sommes les numéros un", "Réparation de téléphone en 1 heure à Ndokoti, avec une garantie de 3 mois", "Excellence et professionnalisme"], 2, "Elle est précise, vérifiable et utile pour le client."),
            check("Situation : votre déclaration de positionnement dit « qualité et bons prix ». Les clients ne savent pas dire en quoi vous êtes différent. Quelle est la meilleure réécriture ?", ["Ajouter « excellence »", "Indiquer la cible, l'avantage principal et la preuve, par ex. « réparations en 1 heure avec une garantie de 3 mois »", "Un slogan plus long", "Supprimer le positionnement"], 1, "Des avantages précis et prouvables positionnent une marque."),
          ],
        },
        {
          id: "competitors-map",
          title: "Concurrents et cartes perceptuelles",
          minutes: 7,
          blocks: [
            text(`
              ## Connaître ses concurrents

              Les concurrents comprennent les rivaux **directs** (d'autres boutiques qui vendent la même chose), les **indirects** (un autre produit qui répond au même besoin : la nourriture de rue face au restaurant) et le fait de **ne rien faire**. Pour chacun, notez le prix, la qualité, l'emplacement, la rapidité, les canaux et ce que disent leurs clients.

              ## Carte perceptuelle

              Tracez deux axes qui comptent pour les clients (par exemple **prix** et **rapidité de livraison**) et placez-y chaque concurrent. Les espaces vides peuvent être des occasions, mais vérifiez que les clients veulent vraiment ce qui s'y trouve.

              ## Points de parité et de différence

              **Points de parité** : ce que vous devez avoir simplement pour être pris en compte (nourriture propre, numéro qui répond, paiement MoMo). **Points de différence** : ce qui vous fait choisir (livraison la plus rapide, personnel bilingue, visites après-vente).

              ## Repositionnement

              Si votre position est faible ou dépassée, vous pouvez vous repositionner, mais cela prend du temps et des preuves constantes. Changer le logo n'est pas se repositionner ; changer ce que vivent les clients, oui.
            `),
            tip("Lisez les avis Facebook et Google de vos concurrents. Les plaintes de leurs clients sont vos occasions."),
            check("Accepter le paiement par MoMo et Orange Money, alors que tous les concurrents le font déjà, est un…", ["Point de différence", "Point de parité", "Déclaration de positionnement", "Segment"], 1, "C'est attendu : sans cela on ne vous considère pas, mais cela ne vous distingue pas."),
            check("Situation : sur une carte perceptuelle de la livraison de repas à Douala, personne ne propose « sain et rapide ». Que faut-il faire avant de se lancer dans cet espace ?", ["Se lancer tout de suite", "Vérifier auprès des clients cibles qu'ils le veulent et paieront assez", "Copier le concurrent le moins cher", "L'ignorer"], 1, "Un espace vide n'est une occasion que s'il y a une demande."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("research", "easy", "Que faut-il écrire en premier quand on prépare une étude ?", ["Les questions du questionnaire", "La décision que l'étude doit aider à prendre", "Le nombre de réponses voulues", "Le logo du questionnaire"], 1, "Une étude part de la décision et de la question à laquelle elle doit répondre."),
    mc("research", "easy", "Laquelle est une donnée primaire ?", ["Le rapport annuel d'un concurrent", "Un rapport de statistiques publiques", "Des entretiens que vous menez avec des clients", "Un article de presse sur votre secteur"], 2, "Une donnée primaire est recueillie par vous pour votre propre question."),
    mc("research", "medium", "Quelle étude vous dit surtout POURQUOI les clients se comportent ainsi ?", ["L'étude qualitative, comme les entretiens", "Un comptage des ventes", "Seulement un grand questionnaire avec échelles de notes", "Les registres fiscaux"], 0, "Les méthodes qualitatives explorent les raisons et le sens."),
    tf("research", "medium", "Ce que les gens font réellement (par exemple, payer un lot test) est plus fiable que ce qu'ils disent qu'ils feraient.", true, "Le comportement l'emporte sur les intentions déclarées."),
    mc("research", "medium", "Quelle question d'enquête est orientée ?", ["Combien de fois avez-vous acheté du jus la semaine dernière ?", "Vous êtes d'accord que notre jus est délicieux, n'est-ce pas ?", "Dans quelle ville habitez-vous ?", "Quelle note donnez-vous à notre livraison, de 1 à 5 ?"], 1, "Elle pousse la personne vers une réponse."),
    mc("research", "medium", "Où placer les questions sensibles comme le revenu dans un questionnaire ?", ["En premier", "À la fin, de façon facultative, idéalement avec des tranches", "Dans le titre", "Nulle part : toujours forcer une réponse"], 1, "Les questions sensibles vont à la fin et sont facultatives."),
    ms("research", "medium", "Lesquelles sont de bonnes méthodes d'étude peu coûteuses ? Plusieurs réponses possibles.", ["Observer les acheteurs à un étal de marché", "Faire le client mystère chez les concurrents", "Un court questionnaire par lien WhatsApp", "Deviner à partir de vos propres goûts"], [0, 1, 2], "Deviner n'est pas étudier."),
    mc("research", "hard", "Vous interrogez seulement vos contacts WhatsApp sur un nouveau produit. Quel est le principal problème ?", ["Le questionnaire est trop court", "L'échantillon est biaisé et peut ne pas représenter les clients cibles", "WhatsApp ne peut pas envoyer de liens", "Il n'y a aucun problème"], 1, "Un échantillon d'amis pris par commodité n'est pas représentatif."),
    tf("research", "easy", "Avant de garder un numéro de téléphone ou d'enregistrer une note vocale, il faut demander l'autorisation.", true, "Le consentement et le respect font partie d'une étude éthique."),
    mc("segmentation", "easy", "Un segment, c'est…", ["Toutes les personnes du pays", "Un groupe de clients aux besoins semblables qui réagissent de façon semblable au marketing", "Un type de publicité", "Une liste de prix"], 1, "Les segments regroupent des clients aux besoins et réactions semblables."),
    mc("segmentation", "easy", "Segmenter par quartier (Bonamoussadi, Bépanda, Bastos), c'est…", ["Une segmentation géographique", "Une segmentation psychographique", "Une segmentation comportementale", "Du marketing indifférencié"], 0, "Une segmentation par lieu est géographique."),
    mc("segmentation", "medium", "Segmenter selon le mode de vie et les valeurs, c'est…", ["Démographique", "Psychographique", "Géographique", "B2B"], 1, "Le mode de vie, les valeurs et les centres d'intérêt sont psychographiques."),
    ms("segmentation", "medium", "Qu'est-ce qui rend un segment utile ? Plusieurs réponses possibles.", ["Mesurable", "Accessible par vos canaux", "Assez substantiel pour être rentable", "Impossible à toucher"], [0, 1, 2], "Un segment utile est mesurable, substantiel, accessible, différenciable et exploitable."),
    num("segmentation", "medium", "Un quartier compte 8 000 ménages. 25 % ont besoin d'un filtre à eau et la moitié d'entre eux peut en acheter un à 20 000 FCFA (achat unique). Quelle est la taille du marché en FCFA ?", 20000000, 0, "8 000 × 25 % = 2 000 ; × 50 % = 1 000 ménages ; × 20 000 FCFA = 20 000 000 FCFA."),
    mc("segmentation", "medium", "SOM signifie…", ["Tout le marché qui pourrait avoir besoin du produit", "La part du marché que vous pouvez raisonnablement gagner bientôt", "Un type de segment", "Le coût total du marketing"], 1, "Le SOM est le marché accessible que vous pouvez obtenir."),
    ord("segmentation", "medium", "Classez les niveaux de marché du plus grand au plus petit.", ["TAM (marché total)", "SAM (marché disponible)", "SOM (marché accessible)"], "Le TAM contient le SAM, qui contient le SOM."),
    mc("segmentation", "medium", "Une banque propose un compte étudiant et un compte entreprise distincts. Quelle stratégie de ciblage est-ce ?", ["Indifférenciée", "Différenciée", "Concentrée", "Micromarketing"], 1, "Des offres différentes pour plusieurs segments, c'est le ciblage différencié."),
    mc("segmentation", "hard", "Une petite entreprise nouvelle qui a peu d'argent devrait en général commencer par…", ["Le marketing de masse dans tout le pays", "Se concentrer sur un segment bien choisi", "Cinq segments à la fois", "Aucun ciblage"], 1, "Une niche permet à une petite entreprise de gagner avec peu de ressources."),
    mc("positioning", "easy", "Le positionnement, c'est…", ["L'emplacement de la boutique dans la rue", "La place que votre marque occupe dans l'esprit des clients par rapport aux concurrents", "La liste des prix", "Le nombre d'employés"], 1, "Le positionnement concerne la perception par rapport aux concurrents."),
    mc("positioning", "medium", "Quelle partie d'une déclaration de positionnement donne aux clients une raison de croire la promesse ?", ["Le segment cible", "La catégorie", "La preuve (« parce que… »)", "Le nom de la marque"], 2, "La partie « parce que » donne la raison d'y croire."),
    mc("positioning", "medium", "Pour un restaurant avec service à table, un étal de nourriture de rue est quel type de concurrent ?", ["Direct", "Indirect : un autre produit qui répond au même besoin", "Pas un concurrent", "Un fournisseur"], 1, "Il répond au même besoin (un repas) d'une autre façon."),
    tf("positioning", "medium", "Changer de logo suffit pour repositionner sa marque.", false, "Se repositionner demande de changer ce que vivent les clients, de façon constante dans le temps."),
    mc("positioning", "medium", "À quoi sert une carte perceptuelle ?", ["À planifier les tournées de livraison", "À placer les marques sur deux dimensions importantes pour les clients afin de voir les positions et les espaces vides", "À compter le stock", "À dessiner le plan d'une boutique"], 1, "Elle montre comment les marques sont perçues sur des critères clés."),
    mc("positioning", "hard", "Un espace vide apparaît sur votre carte perceptuelle : qualité de luxe au prix le plus bas. Que faire d'abord ?", ["Se lancer immédiatement", "Vérifier si les clients le veulent et si cela peut être rentable", "Ignorer tous les espaces vides", "Copier le leader du marché"], 1, "Un espace vide existe parfois parce que personne ne veut cette position ou qu'elle ne peut pas être rentable."),
    ms("positioning", "medium", "Qu'est-ce qui rend une proposition de valeur forte ? Plusieurs réponses possibles.", ["Précise", "Vraie et prouvable", "Utile pour le client cible", "Des mots vagues comme « excellence »"], [0, 1, 2], "Les mots vagues ne différencient pas."),
    mc("research", "hard", "Situation : 85 % des personnes de votre sondage WhatsApp disent qu'elles achèteraient votre nouveau jus, mais seules 10 bouteilles sur 200 se vendent pendant la semaine test. Quelle est la meilleure conclusion ?", ["Le sondage a raison ; attendre plus longtemps", "Se fier au comportement d'achat et chercher pourquoi les gens n'ont pas acheté (prix, goût, lieu)", "Arrêter toute étude", "Réinterroger les mêmes personnes"], 1, "Le comportement réel l'emporte sur les intentions déclarées."),
    mc("segmentation", "hard", "Situation : un quartier compte 10 000 ménages. 20 % ont besoin de soutien scolaire et 40 % d'entre eux peuvent payer 20 000 FCFA par mois pendant 9 mois. Vous pensez en gagner 5 %. Quel est votre objectif annuel réaliste ?", ["7 200 000 FCFA", "144 000 000 FCFA", "720 000 FCFA", "36 000 000 FCFA"], 0, "Marché : 10 000 × 20 % × 40 % = 800 ménages × 20 000 × 9 = 144 000 000 FCFA par an ; 5 % donnent 7 200 000 FCFA."),
    mc("segmentation", "medium", "Situation : une banque veut toucher à la fois des étudiants et des petits commerçants. Leurs besoins et leurs canaux sont très différents. Quelle est la meilleure stratégie ?", ["Un seul message pour tous", "Différenciée : une offre étudiants et une offre commerçants, avec des canaux différents", "Ignorer les commerçants", "Se concentrer pour toujours sur les étudiants seulement"], 1, "Des segments aux besoins différents reçoivent des offres différentes."),
    mc("positioning", "hard", "Situation : tous vos concurrents acceptent MoMo, livrent et ont une page Facebook. Vous faites aussi les trois. Qu'est-ce qui fera que les clients vous choisissent ?", ["Accepter MoMo", "Un vrai point de différence qui compte pour eux, comme la livraison le jour même avec garantie", "Avoir une page Facebook", "Une qualité plus basse"], 1, "Les points de parité sont nécessaires ; les points de différence font gagner."),
    mc("research", "medium", "Situation : vous voulez savoir à quelle fréquence les commerçants du marché se réapprovisionnent et comment ils paient. Beaucoup ne peuvent pas remplir de formulaire en ligne. Quelle est la meilleure méthode ?", ["Un questionnaire par e-mail", "De courts entretiens en personne et de l'observation au marché", "Un sondage LinkedIn", "Un long formulaire en ligne"], 1, "Choisissez une méthode adaptée aux personnes étudiées."),
  ],
});
