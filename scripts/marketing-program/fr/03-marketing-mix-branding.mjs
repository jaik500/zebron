import { check, mc, ms, ord, text, tf, tip } from "../../lib/program-helpers.mjs";
import { balance } from "../balance.mjs";

export default balance({
  order: 3,
  id: "marketing-mix-product-branding",
  title: "Le marketing mix, les produits et la marque",
  summary: "Cours 3 sur 9 du Programme Zebron Marketing et Marketing digital. Les 4P et les 7P, les niveaux de produit et le cycle de vie, les nouveaux produits, et comment bâtir une marque de confiance sur le marché bilingue du Cameroun.",
  description:
    "Le marketing mix est l'ensemble des décisions que vous maîtrisez : **produit, prix, distribution (place) et promotion**, plus **personnel, processus et preuves physiques** pour les services. Ce cours couvre le mix dans son ensemble, les décisions de produit (niveaux, gammes, emballage, cycle de vie, lancement de nouveaux produits) et la marque : nom, identité, promesse, marques bilingues et confiance.\n\nLe prix et la distribution ont leur propre cours (cours 4). Toutes les entreprises des exemples sont fictives.",
  level: "beginner",
  cover: "violet",
  outcomes: [
    "Expliquer les 4P et les 7P et les garder cohérents avec votre positionnement",
    "Décrire les niveaux de produit, les gammes et les décisions d'emballage",
    "Utiliser le cycle de vie du produit pour planifier le marketing",
    "Préparer un petit lancement de produit et un test",
    "Construire une identité et une promesse de marque auxquelles les clients font confiance",
  ],
  skills: ["Marketing mix", "Gestion de produit", "Cycle de vie du produit", "Marque", "Emballage"],
  quiz: {
    name: "Marketing : marketing mix, produits et marque",
    slug: "marketing-mix-product-branding",
    description: "Les 4P et les 7P, les décisions de produit, le cycle de vie et la marque.",
    tags: ["marketing", "marketing mix", "4p", "7p", "marque", "produit", "cameroun"],
  },
  topics: [
    { key: "mix", name: "Le marketing mix", description: "Les 4P, les 7P pour les services et la cohérence." },
    { key: "product", name: "Décisions de produit", description: "Niveaux de produit, gammes, emballage, cycle de vie et nouveaux produits." },
    { key: "branding", name: "La marque", description: "Identité, promesse, capital de marque et confiance." },
  ],
  modules: [
    {
      id: "mix",
      title: "Le marketing mix",
      lessons: [
        {
          id: "four-ps",
          title: "Les 4P",
          minutes: 7,
          blocks: [
            text(`
              ## Quatre décisions que vous maîtrisez

              | P | Questions |
              | --- | --- |
              | **Produit** | Que vendons-nous exactement ? Qualité, fonctions, tailles, emballage, garantie, service. |
              | **Prix** | Combien ? Remises, paiement échelonné, moyens de paiement (espèces, MoMo, Orange Money, banque). |
              | **Place (distribution)** | Où et comment les clients l'obtiennent-ils ? Boutiques, marchés, distributeurs, livraison, en ligne. |
              | **Promotion** | Comment les gens en entendent-ils parler et pourquoi acheter ? Publicité, réseaux sociaux, visites commerciales, événements, bouche-à-oreille. |

              ## Cohérence

              Les 4P doivent raconter **une seule histoire**. Une marque de soins « haut de gamme » vendue en sachets déchirés au prix le plus bas, à côté d'importations bon marché, embrouille les clients. Une marque « petit prix pour tous » vendue uniquement dans une boutique de Bonapriso rate sa cible.

              ## Du côté du client : les 4C

              Certains marketeurs regardent le même mix du point de vue du client : **Coût** (le prix plus le temps et l'effort), **Commodité** (la distribution), **Communication** (dans les deux sens, pas seulement la promotion) et **valeur pour le Client** (le produit).
            `),
            tip("Écrivez votre déclaration de positionnement en haut de la page, puis vérifiez chaque P par rapport à elle."),
            check("Quel P couvre la possibilité pour un client de payer par Orange Money en plusieurs fois ?", ["Produit", "Prix", "Place (distribution)", "Promotion"], 1, "Les conditions et moyens de paiement font partie du prix."),
            check("Situation : un nouveau savon « haut de gamme » est vendu 1 500 FCFA, mais dans de simples sachets plastique, à côté d'importations bon marché, sur une table au bord de la route. Les ventes sont faibles. Quelle est la meilleure correction ?", ["Baisser le prix à 300 FCFA", "Rendre le mix cohérent : un emballage de qualité et des boutiques choisies qui correspondent à un prix haut de gamme", "Faire plus de publicité à la radio", "Changer le nom"], 1, "Les P se contredisent ; alignez la distribution et l'emballage sur le prix haut de gamme."),
          ],
        },
        {
          id: "seven-ps",
          title: "Les 7P pour les services",
          minutes: 7,
          blocks: [
            text(`
              ## Pourquoi les services ont besoin de plus

              Les services (formation, salons, transport, banque, santé, réparations) sont **intangibles** (on ne peut pas les toucher avant d'acheter), **inséparables** (produits et consommés en même temps, souvent en présence du client), **variables** (la qualité dépend de qui sert et quand) et **périssables** (une place vide dans le car d'aujourd'hui pour Yaoundé ne se vendra pas demain).

              ## Trois P de plus

              - **Personnel** : toutes les personnes que rencontre le client : la réceptionniste, le livreur à moto, la personne qui répond sur WhatsApp. Formez-les, car ce sont *eux* le service.
              - **Processus** : la façon dont le service est rendu : réservation, temps d'attente, étapes, suivi. Simple, rapide, prévisible.
              - **Preuves physiques** : ce que le client peut voir qui prouve la qualité : un salon propre, des uniformes, un certificat, un reçu, des avis, un profil WhatsApp Business professionnel.

              > **Exemple fictif.** *Bastos Beauty* (Yaoundé) a augmenté ses réservations en ajoutant un menu de réservation sur WhatsApp (processus), en formant le personnel à accueillir en français et en anglais (personnel) et en publiant des photos avant/après avec l'accord des clientes (preuves physiques).
            `),
            tip("Les services étant variables, écrivez des normes de service simples : accueil, délai de réponse, propreté, quoi dire en cas de retard."),
            check("Des photos avant/après et une salle d'attente propre sont des exemples de quel P ?", ["Prix", "Preuves physiques", "Processus", "Place (distribution)"], 1, "Ce sont des preuves tangibles d'un service intangible."),
            check("Situation : un salon de Yaoundé reçoit des plaintes : les résultats diffèrent selon la personne qui s'occupe de la cliente. Quelle est la meilleure première étape ?", ["Augmenter les prix", "Écrire des normes de service et former chaque coiffeuse à les appliquer", "Embaucher plus de coiffeuses", "Supprimer les plaintes"], 1, "Les services sont variables ; des normes et une formation réduisent les écarts."),
          ],
        },
      ],
    },
    {
      id: "product",
      title: "Décisions de produit",
      lessons: [
        {
          id: "product-levels",
          title: "Niveaux de produit, gammes et emballage",
          minutes: 8,
          blocks: [
            text(`
              ## Trois niveaux de produit

              1. **Avantage de base** : ce que le client achète vraiment. L'avantage de base d'une lampe solaire, c'est la lumière (et la sécurité, le temps d'étude) après la tombée de la nuit.
              2. **Produit réel** : fonctions, qualité, design, nom de marque, emballage.
              3. **Produit augmenté** : services en plus : livraison, installation, garantie, après-vente, crédit.

              La concurrence se gagne souvent au niveau **augmenté** : deux boutiques vendent le même modèle de téléphone, mais l'une installe vos applications, transfère vos contacts et donne une garantie de 3 mois.

              ## Gammes et formats

              Une **ligne de produits** est un groupe de produits liés ; la **largeur** est le nombre de lignes ; la **profondeur** est le nombre de versions dans chaque ligne. Au Cameroun, les **petits formats** (sachets, bâtonnets à l'unité, petites bouteilles) permettent aux clients à faible revenu ou payés à la journée d'acheter ce qu'ils peuvent se permettre aujourd'hui. Beaucoup de grandes marques vendent leurs plus gros volumes dans les plus petits formats.

              ## Emballage et étiquettes

              L'emballage protège, informe et fait vendre. Les étiquettes doivent être claires et dans les langues que lisent vos acheteurs (français et anglais pour les marques nationales), avec les ingrédients, la quantité, la date limite, les coordonnées du producteur et le mode d'emploi. Vérifiez les règles d'étiquetage de votre catégorie de produit auprès de l'autorité compétente (par exemple l'agence des normes ANOR pour les normes et le ministère du Commerce pour la consommation).
            `),
            tip("Demandez-vous : qu'est-ce qui ferait qu'un client passe devant deux concurrents pour acheter chez vous ? C'est souvent dans le produit augmenté."),
            check("L'installation gratuite et une garantie d'un an sur un kit solaire font partie de quel niveau ?", ["Avantage de base", "Produit réel", "Produit augmenté", "Prix"], 2, "Les services en plus forment le produit augmenté."),
            check("Situation : deux boutiques vendent le même téléphone à 50 000 FCFA. Vous voulez gagner sans baisser le prix. Quelle est la meilleure action ?", ["Baisser le prix quand même", "Ajouter des services au niveau augmenté : configuration, transfert des contacts, garantie de 3 mois", "Retirer la boîte", "Vendre seulement la nuit"], 1, "La concurrence se gagne souvent sur le produit augmenté."),
          ],
        },
        {
          id: "life-cycle-new-products",
          title: "Le cycle de vie du produit et les nouveaux produits",
          minutes: 8,
          blocks: [
            text(`
              ## Quatre phases

              | Phase | Ventes | Priorité marketing |
              | --- | --- | --- |
              | **Lancement** | faibles, lentes | notoriété, essai, explication ; peu de concurrents |
              | **Croissance** | en forte hausse | préférence, élargir la distribution ; arrivée des concurrents |
              | **Maturité** | stables, au plus haut | défendre sa part, se différencier, nouveaux usages, fidélité, maîtrise des coûts |
              | **Déclin** | en baisse | réduire les coûts, renouveler ou retirer |

              ## Lancer un nouveau produit

              1. **Recherche d'idées** : plaintes des clients, personnel, concurrents, autres pays.
              2. **Tri** : écarter les idées qui ne conviennent pas à vos clients, compétences ou moyens.
              3. **Test de concept** : décrire le produit aux clients cibles ; le comprennent-ils et le veulent-ils ?
              4. **Analyse économique** : coûts, prix, ventes attendues, bénéfice.
              5. **Développement** d'un échantillon ou d'une première version.
              6. **Marché test** : d'abord un quartier ou une ville.
              7. **Lancement** (commercialisation) avec un plan clair.

              Testez petit avant de miser gros : un test dans un quartier de Douala coûte bien moins qu'un lancement national raté.
            `),
            tip("Un produit minimum viable (la version la plus simple que les clients paieront) permet d'apprendre vite avec peu d'argent."),
            check("Les ventes sont stables et au plus haut, et les concurrents sont nombreux. Quelle phase est-ce ?", ["Lancement", "Croissance", "Maturité", "Déclin"], 2, "Maturité : ventes élevées et stables, forte concurrence."),
            check("Situation : les ventes de votre yaourt sont stables, les concurrents nombreux, et les clients fidèles continuent d'acheter. Quelle est la meilleure priorité ?", ["Lancer des campagnes de notoriété comme pour un nouveau produit", "Défendre la part : se différencier, récompenser la fidélité, trouver de nouveaux usages, maîtriser les coûts", "Retirer le produit immédiatement", "Doubler le prix"], 1, "Des ventes stables avec beaucoup de rivaux, c'est la maturité."),
          ],
        },
      ],
    },
    {
      id: "branding",
      title: "Construire une marque",
      lessons: [
        {
          id: "brand-identity",
          title: "Identité et promesse de marque",
          minutes: 8,
          blocks: [
            text(`
              ## Ce qu'est une marque

              Une **marque** est un nom, un signe ou un dessin qui identifie votre offre, **et** l'ensemble des attentes que les gens en ont. Le logo est l'étiquette ; la marque est la promesse qui se cache derrière, construite par chaque expérience.

              ## Les éléments de l'identité

              - **Nom** : facile à prononcer en français et en anglais (et dans les langues locales), facile à écrire sur WhatsApp, disponible comme nom de page et, si besoin, comme nom de domaine. Vérifiez qu'il ne signifie rien de gênant dans les langues locales ou en pidgin.
              - **Logo et couleurs** : simples, lisibles sur un petit écran de téléphone et en noir et blanc (prospectus photocopiés).
              - **Ton** : la façon dont vous écrivez et parlez : aimable, respectueuse, constante.
              - **Slogan** : une courte phrase qui résume la promesse.

              ## La promesse de marque

              Une phrase que toute l'équipe peut répéter et tenir : *« Votre colis à Yaoundé le lendemain, ou les frais de livraison remboursés. »* Chaque promesse non tenue coûte plus de confiance qu'aucune publicité ne peut en racheter.

              ## Protéger la marque

              Au Cameroun, les marques sont enregistrées auprès de l'**Organisation africaine de la propriété intellectuelle (OAPI)**, dont l'enregistrement couvre ses États membres. L'enregistrement protège votre nom et votre logo contre les copies.
            `),
            tip("Avant de choisir un nom, cherchez-le sur Facebook, TikTok et WhatsApp Business pour voir si quelqu'un l'utilise déjà."),
            check("Quelle est la meilleure description d'une marque ?", ["Seulement le logo", "Le nom et l'identité, plus les attentes des clients envers l'offre", "Le compte bancaire de l'entreprise", "Le prix du produit"], 1, "Une marque, c'est l'identité plus la promesse attendue par les clients."),
            check("Situation : vous avez choisi le nom « Kmer Glow » pour une crème. Avant d'imprimer 5 000 étiquettes, quelle est la meilleure vérification ?", ["Aucune : imprimer maintenant", "Chercher le nom sur les réseaux sociaux et à l'OAPI, et tester comment il sonne en français, en anglais et dans les langues locales", "Demander seulement à votre meilleur ami", "Agrandir le logo"], 1, "Vérifiez la disponibilité, le sens et la protection avant de dépenser en impression."),
          ],
        },
        {
          id: "brand-trust",
          title: "Capital de marque, confiance et marques bilingues",
          minutes: 7,
          blocks: [
            text(`
              ## Le capital de marque

              Le **capital de marque** est la valeur supplémentaire qu'apporte un nom de marque : les gens paient plus, essaient plus facilement ses nouveaux produits et pardonnent les petites erreurs. Il vient de la **notoriété** (on vous connaît), des **associations** (ce qu'on pense de vous), de la **qualité perçue** et de la **fidélité**.

              ## La confiance en pratique

              La confiance est le bien le plus précieux d'une jeune marque. Construisez-la avec : une vraie adresse et un numéro de téléphone ; des réponses rapides et polies ; des photos honnêtes (pas d'images volées) ; des prix clairs ; des reçus ; tenir ce que vous avez promis ; bien traiter les plaintes ; des avis et témoignages de clients **utilisés avec leur accord**.

              ## Les marques bilingues

              Pour un public national, gardez une seule identité avec **deux versions linguistiques** : même logo et mêmes couleurs, légendes en français et en anglais, personnel capable de répondre dans les deux langues. Traduisez le sens, pas mot à mot, et faites relire chaque texte par un locuteur natif. Ne traitez jamais une langue comme secondaire.

              ## La marque personnelle

              Le personnel de prospection et de vente porte aussi une marque personnelle : ponctuel, préparé, honnête et respectueux. On achète auprès de personnes en qui on a confiance.
            `),
            tip("Recueillez un court témoignage (texte ou note vocale) auprès de chaque client satisfait, et demandez clairement si vous pouvez le partager."),
            check("Qu'est-ce qui construit la confiance pour une jeune marque ?", ["Utiliser des photos de produits copiées sur un site étranger", "Des prix clairs, un numéro joignable et des promesses tenues", "Cacher l'adresse de la boutique", "Supprimer tous les commentaires négatifs sans répondre"], 1, "Honnêteté, disponibilité et promesses tenues construisent la confiance."),
            check("Situation : une cliente publie que la photo de votre produit ne correspondait pas à ce qu'elle a reçu. D'autres regardent. Qu'est-ce qui protège le mieux la confiance ?", ["Supprimer sa publication", "S'excuser, proposer une solution et utiliser désormais de vraies photos", "Dire qu'elle ment", "L'ignorer"], 1, "L'honnêteté et la correction de la cause reconstruisent la confiance."),
          ],
        },
      ],
    },
  ],
  questions: [
    ord("mix", "easy", "Remettez les 4P dans leur ordre habituel.", ["Produit", "Prix", "Place (distribution)", "Promotion"], "L'ordre habituel est Produit, Prix, Place, Promotion."),
    mc("mix", "easy", "Quel P couvre la livraison et les lieux où les clients peuvent acheter ?", ["Produit", "Prix", "Place (distribution)", "Promotion"], 2, "La place, c'est la distribution : où et comment les clients obtiennent le produit."),
    ms("mix", "medium", "Quels sont les trois P supplémentaires des services ? Plusieurs réponses possibles.", ["Personnel", "Processus", "Preuves physiques", "Packaging"], [0, 1, 2], "Les 7P ajoutent le Personnel, le Processus et les Preuves physiques."),
    mc("mix", "medium", "Une place vide dans le car d'aujourd'hui ne peut pas être vendue demain. Quelle caractéristique des services est-ce ?", ["L'intangibilité", "La périssabilité", "L'inséparabilité", "La variabilité"], 1, "La capacité de service non utilisée est perdue : c'est la périssabilité."),
    mc("mix", "medium", "La qualité du service change selon le membre du personnel qui vous sert. C'est…", ["La variabilité", "La périssabilité", "La propriété", "L'intangibilité"], 0, "La variabilité explique pourquoi les services ont besoin de normes et de formation."),
    tf("mix", "medium", "Une marque haut de gamme vendue au prix le plus bas dans un emballage déchiré est un exemple de marketing mix incohérent.", true, "Les P contredisent la position haut de gamme."),
    mc("mix", "medium", "Dans la vision des 4C, quel C correspond à la Place (distribution) ?", ["Coût", "Commodité", "Communication", "Valeur pour le client"], 1, "La commodité est la vision client de la distribution."),
    mc("mix", "hard", "Les étapes de réservation d'une clinique, le temps d'attente et les messages de suivi relèvent de quel P ?", ["Personnel", "Processus", "Preuves physiques", "Promotion"], 1, "La façon dont le service est rendu, c'est le processus."),
    mc("product", "easy", "L'avantage de base d'une lampe solaire est…", ["Son boîtier en plastique", "La lumière après la tombée de la nuit (et le temps d'étude et la sécurité qu'elle apporte)", "Son nom de marque", "Sa boîte"], 1, "L'avantage de base est ce que le client achète vraiment."),
    mc("product", "medium", "Pourquoi beaucoup de marques vendent-elles des sachets et des petits formats au Cameroun ?", ["Ils coûtent moins cher à fabriquer par gramme", "Les clients payés à la journée ou à faible revenu peuvent s'offrir de petites quantités aujourd'hui", "La loi l'exige", "Les grands formats ne se transportent pas"], 1, "Les petits formats correspondent à la façon dont beaucoup de clients gagnent et dépensent."),
    mc("product", "medium", "Le nombre de versions dans une ligne de produits est sa…", ["Largeur", "Profondeur", "Durée de cycle de vie", "Gamme de prix"], 1, "La profondeur est le nombre de versions dans une ligne ; la largeur est le nombre de lignes."),
    ms("product", "medium", "Que doit en général montrer l'étiquette d'un produit ? Plusieurs réponses possibles.", ["La quantité", "La date limite si nécessaire", "Les coordonnées du producteur", "Le code secret bancaire du propriétaire"], [0, 1, 2], "Les étiquettes informent les acheteurs ; jamais de secrets personnels."),
    ord("product", "medium", "Remettez les phases du cycle de vie du produit dans l'ordre.", ["Lancement", "Croissance", "Maturité", "Déclin"], "Les produits passent par le lancement, la croissance, la maturité et le déclin."),
    mc("product", "medium", "À quelle phase le marketing doit-il se concentrer sur la notoriété et l'essai du produit ?", ["Lancement", "Maturité", "Déclin", "Aucune"], 0, "Au lancement, peu de gens connaissent encore le produit."),
    mc("product", "medium", "Les ventes augmentent vite et de nouveaux concurrents arrivent. Quelle phase est-ce ?", ["Lancement", "Croissance", "Maturité", "Déclin"], 1, "Une forte croissance attire les concurrents."),
    ord("product", "hard", "Remettez ces étapes du lancement d'un nouveau produit dans l'ordre.", ["Recherche d'idées", "Tri", "Test de concept", "Analyse économique", "Marché test", "Lancement"], "Les idées sont triées, testées comme concepts, analysées, testées sur un marché, puis lancées."),
    tf("product", "medium", "Tester un nouveau produit dans un quartier avant un lancement national réduit le risque.", true, "Un petit test révèle les problèmes quand ils coûtent peu à corriger."),
    mc("branding", "easy", "Quelle organisation enregistre les marques pour le Cameroun ?", ["L'OAPI (Organisation africaine de la propriété intellectuelle)", "La Banque mondiale", "MTN", "La poste"], 0, "Le Cameroun est membre de l'OAPI, qui enregistre les marques pour ses États membres."),
    mc("branding", "medium", "Le capital de marque, c'est…", ["Le nombre de logos qu'une entreprise possède", "La valeur supplémentaire qu'apporte un nom de marque, comme la volonté de payer plus", "Le bâtiment de l'entreprise", "Son budget publicitaire"], 1, "Le capital vient de la notoriété, des associations, de la qualité perçue et de la fidélité."),
    mc("branding", "medium", "Que faut-il vérifier avant de choisir un nom de marque au Cameroun ?", ["Seulement qu'il vous plaît", "Qu'il est facile à prononcer et à écrire, n'a pas de sens gênant localement et n'est pas déjà utilisé", "Qu'il est le plus long possible", "Qu'il n'existe que dans une langue"], 1, "Le nom doit fonctionner pour vos publics et être disponible."),
    mc("branding", "medium", "Un bon logo pour le public camerounais doit…", ["Fonctionner seulement en couleur sur de grands écrans", "Être lisible sur un petit écran de téléphone et en noir et blanc", "Contenir de longues phrases", "Changer tous les mois"], 1, "Les logos se voient sur des téléphones et des photocopies."),
    tf("branding", "medium", "Vous pouvez partager publiquement le témoignage d'un client sans le lui demander.", false, "Demandez toujours l'autorisation avant de partager un témoignage."),
    mc("branding", "medium", "La meilleure façon de créer une marque bilingue est de…", ["Traduire mot à mot avec un outil gratuit et publier", "Garder une seule identité et écrire les deux langues selon le sens, relues par des locuteurs natifs", "Utiliser seulement le français partout", "Créer deux marques sans lien"], 1, "Une marque, deux versions linguistiques bien écrites."),
    mc("branding", "hard", "Une marque promet la livraison à Yaoundé le lendemain, mais met souvent quatre jours. Quel est le principal effet à long terme ?", ["Un capital de marque plus élevé", "Une confiance perdue que la publicité ne rachète pas facilement", "Des coûts plus bas", "Rien"], 1, "Les promesses non tenues détruisent la confiance et le capital de marque."),
    ms("branding", "medium", "Qu'est-ce qui construit le capital de marque ? Plusieurs réponses possibles.", ["La notoriété", "Des associations positives", "La qualité perçue", "Des promesses souvent non tenues"], [0, 1, 2], "Les promesses non tenues réduisent le capital de marque."),
    mc("mix", "hard", "Situation : les publicités d'une auto-école sont excellentes, mais les élèves attendent des semaines pour avoir un créneau et la voiture est sale. Quels P doit-elle corriger d'abord ?", ["Promotion et prix", "Processus et preuves physiques", "Seulement le produit", "Seulement la distribution"], 1, "Les délais de réservation relèvent du processus ; une voiture sale, des preuves physiques."),
    mc("product", "hard", "Situation : des clients à faible revenu de Garoua disent que votre huile de 1 litre est trop chère à acheter d'un coup. Quelle est la meilleure décision de produit ?", ["Arrêter de vendre là-bas", "Ajouter de petits formats qu'ils peuvent s'offrir aujourd'hui, avec des étiquettes claires", "Augmenter le prix", "Ne vendre que des bidons de 5 litres"], 1, "Les petits formats correspondent à la façon dont beaucoup de clients gagnent et dépensent."),
    mc("product", "medium", "Situation : vous avez une idée de nouveau snack. Avec un petit budget, quelle est la meilleure prochaine étape ?", ["Un lancement national", "Fabriquer un petit lot et le tester dans un quartier", "Construire une usine", "Se passer de l'avis des clients"], 1, "Testez petit avant de miser gros."),
    mc("branding", "hard", "Situation : votre marque vend à Douala et à Buea. Les légendes sont traduites en anglais par une machine et contiennent des erreurs. Les clients anglophones commentent que la marque « ne se soucie pas d'eux ». Quelle est la meilleure correction ?", ["N'utiliser que le français", "Faire écrire ou relire les textes anglais par un locuteur natif", "Supprimer les légendes", "Répondre en français"], 1, "Les deux langues méritent la même qualité."),
    mc("branding", "medium", "Situation : une cliente satisfaite envoie une note vocale qui félicite votre service. Vous voulez l'utiliser dans une publicité. Que faire d'abord ?", ["La publier immédiatement", "Lui demander son autorisation et expliquer où elle sera utilisée", "Changer ses mots", "La publier avec son numéro de téléphone"], 1, "Les témoignages ne s'utilisent qu'avec autorisation."),
  ],
});
