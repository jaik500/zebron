/**
 * Spread the right answers over every option position.
 *
 * Course final exams and certification exams show multiple-choice and
 * multiple-select options in their stored order (only ordering questions are
 * shuffled), so a bank written with the right answer mostly second would be
 * easy to guess. balance() rotates the options of each multiple-choice and
 * multiple-select question, and of each lesson quick check, by an amount
 * taken from a hash of its text: the same content always gives the same
 * result, and rotating keeps the options' relative order (number ladders
 * stay in order, apart from wrapping round).
 */

const optionId = (index) => `option-${String.fromCharCode(97 + index)}`;

function hash(value) {
  let h = 2166136261;
  for (const char of value) {
    h ^= char.codePointAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/** New position of the option at index i after rotating n options by k. */
const moved = (i, k, n) => (i + k) % n;

function rotate(items, k) {
  const n = items.length;
  const out = new Array(n);
  items.forEach((item, i) => (out[moved(i, k, n)] = item));
  return out;
}

function balanceQuestion(question) {
  if (question.type !== "multiple-choice" && question.type !== "multiple-select") return question;
  const n = question.options.length;
  const k = hash(question.question) % n;
  const index = (id) => question.options.findIndex((option) => option.id === id);
  const options = rotate(question.options.map((option) => option.text), k).map((text, i) => ({ id: optionId(i), text }));
  if (question.type === "multiple-choice") {
    return { ...question, options, correctAnswer: optionId(moved(index(question.correctAnswer), k, n)) };
  }
  const correct = question.correctAnswers.map((id) => moved(index(id), k, n)).sort((a, b) => a - b).map(optionId);
  return { ...question, options, correctAnswer: correct.join("|"), correctAnswers: correct };
}

function balanceBlock(block) {
  if (block.type !== "check") return block;
  const n = block.options.length;
  const k = hash(block.question) % n;
  return { ...block, options: rotate(block.options, k), answer: moved(block.answer, k, n) };
}

export function balance(course) {
  if (process.env.ZEBRON_NO_BALANCE) return course; // raw order, for comparing language versions
  return {
    ...course,
    modules: course.modules.map((module) => ({
      ...module,
      lessons: module.lessons.map((lesson) => ({ ...lesson, blocks: lesson.blocks.map(balanceBlock) })),
    })),
    questions: course.questions.map(balanceQuestion),
  };
}
