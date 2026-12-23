/**
 * The shared guide "How to answer vocabulary scenario questions", in English
 * and French, for bilingual Zebron programs that teach a profession's terms
 * (Customer Service, …). It sits next to the scenario guide
 * (scripts/lib/scenario-guide.mjs):
 *
 *   import { vocabularyGuideLesson } from "../../lib/vocabulary-guide.mjs";
 *   lessons: [scenarioGuideLesson("en"), vocabularyGuideLesson("en", { example }), …]
 *
 * A vocabulary scenario question (forLanguage(...).vocab / vocabCheck in
 * program-helpers.mjs) describes a situation and asks which concept is at
 * work and what it means: each option names a term and gives a definition.
 * A program passes its own worked example (same fields as DEFAULT_EXAMPLE).
 */
import { check, text, tip } from "./program-helpers.mjs";

const DEFAULT_EXAMPLE = {
  en: {
    situation:
      "A customer calls a Douala bank for the third time about the same failed transfer. Each time, a different agent opens a new request and tells him to wait 48 hours.",
    ask: "Which concept is the team failing at, and what does it mean?",
    options: [
      "Net Promoter Score: the share of customers who would recommend the bank",
      "First-contact resolution: solving the customer's problem in the first contact, without a call back",
      "Average handle time: the shortest possible call",
      "Upselling: offering the customer a better product",
    ],
    best: 1,
    notes: [
      "**The signal:** the same problem, the third call, nobody owns it.",
      "**The concept:** first-contact resolution (FCR), in French *résolution au premier contact*: the problem is solved the first time the customer gets in touch.",
      "NPS is a real measure, but it is about recommendation, not repeat calls.",
      "Average handle time is defined wrongly here (it is the average time spent per contact, not the shortest call), and a short call is not the goal.",
      "Upselling has nothing to do with a failed transfer.",
      "So the **best** answer names first-contact resolution and defines it correctly.",
    ],
  },
  fr: {
    situation:
      "Un client appelle une banque de Douala pour la troisième fois au sujet du même virement échoué. À chaque fois, un conseiller différent ouvre une nouvelle demande et lui dit d'attendre 48 heures.",
    ask: "Quel concept l'équipe ne respecte-t-elle pas, et que signifie-t-il ?",
    options: [
      "Le Net Promoter Score : la part des clients qui recommanderaient la banque",
      "La résolution au premier contact : régler le problème du client dès le premier contact, sans qu'il doive rappeler",
      "La durée moyenne de traitement : l'appel le plus court possible",
      "La vente additionnelle : proposer au client un meilleur produit",
    ],
    best: 1,
    notes: [
      "**L'indice :** le même problème, le troisième appel, personne ne le prend en charge.",
      "**Le concept :** la résolution au premier contact (en anglais *first-contact resolution*, FCR) : le problème est réglé la première fois que le client prend contact.",
      "Le NPS est une vraie mesure, mais il porte sur la recommandation, pas sur les rappels.",
      "La durée moyenne de traitement est mal définie ici (c'est le temps moyen passé par contact, pas l'appel le plus court), et un appel court n'est pas l'objectif.",
      "La vente additionnelle n'a rien à voir avec un virement échoué.",
      "La **meilleure** réponse nomme donc la résolution au premier contact et la définit correctement.",
    ],
  },
};

const TEXT = {
  en: {
    id: "how-to-answer-vocabulary-questions",
    title: "How to Answer Vocabulary Scenario Questions",
    intro: `
      ## Why vocabulary scenarios

      Every profession has its own words. In this program you learn them by **recognising them at work**: a question describes a real situation and asks **which concept is at work and what it means**. Each answer gives a term *and* a definition. Only one answer has the right term with the right definition.

      Each course ends with a **glossary**: the term in English, its French equivalent and a short definition. Use it to revise; the questions check that you can recognise and explain each term, not only repeat it.

      ## The five steps

      1. **Read the situation and find the signal.** What keeps happening, what is being measured, what does the person do or fail to do? ("third call about the same problem", "a score from 0 to 10", "the customer is shouting").
      2. **Name the concept before you read the answers.** Say to yourself which term describes the signal.
      3. **Check both halves of every answer.** The term must fit the situation **and** the definition must be correct. Many wrong answers have one half right.
      4. **Eliminate the traps:** the right term with a wrong definition; a correct definition of a different term; a close cousin (CSAT and NPS, escalation and transfer, complaint and request); the opposite of the concept.
      5. **Explain it in your own words.** If you can say what the term means and why it fits this situation, you have the best answer.
    `,
    traps: `
      ## Common traps

      - **Close cousins:** CSAT measures satisfaction with one interaction; NPS measures willingness to recommend; customer effort measures how easy it was. Read what is measured.
      - **Half-right answers:** "SLA: a promise to be polite" names a real term but defines it wrongly (an SLA is an agreed, measurable service level, such as answering 80% of calls within 30 seconds).
      - **Translations:** the French and English terms mean the same thing (escalation / *escalade*, churn / *attrition*). Learn both: customers and colleagues in Cameroon use both.
      - **The most impressive word:** a technical term is not better than a simple one; the right one is the one that fits the situation.
    `,
    tip: "Cover the answers with your hand, name the concept, then look: is your term there, with the right definition?",
    example: "## Worked example",
    answerLabel: "Answers",
    why: "Why",
    check: {
      question: "In a vocabulary scenario question, an answer names the right term but gives a wrong definition. What should you do?",
      options: [
        "Choose it, because the term is right",
        "Eliminate it: the best answer has both the right term and the right definition",
        "Choose it if it is the longest answer",
        "Choose the answer with the most technical word instead",
      ],
      answer: 1,
      explanation: "Both halves must be right: the term must fit the situation and the definition must be correct.",
    },
  },
  fr: {
    id: "how-to-answer-vocabulary-questions",
    title: "Comment répondre aux questions de vocabulaire en situation",
    intro: `
      ## Pourquoi du vocabulaire en situation

      Chaque métier a ses mots. Dans ce programme, vous les apprenez en **les reconnaissant en action** : une question décrit une situation réelle et demande **quel concept est en jeu et ce qu'il signifie**. Chaque réponse donne un terme *et* une définition. Une seule réponse associe le bon terme à la bonne définition.

      Chaque cours se termine par un **glossaire** : le terme en français, son équivalent anglais et une courte définition. Servez-vous-en pour réviser ; les questions vérifient que vous savez reconnaître et expliquer chaque terme, pas seulement le répéter.

      ## Les cinq étapes

      1. **Lisez la situation et trouvez l'indice.** Qu'est-ce qui se répète, qu'est-ce qui est mesuré, que fait (ou ne fait pas) la personne ? (« troisième appel pour le même problème », « une note de 0 à 10 », « le client crie »).
      2. **Nommez le concept avant de lire les réponses.** Dites-vous quel terme décrit l'indice.
      3. **Vérifiez les deux moitiés de chaque réponse.** Le terme doit correspondre à la situation **et** la définition doit être juste. Beaucoup de mauvaises réponses ont une moitié juste.
      4. **Écartez les pièges :** le bon terme avec une fausse définition ; la bonne définition d'un autre terme ; un cousin proche (CSAT et NPS, escalade et transfert, réclamation et demande) ; le contraire du concept.
      5. **Expliquez-le avec vos mots.** Si vous savez dire ce que signifie le terme et pourquoi il correspond à la situation, vous tenez la meilleure réponse.
    `,
    traps: `
      ## Pièges fréquents

      - **Les cousins proches :** le CSAT mesure la satisfaction après une interaction ; le NPS mesure l'envie de recommander ; l'effort client mesure la facilité. Lisez ce qui est mesuré.
      - **Les réponses à moitié justes :** « SLA : une promesse d'être poli » nomme un vrai terme mais le définit mal (un SLA est un niveau de service convenu et mesurable, par exemple répondre à 80 % des appels en moins de 30 secondes).
      - **Les traductions :** le terme français et le terme anglais veulent dire la même chose (escalade / *escalation*, attrition / *churn*). Apprenez les deux : au Cameroun, clients et collègues utilisent les deux.
      - **Le mot le plus impressionnant :** un terme technique n'est pas meilleur qu'un mot simple ; le bon est celui qui correspond à la situation.
    `,
    tip: "Cachez les réponses avec la main, nommez le concept, puis regardez : votre terme est-il là, avec la bonne définition ?",
    example: "## Exemple commenté",
    answerLabel: "Réponses",
    why: "Pourquoi",
    check: {
      question: "Dans une question de vocabulaire en situation, une réponse donne le bon terme mais une fausse définition. Que faire ?",
      options: [
        "La choisir, puisque le terme est juste",
        "L'écarter : la meilleure réponse a le bon terme et la bonne définition",
        "La choisir si c'est la réponse la plus longue",
        "Choisir plutôt la réponse avec le mot le plus technique",
      ],
      answer: 1,
      explanation: "Les deux moitiés doivent être justes : le terme doit correspondre à la situation et la définition doit être correcte.",
    },
  },
};

/**
 * The guide as a lesson in the given language.
 * @param {"en"|"fr"} language
 * @param {{ example?: object, minutes?: number }} [options]  example: { situation, ask, options[], best, notes[] }
 */
export function vocabularyGuideLesson(language, { example = null, minutes = 7 } = {}) {
  const t = TEXT[language];
  if (!t) throw new Error(`vocabularyGuideLesson: unknown language ${language}`);
  const e = example ?? DEFAULT_EXAMPLE[language];
  const label = language === "fr" ? "Vocabulaire :" : "Vocabulary:";
  const letters = ["A", "B", "C", "D", "E", "F"];
  const worked = [
    t.example,
    `**${label}** ${e.situation} ${e.ask}`,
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
      check(`${label} ${e.situation} ${e.ask}`, e.options, e.best, e.notes[e.notes.length - 1].replace(/\*\*/g, "")),
    ],
  };
}
