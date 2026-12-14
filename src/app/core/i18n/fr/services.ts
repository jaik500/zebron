/**
 * French: the services marketplace (features/services, network plan 3a).
 */
export const FR_SERVICES: Readonly<Record<string, string>> = {
  // Directory
  Services: 'Services',
  'Find people and companies who can do the work.': 'Trouvez des personnes et des entreprises qui peuvent faire le travail.',
  'My services': 'Mes services',
  'Offer a service': 'Proposer un service',
  Categories: 'Catégories',
  'From {price}': 'À partir de {price}',
  'No services in this category yet.': 'Aucun service dans cette catégorie pour le moment.',
  'No services yet.': 'Aucun service pour le moment.',
  'Be the first to offer one': 'Soyez le premier à en proposer un',

  // Categories and modes
  'Software development': 'Développement logiciel',
  Design: 'Design',
  'Digital marketing': 'Marketing digital',
  'Writing and translation': 'Rédaction et traduction',
  'Engineering and architecture': 'Ingénierie et architecture',
  'Business services': 'Services aux entreprises',
  'Education and tutoring': 'Enseignement et soutien scolaire',
  'Photo and video': 'Photo et vidéo',
  'Construction trades': 'Métiers du bâtiment',
  Remote: 'À distance',
  'On site': 'Sur place',
  'Remote or on site': 'À distance ou sur place',

  // Service page
  'Paused: only you can see it': 'En pause : vous seul pouvez le voir',
  'Young seller (under 18): remote work only, contact through Zebron':
    'Jeune vendeur (moins de 18 ans) : travail à distance uniquement, contact via Zebron',
  'Starting price': 'Prix de départ',
  Delivery: 'Délai',
  '{n} days': '{n} jours',
  Location: 'Lieu',
  'About this service': 'À propos de ce service',
  Contact: 'Contacter',
  Publish: 'Publier',
  'Payment happens outside Zebron': 'Le paiement se fait en dehors de Zebron',
  'Agree on the work, price and dates in Messages before you start. Pay in stages for larger jobs, never pay everything in advance to someone you do not know, and report anything suspicious to Zebron support.':
    'Mettez-vous d’accord sur le travail, le prix et les dates dans Messages avant de commencer. Payez par étapes pour les gros travaux, ne payez jamais tout à l’avance à quelqu’un que vous ne connaissez pas, et signalez tout ce qui vous semble suspect au support Zebron.',
  'Report this service': 'Signaler ce service',
  'Service not found': 'Service introuvable',
  'This service was removed or paused by its seller.': 'Ce service a été supprimé ou mis en pause par son vendeur.',
  'See all services': 'Voir tous les services',
  'Service paused.': 'Service mis en pause.',
  'Service published.': 'Service publié.',
  'Delete this service?': 'Supprimer ce service ?',
  'Buyers will no longer see it. This cannot be undone.': 'Les acheteurs ne le verront plus. Cette action est irréversible.',
  'Service deleted.': 'Service supprimé.',

  // Form
  'Edit your service': 'Modifier votre service',
  'Before your first service, tell us your date of birth and country. You can offer services from 15 in Cameroon and from 18 elsewhere. Your date of birth is not shown to anyone.':
    'Avant votre premier service, indiquez votre date de naissance et votre pays. Vous pouvez proposer des services dès 15 ans au Cameroun et dès 18 ans ailleurs. Votre date de naissance n’est montrée à personne.',
  'Date of birth': 'Date de naissance',
  'You cannot change these later yourself. To correct them, contact Zebron support.':
    'Vous ne pourrez pas les modifier vous-même. Pour les corriger, contactez le support Zebron.',
  'As you are under 18, you can offer remote services only, and buyers contact you only through Zebron Messages. Never share your phone number or address, and tell a parent or guardian about work you take on.':
    'Comme vous avez moins de 18 ans, vous ne pouvez proposer que des services à distance, et les acheteurs vous contactent uniquement via Messages de Zebron. Ne partagez jamais votre numéro de téléphone ni votre adresse, et parlez à un parent ou tuteur des travaux que vous acceptez.',
  'For example: I build websites for small businesses': 'Par exemple : je crée des sites web pour les petites entreprises',
  'Choose a category': 'Choisissez une catégorie',
  'What you do, what the buyer gets, what you need from them.':
    'Ce que vous faites, ce que l’acheteur reçoit, ce dont vous avez besoin de sa part.',
  'Where you work': 'Où vous travaillez',
  'Delivery time (days)': 'Délai de livraison (jours)',
  'Languages (separated by commas)': 'Langues (séparées par des virgules)',
  'Portfolio links (one per line, up to 6)': 'Liens de portfolio (un par ligne, 6 au maximum)',
  'Payment happens outside Zebron. Your service page says so and gives buyers safety advice.':
    'Le paiement se fait en dehors de Zebron. La page de votre service l’indique et donne des conseils de sécurité aux acheteurs.',
  'Your service is published.': 'Votre service est publié.',
  'This service no longer exists.': 'Ce service n’existe plus.',

  // My services
  Published: 'Publié',
  Paused: 'En pause',
  'You have not offered a service yet.': 'Vous n’avez encore proposé aucun service.',

  // Server messages (serviceListingAction)
  'Enter your date of birth.': 'Indiquez votre date de naissance.',
  'Choose your country.': 'Choisissez votre pays.',
  'Give your service a title (at least 5 characters).': 'Donnez un titre à votre service (au moins 5 caractères).',
  'Choose a category.': 'Choisissez une catégorie.',
  'Describe your service (at least 30 characters).': 'Décrivez votre service (au moins 30 caractères).',
  'Choose a country.': 'Choisissez un pays.',
  'Choose where you work: remote, on site or both.': 'Indiquez où vous travaillez : à distance, sur place ou les deux.',
  'Enter the city where you work on site.': 'Indiquez la ville où vous travaillez sur place.',
  'Enter a starting price (0 or more).': 'Indiquez un prix de départ (0 ou plus).',
  'Choose a currency.': 'Choisissez une devise.',
  'Enter a delivery time between 1 and 365 days.': 'Indiquez un délai de livraison entre 1 et 365 jours.',
  'Portfolio links must start with https://.': 'Les liens de portfolio doivent commencer par https://.',
  'Your date of birth is already saved. To correct it, contact Zebron support.': 'Votre date de naissance est déjà enregistrée. Pour la corriger, contactez le support Zebron.',
  'Enter your date of birth before offering a service.': 'Indiquez votre date de naissance avant de proposer un service.',
  'Sign in to offer a service.': 'Connectez-vous pour proposer un service.',
  'You must be at least 15 to offer services in this country.': 'Vous devez avoir au moins 15 ans pour proposer des services dans ce pays.',
  'You must be at least 18 to offer services in this country.': 'Vous devez avoir au moins 18 ans pour proposer des services dans ce pays.',
  'Sellers under 18 can offer remote services only.': 'Les vendeurs de moins de 18 ans ne peuvent proposer que des services à distance.',

  // Reports
  'Hidden by Zebron after reports: buyers cannot see it. To ask for a review, contact Zebron support.': 'Masqué par Zebron après des signalements : les acheteurs ne le voient pas. Pour demander un réexamen, contactez le support Zebron.',
  'Hidden by Zebron': 'Masqué par Zebron',
  'Thank you. Zebron will review this service.': 'Merci. Zebron va examiner ce service.',
  'What is wrong?': 'Quel est le problème ?',
  'Choose a reason': 'Choisissez une raison',
  'Details (optional)': 'Détails (facultatif)',
  'Send report': 'Envoyer le signalement',
  'Scam or fraud': 'Arnaque ou fraude',
  'Inappropriate or offensive': 'Inapproprié ou choquant',
  'Safety of a young person': 'Sécurité d’un jeune',
  'Spam or misleading': 'Spam ou trompeur',
  'Something else': 'Autre chose',
  'Sign in to report a service.': 'Connectez-vous pour signaler un service.',
  'Choose what is wrong.': 'Indiquez le problème.',
  'You cannot report your own service.': 'Vous ne pouvez pas signaler votre propre service.',
  'You have already reported this service. Zebron will review it.': 'Vous avez déjà signalé ce service. Zebron va l’examiner.',
  'Zebron has hidden this service after reports. To ask for a review, contact Zebron support.': 'Zebron a masqué ce service après des signalements. Pour demander un réexamen, contactez le support Zebron.',
};
