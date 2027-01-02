---
id: ZEB-EDU-UM-001
title: "Zebron EduCore : Manuel d’utilisation"
application: Zebron EduCore
type: User manual
version: 0.19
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

> **Pas encore proposé aux écoles.** EduCore tourne sur staging et, sur zebron.org, comme un aperçu
> réservé aux administrateurs de Zebron, avec des élèves inventés. Ce manuel deviendra public quand
> le propriétaire le décidera.

## 1. À qui s’adresse ce manuel

Aux personnes qui gèrent une école dans Zebron EduCore. Anglais : `ZEB-EDU-UM-001-user-manual.md`.

| Rôle | Ce que vous pouvez faire | À lire |
| --- | --- | --- |
| **Propriétaire de l’école** | Tout, et donner tous les rôles | Tout |
| **Chef d’établissement** | Paramètres, classes, élèves ; donner les rôles secrétaire et enseignant ; notes, moyennes, clôture d’un trimestre et bulletins ; voir les frais | Tout |
| **Secrétaire** | Ajouter, importer, changer de classe et modifier les élèves ; inviter et confirmer les parents ; écrire annonces, calendrier, clubs et bibliothèque | Chapitres 5, 6, 11, 12 et 13 |
| **Intendant** | Fixer les frais, enregistrer les paiements, donner les reçus ; voir les élèves et les contacts de leurs parents | Chapitres 5, 8, 11 et 12 |
| **Enseignant** | Voir les élèves de vos propres classes ; saisir les notes de vos matières | Chapitres 5, 9, 11 et 12 |
| **Parent, élève** | Lire la page d’un enfant sur /my-school. Aucun rôle dans l’école | Chapitre 13 |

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

La bande avec le nom de l’école, l’année scolaire et votre rôle reste en haut quand vous faites défiler la page.

**S’exercer d’abord dans la démo** (staging seulement). Dans **Administration → Démo**, un propriétaire ou un
administrateur appuie sur **Activer**, puis sur **Zebron EduCore**. Le « Collège de l’Exemple (Démo) » est
inventé : deux classes, 20 élèves aux noms de plantes, des frais, environ 30 paiements, un premier trimestre
clôturé et un deuxième déjà commencé.

| Vous essayez | Où |
| --- | --- |
| Enregistrer un paiement et imprimer le reçu (il porte DEMO-…) | **Frais → Qui doit → En retard** |
| Saisir des notes du deuxième trimestre | **Notes** |
| Publier les bulletins de la 2nde A. Ceux de la 6e A le sont déjà | **Notes → Bulletins** |
| Voir ce que voit un parent | **Paramètres → Portails → Voir comme un parent** |
| Confirmer un parent qui attend | **Élèves → Liens à confirmer** |

Chaque personne qui peut ouvrir la démo y a un rôle sans rien faire : les gestionnaires et les administrateurs
sont chef d’établissement, intendant et secrétaire ; le personnel est l’enseignant de la 6e A. **Recommencer**
remet tout en place. N’y saisissez jamais un vrai élève.

## 3. Paramètres

| Page | Ce que vous modifiez |
| --- | --- |
| **École** | Nom, ville, langue principale, début des matricules |
| **Années et trimestres** | Les années, leurs trimestres (1 à 6) et l’année en cours |
| **Matières** | Noms en français et en anglais, coefficient habituel, **Encore enseignée** |
| **Barème des notes** | Chiffres ou lettres, note maximale, note de passage, lettre et mention de chaque tranche. En dessous, **Notes d’un trimestre** : ce que les enseignants saisissent, et combien chaque note compte (chapitre 9) |
| **Personnes** | Les rôles, et les classes et matières de chaque enseignant (chapitre 7) |
| **Portails** | Si les parents et les élèves peuvent lire leur page, et ce qu’elle montre (chapitre 13) |

**Mission, vision et règles de l’école :** appuyez sur **À propos de notre
école**, dans la rangée d’onglets ou dans **Paramètres → École**. La page
appartient à l’organisation : son propriétaire, ses administrateurs et les
personnes qu’ils désignent l’écrivent, et tout le personnel la lit. Comment
l’écrire : ZEB-PLT-UM-001, chapitre 5.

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
appuyez sur **Rétablir**.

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

## 8. Frais

Pour le propriétaire et l’intendant. Le chef d’établissement voit tout ici et ne
change rien. Les secrétaires et les enseignants ne voient pas l’argent.

**Écrire les frais d’une classe**

1. **Frais → Grilles de frais**, appuyez sur la classe.
2. Une ligne pour chaque partie que les parents paient : pour quoi, le montant et le dernier jour. Les noms habituels (Inscription, Première tranche) sont proposés et montrés dans les deux langues. **Ajouter une ligne** pour la suivante.
3. Sous **Aussi pour ces classes**, cochez celles qui paient la même chose. Leur propre grille est remplacée.
4. **Enregistrer.**

Changer une grille change aussitôt ce que doit chaque élève de la classe. Ce qu’ils ont payé reste.

**Enregistrer un paiement**

1. **Frais → Qui doit**, choisissez la classe, appuyez sur l’élève. Ou ouvrez l’élève et appuyez sur **Frais et paiements**.
2. Écrivez le montant reçu et le moyen de paiement. Pour l’argent mobile ou la banque, ajoutez le numéro de transaction ou de bordereau.
3. Appuyez sur **Enregistrer et faire le reçu**, puis sur **Imprimer**.

![Les frais d’un élève : il reste 80 000 FCFA, chaque partie avec son dernier jour, et le formulaire Enregistrer un paiement](/images/guide/educore/fees-pupil.fr.png)

![Le reçu CDK-R00001 : l’élève, la classe, le moyen de paiement, 30 000 FCFA reçus et 80 000 FCFA à payer](/images/guide/educore/fees-receipt.fr.png)

Zebron ne prend pas le paiement : enregistrez seulement l’argent que l’école a
reçu. Le reçu porte le jour de l’enregistrement. Un montant plus grand que le reste
à payer est refusé.

**Une erreur :** ouvrez le reçu, **Annuler ce paiement**, écrivez pourquoi. Le reçu
reste, marqué comme annulé, et l’élève doit de nouveau cet argent. Enregistrez
ensuite le bon paiement. C’est définitif.

**Qui doit encore :** **Frais → Qui doit**. Choisissez **Doivent encore** ou **En
retard**. Un élève est en retard le lendemain de la date d’une tranche qui n’est pas
toute payée.

![La page Qui doit pour la 6e A : les totaux payé, reste et en retard, puis chaque élève avec son reste à payer](/images/guide/educore/fees-owing.fr.png)

**L’argent du jour :** **Frais → Paiements d’un jour**. Le total est la somme des
reçus donnés ce jour moins ceux annulés ce jour, par moyen de paiement. Comparez
chaque soir les espèces avec la caisse.

![L’argent du jour, 215 000 FCFA, par moyen de paiement, puis les reçus ; un reçu annulé est marqué](/images/guide/educore/fees-day.fr.png)

**Une réduction :** dans les frais de l’élève, **Donner une réduction** : le montant
pour toute l’année et pourquoi. Elle est retirée des dernières tranches. Écrivez 0
pour l’enlever.

Un élève qui **change de classe** doit les frais de la nouvelle classe. Un élève
**parti** n’est plus dans **Qui doit** : ouvrez-le sous **Élèves → Élèves partis**.

## 9. Notes

Les enseignants saisissent les notes des matières qu’ils enseignent. Le propriétaire et
le chef d’établissement peuvent saisir toutes les notes, et voient les moyennes et les
rangs. Les secrétaires et les intendants ne voient aucune note.

**Avant les premières notes** (propriétaire ou chef d’établissement) : **Paramètres → Barème des notes**.

1. Vérifiez la note maximale et la note de passage. La note maximale ne peut plus changer dès qu’une note est saisie dans l’année scolaire.
2. Sous **Notes d’un trimestre**, écrivez ce que les enseignants saisissent et combien cela compte : Contrôles 30 et Examen 70, ou Séquence 1 et Séquence 2 qui comptent 1 chacune. **Enregistrer.**

**Saisir les notes** (enseignant)

1. **Notes** : choisissez la classe, le trimestre et la matière.
2. Tapez les notes. 12,5 et 12.5 sont pareils. La touche Entrée passe à l’élève suivant.
3. Appuyez sur **Enregistrer**. Seul ce que vous avez changé est enregistré : un collègue peut travailler en même temps.

| Ce que vous faites | Ce que cela veut dire |
| --- | --- |
| Laisser vide | La note manque encore. L’élève n’a pas encore de moyenne dans cette matière |
| Taper 0 | Un zéro. Il compte |
| Appuyer sur **Abs.** | Absence justifiée. Elle ne compte pas |

![La page Notes pour la 6e A en mathématiques : chaque élève avec un champ Contrôles et un champ Examen, le bouton Abs., la moyenne, et Enregistrer en bas](/images/guide/educore/marks-enter.fr.png)

**Moyennes et rangs** (propriétaire ou chef d’établissement) : **Notes → Moyennes et
rangs** montre la moyenne de la classe, la plus forte et la plus faible, combien ont
atteint la note de passage, les notes encore manquantes par matière, puis chaque élève
par rang. Appuyez sur un élève pour voir ses matières. « Provisoire » veut dire qu’il
manque des notes. Deux moyennes égales ont le même rang, et le rang suivant est sauté :
1, 2, 2, 4.

![Moyennes et rangs de la 6e A : la moyenne de la classe 12,61, une note encore manquante en EPS, puis le premier élève avec la moyenne et le rang de chaque matière](/images/guide/educore/marks-results.fr.png)

Le calcul : la moyenne d’une matière suit ce que vous avez fixé sous **Notes d’un
trimestre** ; la moyenne générale suit les coefficients de la classe. Les deux ont deux
décimales.

**Clôturer le trimestre** (propriétaire ou chef d’établissement), quand toutes les notes
sont saisies : même page, **Clôturer le trimestre**. Les résultats sont définitifs et
personne ne peut changer une note. S’il manque des notes, cochez **Clôturer même s’il
manque des notes** : elles ne comptent pas.

![La fin de la page : les derniers élèves par rang, la case Clôturer même s’il manque des notes, et le bouton Clôturer le trimestre](/images/guide/educore/marks-close.fr.png)

**Corriger une note après la clôture :** écrivez pourquoi, appuyez sur **Rouvrir le
trimestre**, corrigez la note, puis clôturez de nouveau.

**Un élève qui change de classe** au milieu d’un trimestre n’emporte pas ses notes : le
chef d’établissement saisit dans la nouvelle classe ce qui doit compter.

## 10. Bulletins

Seuls le propriétaire et le chef d’établissement voient les bulletins.

**Appréciations** (enseignant, avant la clôture du trimestre) : dans **Notes**, cochez
**Afficher les appréciations pour les bulletins** et écrivez jusqu’à 60 caractères par élève.
**Enregistrer.** Sans appréciation, le bulletin montre le mot du barème, par exemple « Bien ».

**Faire les bulletins** (propriétaire ou chef d’établissement)

1. Clôturez le trimestre pour la classe (chapitre 9).
2. **Notes → Bulletins** : écrivez, si vous le voulez, une appréciation à côté de chaque élève, puis **Enregistrer**.
3. **Aperçu** : lisez quelques bulletins. Le papier porte « Aperçu, non publié » ; ne le distribuez pas.
4. **Publier**. La page indique la version, le jour et qui a publié.
5. **Imprimer la classe** : choisissez français ou anglais, puis **Imprimer**. Une page A4 par élève. **Enregistrer au format PDF**, dans la fenêtre d’impression, garde un fichier.

![La page Bulletins pour la 6e A : la version déjà publiée, les boutons Aperçu, Publier et Imprimer la classe, puis une appréciation pour chaque élève](/images/guide/educore/cards-comments.fr.png)

![Un bulletin sur papier : notes, moyennes, coefficients, points et rangs de chaque matière, puis la moyenne générale](/images/guide/educore/cards-paper.fr.png)

**Corriger une note après la publication.** Un bulletin publié ne change jamais. Rouvrez le
trimestre, corrigez, clôturez, puis appuyez encore sur **Publier** : toute la classe reçoit la
version 2, et le bas du bulletin dit quelle version elle remplace. Imprimez-la et distribuez-la
de nouveau. Les appréciations sont gardées.

**Un seul élève :** la page de l’élève montre tous ses bulletins, aussi les versions
précédentes, sous **Bulletins**. Appuyez sur l’un d’eux pour l’imprimer seul.

## 11. Accueil de l’école

**Accueil** est la première page. Chaque école décide de ce qui s’y trouve : deux écoles peuvent avoir des pages différentes, et chaque rôle voit ses propres blocs.

![L’accueil d’une école de démonstration sur un téléphone : une école dessinée avec son nom, le mot de bienvenue et la devise, et Aujourd’hui à l’école](/images/guide/educore/home-school.fr.png)

| Bloc | Qui peut le voir au maximum |
| --- | --- |
| Bienvenue à l’école (image, nom, devise, vos mots), Aujourd’hui à l’école, L’école en chiffres, Parents et élèves, Annonces, Prochaines dates, Clubs et activités, Discipline et conduite, Bibliothèque de l’école, Note de l’école | Toute personne ayant un rôle |
| Mes classes | Enseignants |
| Avancement du trimestre, Résultats du trimestre | Propriétaire, chef d’établissement |
| Argent du jour, Frais de l’année scolaire | Propriétaire, chef d’établissement, intendant |
| Élèves par niveau | Propriétaire, chef d’établissement, intendant, secrétaire |

**Annonces, prochaines dates, clubs et bibliothèque** montrent ce qui est saisi dans **Vie de l’école** (chapitre 12). **Parents et élèves** dit si les deux portails sont ouverts (chapitre 13). Quand un portail est ouvert, sa carte est cliquable : le propriétaire et le chef d’établissement voient ce que voit une famille, avec un enfant inventé ; le secrétaire arrive aux liens à confirmer. Quand il est désactivé, **Paramètres** sur la carte ouvre ses réglages (propriétaire, chef d’établissement).

**L’image de l’école** (propriétaire, chef d’établissement) : sur **Organiser cette page**, appuyez sur **Choisir une image** sous **Image de l’école**. Elle est réduite sur votre appareil et enregistrée tout de suite, pour tout le monde. Une photo large du bâtiment ou du portail convient le mieux. **N’utilisez pas de photo qui montre des élèves.** Sans image, Zebron montre une école dessinée avec le nom de la vôtre. **Retirer** ramène le dessin.

**Organiser la page** (propriétaire, chef d’établissement)

![Organiser cette page : Image de l’école avec Choisir une image, trois pages toutes prêtes, puis les blocs avec des flèches pour l’ordre et une croix pour en retirer un](/images/guide/educore/home-arrange.fr.png)

1. Appuyez sur **Organiser cette page**.
2. Pour repartir de zéro, choisissez **Équilibrée**, **Les frais d’abord** ou **Les résultats d’abord**.
3. Dans **Blocs que vous pouvez ajouter**, appuyez sur **Ajouter**. La croix retire un bloc. La page contient 20 blocs au maximum.
4. Changez l’ordre avec les flèches, ou en faisant glisser sur un ordinateur.
5. Appuyez sur le nom d’un bloc pour changer son titre, sa taille, son nombre de lignes et **Qui le voit**.
6. Dans **Voir la page comme**, choisissez un rôle et regardez. Les chiffres sont ceux que vous voyez vous-même.
7. Appuyez sur **Enregistrer**. Chacun a la nouvelle page à la prochaine ouverture d’EduCore.

Un bloc ne montre jamais à quelqu’un plus que son rôle ne permet. Vous pouvez le montrer à moins de rôles, pas à plus.

**Note de l’école** est votre propre texte, par exemple « Avant la clôture : 1. toutes les notes, 2. les appréciations, 3. prévenir le chef d’établissement ». **N’y écrivez jamais rien sur un élève.**

**Vos propres mots.** Ouvrez un bloc sur la page Organiser pour écrire l’accueil ou un mot sur les heures (Aujourd’hui à l’école). Sans mot de bienvenue de votre école, le bloc montre seulement le nom et la devise. Les heures de chaque jour se règlent dans le calendrier (chapitre 12).

**Le règlement** dans **Discipline et conduite** vient de la page **À propos de notre école**, section **Règlement intérieur** : ce qui y est publié s’affiche ici, dans le même ordre, les cinq premières lignes tout de suite. **Voir tout le règlement** ouvre cette section. Pour l’écrire ou le changer (propriétaire ou administrateur de l’organisation, et les personnes qu’ils désignent) :

1. Tant qu’il n’y a pas de règles, appuyez sur **Ouvrir** dans le bloc. Plus tard : **À propos de notre école → Modifier → Règlement intérieur**.
2. Écrivez une règle par ligne. Pour changer l’ordre, déplacez les lignes ; pour retirer une règle, effacez sa ligne. **Partir d’un exemple** met quatre règles courtes dans la case, en anglais et en français : changez-les comme vous voulez.
3. Appuyez sur **Publier**. **Enregistrer comme brouillon** ne change pas l’accueil.

Un chef d’établissement qui n’est pas administrateur de l’organisation demande à être désigné dans **Qui peut modifier cette page**. Les parents et les élèves ne voient pas le règlement dans leur portail.

![Le bloc Discipline et conduite sur un téléphone, avec les règles de l’école et Voir tout le règlement](/images/guide/educore/home-rules.fr.png)

![Écrire le règlement : une règle par ligne, avec Partir d’un exemple](/images/guide/educore/rules-write.fr.png)

**Voir …** en haut à droite d’un bloc ouvre la page avec tous les détails.

![L’accueil d’une école de démonstration sur un téléphone : pas d’école aujourd’hui, Jour de l’An, avec le prochain jour de classe, l’école en chiffres, et les deux portails marqués Ouvert](/images/guide/educore/home-snapshots.fr.png)

![L’accueil d’un enseignant sur un téléphone : Mes classes avec Saisir les notes, les annonces et les prochaines dates](/images/guide/educore/home-teacher.fr.png)

**Ce que veulent dire les chiffres**

- **Résultats du trimestre** ne compte que les classes qui ont clôturé le trimestre, et dit combien. Chaque élève compte une fois dans la moyenne de l’école.
- **Frais de l’année scolaire** donne les mêmes sommes que **Qui doit**, pour toutes les classes. Le calcul se fait au plus une fois par heure et l’heure est affichée.
- **Avancement du trimestre** dit pour chaque classe : trimestre encore ouvert, clôturé, ou bulletins publiés. Appuyez sur une classe pour l’ouvrir.
- **Aujourd’hui à l’école** suit les heures et les jours sans école du calendrier. Tant qu’ils ne sont pas saisis, il compte du lundi au vendredi pendant un trimestre.
- **Prochaines dates** montre les trimestres, les jours sans école et les événements.
- **Frais de l’année scolaire** : le pourcentage est ce qui est payé sur tout ce qui est à recevoir.
- La devise et le règlement viennent de **À propos de notre école**.

Quand Zebron crée un nouveau bloc, le propriétaire et le chef d’établissement voient **Nouveaux blocs** à côté du bouton. Il n’est sur votre page que si vous l’ajoutez.

## 12. Vie de l’école

Quatre pages : **Annonces**, **Calendrier**, **Clubs** et **Bibliothèque**. Toute personne ayant un rôle les lit ; le propriétaire, le chef d’établissement et le secrétaire les écrivent.

**Annonces.** Appuyez sur **Nouvelle annonce**. Une seule langue suffit. Indiquez les jours d’affichage, qui la lit (rôles, parents, élèves) et, si elle n’est pas pour toute l’école, les classes. Appuyez sur **Publier**. Elle disparaît d’elle-même après le dernier jour. Zebron n’envoie aucun message. **N’écrivez jamais le nom d’un élève.**

**Calendrier.** Cochez les jours d’ouverture, indiquez les heures et appuyez sur **Enregistrer les heures**. **Ajouter les jours fériés** ajoute ceux du Cameroun dont la date est connue d’avance ; ajoutez les fêtes musulmanes avec **Nouveau jour sans école** quand leur jour est annoncé. **Nouvel événement** demande un nom, un ou plusieurs jours, une heure, un lieu et un type. Décochez **Les parents et les élèves le voient aussi** pour le personnel seulement. Un événement un jour sans école donne un avertissement, et peut être enregistré.

![Vie de l’école, Calendrier : Nouvel événement, Nouveau jour sans école et Ajouter les jours fériés, puis les dates de l’année scolaire dans l’ordre](/images/guide/educore/life-calendar.fr.png)

**Clubs.** Nom, type, moment, lieu, nombre de places et responsable. Dans **Élèves du club**, saisissez un matricule pour ajouter un élève. Le responsable peut le faire aussi. Un élève qui quitte l’école quitte les clubs.

**Bibliothèque.** Un titre, son rayon, l’auteur, où il se trouve, les exemplaires, une adresse internet ou un PDF de 5 Mo au maximum. Mettez seulement ce que votre école a le droit de partager. Les prêts ne sont pas enregistrés.

## 13. Parents et élèves : les portails

Un parent lit les bulletins, frais, reçus, annonces, dates, clubs et la bibliothèque de son propre enfant sur **/my-school**. Un élève à partir de 16 ans lit la même chose sans les frais. Ils ne modifient rien.

**Ouvrir un portail** (propriétaire, chef d’établissement) : **Paramètres → Portails**. Écrivez comment les familles joignent l’école (obligatoire), comment payer les frais, et à qui parler en cas d’inquiétude pour un enfant. Choisissez si le rang et les moyennes la plus forte et la plus faible sont affichés ; les deux sont désactivés au départ. Cochez le portail et appuyez sur **Enregistrer**. **Voir comme un parent** montre la page avec un enfant inventé.

**Inviter un parent** (propriétaire, chef d’établissement, secrétaire)

1. Sur la page de l’élève, dans **Portail de la famille** : **Ajouter un parent ou un tuteur**. Quatre au maximum.
2. **Faire l’invitation**, puis **Imprimer**. Le code n’est affiché qu’une fois et sert une seule fois, pendant 14 jours.
3. Remettez le papier **en main propre**, après avoir vérifié l’identité du parent.
4. Le parent se connecte sur **/my-school** et saisit le code et le matricule de l’élève.
5. **Élèves → Liens à confirmer** : comparez le nom et l’adresse e-mail, cochez, et appuyez sur **Confirmer**. Avant cela, le parent ne voit rien.

![L’invitation sur papier : trois étapes numérotées, le code, le matricule et le dernier jour de validité](/images/guide/educore/portal-invitation.fr.png)

**Les bulletins** apparaissent après **Montrer aux parents**, dans **Notes → Bulletins** (propriétaire, chef d’établissement). Après une nouvelle version, appuyez à nouveau. La moyenne de la classe apparaît seulement à partir de 10 élèves classés.

**Le compte d’un élève :** activez le portail des élèves, puis **Donner un compte à l’élève** sur la page d’un élève de 16 ans ou plus. Un parent ou un tuteur donne son accord dans le portail des parents, ou sur un papier signé que le secrétariat coche. Si l’accord est retiré, le compte se ferme tout de suite.

**Limiter ou arrêter un accès** (propriétaire, chef d’établissement) : décochez **Bulletins** ou **Frais** pour un parent, ou appuyez sur **Mettre fin à l’accès**. Demandez la décision d’un tribunal avant de limiter un parent. Après le départ d’un élève, la famille peut lire pendant 90 jours.

![Mon école sur un téléphone : l’enfant, un paiement en retard et un nouveau bulletin, s’il y a école aujourd’hui, la dernière moyenne et le reste à payer](/images/guide/educore/portal-home.fr.png)

**Ce que voit le parent** (propriétaire, chef d’établissement), sur la page de l’élève, est inscrit à chaque fois dans le journal d’audit.

**Dans la démo**, aucune invitation n’est possible : « Ceci est la démo : rien n’est envoyé d’ici. Ouvrez votre
propre organisation pour le faire. (ZPLT-DEM-001) »

![Un élève de l’école de démo : le reste à payer, le retard et les trois parties des frais](/images/guide/demo/school-fees.fr.png)

## 14. En cas de problème

Chaque message se termine par un code d’erreur, par exemple (ZEDU-PUP-002).
Faites ce que dit le message. Si cela n’aide pas, écrivez à l’assistance avec le
code, la page et l’heure. N’envoyez ni noms ni images d’élèves.

## 15. Pas encore disponible

Les rappels aux parents, la connexion avec Google, le paiement en ligne, les messages entre parents et école, un formulaire pour signaler
un harcèlement, les absences et la conduite sur les bulletins, la moyenne de l’année, les présences, l’emploi du temps, le prêt de livres,
le déplacement d’une classe entière, le travail sans connexion, et l’export ou
la suppression des données de l’école par vous-même.

## Historique des révisions

| Version | Date | Auteur | Modification |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Première version, pour l’étape 1 (staging seulement) |
| 0.2 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Images de staging ; classes montrées par niveau (chapitre 4) |
| 0.3 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 8 : frais, paiements et reçus (staging seulement) |
| 0.4 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 8 : images de staging |
| 0.5 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 9 : notes, moyennes, rangs et clôture d’un trimestre (staging seulement) |
| 0.6 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 9 : images de staging ; le bouton Rétablir porte son vrai nom |
| 0.7 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 10 : les bulletins ; le nom de l’école reste en haut ; images de staging |
| 0.8 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 3 : la page À propos de notre école, avec la mission, la vision, l’équipe et les règles (staging seulement) |
| 0.9 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 3 : la page À propos de notre école est sur zebron.org pour toutes les organisations (ZEB-PLT-RN-149) |
| 0.10 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 11 : l’accueil de l’école et comment l’organiser (pas encore en staging ; pas encore d’images) |
| 0.11 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 11 : en staging, avec des images ; image de la liste des élèves refaite (le menu commence par Accueil) |
| 0.12 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 11 : aperçus avec un lien à la place des raccourcis, image de l’école, nouveaux blocs, Bientôt. Nouvelles images à prendre en staging |
| 0.13 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 11 : la nouvelle page est en staging ; quatre images |
| 0.14 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitres 12 (vie de l’école) et 13 (portails des parents et des élèves) ; chapitre 11 sans « Bientôt disponible ». Pas encore en staging ; les images suivent |
| 0.15 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitres 11 à 13 : vérifiés en staging avec chaque rôle ; images de l’accueil, de l’accueil de l’enseignant, du calendrier, de l’invitation et de Mon école |
| 0.16 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 11 : la carte d’un portail ouvert est cliquable sur l’accueil |
| 0.17 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitres 2 et 13 : s’exercer dans la démo (staging seulement) |
| 0.18 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 13 : le message comme à l’écran ; image de l’école de démo |
| 0.19 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | Chapitre 11 : le règlement de l’accueil vient de À propos de notre école ; plus de bienvenue ni de règles écrites par Zebron ; deux images |
