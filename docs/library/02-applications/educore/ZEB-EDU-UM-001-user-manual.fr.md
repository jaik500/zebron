---
id: ZEB-EDU-UM-001
title: "Zebron EduCore : Manuel d’utilisation"
application: Zebron EduCore
type: User manual
version: 0.2
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-26
last_reviewed:
next_review:
classification: Internal
language: fr
---

# Zebron EduCore : Manuel d’utilisation

> **Staging seulement, avec des élèves inventés.** EduCore n’est pas sur
> zebron.org et n’est proposé à aucune école. Ce manuel deviendra public quand
> le propriétaire le décidera.

## 1. À qui s’adresse ce manuel

Aux personnes qui gèrent une école dans Zebron EduCore. Anglais : `ZEB-EDU-UM-001-user-manual.md`.

| Rôle | Ce que vous pouvez faire | À lire |
| --- | --- | --- |
| **Propriétaire de l’école** | Tout, et donner tous les rôles | Tout |
| **Chef d’établissement** | Paramètres, classes, élèves ; donner les rôles secrétaire et enseignant | Chapitres 2 à 7 |
| **Secrétaire** | Ajouter, importer, changer de classe et modifier les élèves | Chapitres 5 et 6 |
| **Intendant** | Voir les élèves et les contacts de leurs parents (les frais viendront plus tard) | Chapitre 5 |
| **Enseignant** | Voir les élèves de vos propres classes | Chapitre 5 |

Un rôle dans EduCore est séparé du rôle dans l’organisation. Un administrateur
de l’organisation sans rôle dans l’école ne voit aucun élève. Seul le
propriétaire de l’organisation est toujours propriétaire de chaque école.

## 2. Ouvrir une école

1. Un propriétaire ou un administrateur demande EduCore : **Contrat et facturation → Applications**. Zebron l’approuve.
2. Le **propriétaire de l’organisation** ouvre **Zebron EduCore** et remplit **Ouvrir votre école** : nom, ville, langue principale et début des matricules (CDK donne CDK-0001).
3. Appuyez sur **Ouvrir l’école**.

![Le formulaire d’une école : nom, ville, langue principale et début des matricules](/images/guide/educore/open-school.fr.png)

L’école commence avec une année scolaire de trois trimestres, six matières et
des notes sur 20. Tout peut être modifié.

**Une autre école :** **Paramètres → École → Ajouter une autre école**
(propriétaire de l’organisation, 10 au maximum). Choisissez l’école en haut à droite.

## 3. Paramètres

| Page | Ce que vous modifiez |
| --- | --- |
| **École** | Nom, ville, langue principale, début des matricules |
| **Années et trimestres** | Les années, leurs trimestres (1 à 6) et l’année en cours |
| **Matières** | Noms en français et en anglais, coefficient habituel, **Encore enseignée** |
| **Barème des notes** | Chiffres ou lettres, note maximale, note de passage, lettre et mention de chaque tranche. Les notes viendront plus tard et l’utiliseront |
| **Personnes** | Les rôles, et les classes et matières de chaque enseignant (chapitre 7) |

**Une nouvelle année scolaire :** appuyez sur **Nouvelle année scolaire**,
vérifiez les dates, **Enregistrer**. Ajoutez ses classes dans **Classes**
(choisissez la nouvelle année). Appuyez ensuite deux fois sur **En faire l’année
en cours**. Les élèves restent dans leur ancienne classe jusqu’à ce que vous les
déplaciez un par un ; déplacer une classe entière n’existe pas encore.

## 4. Classes

Les niveaux sont dans l’ordre de l’école. Un niveau qui a plusieurs classes ouvre
leur liste : **6e** montre 6e A, 6e B et 6e C. Un niveau qui a une seule classe
l’ouvre directement. Zebron lit le niveau dans le nom : écrivez **6e B**, **Tle C**
ou **Form 5 A**.

![La page Classes : 6e A, 5e B, et Form 5 ouvert avec ses classes 5A, 5B et 5C](/images/guide/educore/class-levels.fr.png)

1. **Classes** : écrivez le nom et appuyez sur **Ajouter**.
2. Cochez les matières enseignées et donnez à chacune son **coefficient**.
3. Appuyez sur **Enregistrer**.

![La classe 6e A : ses matières cochées, chacune avec son coefficient, et le nom de l’enseignante sous Mathématiques](/images/guide/educore/class-subjects.fr.png)

**Supprimer la classe** (appuyez deux fois) ne marche que si aucun élève n’y a jamais été.

## 5. Élèves

**Chercher :** choisissez une classe, **Toutes les classes** ou **Élèves
partis**, et tapez le début d’un nom ou d’un matricule. Un enseignant voit
seulement ses classes, et seulement le nom et le matricule de chaque élève.

![La page Élèves : classe, recherche, Ajouter un élève, Importer une liste, et les élèves avec leur matricule et leur classe](/images/guide/educore/pupils-list.fr.png)

**Ajouter :** **Ajouter un élève**. Seuls le nom et la classe sont obligatoires.
Laissé vide, le matricule est le suivant de l’école.

**Modifier :** ouvrez l’élève, corrigez, **Enregistrer**.

**Changer de classe :** ouvrez l’élève, choisissez la classe, **Déplacer**.
L’historique garde les deux classes avec leurs dates.

**L’élève quitte l’école :** dernier jour, raison, **Marquer comme parti**. Rien
n’est effacé. Pour revenir en arrière, ouvrez l’élève dans **Élèves partis** et
appuyez sur **Faire revenir**.

EduCore garde peu de données personnelles : nom, matricule, date de naissance,
sexe, un parent et son téléphone. N’écrivez jamais rien sur la santé ou la
discipline.

## 6. Importer une liste

1. **Élèves → Importer une liste → Télécharger le modèle.**
2. Une ligne par élève : Nom, Prénom, Classe, Matricule, Date de naissance, Sexe, Parent, Téléphone du parent. Seul le nom est obligatoire.
3. Enregistrez en CSV (UTF-8) et choisissez le fichier.
4. Lisez la vérification. Rien n’est encore enregistré. Les lignes avec un problème sont laissées de côté. Les lignes à regarder sont importées, sauf si vous les retirez du fichier.
5. **Importer.**

![La vérification d’un fichier : un élève prêt, trois lignes laissées de côté, chacune avec la raison](/images/guide/educore/import-check.fr.png)

Au plus 1 000 élèves par fichier. Après une coupure de connexion, appuyez encore
sur **Importer** : personne n’est ajouté deux fois. Mais choisir une deuxième
fois le même fichier ajoute encore les élèves.

## 7. Personnes et rôles

1. La personne doit être un membre actif de l’organisation (**Gestion de l’organisation**).
2. **Paramètres → Personnes → Ajouter une personne**, cochez les rôles.
3. Pour un enseignant, cochez les classes et les matières. Aucune matière cochée veut dire toute la classe.
4. **Enregistrer.**

![Le rôle Enseignant coché, puis la classe 6e A et la matière Mathématiques](/images/guide/educore/teacher-classes.fr.png)

Seul un propriétaire donne ou retire les rôles de propriétaire, de chef
d’établissement et d’intendant. Quand quelqu’un part, appuyez deux fois sur
**Retirer tous les rôles** : son rôle marcherait de nouveau s’il revenait.

## 8. En cas de problème

Chaque message se termine par un code d’erreur, par exemple (ZEDU-PUP-002).
Faites ce que dit le message. Si cela n’aide pas, écrivez à l’assistance avec le
code, la page et l’heure. N’envoyez ni noms ni images d’élèves.

## 9. Pas encore disponible

Les frais, les notes, les bulletins, les présences, une page pour les parents,
le déplacement d’une classe entière, le travail sans connexion, et l’export ou
la suppression des données de l’école par vous-même.

## Historique des révisions

| Version | Date | Auteur | Modification |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Première version, pour l’étape 1 (staging seulement) |
| 0.2 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Images de staging ; classes montrées par niveau (chapitre 4) |
