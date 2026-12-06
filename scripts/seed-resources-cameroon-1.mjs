/**
 * Cameroon batch 1 of the public Resources directory: the first listings for
 * Cameroon (country 'CM'), shown on /cm/ressources and first in /resources for
 * visitors in Cameroon. Written in French, the language of most visitors.
 *
 * Every listing was checked on 6 December 2026 against the provider's own
 * website (sourceUrl). The emergency numbers come from France Diplomatie
 * (updated 5 November 2026), since no Cameroonian government page lists them.
 * Hours and addresses are only given where the official page states them.
 *
 * Checked and left out this time: CNPS (cnps.cm did not load), EducationUSA
 * at the U.S. Embassy (page refused automated checks), Orange Digital Center
 * Cameroun (its page says "coming soon"), ActivSpaces (site under
 * construction), MINEFOP (portal page with no services or contacts),
 * mybusiness.cm (domain for sale; business creation is listed through APME).
 *
 * Usage (from the project root):
 *   node scripts/seed-resources-cameroon-1.mjs                      # dry run (production project)
 *   GCLOUD_PROJECT=zebron-staging node scripts/seed-resources-cameroon-1.mjs --apply   # staging
 *   node scripts/seed-resources-cameroon-1.mjs --apply              # production, published
 */
import { seedResources, run, hours, NONE, FR_EN } from "./lib/seed-resources.mjs";

const VERIFIED_ON = new Date("2026-12-06T12:00:00+01:00");
const FR = ["French"];

const RESOURCES = [
  // ================= Emploi =================
  {
    topic: "jobs", type: "place",
    name: "Fonds National de l'Emploi (FNE)",
    slug: "fonds-national-de-l-emploi-fne",
    description: "Le service public de l'emploi au Cameroun : offres d'emploi, CVthèque pour les employeurs et programmes d'aide à l'emploi et à l'auto-emploi des jeunes.",
    website: "https://www.fnecm.org/", phone: "+237 222 22 51 81", email: "emploi@fnecm.org",
    serviceArea: "Cameroun",
    eligibility: "Chercheurs d'emploi et employeurs au Cameroun.",
    howToApply: "Créez votre compte sur le site du FNE (chercheur d'emploi ou employeur), puis consultez les offres et postulez en ligne.",
    applyUrl: "https://www.fnecm.org/inscription",
    cost: { free: true, description: "Gratuit : tous les services du FNE sont gratuits" }, languages: FR_EN, online: true, availability: NONE,
    tags: ["emploi", "offres d'emploi", "cv", "chercheur d'emploi", "auto-emploi", "jeunes", "cameroun"],
    sourceUrl: "https://www.fnecm.org/",
  },

  // ================= Entreprise =================
  {
    topic: "business", type: "place",
    name: "Centres de Formalités de Création d'Entreprises (CFCE) – APME",
    slug: "cfce-apme-creation-entreprise",
    description: "Le guichet unique pour créer son entreprise : les CFCE de l'Agence de Promotion des PME (APME) font toutes les démarches administratives en un seul endroit. L'APME accompagne aussi les PME.",
    website: "https://www.apme.cm/", phone: "+237 242 04 82 55", email: "info@apme.cm",
    location: { address: "Boulevard du Sultan Njoya, Tsinga", city: "Yaoundé", state: "Centre", country: "Cameroon" },
    serviceArea: "CFCE à Yaoundé, Douala, Bamenda, Bafoussam et Garoua",
    eligibility: "Toute personne qui crée une entreprise au Cameroun, et les PME existantes pour l'accompagnement.",
    howToApply: "Rendez-vous dans un CFCE (Yaoundé, Douala, Bamenda, Bafoussam ou Garoua) ou contactez l'APME.",
    cost: { free: false, description: "La création d'entreprise est payante ; l'accompagnement et la facilitation sont gratuits" }, languages: FR_EN, online: false, availability: NONE,
    tags: ["créer une entreprise", "cfce", "pme", "guichet unique", "entrepreneur", "cameroun"],
    sourceUrl: "https://apme.cm/cfce-2/",
  },
  {
    topic: "business", type: "place",
    name: "Chambre de Commerce, d'Industrie, des Mines et de l'Artisanat (CCIMA)",
    slug: "ccima-chambre-de-commerce-cameroun",
    description: "La chambre de commerce du Cameroun : fichier consulaire des entreprises, annuaire des entreprises, conseils pour créer son entreprise et événements d'affaires.",
    website: "https://www.ccima.cm/", phone: "+237 233 42 67 87", email: "siege@ccima.cm",
    location: { address: "Rue de la Chambre de Commerce, Bonanjo", city: "Douala", state: "Littoral", country: "Cameroon" },
    serviceArea: "Cameroun",
    eligibility: "Entreprises, commerçants, artisans et porteurs de projet.",
    howToApply: "Contactez le siège à Douala (aussi au +237 233 42 68 55) ou consultez les services sur le site.",
    cost: { free: false, description: "Selon le service" }, languages: FR_EN, online: false,
    availability: hours({ "monday-friday": ["08:00", "17:00"] }),
    tags: ["chambre de commerce", "entreprise", "fichier consulaire", "commerce", "artisanat", "cameroun"],
    sourceUrl: "https://www.ccima.cm/",
  },

  // ================= Impôts =================
  {
    topic: "money", type: "online",
    name: "Direction Générale des Impôts (DGI) : NIU et impôts en ligne",
    slug: "dgi-impots-cameroun-niu",
    description: "Obtenez votre Numéro d'Identifiant Unique (NIU) et faites vos déclarations d'impôts en ligne (IRPP, DSF, documents fiscaux) sur le site de la DGI.",
    website: "https://www.impots.cm/", phone: "8200",
    serviceArea: "Cameroun",
    eligibility: "Particuliers et entreprises au Cameroun.",
    howToApply: "Particuliers sans activité professionnelle : demandez votre NIU sur immatriculation.dgi.cm. Professionnels : immatriculation sur la plateforme de télédéclaration. Centre d'appel : 8200, du lundi au vendredi de 9 h à 17 h.",
    cost: { free: false, description: "Voir le site de la DGI" }, languages: FR_EN, online: true,
    availability: hours({ "monday-friday": ["09:00", "17:00"] }),
    tags: ["impôts", "niu", "numéro contribuable", "déclaration", "irpp", "cameroun"],
    sourceUrl: "https://www.impots.cm/",
  },

  // ================= Éducation =================
  {
    topic: "education", type: "online",
    name: "Campus France Cameroun",
    slug: "campus-france-cameroun",
    description: "L'information officielle pour étudier en France : choix des formations, coût et financement, calendrier et procédure de candidature « Études en France ».",
    website: "https://www.cameroun.campusfrance.org/",
    serviceArea: "Cameroun",
    eligibility: "Étudiants et élèves au Cameroun qui veulent étudier en France.",
    howToApply: "Suivez le calendrier de la campagne sur le site, puis commencez votre procédure en ligne (bouton « J'entame ma procédure »).",
    cost: { free: false, description: "Voir « Le coût et le financement des études » sur le site" }, languages: FR, online: true, availability: NONE,
    tags: ["étudier en france", "études", "université", "bourse", "visa étudiant", "cameroun"],
    sourceUrl: "https://www.cameroun.campusfrance.org/",
  },

  // ================= Administration =================
  {
    topic: "government", type: "online",
    name: "Carte nationale d'identité et passeport (DGSN)",
    slug: "dgsn-carte-identite-passeport",
    description: "La Délégation Générale à la Sûreté Nationale délivre la carte nationale d'identité (CNI) et le passeport. Les demandes passent par ses portails idcam.cm (CNI) et passcam.cm (passeport).",
    website: "https://www.dgsn.cm/", phone: "1500",
    serviceArea: "Cameroun",
    eligibility: "Citoyens camerounais.",
    howToApply: "CNI : idcam.cm. Passeport : passcam.cm (liens sur dgsn.cm). Centre de production des CNI : 1550. Informations et signalements : 1500.",
    cost: { free: false, description: "Voir les portails idcam.cm et passcam.cm" }, languages: FR_EN, online: true, availability: NONE,
    tags: ["cni", "carte d'identité", "passeport", "pièce d'identité", "police", "cameroun"],
    sourceUrl: "https://www.dgsn.cm/",
  },

  // ================= Droits =================
  {
    topic: "legal", type: "place",
    name: "Commission des Droits de l'Homme du Cameroun (CDHC)",
    slug: "commission-droits-de-l-homme-cameroun",
    description: "L'institution nationale qui promeut et protège les droits de l'homme et prévient la torture (loi n° 2019/014). Vous pouvez y dénoncer une violation des droits de l'homme.",
    website: "https://www.cdhc.cm/", phone: "+237 242 22 61 17", email: "cdhc@cdhc.cm",
    location: { address: "864, Avenue Winston Churchill, Hippodrome", city: "Yaoundé", state: "Centre", country: "Cameroon" },
    serviceArea: "Cameroun",
    eligibility: "Toute personne victime ou témoin d'une violation des droits de l'homme au Cameroun.",
    howToApply: "Contactez la Commission par téléphone, par e-mail ou au siège à Yaoundé (B.P. 20317), ou passez par la rubrique « Dénoncez les violations » du site.",
    cost: { free: false, description: "Renseignez-vous auprès de la Commission" }, languages: FR_EN, online: false, availability: NONE,
    tags: ["droits de l'homme", "plainte", "torture", "justice", "cameroun"],
    sourceUrl: "https://www.cdhc.cm/",
  },

  // ================= Urgences =================
  {
    topic: "crisis", type: "hotline",
    name: "Police secours et gendarmerie : numéros d'urgence au Cameroun",
    slug: "numeros-urgence-police-gendarmerie-cameroun",
    description: "Police secours : 17 (117 depuis un portable) à Yaoundé, Douala et Garoua. Gendarmerie : 13 (113 depuis un portable) dans le Centre, le Littoral, l'Ouest et le Nord-Ouest.",
    phone: "117",
    serviceArea: "Cameroun",
    eligibility: "Toute personne en danger ou témoin d'une urgence.",
    howToApply: "Appelez le 17 (police) ou le 13 (gendarmerie) ; depuis un portable, le 117 ou le 113.",
    cost: { free: true, description: "Gratuit" }, languages: FR_EN, online: false, availability: NONE,
    tags: ["urgence", "police", "gendarmerie", "17", "117", "sécurité", "cameroun"],
    sourceUrl: "https://www.diplomatie.gouv.fr/fr/information-par-pays/cameroun/conseils-aux-voyageurs-contacts-utiles",
  },
].map((item) => ({ ...item, country: "CM", verifiedOn: VERIFIED_ON }));

run(seedResources({ resources: RESOURCES, label: "Cameroon batch 1" }));
