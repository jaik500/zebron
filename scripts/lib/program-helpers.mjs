/**
 * Small builders for program content files (ServiceNow and later programs).
 *
 * Lesson blocks match the course builder (text and tips are Markdown).
 * Questions match the Test Center question model; option ids use the
 * editor's format (option-a, option-b, …).
 */

export const text = (value) => ({ type: "text", text: dedent(value) });

export const tip = (value) => ({ type: "tip", text: dedent(value) });

/**
 * A video block for a file in public/videos/courses/. The address points at
 * the site of the project being seeded (staging or zebron.org), because
 * lesson videos need a full https link.
 */
export const courseVideo = (file, caption) => {
  const site = process.env.GCLOUD_PROJECT === "zebron-staging"
    ? "https://zebron--zebron-staging.us-east4.hosted.app"
    : "https://zebron.org";
  return { type: "video", url: `${site}/videos/courses/${file}`, caption };
};

/** A quick check at the end of a lesson: answer is the index of the right option. */
export const check = (question, options, answer, explanation) => ({
  type: "check",
  question,
  options,
  answer,
  explanation,
});

const optionId = (index) => `option-${String.fromCharCode(97 + index)}`;
const toOptions = (texts) => texts.map((value, index) => ({ id: optionId(index), text: value }));

/** Multiple choice: one right answer (index into options). */
export const mc = (topic, difficulty, question, options, answer, explanation, hint = null) => ({
  topic,
  difficulty,
  question,
  type: "multiple-choice",
  options: toOptions(options),
  correctAnswer: optionId(answer),
  explanation,
  hint,
});

/** True / false. */
export const tf = (topic, difficulty, statement, answer, explanation, hint = null) => ({
  topic,
  difficulty,
  question: statement,
  type: "true-false",
  options: [
    { id: "true", text: "True" },
    { id: "false", text: "False" },
  ],
  correctAnswer: answer ? "true" : "false",
  explanation,
  hint,
});

/** Multiple answers: every right option (indexes). */
export const ms = (topic, difficulty, question, options, answers, explanation, hint = null) => {
  const correct = [...new Set(answers)].sort((a, b) => a - b).map(optionId);
  return {
    topic,
    difficulty,
    question,
    type: "multiple-select",
    options: toOptions(options),
    correctAnswer: correct.join("|"),
    correctAnswers: correct,
    explanation,
    hint,
  };
};

/** Put in order: give the steps in the right order; learners see them shuffled. */
export const ord = (topic, difficulty, question, steps, explanation, hint = null) => {
  const options = toOptions(steps);
  const order = options.map((option) => option.id);
  return {
    topic,
    difficulty,
    question,
    type: "ordering",
    options,
    correctAnswer: order.join("|"),
    correctOrder: order,
    explanation,
    hint,
  };
};

/** Short answer: accepted answers (case, accents and extra spaces are ignored). */
export const st = (topic, difficulty, question, accepted, explanation, hint = null) => ({
  topic,
  difficulty,
  question,
  type: "short-text",
  options: [],
  correctAnswer: accepted[0],
  acceptedAnswers: accepted,
  explanation,
  hint,
});

/** Number: the answer and the allowed margin either side. */
export const num = (topic, difficulty, question, answer, tolerance, explanation, hint = null) => ({
  topic,
  difficulty,
  question,
  type: "numeric",
  options: [],
  correctAnswer: String(answer),
  numericAnswer: answer,
  numericTolerance: tolerance,
  explanation,
  hint,
});

/** Remove the shared indentation of template literals. */
function dedent(value) {
  const lines = value.replace(/^\n/, "").replace(/\s+$/, "").split("\n");
  const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.match(/^ */)[0].length));
  return lines.map((line) => line.slice(indent)).join("\n").trim();
}

// ------------------------------------------------------------------
// Bilingual programs and scenario questions (Sales and BD, Marketing, …)
// ------------------------------------------------------------------

/**
 * Builders in one language ("en" or "fr") for bilingual programs, where a
 * program's French course files mirror its English ones (see
 * seedProgram's translations option in seed-program.mjs).
 *
 * - tf: true / false with "Vrai" / "Faux" in French.
 * - scenarioCheck: a scenario Quick Check in a lesson. Quick Checks also
 *   become the course's flashcards, so these are the scenario cards.
 * - scn: a scenario question for the Test Center bank (multiple choice;
 *   tagged "scenario" by the seed engine).
 * - scnMs: a scenario question with several right answers.
 * - exercise: the real-problem exercise that ends a module (diagnose,
 *   plan, act, measure).
 *
 * Scenario text is one paragraph: the course and Test Center pages show
 * the question as a single heading.
 */
export function forLanguage(language) {
  const fr = language === "fr";
  const label = fr ? "Situation :" : "Scenario:";
  const scenarioText = (situation, ask) => `${label} ${situation.trim()} ${ask.trim()}`;
  return {
    tf: (topic, difficulty, statement, answer, explanation, hint = null) => ({
      ...tf(topic, difficulty, statement, answer, explanation, hint),
      options: [
        { id: "true", text: fr ? "Vrai" : "True" },
        { id: "false", text: fr ? "Faux" : "False" },
      ],
    }),
    scenarioCheck: (situation, ask, options, answer, explanation) => check(scenarioText(situation, ask), options, answer, explanation),
    scn: (topic, difficulty, situation, ask, options, answer, explanation, hint = null) => ({
      ...mc(topic, difficulty, scenarioText(situation, ask), options, answer, explanation, hint),
      scenario: true,
    }),
    scnMs: (topic, difficulty, situation, ask, options, answers, explanation, hint = null) => ({
      ...ms(topic, difficulty, scenarioText(situation, ask), options, answers, explanation, hint),
      scenario: true,
    }),
    // Vocabulary scenarios (see scripts/lib/vocabulary-guide.mjs): a situation, then "which concept
    // is at work and what does it mean?"; every option is "term: definition". Tagged scenario and vocabulary.
    vocabCheck: (situation, ask, options, answer, explanation) =>
      check(`${fr ? "Vocabulaire :" : "Vocabulary:"} ${situation.trim()} ${ask.trim()}`, options, answer, explanation),
    vocab: (topic, difficulty, situation, ask, options, answer, explanation, hint = null) => ({
      ...mc(topic, difficulty, `${fr ? "Vocabulaire :" : "Vocabulary:"} ${situation.trim()} ${ask.trim()}`, options, answer, explanation, hint),
      scenario: true,
      vocabulary: true,
    }),
    // A course glossary as a text block: rows of [english term, french term, english meaning, french meaning].
    glossary: (title, rows) => ({
      type: "text",
      text: [
        `## ${title}`,
        fr ? "| Terme | En anglais | Définition |" : "| Term | In French | Meaning |",
        "| --- | --- | --- |",
        ...rows.map(([en, frTerm, enMeaning, frMeaning]) =>
          fr ? `| **${frTerm}** | ${en} | ${frMeaning} |` : `| **${en}** | ${frTerm} | ${enMeaning} |`),
      ].join("\n"),
    }),
    exercise: ({ title, situation, diagnose, plan, act, measure }) => {
      const h = fr
        ? { head: "Exercice sur un problème réel", s: "La situation", d: "1. Diagnostiquer", p: "2. Planifier", a: "3. Agir", m: "4. Mesurer", note: "Faites-le pour votre propre activité ou celle d'une personne que vous connaissez. Notez vos réponses : elles vous serviront dans les modules suivants." }
        : { head: "Real-problem exercise", s: "The situation", d: "1. Diagnose", p: "2. Plan", a: "3. Act", m: "4. Measure", note: "Do it for your own business or one you know. Write your answers down: you will use them in later modules." };
      const list = (items) => items.map((item) => `- ${item}`).join("\n");
      return {
        type: "text",
        text: [
          `## ${h.head}: ${title}`.replace(": ", fr ? " : " : ": "),
          `**${h.s}.** ${dedent(situation)}`,
          `### ${h.d}\n\n${list(diagnose)}`,
          `### ${h.p}\n\n${list(plan)}`,
          `### ${h.a}\n\n${list(act)}`,
          `### ${h.m}\n\n${list(measure)}`,
          `> ${h.note}`,
        ].join("\n\n"),
      };
    },
  };
}
