---
id: ZEB-OPS-SOP-007
title: "Tester la caisse et le stock ensemble (une demi-journée)"
application: Zebron POS
type: Standard operating procedure
version: 0.1
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2027-01-02
last_reviewed: 2027-01-02
next_review:
classification: Internal
language: fr
---

# Tester la caisse et le stock ensemble

Vous vendez, vous coupez internet, vous remboursez, vous recevez des marchandises et vous comptez, sur de vrais appareils. Vous suivez **un seul produit**. Après chaque étape, le stock doit être exactement le nombre écrit ici.

Tout se passe dans la **démo** de votre organisation sur zebron.org : une boutique inventée, séparée de toute vraie boutique. Durée : environ une demi-journée, à deux, **le même jour**.

## 1. Ce qu’il vous faut

- [ ] **Appareil A** et **Appareil B** : deux tablettes ou ordinateurs avec Chrome. Ce sont les caisses.
- [ ] **Un téléphone** avec son propre internet. Il montre le stock et devient une caisse à la fin.
- [ ] L’imprimante à reçus avec du papier, et un lecteur de codes-barres si vous en avez un.
- [ ] **Vous** : propriétaire ou administrateur. **Une aide** : un compte avec le rôle **Personnel** dans votre organisation.
- [ ] Cette page sur papier, et un stylo.

## 2. Préparer (30 minutes)

| # | À faire | Vous devez voir | OK |
| --- | --- | --- | --- |
| 1 | Sur zebron.org, dans votre propre organisation : **Administration → Démo**. Cliquez sur **Activer**, ou sur **Recommencer** si elle est déjà active. **Recommencer supprime ce qui a été fait dans la démo** | « Votre démo est activée. » | ☐ |
| 2 | Cochez **Le personnel peut aussi utiliser la démo** | La case reste cochée | ☐ |
| 3 | Sur le téléphone, ouvrez la démo : **Équipements et inventaire → Stock → Spaghetti 500 g** | **Magasin du centre : 80** | ☐ |
| 4 | Sur l’appareil A, ouvrez la démo : **Zebron POS → Ouvrir Zebron POS**. Connectez-vous avec votre compte. Installez la caisse avec le menu de Chrome (**⋮ → Installer**) | Une bande jaune : « Démo : rien ici n’est réel… » | ☐ |
| 5 | Sur l’appareil A : **⋮ → Caisses → Utiliser cet appareil comme caisse**. Choisissez **Une nouvelle caisse…**, nommez-la **T1**, nom de l’appareil **Appareil A**, puis **Approuver cet appareil** | « Cet appareil peut vendre » | ☐ |
| 6 | Faites les étapes 4 et 5 sur l’appareil B, avec les noms **T2** et **Appareil B** | « Cet appareil peut vendre » | ☐ |
| 7 | Sur l’appareil A : **⋮ → Caisses → Activer le contrôle** | « Activé : seuls les appareils approuvés vendent dans ce magasin. » | ☐ |
| 8 | Sur l’appareil B : **Se déconnecter**. Votre aide se connecte | La caisse s’ouvre au nom de votre aide | ☐ |
| 9 | Sur l’appareil B, votre aide ouvre **⋮** | **Pas** de Produits, Journal, Mobile money, Clôturer la journée ni Caisses | ☐ |

> Utilisez les nouvelles caisses T1 et T2, jamais C1. C1 a déjà des ventes inventées d’aujourd’hui, et vos espèces ne seraient pas justes.

## 3. Vendre et suivre le stock (1 h 30)

Le produit est toujours **Spaghetti 500 g**, à **450 FCFA**. Tapez « spag » à la caisse pour le trouver. Lisez le stock sur le téléphone. S’il ne change pas en une minute, rechargez la page.

| # | Où | À faire | Vous devez voir | Stock | OK |
| --- | --- | --- | --- | --- | --- |
| 10 | A | Vendez **3** en **Espèces**. Montant reçu 2000 | Monnaie 650. Le reçu dit DEMO | **77** | ☐ |
| 11 | B | Vendez **2** avec **MTN MoMo**, référence **TEST123** | Total 900. **En ligne · synchronisé** | **75** | ☐ |
| 12 | A et B | **Coupez** internet sur les deux (mode avion). **Personne ne se déconnecte** | **Hors ligne** sur les deux | 75 | ☐ |
| 13 | A | Vendez **4** en espèces | Total 1800. Une vente à synchroniser | 75 | ☐ |
| 14 | B | Vendez **5** en espèces | Total 2250. Une vente à synchroniser | 75 | ☐ |
| 15 | A | **Éteignez et rallumez l’appareil**, toujours sans internet. Ouvrez la caisse | Elle s’ouvre, toujours connectée, une vente à synchroniser | 75 | ☐ |
| 16 | A | Vendez **1** en espèces | Total 450. Deux ventes à synchroniser | 75 | ☐ |
| 17 | A et B | **Remettez** internet. Attendez une minute | **En ligne · synchronisé** sur les deux | **65** | ☐ |
| 18 | A | **⋮ → Journal**, cliquez sur **Actualiser** | T1 a 3 ventes et T2 en a 2, chacune **une seule fois** | 65 | ☐ |
| 19 | A | Dans le journal, trouvez la vente de l’étape 10. **Rembourser…**, **1** pièce, laissez **Peut être revendu**, **Espèces**, une raison, puis validez | Remboursement 450 | **66** | ☐ |
| 20 | A | Encore la même vente : **1** pièce, mais **décochez Peut être revendu** | Remboursement 450. Le stock ne bouge **pas** | **66** | ☐ |
| 21 | Téléphone | **Stock → ⋮ → Réceptionner du stock**, Magasin du centre : **24** Spaghetti | Enregistré | **90** | ☐ |
| 22 | Téléphone | **Stock → ⋮ → Abîmé ou périmé**, Magasin du centre : **2** Spaghetti | Enregistré | **88** | ☐ |

## 4. Compter pendant que la boutique vend (45 minutes)

Ici, nous faisons comme si un paquet avait disparu. Zebron doit trouver exactement un manquant, alors qu’une vente attend encore sur une caisse.

| # | Où | À faire | Vous devez voir | Stock | OK |
| --- | --- | --- | --- | --- | --- |
| 23 | Téléphone | **Comptages → ⋮ → Nouveau comptage** : Magasin du centre, **Une partie du stock**, **Épicerie**. Ouvrez-le | La liste de l’épicerie | 88 | ☐ |
| 24 | B | **Coupez** internet. Vendez **2** en espèces | Total 900. Une vente à synchroniser | 88 | ☐ |
| 25 | Téléphone | **Attendez deux minutes**. Comptez les Spaghetti : tapez **85** et enregistrez. Ne comptez rien d’autre. **Terminer le comptage** | Le comptage est terminé | 88 | ☐ |
| 26 | A | **Attendez deux minutes**. Vendez **1** en espèces | Total 450 | **87** | ☐ |
| 27 | B | **Remettez** internet. Attendez **En ligne · synchronisé** | La vente est envoyée | **85** | ☐ |
| 28 | Téléphone | Dans le comptage : **⋮ → Recalculer** | Spaghetti : **Compté 85, attendu 86** | 85 | ☐ |
| 29 | Téléphone | **Approuver et corriger le stock** | Approuvé | **84** | ☐ |

**Pourquoi 84 ?** 80 au départ, 18 vendus, 1 remis en rayon, 24 reçus, 2 abîmés, 1 manquant : 80 − 18 + 1 + 24 − 2 − 1 = **84**.

## 5. L’argent (30 minutes)

| # | Où | À faire | Vous devez voir | OK |
| --- | --- | --- | --- | --- |
| 30 | A | **⋮ → Mobile money**, aujourd’hui : trouvez **TEST123**, cliquez sur **Vérifié** | 900 FCFA, vérifié | ☐ |
| 31 | A | **⋮ → Clôturer la journée**. **Fonds de caisse** 20000. **Espèces comptées dans le tiroir** **23150** | **Le compte est juste** | ☐ |
| 32 | A | Clôturez et confirmez | Le rapport Z de T1 : 4 ventes, **4050**, remboursements 900 | ☐ |
| 33 | B | Votre aide se déconnecte et vous vous connectez. **⋮ → Clôturer la journée**. Fonds 10000, comptés **12650** | **Espèces manquantes**, 500 | ☐ |
| 34 | B | Écrivez une note, clôturez et confirmez | Le rapport Z de T2 : 3 ventes, **4050** | ☐ |

Espèces de T1 : 20000 + 4050 de ventes en espèces − 900 remboursés = 23150. Espèces de T2 : 10000 + 3150 de ventes en espèces = 13150 ; avec 12650, il manque 500.

## 6. Une caisse qui change d’appareil (30 minutes)

| # | Où | À faire | Vous devez voir | Stock | OK |
| --- | --- | --- | --- | --- | --- |
| 35 | Téléphone | Ouvrez la caisse de démo et connectez-vous avec votre compte | **Cet appareil n’est pas encore une caisse** (ZPOS-DEV-002) | 84 | ☐ |
| 36 | B | **Coupez** internet. Vendez **1** en espèces. Laissez l’appareil allumé | Une vente à synchroniser | 84 | ☐ |
| 37 | Téléphone | Choisissez la caisse **T2**, cochez **Déplacer cette caisse**, nom de l’appareil **Téléphone**, **Approuver cet appareil** | « Cet appareil peut vendre » | 84 | ☐ |
| 38 | B | **Remettez** internet | **Cette caisse est maintenant sur un autre appareil** (ZPOS-DEV-003) | **83** | ☐ |
| 39 | A | **⋮ → Caisses → Ventes tardives à vérifier** : trouvez la vente, **Accepter** | Elle y était **une seule fois**, 450 FCFA | 83 | ☐ |

La vente de l’étape 36 vient après la clôture. Elle n’est pas sur le rapport Z de T2 : c’est normal.

## 7. Imprimante, lecteur et aide (30 minutes)

| # | Où | À faire | Vous devez voir | OK |
| --- | --- | --- | --- | --- |
| 40 | A | Imprimante sur le **réseau** : **⋮ → Paramètres → Cette caisse**, réglez-la (ZEB-POS-UM-001 §15), **Imprimer un reçu de test** | « Reçu de test imprimé. » et un papier lisible | ☐ |
| 41 | A | Ou imprimante par **câble USB** : **Réimprimer le dernier reçu** | La fenêtre d’impression de Chrome s’ouvre, et le papier est lisible | ☐ |
| 42 | A | Enlevez le papier ou éteignez l’imprimante. Vendez 1 **Sel fin 500 g** | La vente est enregistrée même sans papier | ☐ |
| 43 | A | Remettez l’imprimante. **Réimprimer le dernier reçu** | Le reçu du sel | ☐ |
| 44 | A | Scannez un produit qui n’est pas dans la démo | « Code-barres inconnu : … » et un bip | ☐ |
| 45 | A | **⋮ → Signaler un problème → Imprimante**. Écrivez « Test, rien à faire ». Envoyez-le à **votre propre organisation** | Le numéro du ticket | ☐ |

Faites 40 ou 41, selon votre imprimante. Par le réseau, le tiroir-caisse s’ouvre aussi si vous l’avez coché.

## 8. Est-ce bon ?

**Réussi** quand chaque nombre du stock et chaque montant d’espèces était exact, que chaque vente était là une seule fois, et que la caisse s’est ouverte sans internet après le redémarrage. La caisse et le stock peuvent alors aller dans une première boutique pilote, quand les autres points de ZEB-OPS-SOP-006 sont faits.

**Arrêtez, ne touchez plus à rien et prenez l’écran en photo** si :

- un nombre du stock est différent, même de 1 ;
- une vente manque ou apparaît deux fois ;
- une vente est en rouge, refusée par le serveur ;
- la caisse ne s’ouvre pas sans internet.

Ne choisissez pas **Recommencer** dans ce cas : cela supprimerait ce qu’il faut pour trouver la cause.

| Situation | Que faire |
| --- | --- |
| Vous avez tapé une mauvaise quantité | Notez-la, continuez, et ajoutez la même différence à tous les nombres suivants |
| Quelqu’un s’est déconnecté sans internet | Remettez internet et reconnectez-vous. Les ventes sont toujours sur l’appareil |
| La caisse de démo dit qu’il n’y a pas de démo pour vous | Vérifiez l’étape 2, attendez une minute et rechargez |
| Il est presque minuit | Arrêtez et recommencez un autre jour : les espèces se comptent par jour |

## 9. Ce qu’il faut envoyer

- Les numéros des étapes qui n’étaient pas OK, avec ce que vous avez vu, et une photo.
- Les appareils utilisés (marque, Android ou Windows) et comment l’imprimante était branchée.
- « Tout est bon » si tout était OK.

Si tout était OK, choisissez **Recommencer** dans **Administration → Démo** : la démo est propre. Le résultat va dans la liste des vérifications ouvertes (ZEB-OPS-STR-003 : C12 et C40, une partie de C35).

**Ce que ce test ne couvre pas :** l’adresse web de la vraie caisse, une journée entière avec de vrais clients, les produits vendus au kilo, et les transferts entre deux lieux.

## Documents liés

- ZEB-POS-UM-001, manuel du caissier et du gérant
- ZEB-INV-UM-001, manuel Équipements et inventaire
- ZEB-OPS-SOP-006, choisir et démarrer la première boutique pilote
- ZEB-OPS-STR-003, liste des vérifications ouvertes

## Historique des versions

| Version | Date | Auteur | Changement |
| --- | --- | --- | --- |
| 0.1 | 2027-01-02 | Zebron platform team (written with Claude) | Premier projet, demandé par le propriétaire. Nombres calculés d’après les exemples de la démo ; personne n’a encore fait le test |
