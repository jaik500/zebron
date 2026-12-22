import { check, mc, ms, num, ord, text, tf, tip } from "../../lib/program-helpers.mjs";
import { balance } from "../balance.mjs";

export default balance({
  order: 7,
  id: "marketing-social-media-whatsapp",
  title: "Le marketing sur les réseaux sociaux et WhatsApp Business",
  summary: "Cours 7 sur 9 du Programme Zebron Marketing et Marketing digital. Choisir ses plateformes, bien utiliser Facebook, Instagram, TikTok et LinkedIn, vendre avec WhatsApp Business, animer une communauté et travailler honnêtement avec les influenceurs.",
  description:
    "Les réseaux sociaux sont l'endroit où beaucoup de Camerounais découvrent les marques, et WhatsApp celui où ils achètent. Ce cours couvre le choix des plateformes selon votre public ; les pages, groupes et Marketplace de Facebook ; la vidéo courte sur Instagram et TikTok ; LinkedIn pour la vente aux entreprises et le recrutement ; WhatsApp Business (profil, catalogue, étiquettes, réponses rapides, statut, listes de diffusion et tunnel de vente de WhatsApp au mobile money) ; l'animation de communauté, les réponses en cas de crise et le marketing d'influence.\n\nLes fonctions des plateformes changent souvent : consultez leurs pages d'aide actuelles. Toutes les entreprises des exemples sont fictives.",
  level: "intermediate",
  cover: "teal",
  outcomes: [
    "Choisir les plateformes sociales adaptées au public et à l'objectif",
    "Planifier des publications pour Facebook, Instagram, TikTok et LinkedIn",
    "Configurer WhatsApp Business et faire fonctionner un tunnel de vente de WhatsApp au mobile money",
    "Animer une communauté, gérer les commentaires et une crise sur les réseaux sociaux",
    "Travailler honnêtement avec des influenceurs et mesurer les résultats",
  ],
  skills: ["Stratégie réseaux sociaux", "WhatsApp Business", "Vidéo courte", "Animation de communauté", "Marketing d'influence", "Commerce social"],
  quiz: {
    name: "Marketing digital : réseaux sociaux et WhatsApp Business",
    slug: "marketing-social-media-whatsapp",
    description: "Plateformes, vente sur WhatsApp Business, animation de communauté et influenceurs.",
    tags: ["marketing digital", "réseaux sociaux", "whatsapp business", "facebook", "tiktok", "instagram", "linkedin", "cameroun"],
  },
  topics: [
    { key: "platforms", name: "Plateformes sociales", description: "Choix des plateformes ; Facebook, Instagram, TikTok et LinkedIn." },
    { key: "whatsapp", name: "WhatsApp Business", description: "Profil, catalogue, étiquettes, statut, diffusions et tunnel de vente." },
    { key: "community", name: "Communauté et influenceurs", description: "Engagement, modération, crises et marketing d'influence." },
  ],
  modules: [
    {
      id: "platforms",
      title: "Choisir et utiliser les plateformes",
      lessons: [
        {
          id: "choose-platforms",
          title: "Choisir ses plateformes",
          minutes: 7,
          blocks: [
            text(`
              ## Partir du public et de l'objectif

              N'essayez pas d'être partout. Demandez-vous : où **ma cible** passe-t-elle son temps, et que veux-je qu'elle fasse ?

              | Plateforme | Points forts | Usage typique |
              | --- | --- | --- |
              | **Facebook** | Très utilisé ; pages, groupes, Marketplace, événements, outils publicitaires précis | Découverte, communauté, ventes locales, publicités vers des publics précis |
              | **WhatsApp** | Conversations personnelles, notes vocales, catalogue, statut | Questions, commandes, liens de paiement, après-vente |
              | **TikTok** | Vidéo courte verticale, public jeune, portée rapide | Notoriété, tendances, démonstrations, divertissement |
              | **Instagram** | Visuel : photos, Reels, Stories | Mode, beauté, cuisine, événements, art de vivre |
              | **LinkedIn** | Professionnels et entreprises | Vente B2B, partenariats, recrutement, expertise |
              | **YouTube** | Vidéos plus longues, tutoriels, recherche | Tutoriels, tests de produits (attention au coût des données) |

              Consultez des données d'audience actuelles (par exemple celles des outils publicitaires des plateformes, qui estiment la taille des publics par ville et âge) plutôt que de deviner.

              ## Une marque, des formats adaptés

              Gardez la même identité partout, mais adaptez le format : une démonstration TikTok de 20 secondes, une publication Facebook avec le prix et le lien WhatsApp, un article LinkedIn pour les entreprises.
            `),
            tip("Deux plateformes bien tenues valent mieux que cinq mal tenues. N'ajoutez une plateforme que si vous pouvez y publier et répondre régulièrement."),
            check("Une entreprise qui vend un logiciel de comptabilité aux entreprises de Douala doit donner la priorité à…", ["LinkedIn, avec un suivi sur WhatsApp", "Seulement des danses sur TikTok", "Aucun réseau social", "Seulement des panneaux publicitaires"], 0, "LinkedIn touche les professionnels ; WhatsApp poursuit la conversation."),
            check("Situation : vous vendez un logiciel de comptabilité aux PME et n'avez le temps que pour deux plateformes. Quelle paire est la meilleure ?", ["TikTok et Snapchat", "LinkedIn et WhatsApp Business", "Instagram et TikTok", "Aucune"], 1, "Les professionnels sont sur LinkedIn ; WhatsApp poursuit la conversation."),
          ],
        },
        {
          id: "platform-tactics",
          title: "Tactiques pour Facebook, Instagram, TikTok et LinkedIn",
          minutes: 9,
          blocks: [
            text(`
              ## Facebook

              Une **Page** complète (catégorie, téléphone, bouton WhatsApp, adresse, horaires). Publiez régulièrement ; utilisez les **Groupes** (votre propre communauté, ou des groupes locaux dont les règles autorisent les publications commerciales) ; mettez vos produits sur **Marketplace** quand c'est possible ; faites des **Lives** pour les lancements et les questions-réponses. Répondez vite aux commentaires et aux messages.

              ## Instagram

              Des visuels propres et cohérents ; des **Reels** pour la portée ; des **Stories** pour l'actualité du jour, les sondages et les questions ; des « à la une » pour les prix, la livraison et les avis.

              ## TikTok

              Une accroche dans les 1 à 2 premières secondes ; montrez le produit en usage ; suivez les tendances qui conviennent à votre marque ; publiez souvent ; répondez aux commentaires en vidéo. Respectez l'âge minimum de TikTok (13 ans) et ne ciblez jamais les enfants avec des contenus inadaptés.

              ## LinkedIn

              Une page entreprise et des profils actifs du personnel ; partagez des analyses utiles, des études de cas, des événements et des offres d'emploi ; écrivez personnellement aux décideurs (pas de messages copiés-collés en masse).

              ## Portée organique et engagement

              Les plateformes ne montrent vos publications qu'à une partie de vos abonnés. Les publications qui reçoivent tôt des **commentaires, partages et enregistrements** vont plus loin. Posez des questions, répondez à chaque commentaire, et publiez quand votre public est en ligne (consultez les statistiques de votre page).

              **Taux d'engagement** = (réactions + commentaires + partages) ÷ portée × 100.
            `),
            tip("Filmez à la verticale, avec une bonne lumière et un son clair. Un téléphone suffit."),
            check("Une publication a touché 2 000 personnes et reçu 80 réactions, 15 commentaires et 5 partages. Quel est son taux d'engagement ?", ["2 %", "5 %", "10 %", "50 %"], 1, "(80 + 15 + 5) ÷ 2 000 × 100 = 5 %."),
            check("Situation : vos vidéos TikTok commencent par 8 secondes d'animation du logo. Les vues chutent après 2 secondes. Quelle est la meilleure correction ?", ["Allonger le logo", "Commencer par l'accroche : le produit en usage ou le problème qu'il résout", "Publier moins souvent", "Retirer les sous-titres"], 1, "Les premières secondes décident si les gens continuent à regarder."),
          ],
        },
      ],
    },
    {
      id: "whatsapp",
      title: "Vendre avec WhatsApp Business",
      lessons: [
        {
          id: "whatsapp-setup",
          title: "Configurer WhatsApp Business",
          minutes: 8,
          blocks: [
            text(`
              ## L'application

              L'application gratuite **WhatsApp Business** ajoute des outils à WhatsApp :

              - **Profil d'entreprise** : nom, catégorie, description, adresse, horaires, site web, lien du catalogue.
              - **Catalogue** : produits ou services avec photos, prix et descriptions que les clients peuvent parcourir et vous envoyer.
              - **Étiquettes** : pour organiser les discussions (nouveau client, commande reçue, payé, livré, à relancer).
              - **Réponses rapides** : réponses enregistrées aux questions courantes (prix, frais de livraison, numéros de paiement).
              - Messages d'**accueil** et d'**absence**.
              - **Statut** : photos et vidéos visibles pendant 24 heures par vos contacts qui ont aussi enregistré votre numéro (selon vos paramètres de confidentialité).
              - **Listes de diffusion** : un message envoyé individuellement à de nombreux contacts ; seules les personnes qui ont **enregistré votre numéro** le reçoivent, ce qui favorise un contact avec autorisation.

              Les grandes entreprises peuvent utiliser la **plateforme WhatsApp Business** (via Meta ou un prestataire agréé) pour des messages automatisés et en grand volume ; les messages lancés par l'entreprise y utilisent des modèles approuvés et peuvent être facturés.

              ## Les règles

              Respectez les politiques Business et Commerce de WhatsApp : obtenez l'autorisation des gens avant de leur écrire, laissez-les arrêter facilement, et ne vendez pas de produits interdits. Les comptes que beaucoup d'utilisateurs bloquent ou signalent peuvent être restreints.
            `),
            tip("Mettez votre lien WhatsApp (wa.me/237…) sur chaque publication, prospectus, reçu et sur la porte de la boutique."),
            check("Qui reçoit vos messages de diffusion WhatsApp ?", ["Toute personne qui a un téléphone au Cameroun", "Les contacts de la liste qui ont enregistré votre numéro", "Seulement vos groupes", "Quiconque cherche votre nom"], 1, "Les diffusions atteignent les membres de la liste qui ont enregistré votre numéro."),
            check("Situation : les clients posent sans cesse les trois mêmes questions sur WhatsApp : le prix, les frais de livraison et le numéro de paiement. Les réponses prennent des heures. Quelle est la meilleure correction ?", ["Ne plus répondre", "Configurer des réponses rapides, un catalogue et des étiquettes", "Utiliser un compte personnel", "Répondre une fois par jour"], 1, "Les outils de WhatsApp Business accélèrent les réponses."),
          ],
        },
        {
          id: "whatsapp-funnel",
          title: "Le tunnel de vente de WhatsApp au mobile money",
          minutes: 9,
          blocks: [
            text(`
              ## Un tunnel typique au Cameroun

              1. **Découverte** : une vidéo TikTok, une publicité ou une publication Facebook, un statut, ou un ami transfère votre catalogue.
              2. **Clic pour discuter** : bouton « Nous écrire sur WhatsApp » ou lien wa.me.
              3. **Conversation** : réponse rapide avec prix et photos ; réponses aux questions (taille, couleur, délai de livraison).
              4. **Confirmation de commande** : un message récapitulatif : articles, total, adresse ou repère de livraison, frais de livraison, heure.
              5. **Paiement** : MTN MoMo ou Orange Money vers le numéro de l'entreprise (acompte ou totalité), ou paiement à la livraison ; vérifiez la réception sur votre propre compte.
              6. **Livraison** et reçu.
              7. **Suivi** : message de remerciement, demande d'avis, proposition de rejoindre votre liste d'actualités (avec accord).

              ## Mesurer chaque étape

              Comptez les discussions ouvertes, les commandes confirmées, les paiements reçus et les commandes répétées. Beaucoup de discussions mais peu de commandes : améliorez les réponses, les prix ou la confiance ; beaucoup de commandes mais peu de paiements : simplifiez le paiement ou la confirmation.

              > **Exemple fictif.** *KmerFresh Jus* (Bonamoussadi) a obtenu 400 discussions en un mois grâce à une vidéo TikTok, 120 commandes confirmées et 100 livraisons payées. Conversion discussion-commande : 120 ÷ 400 = 30 % ; commande-paiement : 100 ÷ 120 ≈ 83 %. Ils ont ajouté une réponse rapide avec les frais de livraison par zone, et les refus ont baissé.
            `),
            tip("La rapidité de réponse fait vendre. Un client qui attend deux heures a souvent déjà acheté ailleurs."),
            check("400 discussions ont donné 120 commandes confirmées. Quel est le taux de conversion discussion-commande ?", ["12 %", "30 %", "40 %", "83 %"], 1, "120 ÷ 400 = 30 %."),
            check("Situation : votre tunnel : 500 discussions, 100 commandes, 90 payées. Où travailler en premier ?", ["Le paiement", "La conversation : réponses, prix et signes de confiance entre la discussion et la commande", "La livraison", "Nulle part"], 1, "Discussion-commande est à 20 %, l'étape la plus faible ; commande-paiement est à 90 %."),
          ],
        },
      ],
    },
    {
      id: "community",
      title: "Communauté et influenceurs",
      lessons: [
        {
          id: "community-management",
          title: "Animer une communauté et gérer les crises",
          minutes: 8,
          blocks: [
            text(`
              ## Animer la communauté

              - Répondez vite et poliment aux commentaires et messages, dans la langue utilisée par la personne.
              - Fixez des règles de groupe claires (respect, pas d'insultes, pas de spam, pas d'attaques politiques ou tribales) et modérez équitablement.
              - Masquez ou supprimez seulement le spam, les insultes et les arnaques ; répondez aux critiques sincères.
              - Protégez les données personnelles : ne publiez jamais le numéro, l'adresse ou le détail de la commande d'un client.
              - Surveillez les **fausses pages** qui copient votre marque et signalez-les ; indiquez aux clients vos seules pages officielles et vos numéros de paiement.

              ## Quand les choses tournent mal

              Une plainte virale, un problème de produit ou une publication offensante peut devenir une crise en quelques heures.

              1. **Agir vite** : reconnaître publiquement que vous avez vu le problème et que vous vérifiez.
              2. **Établir les faits** en interne.
              3. **Répondre honnêtement** : vous excuser si vous avez eu tort, expliquer ce que vous faites, proposer une solution.
              4. **Passer les détails en privé**.
              5. **Apprendre** : changer ce qui a causé le problème.

              Ne supprimez jamais une critique juste, ne vous disputez pas en public et n'attaquez pas la personne. Les captures d'écran durent toujours.
            `),
            tip("Préparez un court plan de crise avant d'en avoir besoin : qui décide, qui répond, et un message d'attente prêt à adapter."),
            check("Une vidéo montrant un problème avec votre produit se répand. Que faire en premier ?", ["Supprimer tous les commentaires", "Reconnaître vite que vous l'avez vue et que vous vérifiez les faits", "Attendre une semaine", "Attaquer la personne qui l'a publiée"], 1, "Une reconnaissance rapide et calme limite les dégâts pendant que vous établissez les faits."),
            check("Situation : une fausse page qui utilise votre logo demande aux clients de payer sur un autre numéro MoMo. Quelle est la meilleure réaction ?", ["L'ignorer", "La signaler, et publier vos seules pages officielles et vos numéros de paiement", "Payer la fausse page", "Supprimer votre page"], 1, "Signalez et prévenez les clients."),
          ],
        },
        {
          id: "influencers",
          title: "Le marketing d'influence",
          minutes: 7,
          blocks: [
            text(`
              ## Choisir les influenceurs

              Ne regardez pas que le nombre d'abonnés. Vérifiez : son public est-il **votre cible** (ville, âge, langue) ? Son **engagement** est-il réel (des commentaires qui parlent du contenu, pas seulement des émojis venant des mêmes comptes) ? Ses valeurs correspondent-elles à votre marque ? Les **micro-influenceurs** (publics plus petits et ciblés) apportent souvent un meilleur engagement et coûtent moins cher que les célébrités.

              ## Les accords

              Mettez par écrit : les livrables (nombre et type de publications), les dates, les messages clés, ce qu'il ne doit pas dire, la rémunération ou les produits, à qui appartient le contenu, et comment les résultats seront mesurés.

              ## Honnêteté et transparence

              Les partenariats payés doivent être clairement indiqués (les plateformes proposent des mentions « partenariat rémunéré »). L'influenceur doit réellement utiliser le produit ; ne lui demandez jamais de fausses affirmations (par exemple, des promesses de santé pour un cosmétique).

              ## Mesurer

              Donnez à chaque influenceur un **code ou lien unique** (par exemple un code promo ou un message WhatsApp différent) pour compter les ventes qu'il apporte, pas seulement les mentions « j'aime ».
            `),
            tip("Commencez par un petit test payé avec deux ou trois micro-influenceurs, puis développez avec ceux qui apportent des ventes."),
            check("Comment mesurer les ventes apportées par un influenceur précis ?", ["Compter ses abonnés", "Lui donner un code promo ou un lien unique", "Lui demander comment il se sent", "Compter vos propres publications"], 1, "Les codes ou liens uniques attribuent les ventes."),
            check("Situation : deux influenceurs : A a 300 000 abonnés en Europe avec des commentaires faits uniquement d'émojis ; B a 15 000 abonnés à Douala avec de vraies discussions. Vous vendez à Douala. Quel est le meilleur choix ?", ["A", "B, avec un code unique pour mesurer les ventes", "Aucun, jamais", "Les deux sans mesurer"], 1, "L'adéquation du public et un engagement réel l'emportent sur le nombre brut d'abonnés."),
          ],
        },
      ],
    },
  ],
  questions: [
    mc("platforms", "easy", "Quelle plateforme est connue pour les professionnels et les relations B2B ?", ["TikTok", "LinkedIn", "Instagram", "Snapchat"], 1, "LinkedIn est le réseau professionnel."),
    mc("platforms", "medium", "Quelle est la première question à se poser pour choisir ses plateformes sociales ?", ["Quelle plateforme est la plus récente", "Où mon public cible passe-t-il son temps, et que veux-je qu'il fasse ?", "Quelle plateforme mes amis utilisent", "Laquelle a le logo le plus coloré"], 1, "Le public et l'objectif d'abord."),
    num("platforms", "medium", "Une publication a touché 4 000 personnes et reçu 150 réactions, 40 commentaires et 10 partages. Quel est le taux d'engagement en pourcentage ?", 5, 0.05, "(150 + 40 + 10) ÷ 4 000 × 100 = 5 %."),
    mc("platforms", "medium", "Sur TikTok, quand l'accroche doit-elle apparaître ?", ["Après 30 secondes", "Dans les 1 à 2 premières secondes", "Seulement dans la légende", "À la fin"], 1, "Les spectateurs décident en quelques secondes s'ils continuent."),
    tf("platforms", "medium", "Les plateformes ne montrent en général vos publications qu'à une partie de vos abonnés.", true, "La portée organique est limitée ; l'engagement aide les publications à aller plus loin."),
    ms("platforms", "medium", "Qu'est-ce qui aide la portée organique d'une publication ? Plusieurs réponses possibles.", ["Des commentaires et partages rapides", "Publier quand le public est en ligne", "Répondre aux commentaires", "Acheter de faux abonnés"], [0, 1, 2], "Les faux abonnés réduisent l'engagement réel et enfreignent les règles des plateformes."),
    mc("platforms", "medium", "Quelle fonction d'Instagram est conçue pour de courtes actualités qui disparaissent après 24 heures ?", ["Les Stories", "Les « à la une »", "La biographie", "Seulement les Reels"], 0, "Les Stories durent 24 heures (sauf si elles sont mises « à la une »)."),
    tf("platforms", "easy", "Mieux vaut être actif sur deux plateformes bien tenues que sur cinq mal tenues.", true, "La régularité compte plus que la présence partout."),
    mc("whatsapp", "easy", "Quelle fonction de WhatsApp Business permet aux clients de parcourir vos produits avec leurs prix ?", ["Le catalogue", "Les étiquettes", "Le message d'absence", "Les discussions archivées"], 0, "Le catalogue montre les produits, les photos et les prix."),
    mc("whatsapp", "medium", "À quoi servent les étiquettes de WhatsApp Business ?", ["À organiser les discussions par étape : nouveau, payé, livré…", "À imprimer des étiquettes de prix", "À changer la couleur de l'application", "À bloquer les clients"], 0, "Les étiquettes organisent les conversations."),
    mc("whatsapp", "medium", "Qui peut voir vos statuts WhatsApp ?", ["Tout internet", "Vos contacts qui ont aussi enregistré votre numéro, selon vos paramètres de confidentialité", "Seulement les groupes", "Seulement le personnel de Meta"], 1, "Le statut est visible par vos contacts, selon vos paramètres de confidentialité."),
    ord("whatsapp", "medium", "Remettez les étapes du tunnel de vente WhatsApp dans l'ordre.", ["Découverte (publicité, publication ou statut)", "Clic pour discuter", "Conversation et réponses", "Confirmation de commande", "Paiement par mobile money ou à la livraison", "Livraison et suivi"], "Les clients découvrent, discutent, confirment, paient, reçoivent et sont suivis."),
    num("whatsapp", "medium", "120 commandes confirmées ont donné 90 livraisons payées. Quel est le taux commande-paiement en pourcentage ?", 75, 0.5, "90 ÷ 120 = 75 %."),
    mc("whatsapp", "medium", "Beaucoup de discussions commencent mais peu deviennent des commandes. Que faut-il améliorer d'abord ?", ["La camionnette de livraison", "Vos réponses, vos prix et les signes de confiance dans la conversation", "Le nombre de publicités", "Rien"], 1, "Une chute entre la discussion et la commande montre un problème de conversation."),
    tf("whatsapp", "medium", "Il faut obtenir l'autorisation des gens avant de leur envoyer des messages commerciaux sur WhatsApp.", true, "Les politiques de WhatsApp exigent l'accord préalable, et c'est une bonne pratique."),
    mc("whatsapp", "hard", "Que doit contenir un message de confirmation de commande ?", ["Seulement « OK »", "Les articles, le total, l'adresse ou le repère de livraison, les frais de livraison et l'heure", "Vos problèmes personnels", "Le code secret du client"], 1, "Un récapitulatif complet évite les litiges et les refus."),
    mc("whatsapp", "medium", "Quel outil permet aux grandes entreprises d'automatiser des messages WhatsApp en grand volume avec des modèles approuvés ?", ["La plateforme WhatsApp Business (API)", "Un compte WhatsApp personnel", "Seulement les SMS", "Facebook Marketplace"], 0, "La plateforme Business permet l'automatisation et les modèles."),
    mc("community", "easy", "Quels commentaires pouvez-vous masquer ou supprimer ?", ["Toute critique", "Le spam, les insultes et les arnaques", "Les questions sur le prix", "Les commentaires en anglais"], 1, "Répondez aux critiques sincères ; supprimez seulement les abus et le spam."),
    ord("community", "medium", "Remettez les étapes de réponse à une crise dans l'ordre.", ["Reconnaître vite", "Établir les faits", "Répondre honnêtement avec une solution", "Passer les détails en privé", "Apprendre et changer la cause"], "Reconnaissance rapide, faits, réponse honnête, confidentialité, apprentissage."),
    mc("community", "medium", "Une fausse page copie votre marque et demande aux clients de payer sur un autre numéro. Que faire ?", ["L'ignorer", "La signaler et indiquer aux clients vos seules pages officielles et numéros de paiement", "Copier sa page", "La payer pour qu'elle arrête"], 1, "Signaler et prévenir les clients les protège, ainsi que votre marque."),
    mc("community", "medium", "Les micro-influenceurs ont souvent…", ["Aucun abonné", "Des publics plus petits et ciblés, avec un bon engagement et un coût plus faible", "Un coût toujours plus élevé que les célébrités", "Des résultats impossibles à mesurer"], 1, "Les publics ciblés s'engagent souvent davantage."),
    ms("community", "medium", "Que doit contenir un accord avec un influenceur ? Plusieurs réponses possibles.", ["Les livrables et les dates", "La rémunération ou les produits", "Les messages clés et ce qu'il ne faut pas dire", "Le mot de passe du compte de l'influenceur"], [0, 1, 2], "Ne demandez jamais de mot de passe."),
    tf("community", "medium", "Les publications d'influenceurs payées doivent être clairement indiquées comme partenariats rémunérés.", true, "La transparence est honnête et attendue par les plateformes."),
    mc("community", "hard", "Un influenceur a 200 000 abonnés, mais presque tous les commentaires sont le même émoji venant de comptes sans photo. Que peut-on en penser ?", ["Un excellent engagement", "Un engagement peut-être faux ou de mauvaise qualité", "Un partenaire parfait", "Rien"], 1, "Un engagement réel comprend de vrais commentaires de vrais comptes."),
    mc("community", "medium", "Quand vous répondez à un client dans vos commentaires Facebook, quelle langue utiliser ?", ["Toujours le français", "Toujours l'anglais", "La langue utilisée par le client", "Seulement le pidgin"], 2, "Répondez aux gens dans leur langue."),
    mc("platforms", "hard", "Situation : une publication a touché 5 000 personnes avec 200 réactions, 40 commentaires et 10 partages. Une autre a touché 2 000 personnes avec 150 réactions, 40 commentaires et 10 partages. Laquelle a le meilleur taux d'engagement ?", ["La première (5 %)", "La seconde (10 %)", "Les deux sont égales", "Aucune"], 1, "Première : 250 ÷ 5 000 = 5 %. Seconde : 200 ÷ 2 000 = 10 %."),
    mc("whatsapp", "hard", "Situation : vous voulez envoyer une promotion par liste de diffusion WhatsApp, mais beaucoup de clients n'ont jamais enregistré votre numéro. Quelle est la meilleure approche ?", ["Acheter une liste de numéros", "Demander aux clients d'enregistrer votre numéro et de donner leur accord, et utiliser en attendant le statut et votre catalogue", "Ajouter tout le monde à un grand groupe sans demander", "Envoyer depuis plusieurs comptes personnels"], 1, "Les diffusions atteignent ceux qui ont enregistré votre numéro ; construisez une liste avec accord."),
    mc("whatsapp", "medium", "Situation : des clients contestent souvent ce qu'ils ont commandé. Quelle est la meilleure habitude ?", ["Se fier à la mémoire", "Envoyer une confirmation avec les articles, le total, les frais de livraison, l'adresse ou le repère et l'heure", "Ne plus prendre de commandes sur WhatsApp", "Demander un paiement par chèque"], 1, "Une confirmation écrite évite les litiges."),
    mc("community", "hard", "Situation : la vidéo d'un client qui trouve un cheveu dans votre plat se répand. Quelle est la meilleure première réponse publique ?", ["Supprimer tous les commentaires", "Reconnaître vite que vous l'avez vue, vous excuser, dire que vous vérifiez et inviter le client à vous écrire", "Dire que c'est faux", "Se taire pendant une semaine"], 1, "Agissez vite, honnêtement, et passez les détails en privé."),
    mc("community", "medium", "Situation : une influenceuse accepte de promouvoir vos cosmétiques. Elle propose de dire qu'ils « guérissent l'acné en 3 jours ». Que faites-vous ?", ["Accepter : ça fait vendre", "Refuser les fausses affirmations, convenir de messages honnêtes et indiquer le partenariat rémunéré", "Lui demander de cacher que c'est payé", "Ne rien dire"], 1, "Pas de fausses affirmations ; indiquez les partenariats payés."),
  ],
});
