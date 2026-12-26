---
id: ZEB-OPS-SOP-004
title: "Procédure : préparer un ordinateur ou une tablette de l'entreprise"
application: Business operations
type: Standard operating procedure
version: 0.1
status: Draft
owner: Zebron owner
approved_by:
approved_on:
created: 2026-12-26
last_reviewed: 2026-12-26
next_review:
classification: Internal
language: fr
---

# Procédure : préparer un ordinateur ou une tablette de l'entreprise

## 1. But

Remettre chaque ordinateur et chaque tablette de Zebron protégés, enregistrés,
et prêts à être verrouillés ou effacés en cas de perte.

## 2. Quand l'utiliser

- Avant de remettre un ordinateur ou une tablette à quelqu'un.
- Avant de donner un appareil rendu à la personne suivante.

**Seulement les appareils qui appartiennent à Zebron.** Ne faites jamais cela
sur le téléphone, la tablette ou l'ordinateur personnel d'un employé.

## 3. Rôles

| Rôle | Rôle Zebron nécessaire | Fait |
| --- | --- | --- |
| Responsable des appareils (le propriétaire de Zebron, ou la personne qu'il désigne) | Gestionnaire ou plus dans l'organisation Zebron | Toutes les étapes |
| La personne qui reçoit l'appareil | Membre | Lit les règles, confirme la réception |

## 4. Avant de commencer

- Un ordinateur avec **Windows Pro** (l'édition Famille n'a pas BitLocker
  complet), ou une tablette **Android** qui reçoit encore les mises à jour de
  sécurité.
- L'outil de gestion. Proposé : **ManageEngine Mobile Device Manager Plus,
  édition gratuite**. Selon son éditeur (page lue le 26 décembre 2026), il est
  gratuit sans limite de durée jusqu'à **25 appareils, ordinateurs et tablettes
  ensemble**, avec un seul administrateur, et permet de verrouiller et d'effacer
  à distance. Zebron ne l'a pas encore essayé : voir la partie 7.
- Un gestionnaire de mots de passe, pour les clés de récupération et les mots de
  passe d'administrateur. Jamais dans Zebron, un e-mail ou un papier sur
  l'appareil.
- La connexion en deux étapes sur le compte de l'outil : il peut effacer tous
  les appareils.

## 5. Étapes

### Ordinateur (Windows)

| ☐ | Étape | Comment savoir que c'est fait |
| --- | --- | --- |
| ☐ 1 | Dans Zebron : **Équipements → Ajouter un élément**, avec le numéro de série, le coût et la fin de garantie. Collez l'étiquette sur l'ordinateur. | L'élément a une étiquette, par exemple ZB-LAP-0007 |
| ☐ 2 | Installez toutes les mises à jour de Windows et redémarrez. | Windows Update indique que tout est à jour |
| ☐ 3 | Créez un compte **administrateur** pour Zebron, avec un mot de passe gardé dans le gestionnaire de mots de passe. | Vous pouvez vous connecter avec |
| ☐ 4 | Créez un compte **standard** pour la personne, pas administrateur. | Installer un programme demande le mot de passe de l'administrateur |
| ☐ 5 | Activez **BitLocker** sur tout le disque. Gardez la clé de récupération dans le gestionnaire de mots de passe, au nom de l'étiquette. | BitLocker est activé, et vous retrouvez la clé |
| ☐ 6 | Vérifiez dans **Sécurité Windows** que l'antivirus et le pare-feu sont actifs. | Aucun avertissement |
| ☐ 7 | Réglez le verrouillage de l'écran après 5 minutes, avec mot de passe. | Attendez 5 minutes : il est verrouillé |
| ☐ 8 | Inscrivez l'ordinateur dans l'outil de gestion, comme appareil de l'entreprise. | Il apparaît dans la liste, avec le bon nom |
| ☐ 9 | Envoyez un **verrouillage** depuis l'outil, pour essayer. | L'ordinateur se verrouille. Sinon, notez-le dans la partie 7 |

### Tablette (Android)

| ☐ | Étape | Comment savoir que c'est fait |
| --- | --- | --- |
| ☐ 1 | Dans Zebron : **Équipements → Ajouter un élément**, avec le numéro de série. Collez l'étiquette sur la tablette. | L'élément a une étiquette |
| ☐ 2 | Partez d'une tablette **neuve ou effacée**, et inscrivez-la comme appareil **appartenant à l'entreprise** au premier démarrage. N'ajoutez pas de compte Google personnel. | La tablette indique qu'elle est gérée par l'organisation |
| ☐ 3 | Exigez un code PIN d'au moins 6 chiffres, et un verrouillage après 5 minutes. | La tablette demande le code |
| ☐ 4 | Vérifiez que le stockage est chiffré, et installez les mises à jour. | Les réglages de sécurité l'indiquent |
| ☐ 5 | N'autorisez que les applications utiles au travail. Pour une tablette à un seul usage (caisse, accueil), utilisez le **mode kiosque** : elle n'ouvre que cette application. | Les autres applications ne s'ouvrent pas |
| ☐ 6 | Envoyez un **verrouillage** depuis l'outil, pour essayer. | La tablette se verrouille |
| ☐ 7 | Activez la **position** pour cette tablette de l'entreprise, à utiliser **seulement si elle est perdue ou volée**. Ne la cachez jamais : la personne est informée et signe (voir « Remise »). | L'outil peut montrer où est la tablette |

### iPad

Pas pour ce premier départ gratuit. Si Zebron achète des iPad, l'outil de
gestion peut fonctionner avec le service gratuit d'Apple, **Apple Business**.
Apple cite le Cameroun parmi ses pays, mais vérifiez d'abord quelles fonctions y
sont ouvertes.

### Remise (tous les appareils)

| ☐ | Étape | Comment savoir que c'est fait |
| --- | --- | --- |
| ☐ 1 | Expliquez ce que Zebron peut voir et faire : le modèle, les applications, l'état de sécurité, verrouiller, effacer et, pour les tablettes, la position, consultée seulement si la tablette est perdue ou volée. Expliquez aussi à quoi sert l'appareil. | La personne a lu et signé les règles sur les appareils |
| ☐ 2 | Dans Zebron, ouvrez l'élément, appuyez sur **Assigner**, choisissez la personne, ajoutez une photo de son état et appuyez sur **Assigner**. | L'élément indique qui l'a |
| ☐ 3 | La personne ouvre **Mes équipements** et appuie sur **Confirmer la réception**. | **Réception pas encore confirmée** a disparu |

## 6. C'est terminé quand

L'appareil est au registre au nom de la bonne personne, il est dans l'outil de
gestion, sa clé de récupération se retrouve, et la personne a confirmé la
réception.

**Une fois par mois :** regardez l'outil de gestion. Un appareil pas vu depuis 30
jours, sans chiffrement ou sans mises à jour : appelez la personne.

## 7. Cas particuliers

| Situation | Que faire |
| --- | --- |
| Première utilisation de l'outil | Essayez-le sur un ordinateur et une tablette sans rien d'important : inscrire, verrouiller, **effacer**, recommencer. Corrigez cette procédure avec ce que vous constatez, puis utilisez-la pour les autres |
| Plus de 25 appareils | Gardez dans l'outil les tablettes et les ordinateurs avec des données sensibles, et étudiez une formule payante |
| Windows Famille | Achetez le passage à Windows Pro avant de le remettre |
| Internet faible | La protection reste sur l'appareil. Un verrouillage ou un effacement n'arrive que lorsqu'il se connecte |
| Perdu ou volé | Dans cet ordre : (1) fermez les accès de la personne (ZEB-OPS-SOP-005, étapes 1 à 4), car l'essentiel du travail est en ligne et un appareil connecté l'ouvre ; (2) envoyez un **verrouillage** ; (3) pour une tablette, regardez sa position, et donnez-la à la police plutôt que d'y aller vous-même ; (4) déclarez l'élément perdu dans ses trois points ; (5) **effacez** en dernier recours, quand il ne reviendra pas : ensuite, il ne sera peut-être plus possible de le localiser. Suivez ZEB-OPS-SOP-002 si des données de clients s'y trouvaient |
| Quelqu'un demande où se trouve un employé | Ne regardez pas. La position sert pour une tablette perdue ou volée, jamais pour suivre une personne |

## 8. Qui prévenir

| Quand | Qui |
| --- | --- |
| Avant de remettre le premier appareil | Un avocat au Cameroun : les règles sur les appareils, ce qu'il faut dire aux employés, et ce qu'il faut déclarer selon la loi 2024/017 sur les données personnelles |
| Perte d'un appareil avec des données de clients ou d'élèves | Le propriétaire de Zebron, tout de suite |

## 9. Documents liés

- ZEB-OPS-SOP-005 (départ d'un employé), ZEB-OPS-SOP-002 (incidents)
- ZEB-INV-UM-001, chapitres 3 à 5 (registre, étiquettes, remise)

## Historique

| Version | Date | Auteur | Changement |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | Premier projet, ordinateurs et tablettes. L'outil de gestion n'a pas encore été essayé |
