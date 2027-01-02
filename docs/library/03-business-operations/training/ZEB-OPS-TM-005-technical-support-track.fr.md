---
id: ZEB-OPS-TM-005
title: "Formation des employés Zebron : Parcours assistance technique"
application: Business operations
type: Training workbook
version: 1.55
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

# Formation des employés Zebron : Parcours assistance technique

## 1. À qui s’adresse ce parcours

Aux employés qui répondent aux demandes d’assistance de Zebron. Terminez d’abord les
modules de [TM-003](ZEB-OPS-TM-003-application-modules.fr.md) : on n’explique pas ce
qu’on n’a pas utilisé. Anglais :
[ZEB-OPS-TM-005 (en)](ZEB-OPS-TM-005-technical-support-track.md).

À la fin, vous savez trier une demande, trouver le bon article, lire un code d’erreur,
régler les problèmes courants, transmettre les autres et protéger les données des
personnes.

## 2. Où arrivent les demandes

| Endroit | Ce qui arrive | Comment répondre |
| --- | --- | --- |
| **Admin → Support** | Les demandes adressées à Zebron par des personnes, des visiteurs et des organisations | Répondre dans la demande. **Répondre sur WhatsApp** apparaît si la personne a enregistré un numéro |
| **Admin → Contact Mailbox** | Les e-mails à contact@, support@, billing@ et partners@zebron.org, et le formulaire de contact | **Reply** : la réponse part de la boîte qui a reçu le message |
| Les demandes internes d’une organisation | Ce qu’un membre a envoyé à son organisation | Pas à nous, tant que l’organisation n’a pas choisi **Transmettre à l’assistance Zebron** |

Ordre de travail dans Admin → Support : **Urgent or high**, puis **Needs a reply**, puis
**Unassigned**. Attribuez-vous la demande avant de répondre, pour que deux personnes
n’écrivent pas au même client.

> Zebron n’annonce aucun délai de réponse. N’en promettez jamais. Dites ce que vous
> allez faire, et faites-le.

## 3. Les cinq étapes de chaque demande

1. **Sécurité.** Quelqu’un est-il en danger, de l’argent ou des données sont-ils
   menacés, beaucoup de personnes sont-elles bloquées ? Allez tout de suite à la
   section 8.
2. **À qui est cette demande ?** À Zebron, à l’organisation, ou à une entreprise
   extérieure (section 4).
3. **Comprendre.** Avez-vous ce qu’il faut ? Sinon, demandez tout en une seule fois :
   - l’adresse de la page et ce sur quoi la personne a appuyé ;
   - le message exact et son **code d’erreur**, ou une capture d’écran ;
   - la date et l’heure, et son pays ;
   - l’appareil et le navigateur (ou l’application installée) ;
   - l’e-mail du compte et le nom de l’organisation ;
   - si cela arrive à une personne ou à plusieurs.
4. **Chercher et essayer.** Cherchez dans les articles (section 5). Reproduisez le
   problème sur **staging** avec un compte de démonstration, jamais avec le compte de
   la personne.
5. **Répondre et clore.** Répondez dans sa langue, avec des étapes numérotées. Mettez
   le statut à jour.

| Statut | Quand l’utiliser |
| --- | --- |
| **Open** (Ouvrir) | Personne n’a commencé |
| **In progress** (En cours) | Vous, ou un développeur, y travaillez |
| **Waiting on requester** (En attente du demandeur) | Vous avez posé une question |
| **Resolved** (Résolue) | C’est réglé. Elle se ferme après 7 jours ; une réponse la rouvre |

**Quelle urgence ?**

| Priorité | Exemple |
| --- | --- |
| **Urgent** (Urgente) | Beaucoup de personnes bloquées, ventes ou données menacées, danger pour une personne |
| **High** (Élevée) | Une organisation ne peut pas faire son travail principal ; tout **Problème de sécurité** (jamais en dessous d’élevée) |
| **Normal** (Normale) | Une personne, une fonction, ou il existe un autre moyen |
| **Low** (Faible) | Une question, une suggestion, un détail d’affichage |

C’est la personne qui a choisi l’urgence. Corrigez-la si elle est fausse.

## 4. Qui doit répondre ?

| La demande concerne | Qui répond | Vous dites |
| --- | --- | --- |
| Le site Zebron, un compte, un bogue | L’assistance Zebron | Vous la traitez |
| Une date limite, une note, un horaire, l’accès à une application de l’organisation, un rôle | Les gestionnaires de l’organisation | « C’est votre organisation qui décide. » Montrez **Aide et assistance → Votre organisation** |
| Une offre sur un autre site | Cet employeur | « Postulez sur le site de l’employeur ; Zebron ne fait que l’afficher » |
| Le résultat d’une candidature sur Zebron, l’heure d’un entretien, une proposition | L’employeur | « Seul l’employeur peut répondre. » |
| Une clinique, une aide alimentaire ou un autre service affiché | Ce service | Donnez le contact de la page ; **Signaler un problème** si elle est fausse |
| Un achat au Marché ou dans Services | L’acheteur et le vendeur | Zebron ne prend aucun paiement ; vérifiez s’il y a fraude (situation 19) |
| De l’argent envoyé par MoMo ou Orange Money | L’opérateur | La personne appelle l’opérateur |

Ne changez jamais les rôles, les dates ou le contenu d’une organisation parce qu’un
membre le demande.

## 5. Trouver le bon article

1. Cherchez dans le **Centre de connaissances** avec les mots du **message affiché à
   l’écran**, pas avec la description de la personne. Les articles sont en anglais :
   cherchez avec les mots anglais.
2. Rien ? Prenez le nom de la fonctionnalité dans la
   [carte des fonctionnalités](ZEB-OPS-TM-001-feature-map.fr.md), qui indique la section
   du manuel.
3. Posez la question à **Demander de l’aide** comme le ferait la personne, et ouvrez
   ses **sources**. Ne copiez jamais sa réponse sans lire la source : elle peut être
   fausse.
4. N’envoyez un article que si la personne a le droit de le lire. Un membre ne peut pas
   ouvrir un article réservé aux administrateurs.
5. Pour une personne francophone, écrivez les étapes en français, avec les noms de
   boutons qu’elle voit en français (manuels en français :
   [organisations](../../01-platform/ZEB-PLT-UM-001-organization-admin-manual.fr.md),
   [membres](../../01-platform/ZEB-PLT-UM-003-member-guide.fr.md),
   [POS](../../02-applications/pos/ZEB-POS-UM-001-user-manual.fr.md)).

Aucun article ne contient la réponse que vous avez dû trouver ? Dites-le à la personne
qui tient le Centre de connaissances. La prochaine demande sera plus facile.

## 6. Les problèmes les plus fréquents

**Compte et connexion**

| Ce que dit la personne | Solution |
| --- | --- |
| « Connexion impossible. Vérifiez votre adresse e-mail et votre mot de passe. » | Il s’affiche pour tout échec de connexion. Vérifiez dans l’ordre : l’orthographe de l’e-mail, les majuscules du mot de passe, la connexion internet. Il n’y a que l’e-mail et le mot de passe, pas de connexion avec Google. Puis envoyez une réinitialisation |
| Mot de passe oublié | D’abord la personne : page de connexion, saisir l’adresse e-mail, **Mot de passe oublié ?** La page dit qu’un lien a été envoyé même si l’adresse n’a pas de compte. Pas d’e-mail : Admin → Users → le compte → **Reset Password** : un e-mail « Reset your Zebron password » part à l’adresse du compte. Regarder les indésirables. Article : « Creating a Zebron account and signing in » |
| L’e-mail de réinitialisation n’arrive pas | Est-ce le bon compte ? La limite d’e-mails du jour est-elle atteinte (Admin → Usage and costs) ? Ensuite, transmettez |
| « An account with this email address already exists » | La personne a déjà un compte : se connecter, ou réinitialiser |
| « J’étais connecté et la page de connexion s’ouvre » | Le navigateur n’a pas pu lire la connexion enregistrée (ordinateur très occupé). Zebron ouvre la page une deuxième fois tout seul. Demandez d’ouvrir l’adresse à nouveau avant de taper un mot de passe |
| « Accès partenaire indisponible. Missing or insufficient permissions. » alors que cela marchait avant | Un autre onglet Zebron a peut-être perdu sa connexion : fermer les autres onglets Zebron, attendre quelques secondes, **Réessayer**. Si le message reste, vérifiez l’adhésion de la personne |
| Changement d’adresse e-mail | D’abord la section 9 (vérifier l’identité), puis un administrateur de la plateforme la change dans Admin → Users. Cela change la connexion |

**Organisation et rôles**

| Ce que dit la personne | Solution |
| --- | --- |
| Le compte connecté ne correspond pas à l’adresse invitée | Se déconnecter, puis se connecter avec l’adresse invitée (**Utiliser un autre compte**) |
| L’invitation n’est plus disponible | Expirée ou annulée : l’organisation en envoie une nouvelle |
| « Je ne vois pas Administration » | Il faut être gestionnaire ou au-dessus. C’est l’organisation qui décide |
| Un nouveau rôle ne marche pas | Se déconnecter et se reconnecter |
| Un rôle retiré marche encore | Jusqu’à une heure sur les pages ouvertes. Urgent : transmettre pour désactiver le compte |
| L’organisation est suspendue | Les propriétaires et administrateurs voient la raison. Un administrateur de la plateforme vérifie Admin → Organizations |

**Apprentissage**

| Ce que dit la personne | Solution |
| --- | --- |
| Pas de certificat | Seul un examen final réussi en donne un |
| **Terminer et continuer** est gris | Une réponse du contrôle rapide n’est pas encore juste |
| La progression n’a pas pu être enregistrée | Recharger la page. Si cela se répète, transmettre |
| Une leçon est en anglais | La plupart des cours sont en anglais seulement ; les programmes en deux langues affichent **Lire en français** |
| Un fichier PowerPoint ne s’ajoute pas à **Mes documents** | Le message dit pourquoi, avec un code (ZPLT-DOC-001 à 007) : plus de 30 Mo, un mot de passe, un fichier endommagé, ou déjà 30 aujourd’hui. L’enregistrer en PDF et ajouter le PDF fonctionne toujours. Code 007 chez plusieurs personnes : transmettez-le à l’équipe technique |
| Pas de bouton **Donner votre avis** | La moitié des leçons doit être faite, dans la copie de cette langue. L’équipe du cours ne peut pas donner d’avis |
| « Vous seul voyez cet avis pour l’instant » | Zebron le lit d’abord. Un administrateur de la plateforme décide dans Admin → Reviews → Cours |
| « Retirez ce mauvais avis » | Jamais à cause des étoiles. L’équipe peut répondre ; insultes ou informations privées : **Signaler** |
| ZPLT-REV-001 à 004 | Recharger et réessayer. Si cela se répète, transmettre avec le code |
| « Vous pourrez donner votre avis sur ce vendeur après lui avoir écrit… » | La personne a écrit par WhatsApp ou téléphoné, a retiré l’article du message, ou n’a pas encore de réponse. Elle doit écrire depuis la page de l’article et attendre la réponse. Pour un service : **Contacter** sur sa page |

**Emplois et recrutement**

| Ce que dit la personne | Solution |
| --- | --- |
| Les offres d’un autre pays | Changer le pays en haut de la page |
| « Ce fichier dépasse 5 Mo. » | Enregistrer un PDF plus petit |
| « Vous avez déjà postulé à cette offre. » | Une candidature par offre. L’employeur a la première |
| **Aucun emploi enregistré pour vous pour l’instant** | L’employeur vérifie l’e-mail de la fiche ; l’e-mail de la personne doit être vérifié |

**L’application, le téléphone, la communauté**

| Ce que dit la personne | Solution |
| --- | --- |
| Une page ancienne, un affichage étrange | Appuyer sur **Recharger** quand une nouvelle version est prête, ou actualiser |
| Pas de notifications sur le téléphone | Les autoriser dans le navigateur ou le téléphone. iPhone : seulement dans l’application installée. Puis **Envoyer un test** |
| De l’anglais alors que le français est choisi | Ce que les gens écrivent reste tel quel. L’espace d’administration est presque tout en anglais. Sinon, notez la page et signalez-la |
| **En attente d’envoi** | Pas de connexion : cela partira tout seul. Ne pas se déconnecter avant, sinon c’est perdu |
| Micro ou caméra refusés | Cadenas à côté de l’adresse → autoriser |

## 7. Lire un code d’erreur

`ZPLT-EMP-002` a trois parties :

- **ZPLT** : l’application (`ZPLT` plateforme, `ZPOS` caisse, `ZINV` équipements et inventaire, `ZEDU` EduCore, en staging seulement).
- **EMP** : le domaine.
- **002** : le problème.

| Code | Signification | Première action |
| --- | --- | --- |
| ZPLT-EMP-001 | L’envoi du fichier ne s’est pas terminé | Choisir de nouveau le fichier |
| ZPLT-EMP-002 | Ni PDF ni image, ou plus de 10 Mo | Changer le format ou la taille |
| ZPLT-EMP-003 | Documents ou liste non chargés | Recharger ; se déconnecter et se reconnecter |
| ZPLT-EMP-004 | Document non enregistré | Seuls propriétaires et administrateurs ajoutent des documents ; réessayer |
| ZPLT-EMP-005 | Fichier impossible à ouvrir | Recharger ; un gestionnaire n’ouvre pas la paie ni l’identité |
| ZPLT-EMP-006 | Mon emploi non chargé | Recharger ; se déconnecter et se reconnecter |
| ZPLT-OFR-001 | Un champ de la lettre d’offre manque ou est faux | Corriger le champ indiqué |
| ZPLT-OFR-002 | Seuls propriétaires et administrateurs rédigent la lettre | Demander à l’un d’eux |
| ZPLT-OFR-003 | Pas au statut Offre d’emploi, ou pas encore de lettre | Mettre **Offre d’emploi**, ou enregistrer d’abord la lettre |
| ZPLT-OFR-004 | Lettre non chargée ou non enregistrée | Réessayer ; recharger |
| ZPLT-OFR-005 | La lettre ne peut pas partir par e-mail : limite du jour, expéditeur ou adresse | L’envoyer soi-même puis **Marquer comme envoyée** ; ou demain ; ou un autre expéditeur |
| ZPLT-OFR-006 | Le PDF ne peut pas afficher un caractère (entre crochets) | Le changer, ou **Imprimer ou enregistrer en PDF** |
| ZPLT-OFR-007 | E-mail non envoyé, ou lettre modifiée entre-temps | Appuyer encore sur Envoyer (jamais envoyé deux fois), ou rouvrir la lettre |
| ZPLT-INS-001 | Management dashboard indisponible | Attendre une minute, **Actualiser** |

Le détail de chaque code :
[catalogue des erreurs](../../01-platform/ZEB-PLT-ERR-001-platform-error-catalogue.md)
(en anglais). Ses étapes de diagnostic sont pour les développeurs ; vous utilisez « What
the person can do » (ce que la personne peut faire).

Beaucoup de messages n’ont pas encore de code : cherchez alors avec les mots exacts. Si
la première action échoue deux fois, transmettez avec le code.

## 8. Transmettre : quoi, à qui, comment

| Situation | À qui | Quand |
| --- | --- | --- |
| Personne en danger ; contenu sexuel avec un mineur ; menace crédible | **Propriétaire de Zebron** ; les numéros d’urgence à la personne | Tout de suite |
| Données personnelles vues par la mauvaise personne ; mot de passe ou clé exposés | **Propriétaire de Zebron** | Tout de suite |
| Zebron ou la caisse en panne ; connexion impossible pour beaucoup | **Responsable d’incident** (administrateur de la plateforme de service), qui prévient le propriétaire : [SOP-002](../ZEB-OPS-SOP-002-incident-management.md) | Tout de suite |
| Caisse dont les ventes ne partent pas | **Développeur**, en urgence | Tout de suite |
| Police, tribunal, avocat, journaliste | **Propriétaire de Zebron**. Ne répondez pas, n’envoyez aucune donnée | Le jour même |
| Publication, groupe, article, service ou personne signalés | **Modérateur** (administrateur de la plateforme) : [SOP-002 Confiance et sécurité](../../01-platform/ZEB-PLT-SOP-002-trust-safety-and-moderation.md) | Critique : tout de suite ; sinon le jour même |
| Prix, contrat, remboursement d’un don, partenariat | **Propriétaire de Zebron** | Jour ouvré suivant |
| Suspendre, fermer ou supprimer un compte ou une organisation | **Administrateur de la plateforme** ; le propriétaire pour une organisation | Après la section 9 |
| Un bogue que vous savez reproduire, ou première action échouée deux fois | **Développeur** | Le jour même |

**Ce que contient une bonne transmission** (note interne sur la demande)

```
Quoi :      une phrase
Qui :       une personne / une organisation / beaucoup
Page :      l’adresse
Étapes :    1. … 2. … 3. …
Attendu :   …     Vu : message exact, code d’erreur
Quand :     date, heure, pays
Appareil :  téléphone ou ordinateur, navigateur ou application
Essayé :    ce que vous avez fait, et le résultat ; reproduit sur staging : oui / non
Demande :   numéro
```

Puis dites à la personne : « J’ai transmis à notre équipe technique. Je vous écrirai ici
dès que j’ai des nouvelles. » Mettez **In progress**. Vous restez responsable de la
réponse.

## 9. Règles de confidentialité

1. **Ne demandez jamais un mot de passe ni un code**, et n’en acceptez jamais. Si
   quelqu’un en envoie un, dites-lui de le changer aussitôt et ne le répétez nulle part.
2. **Vérifiez qui écrit** avant de modifier ou de révéler quoi que ce soit : la demande
   doit venir de l’e-mail du compte ou d’une demande faite en étant connecté. Un numéro
   de téléphone ou un nom ne prouve rien.
3. **N’ouvrez que ce que la demande exige.** Pouvoir voir un CV, une pièce d’identité,
   un document de paie ou un groupe privé n’est pas une raison de l’ouvrir.
4. **Ne dites rien sur une autre personne :** ni si elle a un compte, ni qui a bloqué,
   ni qui a signalé, ni qu’un membre est « séparé » (separated member), ni les notes
   d’un employeur.
5. **Les données d’une organisation lui appartiennent.** Ne donnez pas à une
   organisation, ni à un membre, des informations sur une autre.
6. **Gardez les données dans Zebron.** Aucune donnée client dans un WhatsApp ou un
   e-mail personnel, ni dans un outil d’IA extérieur. **Répondre sur WhatsApp** sert à
   répondre, pas à recevoir des documents.
7. **Captures d’écran :** cachez noms, e-mails et numéros avant de les partager. La
   formation n’utilise que des images de staging.
8. **Notes internes :** des faits seulement. Écrivez comme si la personne pouvait les
   lire.
9. **Ne testez jamais avec un vrai compte** et ne vous connectez jamais à la place de
   quelqu’un.
10. **Supprimer un compte :** confirmez par écrit ce qui sera supprimé et que c’est
    définitif. Si la personne est propriétaire d’une organisation, la propriété est
    d’abord transférée.
11. **Une fuite, même par votre erreur, se dit tout de suite** (section 8). La cacher
    est la seule faute grave.

## 10. Écrire la réponse

- Première ligne : vous avez compris. Ensuite : la solution, ou la prochaine étape.
- Des étapes numérotées, une action chacune, avec le nom exact des boutons.
- Une question à la fois, sauf dans la première demande de détails.
- Dites ce qui n’est pas possible, et ce que la personne peut faire à la place.
- N’accusez jamais la personne, l’organisation ou un collègue. Ne promettez jamais une
  date ni une fonctionnalité.

**Modèle**

> Bonjour {prénom},
> {Ce que vous avez compris, en une phrase.}
> 1. {Étape}
> 2. {Étape}
> Vous devez alors voir {résultat}. Sinon, répondez ici avec une capture d’écran.
> {Votre prénom}, Assistance Zebron

## 11. Questions sur le Management dashboard

On peut vous demander des chiffres. Suivez d’abord le module 16.

| Question | Où |
| --- | --- |
| Combien de visites aujourd’hui ? | Période → **1 jour (aujourd’hui)** ; une visite apparaît après environ 2 minutes. Les jours sont en UTC |
| Entre deux dates ? | Période → **Dates au choix…** → **Appliquer** (366 jours au plus) |
| Cette année est-elle meilleure que la précédente ? | Widget **Comparer des périodes** : **Personnaliser → ⋮ → Paramètres** |
| Qui s’est inscrit ? | Inscriptions → **Voir les enregistrements** → **Afficher plus** |
| Qui a visité ? | Personne ne peut le savoir : les visites sont anonymes. **Voir les jours** donne des nombres |
| Pourquoi « — » ? | Rien à comparer, ou le comptage n’a pas pu se faire |
| Zebron est-il lent ? | Widgets de vitesse : vert, orange, rouge |

**Voir les enregistrements** montre des noms : ne les copiez ni dans un message ni dans
une présentation.

### Questions sur les abonnements

Aucun vrai client n’en a encore. L’assistance n’enregistre jamais un
paiement : transmettez-le à un administrateur de la plateforme, avec le numéro de la
facture et la référence.

| Question | Réponse |
| --- | --- |
| J’ai payé et je vois encore À payer | Zebron enregistre les paiements à la main. Demandez le numéro de la facture, le jour et la référence |
| Nos applications sont en pause | La facture n’est pas payée plus de 7 jours après le jour du paiement. Rien n’est supprimé ; elles reviennent quand le paiement est enregistré |
| Où est mon reçu ? | **Administration → Contrat et facturation → Factures et reçus** |
| Puis-je payer dans Zebron ? | Non. Payez comme indiqué sous **Comment payer** |
| On me demande de payer à un autre numéro | Ne payez pas. Seul compte ce qui est écrit dans Contrat et facturation. Prévenez Zebron |

### Questions sur Équipements et inventaire

Pour les organisations où Zebron l’a activé :

| Question | Réponse |
| --- | --- |
| Je ne vois pas Équipements et inventaire | Le propriétaire de l’organisation le demande dans **Contrat et facturation → Applications**. Un membre ne voit que **Mes équipements** |
| Qui a l’ordinateur DS-LAP-0001 ? | Seuls les gestionnaires et au-dessus le voient. Ne le dites à personne d’autre |
| Introuvable dans cette organisation (ZINV-TAG-002) | Scannez encore, ou tapez l’étiquette. Un gestionnaire peut ajouter l’élément |
| Étiquette d’une autre organisation (ZINV-TAG-003) | Normal : rien n’est montré à son sujet. Ne dites jamais quelle organisation |
| La caméra ne démarre pas (ZINV-TAG-004) | Autorisez la caméra pour le site, ou tapez l’étiquette |
| Les étiquettes ne tombent pas en face de la planche | Imprimez à 100 %, sans « ajuster à la page » ; A4, 3 × 8, 70 × 37 mm |
| L’étiquette sortie de l’imprimante de caisse s’est effacée | Le papier de caisse s’efface et ne colle pas. Réimprimez-la (**Remplacer une étiquette abîmée**) sur une planche A4 |
| Supprimer un élément ajouté par erreur | Impossible. Corrigez-le, ou un administrateur le met hors service |
| La personne est partie et la liste reste ouverte | Un élément n’est pas repris, ou une licence n’est pas libérée : **Retours** |
| La valeur comptable est-elle bonne pour les impôts ? | C’est une estimation de gestion. Leur comptable décide |

**Stock, comptages et remboursements**, pour les organisations avec Équipements et
inventaire (les remboursements aussi avec Zebron POS seul) :

| Question | Réponse |
| --- | --- |
| Des réponses sont encore sur ce téléphone (ZINV-CNT-002) | Se connecter à internet et attendre **Tout est enregistré et envoyé.** **Ne leur dites jamais de se déconnecter de leur compte ni d’effacer le navigateur** : les réponses seraient perdues |
| Ce comptage est clos (ZINV-CNT-001) | Un gestionnaire l’a terminé ou annulé. **Continuer à compter** rouvre un comptage terminé tant qu’il n’est pas approuvé |
| Un écart apparaît pour un article vendu à l’instant | Une caisse est-elle hors ligne ? Remettez-la en ligne, puis **Recalculer** avant d’approuver |
| Le stock est sous zéro | On a vendu plus que ce qui est enregistré, souvent une livraison non saisie. Regardez **Ce qui s’est passé à …** |
| Seulement … en stock ici (ZINV-STK-003) | On retire plus que ce qui est enregistré. Comptez ou corrigez d’abord |
| Une livraison a été mal enregistrée | Rien ne se supprime. **Corriger le stock** |
| Le remboursement est refusé (ZINV-RFD-004) | La vente est encore sur une caisse hors ligne. Remettez cette caisse en ligne |
| Vous ne pouvez pas utiliser la caisse (ZPOS-DEV-001) | Un gérant coche **Peut utiliser la caisse** sur sa ligne dans **Personnel et accès** |
| Cet appareil n’est pas encore une caisse (ZPOS-DEV-002) | Un gérant se connecte sur cet appareil et l’approuve. Aucun gérant ne peut venir : un administrateur ou le propriétaire utilise **⋮ → Caisses → Désactiver le contrôle**. **Ne faites jamais effacer le navigateur** : les ventes non envoyées seraient perdues |
| Cette caisse est maintenant sur un autre appareil, ou cet appareil est bloqué (ZPOS-DEV-003, 004) | **⋮ → Caisses** dit qui l’a fait et quand. Laissez l’ancien appareil en ligne jusqu’à l’envoi de ses ventes. Autres numéros : ZEB-POS-ERR-001 |
| Les reçus commencent soudain par C1B-000001 | C’est voulu : la caisse a changé d’appareil |
| Un ticket **Caisse C1, … : imprimante** | Envoyé depuis la caisse. Lisez **Pouvez-vous encore vendre ?**, puis les ventes refusées et la dernière erreur (ZEB-POS-ERR-001). Refusées au-dessus de 0 : section 8, et **personne ne vide le navigateur**. L’imprimante ou l’internet du magasin concerne son gestionnaire |
| « Mon signalement n’est jamais arrivé » | **Ventes non envoyées → Signalements non envoyés** sur cette caisse : il attend internet ou son auteur, ou le magasin a atteint 10 par heure. **Envoyer maintenant** |
| **Performance** diffère du rapport Z | Choisissez le même jour et la même caisse. Les ventes arrivées après la clôture font la différence : la liste le dit. Sinon, transmettez avec le magasin, le jour et les deux totaux |
| **Performance** affiche « pas de comparaison » | C’est voulu : pas de chiffres à toutes ces dates |
| Les dernières ventes manquent dans **Performance** | Elle s’arrête à la dernière heure pleine. Pour les suivantes : le **Journal**. Une caisse est-elle hors ligne ? Remettez-la en ligne |
| Le **Journal**, **Mobile money** ou **Clôturer la journée** montre d’autres heures que mon téléphone | C’est voulu : ce sont celles du magasin. La page le dit en bas. Les reçus montrent l’heure de l’appareil qui les imprime |
| Une photo ne s’affiche pas sur une caisse | Cette caisse est-elle en ligne ? Elle télécharge les photos quelques secondes après son ouverture et réessaie après quelques minutes. Si aucune caisse ne la montre, ouvrez le produit : une photo a-t-elle été ajoutée ? Vendre n’en a jamais besoin |
| La photo est refusée (ZINV-STK-016) | Une autre image JPEG, PNG ou WebP. Une photo prise avec l’appareil du téléphone convient |
| Où changer la photo ou les noms ? (ZINV-STK-017) | Produit lié au catalogue : **Équipements et inventaire → Stock**. Non lié : la caisse, **Produits** |
| La caisse montre un produit dans la mauvaise langue | Le produit a un seul nom. Un gérant ajoute l’autre |
| Le stock n’est pas la somme de ce qui s’est passé | À transmettre en urgence, avec l’article et le lieu. Ne le corrigez pas d’abord |

**Carte et demandes sur les équipements :**

| Question | Réponse |
| --- | --- |
| Signaler un problème est refusé (ZINV-TKT-003) | L’élément n’est plus au nom du membre. Rechargez **Mes équipements** ; il peut écrire une demande sans l’élément |
| Rien n’est touché, mais le magasin est arrêté | Personne n’a relié les éléments. Un membre du personnel ajoute les relations |
| La carte ne montre pas tout | Elle s’arrête à 150 éléments et 25 liens par élément. **Centrer ici** sur un autre élément, ou ouvrir sa page |
| Je ne vois pas les personnes sur la carte | Seuls les gestionnaires et au-dessus les voient |
| Impossible de lier un onzième élément (ZINV-TKT-002) | 10 au plus par demande. Ouvrez une deuxième demande |
| Une demande nous arrive avec un équipement | Vous ne voyez que les noms. Demandez le reste au gestionnaire de l’organisation ; ne demandez jamais l’accès à son registre |

**Demandes d’achat, bons de commande et livraisons** :

| Question | Réponse |
| --- | --- |
| Ma demande ne part pas (ZINV-REQ-003) | Personne d’autre ne peut approuver ce montant. Un administrateur change **Règles → Approbations**, ou donne le rôle à quelqu’un. Un propriétaire seul utilise **Stock → Réceptionner du stock** |
| Ma demande attend depuis des jours | Ouvrez-la : **Approbation** dit qui elle attend. Zebron envoie une notification et pas de rappel ; demandez à cette personne |
| Je suis gestionnaire et je ne peux pas approuver (ZINV-REQ-001, -002, -006, -008) | C’est sa propre demande, au-dessus de sa limite, pour un rôle plus élevé, ou pour un autre lieu. Le message le dit |
| Le fournisseur n’a pas reçu le bon | Zebron ne l’envoie pas. Téléchargez le PDF et envoyez-le |
| Modifier un bon émis | Impossible. **Annuler le bon de commande** si rien n’est arrivé, puis commander de nouveau depuis la demande |
| Le total du bon est refusé (ZINV-PO-004) | Il dépasse ce qui a été approuvé. Baissez-le ou faites une nouvelle demande |
| Pas de TVA sur le PDF | Zebron ne la calcule pas. Écrivez-la dans les conditions |
| Une mauvaise quantité a été reçue | Une livraison ne se modifie jamais. **Corriger le stock** |
| La livraison est enregistrée deux fois | À transmettre en urgence avec les numéros des livraisons (RC-…) et du bon |

**Service d’aide** :

| Ils disent | Réponse |
| --- | --- |
| Je ne vois pas **Service d’aide** | Il est pour les gestionnaires et au-dessus. Tout le monde trouve **Demander un service** sous **Demandes** |
| Il n’y a aucun service à demander | Un gestionnaire les ajoute : **Service d’aide → Services** |
| Une demande n’est pas dans les délais de réponse | Le Support Zebron y répond, ou elle était fermée avant l’activation. Seules comptent les demandes auxquelles l’organisation répond elle-même |
| La demande est en retard alors que nous avons répondu | Une note interne n’est pas une réponse ; et il y a un second délai, jusqu’à **Résolu** |
| Mon changement attend et personne ne peut l’approuver (ZINV-CHG-003) | Un administrateur change **Règles → Service d’aide**, ou donne le rôle à quelqu’un |
| ZINV-CHG-004 en approuvant | Des liens ont changé depuis l’envoi. Lire la nouvelle liste, approuver de nouveau |
| Le problème est résolu, les demandes sont encore ouvertes | C’est voulu : répondre à chaque personne |
| Une demande n’a pas pu être envoyée, et vous pensez aux délais de réponse | Ils ne bloquent jamais une demande. Chercher l’erreur de la demande elle-même |

**Rappels, règles automatiques, factures, objets trouvés** :

| Question | Réponse |
| --- | --- |
| Je n’ai pas reçu de rappel par e-mail | Les rappels sont seulement dans Zebron : une notification chaque matin, et **Rappels** |
| Les règles se sont arrêtées (ZINV-AUT-002) | Plus de 500 exécutions aujourd’hui. Elles reprennent demain. Un administrateur ajoute des conditions à la règle la plus active : **Ce que les règles ont fait** |
| Personne n’a su que le serveur partait en réparation | Le service est-il relié au serveur ? A-t-il un **Responsable** avec un compte Zebron dans l’organisation ? |
| La règle n’a préparé aucune demande d’achat | Le produit a besoin d’un prix d’achat et d’un lien avec le catalogue. La personne qui a enregistré la règle doit toujours être gestionnaire ou plus |
| La facture est refusée (ZINV-INV-002) | Ce numéro est déjà enregistré pour ce fournisseur : ouvrez le bon cité dans le message |
| La facture ne correspond pas | La page dit pourquoi. Livraison à venir : **Vérifier à nouveau** plus tard. Sinon un administrateur décide |
| La valeur comptable est-elle bonne pour les impôts ? | Non, c’est une estimation |
| Quelqu’un a trouvé un objet et écrit à Zebron | Ne dites pas à qui il est. Demandez de scanner à nouveau l’étiquette, ou transmettez au propriétaire de l’organisation |

### Questions sur EduCore (staging seulement)

EduCore n’est pas sur zebron.org. Si un client le demande : il n’est pas encore proposé ;
transmettez le contact au propriétaire de Zebron.

| Question | Réponse |
| --- | --- |
| Je suis administrateur et je ne vois aucun élève (ZEDU-ACC-002) | Normal. Il faut un rôle dans l’école : le propriétaire ou le chef d’établissement le donne dans **Paramètres → Personnes** |
| Je suis enseignant et je ne vois aucune classe | Le chef d’établissement coche les classes de cette année scolaire |
| Le matricule est déjà utilisé (ZEDU-PUP-002) | Laissez-le vide, ou corrigez-le. Les élèves partis gardent le leur |
| Je suis enseignant et Notes dit que mon rôle ne le permet pas (ZEDU-ACC-002) | Le chef d’établissement ouvre l’enseignant dans **Paramètres → Personnes** et appuie sur **Enregistrer** |
| Je ne peux pas changer une note (ZEDU-MRK-002) | Le trimestre est clôturé. Le chef d’établissement le rouvre, avec une raison. L’assistance ne change jamais une note |
| Une note est fausse sur un bulletin imprimé | Le chef d’établissement rouvre le trimestre avec une raison, la note est corrigée, le trimestre clôturé et la classe publiée de nouveau : version 2. L’assistance ne change jamais un bulletin |
| Les annonces, les clubs ou la bibliothèque sont vides sur l’Accueil (EduCore) | Rien n’est encore saisi. Le propriétaire, le chef d’établissement ou le secrétaire le fait dans **Vie de l’école** |
| Discipline et conduite dit « Aucun règlement publié pour le moment. » (EduCore) | Les règles viennent de **À propos de notre école → Règlement intérieur**. Le propriétaire, un administrateur ou un rédacteur désigné en écrit une par ligne et appuie sur **Publier** ; un brouillon ne s’affiche pas |
| Le code d’un parent ne marche pas (ZEDU-POR-002, EduCore) | Vérifier le code et le matricule sur le papier, puis une nouvelle invitation de l’école. Ne jamais demander le code, ne jamais dire lequel des deux est faux |
| Un parent attend après avoir saisi le code (ZEDU-POR-005, EduCore) | Le secrétariat confirme dans **Élèves → Liens à confirmer**. L’assistance ne confirme jamais |
| Un parent demande pourquoi il ne voit plus son enfant (ZEDU-POR-004, -011, EduCore) | Seule l’école décide. Ne dites pas pourquoi ; envoyez-le au secrétariat |
| Un parent ne voit pas le nouveau bulletin (EduCore) | Le chef d’établissement appuie sur **Montrer aux parents** dans **Notes → Bulletins**, à nouveau après chaque version |
| Un bloc manque sur Accueil (staging seulement) | L’école a organisé sa page : le propriétaire ou le chef d’établissement ouvre **Organiser cette page** et regarde **Qui le voit**. Un bloc sans rien à montrer est caché au personnel |
| Frais de l’année scolaire n’est pas à jour | Le calcul se fait au plus une fois par heure ; l’heure est sous les chiffres. **Qui doit** est toujours à jour |
| Où l’école écrit-elle sa mission et sa vision ? | **À propos de notre école**, sur le tableau de bord et dans les onglets d’EduCore. Le propriétaire, les administrateurs et les rédacteurs désignés l’écrivent |
| Le personnel ne voit pas ce qui est écrit dans À propos de notre école | C’est un brouillon : le rédacteur appuie sur **Publier**. Ou la section est masquée ou réservée aux rédacteurs, ou toute la page est désactivée (**Montrer cette page au personnel**) |
| Mon stock a disparu, ou mes chiffres sont faux, et il y a une bande jaune | La personne est dans la démo. **Aller à mon organisation**. Ce qui a été saisi dans la démo ne peut pas être déplacé |
| La caisse de démo affiche ZPOS-DEM-001, 002 ou 003 | 001 : mauvaise adresse ; utiliser le bouton sous le message. 002 : la démo est désactivée, ou le personnel n’y a pas accès. 003 : attendre une minute, puis recharger |
| Mes ventes d’exercice ont disparu de la caisse de démo | Quelqu’un a choisi **Recommencer** ou **Désactiver**. Demander si l’écran avait la bande jaune. Sans la bande, c’est la vraie caisse : à traiter en urgence |
| Le lien d’une boutique dit qu’elle ne prend pas de commandes (staging seulement) | Le gérant n’a pas coché **Recevoir des commandes**, ou Zebron a désactivé les commandes en ligne |
| Un client ne peut pas envoyer sa commande (staging seulement) | Le message dit pourquoi, avec un numéro ZORD-… (ZEB-PLT-ERR-001) : fermée ou en pause, produit parti, prix changé, 3 commandes en cours, bloqué par la boutique. Rien n’a été commandé |
| Une commande a disparu avant la réponse de la boutique (staging seulement) | Pas de réponse en 15 minutes d’ouverture : **Commandes terminées**. Vérifier que les gérants reçoivent les notifications |
| Le code du client est refusé (staging seulement) | Il le relit dans **Mes commandes**. Seul le client le voit ; l’assistance ne peut pas le donner |
| Un client veut être remboursé d’une commande (staging seulement) | Zebron n’a rien encaissé. La boutique et le client s’arrangent |
| La démo affiche ZPLT-DEM-002, 003 ou 004 | 002 : attendre une minute. 003 : **Activer** de nouveau. 004 : la démo est désactivée dans le Control Center |
| La démo n’a pas d’école, ou un parent ne peut pas y être invité (EduCore, staging seulement) | Pas d’école : la démo est plus ancienne ; **Administration → Démo → Recommencer**. Inviter est toujours refusé dans une démo (ZPLT-DEM-001) |
| Je ne peux pas modifier À propos de notre école (ZPLT-ABT-001) | Le propriétaire ou un administrateur désigne la personne dans **Qui peut modifier cette page** |
| Je ne vois pas la carte **Mon travail** | Il faut le rôle Personnel ou un rôle supérieur dans cette organisation |
| Un collègue n’est pas dans la liste quand je donne une tâche | La personne est membre, pas personnel. Un gestionnaire lui donne le rôle Personnel, si elle y travaille |
| Mon travail affiche « Lecture impossible pour le moment » | Une application n’a pas répondu ; le reste est complet. Si cela dure, transmettez avec le nom affiché |
| Personnel : je ne vois aucun rendez-vous (« Votre courriel de connexion n’est associé à aucune personne de l’équipe ») | Un gestionnaire ouvre l’engrenage de **Rendez-vous** → **Personnel**, clique sur **Nom** et choisit la personne : son courriel de connexion est rempli. Puis **Enregistrer**. Absente de la liste ? Il lui faut le rôle Personnel dans l’organisation |
| Personnel : pas de rappel avant mon rendez-vous | Il vient 15 à 20 minutes avant, seulement pour un rendez-vous **confirmé**, à la personne réservée, et plus après **Arrivé**. Vérifiez le courriel dans **Personnel** et que la personne a toujours le rôle Personnel. Sur le téléphone : notifications activées, **Réservations** activé |
| Il n’y a pas de bouton **Publier** | Le trimestre est ouvert, ou rien n’a changé depuis la dernière version |
| Supprimer un élève | Impossible à l’écran. **Marquer comme parti**, raison **Ajouté par erreur** |
| Un enseignant voit une autre classe | Transmettez en urgence (sécurité), avec l’école et la classe, sans noms d’élèves |

### Questions sur Tu gardes ou tu risques ? (fermé tant que ses questions ne sont pas vérifiées)

| Question | Réponse |
| --- | --- |
| Ma connexion a coupé et j’ai perdu | Le chronomètre est sur le serveur et continue. L’assistance ne peut rendre ni partie ni points |
| J’ai fermé la page pendant le choix. Mes points sont perdus ? | Non. Ils sont gardés et comptent dans le classement |
| Je ne peux pas commencer une quatrième partie (ZPLT-RSK-006) | Trois parties par jour. Le nouveau jour commence à minuit, heure du Cameroun |
| « Ce jeu est réservé aux personnes de 15 ans et plus » (ZPLT-RSK-004) | L’âge donné une fois reste. L’assistance ne le change pas |
| J’ai des points à chaque partie, pourquoi mon total est-il plus bas ? | Seule la meilleure partie de chaque jour compte, et les quatre meilleurs jours de la semaine |
| J’ai déjà vu cette question | Après environ dix jours de jeu quotidien, les questions faciles commencent à revenir |
| Que puis-je gagner ? | Une place dans le classement. Les points ne valent pas d’argent |
| Une question est fausse | **Signaler cette question**, sous la réponse. Prévenez un administrateur de la plateforme le jour même |

### Questions sur le Quiz de la semaine

| Question | Réponse |
| --- | --- |
| Je me suis trompé, je veux répondre encore (ZPLT-QUZ-005) | Un seul essai pour tout le monde. L’assistance ne peut pas le rouvrir |
| J’ai envoyé mes réponses et je ne vois pas de score | Personne ne voit de score avant la fermeture. Il apparaît environ 10 minutes après |
| Une question est fausse | **Signaler cette question**, sous la question, après la fermeture du quiz. Prévenez un administrateur de la plateforme le jour même |
| « Ce quiz vient d’être corrigé » (ZPLT-QUZ-053) | Rien n’a été envoyé. La page montre maintenant les questions corrigées : il faut les relire et répondre |
| Combien de bonnes réponses donnent le badge ? | La page du quiz le dit, avant les questions. Cela peut changer d’un quiz à l’autre |
| Où est mon prix ? | Les prix ne sont pas activés. Dites-le, sans promettre de date |
| Pourquoi ne puis-je pas choisir un numéro (ZPLT-QUZ-017) ? | Il faut avoir tout juste, 15 ans ou plus, vivre au Cameroun et ne pas faire partie de l’équipe Zebron. Le badge reste |
| Mon numéro est utilisé par un autre compte (ZPLT-QUZ-011) | Un compte par numéro. Transmettez ; ne dites jamais à qui est le compte |
| Qui se cache derrière ce pseudo ? | Ne le dites jamais. Un pseudo se signale avec le drapeau à côté |
| Mon compte est en cours de vérification (ZPLT-QUZ-018) | Transmettez à un administrateur de la plateforme, sans deviner la raison |
| J’appuie sur **Quiz** et je vois une liste | Deux quiz ou plus sont ouverts. Appuyez sur **Jouer** à côté d’un quiz ; **Terminé** veut dire qu’il y a déjà répondu |
| Le sponsor voit-il mes réponses ? | Non. Un sponsor reçoit seulement des totaux, jamais de noms, de réponses ni de scores |
| Pourquoi ma série n’a-t-elle pas augmenté ? | Seul le Quiz de la semaine compte. Un autre quiz donne son propre badge |

## 12. Mises en situation

Cachez la réponse, décidez à voix haute (sécurité, qui répond, priorité, prochaine
étape), puis comparez. Tous les noms sont inventés.

### 1. Mot de passe oublié

**Demande (visiteur) :** « Je n’arrive plus à entrer dans mon compte, j’ai oublié mon mot
de passe. »

**Tri :** Zebron, Compte et connexion, normale.

**D’abord :** la personne a-t-elle essayé **Mot de passe oublié ?** sur la page de
connexion ? Sinon, expliquez-lui. Si aucun e-mail n’est arrivé, faites-le pour elle :

**Réponse modèle :** « Bonjour Awa, je viens d’envoyer un e-mail intitulé *Reset your
Zebron password* à l’adresse de votre compte. Ouvrez-le et choisissez un nouveau mot de
passe. Si vous ne le voyez pas dans quelques minutes, regardez dans les indésirables. Ne
nous envoyez jamais votre mot de passe. »

**Vous faites :** vérifiez que l’e-mail de la demande est celui du compte, puis Admin →
Users → **Reset Password**. L’e-mail ne part qu’à l’adresse du compte : c’est sans
danger même si quelqu’un d’autre a demandé.

### 2. « Je n’ai plus cette adresse e-mail »

**Demande :** « Mon ancien e-mail est fermé. Mettez mon compte sur cette nouvelle
adresse. »

**Tri :** Zebron, Compte et connexion, élevée : c’est ainsi qu’on vole un compte.

**Réponse modèle :** « Bonjour Paul, je peux vous aider, mais je dois d’abord être sûr
que ce compte est à vous. Êtes-vous encore connecté sur un téléphone ou un ordinateur ?
Si oui, ouvrez une demande depuis cet appareil (votre profil → Demandes d’assistance) et
indiquez la nouvelle adresse. Nous n’avons jamais besoin de votre mot de passe. »

**Vous faites :** ne changez rien sur la foi d’un e-mail. Avec une demande faite en étant
connecté, transmettez à un administrateur de la plateforme. Sinon, demandez au
propriétaire de Zebron comment vérifier.

### 3. L’invitation est pour une autre adresse

**Demande :** « J’ai cliqué sur l’invitation de mon école et on me dit que le compte
connecté ne correspond pas. »

**Tri :** Zebron peut expliquer ; normale.

**Réponse modèle :** « Bonjour Brice, l’invitation a été envoyée à une autre adresse que
celle de votre connexion. 1. Appuyez sur **Utiliser un autre compte**. 2. Connectez-vous
avec l’adresse qui a reçu l’e-mail, ou créez un compte avec elle. 3. Appuyez sur
**Accepter l’invitation**. Pour garder votre adresse actuelle, demandez à votre école
d’inviter celle-là. »

**Vous faites :** ne dites pas quelle adresse a été invitée ; la personne a l’e-mail.

### 4. « Mettez-moi gestionnaire »

**Demande :** « Je suis le nouveau responsable de mon entreprise, donnez-moi le rôle de
gestionnaire. »

**Tri :** à l’organisation. Normale.

**Réponse modèle :** « Bonjour Carine, c’est votre organisation qui donne les rôles, pas
Zebron. Demandez à un propriétaire ou un administrateur : il ouvre **Administration →
Personnel et accès** et utilise le menu **Rôle** à côté de votre nom. C’est immédiat ;
sinon, déconnectez-vous et reconnectez-vous. »

**Vous faites :** ne changez jamais le rôle. Si la personne dit que plus personne ne peut
le faire, transmettez à un administrateur de la plateforme, qui vérifie le dossier de
l’organisation.

### 5. Un employé renvoyé a encore accès

**Demande (propriétaire, urgente) :** « J’ai retiré quelqu’un il y a une heure et il lit
encore nos pages ! »

**Tri :** Zebron, sécurité, urgente.

**Réponse modèle :** « Bonjour, je m’en occupe tout de suite. Une page déjà ouverte peut
garder l’ancien accès jusqu’à une heure. Nous demandons le blocage immédiat du compte.
Confirmez ici l’e-mail de la personne, s’il vous plaît. »

**Vous faites :** vérifiez que le demandeur est propriétaire ou administrateur et que la
personne apparaît désactivée. Transmettez aussitôt à un administrateur de la plateforme
pour désactiver le compte. Rappelez que cela bloque la personne sur tout Zebron :
l’administrateur décide et rétablit ensuite.

### 6. Organisation suspendue

**Demande :** « Toute notre équipe voit que l’organisation est suspendue. Nous perdons de
l’argent. »

**Tri :** Zebron, urgente, mais ce n’est pas un bogue.

**Réponse modèle :** « Bonjour Monsieur Talla, vos données sont en sécurité. La raison est
affichée sur cette page pour vos propriétaires et administrateurs. Je transmets votre
demande à la personne qui peut la revoir, et je vous écrirai ici. »

**Vous faites :** lisez la raison dans Admin → Organizations. Ne réactivez pas, et ne
dites pas la raison à un simple membre. Transmettez au propriétaire de Zebron.

### 7. Demande d’organisation en attente

**Demande :** « Nous avons fait la demande pour notre association la semaine dernière.
Rien. »

**Tri :** Zebron, suivi des organisations, normale.

**Réponse modèle :** « Bonjour, ouvrez **Voir le statut de la demande** : l’étape en cours
y est affichée. Si c’est un *brouillon*, choisissez **Envoyer la demande**. Si elle est
*Envoyée* ou *En cours d’examen*, nous l’avons bien, et j’ai prévenu l’équipe. »

**Vous faites :** regardez Admin → Organizations → Applications. Si elle reste sur
Approved ou Provisioning, transmettez : l’installation s’est arrêtée et un administrateur
de la plateforme utilise **Recover Provisioning**.

### 8. Pas de certificat

**Demande :** « Cours à 100 % et pas de certificat ! »

**Tri :** Zebron, normale.

**Réponse modèle :** « Bonjour Fatou, bravo d’avoir terminé les leçons. Le certificat
vient après l’**examen final**. Ouvrez le cours, lancez l’examen final à la fin, et une
fois réussi, le certificat est dans **Mon apprentissage**. »

**Vous faites :** vérifiez d’abord que ce cours a un examen final. S’il n’en a pas,
dites-le : il ne donne pas de certificat.

### 9. Trois échecs à la certification

**Demande :** « Je suis bloqué à l’examen. Donnez-moi encore un essai, s’il vous plaît. »

**Tri :** Zebron, normale. La règle est la même pour tous.

**Réponse modèle :** « Bonjour Éric, après 3 essais il faut attendre 7 jours, puis vous
pouvez recommencer. Profitez-en : **Réviser avec les cartes mémoire**, sur la page de
chaque cours, reprend les questions. Je ne peux pas raccourcir l’attente, mais je suis là
si une leçon n’est pas claire. »

**Vous faites :** aucune exception. Transmettez seulement si le compteur semble faux.

### 10. Une date limite à déplacer

**Demande (envoyée à Zebron) :** « J’étais malade, pouvez-vous repousser mon devoir à
vendredi ? »

**Tri :** à l’organisation. Normale.

**Réponse modèle :** « Bonjour Nadège, j’espère que vous allez mieux. C’est votre
organisme de formation qui fixe les dates. Écrivez-lui : **Aide et assistance → Ouvrir
une demande → Votre organisation**. Le travail déjà fait reste enregistré. »

**Vous faites :** passez en résolue. N’écrivez pas vous-même à l’enseignant.

### 11. Les offres du mauvais pays

**Demande :** « J’habite Yaoundé et je ne vois que des emplois en Amérique. »

**Tri :** Zebron, normale.

**Réponse modèle :** « Bonjour Serge, appuyez sur le bouton du pays et de la langue en haut
de la page, ouvrez **Pays** et choisissez **Cameroun**. Sur un téléphone, il est dans
**⋯** en bas. Vous verrez alors les offres du Cameroun. Rien ne vous convient
aujourd’hui ? **Mes emplois → Nouvelle alerte** vous écrit quand une offre arrive. »

**Vous faites :** passez en résolue.

### 12. « Est-ce que je suis pris ? »

**Demande :** « J’ai postulé il y a deux semaines sur Zebron. C’est toujours en cours
d’examen. Qu’ont-ils décidé ? »

**Tri :** à l’employeur. Normale.

**Réponse modèle :** « Bonjour Rose, ce statut veut dire que l’employeur regarde votre
candidature. Lui seul décide, et Zebron ne connaît pas le résultat avant vous. Suivez-la
dans **Mes emplois → Mes candidatures**. Si vous êtes invitée à un entretien, vous
recevrez un e-mail. »

**Vous faites :** ne regardez et ne citez jamais les notes ni le statut détaillé de
l’employeur. Pour un poste chez Zebron même, transmettez à l’équipe emplois.

### 13. CV refusé

**Demande :** « Impossible d’envoyer mon CV, on me demande un PDF ou un Word. Je l’ai pris
en photo. »

**Tri :** Zebron, élevée si la date limite est aujourd’hui.

**Réponse modèle :** « Bonjour Ibrahim, le CV doit être un fichier PDF ou Word de 5 Mo au
plus. Sur votre téléphone, ouvrez la photo, choisissez **Imprimer**, puis **Enregistrer en
PDF**. Revenez à l’offre, appuyez sur **Choisir un fichier** et prenez le PDF. »

**Vous faites :** n’acceptez pas le CV par e-mail pour l’envoyer à sa place.

### 14. L’employée ne voit pas son contrat

**Demande :** « Mon patron dit que mon contrat est sur Zebron. Je vois *Aucun emploi
enregistré pour vous pour l’instant*. »

**Tri :** d’abord l’employeur ; normale.

**Réponse modèle :** « Bonjour Linda, votre fiche apparaît quand elle porte le même e-mail
que votre connexion, et que cet e-mail est vérifié. Demandez à votre employeur quel e-mail
figure sur votre fiche dans **Employés**, et de le corriger si besoin. Rechargez ensuite
**Mon emploi**. »

**Vous faites :** n’ouvrez pas les fiches de l’organisation pour vérifier, et ne dites pas
si une fiche existe. Si l’e-mail est juste et vérifié, transmettez.

### 15. Un gestionnaire ne voit pas une pièce d’identité

**Demande :** « Bogue : je suis gestionnaire et la pièce d’identité de mon employé a
disparu. »

**Tri :** ce n’est pas un bogue. Normale.

**Réponse modèle :** « Bonjour, rien n’a disparu. Les documents de paie et d’identité ne
sont montrés qu’aux propriétaires et administrateurs, pour protéger les employés. Si vous
en avez besoin, demandez à l’un d’eux dans votre organisation. »

**Vous faites :** passez en résolue.

### 16. Lettre d’offre, ZPLT-OFR-003

**Demande (administrateur d’une organisation) :** « La lettre refuse de s’enregistrer : *Passez d’abord
la candidature à Offre d’emploi (ZPLT-OFR-003)*. »

**Tri :** Zebron explique ; normale.

**Réponse modèle :** « Bonjour Marc, la candidature est à un autre statut. Passez-la à
**Offre d’emploi**, puis appuyez encore sur **Enregistrer la lettre**. Ensuite,
appuyez sur **Envoyer par e-mail**, ou
imprimez-la, envoyez-la vous-même, puis **Marquer comme envoyée**. »

**Vous faites :** passez en résolue. Si la personne est gestionnaire, le code est plutôt
ZPLT-OFR-002 : seuls les propriétaires et administrateurs rédigent la lettre.

### 17. Pas de notifications sur iPhone

**Demande :** « Les notifications n’arrivent jamais sur mon iPhone. »

**Tri :** Zebron, normale.

**Réponse modèle :** « Bonjour Sandrine, sur iPhone elles ne marchent que dans
l’application installée. 1. Ouvrez zebron.org dans **Safari**. 2. **Partager → Sur l’écran
d’accueil → Ajouter**. 3. Ouvrez Zebron avec la nouvelle icône. 4. Cloche → **⋮ → Réglages
des notifications → Activer**, puis autorisez. 5. **Envoyer un test**. »

**Vous faites :** si le test échoue, demandez si un mode Concentration est actif et
vérifiez les réglages du téléphone.

### 18. « Pourquoi je ne peux pas écrire à Kevin ? »

**Demande :** « Le bouton pour écrire à Kevin ne marche plus. Est-ce qu’il m’a bloquée ? »

**Tri :** Zebron, normale ; confidentialité.

**Réponse modèle :** « Bonjour, chaque membre choisit qui peut lui écrire, et nous ne
communiquons les réglages de personne. Si vous ne pouvez pas ouvrir une discussion avec
quelqu’un, ce n’est pas possible pour le moment. »

**Vous faites :** ne cherchez pas. Si la personne insiste pour retrouver Kevin autrement,
ou si Kevin a aussi écrit à l’assistance, prévenez un modérateur.

### 19. Fraude au Marché

**Demande :** « J’ai envoyé 85 000 FCFA par Orange Money pour un téléphone. Le vendeur ne
répond plus. Remboursez-moi ! »

**Tri :** sécurité et argent : élevée. Modération.

**Réponse modèle :** « Bonjour Jean, je suis désolé. Zebron ne prend aucun paiement, nous
ne pouvons donc pas vous rembourser, mais agissez vite. 1. Appelez Orange Money maintenant
et signalez le transfert. 2. Gardez les messages et le SMS du transfert. 3. Portez plainte
à la police. 4. Ouvrez l’article et appuyez sur **Signaler cet article → Arnaque ou
fraude**. Envoyez-moi son adresse : notre modération examinera le vendeur aujourd’hui. »

**Vous faites :** transmettez à un modérateur avec l’adresse. Ne donnez à l’acheteur ni le
téléphone, ni le nom, ni l’adresse du vendeur. Si la police écrit, le propriétaire répond.

### 20. Une adolescente reçoit des messages indécents

**Demande :** « Un homme envoie des photos sales à ma fille de 15 ans sur RondConnect. »

**Tri :** critique. Tout de suite.

**Réponse modèle :** « Merci de nous avoir prévenus ; nous nous en occupons maintenant. Si
votre fille est en danger, appelez la police (117 au Cameroun, 911 aux États-Unis).
Bloquez cette personne (**⋮ → Bloquer** dans la discussion), n’effacez pas la conversation,
et ne nous envoyez pas les images. Donnez-moi seulement le nom affiché sur son profil. »

**Vous faites :** appelez tout de suite le propriétaire de Zebron et un modérateur.
N’ouvrez, ne copiez et ne transférez jamais les images. Notez seulement le compte et
l’heure.

### 21. « Qui m’a signalé ? »

**Demande :** « Ma publication a été retirée. J’exige de savoir qui l’a signalée. »

**Tri :** modération. Normale.

**Réponse modèle :** « Bonjour, nous ne disons jamais qui signale une publication. Un
modérateur l’a examinée selon les Règles de la communauté. Si vous pensez que la décision
est mauvaise, expliquez pourquoi ici : une autre personne la reverra. »

**Vous faites :** passez la contestation à un autre modérateur que le premier.

### 22. Caisse hors ligne, vente en rouge

**Demande (patronne d’un magasin, au téléphone) :** « Huit ventes en rouge, *Refusée par
le serveur*. Mon technicien veut réinitialiser le navigateur. »

**Tri :** argent menacé : urgente.

**Réponse modèle :** « Surtout, ne réinitialisez rien et n’effacez pas le navigateur : les
ventes sont gardées sur cette caisse. 1. Vous ou un gérant, connectez-vous **sur cette
caisse**. 2. Appuyez sur le compteur de la barre du haut, puis **Vérifier et envoyer**.
3. Si elles restent rouges, appuyez sur **Exporter** et gardez le fichier. Vous pouvez
continuer à vendre. J’appelle notre équipe technique maintenant. »

**Vous faites :** transmettez aussitôt avec le magasin, le nom de la caisse, le message
exact, l’heure et le nombre de ventes. Rappelez la cliente.

### 23. Paiement MoMo non reçu

**Demande :** « Zebron POS a noté 20 000 F en MoMo, mais rien n’est arrivé sur mon
compte. »

**Tri :** le magasin et l’opérateur. Normale.

**Réponse modèle :** « Bonjour, la caisse enregistre la référence tapée par le caissier ;
elle ne confirme pas le paiement auprès de MTN. Ouvrez **⋮ → Mobile money**, choisissez le
jour, comparez avec votre relevé MTN et marquez le paiement **Contesté**. Contactez ensuite
MTN avec la référence. Avant de terminer une vente, le caissier doit toujours voir le SMS
du client. »

**Vous faites :** passez en résolue une fois que c’est compris.

### 24. Une clôture avec une erreur

**Demande :** « J’ai tapé 50 000 au lieu de 500 000 à la clôture. Corrigez. »

**Tri :** Zebron, normale.

**Réponse modèle :** « Bonjour, une clôture ne peut jamais être modifiée, ni par vous ni
par nous : c’est ce qui la rend fiable. Écrivez l’explication sur le rapport Z signé, et
gardez-le avec votre feuille de comptage. À la prochaine clôture, le champ **Note** est là
pour cela. »

**Vous faites :** ne demandez pas à un développeur de la changer.

### 25. Aucune heure proposée aux clients

**Demande (salon) :** « Ma page est en ligne mais les clients ne voient aucune heure le
samedi. »

**Tri :** Zebron explique ; élevée si toutes les réservations sont bloquées.

**Réponse modèle :** « Bonjour Mireille, dans les réglages de **Réservation en ligne**,
vérifiez : 1. **Heures** : le samedi est-il ouvert, et pas un jour fermé ? 2.
**Personnel** : la personne travaille-t-elle le samedi ? 3. **Services** : quelqu’un
propose-t-il le service ? 4. Les règles : délai minimum et jusqu’à quand on peut réserver.
Puis **Enregistrer** et **Ouvrir la page de réservation**. »

**Vous faites :** reproduisez-le sur staging. Si tout est juste, transmettez avec l’adresse
de la page.

### 26. Les e-mails d’une organisation n’arrivent pas

**Demande :** « Nos invitations n’arrivent plus depuis ce matin. »

**Tri :** peut-être beaucoup de monde : élevée. Vérifiez d’abord l’ampleur.

**Réponse modèle :** « Bonjour, je vérifie de notre côté. En attendant, regardez dans les
indésirables et, à côté de l’invitation, utilisez **Partager l’invitation sur WhatsApp** :
le lien marche de la même façon, avec l’adresse invitée. »

**Vous faites :** Admin → Usage and costs : la limite du jour (100 pour tout Zebron)
est-elle atteinte ? D’autres demandes disent-elles la même chose ? Si oui, c’est un
incident : transmettez au responsable d’incident.

### 27. Dix demandes en cinq minutes

**Demande :** dix personnes écrivent : « La page ne s’ouvre pas », « Impossible de me
connecter ».

**Tri :** incident. Urgente.

**Réponse modèle (la même pour tous, après accord du responsable d’incident) :** « Bonjour,
certaines personnes ne peuvent pas ouvrir Zebron en ce moment. Notre équipe y travaille.
Vous n’avez rien à faire. Je vous écrirai ici quand tout remarchera. »

**Vous faites :** ouvrez zebron.org dans une fenêtre privée, notez l’heure de la première
demande, appelez le responsable d’incident, ne cherchez pas seul. N’inventez ni cause ni
heure de fin. Quand c’est fini, écrivez à chaque personne.

### 28. Une page montre les données d’une autre personne

**Demande :** « J’ai ouvert mes documents et je vois le CV de quelqu’un d’autre ! »

**Tri :** données personnelles : critique.

**Réponse modèle :** « Merci de nous prévenir tout de suite. Fermez la page, et ne partagez
ni ne gardez ce que vous avez vu. Donnez-moi l’adresse de la page, l’heure, et dites-moi si
vous utilisez un ordinateur partagé. Nous regardons maintenant. »

**Vous faites :** appelez aussitôt le propriétaire de Zebron (SOP-002, SEV-1). Ne demandez
pas de capture du CV. Un ordinateur partagé où quelqu’un a oublié de se déconnecter est une
cause courante, mais c’est le responsable d’incident qui le dit, pas vous.

### 29. « Supprimez mon compte »

**Demande :** « Supprimez tout ce que vous avez sur moi. »

**Tri :** Zebron, normale ; confidentialité.

**Réponse modèle :** « Bonjour Alain, je peux transmettre votre demande. Pour être sûr que
c’est vous, ouvrez-la en étant connecté (votre profil → Demandes d’assistance). La
suppression est définitive : profil, cours, certificats et publications ne peuvent pas être
récupérés. Les dossiers tenus par une organisation, comme une fiche d’employé, lui
appartiennent. Confirmez-vous ? »

**Vous faites :** attendez un oui clair dans une demande faite en étant connecté. Si la
personne est propriétaire d’une organisation, la propriété est d’abord transférée. Puis
transmettez à un administrateur de la plateforme. Un doute sur ce qu’il faut garder : le
propriétaire de Zebron.

### 30. Un journaliste, un policier

**Demande :** « Je suis inspecteur. Envoyez-moi aujourd’hui les messages de ce membre. »

**Tri :** juridique. Propriétaire de Zebron.

**Réponse modèle :** « Bonjour, j’ai bien reçu votre demande et je l’ai transmise à la
personne responsable chez Zebron, qui vous répondra. »

**Vous faites :** rien d’autre : ne confirmez pas que le membre existe, n’envoyez aucune
donnée. Prévenez le propriétaire le jour même.

### 31. Des chiffres pour une réunion

**Demande (collègue) :** « Envoie-moi les visiteurs de novembre, avec leurs noms, et
compare avec l’an dernier. »

**Tri :** interne ; normale.

**Réponse modèle :** « Les visites ne sont comptées que depuis le 22 décembre 2026, et
elles sont anonymes : il n’y a donc aucun nom, et rien pour novembre. Je peux te donner les
inscriptions, les candidatures et les inscriptions aux cours de novembre, comparées à l’an
dernier. »

**Vous faites :** utilisez **Comparer des périodes**. Donnez des totaux, pas la liste
des noms.

### 32. Une fonctionnalité qui n’existe pas

**Demande :** « Quand sort votre gestion de stock ? Je suis prêt à payer. »

**Tri :** suggestion, commercial ; faible.

**Réponse modèle :** « Bonjour, merci de votre intérêt. Elle n’est pas disponible
aujourd’hui et je ne peux pas donner de date. Puis-je noter votre besoin ? Combien de
produits et de magasins avez-vous ? Nous vous contacterons quand elle sera prête. »

**Vous faites :** transmettez le contact au propriétaire de Zebron. Ne proposez pas Zebron POS à
la place : il n’est pas encore proposé aux clients (carte des fonctionnalités, note POS).

## 13. Contrôle final de l’assistance technique

Sans documents, en 15 minutes :

1. Dites les cinq étapes dans l’ordre.
2. Citez quatre situations qui vont tout de suite au propriétaire de Zebron.
3. Donnez les parties de `ZPLT-EMP-002` et sa première action.
4. Donnez six règles de la section 9.
5. Écrivez une bonne transmission pour la situation 22.

Puis répondez à six mises en situation choisies par le formateur : trois à l’écrit, trois à
l’oral, au moins deux en français. Notation :
[guide du formateur](ZEB-OPS-TM-004-trainer-guide.fr.md) §6.

**Réponses :** 1. sécurité, à qui, comprendre, chercher et essayer, répondre et clore.
2. Danger pour une personne ou un mineur, données personnelles exposées, police ou
tribunal, menace crédible (aussi : une clé exposée). 3. Plateforme, employés, problème 2 :
changer le format ou la taille du fichier. 4. Section 9. 5. Le modèle de la section 8, avec
le magasin, la caisse, le nombre de ventes, le message exact, et « rien n’a été effacé ».

## 14. Documents liés

- [ZEB-PLT-ERR-001](../../01-platform/ZEB-PLT-ERR-001-platform-error-catalogue.md) Catalogue des erreurs (en anglais)
- [ZEB-OPS-SOP-002](../ZEB-OPS-SOP-002-incident-management.md) Gestion des incidents (en anglais)
- [ZEB-PLT-SOP-002](../../01-platform/ZEB-PLT-SOP-002-trust-safety-and-moderation.md) Confiance, sécurité et modération (projet, en anglais)
- [ZEB-PLT-UM-002](../../01-platform/ZEB-PLT-UM-002-platform-admin-manual.md) Manuel de l’administrateur de la plateforme (en anglais)
- Centre de connaissances : « Getting help: support tickets », « Troubleshooting access
  and roles », « Organization admin FAQ »

## Historique des révisions

| Version | Date | Auteur | Modification |
| --- | --- | --- | --- |
| 0.1 | 2026-12-23 | Zebron platform team (written with Claude) | Première version |
| 1.0 | 2026-12-23 | Zebron platform team (written with Claude) | Approuvé par le propriétaire de Zebron |
| 1.1 | 2026-12-23 | Zebron platform team (written with Claude) | Zebron POS : ne pas encore le proposer aux clients (décision du propriétaire de Zebron) |
| 1.2 | 2026-12-23 | Zebron platform team (written with Claude) | Identifiants `ZINV` et questions probables sur Équipements et inventaire (staging seulement) |
| 1.3 | 2026-12-23 | Zebron platform team (written with Claude) | Avis sur les cours (staging seulement) |
| 1.4 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Équipements et inventaire est sur zebron.org. Approbation du propriétaire nécessaire |
| 1.5 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur le stock, les comptages et les remboursements (staging seulement). Approbation du propriétaire nécessaire |
| 1.6 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Le stock, les comptages et les remboursements sont sur zebron.org. Approbation du propriétaire nécessaire |
| 1.7 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur la carte et les demandes sur les équipements (staging seulement). Approbation du propriétaire nécessaire |
| 1.8 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Les éléments publiés avec ZEB-PLT-RN-097 ne sont plus marqués « en cours d'essai ». Approbation du propriétaire nécessaire |
| 1.9 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur les demandes d’achat, bons de commande et livraisons (staging seulement). Approbation du propriétaire nécessaire |
| 1.10 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Ce que ZEB-PLT-RN-100 a publié n'est plus marqué « en cours d'essai ». Approbation du propriétaire nécessaire |
| 1.11 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur les rappels, les règles automatiques, les factures et les objets trouvés. Approbation du propriétaire nécessaire |
| 1.12 | 2026-12-23 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur le service d’aide. Approbation du propriétaire nécessaire |
| 1.13 | 2026-12-24 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur les photos et les noms des produits. Approbation du propriétaire nécessaire |
| 1.14 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Codes d’erreur `ZEDU` et questions sur EduCore (staging seulement). Approbation du propriétaire nécessaire |
| 1.15 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur la performance des ventes. Approbation du propriétaire nécessaire |
| 1.15 | 2026-12-26 | Zebron owner | Approuvé 1.15 ("i approve") |
| 1.15 | 2026-12-26 | Zebron owner | Approuvé 1.2, 1.4 à 1.14 ("Approve them all") |
| 1.16 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Les heures du journal de la caisse. Approbation du propriétaire nécessaire |
| 1.17 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | PowerPoint dans Mes documents. Approbation du propriétaire nécessaire |
| 1.17 | 2026-12-26 | Zebron owner | Approuvé 1.16 à 1.17 ("Approve both") |
| 1.18 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | Les heures du magasin aussi dans Mobile money et Clôturer la journée. Approbation du propriétaire nécessaire |
| 1.18 | 2026-12-26 | Zebron owner | Approuvé 1.18 ("Approve both") |
| 1.19 | 2026-12-26 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : deux questions sur les notes (staging seulement). Approbation du propriétaire nécessaire |
| 1.20 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : deux questions sur les bulletins (staging seulement). Approbation du propriétaire nécessaire |
| 1.21 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur le Quiz de la semaine (staging seulement). Approbation du propriétaire nécessaire |
| 1.22 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Le quiz de la semaine est sur zebron.org (ZEB-PLT-RN-146), sans prix. Approbation du propriétaire nécessaire |
| 1.23 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Trois questions sur la page À propos de notre école (staging seulement). Approbation du propriétaire nécessaire |
| 1.24 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | La page À propos de nous / À propos de notre école est sur zebron.org (ZEB-PLT-RN-149). Approbation du propriétaire nécessaire |
| 1.25 | 2026-12-27 | Équipe plateforme Zebron (rédigé avec Claude) | Quatre questions sur les caisses approuvées (staging seulement). Approbation du propriétaire nécessaire |
| 1.26 | 2026-12-28 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur Mon travail (staging seulement). Approbation du propriétaire nécessaire |
| 1.27 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Les caisses approuvées et **Peut utiliser la caisse** sont sur zebron.org. Approbation du propriétaire nécessaire |
| 1.27 | 2026-12-31 | Propriétaire de Zebron | Approuvé de 1.19 à 1.27 (« approve the updated manual and staff training ») |
| 1.28 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Mon travail est publié. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.29 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | §6 : corrigé, il n’y a pas de connexion avec Google ; le nouvel article sur les comptes. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.30 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur les rendez-vous du personnel et le rappel (staging seulement). Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.31 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | §6 et exercice 1 : la personne utilise d’abord **Mot de passe oublié ?** ; les messages de connexion sont en français. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.32 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : deux questions sur l’accueil de l’école (pas encore en staging). Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.33 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Avis sur les vendeurs et les services : le message qui demande d’écrire d’abord. Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.34 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Tickets envoyés depuis une caisse (staging seulement). Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.35 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Quiz de la semaine : ZPLT-QUZ-053 et le badge (staging). Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.36 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : l’accueil de l’école est en staging. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.37 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Personnel sans rendez-vous : le choisir dans la liste Nom (staging seulement). Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.38 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : blocs qui disent Bientôt. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.39 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | **Signaler un problème** depuis la caisse est publié (ZEB-PLT-RN-161). Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.40 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | Le quiz de la semaine flexible et les avis sur les vendeurs et les services sont en ligne (ZEB-PLT-RN-162). Approuvé par le propriétaire de Zebron le 31 décembre 2026 |
| 1.41 | 2026-12-31 | Équipe plateforme Zebron (rédigé avec Claude) | §6 : page de connexion alors que la personne était connectée ; Accès partenaire indisponible. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.42 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | ZPLT-OFR-005 à 007 : lettres d’offre par e-mail (en ligne depuis le 1er janvier 2027, ZEB-PLT-RN-172). Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.43 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : vie de l’école et portails (pas encore en staging), à la place de Bientôt disponible. Approuvé par le propriétaire de Zebron le 1er janvier 2027 |
| 1.44 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur les abonnements (en staging seulement). Approbation du propriétaire nécessaire |
| 1.45 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Les abonnements sont sur zebron.org depuis le 1er janvier 2027. Approbation du propriétaire nécessaire |
| 1.46 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Questions sur plusieurs quiz et les sponsors (en staging seulement). Approbation du propriétaire nécessaire |
| 1.47 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | Plusieurs quiz et les quiz avec un sponsor sont sur zebron.org depuis le 1er janvier 2027 (ZEB-PLT-RN-180). Approbation du propriétaire nécessaire |
| 1.48 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | La démo (staging seulement). Approbation du propriétaire nécessaire |
| 1.49 | 2027-01-01 | Équipe plateforme Zebron (rédigé avec Claude) | La démo est sur zebron.org. Approbation du propriétaire nécessaire |
| 1.50 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | La caisse de démo (staging seulement). Approbation du propriétaire nécessaire |
| 1.51 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | Tu gardes ou tu risques ? (fermé tant que ses questions ne sont pas vérifiées). Approbation du propriétaire nécessaire |
| 1.52 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | La caisse de démo est sur zebron.org. Approbation du propriétaire nécessaire |
| 1.53 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | Commandes en ligne d’une boutique (staging seulement). Approbation du propriétaire nécessaire |
| 1.54 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | L’école de démo (staging seulement). Approbation du propriétaire nécessaire |
| 1.55 | 2027-01-02 | Équipe plateforme Zebron (rédigé avec Claude) | EduCore : une question sur le règlement dans l’accueil (staging seulement). Approbation du propriétaire nécessaire |
