import { check, mc, ms, ord, text, tf, tip } from "../../lib/program-helpers.mjs";
import { balance } from "../balance.mjs";

export default balance({
  order: 6,
  id: "marketing-digital-web-seo-content",
  title: "Les bases du marketing digital : sites web, référencement et contenu",
  summary: "Cours 6 sur 9 du Programme Zebron Marketing et Marketing digital. Le parcours client digital, les médias détenus, gagnés et payés, des sites et pages d'atterrissage légers pour mobile, la fiche Google Business Profile, le référencement en français et en anglais, et des contenus que les publics à faible connexion voient vraiment.",
  description:
    "Le premier cours de Marketing digital. Il explique le parcours client digital et la différence entre médias détenus, gagnés et payés ; comment créer un site ou une page d'atterrissage rapide, léger et pensé pour le mobile ; comment être trouvé sur Google (Google Business Profile, recherche locale, mots-clés en français et en anglais, bases du référencement sur la page) ; et comment planifier des contenus adaptés aux publics à faible connexion au Cameroun : calendrier éditorial, formats, storytelling et respect du droit d'auteur.\n\nToutes les entreprises des exemples sont fictives.",
  level: "intermediate",
  cover: "slate",
  outcomes: [
    "Décrire le parcours client digital et choisir entre médias détenus, gagnés et payés",
    "Préparer un site ou une page d'atterrissage léger, pensé pour le mobile, qui convertit",
    "Créer et optimiser une fiche Google Business Profile pour la recherche locale",
    "Appliquer les bases du référencement en français et en anglais",
    "Planifier et rédiger des contenus pour les publics à faible connexion avec un calendrier éditorial",
  ],
  skills: ["Stratégie digitale", "Pages d'atterrissage", "Référencement local", "Recherche de mots-clés", "Marketing de contenu", "Rédaction"],
  quiz: {
    name: "Marketing digital : sites web, référencement et contenu",
    slug: "marketing-digital-web-seo-content",
    description: "Parcours digital, types de médias, sites et pages d'atterrissage, référencement local et marketing de contenu.",
    tags: ["marketing digital", "référencement", "seo", "site web", "page d'atterrissage", "marketing de contenu", "google business profile", "cameroun"],
  },
  topics: [
    { key: "digital-basics", name: "Les bases du marketing digital", description: "Le parcours digital, les médias détenus, gagnés et payés, et les sites web." },
    { key: "seo", name: "Référencement et recherche locale", description: "Google Business Profile, mots-clés et référencement sur la page." },
    { key: "content", name: "Marketing de contenu", description: "Planification, formats, rédaction et droit d'auteur." },
  ],
  modules: [
    {
      id: "digital-basics",
      title: "Les bases du digital et les sites web",
      lessons: [
        {
          id: "digital-journey",
          title: "Le parcours digital et les types de médias",
          minutes: 8,
          blocks: [
            text(`
              ## Le parcours client digital

              Un modèle courant : **Notoriété** (on vous découvre : une vidéo TikTok, une publication partagée) → **Considération** (on compare : votre page, les avis, des questions sur WhatsApp) → **Conversion** (on commande et on paie) → **Fidélisation** (on rachète) → **Recommandation** (on vous recommande). Au Cameroun, le parcours saute souvent d'un canal à l'autre : vu sur Facebook, demandé sur WhatsApp, payé par MoMo, retiré en boutique.

              ## Médias détenus, gagnés et payés

              | Type | Ce que c'est | Exemples |
              | --- | --- | --- |
              | **Détenus** | Les canaux que vous contrôlez | Site web, catalogue WhatsApp Business, votre page Facebook, vos listes e-mail et SMS |
              | **Gagnés** | L'attention que les autres vous donnent | Partages, avis, articles de presse, bouche-à-oreille, mentions d'influenceurs non payées |
              | **Payés** | L'attention que vous achetez | Publicités Facebook et Instagram, annonces Google, influenceurs payés, publications sponsorisées |

              Un bon plan utilise les trois. Les plateformes sociales peuvent changer leurs règles ou fermer un compte à tout moment : construisez donc aussi des actifs **détenus** (un site, votre propre liste de clients avec leur accord).
            `),
            tip("Demandez à chaque nouveau client où il vous a vu pour la première fois, et notez-le : cela vous dit quel canal lance le parcours."),
            check("L'avis non payé d'un client sur Google est quel type de média ?", ["Détenu", "Gagné", "Payé", "Aucun"], 1, "L'attention que d'autres vous donnent librement, c'est un média gagné."),
            check("Situation : toutes vos ventes viennent d'une seule page Facebook. Quelle est la meilleure façon de réduire le risque de tout perdre si la page est bloquée ?", ["Ne rien faire", "Construire aussi des actifs détenus : un site simple et une liste de clients avec leur accord", "Ouvrir dix fausses pages", "Arrêter Facebook"], 1, "Les médias détenus que vous contrôlez réduisent le risque lié aux plateformes."),
          ],
        },
        {
          id: "websites-landing-pages",
          title: "Sites légers et pages d'atterrissage",
          minutes: 9,
          blocks: [
            text(`
              ## Avez-vous besoin d'un site ?

              Beaucoup de petites entreprises commencent par un catalogue WhatsApp Business et une page Facebook. Un site ajoute de la crédibilité (surtout auprès des entreprises et de la diaspora), peut être trouvé sur Google, et c'est un actif qui vous appartient. Il peut tenir sur une seule page.

              ## Pensé pour le mobile et léger

              La plupart des visiteurs arrivent sur téléphone, souvent avec une connexion lente ou chère. Donc :

              - Concevez d'abord pour un petit écran ; gros boutons ; texte lisible.
              - **Compressez les images** (visez bien moins de 200 Ko chacune) et évitez la lecture automatique des vidéos.
              - Gardez des pages rapides : peu de scripts et de polices ; testez avec PageSpeed Insights de Google.
              - Montrez l'essentiel en haut : ce que vous offrez, le prix ou le prix « à partir de », l'emplacement, et un **bouton WhatsApp** (lien wa.me) et un numéro de téléphone.

              ## Une page d'atterrissage qui convertit

              Une page, un objectif (une commande, une inscription, un appel). Structure : un **titre** clair avec le bénéfice ; une courte explication ; des preuves (témoignages avec accord, photos, chiffres) ; l'offre et le prix ; **un seul appel à l'action** répété (« Commander sur WhatsApp », « S'inscrire ») ; les réponses aux questions courantes (livraison, paiement par MoMo/Orange Money, retours). Retirez les menus et liens qui détournent de l'objectif.

              ## La langue

              Proposez une version française et une version anglaise pour les publics nationaux, avec un sélecteur clair, plutôt que de mélanger les deux sur une même ligne.
            `),
            tip("Ouvrez votre propre site sur un téléphone bon marché avec des données mobiles. S'il est lent pour vous, il est lent pour vos clients."),
            check("Que doit avoir une page d'atterrissage ?", ["Beaucoup d'objectifs et de menus différents", "Un objectif clair et un seul appel à l'action répété", "Seulement un logo", "De lourdes vidéos en lecture automatique"], 1, "La concentration augmente les conversions."),
            check("Situation : votre page d'atterrissage met 12 secondes à charger en données mobiles et propose 3 offres et 5 boutons. Les visiteurs partent. Quelle est la meilleure correction ?", ["Ajouter plus de photos", "Compresser les images, garder une seule offre et un seul appel à l'action WhatsApp", "Ajouter une vidéo", "Ajouter plus de menus"], 1, "Des pages rapides avec un seul objectif convertissent mieux."),
          ],
        },
      ],
    },
    {
      id: "seo",
      title: "Référencement et recherche locale",
      lessons: [
        {
          id: "local-search",
          title: "Google Business Profile et recherche locale",
          minutes: 8,
          blocks: [
            text(`
              ## Être sur la carte

              Quand quelqu'un cherche « pharmacie de garde Bonamoussadi » ou « phone repair Molyko Buea », Google affiche les entreprises proches sur une carte. Une fiche **Google Business Profile** gratuite vous y place.

              ## Bien la remplir

              - Le nom exact de l'entreprise (sans mots-clés ajoutés).
              - La bonne catégorie, l'adresse ou la zone desservie, et un **repère placé exactement** (beaucoup d'adresses camerounaises sont des repères : « après le carrefour Ndokoti, en face de la station » ; décrivez-les clairement).
              - Numéro de téléphone et WhatsApp, horaires (mis à jour les jours fériés), site web ou lien Facebook.
              - De vraies photos de la boutique, des produits et de l'équipe.
              - Produits ou services avec leurs prix quand c'est possible.

              ## Les avis

              Demandez aux clients satisfaits un avis et répondez à chaque avis, positif ou négatif, avec politesse. N'achetez ni n'écrivez jamais de faux avis : c'est contraire aux règles de Google et la fiche peut être suspendue.
            `),
            tip("Publiez une photo ou une actualité sur votre fiche toutes les une ou deux semaines ; une fiche active et complète paraît plus digne de confiance."),
            check("Qu'est-ce qui aide le plus une fiche Google Business Profile ?", ["Ajouter beaucoup de mots-clés au nom de l'entreprise", "Des informations exactes, un repère correct sur la carte, de vraies photos et des réponses aux avis", "Acheter de faux avis", "Laisser les horaires vides"], 1, "Une fiche exacte, complète et honnête marche le mieux et respecte les règles de Google."),
            check("Situation : votre pharmacie n'apparaît pas sur Google Maps quand les gens cherchent à proximité. Quelle est la meilleure première action ?", ["Acheter de faux avis", "Créer et compléter une fiche Google Business Profile avec un repère correct, les horaires et des photos", "Ajouter des mots-clés au nom", "Imprimer des prospectus"], 1, "Une fiche complète et exacte vous place sur la carte."),
          ],
        },
        {
          id: "seo-basics",
          title: "Mots-clés et référencement sur la page",
          minutes: 9,
          blocks: [
            text(`
              ## Comment fonctionnent les moteurs de recherche (simplement)

              Les moteurs de recherche **explorent** les pages, les **indexent**, puis les **classent** pour chaque recherche selon leur pertinence, leur utilité et leur fiabilité. Le référencement (SEO, *search engine optimisation*) les aide à comprendre et à faire confiance à vos pages. C'est un trafic gratuit, mais lent : les résultats prennent en général des semaines ou des mois.

              ## Des mots-clés dans les deux langues

              Trouvez les mots que les clients tapent vraiment, en **français et en anglais** : « traiteur mariage Douala » et « wedding caterer Douala » ; « cours de répétition Yaoundé » et « home lessons Yaoundé ». Utilisez les suggestions de recherche de Google, « Autres questions posées », et Google Search Console une fois votre site en ligne. Préférez des expressions précises et locales (**mots-clés de longue traîne**) à des mots larges comme « nourriture ».

              ## Les bases sur la page

              - **Balise titre** : le mot-clé principal et le lieu, en moins de 60 caractères environ.
              - **Méta-description** : un court résumé honnête qui donne envie de cliquer (elle ne change pas directement le classement).
              - Un seul **titre H1** clair, puis des sous-titres H2.
              - Un texte utile qui répond à la question, avec le mot-clé utilisé naturellement (sans bourrage).
              - Des noms de fichiers d'images descriptifs et un **texte alternatif**.
              - Des liens entre vos propres pages ; adapté au mobile et rapide.

              ## Hors de la page

              Les liens depuis des sites de confiance (presse locale, partenaires, associations, annuaires comme le répertoire de ressources de Zebron quand c'est pertinent) aident. N'achetez jamais de lots de liens.
            `),
            tip("Écrivez une page par service principal et par ville plutôt qu'une page pour tout."),
            check("Lequel est un mot-clé de longue traîne ?", ["nourriture", "traiteur mariage Bonapriso Douala", "boutique", "Cameroun"], 1, "Les mots-clés de longue traîne sont des expressions précises avec une intention claire."),
            check("Situation : votre site a une seule page pour tous les services à Douala et Yaoundé, uniquement en français. Les recherches en anglais ne vous trouvent jamais. Quel est le meilleur plan ?", ["Répéter les mots-clés beaucoup de fois", "Une page par service principal et par ville, avec des versions française et anglaise", "Supprimer le site", "N'utiliser que des images"], 1, "Des pages précises et les deux langues correspondent aux vraies recherches."),
          ],
        },
      ],
    },
    {
      id: "content",
      title: "Marketing de contenu",
      lessons: [
        {
          id: "content-planning",
          title: "Planifier les contenus",
          minutes: 8,
          blocks: [
            text(`
              ## Des contenus avec un but

              Le marketing de contenu consiste à offrir des contenus utiles, intéressants ou divertissants pour que les gens vous fassent confiance avant d'acheter. Mélangez les types, par exemple :

              - **Éduquer** : « Comment choisir un bon téléphone d'occasion », « 3 façons de garder les couleurs de votre pagne ».
              - **Inspirer / divertir** : les coulisses, des histoires de clients (avec accord), un humour local respectueux.
              - **Prouver** : avant/après, témoignages, chiffres.
              - **Vendre** : offres, nouveautés, prix.

              Un repère courant : la plupart des publications utiles ou divertissantes, une minorité directement commerciales.

              ## Le calendrier éditorial

              Un simple tableau : date, canal, sujet, format, langue, responsable, statut. Planifiez selon le calendrier camerounais : **rentrée scolaire** (septembre), **Noël et Nouvel An**, **Fête nationale (20 mai)**, **Fête de la Jeunesse (11 février)**, Journée de la femme (8 mars), Ramadan et Aïd, **Tabaski**, Pâques, fêtes locales (par exemple le Ngondo à Douala), la saison de football et les grands matchs.

              ## Les piliers de contenu

              Choisissez 3 à 5 thèmes dont vous parlez toujours (pour un centre de soutien scolaire : conseils d'étude, dates d'examens, réussites d'élèves, conseils aux parents). Ils gardent les contenus cohérents et fidèles à la marque.
            `),
            tip("Regroupez le travail : prenez les photos et les courtes vidéos de deux semaines en un après-midi, puis programmez-les."),
            check("Qu'est-ce qu'un calendrier éditorial ?", ["Seulement une liste des jours fériés", "Un plan de ce qu'on publie, quand, où, sous quel format, dans quelle langue et par qui", "Une liste des anniversaires des clients", "Les horaires de la boutique"], 1, "Il organise tous les contenus prévus."),
            check("Situation : la page d'une école ne publie que des publicités « Inscrivez-vous » et l'engagement baisse. Quel est le meilleur changement du plan de contenu ?", ["Publier plus de publicités", "Ajouter des publications utiles : conseils d'étude, dates d'examens, histoires d'élèves, autour des piliers de contenu", "Arrêter de publier", "Ne publier que des mèmes"], 1, "Les contenus utiles construisent la confiance ; les publications commerciales marchent ensuite mieux."),
          ],
        },
        {
          id: "writing-formats",
          title: "Rédaction, formats et droit d'auteur",
          minutes: 8,
          blocks: [
            text(`
              ## Des formats pour les publics à faible connexion

              - **Images** avec un texte court : légères et rapides. Toujours compressées.
              - **Courtes vidéos verticales** (15 à 60 secondes) : puissantes, mais gardez-les courtes et ajoutez des sous-titres (beaucoup regardent sans le son).
              - **Carrousels** et **publications texte** avec une première ligne forte.
              - **Notes vocales et audio** sur WhatsApp : personnelles et naturelles pour beaucoup de clients.

              ## Une rédaction qui marche

              Une accroche dès la première ligne ; une idée par publication ; des mots simples ; des phrases courtes ; un appel à l'action clair (« Écrivez "INFO" sur WhatsApp »). Le modèle **AIDA** aide : **Attention, Intérêt, Désir, Action**. Écrivez séparément les versions française et anglaise, ou indiquez clairement chaque langue ; n'utilisez le pidgin que s'il convient à la marque et au public.

              ## Droit d'auteur et honnêteté

              N'utilisez pas de photos, de musiques ou de vidéos sur lesquelles vous n'avez pas de droits : prenez les vôtres, utilisez des banques sous licence libre, ou demandez l'autorisation. La musique des vidéos sur les plateformes doit venir de leur bibliothèque sous licence. Montrez les vrais produits : des photos retouchées qui cachent les défauts trompent les clients. Ne publiez jamais d'images d'enfants sans l'autorisation de leurs parents.
            `),
            tip("Lisez votre première ligne à voix haute. Si elle ne vous ferait pas arrêter de faire défiler, réécrivez-la."),
            check("Quel choix de contenu convient le mieux à un public à faible connexion ?", ["Une vidéo HD de 10 minutes en lecture automatique", "Une image compressée avec un texte court, ou une courte vidéo sous-titrée", "Une brochure PDF de 50 Mo", "Un site animé très lourd"], 1, "Les formats légers touchent plus de monde à moindre coût pour eux."),
            check("Situation : pour une publication de la Fête de la Jeunesse, vous voulez utiliser une chanson populaire et une photo d'élèves. Que devez-vous faire ?", ["Les utiliser librement", "Utiliser une musique sous licence de la bibliothèque de la plateforme et obtenir l'accord des parents pour la photo", "Seulement flouter la photo", "Prendre une chanson sur YouTube"], 1, "Respectez le droit d'auteur et la vie privée des enfants."),
          ],
        },
      ],
    },
  ],
  questions: [
    ord("digital-basics", "medium", "Remettez les étapes du parcours client digital dans l'ordre.", ["Notoriété", "Considération", "Conversion", "Fidélisation", "Recommandation"], "Les clients découvrent, comparent, achètent, reviennent et recommandent."),
    mc("digital-basics", "easy", "Votre propre site et votre catalogue WhatsApp Business sont…", ["Des médias détenus", "Des médias gagnés", "Des médias payés", "Des médias traditionnels"], 0, "Les canaux que vous contrôlez sont des médias détenus."),
    mc("digital-basics", "easy", "Une publication Facebook sponsorisée est…", ["Un média détenu", "Un média gagné", "Un média payé", "Un média gratuit"], 2, "L'attention que vous achetez est un média payé."),
    tf("digital-basics", "medium", "Dépendre d'une seule plateforme sociale est risqué, car elle peut changer ses règles ou fermer des comptes.", true, "Les actifs détenus réduisent ce risque."),
    mc("digital-basics", "medium", "Pourquoi les sites destinés au public camerounais doivent-ils être légers ?", ["Les sites lourds sont premiers sur Google", "Beaucoup de visiteurs utilisent des téléphones avec une connexion lente ou chère", "Les sites légers ne peuvent pas afficher d'images", "Les navigateurs bloquent les sites lourds"], 1, "La rapidité et le coût des données comptent pour la plupart des visiteurs."),
    ms("digital-basics", "medium", "Que doit-on voir en haut de la page d'atterrissage d'une petite entreprise ? Plusieurs réponses possibles.", ["Ce que vous offrez", "Un bouton WhatsApp ou un numéro de téléphone", "L'emplacement ou la zone de livraison", "Toute l'histoire de l'entreprise depuis 1990"], [0, 1, 2], "L'essentiel d'abord ; une longue histoire peut venir plus tard, ou pas du tout."),
    mc("digital-basics", "medium", "Quel outil mesure la vitesse de chargement d'une page web ?", ["Google PageSpeed Insights", "Le statut WhatsApp", "Un tableur", "Google Traduction"], 0, "PageSpeed Insights mesure la vitesse des pages."),
    mc("digital-basics", "hard", "Une page d'atterrissage a cinq menus, trois offres et quatre boutons qui mènent à des endroits différents. Quel est le principal problème ?", ["Elle est trop courte", "Trop d'objectifs détournent les visiteurs de l'action que vous voulez", "Elle n'a pas de logo", "Aucun"], 1, "Une page, un objectif."),
    mc("seo", "easy", "Que signifie SEO ?", ["Optimisation pour les moteurs de recherche (référencement)", "Engagement social en ligne", "Opérations de vente et d'e-mail", "Commande électronique sécurisée"], 0, "Search engine optimisation : le référencement naturel."),
    mc("seo", "medium", "Quel outil gratuit aide une boutique à apparaître sur Google Maps pour les recherches locales ?", ["Google Business Profile", "Une publicité TikTok payante", "Une lettre d'information par e-mail", "Un prospectus imprimé"], 0, "Google Business Profile vous place dans les résultats locaux."),
    tf("seo", "medium", "Acheter de faux avis peut entraîner la suspension d'une fiche Google Business Profile.", true, "Les faux avis sont contraires aux règles de Google."),
    mc("seo", "medium", "Pourquoi prévoir des mots-clés en français et en anglais au Cameroun ?", ["Google ne fonctionne qu'en anglais", "Les clients cherchent dans les deux langues", "Les mots-clés français sont interdits", "Cela double automatiquement le classement"], 1, "Les publics cherchent dans la langue qu'ils utilisent."),
    mc("seo", "medium", "Quelle est une bonne balise titre pour la page d'un traiteur ?", ["Accueil", "Traiteur mariage à Douala | Wedding caterer – Ndolé Express", "Bienvenue sur notre site nous sommes les meilleurs", "Page 1"], 1, "Elle contient le service, la ville et la marque."),
    mc("seo", "medium", "Le texte alternatif des images aide…", ["Les moteurs de recherche et les personnes utilisant un lecteur d'écran à comprendre l'image", "Les images à charger plus lentement", "À cacher l'image", "À consommer plus de données"], 0, "Le texte alternatif décrit les images pour les moteurs de recherche et l'accessibilité."),
    ord("seo", "medium", "Remettez dans l'ordre les étapes de base des moteurs de recherche.", ["Explorer les pages", "Les indexer", "Les classer pour chaque recherche"], "Les moteurs explorent, indexent, puis classent."),
    mc("seo", "hard", "Lequel est du bourrage de mots-clés ?", ["Utiliser naturellement le mot-clé principal dans le titre et le texte", "Répéter « téléphone pas cher Douala » vingt fois dans un paragraphe", "Écrire un H1 clair", "Ajouter un texte alternatif"], 1, "Une répétition artificielle est du bourrage et peut nuire au classement."),
    tf("seo", "medium", "Les résultats du référencement prennent en général des semaines ou des mois à apparaître.", true, "Le référencement est lent mais apporte un trafic gratuit durable."),
    mc("content", "easy", "AIDA signifie…", ["Attention, Intérêt, Désir, Action", "Annonce, Information, Données, Analyse", "Audience, Image, Design, Annonces", "Alerte, Intérêt, Remise, Achat"], 0, "AIDA : Attention, Intérêt, Désir, Action."),
    mc("content", "medium", "Les piliers de contenu sont…", ["Les pieds d'un trépied photo", "3 à 5 thèmes dont une marque parle régulièrement", "Seulement des publicités payées", "Des filtres photo"], 1, "Les piliers gardent les contenus cohérents."),
    ms("content", "medium", "Quelles dates camerounaises sont utiles dans un calendrier éditorial ? Plusieurs réponses possibles.", ["La rentrée scolaire en septembre", "La Fête nationale le 20 mai", "La Fête de la Jeunesse le 11 février", "Une date au hasard sans signification pour le public"], [0, 1, 2], "Planifiez autour des moments qui comptent pour le public."),
    mc("content", "medium", "Beaucoup de gens regardent les vidéos sans le son. Que faut-il ajouter ?", ["Des sous-titres", "Des introductions plus longues", "Une musique plus forte", "Rien"], 0, "Les sous-titres portent le message sans le son."),
    mc("content", "medium", "Quelle première ligne est la meilleure accroche ?", ["Bonjour à tous, bon matin, comment allez-vous aujourd'hui", "La batterie de votre téléphone est vide à midi ? Voici 3 solutions.", "Publication numéro 47", "Notre entreprise a été créée en 2015"], 1, "Elle parle d'un problème et promet de la valeur."),
    tf("content", "easy", "Vous pouvez utiliser dans vos publicités n'importe quelle photo trouvée sur Google Images.", false, "La plupart des images sont protégées par le droit d'auteur ; utilisez les vôtres, des images sous licence ou autorisées."),
    mc("content", "hard", "Vous voulez publier des photos d'élèves lors d'un événement scolaire. Que devez-vous faire ?", ["Les publier : c'est une bonne publicité", "Obtenir d'abord l'autorisation des parents", "Flouter seulement les enseignants", "Les publier dans un groupe fermé sans demander"], 1, "Les images d'enfants exigent l'autorisation des parents."),
    mc("content", "medium", "Quel équilibre de publications est un repère courant ?", ["Seulement des publications commerciales", "Surtout des contenus utiles ou divertissants, avec une minorité de vente directe", "Jamais de publication sur les produits", "Seulement des mèmes"], 1, "La valeur d'abord construit la confiance ; les publications commerciales marchent ensuite mieux."),
    mc("digital-basics", "hard", "Situation : une cliente de la diaspora à Paris veut acheter un cadeau pour sa mère à Bafoussam, mais votre seul canal est un étal de marché. Quelle est la meilleure étape digitale ?", ["Rien", "Une page en ligne simple avec commande sur WhatsApp, livraison à Bafoussam et des moyens de paiement internationaux", "Un panneau publicitaire à Bafoussam", "Un SMS à sa mère"], 1, "Les canaux en ligne détenus touchent la diaspora."),
    mc("seo", "hard", "Situation : le nom de votre fiche est « Meilleure Pharmacie Pas Chère Douala 24h Ouverte Médicaments ». Google peut la suspendre. Que devez-vous faire ?", ["Ajouter plus de mots-clés", "Utiliser le nom exact de l'entreprise et mettre les détails dans la description et les catégories", "Créer une deuxième fiche", "Supprimer l'adresse"], 1, "Le bourrage de mots-clés dans le nom enfreint les règles de Google."),
    mc("seo", "medium", "Situation : un traiteur veut être trouvé par les couples qui préparent leur mariage à Douala. Quel mot-clé est le meilleur à cibler ?", ["nourriture", "traiteur mariage Douala / wedding caterer Douala", "Cameroun", "restaurant"], 1, "Des mots-clés précis de longue traîne correspondent à l'intention."),
    mc("content", "hard", "Situation : vos vidéos HD de 3 minutes ont peu de vues ; votre public utilise de petits forfaits de données. Quel est le meilleur changement ?", ["Faire des vidéos de 10 minutes", "De courtes vidéos verticales sous-titrées et des images compressées", "Ne publier que des PDF", "Publier moins"], 1, "Les formats légers touchent les publics à faible connexion."),
    mc("content", "medium", "Situation : votre calendrier éditorial de septembre est vide. Quel thème convient le mieux à une papeterie ?", ["Les cadeaux de Noël", "La rentrée scolaire : listes de fournitures, packs et conseils de rentrée", "Les vacances d'été à l'étranger", "Rien"], 1, "Planifiez les contenus autour des moments qui comptent pour le public."),
  ],
});
