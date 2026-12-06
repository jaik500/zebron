/**
 * Text of the Cameroon home page (/cm), French first.
 *
 * Both languages must have every key (TypeScript checks it). Keep it to
 * what Zebron really offers today: no prices, no payment promises.
 */
const FR = {
  eyebrow: 'Zebron Cameroun',
  heroTitle: 'Les outils numériques de votre entreprise, au même endroit.',
  heroText: 'Caisse, rendez-vous en ligne, messagerie et formation de votre équipe : des applications simples pour les commerces, salons, écoles et cliniques du Cameroun. En français et en anglais, avec vos montants en FCFA.',
  apply: 'Inscrire mon organisation',
  signIn: 'Se connecter',
  globalLink: 'Zebron international',
  mySpace: 'Mon espace',
  heroNote: 'La demande se fait en ligne en quelques minutes. Zebron l’examine et active vos applications.',

  appsEyebrow: 'Les applications',
  appsTitle: 'Choisissez ce dont votre activité a besoin.',
  appsText: 'Chaque application s’active pour votre organisation. Vous commencez avec une, vous en ajoutez d’autres quand vous voulez.',
  posTitle: 'Zebron POS : la caisse',
  posText: 'Pour les boutiques, supermarchés et pharmacies : codes-barres, espèces, MTN Mobile Money et Orange Money, reçus, produits et stock, journal des ventes et clôture de caisse. Continue de vendre sans connexion.',
  appointmentsTitle: 'Rendez-vous en ligne',
  appointmentsText: 'Pour les salons, coiffeurs, instituts et cliniques : vos services, les horaires de votre personnel, une page où vos clients réservent eux-mêmes, et le calendrier de l’équipe.',
  mailboxTitle: 'Messagerie de l’organisation',
  mailboxText: 'Une adresse e-mail à votre nom sur zebron.org, des boîtes par service (accueil, inscriptions…) et votre équipe qui répond au même endroit.',
  learningTitle: 'Formation et tests',
  learningText: 'Pour les écoles et centres de formation : cours, quiz et examens, groupes de formation avec devoirs et suivi des apprenants, certificats vérifiables.',
  communityTitle: 'Communauté et annonces',
  communityText: 'Un espace privé pour vos membres : publications, discussions, sondages, bannières d’annonce sur le tableau de bord.',

  forWhoTitle: 'Pour qui ?',
  forWho: 'Boutique|Supermarché|Pharmacie|Restaurant|Salon de beauté|Coiffeur|Garage|École|Centre de formation|Clinique|Services professionnels|Association',

  stepsEyebrow: 'Comment ça marche',
  stepsTitle: 'Trois étapes pour commencer.',
  step1Title: 'Déposez la demande',
  step1Text: 'Le nom de votre organisation, votre contact, votre type d’activité et les applications voulues. Le NIU et le RCCM sont facultatifs.',
  step2Title: 'Zebron l’examine',
  step2Text: 'Nous vérifions la demande et activons vos applications. Vous suivez l’avancement en ligne et recevez un e-mail.',
  step3Title: 'Configurez et invitez',
  step3Text: 'Ajoutez votre logo et vos couleurs, puis invitez votre équipe avec le bon rôle : gérant, personnel, caissier.',

  madeForTitle: 'Pensé pour le Cameroun',
  madeFor1Title: 'En FCFA',
  madeFor1Text: 'Montants en francs CFA, sans centimes, et l’heure de Douala.',
  madeFor2Title: 'Français et anglais',
  madeFor2Text: 'Chaque personne choisit sa langue ; vos clients aussi.',
  madeFor3Title: 'Connexion faible ? Pas de souci',
  madeFor3Text: 'La caisse vend hors connexion et envoie les ventes au retour du réseau. Zebron s’installe comme une application sur le téléphone.',
  madeFor4Title: 'Une équipe qui vous répond',
  madeFor4Text: 'Un assistant d’aide sur chaque page et des demandes d’assistance suivies par Zebron.',

  peopleTitle: 'Vous cherchez un emploi ou une formation ?',
  peopleText: 'Zebron est aussi ouvert à tous : offres d’emploi au Cameroun, cours gratuits et blog.',
  jobs: 'Emplois au Cameroun',
  courses: 'Cours gratuits',
  blog: 'Le blog',

  ctaTitle: 'Prêt à commencer ?',
  ctaText: 'Inscrivez votre organisation, ou écrivez-nous pour poser vos questions.',
  contact: 'Nous écrire',

  seoTitle: 'Zebron Cameroun | Caisse, rendez-vous en ligne et outils pour les entreprises',
  seoDescription: 'Caisse (MTN Mobile Money, Orange Money, hors connexion), rendez-vous en ligne, messagerie et formation pour les commerces, salons, écoles et cliniques du Cameroun. En FCFA, en français et en anglais.',
} as const;

/** Every language must provide every key (checked at build time). */
export type CameroonHomeText = { readonly [K in keyof typeof FR]: string };

const EN: CameroonHomeText = {
  eyebrow: 'Zebron Cameroon',
  heroTitle: 'Your business’s digital tools, in one place.',
  heroText: 'Point of sale, online booking, email and team training: simple applications for shops, salons, schools and clinics in Cameroon. In French and English, with your amounts in FCFA.',
  apply: 'Register my organization',
  signIn: 'Sign in',
  globalLink: 'Zebron international',
  mySpace: 'My workspace',
  heroNote: 'You apply online in a few minutes. Zebron reviews it and switches on your applications.',

  appsEyebrow: 'The applications',
  appsTitle: 'Choose what your business needs.',
  appsText: 'Each application is switched on for your organization. Start with one and add others whenever you like.',
  posTitle: 'Zebron POS: the till',
  posText: 'For shops, supermarkets and pharmacies: barcodes, cash, MTN Mobile Money and Orange Money, receipts, products and stock, the sales journal and closing the day. Keeps selling with no connection.',
  appointmentsTitle: 'Online booking',
  appointmentsText: 'For salons, barbers, beauty institutes and clinics: your services, your staff’s hours, a page where customers book themselves, and the team calendar.',
  mailboxTitle: 'Organization mailbox',
  mailboxText: 'An email address in your name on zebron.org, mailboxes per department (front desk, admissions…) and your team answering in one place.',
  learningTitle: 'Training and tests',
  learningText: 'For schools and training centres: courses, quizzes and exams, training groups with assignments and learner follow-up, certificates anyone can check.',
  communityTitle: 'Community and announcements',
  communityText: 'A private space for your members: posts, chats, polls, and announcement banners on the dashboard.',

  forWhoTitle: 'Who is it for?',
  forWho: 'Shop|Supermarket|Pharmacy|Restaurant|Beauty salon|Barbershop|Garage|School|Training centre|Clinic|Professional services|Association',

  stepsEyebrow: 'How it works',
  stepsTitle: 'Three steps to get started.',
  step1Title: 'Apply',
  step1Text: 'Your organization’s name, your contact details, your type of business and the applications you want. NIU and RCCM are optional.',
  step2Title: 'Zebron reviews it',
  step2Text: 'We check the application and switch on your applications. You follow it online and get an email.',
  step3Title: 'Set up and invite',
  step3Text: 'Add your logo and colours, then invite your team with the right role: manager, staff, cashier.',

  madeForTitle: 'Made for Cameroon',
  madeFor1Title: 'In FCFA',
  madeFor1Text: 'Amounts in CFA francs, without cents, and Douala time.',
  madeFor2Title: 'French and English',
  madeFor2Text: 'Everyone picks their language, your customers too.',
  madeFor3Title: 'Weak connection? No problem',
  madeFor3Text: 'The till sells offline and sends the sales when the network returns. Zebron installs like an app on the phone.',
  madeFor4Title: 'A team that answers',
  madeFor4Text: 'A help assistant on every page, and support requests followed up by Zebron.',

  peopleTitle: 'Looking for a job or training?',
  peopleText: 'Zebron is open to everyone too: jobs in Cameroon, free courses and the blog.',
  jobs: 'Jobs in Cameroon',
  courses: 'Free courses',
  blog: 'The blog',

  ctaTitle: 'Ready to start?',
  ctaText: 'Register your organization, or write to us with your questions.',
  contact: 'Write to us',

  seoTitle: 'Zebron Cameroon | Point of sale, online booking and business tools',
  seoDescription: 'Point of sale (MTN Mobile Money, Orange Money, works offline), online booking, email and training for shops, salons, schools and clinics in Cameroon. In FCFA, in French and English.',
};

/** French unless the language is English. */
export function cameroonHomeText(languageCode: string | null | undefined): CameroonHomeText {
  return (languageCode ?? '').toLowerCase().startsWith('en') ? EN : FR;
}
