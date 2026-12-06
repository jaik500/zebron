/**
 * Publish the Zebron Blog post on travelling with a Cameroonian passport, in
 * French and in English: where Cameroonians can go without a visa, with a
 * visa on arrival or an eVisa; how to get or renew the passport; visa rules
 * for the most common destinations (CEMAC, West Africa, Schengen, UK, US,
 * Canada, Gulf, China); yellow fever, passport validity, insurance and scams.
 *
 * Two posts, both shown only in Cameroon (countries: ['CM']): the blog has no
 * per-post language, so each language is its own post. The French one is
 * published a second after the English one so it comes first in the feed.
 *
 * Facts checked on 6 December 2026. Visa rules change often; anything not
 * confirmed by a recent official or well-sourced report is left out or flagged
 * in the text. Several official sites (passcam.cm, france-visas.gouv.fr,
 * travel.state.gov, visa.visitsaudi.com) refused automated reading on that
 * date: those points rely on the embassy pages and reports listed in Sources.
 * Review the post every few months, and at once when US, Schengen or CEMAC
 * rules change.
 *
 * Usage (from the project root, same credentials as the other seed scripts):
 *   node scripts/seed-blog-cameroon-passport-travel.mjs                     # dry run
 *   node scripts/seed-blog-cameroon-passport-travel.mjs --apply --draft     # save both as drafts to review first
 *   node scripts/seed-blog-cameroon-passport-travel.mjs --apply             # publish both
 *   node scripts/seed-blog-cameroon-passport-travel.mjs --apply --overwrite # replace them (comments, reactions and dates are kept)
 *   GCLOUD_PROJECT=zebron-staging node scripts/seed-blog-cameroon-passport-travel.mjs --apply   # staging preview
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "zebron-2b49f";

const args = new Set(process.argv.slice(2));
const APPLY = args.has("--apply");
const DRAFT = args.has("--draft");
const OVERWRITE = args.has("--overwrite");
const PIN = args.has("--pin");

initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
const db = getFirestore();

const readingMinutes = (text) => Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));

const SOURCES = `
- [Henley & Partners : Henley Passport Index, classement 2026 / 2026 ranking](https://www.henleyglobal.com/passport-index/ranking)
- [Wikipedia : Visa requirements for Cameroonian citizens (compilation, à recouper / to cross-check)](https://en.wikipedia.org/wiki/Visa_requirements_for_Cameroonian_citizens)
- [DGSN : site officiel, lien « Demander un passeport » vers PassCam](https://www.dgsn.cm/)
- [PassCam : portail officiel de pré-enrôlement / official pre-enrolment portal](https://passcam.cm/)
- [Infos Pratiques Cameroun : prix et pièces du passeport (mis à jour août 2026)](https://infospratiques.cm/passeport-camerounais/)
- [Conseil de l'UE, PRADO : passeport biométrique camerounais CMR-AO-03001 (validité 5 ans)](https://www.consilium.europa.eu/prado/fr/CMR-AO-03001/index.html)
- [Cameroon Tribune : libre circulation en zone CEMAC (juin 2026)](https://cameroon-tribune.cm/article.html/78107/fr.html/details_2)
- [Présidence du Ghana : visa gratuit pour tous les Africains (mai 2026)](https://presidency.gov.gh/ghana-to-roll-out-free-visa-for-all-africans-from-may-2026/)
- [EY Tax News : le Ghana lance l'e-Visa et supprime les frais pour les Africains (juin 2026)](https://taxnews.ey.com/news/2026-1178-ghana-introduces-e-visa-and-waives-visa-fees-for-african-nationals)
- [Ambassade d'Allemagne à Yaoundé : frais de visa Schengen (90 €)](https://jaunde.diplo.de/cm-en/service/05-visaeinreise/2661772-2661772)
- [GOV.UK : Standard Visitor visa (£135)](https://www.gov.uk/standard-visitor)
- [Ambassade des États-Unis au Cameroun : visas et Proclamation 10998](https://cm.usembassy.gov/visas/)
- [Immigration Policy Tracking Project : Proclamation 10998](https://immpolicytracking.org/policies/proclamation-restricting-and-limiting-the-entry-of-foreign-nationals-to-protect-the-security-of-the-united-states/)
- [Canada.ca : visa de visiteur / visitor visa](https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/visitor-visa.html)
- [Canada.ca : qui doit fournir ses données biométriques / who needs biometrics](https://www.canada.ca/en/immigration-refugees-citizenship/services/biometrics/need-biometrics.html)
- [Visit Qatar : visas (Hayya)](https://visitqatar.com/intl-en/plan-your-trip/visas)
- [UAE Government portal (u.ae) : do you need a visa to enter the UAE?](https://u.ae/en/information-and-services/visa-and-emirates-id/Visa-information/do-you-need-an-entry-permit-or-a-visa-to-enter-the-uae)
- [Administration nationale de l'immigration de Chine (NIA) : exemption unilatérale de visa, 49 pays (décembre 2026)](https://www.nia.gov.cn/n741440/n741577/c1829757/content.html)
- [NIA : transit sans visa de 240 heures, pays éligibles](https://www.nia.gov.cn/n741440/n741577/c1731205/content.html)
- [CDC : Cameroon, traveler information (fièvre jaune / yellow fever)](https://wwwnc.cdc.gov/travel/destinations/traveler/none/cameroon)
`;

const POSTS = [
  // English first: the French post is published a second later, so it is the newer one and comes first.
  {
    id: "travelling-with-a-cameroonian-passport-2026",
    title: "Travelling with a Cameroonian passport: visas, passport and practical tips (December 2026)",
    topic: "Immigration",
    cover: "navy",
    coverImage: null,
    coverImageAlt: "",
    excerpt:
      "Where Cameroonians can travel without a visa or with an eVisa, how to get or renew your passport, the rules for Europe, the UK, the US, Canada, the Gulf and China, and how to avoid visa scams. Checked on 6 December 2026.",
    content: `
*Information checked on **6 December 2026**. Visa rules change often, sometimes overnight.*

> **Before you travel, check with the embassy or consulate of the country you are going to, and with your airline.** This article is general information. It does not replace the official rules, and Zebron cannot guarantee that a country will let you in.

# Where the Cameroonian passport stands

In the **Henley Passport Index 2026**, the Cameroonian passport ranks **88th**, giving access to **47 destinations** without a visa obtained in advance (visa-free, visa on arrival or electronic travel authorisation). For most of the world, including Europe, North America, the Gulf and China, you still need a visa **before** you leave.

# Without a visa, with a visa on arrival or an eVisa

The table below lists destinations we could confirm from recent compilations. It is **not complete**, and the stay allowed is the maximum: the border officer decides on the day.

| Destination | What you need | Stay allowed |
| --- | --- | --- |
| CEMAC: Chad, Central African Republic, Congo, Gabon, Equatorial Guinea | No visa, valid national ID card or biometric passport | up to 3 months (see note below) |
| Benin | No visa according to compilations; recent reports conflict, so check | 90 days |
| Gambia | No visa, but entry clearance from Gambian Immigration before travel | 90 days |
| Barbados, Dominica, Grenada, Haiti | No visa | 3 to 6 months |
| Ghana | Free eVisa for all African passports since 25 May 2026 (apply online, answer within about 48 h) | per visa |
| Kenya | Electronic Travel Authorisation (eTA) online before you fly | per eTA |
| Bangladesh, Burundi, Cape Verde (pre-registration online), Comoros, Guinea-Bissau | Visa on arrival | 30 to 90 days |
| Ethiopia | eVisa, or visa on arrival at Addis Ababa Bole airport only | 30 or 90 days |
| Cambodia, Iran, Bolivia | eVisa or visa on arrival | 30 to 90 days |
| Côte d'Ivoire, India, Ecuador, Djibouti, Bahrain | eVisa | 90, 60, 90, 31 and 14 days |

**Not confirmed, so not listed:** Rwanda, Senegal, Togo and Nigeria. Sources disagree on whether Cameroonians need a visa and for how long. Ask the embassy before booking.

**CEMAC free movement.** Since 2017, citizens of the six CEMAC countries are exempt from visas within the zone with a valid national ID card or biometric passport (reaffirmed in *Cameroon Tribune* in June 2026). In practice, travellers still report refusals and expulsions, especially in **Equatorial Guinea** and **Gabon**. Carry your **passport** rather than just your ID card, keep a return ticket and proof of where you will stay, and do not overstay.

**ECOWAS is not for us.** Free movement in West Africa (ECOWAS) applies only to citizens of its member states. **Cameroon is not a member**, so the ECOWAS passport-free rules do not apply to you: each West African country has its own rules for Cameroonians.

# Getting or renewing your passport

Applications go through the **PassCam** portal, run for the DGSN (the DGSN website's "Demander un passeport" button leads there).

1. **Pre-enrol online** at passcam.cm: create an account, fill in the form, pay, and book an appointment. Print the pre-enrolment sheet.
2. **Pay the stamp duty** online (Mobile Money or bank card). The amount most often reported is **110,000 FCFA**; we could not read it on the official portal, so check it there before paying.
3. **Go to your enrolment centre** on the day: in Yaoundé, or at the *Commissariat à l'Émi-Immigration* in each regional capital. Abroad, enrolment is at Cameroon's embassies and consulates. Photo, fingerprints and signature are taken there.
4. **Collect your passport** with your receipt. The announced delay is **48 hours** after enrolment, but many people report several weeks, especially outside Yaoundé. Do not buy a non-refundable ticket before you have the passport in hand.

**Usual documents (adults):** certified copy of your valid national ID card, certified birth certificate (recent), proof of profession if you want it printed, marriage certificate if you add a spouse's name. **Minors:** birth certificate, parental authorisation signed and legalised, copy of the parent's ID card. The list can change: follow what the portal asks.

The current biometric passport is valid for **5 years** and cannot be extended: when it expires, you apply for a new one. Only pay on the official portal. Nobody needs a "fixer" to get a passport.

# Popular destinations

**Schengen area (France, Belgium, Germany, Italy, Spain…).** Visa required. Fee **€90** for adults (€45 for children aged 6 to 11), set in 2024. You apply at the consulate of your main destination or its visa centre. Usually required: passport valid at least **3 months after you leave** the Schengen area and issued within the last **10 years**, with two blank pages; travel medical insurance (at least €30,000); proof of funds, accommodation and return. Stays are limited to **90 days in any 180 days**. ETIAS, the new EU travel authorisation, is for visa-free nationalities only: it does not replace your visa.

**United Kingdom.** Visa required. A Standard Visitor visa costs **£135** for up to 6 months; you can apply up to 3 months before travelling.

**United States.** Since **1 January 2026**, Cameroon is on the **partial restriction** list of **Presidential Proclamation 10998**. New **B-1/B-2** (business and tourism), **F**, **M** and **J** (student and exchange) visas and immigrant visas are suspended for Cameroonian nationals, with limited exceptions. You may still apply and attend an interview, but the U.S. Embassy warns that you may be refused. Visas issued before 1 January 2026 remain valid. The application fee for a visitor visa is $185; a further $250 "visa integrity fee" was voted in 2025, but reports in late 2026 say it is not yet being collected. Check the U.S. Embassy in Yaoundé's visa page before spending any money.

**Canada.** Visitor visa required, from **CAD 100**, plus biometrics (fingerprints and photo), which Canada lists as required for Cameroonian citizens. Apply online on the official canada.ca site.

**Gulf states.** **Qatar** lists Cameroon among the nationalities that pay a fee (QAR 100) for a tourist visa through the **Hayya** platform. **Bahrain** offers an eVisa (14 days). For the **United Arab Emirates**, the official portal says eligibility for a visa on arrival depends on nationality and changes over time: Cameroonians normally need a visa arranged in advance, often through an airline, hotel or sponsor. We could not confirm the current rules for **Saudi Arabia**, **Oman** and **Kuwait**: ask their embassies. For Umrah or Hajj, go through approved agencies only.

**China.** Visa required in advance. Cameroon is **not** on China's list of 49 countries with visa-free stays (extended to 2028) nor on the 240-hour visa-free transit list. Only the 24-hour transit without leaving the airport's international area is open to all nationalities.

# Practical information

- **Yellow fever.** Cameroon requires a yellow fever vaccination certificate from all arriving travellers aged 1 year and over (CDC), and many countries ask for it from travellers coming from Cameroon. Keep your **international certificate** (yellow card) with your passport. Get vaccinated at an approved centre only.
- **Passport validity.** Many countries require a passport valid **6 months** after your arrival or your return date, with blank pages. With a 5-year passport, renew early.
- **Travel insurance.** Compulsory for a Schengen visa and strongly advised everywhere else: medical care abroad is very expensive. Check that it covers repatriation.
- **Copies.** Keep a photo of your passport, visa and yellow card on your phone and a paper copy apart from the originals.
- **Overstay.** Leaving even a few days late can get you banned from returning and makes future visas harder for you.

# Avoiding visa scams

- **No one can "guarantee" a visa.** Only the embassy decides.
- Apply only on the **official** sites (they end in .gouv.fr, .gov.uk, .gov, canada.ca…) or at the accredited visa centre named by the embassy.
- Visa appointments are **free** to book. Pay only the official fees, and keep the receipts.
- Be careful with "job offers abroad" that ask you to pay for a visa, a contract or a plane ticket in advance.
- Never hand your original passport to an intermediary, and never sign false documents: a refusal for fraud can follow you for years.

*This article is general information, not legal advice. Rules change: always check with the embassy or consulate before you travel.*

# Sources
${SOURCES}`,
  },
  {
    id: "voyager-avec-un-passeport-camerounais-2026",
    title: "Voyager avec un passeport camerounais : visas, passeport et conseils pratiques (décembre 2026)",
    topic: "Immigration",
    cover: "navy",
    coverImage: null,
    coverImageAlt: "",
    excerpt:
      "Où voyager sans visa ou avec un e-visa, comment obtenir ou renouveler son passeport, les règles pour l'Europe, le Royaume-Uni, les États-Unis, le Canada, le Golfe et la Chine, et comment éviter les arnaques au visa. Vérifié le 6 décembre 2026.",
    content: `
*Informations vérifiées le **6 décembre 2026**. Les règles de visa changent souvent, parfois du jour au lendemain.*

> **Avant de voyager, vérifiez auprès de l'ambassade ou du consulat du pays de destination, et auprès de votre compagnie aérienne.** Cet article est une information générale. Il ne remplace pas les règles officielles, et Zebron ne peut pas garantir qu'un pays vous laissera entrer.

# Où en est le passeport camerounais

Dans le **Henley Passport Index 2026**, le passeport camerounais est classé **88e**, avec accès à **47 destinations** sans visa obtenu à l'avance (sans visa, visa à l'arrivée ou autorisation électronique). Pour la plus grande partie du monde, y compris l'Europe, l'Amérique du Nord, le Golfe et la Chine, il faut encore un visa **avant** le départ.

# Sans visa, avec visa à l'arrivée ou e-visa

Le tableau ci-dessous reprend les destinations que nous avons pu confirmer dans des compilations récentes. Il n'est **pas complet**, et la durée indiquée est un maximum : c'est l'agent de la frontière qui décide le jour même.

| Destination | Ce qu'il faut | Durée de séjour |
| --- | --- | --- |
| CEMAC : Tchad, Centrafrique, Congo, Gabon, Guinée équatoriale | Pas de visa, carte nationale d'identité ou passeport biométrique en cours de validité | jusqu'à 3 mois (voir la note ci-dessous) |
| Bénin | Pas de visa selon les compilations ; des informations récentes se contredisent, vérifiez | 90 jours |
| Gambie | Pas de visa, mais autorisation d'entrée de l'Immigration gambienne avant le voyage | 90 jours |
| Barbade, Dominique, Grenade, Haïti | Pas de visa | 3 à 6 mois |
| Ghana | E-visa gratuit pour tous les passeports africains depuis le 25 mai 2026 (demande en ligne, réponse en 48 h environ) | selon le visa |
| Kenya | Autorisation électronique de voyage (eTA) en ligne avant le départ | selon l'eTA |
| Bangladesh, Burundi, Cap-Vert (pré-enregistrement en ligne), Comores, Guinée-Bissau | Visa à l'arrivée | 30 à 90 jours |
| Éthiopie | E-visa, ou visa à l'arrivée à l'aéroport d'Addis-Abeba Bole uniquement | 30 ou 90 jours |
| Cambodge, Iran, Bolivie | E-visa ou visa à l'arrivée | 30 à 90 jours |
| Côte d'Ivoire, Inde, Équateur, Djibouti, Bahreïn | E-visa | 90, 60, 90, 31 et 14 jours |

**Non confirmés, donc non listés :** Rwanda, Sénégal, Togo et Nigeria. Les sources ne s'accordent pas sur l'obligation de visa pour les Camerounais ni sur la durée. Renseignez-vous auprès de l'ambassade avant de réserver.

**Libre circulation CEMAC.** Depuis 2017, les ressortissants des six pays de la CEMAC sont dispensés de visa dans la zone avec une carte nationale d'identité ou un passeport biométrique en cours de validité (rappelé par *Cameroon Tribune* en juin 2026). Dans les faits, des voyageurs signalent encore des refoulements et des expulsions, surtout en **Guinée équatoriale** et au **Gabon**. Voyagez plutôt avec votre **passeport** qu'avec la seule carte d'identité, gardez un billet retour et une preuve d'hébergement, et ne dépassez pas la durée autorisée.

**La CEDEAO ne nous concerne pas.** La libre circulation en Afrique de l'Ouest (CEDEAO) ne vaut que pour les citoyens de ses États membres. **Le Cameroun n'en est pas membre** : chaque pays d'Afrique de l'Ouest applique ses propres règles aux Camerounais.

# Obtenir ou renouveler son passeport

Les demandes passent par le portail **PassCam**, géré pour le compte de la DGSN (le bouton « Demander un passeport » du site de la DGSN y mène).

1. **Pré-enrôlement en ligne** sur passcam.cm : créez un compte, remplissez le formulaire, payez et prenez rendez-vous. Imprimez la fiche de pré-enrôlement.
2. **Payez le timbre** en ligne (Mobile Money ou carte bancaire). Le montant le plus souvent cité est **110 000 FCFA** ; nous n'avons pas pu le lire sur le portail officiel, vérifiez-le donc avant de payer.
3. **Présentez-vous au centre d'enrôlement** le jour du rendez-vous : à Yaoundé, ou au *Commissariat à l'Émi-Immigration* de chaque chef-lieu de région. À l'étranger, l'enrôlement se fait dans les ambassades et consulats du Cameroun. On y prend votre photo, vos empreintes et votre signature.
4. **Retirez votre passeport** avec votre récépissé. Le délai annoncé est de **48 heures** après l'enrôlement, mais beaucoup de demandeurs parlent de plusieurs semaines, surtout hors de Yaoundé. N'achetez pas de billet non remboursable avant d'avoir le passeport en main.

**Pièces habituelles (adultes) :** copie certifiée de la carte nationale d'identité en cours de validité, acte de naissance certifié (récent), justificatif de profession si vous voulez qu'elle figure sur le passeport, acte de mariage pour ajouter le nom du conjoint. **Mineurs :** acte de naissance, autorisation parentale signée et légalisée, copie de la CNI du parent. La liste peut changer : suivez ce que demande le portail.

Le passeport biométrique actuel est valable **5 ans** et ne se prolonge pas : à son expiration, il faut en demander un nouveau. Ne payez que sur le portail officiel. Personne n'a besoin d'un « démarcheur » pour obtenir un passeport.

# Destinations courantes

**Espace Schengen (France, Belgique, Allemagne, Italie, Espagne…).** Visa obligatoire. Frais de **90 €** pour les adultes (45 € pour les enfants de 6 à 11 ans), fixés en 2024. La demande se fait au consulat de la destination principale ou à son centre de visa. Généralement exigés : passeport valable au moins **3 mois après la sortie** de l'espace Schengen et délivré depuis moins de **10 ans**, avec deux pages vierges ; assurance voyage médicale (30 000 € minimum) ; preuves de ressources, d'hébergement et de retour. Les séjours sont limités à **90 jours sur toute période de 180 jours**. ETIAS, la nouvelle autorisation de voyage de l'UE, concerne uniquement les nationalités dispensées de visa : elle ne remplace pas votre visa.

**Royaume-Uni.** Visa obligatoire. Le visa *Standard Visitor* coûte **135 £** pour un séjour de 6 mois au plus ; la demande peut se faire jusqu'à 3 mois avant le voyage.

**États-Unis.** Depuis le **1er janvier 2026**, le Cameroun figure sur la liste des **restrictions partielles** de la **Proclamation présidentielle 10998**. Les nouveaux visas **B-1/B-2** (affaires et tourisme), **F**, **M** et **J** (études et échanges) et les visas d'immigrant sont suspendus pour les ressortissants camerounais, sauf exceptions limitées. Vous pouvez encore déposer une demande et passer l'entretien, mais l'ambassade des États-Unis prévient que le visa peut être refusé. Les visas délivrés avant le 1er janvier 2026 restent valables. Les frais de demande d'un visa de visiteur sont de 185 $ ; des frais supplémentaires de 250 $ (*visa integrity fee*) ont été votés en 2025, mais selon des informations de fin 2026 ils ne sont pas encore perçus. Consultez la page visas de l'ambassade des États-Unis à Yaoundé avant de dépenser quoi que ce soit.

**Canada.** Visa de visiteur obligatoire, à partir de **100 $ CA**, plus la biométrie (empreintes et photo), que le Canada exige des citoyens camerounais. La demande se fait en ligne sur le site officiel canada.ca.

**Pays du Golfe.** Le **Qatar** classe le Cameroun parmi les nationalités qui paient un visa touristique (100 QAR) sur la plateforme **Hayya**. **Bahreïn** propose un e-visa (14 jours). Pour les **Émirats arabes unis**, le portail officiel indique que le visa à l'arrivée dépend de la nationalité et change dans le temps : les Camerounais ont normalement besoin d'un visa obtenu à l'avance, souvent par une compagnie aérienne, un hôtel ou un garant. Nous n'avons pas pu confirmer les règles actuelles pour l'**Arabie saoudite**, **Oman** et le **Koweït** : renseignez-vous auprès de leurs ambassades. Pour la Omra ou le Hadj, passez uniquement par des agences agréées.

**Chine.** Visa obligatoire avant le départ. Le Cameroun ne figure **pas** sur la liste des 49 pays exemptés de visa par la Chine (prolongée jusqu'en 2028), ni sur celle du transit sans visa de 240 heures. Seul le transit de 24 heures sans quitter la zone internationale de l'aéroport est ouvert à toutes les nationalités.

# Informations pratiques

- **Fièvre jaune.** Le Cameroun exige un certificat de vaccination contre la fièvre jaune de tous les voyageurs de 1 an et plus à l'arrivée (CDC), et beaucoup de pays le demandent aux voyageurs venant du Cameroun. Gardez votre **certificat international** (carnet jaune) avec votre passeport. Faites-vous vacciner uniquement dans un centre agréé.
- **Validité du passeport.** Beaucoup de pays exigent un passeport valable **6 mois** après votre arrivée ou votre date de retour, avec des pages vierges. Avec un passeport de 5 ans, renouvelez tôt.
- **Assurance voyage.** Obligatoire pour un visa Schengen et vivement conseillée partout ailleurs : les soins à l'étranger coûtent très cher. Vérifiez qu'elle couvre le rapatriement.
- **Copies.** Gardez une photo de votre passeport, de votre visa et de votre carnet jaune sur votre téléphone, et une copie papier rangée à part des originaux.
- **Dépassement de séjour.** Partir, même quelques jours en retard, peut vous valoir une interdiction de retour et compliquer vos prochains visas.

# Éviter les arnaques au visa

- **Personne ne peut « garantir » un visa.** Seule l'ambassade décide.
- Faites vos demandes uniquement sur les sites **officiels** (en .gouv.fr, .gov.uk, .gov, canada.ca…) ou au centre de visa agréé indiqué par l'ambassade.
- La prise de rendez-vous est **gratuite**. Ne payez que les frais officiels, et gardez les reçus.
- Méfiez-vous des « offres d'emploi à l'étranger » qui demandent de payer d'avance un visa, un contrat ou un billet d'avion.
- Ne confiez jamais votre passeport original à un intermédiaire et ne signez jamais de faux documents : un refus pour fraude peut vous suivre pendant des années.

*Cet article est une information générale, pas un conseil juridique. Les règles changent : vérifiez toujours auprès de l'ambassade ou du consulat avant de voyager.*

# Sources
${SOURCES}`,
  },
];

async function main() {
  console.log(`${APPLY ? "Writing" : "Dry run:"} ${POSTS.length} posts to ${PROJECT_ID} as ${DRAFT ? "drafts" : "published"}${PIN ? ", pinned" : ""}, shown in CM only\n`);

  const now = Date.now();
  for (const [index, POST] of POSTS.entries()) {
    const content = POST.content.trim();
    const ref = db.collection("blogPosts").doc(POST.id);
    const existing = await ref.get();

    if (existing.exists && !OVERWRITE) {
      console.log(`  skip    ${POST.id} (already exists; use --overwrite to replace)`);
      continue;
    }

    const keptDate = existing.exists ? existing.get("publishedAt") : null;
    const data = {
      section: "public",
      organizationId: null,
      title: POST.title,
      excerpt: POST.excerpt,
      content,
      topic: POST.topic,
      cover: POST.cover,
      coverImage: POST.coverImage,
      coverImageAlt: POST.coverImageAlt,
      pinned: PIN,
      readingMinutes: readingMinutes(content),
      status: DRAFT ? "draft" : "published",
      reviewNote: null,
      authorId: "zebron-editorial",
      authorName: "Zebron Editorial Team",
      related: [],
      countries: ["CM"],
      updatedAt: FieldValue.serverTimestamp(),
      // A second apart, French last, so the French post is the newest.
      publishedAt: DRAFT ? null : keptDate ?? Timestamp.fromMillis(now + index * 1000),
      publishAt: null,
      ...(existing.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
    };

    console.log(`  ${existing.exists ? "replace" : "create "} ${POST.id}  [${POST.topic}, ${data.readingMinutes} min read]`);

    if (APPLY) {
      await ref.set(data, { merge: true });
    }
  }

  console.log(APPLY ? "\nDone. Open /cm/blog (or /blog from Cameroon) to see them." : "\nNothing written. Add --apply to publish.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
