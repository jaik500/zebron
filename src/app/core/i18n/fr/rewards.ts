/**
 * French: RondConnect rewards (features/rewards: /rewards and /rewards/me),
 * including the messages rewardsAction returns (functions/src/rewards*.ts).
 */
export const FR_REWARDS: Readonly<Record<string, string>> = {
  // Rules page
  'Zebron rewards': 'Récompenses Zebron',
  'Cameroon launch rewards': 'Récompenses de lancement au Cameroun',
  Rewards: 'Récompenses',
  'About Zebron rewards': 'À propos des récompenses Zebron',
  'Earn points for making Zebron more useful to the next person: inviting people who stay, posts others engage with, learning and more. Reach a tier and receive airtime, data or Mobile Money.':
    'Gagnez des points en rendant Zebron plus utile aux autres : inviter des personnes qui restent, publier ce qui fait réagir, apprendre, et plus encore. Atteignez un palier et recevez du crédit, des données ou du Mobile Money.',
  'From {start} to {end}, in Cameroon': 'Du {start} au {end}, au Cameroun',
  'Zebron rewards are not open at the moment.': 'Les récompenses Zebron ne sont pas ouvertes pour le moment.',
  'Come back soon: the rules will be published here before the campaign starts.':
    'Revenez bientôt : le règlement sera publié ici avant le début de la campagne.',
  'How you earn points': 'Comment gagner des points',
  'Everything counts distinct people, never clicks. Caps stop any one source from dominating.':
    'Tout compte des personnes différentes, jamais des clics. Des plafonds empêchent une seule source de dominer.',
  'Up to {n} a day': "Jusqu'à {n} par jour",
  'Up to {n} in the campaign': "Jusqu'à {n} pendant la campagne",
  Once: 'Une fois',
  'You receive the reward of the highest tier you reach, once.':
    'Vous recevez une seule fois la récompense du palier le plus élevé atteint.',
  '{n} points': '{n} points',
  'Top {n}, after review: {prizes} FCFA, instead of their tier.':
    'Top {n}, après vérification : {prizes} FCFA, à la place de leur palier.',
  'Campaign rules': 'Règlement',
  'Open to members in Cameroon aged 15 or older. Members aged 15 to 17 receive airtime or data only.':
    'Ouvert aux membres au Cameroun âgés de 15 ans ou plus. Les membres de 15 à 17 ans reçoivent uniquement du crédit ou des données.',
  'You join with your own Cameroon Mobile Money number. One account per number and one number per person.':
    'Vous participez avec votre propre numéro Mobile Money camerounais. Un compte par numéro et un numéro par personne.',
  'Points count once you qualify: your account is at least {n} days old and you have done one real thing on Zebron (a post, a connection, an item or service listed, a course or an exam).':
    'Les points comptent une fois que vous êtes qualifié : votre compte a au moins {n} jours et vous avez fait une vraie action sur Zebron (une publication, une relation, un article ou un service publié, un cours ou un examen).',
  'Points are worked out once a day, overnight. You see them the next day.':
    'Les points sont calculés une fois par jour, pendant la nuit. Vous les voyez le lendemain.',
  'Reactions, comments and views between the same few people count once. Posts deleted within 24 hours do not count.':
    'Les réactions, commentaires et vues entre les mêmes quelques personnes ne comptent qu’une fois. Les publications supprimées dans les 24 heures ne comptent pas.',
  'Zebron checks every Gold and top-10 account and the payout number by hand before paying. Fraud voids all points.':
    'Zebron vérifie à la main chaque compte Or et du top 10 ainsi que le numéro de paiement avant de payer. La fraude annule tous les points.',
  'Zebron staff and accounts that break the Community Standards cannot take part.':
    'Le personnel de Zebron et les comptes qui enfreignent les règles de la communauté ne peuvent pas participer.',
  'If the campaign nears its budget, Zebron may raise the Bronze and Silver thresholds for the last two weeks.':
    'Si la campagne approche de son budget, Zebron peut relever les seuils Bronze et Argent pour les deux dernières semaines.',
  'Take part': 'Participer',
  'Create a free Zebron account or sign in, then join with your Mobile Money number.':
    'Créez un compte Zebron gratuit ou connectez-vous, puis participez avec votre numéro Mobile Money.',
  'Create an account': 'Créer un compte',
  'You are taking part': 'Vous participez',
  'My points': 'Mes points',
  'Join the rewards': 'Participer aux récompenses',
  'Mobile Money number': 'Numéro Mobile Money',
  'Rewards are sent to this number. You cannot change it yourself later.':
    'Les récompenses sont envoyées à ce numéro. Vous ne pourrez pas le modifier vous-même plus tard.',
  Operator: 'Opérateur',
  'I have read the rules and I take part once, with my own number.':
    'J’ai lu le règlement et je participe une seule fois, avec mon propre numéro.',
  'Join now': 'Participer',
  'Joining…': 'Inscription…',
  'Welcome to Zebron rewards.': 'Bienvenue dans les récompenses Zebron.',

  // Actions
  'A member you invited becomes active': 'Un membre que vous avez invité devient actif',
  'They sign up with your link, join the rewards with their own number, qualify, and use Zebron on 3 different days within 14 days.':
    'Il s’inscrit avec votre lien, participe aux récompenses avec son propre numéro, se qualifie et utilise Zebron 3 jours différents en 14 jours.',
  'Helpful contribution': 'Contribution utile',
  'A public post that 3 or more different members react to or comment on (counted the day after you post it).':
    'Une publication publique à laquelle 3 membres différents ou plus réagissent ou qu’ils commentent (comptée le lendemain de sa publication).',
  'Engaged reach': 'Audience engagée',
  'A different signed-in member opens your post.': 'Un autre membre connecté ouvre votre publication.',
  'A buyer contacts you': 'Un acheteur vous contacte',
  'About your service or Market item.': 'Au sujet de votre service ou de votre article sur le Marché.',
  'Company page claimed': 'Page entreprise revendiquée',
  'Your organization is approved by Zebron and its company page goes live.':
    'Votre organisation est approuvée par Zebron et sa page entreprise est mise en ligne.',
  'Job posted': 'Offre d’emploi publiée',
  'By an approved organization on Zebron.': 'Par une organisation approuvée sur Zebron.',
  'Course completed': 'Cours terminé',
  'Each course counts once.': 'Chaque cours compte une fois.',
  'Test Center exam passed': 'Examen du Test Center réussi',
  'Each exam counts once.': 'Chaque examen compte une fois.',
  'Active week': 'Semaine active',
  'You use Zebron on at least 3 days of a campaign week.': 'Vous utilisez Zebron au moins 3 jours dans une semaine de campagne.',

  // Tiers
  Bronze: 'Bronze',
  Silver: 'Argent',
  Gold: 'Or',
  '1,000 FCFA airtime or data (MTN or Orange)': '1 000 FCFA de crédit ou de données (MTN ou Orange)',
  '3,000 FCFA airtime or Mobile Money': '3 000 FCFA en crédit ou en Mobile Money',
  '7,500 FCFA Mobile Money': '7 500 FCFA en Mobile Money',

  // My points
  'You have not joined Zebron rewards yet.': 'Vous ne participez pas encore aux récompenses Zebron.',
  'See the rules and join': 'Voir le règlement et participer',
  'Your points were voided after a review. Contact Zebron support if you think this is a mistake.':
    'Vos points ont été annulés après une vérification. Contactez le support Zebron si vous pensez que c’est une erreur.',
  'Your account is not taking part in the rewards. Contact Zebron support if you think this is a mistake.':
    'Votre compte ne participe pas aux récompenses. Contactez le support Zebron si vous pensez que c’est une erreur.',
  'Your points': 'Vos points',
  '{n} points to {tier}': 'Encore {n} points pour {tier}',
  'Not qualified yet: points start once your account is {n} days old and you have done one real thing on Zebron (a post, a connection, an item or service listed, a course or an exam).':
    'Pas encore qualifié : les points commencent quand votre compte a {n} jours et que vous avez fait une vraie action sur Zebron (une publication, une relation, un article ou un service publié, un cours ou un examen).',
  'Points worked out up to {day}. They are updated every night.': 'Points calculés jusqu’au {day}. Ils sont mis à jour chaque nuit.',
  'Points are worked out every night, from the first day of the campaign.':
    'Les points sont calculés chaque nuit, à partir du premier jour de la campagne.',
  'Paid: {amount} FCFA ({method})': 'Payé : {amount} FCFA ({method})',
  'Invite people': 'Inviter des personnes',
  'You earn {points} points for each person who signs up with your link and stays active (up to {cap}).':
    'Vous gagnez {points} points pour chaque personne qui s’inscrit avec votre lien et reste active (jusqu’à {cap}).',
  'Join me on Zebron, the professional network for Cameroon:': 'Rejoins-moi sur Zebron, le réseau professionnel du Cameroun :',
  'Could not copy. Select the link and copy it.': 'Copie impossible. Sélectionnez le lien et copiez-le.',
  'This week': 'Cette semaine',
  'Active days this week: {n} of 3 needed': 'Jours actifs cette semaine : {n} sur 3 nécessaires',
  'A day counts when you open Zebron signed in on this device or another.':
    'Un jour compte quand vous ouvrez Zebron connecté, sur cet appareil ou un autre.',
  'Points by action': 'Points par action',
  'Last 14 days': '14 derniers jours',
  'No points yet. They appear the day after you earn them.': 'Pas encore de points. Ils apparaissent le lendemain du jour où vous les gagnez.',

  // Messages from the server (rewardsAction)
  'Sign in to take part in Zebron rewards.': 'Connectez-vous pour participer aux récompenses Zebron.',
  'Enter a Cameroon mobile number: 9 digits starting with 6.': 'Saisissez un numéro mobile camerounais : 9 chiffres commençant par 6.',
  'Choose MTN or Orange.': 'Choisissez MTN ou Orange.',
  'You must be at least 15 to take part.': 'Vous devez avoir au moins 15 ans pour participer.',
  'Accept the rules to take part.': 'Acceptez le règlement pour participer.',
  'Zebron staff cannot take part in Zebron rewards.': 'Le personnel de Zebron ne peut pas participer aux récompenses Zebron.',
  'You have already joined. To change your number, contact Zebron support.':
    'Vous participez déjà. Pour changer de numéro, contactez le support Zebron.',
  'This number is already used by another account. Each person takes part once, with one number.':
    'Ce numéro est déjà utilisé par un autre compte. Chaque personne participe une seule fois, avec un seul numéro.',
};
