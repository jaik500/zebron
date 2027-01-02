---
id: ZEB-OPS-TM-001
title: "Formation des employés Zebron : Carte des fonctionnalités"
application: Business operations
type: Training workbook
version: 1.72
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2027-01-01
created: 2026-12-23
last_reviewed: 2027-01-02
next_review: 2027-06-23
classification: Internal
language: fr
---

# Formation des employés Zebron : Carte des fonctionnalités

Toutes les fonctionnalités de Zebron sur une page : ce que c’est, qui l’utilise,
où elle se trouve. Elle sert à s’orienter, pas à apprendre une fonctionnalité :
**En savoir plus** indique le manuel, et **Module** le module de formation dans
[ZEB-OPS-TM-003](ZEB-OPS-TM-003-application-modules.fr.md). Anglais :
[ZEB-OPS-TM-001 (en)](ZEB-OPS-TM-001-feature-map.md).

**Manuels :** [UM-001](../../01-platform/ZEB-PLT-UM-001-organization-admin-manual.fr.md)
manuel de l’organisation · [UM-002](../../01-platform/ZEB-PLT-UM-002-platform-admin-manual.md)
manuel de l’administrateur de la plateforme (en anglais) ·
[UM-003](../../01-platform/ZEB-PLT-UM-003-member-guide.fr.md) guide du membre ·
[POS](../../02-applications/pos/ZEB-POS-UM-001-user-manual.fr.md) manuel de la caisse.

**État au 23 décembre 2026 :** ✔ sur zebron.org · **S** seulement en préproduction
(staging), ne pas le promettre aux clients (aujourd’hui : les avis sur les cours) · ✖ pas construit.
L’état change à chaque mise en production : vérifiez la dernière note de version dans
le [registre](../../REGISTER.md). Cette carte correspond à la version
[RN-089](../../01-platform/release-notes/ZEB-PLT-RN-089-2026-12-23.md).

## Pour tout le monde

| Fonctionnalité | Ce que c’est | Qui | Où | État | Module | En savoir plus |
| --- | --- | --- | --- | --- | --- | --- |
| Recherche | Une seule recherche : outils, ressources, cours, articles | Tout le monde | Page d’accueil, /search | ✔ | 1 | UM-003 §4 |
| Compte et profil | Photo, coordonnées, mot de passe, mode sombre, pays, langue | Personnes connectées | /profile, barre du haut | ✔ | 1 | UM-003 §3, §5 |
| Application Zebron | Zebron installé sur le téléphone ou l’ordinateur, s’ouvre hors ligne | Tout le monde | ☰ → Installer l'application Zebron | ✔ | 1 | UM-003 §12 |
| Notifications | Une liste sous la cloche, et des notifications sur le téléphone | Personnes connectées | Cloche, /notifications | ✔ | 1 | UM-003 §12 |
| Zebron Cameroun | Page d’accueil pour le Cameroun, en français | Visiteurs au Cameroun | /cm | ✔ | 1 | UM-003 §3 |
| Ressources et bootcamps | Annuaire de services, avec les numéros d’urgence de chaque pays | Tout le monde | /resources, /bootcamps, /cm/ressources | ✔ | 2 | UM-003 §11 |
| Calculateur d'impôts et de salaire | Estime le salaire et l’impôt | Tout le monde | /tax-calculator | ✔ | 2 | Page Toutes les applications |
| Zebron Kids | Jeux éducatifs, sans compte | Enfants | /kids, /cm/jeux | ✔ | 2 | Article « Zebron Kids » |
| Zebron Kids : puzzle | Puzzles de 4 à 25 pièces, six images, et la carte des 10 régions du Cameroun | Enfants | /kids/puzzle, /cm/jeux/puzzle | ✔ | 2 | Articles « Zebron Kids » et « Training: help a child with the jigsaw puzzle » |
| Zebron Kids : devinettes | 60 devinettes pour deux âges, un indice, une explication, une devinette du jour | Enfants | /kids/riddles, /cm/jeux/devinettes | ✔ | 2 | Articles « Zebron Kids » et « Training: play riddles with a child » |
| Histoires Zebron | Six histoires à lire, à écouter ou à imprimer, sans compte | Enfants, parents, enseignants | /stories, /cm/histoires | ✔ | 2 | Article « Zebron Stories » |
| Blog | Actualités et guides, avec commentaires | Tout le monde | /blog | ✔ | 2 | UM-003 §10 |
| Avis de la page d’accueil | Les gens notent Zebron, l’équipe approuve | Personnes connectées | Page d’accueil | ✔ | 2 | UM-002 §10 |
| Dons | Dons ponctuels par carte | Tout le monde | /donate | ✔ | 2 | Article « Outside services Zebron depends on » |

## Emplois, recrutement et employés

| Fonctionnalité | Ce que c’est | Qui | Où | État | Module | En savoir plus |
| --- | --- | --- | --- | --- | --- | --- |
| Offres d’emploi et alertes | Chercher, enregistrer, alertes quotidiennes | Tout le monde (compte pour enregistrer) | /jobs, /jobs/my | ✔ | 3 | UM-003 §7 |
| Pages entreprise | Page publique d’une organisation, à suivre | Tout le monde | /companies | ✔ | 3 | UM-003 §7 |
| Offres de l’entreprise | L’organisation publie ses offres | Propriétaires, administrateurs | Page entreprise → Gérer la page | ✔ | 3 | UM-001 §7 |
| Postuler sur Zebron | CV et lettre envoyés sur Zebron | Candidats | Offre → Postuler | ✔ | 4 | UM-003 §7 |
| Mes candidatures | Statut simple et entretiens | Candidats | /jobs/applications | ✔ | 4 | UM-003 §7 |
| Candidatures et entretiens | Examen, notes, invitations | Gestionnaires et au-dessus | Gérer les offres → Candidatures | ✔ | 4 | UM-001 §7 |
| Lettres d’offre | Lettre d’après un modèle, envoyée par l’employeur | Propriétaires et administrateurs rédigent ; gestionnaires lisent | Candidature au statut Offre d’emploi ou Embauché | ✔ | 4 | UM-001 §7 |
| Lettres d’offre par e-mail | **Envoyer par e-mail** : le PDF depuis la messagerie RH ou l’organisation, après vérification | Propriétaires, administrateurs, gestionnaires | La fenêtre de la lettre d’offre | ✔ | 4 | UM-001 §7 |
| Employés | Fiches, documents, liste d’intégration | Gestionnaires et au-dessus | Tableau de bord partenaire → Employés | ✔ | 5 | UM-001 §7 |
| Mon emploi | Son contrat et sa liste | Employés | /jobs/employment | ✔ | 5 | UM-003 §7 |

## Apprentissage

| Fonctionnalité | Ce que c’est | Qui | Où | État | Module | En savoir plus |
| --- | --- | --- | --- | --- | --- | --- |
| Cours, programmes, certificats | Leçons, contrôles rapides, examens finaux | Tout le monde (compte pour la progression) | /courses, /verify | ✔ | 6 | UM-003 §8 |
| Avis sur les cours et retours privés | Étoiles et textes des apprenants, réponses, signalements | Apprenants ; les gestionnaires et au-dessus répondent ; Zebron modère | Page du cours ; Gérer les cours → Avis et retours ; /admin/reviews | ✔ | 6 | UM-003 §8, UM-001 §12, UM-002 §10 |
| Assigner un cours Zebron | Donner un cours Zebron proposé à des personnes, avec une date limite | Gestionnaires et au-dessus | Gérer les cours → Assigner un cours Zebron | ✔ | 5 | UM-001 §12 |
| Certifications | Cours dans l’ordre, puis un examen | Apprenants | Cours → Certifications | ✔ | 6 | UM-003 §8 |
| Parcours de carrière | D’un métier à un plan d’apprentissage | Apprenants | Cours → Mon apprentissage | ✔ | 6 | Article « Career paths » |
| Coding Lab | Écrire et exécuter du code dans le navigateur | Apprenants | Cours → Coding Lab | ✔ | 6 | Article « Zebron Coding Lab » |
| Mes documents | Lecteur privé pour PDF, EPUB, Word et PowerPoint (conservé en PDF), avec quiz | Personnes connectées | /courses/documents | ✔ | 6 | UM-003 §8 |
| Test Center | Quiz d’entraînement et examens notés | Apprenants ; le personnel gère | /test-center/quizzes | ✔ | 7 | UM-003 §8 |
| Groupes de formation | Promotions, devoirs, rapports | Organisations | Tableau de bord de l’organisation | ✔ | 8 | UM-001 §12 |
| Classe virtuelle | Séances en direct, présences, sondages | Organisations | Cours → Séances en direct | ✔ | 8 | Article « Virtual Classroom » |

## RondConnect, Marché et Services

| Fonctionnalité | Ce que c’est | Qui | Où | État | Module | En savoir plus |
| --- | --- | --- | --- | --- | --- | --- |
| RondConnect | La communauté publique : publications, sujets, sondages | Personnes connectées | /community | ✔ | 9 | UM-003 §9 |
| Messages et appels | Discussion privée, voix et vidéo | Personnes connectées | /community/chat | ✔ | 9 | UM-003 §9 |
| Personnes et relations | Profils professionnels, réseau, recommandations | Personnes connectées | /community/people, /community/network | ✔ | 9 | UM-003 §9 |
| Communautés et groupes | Espaces officiels, et cercles créés par les membres | Personnes connectées | /community/groups | ✔ | 9 | UM-003 §9 |
| Récompenses | Campagne de points au Cameroun, seulement quand elle est ouverte | Membres au Cameroun | /rewards | ✔ | 9 | UM-003 §9 |
| Quiz de la semaine | Quelques questions, un seul essai, des badges ; les prix ne sont pas activés. 3 à 20 questions, vrai ou faux ; plusieurs quiz, parfois avec un sponsor | Personnes connectées | /community/quiz | ✔ | 9 | UM-003 §9 |
| Tu gardes ou tu risques ? | Huit questions, de plus en plus difficiles ; garder ses points ou les risquer ; un classement chaque semaine. 15 ans et plus | Personnes connectées | /community/risk-it | ✔ | 9 | UM-003 §9 |
| Marché | Des membres vendent des biens ; aucun paiement sur Zebron | Vendeurs de 18 ans et plus | /market | ✔ | 10 | UM-003 §7 |
| Ajuster la photo (Marché) | Recadrer, zoomer, tourner ou montrer toute la photo d’un article, avant ou après la publication | Vendeurs de 18 ans et plus | /market/sell, Mes articles → Modifier | ✔ | 10 | UM-003 §7 |
| Commander dans une boutique, **Mes commandes** | Panier, livraison ou retrait, étapes, code à 4 chiffres ; aucun paiement sur Zebron | Personnes connectées de 18 ans et plus | Le lien de la boutique ; /orders | **S** | 13 | UM-003 §7 |
| Services | Des membres proposent des services ; aucun paiement sur Zebron | Vendeurs de 15 ans et plus au Cameroun, 18 ailleurs | /services | ✔ | 10 | UM-003 §7 |
| Avis sur les vendeurs du Marché et les services | Étoiles et textes des acheteurs et des clients ; le vendeur indique qui a acheté ; réponses, signalements | Personnes qui ont acheté, ou écrit et reçu une réponse ; les vendeurs répondent ; Zebron modère | Boutique du vendeur, page du service, Messages ; /admin/reviews | ✔ | 10 | UM-003 §7, UM-001 §12, UM-002 §10 |

## Pour les organisations

| Fonctionnalité | Ce que c’est | Qui | Où | État | Module | En savoir plus |
| --- | --- | --- | --- | --- | --- | --- |
| Demande et intégration | Une organisation rejoint Zebron et indique la formule ou les applications voulues | Demandeur, puis propriétaire | /organizations/apply | ✔ | 11 | [SOP-001](../ZEB-OPS-SOP-001-organization-onboarding.md) |
| Portail partenaire, Administration | Tableau de bord, personnes, rôles, apparence | Membres ; gestionnaires et au-dessus | /partner | ✔ | 11 | UM-001 §5 à §7 |
| Présentation de la page d’accueil | Six dispositions au choix, avec un aperçu (Administration → Apparence) | Propriétaires et administrateurs | /partner | **S** | 11 | UM-001 §7 |
| Contrat et facturation | Applications, demandes, contrat | Gestionnaires et au-dessus | Administration | ✔ | 11 | UM-001 §8 |
| Bannières, tableaux de bord, messagerie | Outils pour faire vivre l’organisation | Gestionnaires et au-dessus | Cartes du tableau de bord | ✔ | 11 | UM-001 §9 à §11 |
| Mon travail, Mon équipe | Ce qu’une personne a à faire, toutes applications confondues, dans une liste ; tâches, tâches répétées, commentaires ; équipes avec un chef | Personnel et au-dessus ; Mon équipe : gestionnaires et au-dessus, et chefs d’équipe | Première carte du tableau de bord ; menu Espace de travail | ✔ | 11 | UM-001 §5, UM-003 §6 |
| À propos de nous / À propos de notre école | Mission, vision, équipe et règles en onglets, en français et en anglais, avec brouillons, photos et versions des règles | Le personnel et au-dessus lisent ; propriétaire, administrateurs et rédacteurs désignés écrivent | Carte du tableau de bord ; onglets d’EduCore | ✔ | 11 | UM-001 §5 |
| Journal d’audit | Qui a changé quoi | Administrateurs, propriétaires | Administration | ✔ | 11 | UM-001 §14 |
| Centre de connaissances | Articles d’aide de Zebron et de l’organisation | Les membres lisent ; le personnel écrit | Carte du tableau de bord | ✔ | 11 | UM-001 §12 |
| Opérations commerciales | Transactions, conformité, documents | Gestionnaires et au-dessus | Carte du tableau de bord | ✔ | 11 | Article « Business Operations » |
| Rendez-vous | Réservation en ligne pour petites entreprises | Clients sans compte ; personnel | /book/{adresse} | ✔ | 12 | Article « Appointments » |
| Mes rendez-vous et le rappel | Les rendez-vous de chacun, aujourd’hui d’abord ; un petit rappel à l’écran, sous la cloche et sur le téléphone 15 à 20 minutes avant ; aussi dans Mon travail | Personnel et au-dessus dont le courriel de connexion est dans la liste du personnel | Carte Rendez-vous du tableau de bord | ✔ | 12 | UM-003 §6, UM-001 §5 |
| Zebron POS | Caisse pour magasins, vend hors ligne | Personnel et au-dessus | Son propre site | ✔ voir note | 13 | Manuel POS |
| Zebron Équipements et inventaire (Assets & Inventory) | Équipements, licences et services : qui a quoi, étiquettes QR, scan, retours | Les membres voient leurs équipements ; personnel et au-dessus, le registre | Carte du tableau de bord, une fois activé par Zebron | ✔ | 17 | [Manuel](../../02-applications/assets-inventory/ZEB-INV-UM-001-user-manual.fr.md) |
| Stock, transferts, comptages au téléphone | Un seul stock pour magasins et entrepôts ; une vente le baisse ; on compte pendant les ventes | Le personnel voit et compte ; les gestionnaires modifient | **Équipements et inventaire → Stock**, **Comptages** | ✔ | 17 | [Manuel](../../02-applications/assets-inventory/ZEB-INV-UM-001-user-manual.fr.md) §8 à §10 |
| Carte, ce qui est touché, demandes sur les équipements | Ce qui s’arrête si ceci s’arrête ; **Signaler un problème** ; réparation depuis une demande | Les membres signalent leurs propres équipements ; le personnel voit la carte ; les gestionnaires répondent | Un élément → **Carte**, **Demandes** ; **Mes équipements** | ✔ | 17 | [Manuel](../../02-applications/assets-inventory/ZEB-INV-UM-001-user-manual.fr.md) §11, §12 |
| Demandes d’achat, approbations, bons de commande, livraisons, fournisseurs | Demander, approuver selon le montant, commander en PDF, recevoir avec étiquettes ; Zebron n’envoie rien aux fournisseurs | Tout le monde demande ; les gestionnaires approuvent, commandent et reçoivent ; les administrateurs règlent les montants | **Équipements et inventaire → Demandes**, **Bons de commande**, **Fournisseurs**, **Règles → Approbations** | ✔ | 17 | [Manuel](../../02-applications/assets-inventory/ZEB-INV-UM-001-user-manual.fr.md) §13 |
| Rappels, entretien, règles automatiques, valeur comptable | Une liste chaque matin et une notification ; prévenir quand quelque chose tombe en panne ; ce que valent les équipements (pas pour les impôts) | Gestionnaires ; les administrateurs règlent | **Équipements et inventaire → Rappels**, **Valeur comptable**, **Règles → Règles automatiques** | ✔ | 17 | [Manuel](../../02-applications/assets-inventory/ZEB-INV-UM-001-user-manual.fr.md) §14 |
| Service d’aide : services à demander, délais de réponse, problèmes, changements prévus | Demander un ordinateur ou un compte ; voir les réponses en retard ; regrouper les demandes de même cause ; prévoir des travaux et voir d’abord ce qu’ils touchent | Tout le monde demande ; le personnel rend les services ; les gestionnaires gèrent ; les administrateurs règlent les délais | **Équipements et inventaire → Service d’aide**, **Demandes → Demander un service**, **Règles → Service d’aide** | ✔ | 17 | [Manuel](../../02-applications/assets-inventory/ZEB-INV-UM-001-user-manual.fr.md) §17 |
| Factures du fournisseur, images enregistrées de la carte, « Vous avez trouvé cet objet ? » | Comparer une facture avec la commande et la livraison ; voir ce qui a changé ; page publique pour qui trouve un objet | Gestionnaires ; administrateurs pour accepter et enregistrer une image ; le propriétaire active la page | Un bon de commande ; un élément → **Carte** ; **Objets trouvés** | ✔ | 17 | [Manuel](../../02-applications/assets-inventory/ZEB-INV-UM-001-user-manual.fr.md) §13, §15, §16 |
| Vos données : exporter et supprimer l’inventaire (le POS l’avait déjà) | Un zip avec tout et les photos ; suppression après 30 jours, annulable jusque-là | Propriétaire et administrateurs exportent ; seul un propriétaire supprime | **Administration → Vos données** | ✔ | 17 | [Manuel](../../01-platform/ZEB-PLT-UM-001-organization-admin-manual.fr.md) §14 |
| Démo | Une deuxième organisation avec des données inventées pour essayer Équipements et inventaire ; activer, désactiver, recommencer ; gratuit | Propriétaire, administrateurs ; les gestionnaires peuvent y entrer, le personnel si le propriétaire le permet | **Administration → Démo** | ✔ | 11 | [Manuel](../../01-platform/ZEB-PLT-UM-001-organization-admin-manual.fr.md) §6 |
| Caisse de démo | La caisse de la démo, à sa propre adresse web : des prix, 30 jours de ventes ; marche hors ligne ; ne touche jamais le vrai magasin | Les mêmes personnes que la démo ; le personnel si le propriétaire le permet | Dans la démo : **Zebron POS → Ouvrir Zebron POS** | **S** | 13 | Manuel POS §4 |
| École de démo | L’école de la démo : deux classes, 20 élèves inventés, frais, notes, un trimestre clôturé, bulletins, vie de l’école, les deux portails à regarder ; aucun parent ne peut être invité | Les mêmes personnes que la démo, chacune avec un rôle dans l’école sans rien faire ; le personnel si le propriétaire le permet | Dans la démo : **Zebron EduCore** | **S** | 18 | Manuel EduCore, chapitre 2 |
| Employés et Mon travail dans la démo | Six employés inventés et leurs tâches ; cinq tâches pour la personne qui ouvre la démo ; personne n’est prévenu | Les mêmes personnes que la démo | **Administration → Démo → Employés** ou **Mon travail** | **S** | 11 | UM-001 §6 |
| Commandes en ligne d’une boutique | La boutique choisit produits, heures et quartiers ; les clients commandent sur leur téléphone ; accepter, refuser, prête, code. Payée directement à la boutique | Gestionnaires et au-dessus ; Zebron l’active | **Zebron POS → Commandes en ligne** | **S** | 13 | UM-001 §5 |
| Accès aux applications | Choisir le rôle le plus bas qui peut voir, ouvrir, modifier et supprimer dans Zebron POS et Équipements et inventaire ; plus strict que les rôles, jamais plus large | Propriétaire, administrateurs | **Administration → Accès aux applications** | ✔ | 17 | [Manuel](../../01-platform/ZEB-PLT-UM-001-organization-admin-manual.fr.md) §6 |
| Caisses approuvées et **Peut utiliser la caisse** | Un appareil approuvé par caisse ; une coche pour chaque membre du personnel qui vend ; les ventes tardives sont à vérifier | Les gestionnaires approuvent ; propriétaire et administrateurs activent le contrôle | Caisse : **Caisses** ; **Administration → Personnel et accès** | ✔ | 13 | Manuel POS §10 |
| Signaler un problème depuis la caisse | Imprimante, lecteur, paiement, prix : un ticket aux gestionnaires du magasin sans perdre la vente ; il attend sur la caisse sans internet | Tout le monde à la caisse ; les gestionnaires répondent, ou choisissent Zebron Support | Caisse : **⋮ → Signaler un problème** ; **Administration → Demandes d’assistance** | ✔ | 13 | Manuel POS §17 |
| Remboursements et Ajuster le stock à la caisse | Rembourser la marchandise d’un reçu ; corriger le stock avec une raison | Gestionnaires | Caisse : **Journal**, **Produits** | ✔ | 13 | Manuel POS §11, §13 |
| Performance des ventes : les ventes dans le temps, comparées à avant et à l’an dernier | Par magasin, caisse et caissier, avec un fichier pour Excel. Pas encore de bénéfice ni de meilleurs produits | Gestionnaires | Caisse : **Performance** | ✔ | 13 | Manuel POS §13.1 |
| Photos des produits, **Trouver un article**, noms en français et en anglais | Des photos à la caisse pour les caissiers qui ne connaissent pas la marchandise ; chaque caisse montre le nom dans sa langue | Le personnel voit ; les gestionnaires ajoutent | Caisse : **Trouver un article**, **Produits** ; **Équipements et inventaire → Stock** | ✔ | 13, 17 | Manuel POS §6, §11 |
| Zebron EduCore : écoles, classes, rôles et élèves | Une école avec ses années, matières et coefficients ; les élèves un par un ou depuis un tableur ; un enseignant ne voit que ses classes. Frais par classe, paiements avec reçu imprimé, qui doit, argent du jour. Notes, moyennes, rangs, clôture d’un trimestre. Bulletins par classe, en versions fixes, en français ou en anglais. Une page d’accueil que chaque école organise elle-même. Annonces, calendrier, clubs et bibliothèque. Un portail pour les parents, et un pour les élèves à partir de 16 ans, sur /my-school | Propriétaire de l’école, chef d’établissement, secrétaire, intendant, enseignant (rôles donnés dans l’école) | Carte du tableau de bord en staging ; sur zebron.org, un aperçu que seuls les administrateurs de Zebron voient | **S** | 18 | [Manuel](../../02-applications/educore/ZEB-EDU-UM-001-user-manual.fr.md) |

> **Zebron POS :** son site réel a ouvert le 5 décembre 2026
> ([RN-004](../../01-platform/release-notes/ZEB-PLT-RN-004-2026-12-05.md)) ; aucune
> organisation de zebron.org ne l’avait à cette date. **Ne la proposez pas
> encore aux clients** (propriétaire de Zebron, 23 décembre 2026) : la gestion de stock
> et la création de codes QR doivent d’abord être terminées. Si quelqu’un la demande,
> notez son besoin et transmettez le contact au propriétaire de Zebron. Formez-vous
> uniquement sur la caisse de staging.

## Aide, et outils de l’équipe Zebron

Tout ce qui est sous /admin demande le rôle **Platform Administrator**. Pour
apprendre à tout configurer : [TM-006](ZEB-OPS-TM-006-configure-the-platform.fr.md). Pour
les organisations :
[ZEB-PLT-TM-001](../../01-platform/ZEB-PLT-TM-001-configure-your-organization.fr.md).

| Fonctionnalité | Ce que c’est | Qui | Où | État | Module | En savoir plus |
| --- | --- | --- | --- | --- | --- | --- |
| Demander de l’aide | Assistant qui répond à partir des articles d’aide | Tout le monde | En bas à droite des pages | ✔ | 14 | UM-003 §13 |
| Demandes d’assistance | Demandes à une organisation ou à Zebron | Tout le monde | /support | ✔ | 14 | UM-003 §13 |
| File d’assistance, boîtes mail | Là où Zebron répond | Administrateurs de la plateforme | /admin/support, /admin/contact | ✔ | 14 | UM-002 §6, §7 |
| Utilisateurs, organisations, demandes | Comptes, approbations, suspensions | Administrateurs de la plateforme | /admin/users, /admin/organizations | ✔ | 15 | UM-002 §6 |
| Modération | Signalements : publications, groupes, services, articles | Administrateurs de la plateforme | Cartes RondConnect, Groups, Services, Market | ✔ | 15 | UM-002 §11 |
| Control Center, profils de pays | État, interrupteurs, sécurité, numéros d’urgence | Administrateurs de la plateforme | /admin/configuration | ✔ | 15 | UM-002 §4, §5 |
| Subscriptions (abonnements) | Ouvrir un abonnement, enregistrer un paiement reçu en dehors de Zebron, factures et reçus, pause après 7 jours de plus | Administrateurs de la plateforme | /admin/subscriptions | S | 15 | UM-002 §6 |
| Prices (tarifs) | Formules et tarifs de la page publique /pricing : brouillon, aperçu, publication | Administrateurs de la plateforme ; le propriétaire de Zebron décide des prix | /admin/pricing | ✔ | 15 | UM-002 §4 |
| Ressources, emplois, contenu | Fiches, offres, blog, articles, page d’accueil | Administrateurs de la plateforme | Tableau de bord Admin | ✔ | 15 | UM-002 §8, §9, §12 |
| Partenariats | Modèles d’accords et suivi | Administrateurs de la plateforme | /admin/business | ✔ | 15 | UM-002 §18 |
| Activité d’apprentissage | Données des apprenants en direct | Administrateurs de la plateforme | /admin/learning-activity | ✔ | 15 | UM-002 §16 |
| Usage, coûts, sauvegardes | E-mails, IA, stockage ; sauvegarde hebdomadaire | Administrateurs de la plateforme | /admin/usage, /admin/backups | ✔ | 15 | UM-002 §14, §15 |
| Pick a Number (quiz de la semaine) | Préparer les quiz, voir qui est qualifié, traiter les signalements ; nombre de questions et de choix, corrections, anciens quiz ; import depuis un tableur ; autres quiz et sponsors | Administrateurs de la plateforme | /admin/quiz | ✔ | 15 | UM-002 §11 |
| Risk It or Keep It (Tu gardes ou tu risques ?) | Charger les questions, dire qui les a vérifiées, ouvrir ou fermer le jeu, traiter les signalements, lire les chiffres | Administrateurs de la plateforme | /admin/risk-it | ✔ | 15 | UM-002 §11 |
| Management dashboard (tableau de bord de direction) | Visites, résultats, vitesse ; dates au choix, Comparer des périodes, Voir les enregistrements | Administrateurs de la plateforme | /admin/insights | ✔ | 16 | UM-002 §15 |

## Pas construit ✖ : ne jamais le promettre

| Non disponible | Que dire |
| --- | --- |
| Commande sans personne, envoi des bons aux fournisseurs, paiement des factures, rappels par e-mail ou SMS dans Équipements et inventaire | Pas construit. Une règle peut préparer un brouillon de demande ; une personne le vérifie. L’organisation envoie elle-même le bon. |
| Montrer les délais de réponse aux personnes qui demandent, jours fériés dans les heures d’ouverture, réponse ou fermeture automatique des demandes | Pas construit. Les délais de réponse sont pour les gestionnaires. |
| Paiement en ligne pour les organisations (MTN, Orange, carte) | Pas construit. Les abonnements payés en dehors de Zebron et enregistrés à la main sont sur zebron.org, mais aucun vrai client n’en a encore. Ne donnez qu’un prix affiché sur /pricing. Si la page dit « Les tarifs sont en préparation », transmettez la question au propriétaire de Zebron. |
| Paiement, livraison ou protection de l’acheteur au Marché et dans Services | Les personnes se paient en dehors de Zebron. |
| Retirer une fonctionnalité aux seuls gestionnaires | C’est le rôle qui décide de ce qu’une personne peut faire. |
| Paie, signature électronique, appels de groupe | Non disponible. |

## Historique des révisions

| Version | Date | Auteur | Modification |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Zebron platform team (written with Claude) | Première version |
| 1.0 | 2026-12-23 | Zebron platform team (written with Claude) | Approuvé par le propriétaire de Zebron |
| 1.1 | 2026-12-23 | Zebron platform team (written with Claude) | Zebron POS : ne pas encore le proposer aux clients (décision du propriétaire de Zebron) |
| 1.2 | 2026-12-23 | Zebron platform team (written with Claude) | Employés : nouvel accès sur le tableau de bord partenaire |
| 1.3 | 2026-12-23 | Zebron platform team (written with Claude) | Équipements et inventaire, phase 1 : en préproduction seulement |
| 1.4 | 2026-12-23 | Zebron platform team (written with Claude) | Avis sur les cours et retours privés : en préproduction seulement |
| 1.5 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Liens vers les guides de configuration TM-006 et ZEB-PLT-TM-001 ; place de Contrat et facturation et du journal d’audit. Approbation du propriétaire nécessaire |
| 1.6 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Équipements et inventaire, phase 1 : sur zebron.org. Approbation du propriétaire nécessaire |
| 1.7 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Stock, transferts, comptages et remboursements à la caisse : sur staging seulement. Approbation du propriétaire nécessaire |
| 1.8 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Stock, transferts, comptages et remboursements à la caisse sont sur zebron.org (ZEB-PLT-RN-096). Approbation du propriétaire nécessaire |
| 1.9 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Carte, ce qui est touché et demandes sur les équipements : staging seulement. Approbation du propriétaire nécessaire |
| 1.10 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Les éléments publiés avec ZEB-PLT-RN-097 ne sont plus marqués « en cours d'essai ». Approbation du propriétaire nécessaire |
| 1.11 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Demandes d’achat, bons de commande, livraisons et fournisseurs : staging seulement. Approbation du propriétaire nécessaire |
| 1.12 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Ce que ZEB-PLT-RN-100 a publié n'est plus marqué « en cours d'essai ». Approbation du propriétaire nécessaire |
| 1.13 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Équipements et inventaire, phase 4 (ZEB-PLT-RN-102). Approbation du propriétaire nécessaire |
| 1.14 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Équipements et inventaire, phase 5, service d’aide (ZEB-PLT-RN-103). Approbation du propriétaire nécessaire |
| 1.15 | 2026-12-24 | Équipe plateforme Zebron (rédigé avec Claude) | Page Tarifs et Admin → Prices (ZEB-PLT-RN-111). Approbation du propriétaire nécessaire |
| 1.16 | 2026-12-25 | Équipe plateforme Zebron (rédigé avec Claude) | Formulaire de demande : la formule souhaitée (ZEB-PLT-RN-113). Approbation du propriétaire nécessaire |
| 1.17 | 2026-12-24 | Équipe plateforme Zebron (rédigé avec Claude) | Photos des produits, Trouver un article et noms en deux langues. Approbation du propriétaire nécessaire |
| 1.18 | 2026-12-25 | Équipe plateforme Zebron (rédigé avec Claude) | Exporter et supprimer l’inventaire d’une organisation (site d’essai). Approbation du propriétaire nécessaire |
| 1.19 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Zebron EduCore, étape 1 : en staging seulement. Approbation du propriétaire nécessaire |
| 1.20 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Performance des ventes à la caisse. Approbation du propriétaire nécessaire |
| 1.20 | 2026-12-26 | Zebron owner | Approuvé 1.20 ("i approve") |
| 1.21 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | PowerPoint dans Mes documents. Approbation du propriétaire nécessaire |
| 1.21 | 2026-12-26 | Zebron owner | Approuvé 1.3 à 1.19, 1.21 ("Approve them all") |
| 1.22 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : frais et reçus, en staging seulement. Approbation du propriétaire nécessaire |
| 1.23 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : notes, en staging seulement. Approbation du propriétaire nécessaire |
| 1.24 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Histoires Zebron, en staging seulement. Approbation du propriétaire nécessaire |
| 1.25 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Histoires Zebron sur zebron.org. Approbation du propriétaire nécessaire |
| 1.26 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Histoires Zebron : écouter. Approbation du propriétaire nécessaire |
| 1.27 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Histoires Zebron : six histoires, les trois dernières en staging seulement. Approbation du propriétaire nécessaire |
| 1.28 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Histoires Zebron : les six sur zebron.org. Approbation du propriétaire nécessaire |
| 1.29 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : aperçu sur zebron.org, réservé aux administrateurs de Zebron. Approbation du propriétaire nécessaire |
| 1.30 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : bulletins, en staging seulement. Approbation du propriétaire nécessaire |
| 1.31 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Le Quiz de la semaine et Admin → Pick a Number, en staging seulement. Approbation du propriétaire nécessaire |
| 1.32 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Le quiz de la semaine est sur zebron.org (ZEB-PLT-RN-146), sans prix. Approbation du propriétaire nécessaire |
| 1.33 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | À propos de nous / À propos de notre école, en staging seulement. Approbation du propriétaire nécessaire |
| 1.34 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Le puzzle de Zebron Kids, en staging seulement. Approbation du propriétaire nécessaire |
| 1.35 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Le puzzle de Zebron Kids est sur zebron.org (ZEB-PLT-RN-147). Approbation du propriétaire nécessaire |
| 1.36 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | La page À propos de nous / À propos de notre école est sur zebron.org (ZEB-PLT-RN-149). Approbation du propriétaire nécessaire |
| 1.37 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Ajuster la photo dans le Marché, en staging seulement. Approbation du propriétaire nécessaire |
| 1.38 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Caisses approuvées et **Peut utiliser la caisse**, en staging seulement. Approbation du propriétaire nécessaire |
| 1.39 | 2026-12-28 | Équipe plateforme Zebron (rédigé avec Claude) | Mon travail et Mon équipe, en staging seulement. Approbation du propriétaire nécessaire |
| 1.40 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Ajuster la photo (Marché) est sur zebron.org (ZEB-PLT-RN-150). Approbation du propriétaire nécessaire |
| 1.41 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Les caisses approuvées et **Peut utiliser la caisse** sont sur zebron.org. Approbation du propriétaire nécessaire |
| 1.41 | 2026-12-31 | Propriétaire de Zebron | Approuvé de 1.22 à 1.41 (« approve the updated manual and staff training ») |
| 1.42 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Mon travail et Mon équipe : publiés. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.43 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Mes rendez-vous et le rappel, en staging seulement. Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.44 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | **Mot de passe oublié ?** est sur la page de connexion : retiré de la liste de ce qui n’existe pas. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.45 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : l’accueil de l’école (pas encore en staging). Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.46 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Avis sur les vendeurs du Marché et les services, sur staging seulement. Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.47 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Mes rendez-vous et le rappel sont sur zebron.org. Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.48 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Signaler un problème depuis la caisse, en staging seulement. Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.49 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Le quiz de la semaine flexible, en staging seulement. Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.50 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : l’accueil de l’école est en staging. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.51 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | **Signaler un problème** depuis la caisse est publié (ZEB-PLT-RN-161). Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.52 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Le quiz de la semaine flexible et les avis sur les vendeurs et les services sont en ligne (ZEB-PLT-RN-162). Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.53 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Assigner un cours Zebron (en ligne depuis le 1er janvier 2027, ZEB-PLT-RN-170). Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.54 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Lettres d’offre par e-mail (en ligne depuis le 1er janvier 2027, ZEB-PLT-RN-172). Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.55 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : vie de l’école et portails des parents et des élèves (pas encore en staging). Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.56 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : la vie de l’école et les portails sont en staging. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.57 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Abonnements payés à la main (en staging seulement). Approbation du propriétaire nécessaire |
| 1.58 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Quiz de la semaine : import des questions (en staging seulement). Approbation du propriétaire nécessaire |
| 1.59 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Les abonnements sont sur zebron.org depuis le 1er janvier 2027. Approbation du propriétaire nécessaire |
| 1.60 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Plusieurs quiz et quiz avec un sponsor, en staging seulement. Approbation du propriétaire nécessaire |
| 1.61 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Quiz de la semaine : **Import questions** est sur zebron.org depuis le 1er janvier 2027 (ZEB-PLT-RN-179). Approbation du propriétaire nécessaire |
| 1.62 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Plusieurs quiz et les quiz avec un sponsor sont sur zebron.org depuis le 1er janvier 2027 (ZEB-PLT-RN-180). Approbation du propriétaire nécessaire |
| 1.63 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | La démo (staging seulement). Approbation du propriétaire nécessaire |
| 1.64 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | La démo est sur zebron.org. Approbation du propriétaire nécessaire |
| 1.65 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Jeux éducatifs : les devinettes de Zebron Kids (en staging seulement). Approbation du propriétaire nécessaire |
| 1.66 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Les devinettes de Zebron Kids sont sur zebron.org (ZEB-PLT-RN-184). Approbation du propriétaire nécessaire |
| 1.67 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | Caisse de démo (staging seulement). Approbation du propriétaire nécessaire |
| 1.68 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | Tu gardes ou tu risques ? (fermé tant que ses questions ne sont pas vérifiées). Approbation du propriétaire nécessaire |
| 1.69 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | Commandes en ligne d’une boutique (staging seulement). Approbation du propriétaire nécessaire |
| 1.70 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | Employés et Mon travail dans la démo (staging seulement). Approbation du propriétaire nécessaire |
| 1.71 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | École de démo (staging seulement). Approbation du propriétaire nécessaire |
| 1.72 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | Présentation de la page d’accueil (test seulement). Approbation du propriétaire nécessaire |
