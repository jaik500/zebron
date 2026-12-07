/**
 * Publish four Zebron Blog posts on Cameroon's competitive entrance exams
 * (concours), each in French and in English, shown only in Cameroon:
 *
 *   overview   Les grands concours au Cameroun : calendrier, conditions, dossier
 *   EMIA       École Militaire Interarmées (officers)
 *   ENAM       École Nationale d'Administration et de Magistrature
 *   medicine   ENAFM, the national medicine, pharmacy and dentistry exam
 *
 * Facts checked on 6 December 2026 against the 2026 session: MINFOPRA's site
 * and the ENAM 2026/2027 notices, the schools' own sites, and press or guide
 * sites where the official text could not be read (they are named in the
 * Sources of each post). Every 2026 deadline has passed on that date, so the
 * posts give the 2026 figures as a guide and tell readers to check the next
 * session's arrêté or communiqué. Review them when the 2027 notices come out.
 *
 * The posts link to the schools' Zebron resource listings (/resources/{slug},
 * added in 5512b06) and to /cm/ressources. EMIA has no listing yet.
 *
 * Order: English then French for each subject, overview last, so the French
 * overview is the newest post and comes first in the feed.
 *
 * Usage (from the project root):
 *   node scripts/seed-blog-cameroon-concours.mjs                     # dry run
 *   GCLOUD_PROJECT=zebron-staging node scripts/seed-blog-cameroon-concours.mjs --apply   # staging (gcloud login)
 *   node scripts/seed-blog-cameroon-concours.mjs --apply --draft     # production, as drafts
 *   node scripts/seed-blog-cameroon-concours.mjs --apply             # production, published
 *   node scripts/seed-blog-cameroon-concours.mjs --apply --overwrite # replace them (comments, reactions and dates are kept)
 */
import { run, seedBlogPosts } from "./lib/seed-blog-posts.mjs";
import { creditsSection, imageAlt, infographic } from "./blog-images/credits.mjs";

// Covers (Wikimedia Commons, see blog-images/credits.mjs): buildings and cities, no insignia.
const IMG = {
  medicine: "cm-fmsb-yaounde-entrance.webp",
  enam: "cm-enam-yaounde.webp",
  emia: "cm-yaounde-seven-hills.webp",
  overview: "cm-yaounde-1-campus.webp",
};

const RESOURCES = "https://zebron.org/cm/ressources";
/** A Zebron resource listing (staging and zebron.org share the slugs). */
const R = (slug) => `https://zebron.org/resources/${slug}`;

const NOTICE_FR = `> **Vérifiez toujours l'arrêté ou le communiqué officiel de l'année.** Les conditions, les dates, les âges limites et les frais changent d'une session à l'autre. Les chiffres ci-dessous sont ceux de la **session 2026**, vérifiés le **6 décembre 2026** : ils servent de repère, pas de règle.`;

const NOTICE_EN = `> **Always check the official arrêté or communiqué for the year.** Conditions, dates, age limits and fees change from one session to the next. The figures below are those of the **2026 session**, checked on **6 December 2026**: use them as a guide, not as the rule.`;

const FRAUD_FR = `# Attention aux arnaques

- **Aucune place ne s'achète.** Toute personne qui promet une admission contre de l'argent vous escroque, et la fraude peut vous faire exclure du concours.
- Payez les frais **uniquement** par le canal indiqué dans l'arrêté (banque, Trésor, plateforme officielle), et gardez le reçu.
- Les listes de candidats et les résultats officiels sont publiés par le ministère ou l'école. Une liste reçue sur WhatsApp n'est pas une preuve.
- Les formulaires officiels sont téléchargeables sur les sites des ministères et des écoles.`;

const FRAUD_EN = `# Beware of scams

- **No place can be bought.** Anyone who promises admission for money is cheating you, and fraud can get you excluded from the concours.
- Pay fees **only** through the channel named in the arrêté (bank, Treasury, official platform), and keep the receipt.
- Official candidate lists and results are published by the ministry or the school. A list received on WhatsApp is not proof.
- Official forms can be downloaded from the ministries' and schools' websites.`;

const EMIA_SOURCES = `
- [Kamerpower : communiqué de lancement du concours EMIA (session janvier 2026)](https://kamerpower.com/cameroon-government-launches-competitive-entrance-emia-yaounde/)
- [Kamerpower : concours EMIA, épreuves des 17 et 18 janvier 2026](https://kamerpower.com/fr/events/concours-emia-cameroun-yaounde-forces-de-defense/)
- [Infos Pratiques Cameroun : concours EMIA, conditions et épreuves (guide)](https://infospratiques.cm/concours-emia-cameroun/)
- [Ministère de la Défense (MINDEF)](https://www.mindef.gov.cm)`;

const ENAM_SOURCES = `
- [MINFOPRA : site officiel, ouvertures de concours et résultats](https://www.minfopra.gov.cm)
- [MINFOPRA : inscription aux concours en ligne](https://concoursonline.minfopra.gov.cm/)
- [ENAM : site officiel (formulaires)](https://www.enam.cm)
- [Avis de recrutement ENAM 2026/2027 : 70 élèves, cycle A, Division administrative](https://cm.minajobs.net/42576)
- [Avis de recrutement ENAM 2026/2027 : 50 élèves, cycle B, Division administrative](https://cm.minajobs.net/42577)
- [Arrêté du 4 juin 2026 : 20 élèves, cycle B, Division des Régies financières (résumé)](https://app.maathis.com/droit/cameroun/arrete/minfopra-arrete-n-minfopradu-04-juin-2026-portant-ouverture-dun-concours-recrute)`;

const MED_SOURCES = `
- [MINESUP : site officiel (arrêtés et résultats)](https://www.minesup.gov.cm)
- [Université de Yaoundé I](https://uy1.uninet.cm/)
- [Infos Concours Éducation : arrêté d'ouverture de l'ENAFM 2026-2027 (6 juillet 2026)](https://infosconcourseducation.com/arrete-concours-fmsb-2026/)
- [Infos Concours Éducation : date et centres du concours 2026](https://infosconcourseducation.com/concours-fmsb-2026-date-et-centres-des-candidats/)`;

const OVERVIEW_SOURCES = `
- [MINFOPRA : site officiel, saison des concours administratifs 2026](https://www.minfopra.gov.cm)
- [MINFOPRA : inscription aux concours en ligne](https://concoursonline.minfopra.gov.cm/)
- [ENSPY : concours d'entrée 2026-2027](https://polytechnique.cm/concours-dentree-a-lenspy-2026-2027)
- [ENS de Yaoundé : concours](https://www.ens-yde.cm/category/concours/)
- [ESSEC Douala : concours 2026](https://www.essec-dla.com/concours/)
- [ESSTIC : actualités du concours](https://esstic.cm/index.php/actualite)
- [Infos Pratiques Cameroun : concours ESSTIC/ASMAC 2026](https://infospratiques.cm/concours-esstic-asmac-yaounde-2026/)
- [IRIC (Université de Yaoundé II)](https://www.iricuy2.com)
- [Infos Pratiques Cameroun : concours des gardiens de la paix 2026](https://infospratiques.cm/concours-gardiens-paix-cameroun-2026/)
- [DGSN : plateforme des concours de la police](https://www.concours-dgsn.cm)
- [Infos Pratiques Cameroun : concours de la gendarmerie (guide)](https://infospratiques.cm/concours-gendarmerie-cameroun/)
${EMIA_SOURCES}
${ENAM_SOURCES}
${MED_SOURCES}`;

const POSTS = [
  // ---------------- Medicine ----------------
  {
    id: "medical-school-entrance-exam-cameroon",
    language: "en",
    title: "Getting into medical school in Cameroon: the national exam (ENAFM)",
    topic: "Education",
    cover: "teal",
    coverImage: `{{image:${IMG.medicine}}}`,
    coverImageAlt: imageAlt(IMG.medicine, "en"),
    excerpt:
      "Medicine, pharmacy and dentistry in Cameroon's state faculties, including FMSB in Yaoundé, go through one national exam. How it works, when it takes place and how to prepare.",
    content: `
${NOTICE_EN}

# One national exam

Places in medicine, pharmacy and dentistry in Cameroon's **state** faculties, including the **Faculty of Medicine and Biomedical Sciences (FMSB) of the University of Yaoundé I**, are filled through a single national competitive exam: the **Examen National d'Aptitude à la Formation Médicale, Pharmaceutique et Odontostomatologique** (ENAFM), opened each year by an order (arrêté) of the Ministry of Higher Education (**MINESUP**).

For the 2026-2027 academic year:

- the opening order was reported in **early July 2026**;
- the written exam took place in **early September 2026** (sources give 4 or 6 September), in several centres including FMSB Yaoundé;
- the results have been published.

Candidates had to bring their **valid national ID card**, the **receipt of their online application** and a **non-programmable calculator**, and to be there at 7 a.m.

# What we could not confirm

We could not read the 2026 order itself, so we do not give the **fee**, the **number of places per faculty**, the **accepted Baccalauréat or GCE A Level series**, or any **age limit**. Guide sites give different amounts. **Check the year's arrêté** on the MINESUP website before you pay anything.

# Getting ready

- The exam is for students with a **science** background: work on biology, chemistry and physics from your final secondary year.
- Watch the MINESUP website and the University of Yaoundé I website from **June**: the window to apply online is short.
- Prepare your documents early: ID card, birth certificate, and your Baccalauréat or GCE results once published.
- Private medical schools have their own admission rules: ask each school, and check that it is approved by MINESUP.

${FRAUD_EN}

# Continue on Zebron

On Zebron: [FMSB, Faculty of Medicine, Yaoundé](${R("fmsb-medecine-yaounde")}), [MINESUP](${R("minesup-enseignement-superieur")}), the [University of Yaoundé I](${R("universite-de-yaounde-1")}), the [University of Douala](${R("universite-de-douala")}) and the [University of Buea](${R("university-of-buea")}). More schools in [Zebron's Cameroon resources](${RESOURCES}).

${creditsSection([IMG.medicine], "en")}

# Sources
${MED_SOURCES}`,
  },
  {
    id: "concours-medecine-cameroun-enafm",
    language: "fr",
    translationOf: "medical-school-entrance-exam-cameroon",
    title: "Entrer en médecine au Cameroun : l'examen national (ENAFM)",
    topic: "Education",
    cover: "teal",
    coverImage: `{{image:${IMG.medicine}}}`,
    coverImageAlt: imageAlt(IMG.medicine, "fr"),
    excerpt:
      "Médecine, pharmacie et odontostomatologie dans les facultés d'État, dont la FMSB de Yaoundé : un seul examen national. Comment il fonctionne, quand il a lieu et comment s'y préparer.",
    content: `
${NOTICE_FR}

# Un seul examen national

Les places en médecine, pharmacie et odontostomatologie des facultés **d'État**, dont la **Faculté de Médecine et des Sciences Biomédicales (FMSB) de l'Université de Yaoundé I**, sont attribuées par un examen national unique : l'**Examen National d'Aptitude à la Formation Médicale, Pharmaceutique et Odontostomatologique** (ENAFM), ouvert chaque année par arrêté du **MINESUP**.

Pour l'année académique 2026-2027 :

- l'arrêté d'ouverture a été signalé **début juillet 2026** ;
- l'épreuve écrite a eu lieu **début septembre 2026** (les sources donnent le 4 ou le 6 septembre), dans plusieurs centres dont la FMSB à Yaoundé ;
- les résultats ont été publiés.

Les candidats devaient se présenter à 7 h avec leur **carte nationale d'identité** valide, le **reçu de candidature en ligne** et une **calculatrice non programmable**.

# Ce que nous n'avons pas pu confirmer

Nous n'avons pas pu lire l'arrêté 2026 lui-même : nous ne donnons donc ni les **frais**, ni le **nombre de places par faculté**, ni les **séries de baccalauréat ou de GCE A Level acceptées**, ni un éventuel **âge limite**. Les sites de conseils donnent des montants différents. **Vérifiez l'arrêté de l'année** sur le site du MINESUP avant de payer quoi que ce soit.

# Se préparer

- L'examen s'adresse aux élèves de filière **scientifique** : travaillez la biologie, la chimie et la physique du programme de terminale.
- Surveillez le site du MINESUP et celui de l'Université de Yaoundé I dès **juin** : la période d'inscription en ligne est courte.
- Préparez vos pièces tôt : CNI, acte de naissance, puis relevé du baccalauréat ou du GCE dès sa publication.
- Les écoles privées de médecine ont leurs propres règles d'admission : renseignez-vous auprès de chacune, et vérifiez qu'elle est agréée par le MINESUP.

${FRAUD_FR}

# Continuer sur Zebron

Sur Zebron : la [FMSB, Faculté de médecine de Yaoundé](${R("fmsb-medecine-yaounde")}), le [MINESUP](${R("minesup-enseignement-superieur")}), l'[Université de Yaoundé I](${R("universite-de-yaounde-1")}), l'[Université de Douala](${R("universite-de-douala")}) et l'[Université de Buea](${R("university-of-buea")}). D'autres écoles dans les [ressources Cameroun de Zebron](${RESOURCES}).

${creditsSection([IMG.medicine], "fr")}

# Sources
${MED_SOURCES}`,
  },

  // ---------------- ENAM ----------------
  {
    id: "enam-entrance-exam-cameroon",
    language: "en",
    title: "The ENAM concours: conditions, file and calendar",
    topic: "Education",
    cover: "violet",
    coverImage: `{{image:${IMG.enam}}}`,
    coverImageAlt: imageAlt(IMG.enam, "en"),
    excerpt:
      "Cycle A or B, administrative division or financial services: who can sit the ENAM exam, the age limits, the 25,000 FCFA fee and the 2026 calendar, from MINFOPRA's notices.",
    content: `
${NOTICE_EN}

# What ENAM is

The **École Nationale d'Administration et de Magistrature** (ENAM) in Yaoundé trains senior civil servants and, in its magistracy division, judges and court registrars. Its entrance exams are opened by orders of the **Ministry of the Public Service (MINFOPRA)** during the season of administrative concours, which opened on **4 June 2026**.

# The 2026/2027 concours

| Concours | Places | Diploma | Age at 1 January 2026 |
| --- | ---: | --- | --- |
| Administrative division, cycle A | 70 | Licence (or listed professional licences) | 17 to 32 (category B civil servants: up to 45, with 5 years in grade) |
| Administrative division, cycle B | 50 | Baccalauréat, GCE A Level (2 subjects) or Capacité en droit | 17 to 32 |
| Financial services division, cycle B | 20 | Baccalauréat, GCE A Level (2 subjects) or Capacité en droit | 17 to 32 |

- In cycle A, places were split between **general administration** (40), **labour administration** (20) and **social affairs** (10), with a few places kept for serving civil servants.
- Holders of a disability card may get an age waiver of up to **5 years**.
- We could not confirm a **magistracy** (auditeurs de justice) concours for 2026: watch MINFOPRA's announcements.

# The file

- Fee: **25,000 FCFA**, paid in cash at a **BICEC** branch, against a receipt.
- Application form with a 1,500 FCFA stamp, downloaded from **enam.cm**, and a stamped envelope.
- Certified copy of the diploma, with a certificate of presentation of the original signed by the governor, prefect or sub-prefect.
- For the administrative division: police record (bulletin n°3), medical certificate and birth certificate, each less than 3 months old.
- Deadlines in 2026: **14 August** (financial services) and **21 August** (administrative division), at ENAM or at the regional delegations.

# The exams

In 2026 the written exams were held in Yaoundé: **5 and 6 September** for cycle B and **12 and 13 September** for cycle A. Papers: **general knowledge**, **constitutional law**, **general economics** and a **specialty paper** (for cycle A: administrative law, labour law or psychology, depending on the section). Those who pass the written exams sit a **grand oral** and a **language oral**. The final results for 2026/2027 were published on **13 October 2026**.

# Getting ready

- The season usually opens in **June**: watch minfopra.gov.cm and its online registration platform from May.
- Read the newspapers and follow public affairs: general knowledge counts.
- Practise essays and summaries in both official languages.

${FRAUD_EN}

# Continue on Zebron

On Zebron: [ENAM concours registration](${R("concours-enam-inscription")}) and [MINFOPRA's administrative concours](${R("concours-administratifs-minfopra")}). More schools in [Zebron's Cameroon resources](${RESOURCES}).

${creditsSection([IMG.enam], "en")}

# Sources
${ENAM_SOURCES}`,
  },
  {
    id: "concours-enam-cameroun",
    language: "fr",
    translationOf: "enam-entrance-exam-cameroon",
    title: "Le concours de l'ENAM : conditions, dossier et calendrier",
    topic: "Education",
    cover: "violet",
    coverImage: `{{image:${IMG.enam}}}`,
    coverImageAlt: imageAlt(IMG.enam, "fr"),
    excerpt:
      "Cycle A ou B, division administrative ou régies financières : qui peut se présenter, les âges limites, les 25 000 FCFA de frais et le calendrier 2026, d'après les avis du MINFOPRA.",
    content: `
${NOTICE_FR}

# L'ENAM en bref

L'**École Nationale d'Administration et de Magistrature** (ENAM) de Yaoundé forme les cadres de l'administration et, dans sa division judiciaire, les magistrats et les greffiers. Ses concours sont ouverts par arrêtés du **ministère de la Fonction publique et de la Réforme administrative (MINFOPRA)**, pendant la saison des concours administratifs, ouverte le **4 juin 2026**.

# Les concours 2026/2027

| Concours | Places | Diplôme | Âge au 1er janvier 2026 |
| --- | ---: | --- | --- |
| Division administrative, cycle A | 70 | Licence (ou licences professionnelles listées) | 17 à 32 ans (fonctionnaires de catégorie B : jusqu'à 45 ans, avec 5 ans d'ancienneté dans le grade) |
| Division administrative, cycle B | 50 | Baccalauréat, GCE A Level (2 matières) ou Capacité en droit | 17 à 32 ans |
| Division des régies financières, cycle B | 20 | Baccalauréat, GCE A Level (2 matières) ou Capacité en droit | 17 à 32 ans |

- En cycle A, les places étaient réparties entre **administration générale** (40), **administration du travail** (20) et **affaires sociales** (10), avec quelques places réservées aux fonctionnaires.
- Les titulaires d'une carte d'invalidité peuvent bénéficier d'une dispense d'âge allant jusqu'à **5 ans**.
- Nous n'avons pas pu confirmer de concours de la **division judiciaire** (auditeurs de justice) en 2026 : surveillez les annonces du MINFOPRA.

# Le dossier

- Frais : **25 000 FCFA**, versés en espèces dans une agence **BICEC**, contre reçu.
- Demande d'inscription timbrée à 1 500 FCFA, à télécharger sur **enam.cm**, et une enveloppe timbrée.
- Copie certifiée du diplôme, avec l'attestation de présentation de l'original signée par le gouverneur, le préfet ou le sous-préfet.
- Pour la division administrative : bulletin n°3 du casier judiciaire, certificat médical et acte de naissance de moins de 3 mois.
- Dates limites en 2026 : **14 août** (régies financières) et **21 août** (division administrative), à l'ENAM ou dans les délégations régionales.

# Les épreuves

En 2026, les écrits ont eu lieu à Yaoundé : les **5 et 6 septembre** pour le cycle B, les **12 et 13 septembre** pour le cycle A. Épreuves : **culture générale**, **droit constitutionnel**, **économie générale** et une **épreuve de spécialité** (en cycle A : droit administratif, droit du travail ou psychologie selon la section). Les admissibles passent un **grand oral** et un **oral de langue**. Les résultats définitifs 2026/2027 ont été publiés le **13 octobre 2026**.

# Se préparer

- La saison s'ouvre en général en **juin** : surveillez minfopra.gov.cm et sa plateforme d'inscription en ligne dès mai.
- Lisez la presse et suivez l'actualité publique : la culture générale compte.
- Entraînez-vous aux dissertations et aux résumés dans les deux langues officielles.

${FRAUD_FR}

# Continuer sur Zebron

Sur Zebron : [inscription au concours de l'ENAM](${R("concours-enam-inscription")}) et [concours administratifs du MINFOPRA](${R("concours-administratifs-minfopra")}). D'autres écoles dans les [ressources Cameroun de Zebron](${RESOURCES}).

${creditsSection([IMG.enam], "fr")}

# Sources
${ENAM_SOURCES}`,
  },

  // ---------------- EMIA ----------------
  {
    id: "emia-entrance-exam-cameroon",
    language: "en",
    title: "Becoming an officer: the EMIA concours in Yaoundé",
    topic: "Education",
    cover: "slate",
    coverImage: `{{image:${IMG.emia}}}`,
    coverImageAlt: imageAlt(IMG.emia, "en"),
    excerpt:
      "The Combined Arms Military Academy (EMIA) trains the officers of Cameroon's armed forces. Categories, age limits, the 20,000 FCFA file and the exam stages, from the latest communiqué.",
    content: `
${NOTICE_EN}

# What EMIA is

The **École Militaire Interarmées** (EMIA) in Yaoundé trains the officers of Cameroon's army, navy, air force and gendarmerie. Its concours is launched by a communiqué of the **Minister Delegate at the Presidency in charge of Defence** (MINDEF).

The latest session we could check was announced in **September 2025**, with files due by the end of **December 2025** and written exams on **17 and 18 January 2026** in Yaoundé, for about **200** officer cadets. If the next session follows the same rhythm, its communiqué would come out in the autumn: **we could not confirm it**, so watch MINDEF's announcements.

# Who can apply (2026 session)

| Category | Places | Diploma | Age at 31 December 2026 |
| --- | ---: | --- | --- |
| A: direct recruitment | 125 | Baccalauréat or GCE A Level (3 subjects), plus a year of higher education passed | 18 to 23 |
| B1: serving soldiers | 15 | GCE A Level or Baccalauréat, 5 years of service | up to 30 |
| B2: serving soldiers | 5 | Higher-education diploma, 5 years of service | up to 32 |
| C: specialists | 40 | Higher-education diploma in a listed field (IT, engineering, telecoms, law, economics, management, mathematics, psychology, natural sciences…) | 18 to 26 |
| D: doctors | 10 | Doctorate in medicine | see the communiqué |

Other conditions: be **Cameroonian**, open to **men and women**, **single and without children**, in good health and with a clean police record. Guide sites mention a minimum height of **1.68 m for men and 1.60 m for women**: we could not confirm it in the communiqué, so check it.

# The file (2026 session)

- Receipt of **20,000 FCFA** paid to the Human Resources Department of the Ministry of Defence.
- Handwritten application to the Minister Delegate, with a 1,000 FCFA fiscal stamp.
- Birth certificate and police record (less than 3 months old), certified copy of the diploma with the certificate of presentation of the original, nationality certificate, certificate of single status, CV, and for categories A and C the certificate of enrolment in higher education.
- An A4 envelope with a 500 FCFA stamp.
- Files are filed at the Human Resources Department of the Ministry of Defence in Yaoundé.

# The stages

${infographic("cm-emia-stages-en.svg", "The EMIA concours in five stages: file at the Ministry of Defence, written exams, sports tests, interview, medical examination. Each stage eliminates candidates. Illustration: Zebron")}

Written exams (general knowledge, mathematics, French, English and, depending on the category, physics), then **sports tests**, an **interview** and a **medical examination**. Each stage eliminates candidates: train physically well before the written results.

${FRAUD_EN}

# Continue on Zebron

See the military schools and other training in [Zebron's Cameroon resources](${RESOURCES}).

${creditsSection([IMG.emia, "cm-emia-stages-en.svg"], "en")}

# Sources
${EMIA_SOURCES}`,
  },
  {
    id: "concours-emia-cameroun",
    language: "fr",
    translationOf: "emia-entrance-exam-cameroon",
    title: "Devenir officier : le concours de l'EMIA à Yaoundé",
    topic: "Education",
    cover: "slate",
    coverImage: `{{image:${IMG.emia}}}`,
    coverImageAlt: imageAlt(IMG.emia, "fr"),
    excerpt:
      "L'École Militaire Interarmées (EMIA) forme les officiers des forces de défense. Catégories, âges limites, dossier de 20 000 FCFA et étapes du concours, d'après le dernier communiqué.",
    content: `
${NOTICE_FR}

# L'EMIA en bref

L'**École Militaire Interarmées** (EMIA) de Yaoundé forme les officiers de l'armée de terre, de la marine, de l'armée de l'air et de la gendarmerie. Son concours est lancé par un communiqué du **ministre délégué à la Présidence chargé de la Défense** (MINDEF).

La dernière session que nous avons pu vérifier a été annoncée en **septembre 2025**, avec dépôt des dossiers jusqu'à fin **décembre 2025** et épreuves écrites les **17 et 18 janvier 2026** à Yaoundé, pour environ **200** élèves-officiers. Si la prochaine session suit le même rythme, son communiqué paraîtra à l'automne : **nous n'avons pas pu le confirmer**, surveillez donc les annonces du MINDEF.

# Qui peut se présenter (session 2026)

| Catégorie | Places | Diplôme | Âge au 31 décembre 2026 |
| --- | ---: | --- | --- |
| A : recrutement direct | 125 | Baccalauréat ou GCE A Level (3 matières), plus une année d'études supérieures validée | 18 à 23 ans |
| B1 : militaires en service | 15 | GCE A Level ou baccalauréat, 5 ans de service | jusqu'à 30 ans |
| B2 : militaires en service | 5 | Diplôme de l'enseignement supérieur, 5 ans de service | jusqu'à 32 ans |
| C : spécialistes | 40 | Diplôme de l'enseignement supérieur dans une filière listée (informatique, génie civil, télécoms, droit, économie, gestion, mathématiques, psychologie, sciences naturelles…) | 18 à 26 ans |
| D : médecins | 10 | Doctorat en médecine | voir le communiqué |

Autres conditions : être **Camerounais**, concours ouvert aux **hommes et aux femmes**, être **célibataire sans enfant**, en bonne santé et sans condamnation. Des sites de conseils citent une taille minimale de **1,68 m pour les hommes et 1,60 m pour les femmes** : nous ne l'avons pas retrouvée dans le communiqué, vérifiez-la.

# Le dossier (session 2026)

- Reçu de versement de **20 000 FCFA** à la Direction des ressources humaines du ministère de la Défense.
- Demande manuscrite adressée au ministre délégué, timbrée à 1 000 FCFA.
- Acte de naissance et bulletin n°3 du casier judiciaire de moins de 3 mois, copie certifiée du diplôme avec l'attestation de présentation de l'original, certificat de nationalité, certificat de célibat, CV et, pour les catégories A et C, le certificat d'inscription dans l'enseignement supérieur.
- Une enveloppe A4 timbrée à 500 FCFA.
- Dépôt à la Direction des ressources humaines du ministère de la Défense, à Yaoundé.

# Les étapes

${infographic("cm-emia-stages-fr.svg", "Le concours EMIA en cinq étapes : dossier au ministère de la Défense, écrits, épreuves sportives, entretien, visite médicale. Chaque étape est éliminatoire. Illustration : Zebron")}

Épreuves écrites (culture générale, mathématiques, français, anglais et, selon la catégorie, physique), puis **épreuves sportives**, **entretien** et **visite médicale**. Chaque étape est éliminatoire : entraînez-vous physiquement bien avant les résultats de l'écrit.

${FRAUD_FR}

# Continuer sur Zebron

Retrouvez les écoles militaires et les autres formations dans les [ressources Cameroun de Zebron](${RESOURCES}).

${creditsSection([IMG.emia, "cm-emia-stages-fr.svg"], "fr")}

# Sources
${EMIA_SOURCES}`,
  },

  // ---------------- Overview ----------------
  {
    id: "competitive-entrance-exams-cameroon-guide",
    language: "en",
    title: "Cameroon's major concours: calendar, conditions and application file",
    topic: "Education",
    cover: "sunrise",
    coverImage: `{{image:${IMG.overview}}}`,
    coverImageAlt: imageAlt(IMG.overview, "en"),
    excerpt:
      "EMIA, ENAM, medicine, ENSPY, ENS, ESSEC, ESSTIC, IRIC, police, gendarmerie and the MINFOPRA public-service concours: when they open, who can apply and how to prepare.",
    content: `
${NOTICE_EN}

Every year, tens of thousands of young Cameroonians sit competitive entrance exams (concours) for the state schools and the public service. Here is the map: when each one usually opens, who can apply and where to find the official notice. Most 2026 deadlines have now passed: use this guide to prepare for **2027**.

# When they usually open

${infographic("cm-concours-calendar-en.svg", "Calendar of the 2026 session: EMIA September to January, ENS January to March, ENSPY May to July, MINFOPRA and ENAM June to September, police June to October, medicine July to September, ESSEC and ESSTIC August to September. Illustration: Zebron")}

| Period (2026 session) | Concours |
| --- | --- |
| September to January | **EMIA** (communiqué in September 2025, exams 17 and 18 January 2026) |
| January to March | **ENS Yaoundé** (orders published in January 2026, written exams in March) |
| May to July | **ENSPY** (online registration from 13 May 2026) |
| June to September | **MINFOPRA** season, including **ENAM** (opened 4 June 2026); **police** (order of 15 June 2026); **medicine** (ENAFM, exam in early September) |
| August to September | **ESSEC Douala** (deadline 27 August), **ESSTIC** (deadline 28 August) |
| Varies | **IRIC**, **gendarmerie** |

# School by school

**EMIA (officers).** Baccalauréat or GCE A Level plus a year of higher education for direct recruitment, ages 18 to 23; other categories for serving soldiers, graduates and doctors. 20,000 FCFA. [Our EMIA guide](https://zebron.org/blog/emia-entrance-exam-cameroon).

**ENAM (administration and magistracy).** Cycle A with a Licence, cycle B with the Baccalauréat, ages 17 to 32; 25,000 FCFA at BICEC. [Our ENAM guide](https://zebron.org/blog/enam-entrance-exam-cameroon).

**Medicine, pharmacy, dentistry.** One national exam (ENAFM) for the state faculties, including FMSB Yaoundé I. [Our medicine guide](https://zebron.org/blog/medical-school-entrance-exam-cameroon).

**[ENSPY](${R("enspy-polytechnique-yaounde")}) (National Advanced School of Engineering, Yaoundé).** First year with a **science Baccalauréat** (or equivalent GCE), third year with a science university level (L2, DUT, licence). Registration online at concours.polytechnique.cm. Guide sites give a fee of 38,000 FCFA: **check the year's communiqué**.

**[ENS Yaoundé](${R("ens-yaounde")}) (teacher training).** First cycle and second cycle, for future secondary-school teachers. Orders published in January, registration at concours.ens.cm. Conditions and fees: **check the year's order**.

**ESSEC Douala (business).** **ESC** track (5 years) with the Baccalauréat A, B, C, D or G or GCE A Level with mathematics or economics; **EPA** track (3 years) with a Licence. Registration closed on 27 August 2026.

**[ESSTIC](${R("esstic-yaounde")}) (journalism and communication, Yaoundé).** In 2026: 205 places (journalism, corporate communication, advertising, information science, publishing), with the English-language **ASMAC** stream on top; Baccalauréat (any series) or GCE A Level in 2 subjects; **20,000 FCFA**, non-refundable; written exam on 1 September.

**IRIC (international relations, University of Yaoundé II).** Master's-level programmes, with a Licence. We could not read the 2026 notice: **check the year's communiqué** for the fee and age limit.

**Police (DGSN).** In 2026, **1,735 trainee constables** (élèves gardiens de la paix): CEP or FSLC, ages 17 to 27, minimum height 1.62 m (men) and 1.57 m (women), **16,000 FCFA** plus a 25,000 FCFA medical examination; pre-registration on concours-dgsn.cm. There are also concours for inspectors (BEPC), officers (Baccalauréat) and commissioners (Licence).

**Gendarmerie.** Trainee gendarmes with the BEPC, non-commissioned officers with the Baccalauréat, officers through EMIA. We could not find the 2026 official notice: **check MINDEF's communiqué** for ages, height and fees.

**[MINFOPRA](${R("concours-administratifs-minfopra")}) (public service).** The ministry opens many concours each year (ENAM, specialised schools, direct recruitment). The **2026 season opened on 4 June 2026**. Notices are on minfopra.gov.cm and registration is online at concoursonline.minfopra.gov.cm.

# The usual file

Most concours ask for: a birth certificate less than 3 months old, a certified copy of the diploma (with the certificate of presentation of the original), a police record (bulletin n°3), a medical certificate, a fee receipt and a stamped envelope. Get certified copies made **early**: queues are long in July and August.

${FRAUD_EN}

# Continue on Zebron

Find these schools, with their contacts, in [Zebron's Cameroon resources](${RESOURCES}).

${creditsSection([IMG.overview, "cm-concours-calendar-en.svg"], "en")}

# Sources
${OVERVIEW_SOURCES}`,
  },
  {
    id: "grands-concours-cameroun-calendrier-conditions-dossier",
    language: "fr",
    translationOf: "competitive-entrance-exams-cameroon-guide",
    title: "Les grands concours au Cameroun : calendrier, conditions, dossier",
    topic: "Education",
    cover: "sunrise",
    coverImage: `{{image:${IMG.overview}}}`,
    coverImageAlt: imageAlt(IMG.overview, "fr"),
    excerpt:
      "EMIA, ENAM, médecine, ENSPY, ENS, ESSEC, ESSTIC, IRIC, police, gendarmerie et concours de la Fonction publique : quand ils s'ouvrent, qui peut se présenter et comment se préparer.",
    content: `
${NOTICE_FR}

Chaque année, des dizaines de milliers de jeunes Camerounais présentent les concours des grandes écoles publiques et de la Fonction publique. Voici la carte : quand chaque concours s'ouvre en général, qui peut se présenter et où trouver le texte officiel. La plupart des dates limites 2026 sont passées : servez-vous de ce guide pour préparer **2027**.

# Quand ils s'ouvrent en général

${infographic("cm-concours-calendar-fr.svg", "Calendrier de la session 2026 : EMIA de septembre à janvier, ENS de janvier à mars, ENSPY de mai à juillet, MINFOPRA et ENAM de juin à septembre, police de juin à octobre, médecine de juillet à septembre, ESSEC et ESSTIC d'août à septembre. Illustration : Zebron")}

| Période (session 2026) | Concours |
| --- | --- |
| Septembre à janvier | **EMIA** (communiqué en septembre 2025, écrits les 17 et 18 janvier 2026) |
| Janvier à mars | **ENS de Yaoundé** (arrêtés publiés en janvier 2026, écrits en mars) |
| Mai à juillet | **ENSPY** (inscriptions en ligne à partir du 13 mai 2026) |
| Juin à septembre | Saison du **MINFOPRA**, dont l'**ENAM** (ouverte le 4 juin 2026) ; **police** (arrêté du 15 juin 2026) ; **médecine** (ENAFM, épreuve début septembre) |
| Août à septembre | **ESSEC Douala** (date limite 27 août), **ESSTIC** (date limite 28 août) |
| Variable | **IRIC**, **gendarmerie** |

# École par école

**EMIA (officiers).** Baccalauréat ou GCE A Level et une année d'études supérieures pour le recrutement direct, de 18 à 23 ans ; d'autres catégories pour les militaires, les diplômés et les médecins. 20 000 FCFA. [Notre guide EMIA](https://zebron.org/blog/concours-emia-cameroun).

**ENAM (administration et magistrature).** Cycle A avec une licence, cycle B avec le baccalauréat, de 17 à 32 ans ; 25 000 FCFA à la BICEC. [Notre guide ENAM](https://zebron.org/blog/concours-enam-cameroun).

**Médecine, pharmacie, odontostomatologie.** Un examen national unique (ENAFM) pour les facultés d'État, dont la FMSB de Yaoundé I. [Notre guide médecine](https://zebron.org/blog/concours-medecine-cameroun-enafm).

**[ENSPY](${R("enspy-polytechnique-yaounde")}) (École nationale supérieure polytechnique de Yaoundé).** Première année avec un **baccalauréat scientifique** (ou GCE équivalent), troisième année avec un niveau universitaire scientifique (L2, DUT, licence). Inscription en ligne sur concours.polytechnique.cm. Des sites de conseils citent 38 000 FCFA de frais : **vérifiez le communiqué de l'année**.

**[ENS de Yaoundé](${R("ens-yaounde")}) (formation des enseignants).** Premier et second cycle, pour les futurs professeurs de lycée et de collège. Arrêtés publiés en janvier, inscription sur concours.ens.cm. Conditions et frais : **vérifiez l'arrêté de l'année**.

**ESSEC Douala (commerce et gestion).** Filière **ESC** (5 ans) avec le baccalauréat A, B, C, D ou G ou le GCE A Level avec mathématiques ou économie ; filière **EPA** (3 ans) avec une licence. Inscriptions closes le 27 août 2026.

**[ESSTIC](${R("esstic-yaounde")}) (journalisme et communication, Yaoundé).** En 2026 : 205 places (journalisme, communication des organisations, publicité, information documentaire, édition et arts graphiques), plus la filière anglophone **ASMAC** ; baccalauréat toutes séries ou GCE A Level en 2 matières ; **20 000 FCFA** non remboursables ; écrit le 1er septembre.

**IRIC (relations internationales, Université de Yaoundé II).** Formations de niveau master, avec une licence. Nous n'avons pas pu lire l'avis 2026 : **vérifiez le communiqué de l'année** pour les frais et l'âge limite.

**Police (DGSN).** En 2026, **1 735 élèves gardiens de la paix** : CEP ou FSLC, de 17 à 27 ans, taille minimale 1,62 m (hommes) et 1,57 m (femmes), **16 000 FCFA** plus 25 000 FCFA de visite médicale ; pré-inscription sur concours-dgsn.cm. Il existe aussi des concours d'inspecteurs (BEPC), d'officiers (baccalauréat) et de commissaires (licence).

**Gendarmerie.** Élèves gendarmes avec le BEPC, sous-officiers avec le baccalauréat, officiers par l'EMIA. Nous n'avons pas trouvé l'avis officiel 2026 : **vérifiez le communiqué du MINDEF** pour les âges, la taille et les frais.

**[MINFOPRA](${R("concours-administratifs-minfopra")}) (Fonction publique).** Le ministère ouvre chaque année de nombreux concours (ENAM, écoles spécialisées, recrutements directs). La **saison 2026 s'est ouverte le 4 juin 2026**. Les arrêtés sont sur minfopra.gov.cm et l'inscription se fait en ligne sur concoursonline.minfopra.gov.cm.

# Le dossier type

La plupart des concours demandent : un acte de naissance de moins de 3 mois, une copie certifiée du diplôme (avec l'attestation de présentation de l'original), le bulletin n°3 du casier judiciaire, un certificat médical, le reçu des frais et une enveloppe timbrée. Faites certifier vos copies **tôt** : les files sont longues en juillet et en août.

${FRAUD_FR}

# Continuer sur Zebron

Retrouvez ces écoles et leurs contacts dans les [ressources Cameroun de Zebron](${RESOURCES}).

${creditsSection([IMG.overview, "cm-concours-calendar-fr.svg"], "fr")}

# Sources
${OVERVIEW_SOURCES}`,
  },
];

run(seedBlogPosts(POSTS.map((post) => ({ ...post, countries: ["CM"] }))));
