import { check, mc, ms, num, ord, text, tf, tip } from "../../lib/program-helpers.mjs";
import { balance } from "../balance.mjs";

export default balance({
  order: 8,
  id: "marketing-ads-email-analytics-ecommerce",
  title: "Publicité payante, e-mail et SMS, mesure d'audience et e-commerce",
  summary: "Cours 8 sur 9 du Programme Zebron Marketing et Marketing digital. Lancer des publicités Meta, Google et TikTok avec des budgets en FCFA, utiliser l'e-mail et le SMS avec accord, mesurer avec les outils d'analyse et les liens UTM, et vendre en ligne avec un paiement par mobile money.",
  description:
    "Ce cours transforme le marketing digital en résultats mesurables. Il couvre la publicité payante (objectifs, audiences, créations, budgets en FCFA, CPM, CPC, CTR, CPA et tests A/B sur Meta, Google et TikTok), l'e-mail et le SMS avec accord, la mesure d'audience (Google Analytics, statistiques des pages, liens UTM, suivi des conversions et tunnels) et l'e-commerce au Cameroun : places de marché, votre propre boutique en ligne, paiement par mobile money, livraison et retours.\n\nLes plateformes publicitaires changent souvent leurs outils et leurs prix : consultez leurs pages d'aide actuelles avant de dépenser. Toutes les entreprises et tous les chiffres des exemples sont fictifs.",
  level: "intermediate",
  cover: "sunrise",
  outcomes: [
    "Préparer et lancer une petite campagne payante avec un objectif clair et un budget en FCFA",
    "Calculer le CPM, le CPC, le CTR, le taux de conversion et le CPA",
    "Mener des campagnes e-mail et SMS avec accord et une désinscription facile",
    "Suivre les résultats avec des liens UTM, des outils d'analyse et des tunnels de conversion",
    "Mettre en place la vente en ligne avec paiement par mobile money, livraison et retours",
  ],
  skills: ["Publicité sociale", "Annonces sur les moteurs de recherche", "Indicateurs publicitaires", "E-mail marketing", "SMS marketing", "Analyse d'audience web", "E-commerce"],
  quiz: {
    name: "Marketing digital : publicité, e-mail, analyse et e-commerce",
    slug: "marketing-ads-email-analytics-ecommerce",
    description: "Publicité payante, indicateurs publicitaires, e-mail et SMS, analyse et e-commerce.",
    tags: ["marketing digital", "publicité facebook", "google ads", "e-mail marketing", "sms", "analyse", "e-commerce", "cameroun"],
  },
  topics: [
    { key: "ads", name: "Publicité payante", description: "Objectifs, audiences, créations, budgets et indicateurs publicitaires." },
    { key: "email-sms", name: "E-mail et SMS marketing", description: "Listes, accord, campagnes et désinscriptions." },
    { key: "analytics-ecommerce", name: "Analyse et e-commerce", description: "Liens UTM, tunnels, outils d'analyse et vente en ligne." },
  ],
  modules: [
    {
      id: "ads",
      title: "La publicité payante",
      lessons: [
        {
          id: "ads-setup",
          title: "Objectifs, audiences et créations",
          minutes: 9,
          blocks: [
            text(`
              ## Choisir d'abord l'objectif

              Les plateformes publicitaires optimisent ce que vous leur demandez : **notoriété** (beaucoup de gens la voient), **trafic** (clics), **interactions**, **prospects** (inscriptions), **messages** (discussions WhatsApp ou Messenger) ou **ventes**. Pour beaucoup de petites entreprises camerounaises, l'objectif **clic vers WhatsApp** (messages) fonctionne bien, car l'achat se fait dans la discussion.

              ## Les principales plateformes

              - Publicités **Meta** (Facebook et Instagram) : ciblage par lieu, âge, centres d'intérêt et comportements ; publicités qui ouvrent WhatsApp.
              - **Google Ads** : annonces sur le moteur de recherche montrées aux personnes qui cherchent déjà (« plombier Douala »), plus YouTube et le réseau display.
              - Publicités **TikTok** : portée auprès des jeunes avec de la vidéo courte.

              ## Les audiences

              Définissez soigneusement le **lieu** (une ville ou un rayon autour de votre boutique ou de votre zone de livraison), l'âge, la langue et les centres d'intérêt. Utilisez des **audiences personnalisées** (personnes qui ont interagi avec votre page, visité votre site, ou une liste de clients importée *seulement* si les clients ont donné leur accord) et des **audiences similaires** à vos meilleurs clients.

              ## Les créations

              Un message clair par publicité ; le produit en usage ; le prix ou le prix « à partir de » ; une première seconde forte en vidéo ; des sous-titres ; un appel à l'action clair ; le français ou l'anglais selon le public. Respectez les règles publicitaires : pas d'affirmations trompeuses, pas de produits interdits.
            `),
            tip("Booster une publication est le moyen le plus rapide de commencer, mais le Gestionnaire de publicités offre plus de contrôle sur les objectifs, audiences et emplacements."),
            check("Les clients achètent surtout en discutant. Quel objectif publicitaire convient souvent le mieux ?", ["Seulement la notoriété", "Les messages (clic vers WhatsApp)", "Seulement les vues de vidéo", "Les mentions « J'aime » de la page"], 1, "Un objectif messages amène les gens directement dans la conversation de vente."),
            check("Situation : vos clients décident dans les discussions WhatsApp. Vous avez 30 000 FCFA pour une campagne Facebook. Quel objectif est le meilleur ?", ["Les mentions « J'aime » de la page", "Les messages (clic vers WhatsApp)", "Les vues de vidéo", "La portée dans un autre pays"], 1, "Optimisez pour l'action qui mène aux ventes."),
          ],
        },
        {
          id: "ads-metrics",
          title: "Budgets, indicateurs et tests",
          minutes: 9,
          blocks: [
            text(`
              ## Des budgets en FCFA

              Commencez petit (par exemple quelques milliers de FCFA par jour pendant une semaine), apprenez, puis mettez plus d'argent sur ce qui marche. Rappelez-vous que les plateformes facturent en général dans une devise fixée, par carte ou par un autre moyen accepté ; vérifiez les frais de change et bancaires, et les moyens de paiement disponibles au Cameroun.

              ## Les indicateurs clés

              - **Impressions** : nombre de fois où la publicité a été affichée. **Portée** : nombre de personnes différentes qui l'ont vue.
              - **CPM** (coût pour mille impressions) = dépense ÷ impressions × 1 000.
              - **CTR** (taux de clics) = clics ÷ impressions × 100.
              - **CPC** (coût par clic) = dépense ÷ clics.
              - **Taux de conversion** = conversions ÷ clics × 100.
              - **CPA** (coût par acquisition / par résultat) = dépense ÷ conversions.
              - **ROAS** (retour sur dépense publicitaire) = recettes issues des publicités ÷ dépense publicitaire.

              > **Exemple fictif.** Une campagne de 50 000 FCFA a obtenu 100 000 impressions, 1 000 clics et 50 commandes. CPM = 500 FCFA ; CTR = 1 % ; CPC = 50 FCFA ; taux de conversion = 5 % ; CPA = 1 000 FCFA par commande.

              ## Les tests A/B

              Changez **une seule chose à la fois** (image, titre, audience) entre deux versions, diffusez-les en même temps avec des budgets proches, et gardez la gagnante. Laissez les tests tourner assez longtemps pour avoir assez de résultats avant de décider.

              ## Regarder le bon chiffre

              Les mentions « J'aime » coûtent peu. Jugez les campagnes au **coût par résultat qui compte** (discussions, commandes, inscriptions) et au bénéfice.
            `),
            tip("Comparez le CPA à votre bénéfice par commande. Si une commande vous rapporte 3 000 FCFA et coûte 4 000 FCFA en publicité, la campagne perd de l'argent, sauf si les clients rachètent."),
            check("Dépense de 30 000 FCFA, 600 clics. Quel est le CPC ?", ["50 FCFA", "500 FCFA", "20 FCFA", "18 000 FCFA"], 0, "CPC = 30 000 ÷ 600 = 50 FCFA."),
            check("Situation : publicité A : 40 000 FCFA, 20 commandes. Publicité B : 40 000 FCFA, 50 commandes. Le bénéfice par commande est de 1 500 FCFA. Quelle est la meilleure décision ?", ["Garder les deux à égalité", "Mettre le budget sur B (CPA 800 FCFA) ; arrêter ou corriger A (CPA 2 000 FCFA, une perte par commande)", "Garder A pour sa jolie image", "Arrêter toutes les publicités"], 1, "Jugez les publicités au coût par résultat comparé au bénéfice."),
          ],
        },
      ],
    },
    {
      id: "email-sms",
      title: "E-mail et SMS marketing",
      lessons: [
        {
          id: "email",
          title: "L'e-mail marketing",
          minutes: 8,
          blocks: [
            text(`
              ## Quand l'e-mail marche au Cameroun

              L'e-mail est fort pour les **clients entreprises**, les professionnels, les étudiants qui postulent à des opportunités et la **diaspora**. Beaucoup de consommateurs consultent WhatsApp plus que leurs e-mails : combinez les canaux.

              ## Construire une liste avec accord

              Recueillez les adresses seulement avec un **accord clair** (un formulaire d'inscription qui dit ce que les gens recevront et à quelle fréquence). N'achetez pas de listes : elles nuisent à la délivrabilité, brisent la confiance (et peuvent enfreindre les règles de protection des données). Envoyez tout de suite un e-mail de bienvenue.

              ## Une bonne campagne

              - **Objet** : court et précis (« Votre formation de 3 jours commence lundi à Akwa »).
              - **Texte d'aperçu** qui complète l'objet.
              - Un message principal et un **appel à l'action** (bouton).
              - Une mise en page légère : petites images, lisible sur téléphone.
              - Un lien de **désinscription** visible, et le nom et les coordonnées de votre organisation.

              ## Les indicateurs

              **Taux d'ouverture** (ouvertures ÷ e-mails délivrés ; moins fiable aujourd'hui car certaines applications ouvrent les messages automatiquement), **taux de clics** (clics ÷ délivrés), **taux de désinscription**, **taux de rebond**. Segmentez les listes (clients, prospects, entreprises, diaspora) et envoyez à chacun ce qui le concerne.
            `),
            tip("Avant chaque campagne, envoyez-vous un test sur un téléphone : vérifiez les liens, les images et l'orthographe dans les deux langues."),
            check("Quelle est la meilleure façon de construire une liste d'e-mails ?", ["Acheter une liste de 10 000 adresses", "Un formulaire d'inscription avec un accord clair sur ce que les gens recevront", "Copier les adresses des cartes de visite sans demander", "Aspirer des sites web"], 1, "Les listes avec accord marchent mieux et respectent les gens."),
            check("Situation : vous avez acheté une liste de 5 000 e-mails. La moitié rebondit et beaucoup vous signalent comme spam. Quelle est la meilleure suite ?", ["Acheter une liste plus grande", "Arrêter de l'utiliser ; construire une liste avec accord grâce à un formulaire d'inscription et un e-mail de bienvenue", "Envoyer plus souvent", "Retirer le lien de désinscription"], 1, "Les listes avec accord sont efficaces et respectent les gens."),
          ],
        },
        {
          id: "sms",
          title: "Le SMS marketing",
          minutes: 7,
          blocks: [
            text(`
              ## Pourquoi le SMS

              Le SMS marche sur **tous les téléphones**, sans données ni smartphone, et il est lu vite. Il convient aux rappels (rendez-vous, échéances de paiement, dates d'examens), aux offres courtes et aux alertes, et touche les publics ruraux et plus âgés.

              ## Bien faire

              - N'envoyez qu'aux personnes qui ont **accepté** de recevoir des messages, et incluez un moyen simple d'arrêter (par exemple « Répondez STOP » si votre prestataire le permet).
              - Montrez qui envoie (un nom d'expéditeur si votre prestataire le propose).
              - Restez court : un SMS standard contient environ **160 caractères** en caractères latins de base ; les accents et caractères spéciaux peuvent réduire ce nombre, et les messages plus longs sont facturés comme plusieurs SMS.
              - Envoyez à des heures raisonnables, pas tard le soir.
              - Utilisez un prestataire de SMS en masse ; comparez les prix par SMS en FCFA, les rapports de remise et l'assistance. La réglementation des télécoms s'applique aux envois en masse ; vérifiez les conditions du prestataire et les règles du régulateur des télécoms (ART).

              ## Exemple

              « KmerFresh : -20 % sur tous les jus ce samedi à Bonamoussadi. Commandez : wa.me/2376XXXXXXXX. STOP au 8XXX » (fictif ; utilisez toujours le vrai moyen de désinscription donné par votre prestataire).
            `),
            tip("Suivez les résultats des SMS avec un lien court et précis ou un code que les clients citent en commandant."),
            check("Pourquoi le SMS est-il utile pour les publics ruraux ou plus âgés ?", ["Il faut un smartphone et des données", "Il marche sur tous les téléphones sans internet", "Il est toujours gratuit", "Il permet de longues vidéos"], 1, "Le SMS atteint les téléphones simples sans données."),
            check("Situation : vous devez rappeler une date d'examen à 800 apprenants en zone rurale. Beaucoup ont des téléphones simples. Quel est le meilleur canal ?", ["L'e-mail", "Un SMS court, envoyé à ceux qui ont accepté, avec un moyen de désinscription", "TikTok", "Une bannière sur un site web"], 1, "Le SMS atteint les téléphones simples sans données."),
          ],
        },
      ],
    },
    {
      id: "analytics-ecommerce",
      title: "Analyse et e-commerce",
      lessons: [
        {
          id: "analytics",
          title: "Mesurer avec les outils d'analyse et les liens UTM",
          minutes: 9,
          blocks: [
            text(`
              ## Les outils

              - **Google Analytics** sur votre site : visiteurs, sources, pages, conversions.
              - **Google Search Console** : comment votre site apparaît dans la recherche, et quelles recherches amènent des visiteurs.
              - **Meta Business Suite / statistiques de page**, **statistiques TikTok**, statistiques de **WhatsApp Business**.
              - Un simple **tableur** pour les commandes, les sources et les recettes.

              ## Les liens UTM

              Ajoutez des paramètres UTM aux liens pour que l'outil d'analyse sache d'où viennent les visiteurs :

              \`https://example.cm/offre?utm_source=facebook&utm_medium=paid&utm_campaign=rentree2027\`

              - **utm_source** : le site ou la plateforme (facebook, tiktok, newsletter, prospectus).
              - **utm_medium** : le type de canal (paid, social, email, sms, qr).
              - **utm_campaign** : le nom de la campagne.

              Mettez des codes QR avec des liens UTM sur les prospectus pour mesurer la promotion hors ligne.

              ## Tunnels et conversions

              Définissez la **conversion** (une commande, un clic WhatsApp, une inscription) et suivez-la. Regardez le tunnel : visites → vues de produits → clics WhatsApp ou ajouts au panier → commandes. La plus grosse chute montre où travailler d'abord.

              ## Vie privée

              Dites aux visiteurs ce que vous suivez (une politique de confidentialité), ne recueillez que le nécessaire, et respectez les règles de consentement qui s'appliquent au Cameroun et dans les pays de vos visiteurs.
            `),
            tip("Nommez les campagnes de façon cohérente (minuscules, sans espaces) : vous vous remercierez quand vous comparerez les mois."),
            check("Quel paramètre UTM indique le type de canal, comme paid, email ou sms ?", ["utm_source", "utm_medium", "utm_campaign", "utm_content"], 1, "utm_medium est le type de canal."),
            check("Situation : vous lancez en même temps des prospectus, des publicités Facebook et un e-mail, et vous ne savez pas lequel amène les visiteurs. Quelle est la meilleure solution ?", ["Deviner", "Utiliser un lien UTM par canal et des codes QR sur les prospectus", "Arrêter les trois", "Utiliser le même lien partout"], 1, "Les liens UTM montrent d'où viennent les visiteurs."),
          ],
        },
        {
          id: "ecommerce",
          title: "L'e-commerce au Cameroun",
          minutes: 9,
          blocks: [
            text(`
              ## Les façons de vendre en ligne

              - **Commerce social** : catalogue WhatsApp, boutiques Facebook et Instagram ou Marketplace, TikTok.
              - **Places de marché et petites annonces** : plateformes où de nombreux vendeurs publient leurs produits (vérifiez leurs commissions et leurs règles de livraison et de paiement).
              - **Votre propre boutique en ligne** : un site avec un catalogue et un paiement (créateurs de sites ou plateformes d'e-commerce qui acceptent les paiements locaux).

              ## Le paiement par mobile money

              Les clients attendent **MTN MoMo** et **Orange Money**. Les boutiques en ligne s'y connectent par des **agrégateurs de paiement** ou les services marchands des opérateurs, qui permettent aux clients de confirmer le paiement sur leur téléphone. Comparez les frais, les délais de reversement, les opérateurs pris en charge et l'assistance. Affichez toujours le **total** (produit + livraison) avant le paiement, et envoyez une confirmation.

              ## Les éléments de confiance

              De vraies photos, des prix clairs en FCFA, les zones et délais de livraison, les moyens de paiement (y compris le paiement à la livraison quand c'est possible), une **politique de retour et de remboursement**, les coordonnées, des avis et un site sécurisé (HTTPS).

              ## L'organisation

              Un stock qui correspond au site ; un emballage qui protège ; un partenaire de livraison ; une procédure de retour ; un service client sur WhatsApp. Vendre à la diaspora peut aussi demander des moyens de paiement internationaux et la livraison à la famille au Cameroun (« j'achète ici, livrez maman à Bafoussam »).
            `),
            tip("Commencez par le commerce social et le paiement à la livraison ; ajoutez une vraie boutique en ligne quand le volume de commandes le justifie."),
            check("Qu'est-ce qui crée la confiance dans une boutique en ligne ?", ["Aucune politique de retour", "Des prix clairs en FCFA, des délais de livraison, une politique de retour et des coordonnées", "Des photos génériques de produits que vous ne vendez pas", "Des frais de livraison cachés"], 1, "La transparence réduit le risque pour l'acheteur."),
            check("Situation : beaucoup de visiteurs de votre boutique ajoutent au panier mais peu paient. Le paiement n'accepte que les cartes internationales. Quel est le meilleur changement ?", ["Supprimer le panier", "Ajouter MoMo et Orange Money via un agrégateur, et le paiement à la livraison quand c'est possible", "Augmenter les prix", "Cacher les frais de livraison"], 1, "Proposez les moyens de paiement que les clients utilisent."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("ads", "easy", "Que faut-il choisir en premier quand on crée une campagne publicitaire ?", ["La couleur de la publicité", "L'objectif de la campagne", "Le nombre de hashtags", "La police"], 1, "Les plateformes optimisent l'objectif que vous choisissez."),
    mc("ads", "medium", "Les annonces Google sur le moteur de recherche sont montrées…", ["Aux personnes qui cherchent déjà des mots liés", "Seulement à vos abonnés", "À des personnes au hasard sans intérêt", "Aux personnes sans internet"], 0, "Les annonces de recherche correspondent à ce que les gens cherchent."),
    mc("ads", "medium", "Une audience similaire, c'est…", ["Des personnes qui ressemblent à une audience existante, comme vos meilleurs clients", "Le personnel de vos concurrents", "Des gens qui ressemblent à votre logo", "Seulement votre famille"], 0, "Les plateformes trouvent de nouvelles personnes semblables à une audience source."),
    num("ads", "medium", "Dépense de 40 000 FCFA pour 80 000 impressions. Quel est le CPM en FCFA ?", 500, 0, "CPM = 40 000 ÷ 80 000 × 1 000 = 500 FCFA."),
    num("ads", "medium", "Une publicité a obtenu 50 000 impressions et 750 clics. Quel est le CTR en pourcentage ?", 1.5, 0.01, "CTR = 750 ÷ 50 000 × 100 = 1,5 %."),
    num("ads", "medium", "Une dépense de 60 000 FCFA a produit 40 commandes. Quel est le CPA en FCFA ?", 1500, 0, "CPA = 60 000 ÷ 40 = 1 500 FCFA par commande."),
    num("ads", "hard", "Des publicités ont coûté 100 000 FCFA et rapporté 350 000 FCFA de recettes. Quel est le ROAS (recettes ÷ dépense publicitaire) ?", 3.5, 0.01, "ROAS = 350 000 ÷ 100 000 = 3,5."),
    mc("ads", "medium", "Dans un test A/B, il faut…", ["Changer plusieurs choses à la fois", "Changer une seule chose à la fois et diffuser les deux versions en même temps", "Diffuser la version A en janvier et la B en juin", "Arrêter après une heure"], 1, "Un seul changement, en même temps, avec assez de résultats."),
    tf("ads", "medium", "Les mentions « J'aime » de la page sont la meilleure mesure de la rentabilité d'une campagne.", false, "Jugez au coût par résultat qui compte et au bénéfice."),
    mc("ads", "hard", "Le bénéfice par commande est de 3 000 FCFA et le CPA de 4 000 FCFA. Qu'est-ce qui est vrai ?", ["La campagne est très rentable", "Chaque commande perd de l'argent à la première vente, sauf si les clients rachètent", "Le CPA ne compte pas", "Le bénéfice est de 7 000 FCFA par commande"], 1, "Un CPA supérieur au bénéfice par commande signifie une perte au premier achat."),
    mc("email-sms", "easy", "Chaque e-mail marketing doit contenir…", ["Un lien de désinscription visible", "Le mot de passe du client", "Dix offres différentes", "Aucun nom d'expéditeur"], 0, "Les gens doivent pouvoir arrêter facilement de recevoir les e-mails."),
    tf("email-sms", "medium", "Acheter des listes d'e-mails est un bon moyen de grandir vite.", false, "Les listes achetées nuisent à la délivrabilité et à la confiance et peuvent enfreindre les règles de protection des données."),
    mc("email-sms", "medium", "Quel public est souvent bien touché par l'e-mail ?", ["Les clients entreprises et la diaspora", "Les personnes sans téléphone", "Seulement les enfants", "Personne"], 0, "Les professionnels, les entreprises et la diaspora utilisent l'e-mail."),
    mc("email-sms", "medium", "Environ combien de caractères latins de base tiennent dans un SMS standard ?", ["60", "160", "500", "1 000"], 1, "Un SMS standard contient environ 160 caractères de base."),
    ms("email-sms", "medium", "Quelles sont de bonnes pratiques du SMS ? Plusieurs réponses possibles.", ["N'envoyer qu'aux personnes qui ont accepté", "Inclure un moyen simple d'arrêter", "Envoyer à des heures raisonnables", "Envoyer à 2 h du matin pour attirer l'attention"], [0, 1, 2], "Accord, désinscription et horaire respectent les destinataires."),
    mc("email-sms", "medium", "Pourquoi le taux d'ouverture est-il moins fiable aujourd'hui ?", ["Les e-mails ne peuvent pas être ouverts", "Certaines applications ouvrent les messages automatiquement, ce qui gonfle les ouvertures", "Il est toujours de zéro", "Il ne compte que le spam"], 1, "Les ouvertures automatiques faussent le taux ; les clics sont plus fiables."),
    mc("email-sms", "hard", "Quel objet d'e-mail est le plus fort ?", ["Lettre d'information n° 12", "Votre formation de 3 jours commence lundi à Akwa", "Bonjour !!!", "Important important important"], 1, "Les objets précis et pertinents sont ouverts."),
    mc("analytics-ecommerce", "easy", "Quel paramètre UTM nomme en général la plateforme, comme facebook ou newsletter ?", ["utm_source", "utm_medium", "utm_campaign", "utm_term"], 0, "utm_source nomme la source."),
    mc("analytics-ecommerce", "medium", "Comment mesurer les visites venant d'un prospectus imprimé ?", ["C'est impossible", "Mettre dessus un code QR avec un lien UTM", "Compter le papier restant", "Demander à l'imprimeur"], 1, "Les codes QR avec liens UTM relient le hors-ligne aux données en ligne."),
    mc("analytics-ecommerce", "medium", "Quel outil montre les recherches qui amènent des visiteurs sur votre site ?", ["Google Search Console", "Le statut WhatsApp", "Une calculatrice", "Facebook Marketplace"], 0, "Search Console indique les requêtes et la performance dans la recherche."),
    ord("analytics-ecommerce", "medium", "Remettez dans l'ordre un tunnel typique de boutique en ligne.", ["Visite", "Vue du produit", "Ajout au panier ou clic WhatsApp", "Commande"], "Les clients visitent, regardent, ajoutent ou cliquent, puis commandent."),
    mc("analytics-ecommerce", "medium", "Au Cameroun, les boutiques en ligne acceptent en général MoMo et Orange Money par…", ["Des agrégateurs de paiement ou les services marchands des opérateurs", "Les codes secrets des clients envoyés par e-mail", "Des chèques papier", "Rien : c'est impossible"], 0, "Les agrégateurs et services marchands relient le paiement en ligne au mobile money."),
    ms("analytics-ecommerce", "medium", "Qu'est-ce qui crée la confiance dans une boutique en ligne ? Plusieurs réponses possibles.", ["Une politique de retour et de remboursement", "Des zones et délais de livraison clairs", "Des coordonnées", "Des frais cachés ajoutés après le paiement"], [0, 1, 2], "Les frais cachés détruisent la confiance."),
    tf("analytics-ecommerce", "medium", "Il faut afficher le prix total, livraison comprise, avant que le client paie.", true, "Afficher le total complet est honnête et réduit les litiges."),
    mc("analytics-ecommerce", "hard", "Votre tunnel : 2 000 visites, 800 vues de produits, 100 clics WhatsApp, 60 commandes. Quelle étape a le taux de conversion le plus faible ?", ["Des visites aux vues de produits", "Des vues de produits aux clics WhatsApp", "Des clics WhatsApp aux commandes", "Toutes les étapes sont égales"], 1, "Visites vers vues 40 %, vues vers clics 12,5 %, clics vers commandes 60 % : l'étape vues vers clics est la plus faible."),
    mc("ads", "hard", "Situation : une campagne a dépensé 80 000 FCFA et apporté 40 commandes de 10 000 FCFA avec une marge brute de 30 %. Est-elle rentable dès la première vente ?", ["Oui : 400 000 FCFA de ventes", "Oui : la marge brute de 120 000 FCFA dépasse les 80 000 FCFA dépensés", "Non : elle a perdu de l'argent", "On ne peut pas savoir"], 1, "40 × 10 000 × 30 % = 120 000 FCFA de marge brute > 80 000 FCFA."),
    mc("ads", "medium", "Situation : vous voulez savoir si une publicité photo ou vidéo marche mieux. Quel est le meilleur test ?", ["Diffuser la photo en mai et la vidéo en juillet", "Diffuser les deux en même temps avec des budgets proches et la même audience", "Changer l'audience et la création en même temps", "Demander à un ami"], 1, "Un test A/B change une seule chose et diffuse les deux versions ensemble."),
    mc("email-sms", "hard", "Situation : votre SMS dit « Grande promotion !!! Venez nous voir », sans nom d'expéditeur, envoyé à 23 h. Les résultats sont faibles et des gens se plaignent. Quelle est la meilleure réécriture ?", ["Le renvoyer à 2 h du matin", "Un nom d'expéditeur, une offre et une date précises, un lien court et un moyen de désinscription, envoyé en journée", "Le passer à 500 caractères", "Retirer la désinscription"], 1, "Des SMS clairs, acceptés et bien programmés marchent mieux."),
    mc("analytics-ecommerce", "hard", "Situation : 3 000 visites, 1 200 vues de produits, 600 clics WhatsApp, 60 commandes. Quelle étape faut-il améliorer d'abord ?", ["Visites vers vues (40 %)", "Vues vers clics (50 %)", "Clics vers commandes (10 %)", "Aucune"], 2, "Clics vers commandes est l'étape la plus faible : améliorez les réponses, les prix ou la confiance dans la discussion."),
    mc("analytics-ecommerce", "medium", "Situation : une cliente à l'étranger veut payer en ligne une livraison pour sa famille à Bamenda. Que doit proposer votre boutique ?", ["Seulement le paiement en espèces à la livraison", "Des moyens de paiement internationaux et une livraison claire à Bamenda, avec le total affiché avant le paiement", "Rien", "Un virement bancaire avec des frais cachés"], 1, "Servez les acheteurs de la diaspora avec des moyens de paiement adaptés et des totaux clairs."),
  ],
});
