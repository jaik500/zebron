---
id: ZEB-INV-UM-001
title: "Zebron Équipements et inventaire : Manuel d'utilisation"
application: Zebron Assets & Inventory
type: User manual
version: 1.10
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2026-12-26
created: 2026-12-23
last_reviewed: 2026-12-26
next_review: 2027-06-26
classification: Public
language: fr
---

# Zebron Équipements et inventaire : Manuel d'utilisation

## 1. À qui s'adresse ce manuel

Aux personnes d'une organisation qui utilise Zebron Équipements et inventaire
(Assets & Inventory) :

| Rôle | Ce que vous pouvez faire |
| --- | --- |
| **Membre** | Voir les équipements qu'on vous a remis (**Mes équipements**), confirmer leur réception, signaler un problème et demander un achat (chapitre 13) |
| **Personnel** | Aussi : scanner les étiquettes, voir le registre (sans savoir qui a quoi), déplacer et relier des éléments |
| **Gestionnaire** | Aussi : ajouter, modifier et importer des éléments, imprimer les étiquettes, assigner, reprendre, envoyer en réparation, voir qui a quoi, approuver les demandes, commander aux fournisseurs et recevoir les livraisons |
| **Administrateur, Propriétaire** | Aussi : configurer l'application et ses **Règles**, mettre hors service, sortir du registre ou déclarer perdu |

La version anglaise est `ZEB-INV-UM-001-user-manual.md`.

> Les rappels automatiques ne
> font pas encore partie de l'application.

## 2. Avant de commencer

- Un propriétaire ou un administrateur demande l'application : **Contrat et
  facturation → Applications → Zebron Assets & Inventory → Demander**. Elle
  s'ouvre quand Zebron l'a approuvée.
- Ensuite, la même personne ouvre **Équipements et inventaire** dans
  l'organisation et appuie sur **Configurer** : choisissez les lettres au début
  de vos étiquettes (par exemple ZB), la devise et votre premier lieu. Si vous
  utilisez Zebron POS, vos magasins sont déjà là comme lieux.
- Les personnes à qui vous remettez des équipements figurent sur la page
  **Employés** de l'organisation.

Il faut une connexion internet. Seul un comptage déjà ouvert sur votre
téléphone continue sans connexion (chapitre 10).

Sur un téléphone : la loupe en haut ouvre la recherche, et les trois points
tout à droite contiennent les actions de la page.

### S'y retrouver

La ligne du haut a trois groupes. Les pages du groupe ouvert sont juste en
dessous, et chaque groupe s'ouvre sur la dernière page que vous avez utilisée.

| Groupe | Pages |
| --- | --- |
| **Équipements** | Équipements, Mes équipements, Retours, Objets trouvés, Valeur comptable |
| **Stock et achats** (téléphone : **Stock**) | Stock, Comptages, Transferts, Catalogue, Fournisseurs, Bons de commande |
| **Demandes et assistance** (téléphone : **Demandes**) | Demandes, Mes approbations, Service d’aide, Rappels |

![Les trois groupes sur un téléphone, avec les pages d’Équipements en dessous](/images/guide/inventory/menu-assets.fr.png)

![Les pages de Stock et achats](/images/guide/inventory/menu-stock.fr.png)

**Règles** est la roue dentée en haut à droite (administrateurs et
propriétaires) ; sur un téléphone, elle est dans les trois points. Vous ne voyez
que les pages permises à votre rôle. Les membres ont **Mes équipements** et
**Demandes**, sans groupes. La barre et le menu restent en haut quand vous faites
défiler la page ; sur un téléphone, la barre et les groupes.

![Sur un téléphone, Règles est dans les trois points](/images/guide/inventory/menu-rules.fr.png)

### Mes approbations (gestionnaires et au-dessus)

**Demandes et assistance → Mes approbations** montre tout ce qui attend votre
décision, le plus ancien d'abord : demandes d'achat, demandes de service,
changements prévus et comptages terminés. Le nombre à côté du nom dit combien.
Ouvrez une ligne pour la lire, puis décidez sur sa propre page.

![Mes approbations sur un téléphone : une demande d’achat, un changement prévu et un comptage](/images/guide/inventory/approvals.fr.png)

Une demande ou un changement prévu n'apparaît que chez les personnes autorisées
par les règles d'approbation, jamais chez la personne qui l'a demandé. Un comptage
terminé apparaît chez tous les gestionnaires.

### Si quelque chose est limité pour votre rôle

Votre organisation peut réserver
l'application, ou les modifications et retraits, à des rôles plus élevés
(**Administration → Accès aux applications**). Vous voyez alors moins de pages et de
boutons, ou « Les administrateurs de votre organisation ont limité cela pour votre rôle.
(ZINV-ACC-005) ». **Mes équipements** et vos propres demandes d'achat restent toujours
disponibles. Demandez à un administrateur s'il vous en faut plus.

### Voir d’abord un exemple

Avant **Configurer**, Zebron peut demander à un administrateur **Voulez-vous
d’abord voir un exemple ?** **Voir un exemple** ouvre **Administration → Démo** :
une deuxième organisation avec un magasin déjà rempli (des produits à deux
endroits, des fournisseurs, une commande arrivée en partie, une demande à
approuver, un comptage à faire, et du matériel à entretenir). Rien de ce que vous
y faites ne touche votre propre stock.

## 3. Le registre (Équipements)

**Équipements** liste tout, 50 éléments à la fois. Recherchez par le début
d'un mot du nom, de l'étiquette ou du numéro de série, et filtrez par type,
statut et lieu.

### Ajouter un élément

1. Appuyez sur **Ajouter un élément** et choisissez le **Type**.
2. Écrivez le nom. Pour un équipement, ajoutez le numéro de série et le lieu.
3. Si une étiquette est déjà collée, écrivez-la dans **Étiquette déjà collée
   sur l'élément**. Sinon laissez vide : l'élément reçoit le numéro suivant,
   par exemple ZB-LAP-0007.
4. Remplissez ce que vous savez : coût, fournisseur, date d'achat, fin de
   garantie, assurance, prochain entretien. Appuyez sur **Enregistrer**.

**Plusieurs éléments identiques :** cochez **En ajouter plusieurs identiques**
et écrivez un numéro de série par ligne, 50 au maximum.

**Licences :** n'écrivez jamais la clé entière, seulement ses 4 derniers
caractères.

### Le catalogue

Pour les modèles achetés plusieurs fois, un gestionnaire les ajoute dans
**Catalogue** avec le code-barres du fabricant. **Ajouter au registre** remplit
ensuite le nom, le type et le prix, et scanner le code-barres du fabricant
retrouve le modèle.

### Importer une feuille de calcul

1. **Équipements → Importer → Télécharger le modèle.** Ouvrez-le dans Excel ou
   Google Sheets et remplissez une ligne par élément.
2. Enregistrez-le en **CSV (UTF-8)** et appuyez sur **Choisir le fichier**.
   Zebron montre combien de lignes sont prêtes et lesquelles ont un problème.
3. Appuyez sur **Importer**. Puis sur **Imprimer les étiquettes** si besoin.

2 000 lignes par fichier au maximum. Si la connexion est coupée, appuyez encore
sur **Importer** : les lignes déjà ajoutées ne le sont pas deux fois.

## 4. Étiquettes

Chaque équipement a un numéro d'étiquette qui n'est jamais réutilisé, même
quand l'élément n'est plus là.

### Imprimer les étiquettes

1. Dans **Équipements**, cochez les éléments et appuyez sur **Imprimer les
   étiquettes** (ou ouvrez un élément et appuyez sur **Imprimer l'étiquette**).
2. Choisissez le papier :
   - **Feuille A4, 24 étiquettes** (3 × 8, 70 × 37 mm) : le choix habituel, pour
     le matériel que vous gardez ;
   - **Papier de caisse 80 mm (Epson TM-T20IV)** : une étiquette par morceau ;
   - **Étiquettes thermiques** (50 × 25 mm) : pour une imprimante qui accepte des
     étiquettes autocollantes.
3. Pour une feuille A4 déjà entamée, appuyez sur la première place libre.
4. Choisissez ce qui s'affiche : nom, numéro de série, code-barres, logo (A4
   seulement).
5. Appuyez sur **Imprimer** ou **Télécharger le PDF**.

> Imprimez à **100 % (taille réelle)**, jamais « ajuster à la page ». Essayez
> d'abord sur une feuille ordinaire et comparez-la aux étiquettes.

### Imprimante de caisse (Epson TM-T20IV)

Cette imprimante prend du papier de caisse ordinaire, pas d'étiquettes
autocollantes. **Le papier de caisse ne colle pas et s'efface avec la chaleur et
la lumière : ces étiquettes sont provisoires.** Fixez-les avec du ruban adhésif
ou glissez-les dans une pochette transparente. Pour le matériel que vous gardez,
utilisez des planches d'étiquettes A4.

1. Dans **Papier**, choisissez **Papier de caisse 80 mm (Epson TM-T20IV)**.
2. Appuyez sur **Imprimer** et choisissez l'imprimante Epson.
3. Dans la fenêtre d'impression : papier de 80 mm de large, échelle 100 %, sans
   marges, sans en-têtes ni pieds de page, en hauteur (portrait).
4. Imprimez d'abord **une seule étiquette** et scannez-la. Imprimez ensuite les
   autres.

Chaque étiquette est une page à part : une imprimante réglée pour couper après
chaque page les sépare. Le bas de chaque morceau est vide : pliez-le derrière ou
coupez-le.

L'étiquette porte un **code QR** (pour les téléphones) et un **code-barres**
(Code 128, pour les lecteurs à main). Si un numéro est trop long pour un
code-barres lisible, l'étiquette porte seulement le code QR.

**Étiquette abîmée :** ouvrez l'élément, appuyez sur les trois points,
**Remplacer une étiquette abîmée**, puis imprimez. Le numéro reste le même.

### Scanner

Appuyez sur **Scanner** en haut de n'importe quelle page, puis :

- **Scanner avec la caméra** et visez le code QR ou le code-barres ;
- ou utilisez un lecteur USB ou Bluetooth : il marche sur toutes les pages de
  l'application, sans rien toucher d'abord ;
- ou tapez l'étiquette et appuyez sur **Trouver**.

Vous voyez l'élément avec les actions que votre rôle permet. Scanner le code
QR avec l'appareil photo du téléphone ouvre aussi l'élément, après connexion.

Chaque scan ou action met à jour **Vu pour la dernière fois** : quand, où et
par qui.

## 5. Remettre un équipement à quelqu'un

1. Ouvrez l'élément (ou scannez-le) et appuyez sur **Assigner**.
2. Choisissez une personne, une équipe, un projet ou un lieu. Pour une
   personne, vous pouvez fixer la date de retour ; laissée vide, c'est la fin
   de l'emploi.
3. Ajoutez une photo de son état si vous voulez, et appuyez sur **Assigner**.

La personne reçoit une notification dans Zebron. Elle ouvre **Mes équipements**
et appuie sur **Confirmer la réception**. Jusque-là, l'élément affiche
**Réception pas encore confirmée**. Pour une personne sans compte Zebron, un
gestionnaire appuie sur **Confirmer la réception à sa place**.

**Reprendre :** appuyez sur **Reprendre**, choisissez le lieu, ajoutez une
photo si besoin. L'élément est alors **Rendu, à vérifier**. Après contrôle,
appuyez sur **Vérifié, remis en stock**.

> N'écrivez rien sur la santé ni sur la vie privée dans les notes. La personne
> voit ses propres équipements, et les gestionnaires voient l'historique.

### Quand une personne part

Quand vous mettez fin à un emploi sur la page **Employés**, tout ce que la
personne a encore apparaît dans **Retours** et sur sa fiche, sous **Équipements
à rendre**. Appuyez sur **Reprendre** pour chaque élément. Ses licences y sont
aussi : appuyez sur **Libérer le poste**.

## 6. La page d'un élément

- **Statut et actions** en haut : Assigner, Reprendre, Envoyer en réparation,
  Retour de réparation, Déplacer, Modifier, Imprimer l'étiquette. Les trois
  points contiennent **Mettre hors service**, **Sortir du registre** et
  **Déclarer perdu** (administrateurs et propriétaires). Mettre hors service et
  sortir du registre sont irréversibles ; un élément perdu peut être
  **Retrouvé**.
- **Détenu par :** qui l'a, depuis quand, et si la réception est confirmée.
- **Valeur et entretien :** coût, dates et **valeur comptable aujourd'hui**.
  Elle baisse d'une part égale chaque mois pendant la durée d'utilisation.
  C'est une estimation de gestion, **pas un amortissement fiscal** : votre
  comptable en décide.
- **Relations :** ce que l'élément utilise et ce qui dépend de lui.
- **Historique :** chaque étape, avec la personne et la date. Il ne peut pas
  être modifié.
- **Carte** et **Demandes :** les deux autres onglets, voir chapitres 11 et 12.

### Relations

Appuyez sur **Ajouter une relation**, choisissez les mots (par exemple *dépend
de*), recherchez ou scannez l'autre élément, et appuyez sur **Ajouter**. La
relation se lit des deux côtés : si la caisse *dépend de* la ligne internet, la
ligne internet la montre sous **Dépend de cet élément**, avec **Nécessaire à
1**.

Si une relation forme une boucle, Zebron vous avertit. N'appuyez sur **Ajouter
quand même** que si c'est vrai. **Terminer** ferme une relation ; **Afficher
les relations terminées** montre les anciennes.

## 7. Règles (administrateurs)

| Partie | À quoi elle sert |
| --- | --- |
| **Lieux** | Bureaux, magasins et entrepôts. Partagés avec Zebron POS |
| **Types d'éléments** | Les genres d'éléments, les lettres de leurs étiquettes, leur durée d'utilisation et jusqu'à 20 champs supplémentaires |
| **Types de relations** | Les mots qui relient les éléments, en anglais et en français |
| **Étiquettes** | Les premières lettres de vos étiquettes, la devise, le papier habituel et ce que montre une étiquette |
| **Équipes et projets** | Des listes à qui remettre des équipements |
| **Approbations** | Qui approuve quel montant, et l'écart accepté sur une facture (chapitre 13) |
| **Rappels** | Les rappels que vous voulez (chapitre 14) |
| **Règles automatiques** | Ce que Zebron fait tout seul (chapitre 14) |

## 8. Stock

**Stock** montre combien vous avez de chaque article sur chaque lieu. Le
personnel le voit ; les gestionnaires et au-dessus le modifient et voient les
coûts et les valeurs. Les ventes de Zebron POS baissent le stock toutes seules.

### Lier les produits de Zebron POS (une fois)

1. **Stock** → trois points → **Lier les produits POS**, puis choisissez le
   magasin.
2. Vérifiez chaque ligne. Zebron propose un article avec le **Même
   code-barres** ou le **Même nom : à vérifier**. Sinon, choisissez **Ajouter
   comme nouvel article**.
3. Appuyez sur **Lier … produits**. Les quantités et les prix ne changent pas.

Ensuite, les noms, la photo, le code-barres et l'unité se modifient dans **Stock**,
une fois pour tous vos magasins. Le prix de vente reste dans Zebron POS, page
**Produits**, pour chaque magasin. Si un produit de la caisse avait déjà une photo et
que l'article n'en avait pas, l'article la reprend.

### Ajouter un article

Trois points → **Nouvel article en stock**. Choisissez **Compté par** (l'unité
ou le kilogramme) ; cela ne change plus une fois l'article en stock. Ajoutez le
code-barres, une catégorie, la façon dont vous l'achetez (par exemple un carton
de 24), le coût habituel, et cochez **A une date de péremption** si besoin.

**Les noms en français et en anglais.** Remplissez **Nom en français**, **Nom en
anglais** ou les deux ; un seul suffit. Chaque personne, et chaque caisse, voit le nom
dans sa langue, ou le seul qui existe. La recherche trouve les deux. Un article que
vous aviez déjà a un seul nom : ouvrez-le avec **Modifier l’article** et mettez le nom dans
l'autre case s'il est en anglais. Zebron ne traduit pas les noms tout seul.

**Photo (facultatif).** **Prendre une photo** (téléphones et tablettes) ou **Choisir
une image**. Les caisses la montrent aux caissiers. Utilisez vos propres photos de vos
articles, sur un fond uni. Zebron réduit la photo. Les gestionnaires et au-dessus la
changent ; seules les personnes de votre organisation la voient.

![Modifier l’article : les deux noms et la photo](/images/guide/inventory/stock-item.fr.png)

**Pas de code-barres sur la marchandise ?** Ouvrez l'article, trois points →
**Lui donner un code**, puis **Imprimer son code**. Les caisses et les
comptages peuvent le scanner.

### Enregistrer ce qui se passe

Trois points → **Réceptionner du stock** (ou une autre action de la liste). Vous
pouvez aussi la changer sur la page, sous **Ce qui s'est passé** :

| Choisissez | Pour |
| --- | --- |
| **Réceptionner du stock** | Une livraison, avec le fournisseur, le coût, et le lot et la date de péremption s'il y en a |
| **Marchandise rapportée** | De la marchandise rendue sans reçu de caisse |
| **Abîmé ou périmé** | Ce que vous jetez |
| **Corriger le stock** | Le nombre était faux, perdu ou volé, retrouvé, utilisé par nous, renvoyé au fournisseur |

Scannez les articles ou tapez leur nom, entrez les quantités (vérifiez **Compté
en** : unités ou cartons) et enregistrez. Scannez de nouveau un
article : sa quantité augmente de un ; pour une marchandise comptée au
kilogramme, tapez le poids. Une liste inachevée reste sur votre
appareil. Rien n'est modifié ni supprimé ensuite : corrigez une erreur par un
nouvel enregistrement. Tout figure sur la page de l'article, sous **Ce qui
s'est passé à …**.

> En décembre 2026, l'ajout d'un article pouvait faire paraître vide ou fausse la
> quantité d'une autre ligne, alors que la quantité précédente était bien
> enregistrée. Si le stock d'un article enregistré à ce moment semble faux,
> comptez-le et utilisez **Corriger le stock**.

### Stock bas, lots et péremption

- Sur la page de l'article, fixez un **Minimum** pour chaque lieu. Au minimum
  ou en dessous, l'article affiche **Bas**.
- Les lots sont calculés comme si le premier à périmer était vendu en premier,
  car la caisse ne demande pas quel lot est vendu. Vérifiez le rayon.
- **Périme dans les 30 jours** et **Bas ou épuisé**, en haut de la page,
  ouvrent les listes. Ces totaux sont faits chaque matin ; **Recalculer les
  totaux** les met à jour. La liste elle-même est toujours à jour.
- **Sous zéro** : on a vendu plus que ce qui est enregistré. La caisse ne
  refuse jamais une vente ; le plus souvent, une livraison n'a pas été
  enregistrée.

## 9. Transferts entre lieux

1. **Stock** → trois points → **Envoyer à un autre lieu**. Choisissez les deux
   lieux et les articles, et enregistrez. Le stock quitte tout de suite le
   premier lieu et le transfert reçoit un numéro : **En route**.
2. À l'arrivée, un gestionnaire ouvre **Transferts**, appuie sur
   **Réceptionner** et entre ce qui est arrivé. S'il manque quelque chose,
   écrivez la quantité plus petite : le transfert affiche **Reçu, il en
   manque**.
3. **Annuler le transfert** remet la marchandise dans le stock du premier lieu.
   Possible seulement avant la réception.

## 10. Comptages

Le magasin peut rester ouvert. Pour chaque article, Zebron compare votre
comptage avec ce qui aurait dû être là au moment où vous l'avez compté.

**Lancer (gestionnaire).** **Comptages** → trois points → **Nouveau
comptage**. Choisissez le lieu et **Tout le stock**, **Une partie du stock**
(une catégorie) ou **Équipement, en scannant les étiquettes**. Vous pouvez
cacher la quantité attendue aux personnes qui comptent.

**Compter (personnel et au-dessus).**

1. Ouvrez le comptage une fois avec une connexion. Ensuite il marche aussi
   sans.
2. Scannez avec la caméra ou un lecteur, ou tapez le nom, et entrez la
   quantité ; 0 s'il n'y en a pas. **Chaque scan compte un** ajoute une pièce à
   chaque scan.
3. Le même article à un deuxième endroit : **Ajouter à ce nombre**. Un nombre
   faux : **Remplacer**.
4. La page dit combien de réponses sont seulement sur ce téléphone. Elles
   partent dès qu'il est connecté, même après avoir fermé le navigateur.
5. **Terminer le comptage** quand tout est envoyé.

> Ne vous déconnectez pas de votre compte, n'effacez pas les données du
> navigateur et n'utilisez pas de fenêtre privée tant que des réponses sont
> encore sur le téléphone : elles seraient perdues.

**Approuver (gestionnaire).** Vérifiez que chaque caisse qui a vendu sans
connexion est de nouveau en ligne, puis appuyez sur **Recalculer**. Regardez
les écarts, décochez ceux dont vous doutez, et appuyez sur **Approuver et
corriger le stock**, ou sur **Recompter les articles non cochés**. Les articles
que personne n'a comptés gardent leur stock.

**Équipement.** Le résultat montre ce qui a été **Vus**, **Manquants**, **À un
autre lieu** et les **Étiquettes inconnues**. **Clore la vérification**
l'enregistre. Rien n'est déplacé ni déclaré perdu tout seul.

## 11. La carte, et ce qui est touché

Personnel et au-dessus.

### La carte

Ouvrez un élément et appuyez sur **Carte** (ou **Ouvrir la carte** sous
Relations).

- **Sur un ordinateur ou une tablette**, c'est un dessin. À droite, ce dont
  l'élément dépend ou qu'il utilise ; à gauche, ce qui dépend de lui. **2
  étapes** sont montrées d'abord ; choisissez de 1 à 4.
- **Sur un téléphone**, c'est une liste. Appuyez sur la flèche à côté d'un nom
  pour ouvrir ses liens.
- Le rouge veut dire en réparation, hors service, perdu ou en panne. Un nombre
  en rouge est le nombre de demandes ouvertes.
- **+3 de plus** veut dire que tout n'est pas dessiné. Ouvrez cet élément pour
  voir le reste.

Appuyez sur un élément, puis sur **Ouvrir la fiche**, **Centrer ici**,
**Développer** (une étape de plus) ou **Ce qui est touché**. Les listes du haut
ne montrent qu'un lien ou qu'un genre d'élément. La carte s'arrête à 150
éléments.

![La carte sur un téléphone : une liste dont les flèches ouvrent les liens](/images/guide/inventory/map-phone.fr.png)

### Ce qui est touché

Cette liste répond à « qu'est-ce qui s'arrête si ceci s'arrête ? ». Elle suit
les relations jusqu'à 5 étapes et montre les **Services**, **Personnes et
équipes**, **Autres éléments** et **Lieux**, avec leurs demandes ouvertes.
Ouvrez-la depuis les trois points d'un élément ou depuis la carte. Elle le dit
quand il y a plus de choses touchées qu'elle ne peut en montrer.

Elle vaut ce que valent vos relations : ce que personne n'a relié n'y est pas.

**L'avertissement.** Quand d'autres éléments dépendent d'un élément, Zebron
montre cette liste avant **Envoyer en réparation**, **Mettre hors service**,
**Sortir du registre** et **Déclarer perdu**. Prévenez les personnes concernées,
puis appuyez sur **Continuer**, ou sur **Annuler**. L'historique dit que
l'avertissement a été vu.

![L’avertissement avant une réparation : ce qui est touché aussi](/images/guide/inventory/impact-warning.fr.png)

Le personnel ne voit pas les personnes sur la carte ni dans la liste ; les
gestionnaires, oui.

## 12. Problèmes et demandes

### Signaler un problème

1. Ouvrez **Mes équipements** (tout le monde, pour ses propres équipements) ou
   la page de l'élément (personnel et au-dessus), et appuyez sur **Signaler un
   problème**.
2. Écrivez ce qui ne va pas, et dites si on peut encore s'en servir.
3. Appuyez sur **Envoyer**. Vous recevez un numéro de demande.

![Signaler un problème : ce qui ne va pas, et si on peut encore s’en servir](/images/guide/inventory/report-problem.fr.png)

Les gestionnaires de votre organisation répondent. Suivez la demande dans **Aide
et assistance → Mes demandes**.

### Y répondre (gestionnaires et au-dessus)

Ouvrez la demande dans **Administration → Demandes d'assistance**. En haut,
**Équipements** montre chaque élément avec son statut et ce qui est touché.

- **Lier un équipement** : recherchez ou scannez un élément (10 au plus par
  demande). **Délier** le retire ; appuyez deux fois.
- **Envoyer en réparation** : la réparation garde le numéro de la demande, sur
  l'élément et dans son historique. À son retour, appuyez sur **Retour de
  réparation**.
- Répondez ensuite à la personne et mettez la demande sur **Résolu**. Envoyer un
  élément en réparation ne ferme pas la demande.

### Les demandes d'un élément

L'onglet **Demandes** liste toutes les demandes sur l'élément, avec le nombre de
celles qui sont ouvertes, celles de l'année, et combien ont mené à une
réparation. Un élément qui revient souvent est peut-être à remplacer. Le
personnel n'ouvre que les demandes qu'il a envoyées.

## 13. Acheter : demandes, bons de commande et livraisons

Le chemin de « il nous le faut » à « c'est arrivé » : une **demande**, son
**approbation**, un **bon de commande** par fournisseur, et la **livraison**.

### Demander quelque chose (tout le monde)

1. Ouvrez **Demandes → Nouvelle demande**.
2. Écrivez ce qu'il vous faut, la **Quantité** et le prix unitaire, ou votre
   meilleure estimation. Le personnel et au-dessus peuvent choisir un article du
   catalogue : le nom, l'emballage (par exemple un carton de 24) et le prix
   habituel se remplissent. **Ajouter une ligne** pour chaque autre chose, 50 au
   plus.
3. Le personnel et au-dessus choisissent **Pour quel lieu** et la devise. Tout le
   monde peut indiquer **Nécessaire avant le** et **Pourquoi c'est nécessaire**.
4. Appuyez sur **Envoyer pour validation**, ou **Enregistrer comme brouillon**.
   Une demande inachevée reste aussi sur votre appareil.

Votre demande reçoit un numéro, par exemple REQ-2026-0001. Sous **Approbation**,
vous voyez qui doit l'approuver. Une notification dans Zebron vous donne la
décision ; il n'y a pas d'e-mail. Si elle est renvoyée, lisez la note et appuyez
sur **Modifier et envoyer**. Tant que personne n'a décidé, **La retirer** l'annule.

**Depuis le stock (gestionnaires et au-dessus) :** ouvrez la liste **Bas ou épuisé**
et appuyez sur **Demander ces articles**. Ils sont déjà dans la
demande.

### Approuver (gestionnaires et au-dessus)

**Demandes et assistance → Mes approbations** montre ce que vous pouvez décider.

![Les boutons pour décider d’une demande d’achat](/images/guide/inventory/approve-request.fr.png)

| Bouton | Ce qui se passe |
| --- | --- |
| **Approuver** | La demande passe à l'étape suivante, ou est approuvée |
| **Approuver et créer le bon de commande** | À la dernière étape : approuve et crée aussitôt les bons. Choisissez le fournisseur de chaque ligne et le lieu de livraison |
| **Renvoyer** | La personne peut la modifier et la renvoyer. Écrivez pourquoi |
| **Rejeter** | La fin de cette demande. Écrivez pourquoi |

Personne n'approuve sa propre demande, pas même un propriétaire. Un
administrateur règle qui approuve quel montant (voir plus bas).

### Commander

1. Sur une demande approuvée, appuyez sur **Créer les bons de commande** si ce
   n'est pas déjà fait. Choisissez un fournisseur sur chaque ligne et **Livrer
   à**. Chaque fournisseur a un bon de commande, en brouillon.
2. Ouvrez le brouillon. Corrigez les quantités et les prix selon l'offre du
   fournisseur. Le total ne peut pas dépasser ce qui a été approuvé.
3. Ajoutez la date (**Attendu le**) et les conditions, par exemple « prix TTC ».
   Zebron ne calcule pas la TVA.
4. Si une ligne est seulement décrite, vous pouvez dire quel article du catalogue
   c'est. Ce qui arrive entre alors dans son stock.
5. Appuyez sur **Émettre le bon de commande**. Il reçoit son numéro et ne change
   plus.
6. Appuyez sur **PDF Français** ou **PDF English**, et envoyez le fichier
   vous-même au fournisseur, par exemple par WhatsApp ou e-mail. **Zebron ne
   l'envoie pas.**

Une erreur après l'émission, et rien n'est arrivé ? **Annuler le bon de
commande**, écrivez le motif et prévenez le fournisseur. Ses lignes peuvent être
commandées de nouveau depuis la demande.

### Recevoir une livraison

1. **Bons de commande → En attente de livraison**, ouvrez le bon, **Recevoir une
   livraison**. Il faut une connexion.
2. Comptez, et écrivez ce qui est vraiment arrivé. Les quantités qui restent à
   venir sont déjà remplies ; écrivez 0 pour ce qui n'est pas venu. Pour ce qui
   s'achète par carton, comptez les cartons.
3. Marchandise avec une date de péremption : entrez la date et le numéro de lot.
   Deux dates pour la même marchandise : **Un autre lot**.
4. Équipement : écrivez les numéros de série, un par ligne. Pour une chose
   seulement décrite, **Enregistrer comme** un type la met dans le registre.
5. Vous pouvez ajouter une photo du bon de livraison. Appuyez sur **Enregistrer
   la livraison**.
6. Les nouveaux équipements ont déjà leur étiquette. Appuyez sur **Imprimer les
   étiquettes de cette livraison** et collez-les.

Le stock monte aussitôt. Le reste demeure sur le bon, qui montre **Reçu en
partie**. Quand le reste ne viendra pas, appuyez sur **Le reste ne viendra pas**
et écrivez le motif. S'il est arrivé plus que commandé, Zebron vous demande de
confirmer.

Une livraison enregistrée ne se modifie pas et ne se supprime pas. Corrigez une
erreur avec **Corriger le stock**.

### Fournisseurs

**Fournisseurs → Nouveau fournisseur** : le nom suffit ; le téléphone, l'adresse,
le NIU, les conditions de paiement et le **Délai habituel de livraison** donnent
de meilleurs bons. La page d'un fournisseur montre ses prix, ses commandes et,
d'après les commandes terminées : combien sont arrivées **À l'heure**, les jours
entre commande et livraison, et combien n'ont pas été livrées en entier. Chaque
bon émis met les prix à jour.

### Qui approuve quel montant (administrateurs)

**Règles → Approbations.** Au départ :

| Total de la demande | Approuvée par |
| --- | --- |
| Moins de 100 000 FCFA | Un gestionnaire, un administrateur ou un propriétaire |
| À partir de 100 000 FCFA | Un administrateur ou un propriétaire |
| À partir de 1 000 000 FCFA | Un administrateur ou un propriétaire, puis un propriétaire |

Un montant de 100 000 exactement suit la deuxième règle. Changez les montants,
ajoutez des étapes (3 au plus) ou choisissez les personnes par leur nom. Les
**Limites personnelles** fixent le montant le plus élevé qu'un gestionnaire ou un
administrateur peut approuver, et pour quels lieux. Les **Taux de change** servent
aux demandes dans une autre devise.

Les demandes déjà envoyées gardent leur règle. Deux étapes demandent deux
personnes différentes ; seul un propriétaire peut faire les deux.

> Si vous êtes la seule personne qui peut approuver, vous ne pouvez pas envoyer
> de demande vous-même (ZINV-REQ-003). Donnez le rôle Gestionnaire à quelqu'un, ou
> enregistrez vos achats avec **Stock → Réceptionner du stock**.

### Factures du fournisseur (gestionnaires)

Sur la page d'un bon de commande émis, sous **Factures du fournisseur**, appuyez sur
**Enregistrer une facture** et recopiez-la telle qu'elle est imprimée : numéro, date,
quantités, prix, **Taxes et autres frais** et total. Vous pouvez ajouter une photo.
Zebron la compare avec la commande et avec ce qui est arrivé :

- **Correspond :** les marchandises sont arrivées, les prix sont ceux de la commande
  (ou jusqu'à 2 % de plus) et les lignes font le total.
- **Ne correspond pas :** la page dit ce qui est différent. Les administrateurs sont
  prévenus. Si le reste arrive plus tard, appuyez sur **Vérifier à nouveau**. Un
  administrateur peut **Accepter quand même** en écrivant pourquoi, mais pas pour une
  facture qu'il a enregistrée lui-même s'il y a un autre administrateur.
- **Enregistrée par erreur** l'annule ; son numéro peut alors resservir.

Le même numéro du même fournisseur est refusé : personne ne paie deux fois. Zebron ne
paie pas les factures et ne remplace pas votre comptabilité. Les administrateurs
changent les 2 % sous **Règles → Approbations → Écart de prix accepté**.

## 14. Rappels, règles automatiques, valeur comptable

### Rappels (gestionnaires et au-dessus)

Chaque matin, Zebron cherche ce qui demande votre attention et le montre sous
**Rappels** : stock bas, dates de péremption, entretiens à faire, garanties,
assurances, licences et contrats qui se terminent, équipements non rendus, réceptions
non confirmées, livraisons en retard et lieux à vérifier. Les gestionnaires reçoivent
**une seule** notification dans Zebron pour ce qui est nouveau. Rien n'est envoyé par
e-mail ni par SMS. **Recalculer** le fait tout de suite.

Les administrateurs choisissent les rappels sous **Règles → Rappels**.

### Entretien

Dans **Modifier**, écrivez **Prochain entretien** et **Entretien tous les (mois)**.
Quand il est fait : l'élément → trois points → **Enregistrer un entretien**. La date
suivante est calculée et l'entretien entre dans l'historique. Un lieu peut avoir
**Vérifier tous les (mois)** (**Règles → Lieux**) : Zebron vous rappelle d'y tout
scanner.

### Règles automatiques (administrateurs)

**Règles → Règles automatiques → Ajouter une règle automatique.** Chaque règle dit
**Quand** quelque chose arrive, **Seulement si** certaines choses sont vraies,
**Alors** faire ceci :

| Alors | Ce qui se passe |
| --- | --- |
| **Prévenir des personnes dans Zebron** | Une notification aux gestionnaires, administrateurs, propriétaires, à des personnes nommées, ou au responsable de l'élément |
| **Prévenir les responsables de ce qui en a besoin** | Quand un serveur part en réparation, le responsable de la messagerie qui tourne dessus est prévenu |
| **Préparer une demande d'achat** | Pour les produits sous leur minimum : un brouillon par lieu, au nom de la personne qui a enregistré la règle. Elle le vérifie et l'envoie |

Une règle ne commande rien, n'approuve rien, ne modifie rien et n'envoie ni e-mail ni
SMS. Deux règles existent dès le départ : quand quelque chose part en réparation ou ne
fonctionne plus, les responsables de ce qui en a besoin sont prévenus. Pour qu'elles
servent, ouvrez chaque service, licence, ligne internet et contrat, appuyez sur
**Modifier** et choisissez le **Responsable**.

Au plus 20 règles, et 500 exécutions par jour ; au-delà elles s'arrêtent jusqu'au
lendemain et les administrateurs sont prévenus (ZINV-AUT-002). **Ce que les règles ont
fait** montre les dernières.

### Valeur comptable (gestionnaires et au-dessus)

**Valeur comptable** additionne ce que vos équipements ont coûté et ce qu'ils valent
aujourd'hui, par type, lieu et année, avec un tableur à télécharger. Elle baisse en
parts égales pendant la durée d'utilisation. C'est une estimation de gestion, **pas un
amortissement fiscal**. Les mêmes chiffres peuvent aller sur vos tableaux de bord.
Sur un téléphone, appuyez sur **ⓘ** à côté du titre pour lire comment elle est calculée.

## 15. Images enregistrées de la carte

Sur la **Carte** d'un élément, un administrateur peut **Enregistrer une image** : ce
dont l'élément a besoin et ce qui a besoin de lui, tel que c'est aujourd'hui, par
exemple avant un déménagement ou une grosse réparation. Plus tard, **Comparer avec
aujourd'hui** montre ce qui est nouveau, ce qui n'y est plus, ce qui a changé de
statut, et les liens qui ont changé. Les personnes n'y figurent pas. Elle est gardée
3 ans.

## 16. « Vous avez trouvé cet objet ? »

Quand une personne extérieure scanne une de vos étiquettes, on lui demande normalement
de se connecter. Un **propriétaire** peut activer une page publique à la place :
**Objets trouvés → Montrer cette page aux personnes qui scannent une étiquette**. Le
visiteur voit votre nom public et votre logo et peut laisser un nom, un téléphone ou un
e-mail, et un message. Il ne voit jamais ce qu'est l'élément, qui l'a, ni si
l'étiquette existe.

Les gestionnaires sont prévenus dans Zebron et lisent les messages sous **Objets
trouvés**. Appelez la personne, puis appuyez sur **Marquer comme fait**. Les messages
sont supprimés après 2 ans. Sur un téléphone, **ⓘ** à côté du titre montre
l’explication.

## 17. Service d'aide

Les gestionnaires et au-dessus ouvrent **Demandes et assistance → Service d'aide**.
Il a quatre parties : **Délais de réponse**, **Problèmes**, **Changements prévus** et
**Services**. Tout le monde dans l'organisation peut demander un service. Toutes les
notifications sont dans Zebron ; rien n'est envoyé par e-mail ou SMS.

### Demander un service (tout le monde)

1. Ouvrez **Demandes → Demander un service** et choisissez, par exemple « Nouvel
   ordinateur ».
2. Répondez aux questions, dites pour quand si vous voulez, et appuyez sur **Envoyer**.
3. Suivez-la sous **Demandes**. « En attente d'accord » : quelqu'un décide
   d'abord. « À faire » : la personne qui le fait est prévenue. « Terminé » : c'est prêt,
   souvent avec une note pour vous.

Vous pouvez reprendre une demande tant qu'elle n'est pas approuvée. Si elle vous est
renvoyée, appuyez sur **Modifier**, changez vos réponses et renvoyez-la.

### Rendre un service (la personne qui le fait)

Ouvrez **Demandes → À faire par moi**. Quand le service est rendu, ouvrez la demande,
écrivez une note si utile et appuyez sur **Le service est rendu**. La personne qui a
demandé est prévenue. Si personne n'est nommé pour un service, tous les gestionnaires
sont prévenus et chacun peut le faire.

### Proposer des services (gestionnaires et au-dessus)

**Service d'aide → Services → Ajouter un service** : le nom, ce que la personne reçoit,
qui le fait (rôle Personnel ou plus), le coût s'il y en a un, le nombre de jours habituel
et jusqu'à 5 questions. Avec **Accord nécessaire**, les règles d'approbation des achats
décident qui approuve, selon le coût. Décochez **On peut le demander** pour ne plus le
proposer. Une organisation peut avoir 100 services.

Un service qui a un coût peut aussi être commandé depuis la demande, comme au
chapitre 13.

### Délais de réponse

Un administrateur les active : **Règles → Service d'aide → Mesurer les délais de
réponse**. Choisissez les jours et les heures où vous répondez et, pour chaque priorité,
combien d'**heures d'ouverture** peuvent passer jusqu'à la **Première réponse** et
jusqu'à **Résolu**. Un service, une ligne, un logiciel, une licence ou un contrat peut
avoir ses propres délais ; ils comptent pour les demandes qui lui sont liées.

- Seules les demandes auxquelles votre organisation répond elle-même comptent
  (**Administration → Demandes d'assistance**). Le temps s'arrête pendant que vous
  attendez la personne, hors des heures d'ouverture, et quand la demande est transmise
  au Support Zebron.
- **Service d'aide → Délais de réponse** montre ce qui est **En retard maintenant** et la
  part des demandes répondues et résolues à temps sur les 30 ou 90 derniers jours.
- Les gestionnaires reçoivent une notification par jour pour tout ce qui est en retard,
  avec les autres rappels (chapitre 14).
- Les personnes qui demandent ne voient pas ces délais. Les jours fériés comptent comme
  des jours normaux.
- Une fois la mesure désactivée, la liste des demandes en retard se vide. Réactivée, elle
  mesure de nouveau les demandes encore ouvertes.

### Problèmes

Quand plusieurs demandes ont la même cause, regroupez-les dans un problème.

1. Ouvrez la demande. Sous **Fait partie d'un problème**, appuyez sur **Rattacher à un
   problème** et choisissez-le, ou **Nouveau problème**.
2. Dites ce qui se répète et de quel élément cela peut venir.
3. Quand vous connaissez la cause, écrivez-la et choisissez **Cause connue** ; écrivez
   aussi que faire en attendant. Celui qui répond à la demande suivante le voit dessus.
4. Quand c'est réparé, écrivez la solution et choisissez **Résolu**.

Résoudre un problème ne ferme pas ses demandes : répondez à chaque personne.

### Changements prévus

Avant de remplacer, déplacer ou mettre à jour quelque chose dont d'autres dépendent :

1. **Service d'aide → Changements prévus → Prévoir un changement**. Choisissez de 1 à 5
   éléments qui vont changer. Zebron montre aussitôt ce qui est touché et combien de
   personnes.
2. Écrivez quand cela commence et finit, ce qui sera fait et ce que vous faites si cela se
   passe mal. Appuyez sur **Envoyer pour validation**.
3. Quelqu'un d'autre l'approuve, le renvoie ou le refuse. Ce qui est touché décide qui :
   normalement un gestionnaire si rien d'autre n'est touché, un administrateur si quelque
   chose l'est, un propriétaire à partir de 20 éléments. Les administrateurs changent cela
   sous **Règles → Service d'aide**. Personne n'approuve son propre changement, sauf un
   propriétaire qui travaille seul : le changement indique alors « Approuvé automatiquement :
   personne d’autre dans votre organisation ne peut l’approuver. »
4. Les responsables des éléments touchés sont prévenus quand il est approuvé, terminé ou
   annulé.
5. Quand vous commencez, appuyez sur **Commencer** : Zebron garde une image de la façon
   dont tout est relié. Plus d’une heure avant l’heure prévue, il demande d’abord : appuyez
   sur **Commencer maintenant** ou **Non**. À la fin, appuyez sur **Terminé comme prévu**, ou sur **Échec :
   tout est remis comme avant** en disant pourquoi.
6. **Voir ce qui a changé** compare l'image d'avant avec celle d'après.

Un changement non terminé après sa fin prévue apparaît dans les rappels.

## 18. Questions fréquentes

**Le code-barres ne se lit pas.** Imprimez à 100 %, sur des étiquettes
blanches, et nettoyez l'imprimante. Le code QR se lit plus facilement, même un
peu abîmé.

**Mon lecteur USB tape de mauvaises lettres.** Il est réglé sur une autre
langue de clavier que l'ordinateur. Zebron corrige le cas courant (clavier
français). Si cela échoue encore, réglez le lecteur sur le clavier de
l'ordinateur (voir sa notice).

**La caméra ne démarre pas.** Autorisez la caméra pour le site Zebron dans les
réglages du navigateur, ou tapez l'étiquette.

**« Cette étiquette appartient à une autre organisation. »** Vous avez scanné
l'étiquette d'une autre organisation sur Zebron. Rien n'est montré à son sujet.

**Puis-je supprimer un élément ?** Non. Mettez-le hors service, sortez-le du
registre ou déclarez-le perdu : son historique reste. Une erreur se modifie.

**Pourquoi ne vois-je pas qui a un ordinateur ?** Le rôle Personnel ne le voit
pas. Demandez à un gestionnaire.

**J'ai appuyé sur Signaler un problème par erreur.** Ouvrez la demande et
fermez-la.

**La liste de ce qui est touché est vide.** Personne n'a relié ce qui dépend de
l'élément. Ajoutez les relations sur les éléments qui en ont besoin.

**Zebron envoie-t-il le bon de commande au fournisseur ?** Non. Téléchargez le PDF
et envoyez-le vous-même.

**Une règle n'a prévenu personne.** La personne doit être un membre actif qui peut
utiliser cette application. Pour « le responsable », choisissez-le dans **Modifier**
sur l'élément.

**Aucune demande d'achat n'a été préparée pour un produit.** Il lui faut un prix
d'achat et un lien avec le catalogue. Les produits sans prix sont cités dans le motif du
brouillon.

**La page publique montre-t-elle mon adresse ?** Non. Seulement le nom et le logo de
votre page d'entreprise.

**« Ce que ce changement touche n'est plus le même. »** Quelqu'un a ajouté ou terminé un
lien depuis l'envoi. Regardez la nouvelle liste, puis approuvez.

**Une demande n'est pas dans les délais de réponse.** Le Support Zebron y répond, ou elle
était fermée avant l'activation des délais.

**J'ai émis un bon avec un mauvais prix.** Annulez-le si rien n'est arrivé, et
commandez de nouveau depuis la demande.

**Nous arrêtons d'utiliser Équipements et inventaire. Comment récupérer nos données et
les faire supprimer ?** **Administration → Vos données** (appuyez sur la carte pour l’ouvrir). Les propriétaires et
administrateurs appuient sur **Exporter l’inventaire** (un fichier zip
avec tout et les photos). Un propriétaire peut appuyer sur **Supprimer
l’inventaire…** : l'application est désactivée tout de suite et les données sont
supprimées après 30 jours, sauf si un propriétaire annule. Une caisse qui utilise
Zebron POS garde ses produits, prix et stocks.

## 19. Obtenir de l'aide

Les messages finissent par un identifiant, par exemple (ZINV-TAG-002). Donnez-le
au support Zebron avec l'étiquette de l'élément et une capture d'écran :
**Assistance** dans le menu, ou **Demander de l'aide**.

## 20. Documents liés

- ZEB-PLT-UM-001 Manuel de l'administrateur d'organisation (Employés, Contrat et facturation)
- ZEB-POS-UM-001 Manuel de Zebron POS

## Historique des révisions

| Version | Date | Auteur | Modification |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Premier brouillon, pour la phase 1 |
| 0.2 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Papier de caisse 80 mm (Epson TM-T20IV) |
| 0.3 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitres 8 à 10 : stock, transferts et comptages (phase 2, sur zebron.org depuis ZEB-PLT-RN-096) |
| 0.4 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitres 11 et 12 : carte, ce qui est touché, demandes et Signaler un problème (phase 1b, pas encore sur zebron.org) |
| 0.5 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Les éléments publiés avec ZEB-PLT-RN-097 ne sont plus marqués « en cours d'essai ». Approbation du propriétaire nécessaire |
| 0.6 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 13 : demandes, approbations, bons de commande, livraisons et fournisseurs (phase 3, en cours d'essai, pas encore sur zebron.org). Chapitres suivants renumérotés |
| 0.7 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | §2 : limites fixées par l'organisation, `ZINV-ACC-005` (en cours d'essai). Approbation du propriétaire nécessaire |
| 0.8 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Ce que ZEB-PLT-RN-100 a publié n'est plus marqué « en cours d'essai ». Approbation du propriétaire nécessaire |
| 0.9 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Factures du fournisseur (§13) ; chapitres 14 à 16 : rappels, entretien, règles automatiques, valeur comptable, images enregistrées et « Vous avez trouvé cet objet ? » (phase 4). Chapitres suivants renumérotés. Approbation du propriétaire nécessaire |
| 0.10 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 17 : service d'aide (services, délais de réponse, problèmes, changements prévus). Les chapitres suivants avancent d'un numéro. Approbation du propriétaire nécessaire |
| 0.11 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 17 : ce que voit un propriétaire qui travaille seul, et la question avant de commencer un changement en avance. Approbation du propriétaire nécessaire |
| 0.12 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Valeur comptable et objets trouvés : l’explication est derrière ⓘ sur téléphone. Approbation du propriétaire nécessaire |
| 1.0 | 2026-12-24 | Zebron owner | Approuvé ("approve") : première version approuvée, même texte que la 0.12 |
| 1.1 | 2026-12-24 | Équipe plateforme Zebron (rédigé avec Claude) | §2 : le menu en trois groupes, les règles derrière une roue dentée. Approbation du propriétaire nécessaire |
| 1.2 | 2026-12-24 | Équipe plateforme Zebron (rédigé avec Claude) | §2 et demandes d'achat : Mes approbations. Approbation du propriétaire nécessaire |
| 1.3 | 2026-12-24 | Équipe plateforme Zebron (rédigé avec Claude) | Service d’aide : désactiver les délais de réponse vide la liste des retards. Approbation du propriétaire nécessaire |
| 1.3 | 2026-12-24 | Zebron owner | Approuvé 1.1 à 1.3 ("I approve") |
| 1.4 | 2026-12-25 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitres 11 et 12 : images de la carte, de l’avertissement et de Signaler un problème. Approbation du propriétaire nécessaire |
| 1.5 | 2026-12-24 | Équipe plateforme Zebron (rédigé avec Claude) | §8 : noms en français et en anglais, et photo, pour chaque article en stock. Approbation du propriétaire nécessaire |
| 1.6 | 2026-12-25 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 18 : exporter et supprimer les données. Approbation du propriétaire nécessaire |
| 1.7 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | §8 : scanner de nouveau un article, et quantités mal affichées en décembre 2026. Approbation du propriétaire nécessaire |
| 1.7 | 2026-12-26 | Zebron owner | Approuvé 1.7, avec les changements de 1.4 à 1.6 ("approve") |
| 1.8 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | §2 : Voir d’abord un exemple, la démo (staging seulement). Approbation du propriétaire nécessaire |
| 1.9 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | §2 : la démo est sur zebron.org, une fois ouverte par Zebron. Approbation du propriétaire nécessaire |
| 1.10 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | Questions : appuyer sur la carte Vos données pour l’ouvrir. Approbation du propriétaire nécessaire |
