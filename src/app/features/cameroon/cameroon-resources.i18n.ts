/**
 * Text of the Cameroon resources page (/cm/ressources). French first, like
 * the Cameroon front door; English when the person chose it.
 *
 * Resource types and categories come from Firestore in English: TYPE_NAMES
 * and CATEGORY_NAMES give their French names by slug (the Firestore name is
 * used for any other slug, and in English).
 */
const FR = {
  breadcrumbHome: 'Zebron Cameroun',
  breadcrumbHere: 'Ressources',
  title: 'Ressources au Cameroun',
  intro: 'Emploi, création d’entreprise, impôts, études, papiers d’identité, droits et urgences : les services utiles au Cameroun, vérifiés sur le site officiel de chaque organisme.',
  searchLabel: 'Rechercher une ressource',
  searchPlaceholder: 'Rechercher : emploi, NIU, passeport…',

  typesTitle: 'Types de ressources',
  typesText: 'Choisissez un type pour ne voir que ces ressources.',
  allTypes: 'Toutes les ressources',
  allTypesText: 'Tous les types',
  soon: 'Bientôt',
  countOne: '1 ressource',
  countMany: '{0} ressources',

  areasLabel: 'Domaines',
  allAreas: 'Tous',

  resourcesTitle: 'Les ressources',
  loading: 'Chargement des ressources…',
  loadError: 'Les ressources n’ont pas pu être chargées. Vérifiez votre connexion et réessayez.',
  retry: 'Réessayer',
  empty: 'Aucune ressource ne correspond. Essayez un autre mot ou un autre type.',
  noneYet: 'Les premières ressources pour le Cameroun arrivent bientôt.',
  clear: 'Tout afficher',


  verifiedNote: 'Chaque fiche est vérifiée sur le site officiel de l’organisme ; la date de vérification figure sur la fiche.',
  allResources: 'Toutes les ressources Zebron',

  seoTitle: 'Ressources au Cameroun | Zebron',
  seoDescription: 'Les services utiles au Cameroun : emploi (FNE), création d’entreprise (CFCE, CCIMA), impôts et NIU, études en France, CNI et passeport, droits de l’homme et numéros d’urgence. Vérifiés sur les sites officiels.',
};

const EN: CameroonResourcesText = {
  breadcrumbHome: 'Zebron Cameroon',
  breadcrumbHere: 'Resources',
  title: 'Resources in Cameroon',
  intro: 'Jobs, starting a business, taxes, studies, identity documents, rights and emergencies: useful services in Cameroon, each checked on the organization’s official website.',
  searchLabel: 'Search resources',
  searchPlaceholder: 'Search: jobs, NIU, passport…',

  typesTitle: 'Types of resources',
  typesText: 'Choose a type to see only those resources.',
  allTypes: 'All resources',
  allTypesText: 'Every type',
  soon: 'Coming soon',
  countOne: '1 resource',
  countMany: '{0} resources',

  areasLabel: 'Areas',
  allAreas: 'All',

  resourcesTitle: 'The resources',
  loading: 'Loading resources…',
  loadError: 'The resources could not be loaded. Check your connection and try again.',
  retry: 'Try again',
  empty: 'No resource matches. Try another word or another type.',
  noneYet: 'The first resources for Cameroon are coming soon.',
  clear: 'Show all',


  verifiedNote: 'Every listing is checked on the organization’s official website; the date it was checked is on the listing.',
  allResources: 'All Zebron resources',

  seoTitle: 'Resources in Cameroon | Zebron',
  seoDescription: 'Useful services in Cameroon: jobs (FNE), starting a business (CFCE, CCIMA), taxes and NIU, studying in France, ID card and passport, human rights and emergency numbers. Checked on official websites.',
};

export type CameroonResourcesText = { readonly [K in keyof typeof FR]: string };

export function cameroonResourcesText(languageCode: string | null | undefined): CameroonResourcesText {
  return isEnglish(languageCode) ? EN : FR;
}

export function isEnglish(languageCode: string | null | undefined): boolean {
  return (languageCode ?? '').toLowerCase().startsWith('en');
}

/** French names and descriptions of the resource types (resourceTypes slugs). */
export const TYPE_NAMES: Readonly<Record<string, { name: string; description: string }>> = {
  service: { name: 'Service', description: 'Un lieu à visiter ou à appeler pour obtenir de l’aide.' },
  // On zebron.org the place type is called Organization (the seed script uses it as Service).
  organization: { name: 'Organisme', description: 'Un organisme à contacter ou à visiter pour obtenir de l’aide.' },
  'online-tool': { name: 'Outil en ligne', description: 'Un site ou une démarche à faire en ligne.' },
  hotline: { name: 'Ligne d’assistance', description: 'Un numéro à appeler.' },
  school: { name: 'Établissement d’enseignement', description: 'Une école, une université ou une grande école.' },
  program: { name: 'Programme', description: 'Un programme auquel on s’inscrit.' },
  event: { name: 'Événement', description: 'Un événement à une date donnée.' },
};

/** Icons of the resource types, by slug. */
export const TYPE_ICONS: Readonly<Record<string, string>> = {
  service: 'storefront',
  organization: 'apartment',
  'online-tool': 'language',
  hotline: 'call',
  school: 'school',
  program: 'how_to_reg',
  event: 'event',
};

/** French names of the categories, by slug (scripts/lib/seed-resources.mjs, and the older slugs on zebron.org). */
export const CATEGORY_NAMES: Readonly<Record<string, string>> = {
  food: 'Alimentation',
  'housing-and-shelter': 'Logement',
  'mental-health': 'Santé mentale',
  'health-care': 'Santé',
  'crisis-hotlines': 'Urgences',
  'substance-use': 'Addictions',
  employment: 'Emploi',
  'education-and-english-classes': 'Éducation',
  'legal-and-immigration': 'Droits et justice',
  'money-and-taxes': 'Argent et impôts',
  'utility-assistance': 'Eau et électricité',
  'basic-needs': 'Besoins essentiels',
  transportation: 'Transport',
  'child-care-and-families': 'Familles',
  'youth-programs': 'Jeunesse',
  'older-adults': 'Personnes âgées',
  'small-business': 'Entreprise',
  'government-and-public-services': 'Administration',
  're-entry': 'Réinsertion',
  'tech-bootcamps': 'Formations tech',
  // The same areas under their zebron.org slugs.
  'food-assistance': 'Alimentation',
  'immigration-legal': 'Droits et justice',
  'english-language-learning-program': 'Éducation',
  'housing-assistance': 'Logement',
  'business-entrepreneurship': 'Entreprise',
  bootcamps: 'Formations tech',
  healthcare: 'Santé',
};
