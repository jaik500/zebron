/**
 * Seed the Zebron Customer Service Program, in English and French
 * (learners choose): 7 courses from fundamentals to advanced, adapted to
 * Cameroon and usable in the United States, each with scenario cards,
 * vocabulary scenarios and a glossary (English and French terms), a
 * real-problem exercise, a course question bank in the Test Center and a
 * program certificate per language.
 *
 *   1  Customer Service Foundations (starts with "How to answer scenario
 *      questions" and "How to answer vocabulary scenario questions")
 *   2  Communication and Active Listening Across Channels
 *   3  Complaints and Difficult Customers
 *   4  Service in Banks, Telecoms, Retail, Hospitality and Public Offices
 *   5  Mobile Money and Digital Support
 *   6  Measuring Service: CSAT, NPS, FCR and SLAs
 *   7  Service Recovery, Loyalty and Leading a Service Team
 *
 * Each course is written once in scripts/customer-service-program/content/
 * (t(english, french) for every text), so both languages always have the
 * same lessons, cards, questions and right answers; en/ and fr/ build each
 * course in one language. French courses are "<id>-fr" with language and
 * translationOf, so the course page offers "Lire en français / Read in English".
 *
 * Video links: scripts/customer-service-program/videos.mjs (empty = no video).
 * Voice scripts: docs/course-videos/customer-service-welcome-video.md and customer-service-course-intros.md.
 *
 * Cameroon's framework law on consumer protection: Law No. 2011/012 of
 * 6 May 2011. Businesses and people in the examples are fictional.
 *
 * Usage (from the project root). STAGING ONLY unless the owner says otherwise:
 *   node scripts/seed-customer-service-program.mjs --check      # validate content (no Firebase)
 *   env -u GOOGLE_APPLICATION_CREDENTIALS GCLOUD_PROJECT=zebron-staging node scripts/seed-customer-service-program.mjs            # dry run
 *   env -u GOOGLE_APPLICATION_CREDENTIALS GCLOUD_PROJECT=zebron-staging node scripts/seed-customer-service-program.mjs --apply    # write
 *   ... --apply --overwrite   # replace (learner progress is kept)
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { seedProgram } from "./lib/seed-program.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "customer-service-program");

const exam = { questionsPerCourse: 5, passMark: 75, timeLimitMinutes: 60, maxAttempts: 3, cooldownDays: 7 };

await seedProgram({
  programName: "Customer Service Program",
  courseTopic: "Business",
  folder: join(root, "en"),
  idPrefix: "customer-service-",
  quizType: "course",
  examQuestions: 20,
  language: "en",
  arrangeOptions: true,
  certification: {
    id: "customer-service",
    title: "Customer Service Certificate",
    credentialName: "Zebron Customer Service Professional (Cameroon)",
    summary: "Complete the 7 Customer Service courses in order, then pass the 35-question program exam. Practical customer service for Cameroon, from the first greeting to leading a service team.",
    description:
      "Shows you can give and lead professional customer service in Cameroon: the customer journey, communication and active listening in person, on the phone, on WhatsApp, by email and on social media, handling complaints and difficult customers, service in banks, telecoms, retail, hospitality and public offices, mobile money and digital support, measuring service (CSAT, NPS, first-contact resolution, SLAs), service recovery, loyalty and leading a service team, in real conditions: queues, power cuts, network outages, cash and mobile money, customers who speak French, English or Pidgin.\n\nComplete the seven courses in order (each one's final exam must be passed before the next opens), then pass a 35-question program exam drawn from all of them. Many questions are scenarios, and many check the trade's vocabulary: you recognise the concept at work in a situation and choose the right definition.\n\nThe program is also available in French. This Zebron certificate is a record of learning; it is not a state qualification.",
    preparesFor: ["Customer service agent", "Call centre or contact centre agent", "Front desk and counter staff", "Customer service supervisor"],
    level: "intermediate",
    cover: "teal",
    exam,
    validityYears: 3,
  },
  translations: [
    {
      language: "fr",
      folder: join(root, "fr"),
      programName: "Programme Service client",
      courseTopic: "Business",
      certification: {
        id: "customer-service-fr",
        translationOf: "customer-service",
        title: "Certificat Service client",
        credentialName: "Zebron Professionnel du service client (Cameroun)",
        summary: "Suivez les 7 cours du programme Service client dans l'ordre, puis réussissez l'examen de 35 questions. Le service client en pratique au Cameroun, du premier accueil à la direction d'une équipe de service.",
        description:
          "Atteste que vous savez rendre et diriger un service client professionnel au Cameroun : le parcours client, la communication et l'écoute active en face à face, au téléphone, sur WhatsApp, par e-mail et sur les réseaux sociaux, le traitement des réclamations et des clients difficiles, le service dans les banques, les télécoms, le commerce, l'hôtellerie et les services publics, le mobile money et l'assistance numérique, la mesure du service (CSAT, NPS, résolution au premier contact, SLA), la reconquête, la fidélisation et la direction d'une équipe de service, dans les conditions réelles : files d'attente, coupures de courant, pannes de réseau, espèces et mobile money, clients qui parlent français, anglais ou pidgin.\n\nSuivez les sept cours dans l'ordre (l'examen final de chacun doit être réussi pour ouvrir le suivant), puis réussissez un examen de 35 questions tirées de tous les cours. Beaucoup de questions sont des mises en situation, et beaucoup vérifient le vocabulaire du métier : vous reconnaissez le concept en jeu dans une situation et choisissez la bonne définition.\n\nLe programme existe aussi en anglais. Ce certificat Zebron atteste d'une formation suivie ; ce n'est pas un diplôme d'État.",
        preparesFor: ["Conseiller clientèle / agent du service client", "Téléconseiller en centre d'appels", "Personnel d'accueil et de guichet", "Superviseur du service client"],
        level: "intermediate",
        cover: "teal",
        exam,
        validityYears: 3,
      },
    },
  ],
});
