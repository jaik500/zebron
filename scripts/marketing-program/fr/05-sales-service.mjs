import { check, mc, ms, num, ord, text, tf, tip } from "../../lib/program-helpers.mjs";
import { balance } from "../balance.mjs";

export default balance({
  order: 5,
  id: "marketing-sales-negotiation-service",
  title: "Vente, négociation et service client",
  summary: "Cours 5 sur 9 du Programme Zebron Marketing et Marketing digital. Trouver et qualifier des prospects, mener un entretien de vente, traiter les objections, négocier gagnant-gagnant, conclure avec le mobile money et fidéliser par un excellent service.",
  description:
    "Le marketing amène les gens jusqu'à la porte ; la vente et le service en font des clients fidèles. Ce cours couvre la prospection (y compris les visites dans les écoles, églises, associations et entreprises), l'entretien de vente, le traitement des objections, la négociation sans brader votre marge, la conclusion et l'encaissement par MTN MoMo ou Orange Money, le service client sur WhatsApp et au téléphone, les réclamations et un fichier clients simple (CRM).\n\nToutes les entreprises et personnes des exemples sont fictives.",
  level: "intermediate",
  cover: "navy",
  outcomes: [
    "Trouver et qualifier des prospects et préparer des visites de prospection",
    "Mener un entretien de vente centré sur les besoins et traiter les objections",
    "Négocier gagnant-gagnant tout en protégeant la marge",
    "Conclure les ventes et encaisser le mobile money en toute sécurité",
    "Offrir un service qui transforme les réclamations en fidélité, et tenir un fichier clients simple",
  ],
  skills: ["Prospection", "Vente conseil", "Traitement des objections", "Négociation", "Service client", "CRM"],
  quiz: {
    name: "Marketing : vente, négociation et service client",
    slug: "marketing-sales-negotiation-service",
    description: "Prospection, entretien de vente, objections, négociation, conclusion, service et CRM.",
    tags: ["marketing", "vente", "négociation", "service client", "crm", "prospection", "cameroun"],
  },
  topics: [
    { key: "selling", name: "Prospection et vente", description: "Trouver des prospects, visites de prospection, entretien de vente et objections." },
    { key: "negotiation", name: "Négociation et conclusion", description: "Négociation gagnant-gagnant, concessions, conclusion et paiements par mobile money." },
    { key: "service", name: "Service client et fidélisation", description: "Normes de service, réclamations, CRM et fidélité." },
  ],
  modules: [
    {
      id: "selling",
      title: "La prospection et l'entretien de vente",
      lessons: [
        {
          id: "prospecting",
          title: "Trouver et qualifier des prospects",
          minutes: 8,
          blocks: [
            text(`
              ## L'entonnoir de vente

              **Suspects** (tous ceux qui pourraient convenir) → **prospects** (personnes qui correspondent à votre cible) → **prospects qualifiés** (ils ont le besoin, l'argent et le pouvoir de décider, et une certaine urgence) → **clients** → **clients réguliers et prescripteurs**.

              ## Où trouver des prospects

              - Les **recommandations** de clients satisfaits (la meilleure source ; demandez toujours).
              - Les **communautés** : églises, mosquées, tontines (njangi), associations d'anciens élèves et de ressortissants, associations de parents d'élèves.
              - La **prospection sur le terrain** : marchés, quartiers d'affaires (Bonanjo, Akwa, Bastos), écoles et universités, foires.
              - **En ligne** : groupes Facebook, LinkedIn pour les entreprises, personnes qui écrivent à votre page.

              ## Qualifier : BANT

              **B**udget (peuvent-ils payer ?), **A**utorité (décident-ils, sinon qui ?), **N**écessité ou besoin (ont-ils le problème que vous résolvez ?), **T**emps (quand ?). Consacrez la plupart de votre temps aux prospects qui remplissent les quatre.

              ## Préparer une visite de prospection

              Avant : renseignez-vous sur l'organisation, le bon contact et ses besoins probables ; préparez un court argumentaire, des prospectus ou une fiche d'une page (français et anglais) et un moyen de s'inscrire (code QR ou lien court). Pendant : présentez-vous et présentez l'entreprise, posez des questions, écoutez, fixez une prochaine étape claire. Après : envoyez un message de remerciement le jour même et notez la visite.
            `),
            tip("Demandez à chaque client satisfait : « Qui d'autre de votre entourage pourrait en profiter ? » Les recommandations se concluent plus vite."),
            check("Dans BANT, le A signifie…", ["Attention", "Autorité de décision", "Annonce", "Montant"], 1, "Autorité : cette personne est-elle le décideur ?"),
            check("Situation : vous avez une journée de prospection à Bonanjo et 40 contacts : certains sont stagiaires, d'autres sont des responsables qui choisissent les fournisseurs. Qui visiter en premier ?", ["Ceux qui sont le plus près", "Les responsables qui ont le besoin, le budget et l'autorité (BANT)", "Seulement les stagiaires", "Personne : envoyer des prospectus"], 1, "Qualifiez les prospects et passez votre temps là où se prennent les décisions."),
          ],
        },
        {
          id: "sales-conversation",
          title: "L'entretien de vente et les objections",
          minutes: 9,
          blocks: [
            text(`
              ## La vente conseil

              1. **Ouvrir** : saluer avec respect, se présenter, demander quelques minutes.
              2. **Découvrir** : poser des questions ouvertes sur la situation, les problèmes et les objectifs. Écouter plus que parler (le client devrait parler la plupart du temps).
              3. **Présenter** : relier votre offre à *ses* besoins, avec des avantages et des preuves : « Vous disiez que les parents se plaignent des longues files ; avec notre application, ils paient les frais par MoMo depuis chez eux. »
              4. **Traiter les objections**.
              5. **Conclure** : demander la décision ou une prochaine étape claire.
              6. **Assurer le suivi**.

              ## Caractéristiques, avantages, bénéfices

              **Caractéristique** : ce que c'est (« panneau solaire de 100 W »). **Avantage** : ce que ça fait (« se charge le jour, éclaire 3 pièces la nuit »). **Bénéfice** : ce que cela signifie pour ce client (« vos enfants peuvent étudier le soir sans acheter de pétrole »).

              ## Traiter les objections : la méthode ERAR

              **Écouter** jusqu'au bout ; **Reconnaître** (« Je comprends, le prix compte ») ; **Approfondir** (« Par rapport à quoi ? ») ; **Répondre** avec des faits, des preuves ou une option. Objections courantes : le prix (« c'est trop cher »), la confiance (« c'est vrai ? »), le moment (« après la fin du mois »), le besoin (« on en a déjà un »). Une objection est souvent une demande d'information.
            `),
            tip("Ne vous disputez jamais avec un client. Posez plutôt une question : « Qu'est-ce qui en ferait le bon choix pour vous ? »"),
            check("« Vos enfants peuvent étudier le soir sans acheter de pétrole » est…", ["Une caractéristique", "Un avantage", "Un bénéfice", "Une objection"], 2, "Cela dit ce que le produit signifie pour ce client."),
            check("Situation : un directeur d'école vous dit : « Votre application est trop chère. » Quelle est la meilleure réponse ?", ["« D'accord, je baisse de 30 %. »", "« Je comprends. Par rapport à ce que vous utilisez aujourd'hui, qu'est-ce qui la rendrait rentable pour vous ? »", "« Non, elle n'est pas chère. »", "Partir"], 1, "Reconnaissez et approfondissez avant de répondre."),
          ],
        },
      ],
    },
    {
      id: "negotiation",
      title: "Négociation et conclusion",
      lessons: [
        {
          id: "negotiating",
          title: "Négocier gagnant-gagnant",
          minutes: 8,
          blocks: [
            text(`
              ## Se préparer

              Connaissez votre **objectif** (ce que vous espérez), votre **point de rupture** (le minimum que vous acceptez) et votre **MESORE** (BATNA en anglais) : la *meilleure solution de rechange à un accord négocié*, c'est-à-dire ce que vous ferez s'il n'y a pas d'accord. Une bonne solution de rechange donne de l'assurance.

              ## Échanger, ne pas donner

              Ne faites jamais une concession pour rien. Échangez-la : « Je peux baisser le prix de 5 % **si** vous commandez 50 unités et payez la moitié d'avance. » Ce qu'on peut échanger : quantité, rapidité de paiement, livraison, durée du contrat, un témoignage ou une recommandation.

              ## Les intérêts, pas les positions

              Une école dit : « Nous ne paierons que 500 000 FCFA » (position). Son véritable intérêt est peut-être de rester dans le budget avant la fin du trimestre. Payer en trois fois peut satisfaire cet intérêt sans baisser votre prix.

              ## Sur les marchés et avec les distributeurs

              Le marchandage est normal sur beaucoup de marchés. Partez d'un prix qui laisse de la marge, restez aimable, et faites des concessions de plus en plus petites, pour que l'acheteur voie que vous approchez de votre limite. Avec les distributeurs et les entreprises, mettez l'accord final par écrit.
            `),
            tip("Le silence est un outil. Après avoir annoncé votre prix, taisez-vous et laissez l'autre répondre."),
            check("Qu'est-ce que votre MESORE (BATNA) ?", ["Votre meilleure solution de rechange si aucun accord n'est trouvé", "Le budget du client", "Le prix le plus élevé possible", "Un type de remise"], 0, "MESORE = meilleure solution de rechange à un accord négocié."),
            check("Situation : un distributeur demande 10 % de remise sur une commande de 30 cartons. Votre limite est de 5 %. Quelle est la meilleure réponse ?", ["Donner 10 % tout de suite", "Proposer 5 % s'il commande 50 cartons et paie la moitié d'avance", "Refuser et partir", "Donner 15 % pour lui plaire"], 1, "Échangez les concessions contre quelque chose de valeur, dans vos limites."),
          ],
        },
        {
          id: "closing-payment",
          title: "Conclure et encaisser par mobile money",
          minutes: 8,
          blocks: [
            text(`
              ## Techniques de conclusion

              - **Demande directe** : « Je vous inscris aujourd'hui ? »
              - **Choix alternatif** : « Vous préférez être livré jeudi ou samedi ? »
              - **Conclusion par résumé** : rappeler les besoins et comment l'offre y répond, puis demander.
              - **Conclusion test** pendant l'entretien : « Est-ce que cela correspond à ce dont vous avez besoin ? »

              Évitez la fausse urgence (« seulement aujourd'hui ! » quand ce n'est pas vrai). Elle gagne une vente et perd le client.

              ## Le paiement par mobile money, en sécurité

              - Utilisez un **compte marchand** quand c'est possible, avec le nom de l'entreprise que le client voit à la confirmation.
              - Donnez le numéro de paiement **par écrit** et demandez au client de vérifier le nom affiché avant de confirmer.
              - **Attendez le message officiel de confirmation** de MTN ou d'Orange, et vérifiez le montant et la référence sur votre compte. N'acceptez jamais une capture d'écran ou un SMS transféré comme preuve : les faux messages sont une fraude courante.
              - Ne demandez jamais aux clients leur code secret ou leur code à usage unique, et dites-leur que vous ne le ferez jamais.
              - Donnez un reçu (papier, WhatsApp ou SMS) avec la date, le montant, l'article et la référence.
            `),
            tip("Formez chaque vendeur et chaque livreur : « Pas de confirmation sur notre compte, pas de remise de la marchandise. »"),
            check("Un client vous montre la capture d'écran d'un paiement mobile money. Que faites-vous ?", ["L'accepter et remettre la marchandise", "Vérifier que le paiement apparaît sur votre propre compte avant de remettre la marchandise", "Lui demander son code secret pour vérifier", "Refuser tout mobile money"], 1, "Les captures d'écran et les SMS transférés peuvent être falsifiés ; vérifiez votre compte."),
            check("Situation : un client dit avoir payé 45 000 FCFA par Orange Money et montre un SMS, mais rien n'apparaît sur votre compte. Que faites-vous ?", ["Remettre la marchandise", "Attendre poliment que le paiement apparaisse, et vérifier avec lui le numéro et le montant", "Lui demander son code secret", "L'accuser de fraude en public"], 1, "Seul votre compte confirme le paiement ; restez poli."),
          ],
        },
      ],
    },
    {
      id: "service",
      title: "Service client et fidélisation",
      lessons: [
        {
          id: "service-standards",
          title: "Normes de service et réclamations",
          minutes: 8,
          blocks: [
            text(`
              ## Des normes de service simples

              Écrivez-les et formez tout le monde : accueil dans la langue du client (français ou anglais), délai de réponse sur WhatsApp (par exemple, moins d'une heure pendant les heures d'ouverture), comment annoncer un retard, comment terminer poliment une conversation. Utilisez les **réponses rapides** de WhatsApp Business et un **message d'absence** en dehors des heures d'ouverture.

              ## Traiter les réclamations

              Une réclamation est une seconde chance. Suivez une méthode claire :

              1. **Écouter** sans interrompre.
              2. **S'excuser** pour l'expérience (même avant de savoir à qui est la faute).
              3. **Résoudre** : proposer une solution (remplacer, réparer, rembourser, relivrer) selon vos règles.
              4. **Remercier** le client de vous l'avoir signalé.
              5. **Assurer le suivi** pour vérifier sa satisfaction, et corriger la cause pour que cela ne se reproduise pas.

              Les clients dont le problème est réglé vite deviennent souvent *plus* fidèles que ceux qui n'ont jamais eu de problème.

              ## En public

              Répondez aux réclamations sur Facebook ou TikTok avec calme et rapidité ; proposez de poursuivre en message privé ; n'insultez jamais et ne révélez jamais les données personnelles du client. Les autres clients vous jugent à votre façon de répondre.
            `),
            tip("Classez les réclamations par type chaque mois. Le type le plus fréquent montre quoi corriger en premier."),
            check("Que faut-il faire en premier quand un client se plaint ?", ["Expliquer pourquoi il a tort", "Écouter sans interrompre", "Proposer un remboursement avant d'écouter", "Le bloquer"], 1, "Écouter d'abord calme le client et révèle le vrai problème."),
            check("Situation : une cliente se plaint sur WhatsApp que sa commande est arrivée en retard et froide. Quel est le meilleur ordre d'actions ?", ["Expliquer que c'est la faute des embouteillages", "Écouter, s'excuser, proposer une solution comme un remplacement, remercier et faire un suivi", "L'ignorer", "Proposer un remboursement avant qu'elle ait fini"], 1, "Écouter, s'excuser, résoudre, remercier, suivre."),
          ],
        },
        {
          id: "crm-loyalty",
          title: "Fichier clients et fidélité",
          minutes: 7,
          blocks: [
            text(`
              ## Un CRM simple

              Un CRM (gestion de la relation client) peut commencer par un tableur ou par les **étiquettes** de WhatsApp Business (nouveau client, commande en attente, payé, livré, à relancer). Notez : nom, téléphone, quartier, achats, dates, moyen de paiement, préférences et remarques. Ne recueillez que le nécessaire, avec l'accord du client, et protégez-le (téléphone verrouillé, accès limité).

              ## Mesures de la fidélité

              - **Taux de réachat** : part des clients qui achètent à nouveau.
              - **Attrition** : part des clients qui arrêtent d'acheter sur une période.
              - **Valeur vie client (CLV)** : panier moyen × achats par an × années de relation (souvent multipliée par votre marge).
              - **Net Promoter Score (NPS)** : « De 0 à 10, quelle est la probabilité que vous nous recommandiez ? » % de promoteurs (9–10) − % de détracteurs (0–6).

              ## Idées de fidélisation

              Messages de remerciement ; vœux d'anniversaire (si le client a accepté de donner la date) ; carte de fidélité (la 10e coupe offerte) ; accès en avant-première pour les habitués ; récompense de parrainage (crédit ou cadeau pour les deux personnes).
            `),
            tip("Un client qui achète 5 000 FCFA chaque semaine pendant 3 ans vaut bien plus qu'une seule grosse vente. Traitez-le en conséquence."),
            check("Quel est un premier CRM simple pour une petite entreprise ?", ["Rien : il suffit de se souvenir", "Un tableur ou les étiquettes WhatsApp Business avec les coordonnées et les achats des clients", "Publier la liste des clients sur Facebook", "Une feuille de numéros affichée au mur de la boutique"], 1, "Commencez simple, mais gardez des fichiers organisés et confidentiels."),
            check("Situation : une cliente régulière achète 3 000 FCFA de pain chaque jour. Un nouveau client propose une seule commande de 50 000 FCFA. Qui mérite le plus d'attention ?", ["Seulement la grosse commande", "Les deux, mais la cliente régulière vaut bien plus dans la durée", "Aucun", "Seulement les nouveaux clients"], 1, "3 000 × 300 jours ≈ 900 000 FCFA par an : la valeur vie client compte."),
          ],
        },
      ],
    },
  ],
  questions: [
    ord("selling", "medium", "Remettez les étapes de l'entonnoir de vente dans l'ordre.", ["Suspects", "Prospects", "Prospects qualifiés", "Clients", "Clients réguliers et prescripteurs"], "Les personnes passent de suspects à clients fidèles qui recommandent."),
    mc("selling", "easy", "Quelle est en général la meilleure source de nouveaux prospects ?", ["Des appels au hasard", "Les recommandations de clients satisfaits", "L'achat de listes de numéros", "Seulement des affiches"], 1, "Les recommandations arrivent avec une confiance déjà construite."),
    ms("selling", "medium", "Que vérifie BANT ? Plusieurs réponses possibles.", ["Le budget", "L'autorité", "Le besoin", "La couleur préférée du prospect"], [0, 1, 2], "BANT = Budget, Autorité, Besoin, Temps."),
    mc("selling", "medium", "Dans une vente conseil, que faut-il faire avant de présenter le produit ?", ["Conclure", "Découvrir les besoins du client par des questions ouvertes", "Accorder une remise", "Envoyer la facture"], 1, "La découverte permet de relier l'offre aux vrais besoins."),
    mc("selling", "medium", "« Panneau solaire de 100 watts » est…", ["Une caractéristique", "Un bénéfice", "Une objection", "Une conclusion"], 0, "Cela décrit ce qu'est le produit : une caractéristique."),
    mc("selling", "medium", "Dans la méthode ERAR de traitement des objections, que signifie le « A » ?", ["Approfondir", "Abandonner", "Arrêter", "Annoncer seulement le prix"], 0, "Écouter, Reconnaître, Approfondir, Répondre."),
    tf("selling", "medium", "Une objection est souvent une demande d'information.", true, "Beaucoup d'objections montrent ce que le client a encore besoin de savoir."),
    mc("selling", "medium", "Que faire après une visite de prospection dans une école ?", ["Rien, attendre leur appel", "Envoyer un message de remerciement le jour même et noter la visite et la prochaine étape", "Ajouter tous les enseignants à une liste de diffusion sans demander", "Publier des photos du personnel sans autorisation"], 1, "Un suivi rapide et des notes transforment les visites en résultats."),
    mc("selling", "hard", "Un prospect dit « C'est trop cher. » Quelle est la meilleure première réponse ?", ["Baisser immédiatement le prix de 20 %", "Reconnaître et demander à quoi il compare", "Soutenir que ce n'est pas cher", "Mettre fin à la conversation"], 1, "Approfondissez l'objection avant de répondre."),
    mc("negotiation", "easy", "La MESORE (BATNA en anglais) est…", ["La meilleure solution de rechange à un accord négocié", "L'analyse du budget et des délais", "Un accord de base pour renégocier", "Le chiffre cible de l'acheteur"], 0, "C'est votre solution de repli s'il n'y a pas d'accord."),
    mc("negotiation", "medium", "Quelle est la meilleure façon de faire une concession ?", ["La donner gratuitement pour être apprécié", "L'échanger contre quelque chose, comme une plus grosse commande ou un paiement plus rapide", "La donner avant que le client la demande", "Ne jamais faire aucune concession en aucun cas"], 1, "Échangez les concessions ; ne les donnez pas."),
    mc("negotiation", "medium", "Une école insiste pour payer 500 000 FCFA parce que son budget doit être bouclé ce trimestre. Quelle réponse se concentre sur les intérêts ?", ["Refuser immédiatement", "Proposer un paiement échelonné qui respecte le budget du trimestre tout en gardant votre prix", "Baisser le prix à 300 000 FCFA", "Ignorer son budget"], 1, "Satisfaire l'intérêt sous-jacent peut éviter de baisser le prix."),
    tf("negotiation", "medium", "Faire des concessions de plus en plus petites montre que vous approchez de votre limite.", true, "Des concessions qui diminuent montrent la fin de votre marge."),
    mc("negotiation", "medium", "« Vous préférez être livré jeudi ou samedi ? » est quelle technique de conclusion ?", ["La demande directe", "Le choix alternatif", "La conclusion par résumé", "La fausse urgence"], 1, "Proposer deux options positives, c'est le choix alternatif."),
    ms("negotiation", "medium", "Quelles sont de bonnes pratiques pour les paiements par mobile money ? Plusieurs réponses possibles.", ["Attendre la confirmation sur votre propre compte", "Donner le numéro de paiement par écrit", "Remettre un reçu avec la référence", "Demander au client son code secret pour vérifier"], [0, 1, 2], "Ne demandez jamais un code secret ou un code à usage unique."),
    tf("negotiation", "easy", "Une capture d'écran de paiement suffit comme preuve pour remettre la marchandise.", false, "Les captures et SMS transférés peuvent être falsifiés ; vérifiez votre propre compte."),
    mc("negotiation", "hard", "Pourquoi les vendeurs doivent-ils éviter la fausse urgence comme « seulement aujourd'hui » quand ce n'est pas vrai ?", ["Elle ne marche jamais", "Elle peut gagner une vente mais détruit la confiance quand les clients le découvrent", "Elle coûte trop cher", "Elle ralentit les ventes"], 1, "La malhonnêteté coûte les ventes futures et la réputation."),
    mc("service", "easy", "Quel outil de WhatsApp Business répond automatiquement en dehors des heures d'ouverture ?", ["Le message d'absence", "Le statut", "L'administration de groupe", "La liste de diffusion"], 0, "Le message d'absence répond quand vous êtes fermé."),
    ord("service", "medium", "Remettez les étapes du traitement d'une réclamation dans l'ordre.", ["Écouter", "S'excuser", "Résoudre", "Remercier", "Assurer le suivi"], "Écouter, s'excuser, résoudre, remercier et assurer le suivi."),
    mc("service", "medium", "Un client se plaint publiquement sur votre page Facebook. Que faire ?", ["Supprimer le commentaire", "Répondre calmement et rapidement et proposer de continuer en message privé", "Publier son numéro de téléphone", "L'insulter"], 1, "Des réponses publiques calmes montrent aux autres clients que vous vous souciez d'eux."),
    num("service", "hard", "Dans une enquête NPS, il y a 50 % de promoteurs (9–10), 30 % de passifs (7–8) et 20 % de détracteurs (0–6). Quel est le NPS ?", 30, 0, "NPS = % de promoteurs − % de détracteurs = 50 − 20 = 30."),
    num("service", "hard", "Un client dépense 5 000 FCFA par semaine, 50 semaines par an, pendant 3 ans. Combien dépense-t-il au total sur cette période, en FCFA ?", 750000, 0, "5 000 × 50 × 3 = 750 000 FCFA."),
    mc("service", "medium", "L'attrition, c'est…", ["La part des clients qui arrêtent d'acheter sur une période", "Le nombre de nouveaux clients", "Un type de remise", "Le bénéfice par vente"], 0, "L'attrition mesure les clients perdus."),
    ms("service", "medium", "Quelles sont de bonnes pratiques pour les données du CRM ? Plusieurs réponses possibles.", ["Ne recueillir que le nécessaire", "Obtenir l'accord du client", "Protéger les fichiers avec un accès limité", "Vendre la liste à d'autres entreprises"], [0, 1, 2], "Vendre les données des clients brise la confiance et peut enfreindre la loi."),
    tf("service", "medium", "Les clients dont le problème est réglé vite peuvent devenir plus fidèles qu'avant.", true, "Un bon rattrapage renforce la fidélité."),
    mc("selling", "hard", "Situation : après votre présentation d'une offre de soutien scolaire, un parent dit « Je vais réfléchir. » Quelle est la meilleure prochaine étape ?", ["Insister pour qu'il signe maintenant", "Demander ce qu'il a encore besoin de savoir, convenir d'une date de suivi et envoyer un résumé sur WhatsApp", "Ne plus jamais l'appeler", "Baisser le prix immédiatement"], 1, "Découvrez la vraie préoccupation et fixez une prochaine étape claire."),
    mc("negotiation", "hard", "Situation : une entreprise insiste pour ne payer que 400 000 FCFA une formation à 500 000 FCFA parce que son budget se termine en juin. Qu'est-ce qui protège le mieux votre prix ?", ["Accepter 400 000", "Proposer de diviser les 500 000 FCFA en deux paiements, un avant et un après juin", "Refuser de discuter", "Proposer 300 000"], 1, "Satisfaites l'intérêt (le calendrier du budget) sans baisser le prix."),
    mc("negotiation", "medium", "Situation : un client est prêt mais hésite sur le jour. Quelle conclusion convient le mieux ?", ["« Achetez maintenant ou jamais ! »", "« Vous préférez être livré jeudi ou samedi ? »", "« Pourquoi me faites-vous perdre mon temps ? »", "Ne rien dire"], 1, "Le choix alternatif facilite la décision."),
    mc("service", "hard", "Situation : votre enquête NPS donne 40 % de promoteurs, 35 % de passifs et 25 % de détracteurs. La plupart des détracteurs citent des réponses lentes sur WhatsApp. Quelle est la meilleure action ?", ["Fêter un NPS de 40", "Fixer et former à une norme de délai de réponse, utiliser les réponses rapides, et mesurer à nouveau", "Arrêter les enquêtes", "Retirer les détracteurs de la liste"], 1, "Le NPS est de 15 ; corrigez la principale cause citée par les détracteurs."),
    mc("service", "medium", "Situation : un concurrent propose de racheter votre fichier clients. Que faites-vous ?", ["Le vendre", "Refuser : les clients n'ont pas donné leur accord pour cela, et cela brise la confiance et les principes de protection des données", "Vendre seulement les numéros", "En vendre la moitié"], 1, "Les données clients ne servent qu'aux usages acceptés par les clients."),
  ],
});
