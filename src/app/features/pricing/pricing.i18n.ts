/**
 * Text of the pricing page (/pricing), English and French. Kept with the page
 * so the server renders it and Admin → Prices can preview both languages.
 * Prices, package names and descriptions are entered in Admin → Prices.
 */
const EN = {
  seoTitle: 'Prices of Zebron applications for organizations | Zebron',
  seoDescription: 'What Zebron applications and packages cost for organizations in Cameroon (FCFA) and the United States (USD), what each includes, and what is free.',
  title: 'Prices',
  intro: 'What Zebron costs for shops, schools, associations and companies: every price, what it includes and its limits.',
  countryLabel: 'Show prices for',
  countryXAF: 'Cameroon (FCFA)',
  countryUSD: 'United States (USD)',
  packagesTitle: 'Packages',
  packagesText: 'Several applications together, for one price.',
  applicationsTitle: 'Applications',
  applicationsText: 'Take one application on its own. You can ask for more later.',
  perMonth: '/ month',
  perYear: '/ year',
  or: 'or',
  free: 'Free',
  setupFee: 'One-time setup fee:',
  noSetupFee: 'No setup fee',
  askPrice: 'Contact us for the price in this country.',
  contains: 'Applications in this package',
  included: 'Included',
  limits: 'Limits',
  freePart: 'Free',
  freeTitle: 'Free on Zebron',
  startTitle: 'How to start',
  startText: 'Register your organization, then ask for the applications you want. Nothing is paid on this page: Zebron reviews your request and agrees the details with you.',
  memberText: 'Already on Zebron? Owners, administrators and managers ask for an application in Administration → Contract & Billing.',
  apply: 'Register my organization',
  contact: 'Contact Zebron',
  preparingTitle: 'Prices are being prepared',
  preparingText: 'We will show the prices of Zebron applications here. Until then, contact us and we will answer your questions.',
  errorTitle: 'The prices could not be loaded',
  errorText: 'Check your connection and try again.',
  retry: 'Try again',
};

export type PricingText = typeof EN;

const FR: PricingText = {
  seoTitle: 'Tarifs des applications Zebron pour les organisations | Zebron',
  seoDescription: 'Le prix des applications et des formules Zebron pour les organisations au Cameroun (FCFA) et aux États-Unis (USD), ce qui est compris et ce qui est gratuit.',
  title: 'Tarifs',
  intro: 'Ce que coûte Zebron pour les boutiques, écoles, associations et entreprises : chaque prix, ce qu’il comprend et ses limites.',
  countryLabel: 'Afficher les tarifs pour',
  countryXAF: 'Cameroun (FCFA)',
  countryUSD: 'États-Unis (USD)',
  packagesTitle: 'Formules',
  packagesText: 'Plusieurs applications ensemble, pour un seul prix.',
  applicationsTitle: 'Applications',
  applicationsText: 'Prenez une application seule. Vous pourrez en demander d’autres plus tard.',
  perMonth: '/ mois',
  perYear: '/ an',
  or: 'ou',
  free: 'Gratuit',
  setupFee: 'Frais d’installation, une seule fois :',
  noSetupFee: 'Sans frais d’installation',
  askPrice: 'Contactez-nous pour le tarif dans ce pays.',
  contains: 'Applications de cette formule',
  included: 'Compris',
  limits: 'Limites',
  freePart: 'Gratuit',
  freeTitle: 'Gratuit sur Zebron',
  startTitle: 'Comment commencer',
  startText: 'Inscrivez votre organisation, puis demandez les applications voulues. Rien ne se paie sur cette page : Zebron examine votre demande et convient des détails avec vous.',
  memberText: 'Déjà sur Zebron ? Les propriétaires, administrateurs et gestionnaires demandent une application dans Administration → Contrat et facturation.',
  apply: 'Inscrire mon organisation',
  contact: 'Contacter Zebron',
  preparingTitle: 'Les tarifs sont en préparation',
  preparingText: 'Nous afficherons ici les tarifs des applications Zebron. En attendant, contactez-nous et nous répondrons à vos questions.',
  errorTitle: 'Les tarifs n’ont pas pu être chargés',
  errorText: 'Vérifiez votre connexion et réessayez.',
  retry: 'Réessayer',
};

export function pricingText(language: string): PricingText {
  return language === 'fr' ? FR : EN;
}
