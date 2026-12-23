/**
 * Builders for the Customer Service Program. Each course is written once,
 * in content/NN-….mjs, as a function of the language: t(english, french)
 * picks the text, so the English and French courses always have the same
 * lessons, Quick Checks, questions and right answers. en/ and fr/ hold one
 * line per course that builds it in that language (the seed engine reads
 * those folders).
 */
import { check, forLanguage, mc, ms, ord, text, tip } from "../lib/program-helpers.mjs";
import { VIDEOS } from "./videos.mjs";

export function kit(language) {
  const fr = language === "fr";
  const t = (en, french) => (fr ? french : en);
  const helpers = forLanguage(language);
  /** The course's video blocks for lesson 1 (nothing while the link is empty). */
  const videos = (...keys) =>
    keys
      .map((key) => ({ key, url: (VIDEOS[language]?.[key] ?? "").trim() }))
      .filter(({ url }) => url)
      .map(({ key, url }) => ({
        type: "video",
        url,
        caption: key === "welcome" ? t("Welcome to the Customer Service Program (1 minute 30). Video made with an AI voice.", "Bienvenue dans le programme Service client (1 minute 30). Vidéo réalisée avec une voix IA.") : t("Course introduction (30 seconds). Video made with an AI voice.", "Présentation du cours (30 secondes). Vidéo réalisée avec une voix IA."),
      }));
  return { fr, t, text, tip, check, mc, ms, ord, videos, ...helpers };
}
