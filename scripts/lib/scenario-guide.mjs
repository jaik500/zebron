/**
 * The shared guide "How to answer scenario questions", in English and
 * French, for bilingual Zebron programs (Sales and Business Development,
 * Marketing, …). Put it as the first lesson of a program's first course:
 *
 *   import { scenarioGuideLesson } from "../lib/scenario-guide.mjs";
 *   lessons: [scenarioGuideLesson("en"), …]        // and "fr" in the French file
 *
 * A program may pass its own worked example (same fields as DEFAULT_EXAMPLE)
 * so the guide speaks its subject; the method stays the same everywhere.
 */
import { check, text, tip } from "./program-helpers.mjs";

const DEFAULT_EXAMPLE = {
  en: {
    situation:
      "Mireille sells soap and cooking oil from a small shop in Bonamoussadi, Douala. Sales have dropped since a supermarket opened nearby. She has 150,000 FCFA to spend this month and cannot close the shop during the day.",
    ask: "What should she do first?",
    options: [
      "Cut all her prices below the supermarket's",
      "Ask her regular customers why they buy less and what would bring them back",
      "Spend the 150,000 FCFA on radio advertising",
      "Close the shop and move to another district",
    ],
    best: 1,
    notes: [
      "**Goal:** win back sales. **Constraints:** 150,000 FCFA, shop must stay open, a strong competitor.",
      "Cutting all prices may be *possible*, but a small shop rarely wins a price war against a supermarket and it ruins her margin.",
      "Radio spends the whole budget before she knows what the problem is.",
      "Moving is extreme and ignores the constraint that she must keep trading.",
      "Asking customers is cheap, fits the constraints and tells her what to do next: it is the **best** first step.",
    ],
  },
  fr: {
    situation:
      "Mireille vend du savon et de l'huile dans une petite boutique à Bonamoussadi, Douala. Ses ventes baissent depuis l'ouverture d'un supermarché à côté. Elle dispose de 150 000 FCFA ce mois-ci et ne peut pas fermer la boutique pendant la journée.",
    ask: "Que doit-elle faire en premier ?",
    options: [
      "Baisser tous ses prix sous ceux du supermarché",
      "Demander à ses clients habituels pourquoi ils achètent moins et ce qui les ferait revenir",
      "Dépenser les 150 000 FCFA en publicité à la radio",
      "Fermer la boutique et s'installer dans un autre quartier",
    ],
    best: 1,
    notes: [
      "**Objectif :** retrouver des ventes. **Contraintes :** 150 000 FCFA, boutique ouverte, un concurrent puissant.",
      "Baisser tous les prix est *possible*, mais une petite boutique gagne rarement une guerre des prix contre un supermarché, et sa marge disparaît.",
      "La radio consomme tout le budget avant même de connaître le problème.",
      "Déménager est extrême et ne respecte pas la contrainte : elle doit continuer à vendre.",
      "Interroger les clients coûte peu, respecte les contraintes et indique la suite : c'est la **meilleure** première étape.",
    ],
  },
};

const TEXT = {
  en: {
    id: "how-to-answer-scenario-questions",
    title: "How to Answer Scenario Questions",
    intro: `
      ## Why scenarios

      Many questions in this program, on the lesson cards and in the Test Center, describe a **situation**: a trader, a company or a customer with a real problem, a budget in FCFA and limits. Several answers may be *possible*. Your job is to choose the **best** one for that situation, the way a good professional would.

      ## The five steps

      1. **Read the whole situation first.** Read it to the end before you look at the answers. Note who is involved, where (Douala, Bafoussam, a village market…) and what has already happened.
      2. **Find the goal.** What does the person really need: more sales, getting paid, keeping a customer, entering a new market, staying legal? Questions often say "first", "best" or "most important": that word matters.
      3. **List the constraints.** Budget in FCFA, time, staff, cash or credit, distance and transport, the law, the customer's purchasing power, language (French, English, both). The best answer respects **all** of them.
      4. **Eliminate.** Cross out answers that are illegal or unethical, that ignore a constraint, that are extreme ("close the business", "cut every price"), or that jump to a late step before the first one (spending before understanding the problem).
      5. **Choose the best of what is left.** Between two good answers, prefer the one that solves the root cause, costs least for the result, keeps the relationship and can be measured.
    `,
    traps: `
      ## Common traps

      - **Correct but not best:** an answer can be true in general and still be the wrong choice here because it breaks a constraint.
      - **Words like "always", "never", "only":** usually wrong in real business situations.
      - **Bribes, gifts to officials, false promises:** never the best answer, even when the scenario says "everyone does it".
      - **Doing everything at once:** with a small FCFA budget, the best answer usually does the most important thing first.
      - **Ignoring the people:** in Cameroon, trust and relationships decide many sales; an answer that damages them is rarely best.
    `,
    tip: "Say the goal and the main constraint to yourself in one sentence before you read the options: \"She needs X, but she only has Y.\"",
    example: "## Worked example",
    answerLabel: "Answers",
    why: "Why",
    check: {
      question: "In a scenario question, two answers both look correct. Which should you choose?",
      options: [
        "The longer answer",
        "The one that fits the goal and respects all the constraints in the situation",
        "The one that spends the most money",
        "The one that uses the word \"always\"",
      ],
      answer: 1,
      explanation: "The best answer serves the goal within every constraint given (budget, time, law, people).",
    },
  },
  fr: {
    id: "how-to-answer-scenario-questions",
    title: "Comment répondre aux questions de mise en situation",
    intro: `
      ## Pourquoi des mises en situation

      Beaucoup de questions de ce programme, sur les cartes des leçons et dans le Test Center, décrivent une **situation** : un commerçant, une entreprise ou un client avec un vrai problème, un budget en FCFA et des limites. Plusieurs réponses peuvent être *possibles*. Votre travail est de choisir la **meilleure** pour cette situation, comme le ferait un bon professionnel.

      ## Les cinq étapes

      1. **Lisez toute la situation d'abord.** Lisez jusqu'au bout avant de regarder les réponses. Notez qui est concerné, où (Douala, Bafoussam, un marché de village…) et ce qui s'est déjà passé.
      2. **Trouvez l'objectif.** De quoi la personne a-t-elle vraiment besoin : vendre plus, être payée, garder un client, entrer sur un nouveau marché, rester dans la légalité ? Les questions disent souvent « d'abord », « meilleur » ou « le plus important » : ce mot compte.
      3. **Listez les contraintes.** Budget en FCFA, temps, personnel, comptant ou crédit, distance et transport, la loi, le pouvoir d'achat du client, la langue (français, anglais, les deux). La meilleure réponse les respecte **toutes**.
      4. **Éliminez.** Barrez les réponses illégales ou contraires à l'éthique, celles qui ignorent une contrainte, les réponses extrêmes (« fermer l'entreprise », « baisser tous les prix ») et celles qui sautent à une étape tardive avant la première (dépenser avant de comprendre le problème).
      5. **Choisissez la meilleure de celles qui restent.** Entre deux bonnes réponses, préférez celle qui traite la cause, coûte le moins pour le résultat, préserve la relation et peut être mesurée.
    `,
    traps: `
      ## Pièges fréquents

      - **Juste mais pas la meilleure :** une réponse peut être vraie en général et pourtant mauvaise ici parce qu'elle ne respecte pas une contrainte.
      - **Les mots « toujours », « jamais », « seulement » :** souvent faux dans les vraies situations commerciales.
      - **Pots-de-vin, cadeaux aux agents publics, fausses promesses :** jamais la meilleure réponse, même si la situation dit que « tout le monde le fait ».
      - **Tout faire en même temps :** avec un petit budget en FCFA, la meilleure réponse fait d'abord la chose la plus importante.
      - **Oublier les personnes :** au Cameroun, la confiance et les relations décident de beaucoup de ventes ; une réponse qui les abîme est rarement la meilleure.
    `,
    tip: "Avant de lire les réponses, dites-vous l'objectif et la contrainte principale en une phrase : « Elle a besoin de X, mais elle n'a que Y. »",
    example: "## Exemple commenté",
    answerLabel: "Réponses",
    why: "Pourquoi",
    check: {
      question: "Dans une question de mise en situation, deux réponses semblent justes. Laquelle choisir ?",
      options: [
        "La réponse la plus longue",
        "Celle qui sert l'objectif et respecte toutes les contraintes de la situation",
        "Celle qui dépense le plus d'argent",
        "Celle qui contient le mot « toujours »",
      ],
      answer: 1,
      explanation: "La meilleure réponse sert l'objectif en respectant chaque contrainte donnée (budget, temps, loi, personnes).",
    },
  },
};

/**
 * The guide as a lesson in the given language.
 * @param {"en"|"fr"} language
 * @param {{ example?: object, minutes?: number }} [options]  example: { situation, ask, options[], best, notes[] }
 */
export function scenarioGuideLesson(language, { example = null, minutes = 8 } = {}) {
  const t = TEXT[language];
  if (!t) throw new Error(`scenarioGuideLesson: unknown language ${language}`);
  const e = example ?? DEFAULT_EXAMPLE[language];
  const letters = ["A", "B", "C", "D", "E", "F"];
  const worked = [
    t.example,
    `**${language === "fr" ? "Situation :" : "Scenario:"}** ${e.situation} ${e.ask}`,
    `**${t.answerLabel}**\n\n${e.options.map((option, index) => `- ${letters[index]}. ${option}${index === e.best ? " ✔" : ""}`).join("\n")}`,
    `**${t.why}**\n\n${e.notes.map((note) => `- ${note}`).join("\n")}`,
  ].join("\n\n");
  return {
    id: t.id,
    title: t.title,
    minutes,
    blocks: [
      text(t.intro),
      text(t.traps),
      tip(t.tip),
      { type: "text", text: worked },
      check(t.check.question, t.check.options, t.check.answer, t.check.explanation),
      check(`${language === "fr" ? "Situation :" : "Scenario:"} ${e.situation} ${e.ask}`, e.options, e.best, e.notes[e.notes.length - 1].replace(/\*\*/g, "")),
    ],
  };
}
