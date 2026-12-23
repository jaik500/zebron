---
id: ZEB-INV-UM-001
title: "Zebron Équipements et inventaire : Manuel d'utilisation"
application: Zebron Assets & Inventory
type: User manual
version: 0.2
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-23
last_reviewed:
next_review:
classification: Public
language: fr
---

# Zebron Équipements et inventaire : Manuel d'utilisation

## 1. À qui s'adresse ce manuel

Aux personnes d'une organisation qui utilise Zebron Équipements et inventaire
(Assets & Inventory) :

| Rôle | Ce que vous pouvez faire |
| --- | --- |
| **Membre** | Voir les équipements qu'on vous a remis (**Mes équipements**) et confirmer leur réception |
| **Personnel** | Aussi : scanner les étiquettes, voir le registre (sans savoir qui a quoi), déplacer et relier des éléments |
| **Gestionnaire** | Aussi : ajouter, modifier et importer des éléments, imprimer les étiquettes, assigner, reprendre, envoyer en réparation, voir qui a quoi |
| **Administrateur, Propriétaire** | Aussi : configurer l'application et ses **Règles**, mettre hors service, sortir du registre ou déclarer perdu |

La version anglaise est `ZEB-INV-UM-001-user-manual.md`.

> Le comptage des stocks, les bons de commande, la carte des dépendances et les
> rappels automatiques ne font pas encore partie de l'application.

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

Il faut une connexion internet.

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

## 8. Questions fréquentes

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

## 9. Obtenir de l'aide

Les messages finissent par un identifiant, par exemple (ZINV-TAG-002). Donnez-le
au support Zebron avec l'étiquette de l'élément et une capture d'écran :
**Assistance** dans le menu, ou **Demander de l'aide**.

## 10. Documents liés

- ZEB-PLT-UM-001 Manuel de l'administrateur d'organisation (Employés, Contrat et facturation)
- ZEB-POS-UM-001 Manuel de Zebron POS

## Historique des révisions

| Version | Date | Auteur | Modification |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Premier brouillon, pour la phase 1 |
| 0.2 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Papier de caisse 80 mm (Epson TM-T20IV) |
