---
id: ZEB-OPS-SOP-005
title: "Procédure : départ d'un employé (accès et appareils)"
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

# Procédure : départ d'un employé (accès et appareils)

## 1. But

Fermer tous les accès d'une personne qui part, et récupérer l'ordinateur, la
tablette et les autres équipements, sans perdre le travail qu'ils contiennent.

## 2. Quand l'utiliser

- Une personne démissionne, son contrat se termine, ou elle est licenciée.
- Un appareil est perdu ou volé : faites tout de suite les étapes 1 à 4.

**Départ prévu :** préparez pendant la dernière semaine, et faites les étapes 1 à
4 à la fin du dernier jour. **Licenciement ou doute :** faites les étapes 1 à 4
pendant l'entretien avec la personne, pas après.

## 3. Rôles

| Rôle | Rôle Zebron nécessaire | Fait |
| --- | --- | --- |
| Administrateur (le propriétaire de Zebron, ou la personne qu'il désigne) | Administrateur ou propriétaire | Toutes les étapes |
| Le responsable de la personne | Gestionnaire | Récupère les équipements et les fichiers de travail |

## 4. Avant de commencer

- La liste des outils de la personne : Zebron, e-mail, fichiers partagés, réseaux
  sociaux, outils de banque ou de paiement, outils du site, outil de gestion.
- La liste de ses équipements : sa fiche sur la page **Employés**.

## 5. Étapes

### Fermer les accès

| ☐ | Étape | Comment savoir que c'est fait |
| --- | --- | --- |
| ☐ 1 | **L'e-mail d'abord.** Changez le mot de passe de l'e-mail de l'entreprise, fermez ses sessions ouvertes, et envoyez les nouveaux messages au responsable. Un compte e-mail permet de rouvrir les autres outils. | La personne ne peut plus ouvrir l'e-mail |
| ☐ 2 | **Zebron :** dans la liste des membres, appuyez sur **Désactiver**. Une page déjà ouverte peut garder l'accès jusqu'à une heure. En cas d'urgence, demandez au support Zebron de désactiver le compte. | La personne n'est plus parmi les membres actifs |
| ☐ 3 | **Accès à la plateforme Zebron** (équipe Zebron seulement) : retirez son rôle sur la plateforme, et ses accès à Firebase, Google Cloud, GitHub, Cloudflare, Resend et Stripe. | Son nom a disparu de chaque liste |
| ☐ 4 | **Mots de passe partagés :** changez tous ceux que la personne connaissait (réseaux sociaux, Wi-Fi, outils à compte unique). | Les nouveaux sont dans le gestionnaire de mots de passe |

### Récupérer les équipements

| ☐ | Étape | Comment savoir que c'est fait |
| --- | --- | --- |
| ☐ 5 | Sur la page **Employés**, mettez fin à l'emploi. Ce que la personne a encore apparaît dans **Retours**. | La liste **Équipements à rendre** s'affiche |
| ☐ 6 | Récupérez chaque élément avec son chargeur. Dans Zebron, appuyez sur **Reprendre**, choisissez le lieu et ajoutez une photo de son état. | L'élément est **Rendu, à vérifier** |
| ☐ 7 | Pour les licences, appuyez sur **Libérer le poste**. | Le poste est libre |
| ☐ 8 | **Pas rendu ?** Envoyez un **verrouillage** depuis l'outil de gestion, écrivez à la personne avec une date, et demandez conseil à un avocat avant toute autre chose. Ne retenez rien sur le salaire sans ce conseil. | L'appareil est verrouillé, et la lettre est gardée |

### Garder le travail, puis effacer

| ☐ | Étape | Comment savoir que c'est fait |
| --- | --- | --- |
| ☐ 9 | Avec le responsable, copiez les fichiers de travail dans les fichiers partagés de Zebron. N'ouvrez pas et ne copiez pas les fichiers privés. Laissez d'abord la personne prendre les siens. | Le responsable a ce qu'il lui faut |
| ☐ 10 | **Sur une tablette ou un téléphone,** retirez le compte Google ou Apple avant d'effacer. Sinon, l'appareil peut demander l'ancien compte et rester bloqué. | Il ne reste aucun compte dans les réglages |
| ☐ 11 | **Effacez** l'appareil depuis l'outil de gestion, ou réinitialisez-le à la main. C'est définitif : vérifiez deux fois l'étiquette. | Il démarre comme un appareil neuf |
| ☐ 12 | Contrôlez l'appareil et appuyez sur **Vérifié, remis en stock**. Supprimez son ancienne clé de récupération. | Il est disponible au registre |
| ☐ 13 | Pour la personne suivante, recommencez avec ZEB-OPS-SOP-004. | — |

## 6. C'est terminé quand

Les étapes 1 à 4 sont cochées avec la date et l'heure, il ne reste rien dans
**Retours** pour la personne, et chaque appareil est en stock ou verrouillé.

| Nom | Dernier jour | Étapes 1 à 4 faites (date, heure) | Équipements rendus | Fait par |
| --- | --- | --- | --- | --- |
| | | | | |

Gardez la liste remplie dans le dossier de la personne, pas dans ce document.

## 7. Cas particuliers

| Situation | Que faire |
| --- | --- |
| La personne utilisait son **propre** téléphone ou ordinateur | Fermez seulement les comptes. Ne verrouillez et n'effacez jamais un appareil personnel |
| La personne était seule administratrice d'un outil | Nommez un deuxième administrateur **avant** son départ |
| L'appareil n'est pas connecté | Le verrouillage ou l'effacement attend sa connexion. Fermer les comptes vous protège dès maintenant |
| La personne revient | **Réactiver** dans la liste des membres, et remettre les équipements comme pour une nouvelle personne |

## 8. Qui prévenir

| Quand | Qui |
| --- | --- |
| Équipement non rendu, ou désaccord | Un avocat au Cameroun |
| Vous pensez que des données ont été prises ou mal utilisées | Le propriétaire de Zebron, et ZEB-OPS-SOP-002 (incident de sécurité) |

## 9. Documents liés

- ZEB-OPS-SOP-004 (préparer un appareil), ZEB-OPS-SOP-002 (incidents)
- ZEB-INV-UM-001, chapitre 5 (remettre et reprendre un équipement)
- ZEB-PLT-UM-001 (changer un rôle ou retirer l'accès)

## Historique

| Version | Date | Auteur | Changement |
| --- | --- | --- | --- |
| 0.1 | 2026-12-26 | Zebron platform team (written with Claude) | Premier projet |
