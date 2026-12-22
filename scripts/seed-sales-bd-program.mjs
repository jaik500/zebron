/**
 * Seed the Zebron Sales and Business Development Program, in English and
 * French (learners choose): 7 courses adapted to the Cameroonian market,
 * each with scenario lesson cards (Quick Checks, which are also the course
 * flashcards), a real-problem exercise at the end of every module, a course
 * question bank in the Test Center, and a program certificate per language.
 *
 *   1  Selling in Cameroon: Sales Foundations (starts with the guide
 *      "How to answer scenario questions", scripts/lib/scenario-guide.mjs)
 *   2  Prospecting, Lead Generation and the Sales Pipeline
 *   3  Consultative Selling: Questions, Listening and Proposals
 *   4  Objections, Negotiation, Closing and Getting Paid
 *   5  Pricing, Margins, Distribution and Partnerships
 *   6  Key Accounts, B2B and Public Tenders
 *   7  Sales Teams, Forecasting and Business Development Strategy
 *
 * English content: scripts/sales-bd-program/en/, French mirror:
 * scripts/sales-bd-program/fr/ (same course and lesson ids). French courses
 * are "<id>-fr", with language and translationOf / translations so the
 * course page offers "Lire en français / Read in English".
 *
 * Public procurement facts (Decree No. 2018/366 of 20 June 2018, MINMAP,
 * ARMP, COLEPS, procurement methods) were checked on minmap.cm and armp.cm
 * in December 2026; OHADA on ohada.org; CEMAC members on cemac.int.
 * Businesses and people in the examples are fictional.
 *
 * Usage (from the project root). STAGING ONLY unless the owner says otherwise:
 *   node scripts/seed-sales-bd-program.mjs --check      # validate content (no Firebase)
 *   GCLOUD_PROJECT=zebron-staging node scripts/seed-sales-bd-program.mjs            # dry run
 *   GCLOUD_PROJECT=zebron-staging node scripts/seed-sales-bd-program.mjs --apply    # write what does not exist yet
 *   ... --apply --overwrite   # replace (learner progress is kept)
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { seedProgram } from "./lib/seed-program.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "sales-bd-program");

const exam = { questionsPerCourse: 5, passMark: 75, timeLimitMinutes: 60, maxAttempts: 3, cooldownDays: 7 };

await seedProgram({
  programName: "Sales and Business Development Program",
  courseTopic: "Business",
  folder: join(root, "en"),
  idPrefix: "sales-bd-",
  quizType: "course",
  examQuestions: 20,
  language: "en",
  arrangeOptions: true,
  certification: {
    id: "sales-bd",
    title: "Sales and Business Development Certificate",
    credentialName: "Zebron Sales and Business Development (Cameroon)",
    summary: "Complete the 7 Sales and Business Development courses in order, then pass the 35-question program exam. Practical selling and business development for the Cameroonian market.",
    description:
      "Shows you can sell and develop a business in the Cameroonian market: prospecting and WhatsApp selling, consultative selling, objection handling, negotiation and closing, getting paid (cash, mobile money, credit), pricing and margins in FCFA, distributors and partnerships, key accounts, B2B sales and public tenders, sales teams, forecasting and business development strategy, always within the law and with integrity.\n\nComplete the seven courses in order (each one's final exam must be passed before the next opens), then pass a 35-question program exam drawn from all of them. Many questions are scenarios: real situations with a budget and limits, where you choose the best answer.\n\nThe program is also available in French. This Zebron certificate is a record of learning; it is not a state qualification.",
    preparesFor: ["Sales representative", "Business developer", "Key account manager", "Entrepreneur and trader"],
    level: "intermediate",
    cover: "sunrise",
    exam,
    validityYears: 3,
  },
  translations: [
    {
      language: "fr",
      folder: join(root, "fr"),
      programName: "Programme Vente et Développement commercial",
      courseTopic: "Business",
      certification: {
        id: "sales-bd-fr",
        translationOf: "sales-bd",
        title: "Certificat Vente et Développement commercial",
        credentialName: "Zebron Vente et Développement commercial (Cameroun)",
        summary: "Suivez les 7 cours du programme Vente et Développement commercial dans l'ordre, puis réussissez l'examen de 35 questions. La vente et le développement commercial en pratique, pour le marché camerounais.",
        description:
          "Atteste que vous savez vendre et développer une activité sur le marché camerounais : prospection et vente sur WhatsApp, vente conseil, traitement des objections, négociation et conclusion, encaissement (espèces, mobile money, crédit), prix et marges en FCFA, distributeurs et partenariats, grands comptes, vente B2B et marchés publics, équipes commerciales, prévisions et stratégie de développement, toujours dans le respect de la loi et avec intégrité.\n\nSuivez les sept cours dans l'ordre (l'examen final de chacun doit être réussi pour ouvrir le suivant), puis réussissez un examen de 35 questions tirées de tous les cours. Beaucoup de questions sont des mises en situation : des cas réels avec un budget et des limites, où vous choisissez la meilleure réponse.\n\nLe programme existe aussi en anglais. Ce certificat Zebron atteste d'une formation suivie ; ce n'est pas un diplôme d'État.",
        preparesFor: ["Commercial / attaché commercial", "Chargé de développement commercial", "Responsable grands comptes", "Entrepreneur et commerçant"],
        level: "intermediate",
        cover: "sunrise",
        exam,
        validityYears: 3,
      },
    },
  ],
});
