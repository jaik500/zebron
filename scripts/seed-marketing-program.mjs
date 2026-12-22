/**
 * Seed the Zebron Marketing and Digital Marketing Program: 9 courses from
 * fundamentals to advanced, adapted to the Cameroon market (FCFA, mobile
 * money, WhatsApp-first selling, French and English audiences, formal and
 * informal trade), each with a course quiz, and a program certificate.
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
 * Content: scripts/marketing-program/.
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

const folder = join(dirname(fileURLToPath(import.meta.url)), "marketing-program");

await seedProgram({
  programName: "Marketing and Digital Marketing Program",
  courseTopic: "Marketing",
  folder,
  idPrefix: "marketing-",
  quizType: "course",
  examQuestions: 20,
  certification: {
    id: "marketing-digital-cameroon",
    title: "Marketing and Digital Marketing Certificate",
    credentialName: "Zebron Certified Marketing and Digital Marketing Professional (Cameroon)",
    summary: "Complete the 9 Marketing and Digital Marketing courses in order, then pass a 45-question program exam. Marketing from fundamentals to advanced, adapted to the Cameroon market.",
    description:
      "Shows you can do practical marketing in Cameroon, from the fundamentals to advanced planning: customer research, segmentation, targeting and positioning; the marketing mix and branding; pricing in FCFA and distribution; sales, negotiation and customer service; and digital marketing: websites, SEO and content, social media and WhatsApp Business, paid ads, email and SMS, analytics and e-commerce with mobile money; and marketing plans, budgets, ROI and responsible marketing under Cameroon's consumer and personal data protection rules.\n\nComplete the nine courses in order (each one's final exam must be passed before the next opens), then pass a 45-question program exam drawn from all of them (5 questions per course, 75% to pass, 75 minutes).\n\nThis is a Zebron certificate of learning. It is not a university degree or a state professional licence.",
    preparesFor: ["Marketing and outreach officer roles", "Digital marketing and social media roles", "Sales and customer service roles", "Running marketing for a small business"],
    level: "intermediate",
    cover: "sunrise",
    exam: { questionsPerCourse: 5, passMark: 75, timeLimitMinutes: 75, maxAttempts: 3, cooldownDays: 7 },
    validityYears: 3,
  },
});
