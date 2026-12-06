/**
 * Cameroon batch 2 of the public Resources directory: schools, universities,
 * grandes écoles and the official portals for competitive entrance exams
 * (concours), mostly in the big cities. Written in French (English for the
 * English-speaking universities and schools), country 'CM', shown on
 * /cm/ressources under the type School (or Online tool for the portals).
 *
 * Every listing was checked on 6 December 2026 against the institution's own
 * website (sourceUrl). Fees, dates and contacts are only given where the
 * official page states them; otherwise the listing sends people to the site.
 *
 * Checked and left out this time: ESSEC Douala (its address redirects to an
 * unrelated domain), ENSET Douala (site suspended), IRIC (site refused the
 * check), Université des Montagnes (placeholder page), ICT University and IAI
 * Cameroun (domains not found), ENSTP (page with name and address only),
 * EMIA and the Ministry of Defence (mindef.cm did not load), ENAM's main site
 * (enam.cm: not found; its concours portal is listed), Lycée Fustel de
 * Coulanges (fustel-yaounde.net refused the connection), Lycée Dominique
 * Savio, Collège Libermann, Collège Vogt, Saint Joseph's College Sasse (no
 * official website found). Most nursery and primary schools in Yaoundé and
 * Douala have no official website to check them against.
 *
 * Usage (from the project root):
 *   node scripts/seed-resources-cameroon-2.mjs                      # dry run (production project)
 *   GCLOUD_PROJECT=zebron-staging node scripts/seed-resources-cameroon-2.mjs --apply   # staging
 *   node scripts/seed-resources-cameroon-2.mjs --apply              # production, published
 */
import { seedResources, run, hours, NONE, FR_EN, EN } from "./lib/seed-resources.mjs";

const VERIFIED_ON = new Date("2026-12-06T12:00:00+01:00");
const FR = ["French"];
const SEE_SITE = { free: false, description: "Voir les frais sur le site" };
const SEE_SITE_EN = { free: false, description: "See the fees on the website" };
const CM = (address, city, state) => ({ address, city, state, country: "Cameroon" });

const RESOURCES = [
  // ================= Universités d'État =================
  {
    topic: "education", type: "school",
    name: "Université de Yaoundé I",
    slug: "universite-de-yaounde-1",
    description: "Université d'État fondée en 1962 : sciences, lettres et sciences humaines, sciences de l'éducation, médecine (FMSB), École normale supérieure, Polytechnique (ENSPY) et IUT du Bois.",
    website: "https://www.uy1.uninet.cm/", email: "rectorat@univ-yaounde1.cm",
    serviceArea: "Yaoundé",
    eligibility: "Titulaires du baccalauréat ou du GCE A Level ; concours pour les grandes écoles.",
    howToApply: "Préinscription en ligne sur preinscriptions.uninet.cm aux dates publiées sur le site de l'université. Les grandes écoles (ENSPY, ENS, FMSB) recrutent sur concours.",
    cost: SEE_SITE, languages: FR_EN, online: false, availability: NONE,
    tags: ["université", "enseignement supérieur", "licence", "master", "doctorat", "yaoundé", "université d'état"],
    sourceUrl: "https://uy1.uninet.cm/",
  },
  {
    topic: "education", type: "school",
    name: "Université de Yaoundé II – Soa",
    slug: "universite-de-yaounde-2-soa",
    description: "Université d'État : droit et science politique (FSJP), sciences économiques et de gestion (FSEG), avec l'ESSTIC, l'IRIC et l'IFORD. Une trentaine de licences et une cinquantaine de masters.",
    website: "https://site.univ-yaounde2.org/", phone: "+237 242 32 21 32", email: "courrier@univ-yaounde2.org",
    location: CM("B.P. 18 Soa", "Soa", "Centre"),
    serviceArea: "Soa et Yaoundé",
    eligibility: "Titulaires du baccalauréat ou du GCE A Level.",
    howToApply: "Suivez les avis d'inscription et les appels à candidatures publiés sur le site (autre numéro : +237 242 09 94 82).",
    cost: SEE_SITE, languages: FR_EN, online: false,
    availability: hours({ "monday-friday": ["08:00", "15:30"] }),
    tags: ["université", "droit", "économie", "gestion", "science politique", "enseignement supérieur", "yaoundé"],
    sourceUrl: "https://site.univ-yaounde2.org/",
  },
  {
    topic: "education", type: "school",
    name: "Université de Douala",
    slug: "universite-de-douala",
    description: "Université d'État : sciences, lettres, droit, économie, médecine et sciences pharmaceutiques, avec l'ENSET, l'ESSEC, l'IUT et l'Institut des Beaux-Arts.",
    website: "https://www.univ-douala.cm/", phone: "+237 233 40 11 28",
    location: CM("B.P. 2701, Ange Raphaël", "Douala", "Littoral"),
    serviceArea: "Douala",
    eligibility: "Titulaires du baccalauréat ou du GCE A Level ; concours pour les grandes écoles.",
    howToApply: "Préinscription en ligne aux dates publiées sur le site de l'université (autre numéro : +237 233 405 862).",
    cost: SEE_SITE, languages: FR_EN, online: false, availability: NONE,
    tags: ["université", "enseignement supérieur", "licence", "master", "doctorat", "douala", "université d'état"],
    sourceUrl: "https://www.univ-douala.cm/",
  },
  {
    topic: "education", type: "school",
    name: "University of Buea",
    slug: "university-of-buea",
    description: "English-speaking state university: arts, science, education, health sciences, engineering and technology, law, social and management sciences, agriculture and veterinary medicine.",
    website: "https://www.ubuea.cm/", phone: "+237 233 32 27 60", email: "info@ubuea.cm",
    location: CM("P.O. Box 63", "Buea", "South-West"),
    serviceArea: "Buea",
    eligibility: "Holders of the GCE A Level or the baccalauréat.",
    howToApply: "Apply online at ubstudent.online/admission when applications for the academic year are open (announced on the university website).",
    cost: SEE_SITE_EN, languages: EN, online: false, availability: NONE,
    tags: ["university", "université", "higher education", "anglophone", "buea", "state university"],
    sourceUrl: "https://www.ubuea.cm/",
  },
  {
    topic: "education", type: "school",
    name: "University of Bamenda",
    slug: "university-of-bamenda",
    description: "English-speaking state university in Bambili: science, arts, economics and management, health sciences, education, law, technology and teacher training colleges (HTTC, HTTTC).",
    website: "https://uniba.cm/", phone: "+237 233 366 033",
    location: CM("P.O. Box 39", "Bambili", "North-West"),
    serviceArea: "Bamenda",
    eligibility: "Holders of the GCE A Level or the baccalauréat.",
    howToApply: "Apply online at ubastudent.online/admission (link “Apply for Admission” on the website). Other number: +237 233 366 029.",
    cost: SEE_SITE_EN, languages: EN, online: false, availability: NONE,
    tags: ["university", "université", "higher education", "anglophone", "bamenda", "state university"],
    sourceUrl: "https://uniba.cm/",
  },
  {
    topic: "education", type: "school",
    name: "Université de Dschang",
    slug: "universite-de-dschang",
    description: "Université d'État de l'Ouest, avec des antennes à Yaoundé, Maroua et Bambui : agronomie, sciences, lettres, droit, économie et gestion.",
    website: "https://www.univ-dschang.org/", phone: "+237 233 45 13 81",
    serviceArea: "Dschang (antennes à Yaoundé, Maroua et Bambui)",
    eligibility: "Titulaires du baccalauréat ou du GCE A Level ; concours pour certaines filières.",
    howToApply: "Préinscription en ligne sur sigesonline.univ-dschang.org ; concours sur sigesonline.univ-dschang.org/concours.",
    cost: SEE_SITE, languages: FR_EN, online: false, availability: NONE,
    tags: ["université", "enseignement supérieur", "agronomie", "dschang", "ouest", "université d'état"],
    sourceUrl: "https://www.univ-dschang.org/",
  },
  {
    topic: "education", type: "school",
    name: "Université de Ngaoundéré",
    slug: "universite-de-ngaoundere",
    description: "Université d'État de l'Adamaoua (campus de Dang, annexe à Meiganga) : une dizaine d'établissements et environ 130 formations, de la licence au doctorat.",
    website: "https://www.univ-ndere.cm/",
    location: CM("B.P. 454, campus de Dang", "Ngaoundéré", "Adamaoua"),
    serviceArea: "Ngaoundéré",
    eligibility: "Titulaires du baccalauréat ou du GCE A Level.",
    howToApply: "Préinscription en ligne sur un-registration.univ-ndere.cm.",
    cost: SEE_SITE, languages: FR_EN, online: false, availability: NONE,
    tags: ["université", "enseignement supérieur", "ngaoundéré", "adamaoua", "université d'état"],
    sourceUrl: "https://www.univ-ndere.cm/",
  },
  {
    topic: "education", type: "school",
    name: "Université de Garoua",
    slug: "universite-de-garoua",
    description: "Université d'État créée en 2022 : droit et science politique, sciences économiques et de gestion, sciences de l'éducation, lettres et sciences humaines, sciences, avec une faculté de médecine et l'ESSEC.",
    website: "https://univ-garoua.cm/", phone: "+237 222 27 19 38", email: "rectorat@univ-garoua.cm",
    serviceArea: "Garoua",
    eligibility: "Titulaires du baccalauréat ou du GCE A Level.",
    howToApply: "Préinscription en ligne sur preinscriptions.univ-garoua.cm (autre numéro : +237 222 27 19 40).",
    cost: SEE_SITE, languages: FR_EN, online: false, availability: NONE,
    tags: ["université", "enseignement supérieur", "garoua", "nord", "université d'état"],
    sourceUrl: "https://univ-garoua.cm/",
  },
  {
    topic: "education", type: "school",
    name: "Université de Maroua",
    slug: "universite-de-maroua",
    description: "Université d'État de l'Extrême-Nord : École normale supérieure, École nationale supérieure polytechnique (ingénieurs en cinq ans), lettres, sciences, économie, droit et l'ENSMIP de Kaélé.",
    website: "https://www.univ-maroua.cm/", phone: "+237 222 29 50 46", email: "rectorat@univ-maroua.cm",
    location: CM("B.P. 46, campus de Kongola", "Maroua", "Extrême-Nord"),
    serviceArea: "Maroua",
    eligibility: "Titulaires du baccalauréat ou du GCE A Level ; concours pour l'ENS et l'école polytechnique.",
    howToApply: "Préinscription en ligne sur preinscription.univ-maroua.cm ; les résultats des concours sont publiés sur le site.",
    cost: SEE_SITE, languages: FR_EN, online: false, availability: NONE,
    tags: ["université", "enseignement supérieur", "maroua", "extrême-nord", "université d'état", "concours"],
    sourceUrl: "https://www.univ-maroua.cm/",
  },

  // ================= Grandes écoles (sur concours) =================
  {
    topic: "education", type: "school",
    name: "École Nationale Supérieure Polytechnique de Yaoundé (ENSPY)",
    slug: "enspy-polytechnique-yaounde",
    description: "La grande école d'ingénieurs de l'Université de Yaoundé I, à Melen : génie civil, électrique, informatique, industriel, télécommunications et mécanique.",
    website: "https://uy1.uninet.cm/ecole-nationale-superieure-polytechnique-de-yaounde/",
    serviceArea: "Yaoundé",
    eligibility: "Concours en première année (bac C, D, E ou F) et en troisième année.",
    howToApply: "Concours d'entrée (épreuves écrites de mathématiques et de physique). Avis de concours publiés sur le site de l'Université de Yaoundé I.",
    cost: SEE_SITE, languages: FR_EN, online: false, availability: NONE,
    tags: ["concours", "grande école", "ingénieur", "polytechnique", "enspy", "yaoundé"],
    sourceUrl: "https://uy1.uninet.cm/ecole-nationale-superieure-polytechnique-de-yaounde/",
  },
  {
    topic: "education", type: "school",
    name: "École Normale Supérieure de Yaoundé (ENS)",
    slug: "ens-yaounde",
    description: "Forme les professeurs de l'enseignement secondaire et les conseillers d'orientation (DIPES I et II, DIPCO), dans 14 départements.",
    website: "https://uy1.uninet.cm/ecole-normale-superieure/",
    serviceArea: "Yaoundé",
    eligibility: "Entrée sur concours.",
    howToApply: "Concours d'entrée : avis publiés sur le site de l'Université de Yaoundé I.",
    cost: SEE_SITE, languages: FR_EN, online: false, availability: NONE,
    tags: ["concours", "grande école", "enseignant", "professeur", "ens", "yaoundé"],
    sourceUrl: "https://uy1.uninet.cm/ecole-normale-superieure/",
  },
  {
    topic: "education", type: "school",
    name: "Faculté de Médecine et des Sciences Biomédicales (FMSB, ex-CUSS)",
    slug: "fmsb-medecine-yaounde",
    description: "La faculté de médecine de l'Université de Yaoundé I, héritière du CUSS : médecins, spécialistes, pharmaciens, chirurgiens-dentistes et techniciens biomédicaux.",
    website: "https://uy1.uninet.cm/faculte-de-medecine-et-des-sciences-biomedicales/", phone: "+237 222 31 12 24",
    location: CM("B.P. 1364", "Yaoundé", "Centre"),
    serviceArea: "Yaoundé",
    eligibility: "Entrée sur concours (médecine, pharmacie, odontologie).",
    howToApply: "Concours d'entrée : avis et résultats publiés sur le site de l'Université de Yaoundé I. Autres numéros : +237 222 31 05 86, +237 222 03 88 43.",
    cost: SEE_SITE, languages: FR_EN, online: false, availability: NONE,
    tags: ["concours", "médecine", "cuss", "fmsb", "pharmacie", "santé", "yaoundé"],
    sourceUrl: "https://uy1.uninet.cm/faculte-de-medecine-et-des-sciences-biomedicales/",
  },
  {
    topic: "education", type: "school",
    name: "École Supérieure des Sciences et Techniques de l'Information et de la Communication (ESSTIC)",
    slug: "esstic-yaounde",
    description: "L'école publique de journalisme et de communication, à Ngoa-Ekelle (Yaoundé) : licence, master et doctorat, cinq filières à l'entrée.",
    website: "https://www.esstic.cm/", phone: "+237 242 16 08 80", email: "infos@esstic.cm",
    serviceArea: "Yaoundé",
    eligibility: "Entrée sur concours.",
    howToApply: "Concours d'entrée : avis publiés sur le site de l'école (autre numéro : +237 242 02 45 27).",
    cost: SEE_SITE, languages: FR_EN, online: false, availability: NONE,
    tags: ["concours", "journalisme", "communication", "grande école", "esstic", "yaoundé"],
    sourceUrl: "https://www.esstic.cm/",
  },

  // ================= Établissements privés =================
  {
    topic: "education", type: "school",
    name: "Université Catholique d'Afrique Centrale (UCAC) – Institut Catholique de Yaoundé",
    slug: "ucac-universite-catholique-afrique-centrale",
    description: "Université catholique privée à Nkolbisson : sciences sociales et gestion, sciences juridiques et politiques, philosophie, théologie, droit canonique ; classes préparatoires, licence, master et doctorat.",
    website: "https://ucac-icy.net/", phone: "+237 222 23 74 00", email: "chefsous@ucac-icy.net",
    location: CM("B.P. 11628, Nkolbisson", "Yaoundé", "Centre"),
    serviceArea: "Yaoundé",
    eligibility: "Entrée sur concours, puis inscription.",
    howToApply: "Concours d'entrée et inscription : voir la page Admissions du site.",
    applyUrl: "https://ucac-icy.net/facultes/admissions-inscriptions-ucac/",
    cost: { free: false, description: "Payant : en 2025-2026, de 839 190 à 1 139 190 FCFA par an en licence selon la faculté" }, languages: FR_EN, online: false, availability: NONE,
    tags: ["université privée", "université catholique", "ucac", "licence", "master", "yaoundé"],
    sourceUrl: "https://ucac-icy.net/facultes/admissions-inscriptions-ucac/",
  },
  {
    topic: "education", type: "school",
    name: "Institut Ucac-Icam – École d'ingénieurs",
    slug: "institut-ucac-icam-douala",
    description: "École d'ingénieurs privée, accréditée par la CTI pour toutes ses formations, sur son campus de Douala.",
    website: "https://www.ucac-icam.com/",
    serviceArea: "Douala",
    eligibility: "Entrée sur concours.",
    howToApply: "Concours d'admission : calendrier et inscription sur la page Concours du site.",
    applyUrl: "https://ucac-icam.com/concours/",
    cost: SEE_SITE, languages: FR, online: false, availability: NONE,
    tags: ["école d'ingénieurs", "privé", "concours", "ingénieur", "douala"],
    sourceUrl: "https://www.ucac-icam.com/",
  },
  {
    topic: "education", type: "school",
    name: "Catholic University of Cameroon, Bamenda (CATUC)",
    slug: "catholic-university-of-cameroon-bamenda",
    description: "Private Catholic university in Big Mankon: HND, bachelor's, master's and PhD in health and medical sciences, business, humanities, science and technology, engineering and tropical agriculture.",
    website: "https://www.catuc.org/", phone: "+237 676 900 243", email: "info@catuc.org",
    location: CM("Big Mankon", "Bamenda", "North-West"),
    serviceArea: "Bamenda",
    eligibility: "Admission requirements by level are listed on the Admissions page.",
    howToApply: "Apply through the Admissions page. Application fee: 15,000 CFAF (undergraduate) or 20,000 CFAF (graduate).",
    applyUrl: "https://www.catuc.org/admissions",
    cost: { free: false, description: "Tuition 2026/2027: HND 300,000–400,000 CFAF a year; undergraduate 491,000–1,224,500 CFAF" }, languages: EN, online: false, availability: NONE,
    tags: ["private university", "catholic university", "hnd", "bachelor", "anglophone", "bamenda"],
    sourceUrl: "https://www.catuc.org/admissions",
  },

  // ================= Écoles maternelles, primaires et secondaires =================
  {
    topic: "education", type: "school",
    name: "American International School of Yaoundé (AISOY)",
    slug: "american-international-school-of-yaounde",
    description: "International school from pre-kindergarten (PreK-3) to grade 12, in English, with the IB Primary Years, Middle Years and Diploma programmes. Accredited by MSA and CIS.",
    website: "https://www.aisoy.org/", email: "info@aisoy.org",
    serviceArea: "Yaoundé",
    eligibility: "Children aged 3 and up; an admissions assessment decides placement.",
    howToApply: "Apply online from the Admissions page.",
    applyUrl: "https://www.aisoy.org/admissions/admissions-at-aisoy",
    cost: SEE_SITE_EN, languages: EN, online: false, availability: NONE,
    tags: ["école internationale", "maternelle", "primaire", "secondaire", "international school", "ib", "yaoundé"],
    sourceUrl: "https://www.aisoy.org/about-us/school-profile",
  },
  {
    topic: "education", type: "school",
    name: "Rain Forest International School (RFIS)",
    slug: "rain-forest-international-school",
    description: "Christian international day school in Yaoundé for secondary pupils (grades 6–12), taught in English, accredited by ACSI and MSA-CESS.",
    website: "https://rfis.org/", phone: "+237 677 937 162", email: "rfis-guidance@rfis.org",
    serviceArea: "Yaoundé",
    eligibility: "Secondary pupils (grades 6 to 12); entrance exams in English, French and maths.",
    howToApply: "Send the application forms listed on the Admissions page to rfis-guidance@rfis.org; the school then arranges the entrance exams.",
    applyUrl: "https://rfis.org/admissions/",
    cost: { free: false, description: "2026-27: US$12,500 a year (grades 7–12), US$7,500 (grade 6)" }, languages: EN, online: false, availability: NONE,
    tags: ["école internationale", "secondaire", "international school", "anglophone", "yaoundé"],
    sourceUrl: "https://rfis.org/admissions/",
  },

  // ================= Concours : portails officiels =================
  {
    topic: "education", type: "online",
    name: "Concours ENAM : inscription en ligne",
    slug: "concours-enam-inscription",
    description: "Le portail officiel d'inscription aux concours de l'École Nationale d'Administration et de Magistrature : administrateurs civils, régies financières, magistrats, greffiers (cycles A et B).",
    website: "https://concours.enam.cm/", email: "concours@enam.cm",
    serviceArea: "Cameroun",
    eligibility: "Conditions de chaque concours dans l'arrêté d'ouverture publié par le MINFOPRA.",
    howToApply: "Créez votre compte (« Nouveaux candidats »), puis connectez-vous et inscrivez-vous au concours. Les dates de l'année sont affichées sur le portail.",
    cost: { free: false, description: "Frais fixés par l'arrêté d'ouverture" }, languages: FR_EN, online: true, availability: NONE,
    tags: ["concours", "enam", "fonction publique", "magistrature", "administration", "inscription en ligne"],
    sourceUrl: "https://concours.enam.cm/",
  },
  {
    topic: "jobs", type: "online",
    name: "Concours administratifs du MINFOPRA",
    slug: "concours-administratifs-minfopra",
    description: "Le ministère de la Fonction publique publie le calendrier général, l'ouverture et les résultats des concours administratifs (ENAM, écoles de formation, recrutements directs).",
    website: "https://www.minfopra.gov.cm/",
    serviceArea: "Cameroun",
    eligibility: "Conditions de chaque concours dans son arrêté d'ouverture.",
    howToApply: "Consultez « Ouverture des concours » sur le site, puis inscrivez-vous sur concoursonline.minfopra.gov.cm : créez un compte, choisissez le concours, remplissez le formulaire, imprimez la quittance et payez dans un établissement financier agréé.",
    applyUrl: "https://concoursonline.minfopra.gov.cm/",
    cost: { free: false, description: "Frais fixés par l'arrêté d'ouverture de chaque concours" }, languages: FR_EN, online: true, availability: NONE,
    tags: ["concours", "fonction publique", "minfopra", "recrutement", "concours administratifs", "inscription en ligne"],
    sourceUrl: "https://www.minfopra.gov.cm/",
  },
  {
    topic: "education", type: "online",
    name: "MINESUP : universités, instituts et concours",
    slug: "minesup-enseignement-superieur",
    description: "Le ministère de l'Enseignement supérieur publie les concours d'entrée des instituts et écoles, la liste des universités d'État et des établissements privés agréés (IPES).",
    website: "https://www.minesup.gov.cm/", phone: "222 22 19 07", email: "sdacl@minesup.gov.cm",
    serviceArea: "Cameroun",
    eligibility: "Bacheliers et étudiants.",
    howToApply: "Rubrique « Concours » du site pour les avis de l'année ; vérifiez qu'un établissement privé est agréé dans la liste des IPES.",
    cost: { free: true, description: "Consultation gratuite" }, languages: FR_EN, online: true, availability: NONE,
    tags: ["concours", "enseignement supérieur", "université", "ipes", "minesup", "orientation"],
    sourceUrl: "https://www.minesup.gov.cm/",
  },
].map((item) => ({ ...item, country: "CM", verifiedOn: VERIFIED_ON }));

run(seedResources({ resources: RESOURCES, label: "Cameroon batch 2 (schools and concours)" }));
