---
id: ZEB-OPS-TM-006
title: "Formation des employés Zebron : Configurer la plateforme du début à la fin"
application: Business operations
type: Training workbook
version: 1.0
status: Approved
owner: Zebron platform team
approved_by: Zebron owner
approved_on: 2027-01-01
created: 2026-12-23
last_reviewed: 2026-12-25
next_review: 2027-06-23
classification: Internal
language: fr
---

# Formation des employés Zebron : Configurer la plateforme du début à la fin

## 1. À qui s’adresse ce guide

Aux employés de Zebron qui configurent la plateforme, y compris à ceux qui ne
l’ont jamais fait. Anglais :
[ZEB-OPS-TM-006 (en)](ZEB-OPS-TM-006-configure-the-platform.md).

**À la fin, vous savez :** vérifier que Zebron va bien, trouver et modifier les
réglages de la plateforme, amener une organisation de sa demande jusqu’à son
utilisation, ajouter ou arrêter ses applications, vérifier chaque changement,
l’annuler, et dire lesquels demandent d’abord l’accord du propriétaire de Zebron.

**Durée :** environ 2 h 20 en neuf parties de 10 à 20 minutes, puis un exercice de
45 minutes. Faites une partie à la fois.

Le même travail, vu du côté de l’organisation, est dans
[ZEB-PLT-TM-001](../../01-platform/ZEB-PLT-TM-001-configure-your-organization.fr.md).
Lisez-le aussi : les propriétaires vous poseront des questions.

## 2. Ce qu’il vous faut

- Un compte avec le rôle **Platform Administrator** sur **staging** (la
  préproduction). Aucun autre rôle n’ouvre l’administration, pas même Platform
  Operator, Support ou Auditor.
- L’étiquette orange **Staging: test data only** en bas à gauche de la page. Si
  vous ne la voyez pas, vous n’êtes pas sur staging : arrêtez.
- Les modules 11 et 15 de [TM-003](ZEB-OPS-TM-003-application-modules.fr.md).
- Un ordinateur. Certaines pages demandent **OK / Annuler**, puis une raison, dans
  une petite fenêtre du navigateur : ne bloquez pas ces fenêtres.

Les pages d’administration sont en anglais seulement. Ce guide garde donc leurs
noms anglais.

## 3. L’ordre, et pourquoi

| Partie | Ce que vous configurez | Pourquoi ici | Durée |
| --- | --- | --- | --- |
| 1 | Santé et sécurité | On ne change rien sur une plateforme qui va mal | 10 min |
| 2 | Pays et assistant | Les visiteurs les voient en premier ; les numéros d’urgence comptent le plus | 20 min |
| 3 | Ressources : catégories, types, thèmes, lieux | Une fiche ne se classe pas dans une catégorie qui n’existe pas | 15 min |
| 4 | Articles du Centre de connaissances | L’assistant répond à partir d’eux | 10 min |
| 5 | Personnes et rôles | Vos collègues ont besoin d’un accès pour aider | 10 min |
| 6 | Une organisation, de la demande à l’activation | S’appuie sur les parties précédentes | 20 min |
| 7 | Les applications d’une organisation | L’organisation doit d’abord exister | 20 min |
| 8 | Interrupteurs, page d’accueil, règles, contrat | Ils touchent tout le monde : en dernier, et avec accord | 20 min |
| 9 | Limites, contrôles et sauvegardes | Ils protègent le reste | 15 min |

## 4. Réglages à risque : demandez d’abord au propriétaire de Zebron

Obtenez un oui écrit du propriétaire de Zebron **avant** de faire ceci sur le vrai
site.

| Réglage | Pourquoi c’est risqué | Peut-on l’annuler ? |
| --- | --- | --- |
| **Control Center → Applications** : Maintenance, Disable, Hide navigation | Touche toutes les organisations et tous les visiteurs | Oui : **Enable**, **Show navigation** |
| **Policies** : publier une version, la rendre obligatoire | Tout le monde devra peut-être accepter avant de continuer | Une version publiée **ne se modifie pas**. L’obligation peut être retirée |
| **Partner agreement** : **Save new version** | Chaque propriétaire doit l’accepter | Non. Seule une version plus récente la remplace |
| **Users** : donner Platform Administrator, ou **Delete** | Accès total ; ou le compte disparaît | Rôle : oui. Suppression : **non** |
| **Organizations** : **Suspend**, **Archive**, **Delete** | Des personnes perdent l’accès | Suspend, Archive : oui. Delete : **non** |
| Demande **Transfer ownership** | Le propriétaire change | Seulement par un autre transfert |
| **Help assistant** : arrêt, modèle d’IA, limites | L’aide change pour tous, et le coût aussi | Oui |
| **Emergency numbers** | Des personnes en danger s’y fient | Oui : **Use the default** |
| **Home page look** | Chaque visiteur le voit | Oui : reprenez l’ancien |
| **Années fiscales** (Tax & Pay Admin) | Résultats faux pour les gens | Oui : réactivez l’année précédente |

---

## Partie 1. La plateforme va-t-elle bien ? (10 minutes)

| Faites | Vous devez voir | Sinon |
| --- | --- | --- |
| **Admin → Settings → Control Center** : regardez le badge | **System Operational** (vert) | **System Unstable** : ouvrez **Operational Monitoring** et suivez [SOP-002](../ZEB-OPS-SOP-002-incident-management.md) (en anglais). Ne changez rien d’autre |
| **Overview** | Ce qui attend : demandes, inscriptions, tickets, applications arrêtées | Cliquez sur un nombre pour ouvrir sa page |
| **Security → Re-check** | Sept contrôles | « Two-step verification » reste sur *Look at this* : l’écran n’existe pas encore. **How to fix** explique chaque contrôle |
| Onglet **Settings** | Une carte par page d’administration, par application | Servez-vous-en pour trouver toutes les pages de ce guide |

**Qui le voit :** seulement les administrateurs de la plateforme. Regarder ne
change rien.

## Partie 2. Pays et assistant (20 minutes)

### Profils de pays

**Où :** Control Center → **Settings → Country profiles**
(`/admin/configuration/countries`). Choisissez **United States** ou **Cameroon**.

| Réglage | Ce qu’il change | Qui le voit |
| --- | --- | --- |
| **Where Zebron works (assistant)** | La façon dont l’assistant décrit Zebron dans ce pays | Ceux qui interrogent l’assistant |
| **Emergency numbers** (6 au plus, noms en anglais et en français) | « Besoin d’aide maintenant ? » et l’aide urgente de l’assistant | Chaque visiteur de ce pays |
| **Local helpline** | Le numéro à composer, sur Ressources | Les mêmes |
| **More urgent help** | Des lignes d’aide en plus dans les réponses urgentes | Ceux qui interrogent l’assistant |

1. Vérifiez le numéro sur une page officielle.
2. Changez-le et appuyez sur **Save**. Vous lisez « Saved (version N). It applies
   everywhere within about 5 minutes. »
3. **Vérifier :** après 5 minutes, ouvrez Ressources avec ce pays choisi dans le
   menu en haut.
4. **Annuler :** **Use the default**, ou remettez l’ancienne valeur.

> « This value isn't valid: numbers use digits only (2 to 15), and every row needs
> both labels. » Retirez les espaces et les signes, et remplissez les deux langues.

### Assistant

**Où :** Control Center → **Settings → Help Assistant**
(`/admin/configuration/help-assistant`).

| Réglage | Ce qu’il change |
| --- | --- |
| **Show the assistant** | Le bouton d’aide sur toutes les pages |
| **AI answers** | Si l’assistant rédige des réponses avec l’IA |
| **Model**, **Questions per person per hour**, **Sources per answer**, **Answer length** | La qualité et le coût |
| **Assistant name**, **Welcome message**, **Suggested questions** (6 au plus) | Ce que les gens lisent d’abord |
| **Extra guidance** | Sa façon de répondre. N’y écrivez jamais un secret |
| **Sources** | Articles Zebron, articles des organisations, guides partenaires, annuaire |

1. Changez une seule chose et appuyez sur **Save changes** (ou **Discard**).
   Cela s’applique en une minute environ.
2. **Vérifier :** écrivez une question sous **Try it** et appuyez sur **Ask**. Puis
   posez la même question avec le bouton d’une page ordinaire.
3. **Annuler :** remettez l’ancienne valeur. **Reset to standard** réinitialise
   tous les réglages, pas seulement le vôtre.

## Partie 3. Ressources (15 minutes)

**Où :** Admin → **Resources**. Suivez cet ordre.

| Étape | Page | Champs | Vérifier | Annuler |
| --- | --- | --- | --- | --- |
| 1 | **Categories** | Nom, slug (écrit pour vous), description, icône, ordre, **Check resources every (days)** (7 à 730, ou vide), **Active category** | Elle apparaît dans Ressources | Désactivez-la |
| 2 | **Types** | Nom, slug, description, ordre, actif | On peut le choisir dans une ressource | Désactivez-le |
| 3 | **Topics** | **Add topic**, catégories, mots-clés, **Open a page instead**, introduction, conseils, liens, flèches d’ordre | Le thème ouvre les bonnes fiches | Masquez-le |
| 4 | **Locations** | Adresse, ville, comté, État, code postal, pays, coordonnées | On peut le choisir dans une fiche | Corrigez-le |

**Qui le voit :** tous les visiteurs. Désactivez plutôt que de supprimer : des
fiches utilisent peut-être la catégorie. **Draft with AI** rédige un thème pour
vous : lisez chaque mot avant d’enregistrer.

## Partie 4. Articles du Centre de connaissances (10 minutes)

**Où :** Admin → **Knowledge → Import guide** (`/admin/knowledge/import-guide`). À
faire après chaque mise en production.

1. **Check** montre ce que ferait l’import. Rien n’est enregistré.
2. Pour les nouveaux articles, choisissez **Publish** ou **Drafts**.
3. **Import**.

**Qui le voit :** chaque article indique ses lecteurs (membres, gestionnaires,
personnel de Zebron, développeurs). **Vérifier :** après 5 minutes environ,
l’assistant répond à partir du nouvel article. **Annuler :** l’ancien texte est
gardé comme version de l’article.

> Un article retiré du guide n’est pas retiré par l’import. Dépubliez-le à la main.

## Partie 5. Personnes et rôles (10 minutes)

**Où :** Admin → **Users**.

| Action | Comment | Ce qui se passe |
| --- | --- | --- |
| Ajouter une personne | **Add User** : nom affiché, e-mail, mot de passe (au moins 6 caractères), rôle | Elle peut se connecter |
| Changer un rôle | **Edit → Role** | S’applique à sa prochaine connexion ; l’ancien accès peut durer une heure |
| Mot de passe perdu | **Reset Password** | Elle reçoit un e-mail |
| Supprimer | **Delete** | Le compte disparaît. Toujours avec l’accord du propriétaire |

- L’**Email address** d’un compte existant est verrouillée. La page dit « Email
  changes will be handled through Firebase Authentication. » : demandez à un
  développeur.
- Seul **Platform Administrator** ouvre l’administration. Les autres rôles de
  plateforme existent, mais n’y ouvrent rien aujourd’hui.
- Vous ne pouvez pas retirer votre propre accès d’administrateur, et le dernier
  administrateur ne peut pas être rétrogradé.
- Le rôle dans une organisation ne se règle pas ici : utilisez **Personnel et
  accès** dans l’Administration de l’organisation, ou Admin → Organizations →
  **View/Edit → Members**.

## Partie 6. Une organisation, de la demande à l’activation (20 minutes)

Les règles complètes sont dans [SOP-001](../ZEB-OPS-SOP-001-organization-onboarding.md)
(en anglais).

| Étape | Qui | Page | Quoi faire | Ce que les autres voient ensuite | Terminé quand |
| --- | --- | --- | --- | --- | --- |
| 1 | Demandeur | /organizations/apply | Remplit le formulaire, **Envoyer la demande** | Elle apparaît dans **App requests** | **Submitted** |
| 2 | Vous | Admin → Organizations & requests → **App requests** | Ouvrez-la, **Start Review** | Le demandeur voit **En cours d’examen** | **Under Review** |
| 3 | Vous | La même | Vérifiez le nom, le pays, le contact et les applications, et l’encadré jaune **Wanted: agree this with the applicant** s’il y en a un | Rien encore | Vous savez qui ils sont et quelle formule ils veulent |
| 4 | Vous | La même | **Approve Application**, ou une raison et **Reject Application** | L’organisation est dans le **Portail partenaire** du demandeur | **Onboarding** (4 secondes lors de notre essai) |
| 5 | Propriétaire | Portail partenaire → **Entrer** | Les quatre étapes d’intégration, puis **Envoyer** | Le tableau de bord complet s’ouvre | **Active** |
| 6 | Vous | Admin → **Organizations → View/Edit** | Regardez **Applications** | — | Chaque application demandée est **Active** |
| 7 | Propriétaire | Contrat et facturation | **Lire le contrat**, puis **Accepter** | « Pas encore accepté » disparaît | La version est acceptée |
| 8 | Vous | Contact mailbox | Envoyez au propriétaire son guide de formation | Le propriétaire l’a reçu | Il répond |

**À savoir avant d’approuver**

- **L’encadré jaune « Wanted »** montre la formule ou les applications que veut le
  demandeur, telles que proposées ce jour-là sur la page Tarifs. L’approbation ne les active pas. Convenez des
  détails avec lui ; après l’approbation, le propriétaire demande chaque application
  dans **Contrat et facturation** et vous l’approuvez (partie 7).

![L’encadré jaune de la demande : la formule Organization (Organisation) est souhaitée](/images/guide/organizations/review-wanted.fr.png)

- **Le propriétaire est le compte qui a envoyé la demande**, pas la personne
  écrite sous **Primary Contact**. S’ils diffèrent, demandez d’abord. Ensuite, seul
  un transfert de propriété le change.
- La page d’examen ne montre ni le **type d’activité**, ni le **NIU**, ni le
  **RCCM**. Demandez-les par e-mail si vous en avez besoin.
- Le formulaire ne propose que Communauté, Apprentissage, Centre de connaissances
  et Messagerie. Le reste se demande plus tard (partie 7).
- **Create Organization**, dans Admin → Organizations, crée **seulement une
  fiche** : ni propriétaire, ni applications, ni Portail partenaire. Un client
  dépose toujours une demande.
- Si cela s’arrête sur **Approved** ou **Provisioning**, appuyez sur **Recover
  Provisioning**. On peut le refaire sans risque.

**Après l’intégration, vous seul pouvez changer** le nom, la description, le site,
le téléphone, l’e-mail et l’adresse de l’organisation : Admin → **Organizations →
View/Edit → Update organization**. La page du propriétaire est en lecture seule.

**Annuler :** avant l’approbation, rejetez avec une raison. Après, **Archive**
(partie 7).

## Partie 7. Les applications d’une organisation (20 minutes)

### En ajouter une

| Étape | Qui | Page | Quoi faire | Terminé quand |
| --- | --- | --- | --- | --- |
| 1 | Organisation | Contrat et facturation | **Demander → Envoyer la demande** | « Demande envoyée à Zebron. Vous recevrez un e-mail lorsqu’elle sera traitée. » |
| 2 | Vous | Admin → **Partner requests → Requests** | Lisez : « Add application: Appointments », **With Zebron** | Vous êtes d’accord |
| 3 | Vous | La même | **Approve & provision** | « *Nom*: Appointments is now active. » |
| 4 | Vous | Organizations → **View/Edit → Applications** | Regardez | **Active**, et sa carte est sur leur tableau de bord |

Pour refuser, écrivez d’abord une note : **Reject** l’exige, et l’organisation la
lit.

> **Ne proposez pas encore Zebron POS aux clients** (décision du propriétaire de
> Zebron). **Équipements et inventaire** est seulement sur staging.

### Réservation en ligne

L’organisation demande **Rendez-vous**, ou vous l’ajoutez : Admin → **Online
booking → Add online booking**. L’organisation règle ensuite sa page, ses heures,
son personnel et ses services. **Vérifier :** sa page de réservation s’ouvre sans
compte. Le **fuseau horaire** commence par celui du pays de l’organisation (Cameroun :
Africa/Douala). Les pages enregistrées avant le 23 décembre 2026 gardent leur ancien
fuseau : demandez au propriétaire de vérifier.

### Arrêter une application, ou tout

| But | Où | Ce que voient les membres | Annuler |
| --- | --- | --- | --- |
| Arrêter une application | Organizations → View/Edit → **Applications → Suspend**, avec une raison | L’application s’arrête. Les propriétaires reçoivent votre raison par e-mail | **Resume** |
| Arrêter l’organisation | Sa ligne → **Suspend** → OK → raison | « *Nom* est suspendue ». Propriétaires et administrateurs lisent votre raison | **Reactivate** |
| La fermer | Sa ligne → **Archive** → OK → raison | Elle est fermée ; les données sont gardées | **Restore** |
| L’effacer | **Delete** | **Définitif.** Jamais sans le propriétaire de Zebron | Aucun |

> « A reason is required for this operation. » La raison compte : des personnes la
> lisent, et elle est enregistrée.

## Partie 8. Les réglages qui touchent tout le monde (20 minutes)

**Tout dans cette partie demande l’accord du propriétaire sur le vrai site.**

### Interrupteurs d’applications et mode maintenance

> **Ces interrupteurs ferment vraiment les pages aux visiteurs**, en 2 minutes environ.
> Sur zebron.org, ne les utilisez qu’avec l’accord du propriétaire. Entraînez-vous sur
> **staging** avec l’article « Training: close Zebron or one application, and open it
> again » (en anglais).

**Une application :** Control Center → **Applications**, ouvrez sa carte avec la flèche.

| Bouton | Ce qu’il fait | Qui entre encore | Annuler |
| --- | --- | --- | --- |
| **Maintenance** | Ses pages affichent un avis de maintenance | Les administrateurs de la plateforme | **Enable** |
| **Disable** | Ses pages indiquent qu’elle n’est pas disponible. Les données sont gardées | Personne | **Enable** |
| **Hide navigation** | Elle fonctionne, mais quitte les menus | Tous ceux qui ont l’adresse | **Show navigation** |

**Tout Zebron :** Control Center → **Maintenance** : écrivez le message (500 caractères au
plus, en anglais et en français), puis **Enable Maintenance**. Les visiteurs voient que
Zebron est en maintenance, avec votre message. La connexion, l’assistance, le contact et
les pages légales restent ouverts. **Disable Maintenance** rouvre Zebron.

- Les changements arrivent en 2 minutes environ. **Vérifiez dans une fenêtre privée** :
  comme administrateur, vous passez.
- « This application cannot be disabled while these applications are enabled. » : arrêtez
  d’abord celles-là.
- Zebron POS n’est pas arrêté. Marché, Services, Entreprises et Récompenses n’ont pas
  d’interrupteur.
- **New Users** est seulement affiché. Aucun bouton ne le change.

### Apparence de la page d’accueil

Admin → **Settings → Home page look** : **Create a look** ou **Copy and edit**,
**Save look**, puis **Use this look**. **Vérifier :** ouvrez la page d’accueil dans
une fenêtre privée. **Annuler :** **Use this look** sur l’ancienne.

### Règles (Policies)

Admin → **Settings → Policies** (Terms of Use, Privacy Policy, RondConnect Community
Standards). Le nouveau texte doit déjà être sur sa page.

1. **Publish a version**. **Material** demande à tous d’accepter de nouveau ;
   **Minor** est seulement noté.
2. Remplissez **Version** (deux nombres, par exemple 1.1), la page et **What
   changed**. Les personnes qui doivent accepter lisent ce texte.
3. **Require version … from everyone** rend l’acceptation obligatoire. **Stop
   requiring it** y met fin.

Messages : « A version is two numbers, for example 1.0 or 2.3. » · « The new version
must be later than … » · « The page must be on Zebron, for example /terms. »

### Contrat partenaire

Admin → **Partner requests → Partner agreement → Save new version**. Chaque
propriétaire voit alors « Veuillez lire et accepter le contrat ». On ne peut pas
l’annuler.

## Partie 9. Limites, contrôles et sauvegardes (15 minutes)

| Réglage | Où | Ce qu’il fait | Comment vérifier |
| --- | --- | --- | --- |
| **Daily email share per organization** (0 = sans limite) | Usage, costs & backups → **Usage and costs** | Limite seulement les e-mails facultatifs (rappels et avis de réservation). Confirmations et invitations partent toujours | Enregistrez, rouvrez la page |
| **Measure storage** | La même | Mesure maintenant au lieu de cette nuit | Nouveaux chiffres |
| **Back up now**, **Keep forever** | **Backups** | Une copie de plus, à côté de celle de la semaine | Elle est dans la liste, terminée |
| Outils d’IA, limites, modèle, prix | Settings → **AI checks** → **Save settings** | Ce que l’IA peut faire, et son coût estimé | « AI settings saved. » |
| **Run now** | La même | Vérifie les fiches et les liens ; a lieu aussi chaque lundi | La date des résultats |
| **Manage mailboxes** | Support & mailbox → **Contact mailbox** | Les adresses de Zebron et les copies | Envoyez un essai depuis une adresse @zebron.org |
| **Test Connection**, **Sync** | Jobs & employees → **Jobs** | Les offres venues d’autres sites | Le nombre d’offres |
| Années fiscales : **Set Active** | **Tax & Pay Admin** | L’année utilisée par le calculateur | Ouvrez le calculateur |
| Récompenses | **Rewards** | La campagne de points (Cameroun) | Ouvrez /rewards |

---

## 5. Exercice : de rien à prêt (45 minutes, staging)

Utilisez le nom inventé **Training Test Boutique** et vos initiales. Cochez une
ligne seulement quand vous avez vu le résultat.

1. ☐ Partie 1 : le badge est vert. Notez les sept résultats de sécurité.
2. ☐ Envoyez une demande sur /organizations/apply : Cameroun, boutique,
   Communauté, Apprentissage, Centre de connaissances, Messagerie.
3. ☐ Comme administrateur : **Start Review**, vérifiez, **Approve Application**.
4. ☐ Comme propriétaire : entrez dans le Portail partenaire et finissez les quatre
   étapes. Passez les invitations.
5. ☐ Administration → **Apparence** : choisissez le bleu, **Enregistrer**. Les pages
   deviennent bleues.
6. ☐ Invitez `training-member@zebron-training.test` comme **Membre**. Lisez la date
   d’expiration.
7. ☐ Contrat et facturation : **Demander** Rendez-vous.
8. ☐ Comme administrateur : **Approve & provision**.
9. ☐ Réglez la réservation : nom, adresse, fuseau **Africa/Douala**, une personne, un
   service « Essayage », **Enregistrer**. Ouvrez la page de réservation dans une
   fenêtre privée.
10. ☐ Publiez un article et une bannière. Voyez la bannière sur le tableau de bord.
11. ☐ Ouvrez le **Journal d’audit** et retrouvez votre approbation.
12. ☐ View/Edit → **Applications → Suspend** Appointments avec une raison, ouvrez-la
    comme propriétaire, puis **Resume**.
13. ☐ **Archive** l’organisation avec la raison « End of training ».

**C’est réussi quand** l’organisation est passée de Submitted à Active, que sa page
de réservation s’est ouverte sans compte, et qu’elle est maintenant archivée.

> **Essayé sur staging le 23 décembre 2026 :** les étapes 2 à 11 ont fonctionné. Les
> étapes 12 et 13 n’ont pas été essayées : le navigateur de test ne peut pas répondre
> aux fenêtres OK / Annuler. L’invitation a été créée mais pas acceptée (il faut un
> second compte). Staging n’envoie pas d’e-mail hors de @zebron.org.

## 6. Erreurs fréquentes

| Erreur | Ce qui arrive | Faites plutôt |
| --- | --- | --- |
| Utiliser **Create Organization** pour un client | Il ne voit jamais de Portail partenaire | Demandez-lui de déposer une demande |
| Ne pas regarder quel compte a déposé la demande | La mauvaise personne est propriétaire | Comparez le compte et le contact |
| Changer un numéro d’urgence de mémoire | Des personnes en danger appellent un mauvais numéro | La page officielle d’abord |
| **Reset to standard** pour annuler un seul changement | Tous les réglages de l’assistant sont perdus | Remettez la seule valeur |
| Vérifier une application fermée en étant administrateur | Vous entrez et la croyez ouverte | Une fenêtre privée |
| Donner Platform Administrator « pour un jour » | Accès total à toutes les organisations | Travaillez à côté de la personne |
| Supprimer au lieu d’archiver | Les données sont perdues | **Archive** |

## 7. Liste de contrôle sur une page

**Avant**

- ☐ Je sais si je suis sur staging ou sur le vrai site
- ☐ Le badge est vert
- ☐ Le propriétaire a dit oui par écrit pour les réglages à risque

**Plateforme**

- ☐ Numéros d’urgence des deux pays vérifiés sur des pages officielles
- ☐ L’assistant répond à une question d’essai
- ☐ Catégories, types, thèmes et lieux sont prêts
- ☐ Le guide est importé
- ☐ Seules les bonnes personnes sont Platform Administrator
- ☐ Part d’e-mails, limites d’IA et dernière sauvegarde regardées

**Chaque organisation**

- ☐ Le compte qui a déposé la demande est le futur propriétaire
- ☐ Examinée et approuvée
- ☐ Ses applications sont **Active**
- ☐ Intégration terminée
- ☐ Contrat accepté par le propriétaire
- ☐ Guide de formation envoyé
- ☐ Revue une semaine plus tard

**Après chaque changement**

- ☐ Vu comme un visiteur ou un membre le voit
- ☐ Je sais comment l’annuler

## 8. Vérifiez vos connaissances

1. Un client dit : « Je suis le propriétaire, mon assistante a seulement rempli le
   formulaire. » Que vérifiez-vous ?
2. Un propriétaire veut corriger le téléphone de l’organisation. Qui peut le faire, et
   où ?
3. Vous avez utilisé **Create Organization** et le client ne voit rien. Pourquoi ?
4. Citez quatre réglages que vous ne changez jamais sans le propriétaire de Zebron.
5. Vous avez approuvé Rendez-vous. Comment savez-vous que c’est vraiment prêt ?

**Réponses**

1. Quel compte a envoyé la demande : il devient propriétaire. Si c’est celui de
   l’assistante, demandez une nouvelle demande depuis le bon compte, ou prévoyez un
   transfert de propriété.
2. Seulement un administrateur de la plateforme : Admin → Organizations → View/Edit →
   Update organization.
3. Cela crée seulement une fiche. Le Portail partenaire exige une demande approuvée.
4. Quatre réglages de la section 4.
5. La carte est sur le tableau de bord, l’organisation a rempli sa page de réservation,
   et cette page s’ouvre sans compte.

## 9. Limites connues au 23 décembre 2026

- Le type d’activité, la devise, le fuseau horaire et la langue d’une organisation ne
  se changent sur aucune page accessible. Demandez à un développeur.
- Les choix d’intégration **Rôle par défaut des membres**, **Autoriser l’inscription
  libre**, **Notifications aux administrateurs** et les deux couleurs sont
  enregistrés, mais nous n’avons rien trouvé qui les utilise. La couleur qui compte
  est dans **Apparence**.

## 10. Documents liés

- [ZEB-PLT-UM-002](../../01-platform/ZEB-PLT-UM-002-platform-admin-manual.md) Manuel de
  l’administrateur de la plateforme (en anglais)
- [ZEB-PLT-TM-001](../../01-platform/ZEB-PLT-TM-001-configure-your-organization.fr.md)
  Configurer votre organisation
- [ZEB-OPS-SOP-001](../ZEB-OPS-SOP-001-organization-onboarding.md) Intégration d’une
  organisation (en anglais)
- [ZEB-OPS-TM-002](ZEB-OPS-TM-002-training-plan.fr.md) Plan de formation par rôle

## Historique des révisions

| Version | Date | Auteur | Modification |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Première version, essayée sur staging. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 0.2 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Partie 8 : les interrupteurs marchent aussi sur zebron.org (ZEB-PLT-RN-093). Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 0.3 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | La réservation commence avec le fuseau du pays ; les invitations envoyées se gèrent. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 0.4 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Les éléments publiés avec ZEB-PLT-RN-097 ne sont plus marqués « en cours d'essai ». Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 0.5 | 2026-12-25 | Équipe plateforme Zebron (rédigé avec Claude) | Partie 6 : la formule voulue par le demandeur. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.0 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Approuvé par le propriétaire de Zebron |
