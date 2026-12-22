/**
 * Seed the Zebron Marketing and Digital Marketing Program: 9 courses from
 * fundamentals to advanced, adapted to the Cameroon market (FCFA, mobile
 * money, WhatsApp-first selling, French and English audiences, formal and
 * informal trade), in English and French (learners choose; the course page
 * offers "Lire en français / Read in English"). Each course has scenario
 * Quick Checks in every lesson (they are also the course flashcards) and a
 * course question bank in the Test Center with scenario questions; course 1
 * starts with the guide "How to answer scenario questions"
 * (scripts/lib/scenario-guide.mjs). One program certificate per language.
 *
 * Fundamentals (beginner)
 *   1  Marketing Fundamentals and the Cameroon Market
 *   2  Customer Research, Segmentation, Targeting and Positioning
 *   3  The Marketing Mix, Products and Branding
 *   4  Pricing in FCFA and Distribution
 * Intermediate
 *   5  Sales, Negotiation and Customer Service
 * Digital Marketing (intermediate)
 *   6  Digital Marketing Foundations: Websites, SEO and Content
 *   7  Social Media and WhatsApp Business Marketing
 *   8  Paid Ads, Email and SMS, Analytics and E-commerce
 * Advanced
 *   9  Marketing Strategy, Plans, Budgets and ROI
 *
 * Every business and person in the examples is fictional. The legal lesson
 * (course 9) names Law No. 2011/012 of 6 May 2011 (consumer protection) and
 * Law No. 2024/017 of 23 December 2024 (personal data) only at the level
 * official texts confirm (checked December 2026), and says it is not legal
 * advice.
 *
 * Content: scripts/marketing-program/en/, French mirror:
 * scripts/marketing-program/fr/ (same course and lesson ids, answers at the
 * same index; --check verifies it). French courses are "<id>-fr".
 *
 * Usage (from the project root):
 *   node scripts/seed-marketing-program.mjs --check          # validate content (no Firebase)
 *   GCLOUD_PROJECT=zebron-staging node scripts/seed-marketing-program.mjs --apply   # staging (gcloud sign-in)
 *   node scripts/seed-marketing-program.mjs --apply          # production (key file): only on the owner's word
 *   add --overwrite to replace (learner progress is kept)
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { seedProgram } from "./lib/seed-program.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "marketing-program");

const exam = { questionsPerCourse: 5, passMark: 75, timeLimitMinutes: 75, maxAttempts: 3, cooldownDays: 7 };

await seedProgram({
  programName: "Marketing and Digital Marketing Program",
  courseTopic: "Marketing",
  folder: join(root, "en"),
  idPrefix: "marketing-",
  quizType: "course",
  examQuestions: 20,
  language: "en",
  arrangeOptions: true,
  certification: {
    id: "marketing-digital-cameroon",
    title: "Marketing and Digital Marketing Certificate",
    credentialName: "Zebron Certified Marketing and Digital Marketing Professional (Cameroon)",
    summary: "Complete the 9 Marketing and Digital Marketing courses in order, then pass a 45-question program exam. Marketing from fundamentals to advanced, adapted to the Cameroon market.",
    description:
      "Shows you can do practical marketing in Cameroon, from the fundamentals to advanced planning: customer research, segmentation, targeting and positioning; the marketing mix and branding; pricing in FCFA and distribution; sales, negotiation and customer service; and digital marketing: websites, SEO and content, social media and WhatsApp Business, paid ads, email and SMS, analytics and e-commerce with mobile money; and marketing plans, budgets, ROI and responsible marketing under Cameroon's consumer and personal data protection rules.\n\nComplete the nine courses in order (each one's final exam must be passed before the next opens), then pass a 45-question program exam drawn from all of them (5 questions per course, 75% to pass, 75 minutes). Many questions are scenarios: real situations with a goal, a budget in FCFA and limits, where you choose the best answer.\n\nThe program is also available in French. This is a Zebron certificate of learning. It is not a university degree or a state professional licence.",
    preparesFor: ["Marketing and outreach officer roles", "Digital marketing and social media roles", "Sales and customer service roles", "Running marketing for a small business"],
    level: "intermediate",
    cover: "sunrise",
    exam,
    validityYears: 3,
  },
  translations: [
    {
      language: "fr",
      folder: join(root, "fr"),
      programName: "Programme Marketing et Marketing digital",
      courseTopic: "Marketing",
      certification: {
        id: "marketing-digital-cameroon-fr",
        translationOf: "marketing-digital-cameroon",
        title: "Certificat Marketing et Marketing digital",
        credentialName: "Zebron Professionnel certifié en Marketing et Marketing digital (Cameroun)",
        summary: "Suivez les 9 cours du programme Marketing et Marketing digital dans l'ordre, puis réussissez un examen de 45 questions. Le marketing, des fondamentaux au niveau avancé, adapté au marché camerounais.",
        description:
          "Atteste que vous savez faire du marketing en pratique au Cameroun, des fondamentaux à la planification avancée : études clients, segmentation, ciblage et positionnement ; marketing mix et marque ; prix en FCFA et distribution ; vente, négociation et service client ; marketing digital : sites web, référencement et contenus, réseaux sociaux et WhatsApp Business, publicité payante, e-mail et SMS, analyse et e-commerce avec le mobile money ; plans marketing, budgets, ROI et marketing responsable selon les règles camerounaises de protection du consommateur et des données personnelles.\n\nSuivez les neuf cours dans l'ordre (l'examen final de chacun doit être réussi pour ouvrir le suivant), puis réussissez un examen de 45 questions tirées de tous les cours (5 questions par cours, 75 % pour réussir, 75 minutes). Beaucoup de questions sont des mises en situation : des cas réels avec un objectif, un budget en FCFA et des limites, où vous choisissez la meilleure réponse.\n\nLe programme existe aussi en anglais. Ce certificat Zebron atteste d'une formation suivie ; ce n'est ni un diplôme universitaire ni une licence professionnelle d'État.",
        preparesFor: ["Postes de chargé de marketing et de prospection", "Postes en marketing digital et réseaux sociaux", "Postes de vente et de service client", "Gérer le marketing d'une petite entreprise"],
        level: "intermediate",
        cover: "sunrise",
        exam,
        validityYears: 3,
      },
    },
  ],
});
