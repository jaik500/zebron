---
id: ZEB-POS-UM-001
title: "Zebron POS : Manuel du caissier et du gérant"
application: Zebron POS
type: User manual
version: 1.22
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2026-12-31
created: 2026-12-05
last_reviewed: 2027-01-02
next_review: 2027-06-05
classification: Public
language: fr
---

# Zebron POS : Manuel du caissier et du gérant

## 1. À qui s'adresse ce manuel

- **Caissiers** : les personnes qui ont le rôle **Personnel** et **Peut utiliser la caisse** dans votre
  organisation sur Zebron. Vous vendez, encaissez et imprimez les reçus.
- **Gérants** : les personnes qui ont le rôle **Gestionnaire**,
  **Administrateur** ou **Propriétaire**. Vous préparez aussi le magasin, les
  produits et les caisses, contrôlez le mobile money et clôturez la journée.

Les personnes qui ont le rôle **Membre** ne peuvent pas utiliser la caisse.

La version anglaise de ce manuel est `ZEB-POS-UM-001-user-manual.md`.

## 2. Ce que vous pouvez faire

Caissiers :

- Se connecter et ouvrir la caisse
- Vendre : scanner, rechercher, peser, changer les quantités, retirer des lignes
- Trouver un produit par sa photo, son nom ou son code
- Encaisser en espèces, MTN MoMo, Orange Money ou en paiement partagé
- Imprimer et réimprimer les reçus
- Continuer à vendre sans internet

Gérants, en plus :

- Créer le magasin et remplir ses informations
- Ajouter et importer les produits, avec leurs noms en français et en anglais et leurs photos
- Approuver l’appareil de chaque caisse, la nommer et installer l'imprimante
- Contrôler les paiements mobile money
- Lire le journal
- Comparer les ventes avec les périodes passées (en test)
- Clôturer la journée (comptage des espèces et rapport Z)

## 3. Avant de commencer

- **Un compte Zebron** (courriel et mot de passe) avec le bon rôle dans votre
  organisation. Un propriétaire ou un administrateur attribue les rôles dans
  Zebron : **organisation → Paramètres**.
- **Zebron POS activé** pour votre organisation. Le propriétaire le demande
  dans Zebron (**Contrat et facturation → Applications → Zebron POS →
  Demander**) et Zebron l'approuve.
- **Peut utiliser la caisse**, pour les personnes au rôle Personnel : un
  gérant le coche sur leur ligne dans Zebron (**Administration → Personnel et
  accès**). Gestionnaires, administrateurs et propriétaires l’ont toujours.
- **Un appareil approuvé** : chaque caisse est un appareil approuvé par un
  gérant (chapitre 10).
- **Un ordinateur ou une tablette avec Chrome** à la caisse. Un lecteur de
  codes-barres et une imprimante de reçus Epson TM-T20IV sont recommandés,
  mais pas obligatoires.
- **Internet à chaque connexion d'une personne.** Une fois connecté, un caissier
  peut continuer à vendre sans internet.

> Faites confirmer par un comptable le taux de TVA, les produits exonérés et
> les mentions obligatoires du reçu avant de vendre à vos clients.

## 4. Ouvrir Zebron POS

1. Dans Zebron, ouvrez la page **Zebron POS** de votre organisation et
   cliquez sur **Ouvrir Zebron POS**. Ou allez directement sur
   **https://zebron-pos-app.web.app**.
2. Saisissez votre **courriel et mot de passe Zebron**, puis cliquez sur
   **Se connecter**.
3. Choisissez votre **organisation** (si vous en avez plusieurs), puis votre
   **magasin**.
4. La première fois sur un ordinateur de caisse, ouvrez le menu de Chrome
   (**⋮**) et choisissez **Installer**. Zebron POS s'ouvre alors comme une
   application, en plein écran, et fonctionne hors ligne.

![La page de connexion](/images/guide/pos/sign-in.fr.png)

![Choisir l’organisation et le magasin](/images/guide/pos/choose-store.fr.png)

**Vous devez voir :** la caisse, avec le champ de scan prêt. La barre du haut
montre le magasin, la page, la connexion, la langue, le nom de la caisse,
votre nom, **Se déconnecter** et **⋮**. Sur un téléphone, **Se déconnecter** est
dans le menu **⋮**. Sur un téléphone ou une petite
tablette, le nom de la caisse et votre nom sont sous le nom de la page, et le
magasin est dans le menu **⋮**.

> **Vérifiez le nom avant de vendre.** Chaque vente est enregistrée au nom de la
> personne connectée. Si ce n'est pas le vôtre, déconnectez-vous et
> connectez-vous avec votre compte.

La caisse se souvient de son magasin : la personne suivante n'a qu'à se
connecter.

> **En cas de problème :**
>
> - « Zebron POS n'est pas activé pour cette organisation. » Le propriétaire
>   doit demander Zebron POS dans Zebron (Contrat et facturation).
> - « Votre compte Zebron n'a aucune organisation où utiliser Zebron POS. »
>   Demandez à votre responsable le rôle **Personnel** ou **Gestionnaire**
>   dans Zebron.
> - « Vos rôles Zebron ne sont pas encore sur cette connexion. » Ouvrez Zebron
>   une fois, puis déconnectez-vous de la caisse et reconnectez-vous.
> - Après un changement de caissier, la caisse affiche un ancien prix ou un
>   ancien stock. Fermez la caisse et rouvrez-la une fois : une ancienne version
>   est encore ouverte. La version du 23 décembre 2026 et les suivantes n’en ont
>   pas besoin.
> - « Vous ne pouvez pas utiliser la caisse » (ZPOS-DEV-001). Demandez à un gérant
>   de cocher **Peut utiliser la caisse** pour vous dans Zebron.
> - « Cet appareil n’est pas encore une caisse » (ZPOS-DEV-002). Appelez un gérant,
>   qui se connecte sur cet appareil et l’approuve (chapitre 10).
> - « Cette caisse est maintenant sur un autre appareil » (ZPOS-DEV-003) ou « Cet
>   appareil est bloqué » (ZPOS-DEV-004). Vendez sur l’autre appareil. Laissez
>   celui-ci allumé, avec internet, jusqu’à l’envoi de ses dernières ventes.
> - « La caisse est ouverte dans une autre fenêtre » (ZPOS-DEV-005). Revenez à
>   l’autre fenêtre, ou cliquez sur **Utiliser la caisse ici**.
> - « Aucun magasin. Demandez à un responsable d'ouvrir Zebron POS et d'en
>   créer un. » Un gérant doit d'abord créer le magasin (chapitre 10).

### Les comptes des caissiers

- **Une personne, un compte.** Chaque vente est enregistrée au nom de la personne
  connectée. Ne partagez jamais un mot de passe et ne l'écrivez pas à la caisse.
- Un gérant invite chaque caissier dans Zebron, sur la page d'administration de
  l'organisation, avec le rôle **Personnel** et **Peut utiliser la caisse** coché.
  Le caissier choisit lui-même son mot de passe.
- Le personnel qui ne vend pas, comme le service client, ne reçoit pas **Peut utiliser
  la caisse**. Une nouvelle personne ne l’a pas tant qu’un gérant ne l’a pas coché.
  Décochez-le pour empêcher quelqu’un de vendre sans le retirer.
- **À la fin du service**, cliquez sur **Se déconnecter** (sur un téléphone :
  **⋮**, puis **Se déconnecter**) ; la personne suivante
  se connecte. **Si internet est coupé, ne vous déconnectez pas :** personne ne
  pourrait se reconnecter avant son retour.
- Sur une caisse utilisée par plusieurs personnes, ne laissez pas Chrome
  enregistrer les mots de passe.
- **Quand un caissier part**, un gérant le déconnecte de la caisse et désactive
  son accès dans Zebron le jour même.

> Sur votre vraie caisse, chaque vente est réelle. Entraînez-vous avec un gérant,
> qui rembourse ensuite la vente, ou dans la caisse de démo (ci-dessous).

### S'entraîner dans la caisse de démo

La démo de votre organisation (Zebron, **Administration → Démo**) a sa propre caisse,
avec un magasin inventé, des prix et 30 jours de ventes. Rien n’y est réel, et elle ne
change jamais votre magasin.

1. Dans Zebron, ouvrez l’organisation dont le nom porte **(Démo)**, puis
   **Zebron POS → Ouvrir Zebron POS**.
2. Connectez-vous encore une fois : la caisse de démo a **sa propre adresse web**. Le
   magasin inventé s’ouvre tout seul.
3. Cherchez la bande jaune : **Démo : rien ici n’est réel. Ne vendez pas à des clients
   ici.** La barre du haut est brune. Votre vraie caisse n’a pas de bande.

![Une vente dans la caisse de démo, sous la bande jaune](/images/guide/demo/till-sale.fr.png)

- Les reçus et les rapports portent le mot **DEMO**, sans numéro fiscal.
- Vous pouvez utiliser une tablette de votre vrai magasin. La démo ne lui prend ni nom
  de caisse ni numéro de reçu. Fermez la démo **avant de servir un client**.
- Elle marche sans internet, comme la vraie caisse. Les ventes de la démo n’arrivent
  jamais dans votre magasin, et celles du magasin n’arrivent jamais dans la démo.
- Quand un administrateur choisit **Recommencer** ou **Désactiver**, chaque tablette
  supprime ce qu’elle gardait de la démo dès qu’elle est en ligne, même les ventes de
  démo pas encore envoyées.
- Le personnel peut l’ouvrir seulement si **Le personnel peut aussi utiliser la démo**
  est coché.

> **En cas de problème :**
>
> - « Cette adresse est réservée aux démos. Votre vraie caisse a sa propre adresse
>   (ZPOS-DEM-001). » Utilisez le bouton sous le message.
> - « Il n’y a pas de démo pour vous ici. … (ZPOS-DEM-002). » La démo est désactivée, ou
>   le personnel n’y a pas accès. Demandez à un administrateur.
> - « La démo est en préparation. … (ZPOS-DEM-003). » Attendez une minute, puis rechargez.

### Si votre organisation a limité la caisse

Les propriétaires et administrateurs
peuvent réserver la caisse à certains rôles (Zebron, **Administration → Accès aux applications**). Alors :

- « Les administrateurs de votre organisation ont réservé Zebron POS à d’autres rôles. Demandez à un administrateur si vous en avez besoin. » : votre rôle ne peut pas ouvrir la caisse ici.
- Un gérant peut ne voir que la caisse, sans les produits, le journal, le mobile
  money ni la clôture de la journée.

Les ventes déjà faites sont quand même envoyées.

## 5. Passer d'une page à l'autre

Cliquez sur **⋮** tout à droite de la barre du haut. Les caissiers voient
**Caisse**, **Trouver un article** et **Paramètres**. Les gérants voient aussi **Produits**,
**Journal**, **Performance**, **Mobile money**, **Clôturer la journée** et **Caisses**.
Tout le monde voit **Signaler un problème** (§17).

![La barre du haut et le menu d’un gérant](/images/guide/pos/menu.fr.png)

Sur un téléphone ou une petite tablette, ce menu montre aussi le magasin, le
nom de la caisse et votre nom, et **Changer de magasin**. Sur un téléphone, sa
dernière ligne est **Se déconnecter**.

![Le même menu sur un téléphone, avec Se déconnecter](/images/guide/pos/menu-phone.fr.png)

Pour changer de langue, cliquez sur **EN** ou **FR** dans la barre du haut.
Chaque caisse se souvient de sa langue.

## 6. Vendre

1. **Scannez** le code-barres du produit. Le lecteur tape le code et ajoute le
   produit.
   - Pas de lecteur ? Tapez le **PLU** (code court du produit) et appuyez sur
     **Entrée**.
   - Ou tapez au moins deux lettres du **nom** et choisissez-le dans la liste.
   - Ou touchez un produit sous **Touches rapides**.
2. Scanner à nouveau le même produit ajoute **1** à sa quantité.
3. **Les produits vendus au kg** demandent le **Poids (kg)** : tapez-le et
   cliquez sur **Ajouter**.
4. Pour changer une ligne : **−** et **+** changent la quantité ; touchez la
   quantité pour en taper une autre ; **×** supprime la ligne.
5. Vérifiez le **Total**. Au-dessus, vous voyez les articles exonérés, les
   articles taxables et la TVA incluse.

![Une vente de quatre produits, sur un téléphone](/images/guide/pos/sale.fr.png)

![Un produit vendu au kg demande son poids](/images/guide/pos/weight.fr.png)

**Vous devez voir :** chaque ligne avec sa quantité, son total et une lettre de
taxe : **T** (TVA incluse) ou **E** (produit de première nécessité exonéré). Un écran
large montre aussi le prix unitaire.

> **En cas de problème :** « Code-barres inconnu : … » avec un bip veut dire
> que le produit n'est pas dans les produits du magasin. Cherchez-le par son
> nom, ou demandez à un gérant de l'ajouter.

**Les photos.** Quand le magasin a ajouté des photos, la caisse les montre à côté
des produits dans la liste de recherche, sur les touches rapides et à côté du
dernier scan. Comparez la photo avec ce que tient le client. Un produit sans photo
se vend de la même façon, et une vente n'attend jamais une photo.

![On tape « sa » : les produits trouvés, avec leurs photos](/images/guide/pos/search.fr.png)

**Les noms.** La caisse montre le nom de chaque produit dans sa langue (**EN** ou
**FR**), ou son seul nom s'il n'en a qu'un. Vous pouvez chercher avec l'un ou
l'autre nom, avec ou sans accents.

**Vous ne connaissez pas le produit ?** Ouvrez **⋮ → Trouver un article** : tous les
produits du magasin, avec leur photo et leur prix. Tapez une partie du nom ou un
code, ou scannez-le. Touchez un produit pour le voir en grand, avec son prix, son
code-barres et son PLU. **Retour à la caisse** ramène à votre vente, qui est gardée.

![Trouver un article : tous les produits du magasin, avec leur photo et leur prix](/images/guide/pos/find-item.fr.png)

Pour arrêter une vente, cliquez sur **Annuler la vente** et confirmez. Les
ventes annulées et les lignes retirées sont notées dans le **Journal** du
gérant.

### Une commande de votre page en ligne (en test)

Certaines boutiques reçoivent des commandes sur leur page dans Zebron. La caisse ne les
montre pas encore. Quand le gérant remet une commande, **vendez-la à la caisse comme une
autre vente** : les mêmes produits, et le paiement que fait le client. Ajoutez le prix de
la livraison seulement si votre gérant vous dit comment. Sans cette vente, le stock et
l'argent du jour sont faux. La réponse aux commandes est dans ZEB-PLT-UM-001 §5.

## 7. Encaisser

Cliquez sur **Espèces**, **MTN MoMo**, **Orange Money** ou
**Paiement partagé**.

![Le total et les boutons de paiement](/images/guide/pos/pay-buttons.fr.png)

**Espèces**

1. Tapez le **Montant reçu**, ou touchez un bouton de billet.
2. La **Monnaie à rendre** s'affiche.
3. Cliquez sur **Terminer la vente**, puis rendez la monnaie.

![6 550 F à payer, 10 000 F reçus : 3 450 F à rendre](/images/guide/pos/cash.fr.png)

**MTN MoMo ou Orange Money**

1. Le client paie depuis son téléphone.
2. Tapez la **Référence de la transaction (du SMS)** que le client reçoit.
3. Cliquez sur **Terminer la vente**.

![Un paiement mobile money, avec la référence du SMS](/images/guide/pos/mobile-money.fr.png)

**Paiement partagé** (une partie en espèces, une partie en mobile money)

1. Choisissez le premier moyen, tapez son **Montant** (et la référence pour le
   mobile money), puis cliquez sur **Ajouter le paiement**.
2. Recommencez jusqu'à ce qu'il ne reste rien à payer. La vente se termine
   alors toute seule.

![3 000 F déjà payés en espèces, le reste avec Orange Money](/images/guide/pos/split.fr.png)

**Vous devez voir :** « Vente terminée. Monnaie : … » (ou « Vente terminée. »).
Le reçu s'imprime et, pour les espèces, le tiroir s'ouvre.

> **En cas de problème :**
>
> - « Insuffisant : il reste … à payer. » Le montant reçu est inférieur au
>   total.
> - « Saisissez la référence de la transaction. » Le mobile money demande la
>   référence du SMS.

> Le mobile money est **enregistré** à la caisse, pas confirmé par MTN ou
> Orange. Ne terminez la vente qu'une fois que le client montre le SMS de
> confirmation. Un gérant contrôle chaque paiement avec le relevé de
> l'opérateur (chapitre 12).

## 8. Les reçus

Chaque reçu a un numéro comme **DLA001-C1-000042** : le code du magasin, le
nom de la caisse et le compteur propre à la caisse. Quand une caisse a changé
d’appareil, des lettres suivent son nom (**DLA001-C1B-000001**) : aucun numéro ne sert
deux fois. Les reçus
imprimés sur l'imprimante Epson portent aussi un code-barres de ce numéro.

![Un reçu, avec son numéro, le nom du caissier, le total et la monnaie](/images/guide/pos/receipt.fr.png)

Les noms des produits sont dans la langue des reçus du magasin (**Paramètres**), ou
le seul nom du produit. Une vente passée garde le nom sous lequel elle a été faite.

- **Réimprimer le dernier reçu** imprime à nouveau la dernière vente. Les
  réimpressions sont notées dans le journal.
- Si l'imprimante Epson n'est pas installée, la fenêtre d'impression du
  navigateur s'ouvre à la place.

> **En cas de problème :** « Échec de l'impression : … ». Vérifiez que
> l'imprimante est allumée, a du papier et est branchée, puis cliquez sur
> **Réimprimer le dernier reçu**. La vente est enregistrée même si le reçu ne
> s'est pas imprimé.

## 9. Travailler sans internet

Vous pouvez continuer à vendre quand internet s'arrête. La barre du haut
affiche :

| Barre du haut | Signification |
| --- | --- |
| **En ligne · synchronisé** | Toutes les ventes sont sur le serveur |
| **En ligne · synchronisation de …** | Les ventes partent |
| **Hors ligne · … ventes à synchroniser** | Pas d'internet ; les ventes sont gardées sur cette caisse |

Sur un téléphone, les mots sont plus courts : **En ligne**, **En ligne · 2** (deux
ventes en cours d'envoi), **Hors ligne · 2** (deux ventes gardées sur cette
caisse), ou le nombre de ventes refusées.

Chaque vente est d'abord enregistrée sur la caisse elle-même, puis envoyée
automatiquement au retour d'internet, même après la fermeture du navigateur
ou le redémarrage de l'ordinateur. Une vente n'est jamais comptée deux fois.

**Après 3 jours** avec des ventes non envoyées, une ligne jaune vous demande de
connecter la caisse à internet. Vous pouvez continuer à vendre.

Avec internet, la caisse envoie elle-même les ventes en attente. Si Zebron ne répond pas
juste après un redémarrage, elle réessaie après 10 secondes, puis moins souvent.

Cliquez sur le compteur dans la barre du haut pour ouvrir
**Ventes non envoyées** :

- **Vérifier et envoyer** renvoie toute vente que le serveur n'a pas.
- **Exporter** enregistre un fichier des ventes non envoyées. Gardez-le en
  dernier recours.

![Deux ventes faites sans internet, en attente d’envoi](/images/guide/pos/unsent-sales.fr.png)

> **En cas de problème :** une vente en rouge, « Refusée par le serveur : … ».
> Demandez au gérant de se connecter sur cette caisse et de cliquer sur
> **Vérifier et envoyer**. Si cela échoue encore, cliquez sur **Exporter**,
> gardez le fichier et contactez l'assistance Zebron. N'effacez pas les
> données du navigateur sur une caisse qui a des ventes non envoyées.

**Les photos sans internet :** chaque caisse télécharge une photo une seule fois et
la garde. Les photos déjà sur la caisse s'affichent toujours ; une nouvelle apparaît
au retour d'internet.

## 10. Préparer le magasin (gérants)

**Créer le magasin** (une fois)

1. Connectez-vous, choisissez l'organisation, tapez le
   **Nom du nouveau magasin** et cliquez sur **Créer le magasin**.

**Informations du magasin** : **⋮ → Paramètres**

1. Remplissez le **Nom du magasin**, le **Code du magasin** (début de chaque
   numéro de reçu, par exemple `DLA001`), l'**Adresse**, le **Téléphone**, le
   **NIU (numéro d'identifiant unique)**, le **RCCM**, le
   **Taux de TVA (%)**, le **Pied de reçu** et la **Langue du reçu**.
2. Cliquez sur **Enregistrer**.

![Les premières informations du magasin. Le pied de reçu, le taux de TVA et la langue du reçu sont plus bas](/images/guide/pos/store-settings.fr.png)

**Chaque caisse** : approuvez son appareil, sur l’appareil lui-même, avec
internet

1. Connectez-vous comme gérant. La page **Utiliser cet appareil comme caisse**
   s’ouvre ; sinon, **⋮ → Caisses → Utiliser cet appareil comme caisse**.
2. Choisissez la **Caisse**, ou **Une nouvelle caisse…** et donnez-lui un nom court
   comme `C2`. Ce nom fait partie de chaque numéro de reçu.
3. Tapez le **Nom de cet appareil**, par exemple « Comptoir principal ».
4. Cliquez sur **Approuver cet appareil**, puis déconnectez-vous. Les caissiers se
   connectent comme d’habitude.

Une caisse est un seul appareil, et un seul navigateur sur cet appareil. Un téléphone
ou un autre ordinateur ne peut pas ouvrir la caisse, même avec le mot de passe d’un
caissier.

**Remplacer une caisse en panne**

1. Sur le nouvel appareil, connectez-vous comme gérant et choisissez la même
   **Caisse**.
2. Cochez **Déplacer cette caisse**, nommez l’appareil et cliquez sur **Approuver cet
   appareil**. Vendez.
3. Les reçus continuent avec de nouvelles lettres (`C1`, puis `C1B`) et repartent
   à 1. Prévenez votre comptable.
4. Si l’ancien appareil marche encore, laissez-le allumé avec internet jusqu’à l’envoi
   de ses dernières ventes. Elles arrivent une seule fois, à vérifier.

![La caisse C1 est sur un autre appareil : cochez Déplacer cette caisse, puis approuvez](/images/guide/pos/till-move.fr.png)

L’ancien appareil dit alors « Cette caisse est maintenant sur un autre appareil » et ne
vend plus :

![La caisse remplacée ne vend plus](/images/guide/pos/till-replaced.fr.png)

**⋮ → Caisses** montre chaque caisse avec son appareil, qui l’a approuvé, son dernier
contact et ce qu’il lui restait à envoyer.

- **Bloquer** arrête un appareil, par exemple perdu. Sans internet, il ne le sait pas
  encore ; il s’arrête dès qu’il est en ligne.
- **Ventes tardives à vérifier** : ventes envoyées en retard par un appareil arrêté, ou
  par quelqu’un qui ne peut plus vendre. Elles comptent déjà. Comparez chacune au reçu
  ou à l’argent, ajoutez une note si besoin et cliquez sur **Accepter**.
- **Contrôle des appareils** : dans un magasin qui avait déjà des caisses, il est
  désactivé au départ, et toutes continuent de vendre. Approuvez l’appareil de chaque
  caisse ; puis un administrateur ou le propriétaire clique sur **Activer le
  contrôle**. Si une caisse est bloquée et qu’aucun gérant ne peut venir, ils peuvent
  le désactiver.

![Deux ventes d’une caisse remplacée, à vérifier par le gérant](/images/guide/pos/late-sales.fr.png)

> **N’effacez pas les données du navigateur d’une caisse** et n’utilisez pas de fenêtre
> privée : Zebron voit alors un nouvel appareil, à approuver de nouveau, et les ventes
> non envoyées sont perdues.

## 11. Les produits (gérants)

Un nouveau magasin n'a aucun produit : ajoutez-les avant la première vente.
Ouvrez **⋮ → Produits**.

**Un produit**

1. Cliquez sur **Nouveau produit**.
2. Remplissez le **Code-barres** et/ou le **PLU**, le **Nom en français** et/ou le
   **Nom en anglais**, et le **Prix (FCFA, TVA incl.)**. Un seul nom suffit.
3. Choisissez **TVA …% (taxable)** ou **Exonéré (première nécessité)**.
4. Choisissez **Vendu à** : **l'unité** ou **au kg**.
5. Remplissez **Stock actuel** et **Stock bas à**. Cochez
   **Afficher sur les touches rapides** pour les produits vendus sans
   code-barres, comme le pain.
6. Ajoutez une **Photo (facultatif)** : voir plus bas.
7. Cliquez sur **Enregistrer**.

![Le haut du formulaire d’un nouveau produit](/images/guide/pos/new-product.fr.png)

**Beaucoup de produits** : cliquez sur **Importer un CSV** et choisissez un
fichier avec les colonnes
`barcode,plu,name,price,taxable,unit,stock,lowStock,quickKey`. Utilisez des
virgules ou des points-virgules ; `taxable` vaut yes ou no ; `unit` vaut unit
ou kg. Importer à nouveau met à jour les produits qui ont le même code-barres
(ou PLU).
Pour la deuxième langue, ajoutez une colonne `nameEn` (`name` est alors le nom
français) ou `nameFr` (`name` est alors le nom anglais). Les fichiers sans cette
colonne marchent comme avant et n'effacent pas l'autre langue.

**Les noms en deux langues.** Un produit que vous aviez déjà a un seul nom, sans
langue. Il se vend comme avant. Pour ajouter l'autre langue, ouvrez le produit : son
nom est proposé dans la langue des reçus du magasin ; déplacez-le si besoin,
remplissez l'autre case et cliquez sur **Enregistrer**. Zebron ne traduit pas les
noms tout seul.

**Les photos** (demandent une connexion) : ouvrez le produit, puis **Prendre une
photo** (téléphones et tablettes) ou **Choisir une image**, et **Enregistrer**.
**Retirer** l'enlève. Utilisez vos propres photos de vos articles, sur un fond uni,
pas des images copiées sur internet. Zebron réduit la photo, donc chaque caisse
télécharge très peu. Seuls les gérants peuvent changer les photos ; les autres
organisations ne voient pas les vôtres.

Chaque vente baisse le stock. Les produits au niveau de stock bas ou en
dessous affichent **Bas**.

**Corriger le stock** (demande une
connexion) : ouvrez le produit, cliquez sur **Ajuster le stock** et choisissez
la raison : marchandise reçue, retrouvé, perdu ou volé, utilisé par nous, ou le
nombre était faux. Chaque correction est enregistrée avec votre nom. Si votre
organisation utilise Équipements et inventaire, les noms, la photo, le code-barres et
l'unité d'un produit lié se modifient là-bas (**Équipements et inventaire →
Stock**), une fois pour tous vos magasins ; le prix reste ici.

![Ajuster le stock : 20 sacs de riz reçus](/images/guide/pos/adjust-stock.fr.png)

> **En cas de problème :** « Un autre produit utilise déjà ce code-barres. »
> Cherchez le produit existant et modifiez-le.

## 12. Contrôler le mobile money (gérants)

Ouvrez **⋮ → Mobile money**, choisissez le **Jour** et comparez chaque
paiement avec votre relevé MTN MoMo ou Orange Money. Marquez chacun
**Vérifié** ou **Contesté**. Suivez tout paiement contesté avec le caissier et
l'opérateur. **Actualiser**, dans l’en-tête vert, relit les paiements. Sur un
téléphone, chaque paiement est un petit bloc avec son montant, sa référence et son
statut.

![Deux paiements mobile money encore à vérifier](/images/guide/pos/mobile-money-check.fr.png)

## 13. Le journal (gérants)

**⋮ → Journal** montre les ventes et les événements de caisse de la journée :
**Ventes**, **Remboursements**, **Ventes annulées**, **Retiré des ventes** et
**Réimpressions**,
**Par caissier** et minute par minute. **Actualiser** et **Exporter** sont dans
l’en-tête vert. Dans la ligne en dessous, choisissez le jour, filtrez par caisse ou par caissier, ou
cochez **Seulement annulations, retraits et réimpressions**. Les ventes faites
hors ligne apparaissent une fois envoyées par la caisse. **Tardive, à vérifier** marque
une vente à accepter dans **⋮ → Caisses**.

Le jour et les heures sont ceux du magasin, même si vous regardez depuis un
autre pays. C’est pareil dans **Mobile money** et **Clôturer la journée**.

![Le journal : les choix et les chiffres de la journée](/images/guide/pos/journal-day.fr.png)

![La journée minute par minute : une ligne retirée, puis les ventes](/images/guide/pos/journal-list.fr.png)

**Rembourser de la marchandise** (demande une
connexion)

1. Trouvez la vente et cliquez sur **Rembourser…**.
2. Entrez la quantité rapportée pour chaque produit. Décochez **Peut être
   revendu** pour la marchandise abîmée : elle ne retourne pas dans le stock.
3. Choisissez comment rendre l'argent : **Espèces**, **MTN MoMo** ou **Orange
   Money** avec la référence de la transaction. Zebron n'envoie pas l'argent.
4. Écrivez pourquoi la marchandise est rapportée et cliquez sur
   **Rembourser**. Un reçu s'imprime.

![Un des deux produits est rapporté et remboursé en espèces](/images/guide/pos/refund.fr.png)

Faites le remboursement sur une caisse, pas sur un autre appareil : l’argent sort du
tiroir de cette caisse.

La vente elle-même ne change pas, et la même marchandise ne peut pas être
remboursée deux fois. Les remboursements en espèces baissent les espèces
attendues à la clôture et figurent sur le rapport Z.

> **En cas de problème :** « Cette vente n’est pas encore arrivée au serveur. »
> Remettez en ligne la caisse qui l'a faite, puis réessayez.

### 13.1 Performance des ventes (gérants)

**⋮ → Performance** compare les ventes de tous vos magasins avec la période
juste avant et avec les mêmes dates l’an dernier. Elle demande une connexion.

1. Choisissez la **Période**, de **Aujourd’hui** à **Cette année**, ou **Dates
   au choix…** (366 jours au plus).
2. Choisissez un **Magasin**, une **Caisse** ou un **Caissier** si vous n’en
   voulez qu’un.
3. Lisez les dates en haut, puis les chiffres. ▲ : plus qu’avant ; ▼ : moins.

![Les choix, les dates comparées et le total des ventes](/images/guide/pos/performance-top.fr.png)

**Total des ventes** est avant remboursements, comme sur le rapport Z. **Espèces
manquantes** et **En trop** viennent des clôtures, et **Journées non clôturées**
compte les jours avec des ventes et sans clôture. Sous le graphique : comment les
clients ont payé, chaque magasin, caisse ou caissier (**Comparer par**), et
chaque jour. **Exporter** enregistre les chiffres dans un fichier pour Excel ; le
journal d’audit le note.

![Le graphique des jours, comment les clients ont payé, et Comparer par](/images/guide/pos/performance-chart.fr.png)

Quand la période comprend aujourd’hui, les deux côtés s’arrêtent à la dernière
heure pleine. La première fois, Zebron additionne les anciennes ventes, ce qui
prend quelques minutes.

Ce sont des chiffres de vente, pas une comptabilité.

> **« pas de comparaison : aucun chiffre avant le … »** Le magasin, la caisse ou
> le caissier ne vendait pas encore à toutes ces dates. **Un jour passé a
> changé ?** Une caisse hors ligne a envoyé ses ventes plus tard ; le rapport Z
> reste comme il était.

## 14. Clôturer la journée (gérants)

Clôturez **chaque caisse**, sur cette caisse, en fin de journée.

1. Ouvrez **⋮ → Clôturer la journée**. Vérifiez les chiffres de la journée.
2. Tapez le **Fonds de caisse** (les espèces mises dans le tiroir le matin ;
   0 s'il n'y en a pas).
3. Comptez le tiroir et tapez les **Espèces comptées dans le tiroir**.
4. La page affiche **Le compte est juste**, **Espèces manquantes** (rouge) ou
   **Espèces en trop** (orange), avec le montant.
5. Ajoutez une **Note** s'il y a une explication, puis cliquez sur
   **Clôturer la journée** et confirmez.
6. Le **rapport Z** s'imprime. Signez-le et gardez-le.
   **Imprimer le rapport Z** le réimprime plus tard.

![Les chiffres de la journée, pour cette caisse](/images/guide/pos/close-figures.fr.png)

![Compter les espèces : il manque 500 F, avec une note](/images/guide/pos/close-count.fr.png)

> **Une clôture ne peut jamais être modifiée ni supprimée.** Comptez d'abord
> avec soin.

Pour clôturer un jour oublié, choisissez cette date dans **Jour**.

## 15. L'imprimante de reçus (gérants)

1. Branchez l'Epson TM-T20IV au routeur du magasin avec un câble réseau et
   donnez-lui une adresse IP fixe (demandez à votre technicien).
2. Branchez le tiroir-caisse sur le port tiroir de l'imprimante.
3. Sur la caisse : **⋮ → Paramètres → Cette caisse**. Cochez
   **Imprimer avec l'imprimante Epson par le réseau**, tapez
   l'**Adresse IP de l'imprimante Epson**, laissez
   **Utiliser HTTPS (port 8043)** coché, et cochez
   **Ouvrir le tiroir-caisse pour les ventes en espèces**.
4. Dans Chrome, ouvrez une fois `https://<adresse IP de l'imprimante>` et
   acceptez le certificat de l'imprimante.
5. Cliquez sur **Imprimer un reçu de test**.

![Les réglages de cette caisse, avec l’imprimante de reçus](/images/guide/pos/printer.fr.png)

**Vous devez voir :** « Reçu de test imprimé. »

## 16. Questions fréquentes

**Le lecteur tape ailleurs.**
Cliquez une fois sur l'écran de la caisse : le champ de scan reprend les
touches. Le lecteur doit être en mode clavier, avec Entrée après chaque scan.

**Internet est coupé. Puis-je encore vendre ?**
Oui. Continuez à vendre ; les ventes partent au retour d'internet.

**Un client veut une copie du reçu.**
Si c'était la dernière vente, cliquez sur **Réimprimer le dernier reçu**.

**J'ai changé le rôle de quelqu'un dans Zebron, mais la caisse montre
l'ancien.**
La caisse le reçoit la prochaine fois qu'elle est en ligne, dans l'heure. Se
déconnecter et se reconnecter l'applique tout de suite.

**Deux caisses peuvent-elles avoir le même nom ?**
Non. Chaque caisse a son propre nom et son propre appareil.

**Un caissier peut-il vendre sur son téléphone ?**
Non, sauf si un gérant approuve ce téléphone comme caisse.

**L’appareil dit qu’il n’est pas une caisse, mais il l’était hier.**
Les données de son navigateur ont été effacées, ou c’est un autre navigateur ou une
fenêtre privée. Utilisez le navigateur habituel, ou demandez à un gérant d’approuver
l’appareil de nouveau.

**Un produit n'a pas de photo sur une caisse.**
Cette caisse ne l'a pas encore téléchargée. Laissez-la en ligne quelques minutes. Si
les autres caisses ne la montrent pas non plus, aucune photo n'a été ajoutée :
demandez à un gérant.

**Le produit est enregistré, mais pas sa photo. (ZINV-STK-016 ou ZINV-STK-017)**
Le produit est bien enregistré. ZINV-STK-016 : choisissez une autre image JPEG, PNG
ou WebP. ZINV-STK-017 : la photo vient du catalogue ; changez-la dans **Équipements
et inventaire → Stock**.

**La caisse est en français, mais un produit a un nom anglais.**
Le produit n'a pas encore de nom français. Un gérant l'ajoute sur le produit.

## 17. Obtenir de l'aide

### Signaler un problème depuis la caisse

La vente en cours reste telle quelle.

1. Cliquez sur **⋮ → Signaler un problème** (aussi sur la page **Ventes non
   envoyées**).
2. Choisissez ce qui ne va pas : **Imprimante**, **Lecteur**, **Paiement**,
   **Produit ou prix**, **La caisse** ou **Autre chose**.
3. **Pouvez-vous encore vendre ?** Choisissez **Oui** ou **Non**.
4. Ajoutez une phrase si c'est utile. Jamais le nom ou le numéro d'un client, ni
   des détails de paiement.
5. Lisez **Ce qui sera envoyé** et cliquez sur **Envoyer**. La caisse affiche le
   numéro du ticket.

![Le formulaire : deux choix, et tout ce qui sera envoyé](/images/guide/pos/report-form.fr.png)

Les gérants de votre organisation le reçoivent par courriel et dans
**Administration → Demandes d’assistance**. Si vous ne pouvez plus vendre,
**appelez aussi votre gérant**. Un gérant peut aussi l'envoyer à **Zebron
Support**.

Sans internet, le signalement attend sur la caisse et part tout seul, après les
ventes. **Ventes non envoyées** le montre sous **Signalements non envoyés** ; un
collègue peut cliquer sur **Envoyer maintenant**.

![Un signalement qui attend sur la caisse](/images/guide/pos/report-waiting.fr.png)

### Autres moyens

1. Demandez à votre gérant.
2. Lisez les articles d'aide dans Zebron (**Centre de connaissances** :
   « Zebron POS », « Zebron POS : clôturer la journée »).
3. Contactez l'assistance Zebron : **Aide et assistance** sur zebron.org
   (zebron.org/support). Envoyez une capture d'écran, le message et son code
   d'erreur s'il en a un, le nom de la caisse et l'heure.

## 18. Documents liés

- ZEB-POS-SOP-001 Ouvrir un magasin pour la journée (prévu)
- ZEB-POS-ERR-001 Catalogue des erreurs (interne, pour l’assistance)

## Historique des révisions

| Version | Date | Auteur | Modification |
| --- | --- | --- | --- |
| 0.1 | 2026-12-05 | Équipe plateforme Zebron (rédigé avec Claude) | Premier brouillon, à partir de l'application (textes anglais et français) et des articles du Centre de connaissances |
| 1.0 | 2026-12-05 | Propriétaire de Zebron | Approuvé (« Yes, approve them ») ; version 1.0 |
| 1.1 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Remboursements et **Ajuster le stock** (publiés avec ZEB-PLT-RN-096). Approbation du propriétaire nécessaire |
| 1.2 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Ancien prix ou stock après un changement de caissier : recharger la page. Approbation du propriétaire nécessaire |
| 1.3 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | §4 : comptes des caissiers (un par personne, fin de service, départ). Corrigé : chaque connexion demande internet, pas seulement la première. Approbation du propriétaire nécessaire |
| 1.4 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | §4 : ce que chacun voit quand l'organisation a limité la caisse à certains rôles (en cours d'essai). Approbation du propriétaire nécessaire |
| 1.5 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Ce que ZEB-PLT-RN-100 a publié n'est plus marqué « en cours d'essai ». Approbation du propriétaire nécessaire |
| 1.5 | 2026-12-24 | Zebron owner | Approuvé 1.1 à 1.5 ("Approve both") |
| 1.6 | 2026-12-24 | Équipe plateforme Zebron (rédigé avec Claude) | Images des étapes principales. Corrigé : un paiement partagé se termine tout seul quand il ne reste rien à payer ; les montants exonérés et taxables sont au-dessus du total ; seuls les reçus Epson ont un code-barres ; le champ s'appelle **Stock actuel** ; le journal montre aussi les remboursements ; sur un téléphone, **Se déconnecter** est dans le menu ⋮. Approbation du propriétaire nécessaire |
| 1.7 | 2026-12-24 | Équipe plateforme Zebron (rédigé avec Claude) | §2, §5, §6, §8, §9, §11, §16 : photos des produits, **Trouver un article**, noms en français et en anglais. Approbation du propriétaire nécessaire |
| 1.8 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | §4, §5, §9 : sur téléphone et petite tablette, la personne connectée, le magasin et **Changer de magasin** sont visibles ; mots courts pour la connexion sur téléphone ; nouvelles images sur téléphone. Approbation du propriétaire nécessaire |
| 1.9 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Nouvelles images des formulaires du produit et **Ajuster le stock** (compacts ; le titre et les boutons restent en place). Ancien prix après un changement de caissier : seulement sur une caisse restée ouverte depuis avant le 23 décembre. Approbation du propriétaire nécessaire |
| 1.10 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | §13 : le journal a un en-tête vert avec ses boutons, et le jour et les filtres dans une ligne en dessous ; nouvelle image. Accord du propriétaire nécessaire |
| 1.11 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | §13.1 : **Performance**, les ventes dans le temps, avec des images ; le menu la cite. Accord du propriétaire nécessaire |
| 1.11 | 2026-12-26 | Zebron owner | Approuvé 1.11 ("i approve") |
| 1.11 | 2026-12-26 | Zebron owner | Approuvé 1.6 à 1.10 ("Approve them all") |
| 1.12 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | §13 : le journal montre le jour et les heures du magasin, où que soit le gérant. Accord du propriétaire nécessaire |
| 1.13 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | §12 à 14 : le mobile money et la clôture suivent le jour et les heures du magasin ; l’en-tête vert sur Produits, Trouver un article, Mobile money et Clôturer la journée ; nouvelles images. Accord du propriétaire nécessaire |
| 1.13 | 2026-12-26 | Zebron owner | Approuvé 1.12 à 1.13 ("Approve both") |
| 1.14 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Paramètres : nouvelles images avec les en-têtes colorés de Magasin et Cette caisse. Approbation du propriétaire nécessaire |
| 1.14 | 2026-12-26 | Zebron owner | Approuvé 1.14 ("Approve it") |
| 1.15 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | §1, §3 à §5, §8 à §10, §13, §16 : appareils approuvés, **Peut utiliser la caisse**, remplacer une caisse, ventes tardives, rappel après 3 jours (en test). Approbation du propriétaire nécessaire |
| 1.16 | 2026-12-28 | Équipe plateforme Zebron (rédigé avec Claude) | §9 : les ventes en attente sont renvoyées automatiquement ; §10 : images du déplacement d’une caisse, d’une caisse remplacée et des ventes tardives (en test). Approbation du propriétaire nécessaire |
| 1.17 | 2026-12-28 | Équipe plateforme Zebron (rédigé avec Claude) | Les caisses approuvées et **Peut utiliser la caisse** sont sur zebron.org. Approbation du propriétaire nécessaire |
| 1.17 | 2026-12-31 | Propriétaire de Zebron | Approuvé de 1.15 à 1.17 (« approve the updated manual and staff training ») |
| 1.18 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | §5 et §17 : **Signaler un problème** depuis la caisse (en test). Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.19 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | §17 : **Signaler un problème** depuis la caisse est publié (ZEB-PLT-RN-161). Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.20 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | §4 : s’entraîner dans la caisse de démo (en test). Approbation du propriétaire nécessaire |
| 1.21 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | §4 : la caisse de démo est sur zebron.org. Approbation du propriétaire nécessaire |
| 1.22 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | §6 : vendre une commande en ligne (staging seulement). Approbation du propriétaire nécessaire |
