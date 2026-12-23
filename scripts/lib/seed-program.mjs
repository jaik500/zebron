/**
 * Shared engine for Zebron program seed scripts (Cybersecurity, ServiceNow, …).
 *
 * A program is a folder of course files (01-….mjs, 02-….mjs) built with
 * helpers.mjs. For each course it writes, as Zebron (platform) content:
 *   courses/{courseId}                     the course (outline, final exam)
 *   courses/{courseId}/lessons/{lessonId}  lesson blocks, each with a quick check
 *   quizzes/{courseId}-quiz                the course's question bank (platform, public)
 *   quizTopics/{quizId}--{topic}           one topic per lesson
 *   quizQuestions/{quizId}--q01 …          published questions of several types
 *
 * Platform quizzes have no program record (programs belong to
 * organizations), so the program name is stored as programName and shows
 * as the quiz category in the learner quiz library.
 *
 * Flags read from the command line:
 *   --check       validate the content only (no Firebase)
 *   (none)        dry run: what would be written
 *   --apply       write courses and quizzes that do not exist yet
 *   --overwrite   with --apply, replace existing ones from this program
 *                 (learner progress and results are kept)
 *   --update-programs  only set program and step on existing courses, and
 *                 write the program's certification (add --apply to write)
 *
 * Project: GCLOUD_PROJECT, default production (zebron-2b49f). For staging run
 * with GCLOUD_PROJECT=zebron-staging (gcloud sign-in, see openFirestore).
 */
import { readdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "zebron-2b49f";

/** One staging connection for a program and its translations. */
let stagingDb = null;

const COVERS = ["teal", "navy", "sunrise", "violet", "sky", "slate"];
const LEVELS = ["beginner", "intermediate", "advanced", "all"];
const TYPES = ["multiple-choice", "true-false", "multiple-select", "short-text", "numeric", "ordering"];
const DIFFICULTIES = ["easy", "medium", "hard"];
const BLOCK_TYPES = ["text", "tip", "check", "code", "video", "audio", "document", "image"];

/**
 * Seed one program folder.
 *
 * @param {object} options
 * @param {string} options.programName  shown as the quiz category, e.g. "Cybersecurity Program"
 * @param {string} options.courseTopic  the course catalog topic, e.g. "Cybersecurity"
 * @param {string} options.folder       absolute path of the folder with 01-….mjs content files
 * @param {string} options.idPrefix     course id prefix removed for question tags, e.g. "cybersecurity-"
 * @param {string} [options.quizType]   type of the course quizzes: "course" (default) or "skill" (listed on the
 *   Test Center's Skills page; a course's quiz.skillGroup and quiz.icon group and decorate it there)
 * @param {number} [options.examQuestions]  questions drawn for each course's final exam (default 20); every
 *   course needs at least that many, so learners don't see the same set on each attempt
 * @param {object|object[]} [options.certification]  one certification, or several (for example a Zebron
 *   certification and an external exam preparation track), over the program's courses in order:
 *   { id, title, credentialName, summary, description, preparesFor[], level, cover,
 *     exam: { questionsPerCourse, passMark, timeLimitMinutes, maxAttempts, cooldownDays }, validityYears }
 * @param {string} [options.language]  "en" or "fr": stored as language on the courses, quizzes and
 *   certifications (left out when not given, which the app reads as English)
 * @param {object[]} [options.translations]  bilingual programs: the same program in another language,
 *   [{ language: "fr", folder, programName, courseTopic?, certification? }]. The folder's files mirror
 *   this folder's (same order, same course and lesson ids). Course ids get "-<language>" added
 *   (quiz "<id>-fr-quiz", slug "<slug>-fr"), and each course stores translationOf (the id of the
 *   course it translates) and translations ({ en: id } on the French copy, { fr: "<id>-fr" } on the
 *   English one), so the app can offer "Lire en français / Read in English".
 * @param {boolean} [options.arrangeOptions]  mix the options of multiple-choice and multiple-select
 *   questions and of lesson Quick Checks, so the right answer is not always in the same place (course
 *   and certification exams show options in stored order). Deterministic: the same question gets the
 *   same arrangement on every run and in every language of a bilingual program.
 * @param {object[]} [options.twinOf]  internal: the courses a translation mirrors
 */
export async function seedProgram({ programName, courseTopic, folder, idPrefix, certification = null, quizType = "course", examQuestions = 20, language = "", translations = [], twinOf = null, twinLanguage = "en", arrangeOptions = false }) {
const certificationList = (Array.isArray(certification) ? certification : [certification]).filter(Boolean);
const PROGRAM_NAME = programName;
const args = new Set(process.argv.slice(2));
const CHECK_ONLY = args.has("--check");
const APPLY = args.has("--apply");
const OVERWRITE = args.has("--overwrite");

// ------------------------------------------------------------------
// Load and validate the content
// ------------------------------------------------------------------

const files = (await readdir(folder)).filter((name) => /^\d\d-.+\.mjs$/.test(name)).sort();
const courses = [];

for (const file of files) {
  courses.push((await import(pathToFileURL(join(folder, file)).href)).default);
}

const problems = [];
const problem = (course, message) => problems.push(`${course?.id ?? "?"}: ${message}`);

if (twinOf) {
  if (twinOf.length !== courses.length) problems.push(`${language}: ${courses.length} courses, but the original has ${twinOf.length}`);
  courses.forEach((course, index) => {
    const original = twinOf[index];
    if (!original || original.id !== course.id || original.order !== course.order) {
      problem(course, `does not mirror the original course ${original?.id ?? "?"} (same order and id expected)`);
      return;
    }
    const lessonIds = (item) => item.modules.flatMap((module) => module.lessons.map((lesson) => lesson.id)).join(",");
    if (lessonIds(original) !== lessonIds(course)) problem(course, `lesson ids differ from the original course`);
    if (original.questions.length !== course.questions.length) {
      problem(course, `${course.questions.length} questions, the original has ${original.questions.length}`);
    }
    // Same question, same type, topic and answer: a translation must not change what is right.
    course.questions.forEach((question, q) => {
      const source = original.questions[q];
      if (!source) return;
      const same = ["type", "topic", "difficulty", "correctAnswer", "numericAnswer"].every((key) => source[key] === question[key]);
      if (!same || source.options.length !== question.options.length || !!source.scenario !== !!question.scenario || !!source.vocabulary !== !!question.vocabulary) {
        problem(course, `question ${q + 1} differs from the original in type, topic, difficulty, options or answer`);
      }
    });
    const checks = (item) => item.modules.flatMap((module) => module.lessons.flatMap((lesson) => lesson.blocks.filter((block) => block.type === "check").map((block) => `${lesson.id}:${block.answer}:${block.options.length}`))).join(",");
    if (checks(original) !== checks(course)) problem(course, "Quick Checks differ from the original (count, options or answers)");
    course.translationOf = course.id;
    course.id = `${course.id}-${language}`;
    course.quiz = { ...course.quiz, slug: `${course.quiz.slug}-${language}` };
  });
}

for (const course of courses) {
  validateCourse(course);
}

let totalLessons = 0;
let totalQuestions = 0;

for (const course of courses) {
  const lessons = course.modules.flatMap((module) => module.lessons);
  totalLessons += lessons.length;
  totalQuestions += course.questions.length;
  const types = course.questions.reduce((counts, question) => ({ ...counts, [question.type]: (counts[question.type] ?? 0) + 1 }), {});
  console.log(
    `${String(course.order).padStart(2)}. ${course.title}: ${lessons.length} lessons, ${course.topics.length} topics, ` +
      `${course.questions.length} questions (${Object.entries(types).map(([type, count]) => `${count} ${type}`).join(", ")})`,
  );
}

console.log(`\n${courses.length} courses, ${totalLessons} lessons, ${totalQuestions} questions.`);

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
  process.exit(1);
}

console.log("Content is valid.");

// Translations are checked against the content as written, before options are arranged.
const asWritten = translations.length ? structuredClone(courses) : courses;

if (arrangeOptions) {
  const before = structuredClone(courses);
  for (const course of courses) arrangeCourse(course);
  // The right answers must keep their text wherever they moved.
  const rightTexts = (question) =>
    (question.correctAnswers ?? [question.correctAnswer]).map((id) => question.options.find((option) => option.id === id)?.text).sort().join("|");
  courses.forEach((course, c) => {
    course.questions.forEach((question, q) => {
      if (rightTexts(question) !== rightTexts(before[c].questions[q])) throw new Error(`${course.id} question ${q + 1}: arranging changed the right answer`);
    });
    const checks = (item) => item.modules.flatMap((module) => module.lessons.flatMap((lesson) => lesson.blocks.filter((block) => block.type === "check" && block.options).map((block) => block.options[block.answer])));
    if (checks(course).join("|") !== checks(before[c]).join("|")) throw new Error(`${course.id}: arranging changed a Quick Check answer`);
  });
  const positions = {};
  for (const course of courses) {
    for (const question of course.questions) {
      if (question.type === "multiple-choice") positions[question.correctAnswer] = (positions[question.correctAnswer] ?? 0) + 1;
    }
  }
  console.log(`Options arranged. Right answers of multiple-choice questions by position: ${Object.entries(positions).sort().map(([id, count]) => `${id.slice(-1).toUpperCase()} ${count}`).join(", ")}.`);
}

if (CHECK_ONLY) {
  await seedTranslations();
  return;
}

// ------------------------------------------------------------------
// Write
// ------------------------------------------------------------------

const { FieldValue } = await import("firebase-admin/firestore");
const db = await openFirestore();
const now = FieldValue.serverTimestamp();

console.log(`\nProject ${PROJECT_ID}${APPLY ? "" : " (dry run)"}\n`);

if (args.has("--update-programs")) {
  for (const item of certificationList) await seedCertification(item, true);
  // Only set program and step on courses that already exist (nothing else changes).
  for (const course of courses) {
    const ref = db.collection("courses").doc(course.id);
    if (!(await ref.get()).exists) {
      console.log(`skip   course ${course.id} (not created yet; run --apply first)`);
      continue;
    }
    console.log(`${APPLY ? "update" : "would "} course ${course.id}: program "${PROGRAM_NAME}", step ${course.order}`);
    if (APPLY) {
      await ref.update({ program: PROGRAM_NAME, programOrder: course.order, updatedAt: now });
    }
  }
  console.log(APPLY ? "\nDone." : "\nDry run only. Run again with --apply to write.");
  return;
}

for (const course of courses) {
  await seedQuiz(course);
  await seedCourse(course);
}
for (const item of certificationList) await seedCertification(item, OVERWRITE);

console.log(APPLY ? "\nDone." : "\nDry run only. Run again with --apply to write.");
await seedTranslations();

/** The same program in other languages (each a mirror folder). */
async function seedTranslations() {
  for (const translation of translations) {
    console.log(`\n=== ${translation.programName} (${translation.language}) ===\n`);
    await seedProgram({
      courseTopic,
      idPrefix,
      quizType,
      examQuestions,
      arrangeOptions,
      ...translation,
      translations: [],
      twinOf: asWritten,
      twinLanguage: language || "en",
    });
  }
}

// ------------------------------------------------------------------

/** certifications/{id}: the program's courses in order, with the exam rules. */
async function seedCertification(certification, replace) {
  const ref = db.collection("certifications").doc(certification.id);
  const existing = await ref.get();
  if (existing.exists && !replace) {
    console.log(`skip   certification ${certification.id} (already exists; pass --overwrite to replace)`);
    return;
  }
  // Explicit course list (for example the Cybersecurity courses plus this folder's), or this folder's courses.
  const pathCourses = certification.courses ?? courses.map((course) => ({ courseId: course.id, title: course.title }));
  console.log(`${APPLY ? "write " : "would "} certification ${certification.id}: ${pathCourses.length} courses in order${certification.kind === "exam-prep" ? `, ${certification.objectives?.length ?? 0} objectives mapped` : ""}`);
  if (!APPLY) {
    return;
  }
  await ref.set({
    title: certification.title,
    credentialName: certification.credentialName,
    summary: certification.summary ?? "",
    description: certification.description ?? "",
    preparesFor: certification.preparesFor ?? [],
    level: certification.level ?? "intermediate",
    cover: certification.cover ?? "navy",
    providerName: "Zebron",
    programName: PROGRAM_NAME,
    ...(language ? { language } : {}),
    ...(certification.translationOf ? { translationOf: certification.translationOf } : {}),
    organizationId: null,
    courses: pathCourses.map((course) => ({ courseId: course.courseId, organizationId: null, title: course.title })),
    // Industry exam preparation: vendor exam, official domains and the objective map.
    kind: certification.kind ?? "zebron",
    ...(certification.kind === "exam-prep"
      ? { vendor: certification.vendor, domains: certification.domains, objectives: certification.objectives }
      : {}),
    exam: {
      questionsPerCourse: 5,
      passMark: 75,
      timeLimitMinutes: 60,
      maxAttempts: 3,
      cooldownDays: 7,
      ...(certification.exam ?? {}),
    },
    validityYears: certification.validityYears ?? 3,
    status: "published",
    createdAt: existing.exists ? existing.get("createdAt") ?? now : now,
    updatedAt: now,
  });
}

function quizIdOf(course) {
  return `${course.id}-quiz`;
}

async function seedQuiz(course) {
  const quizId = quizIdOf(course);
  const quizRef = db.collection("quizzes").doc(quizId);
  const existing = await quizRef.get();

  // Platform quiz slugs must be unique.
  const sameSlug = await db.collection("quizzes").where("scope", "==", "platform").where("slug", "==", course.quiz.slug).get();
  if (sameSlug.docs.some((doc) => doc.id !== quizId)) {
    console.log(`skip   quiz ${course.quiz.slug} (another platform quiz already uses this slug)`);
    return;
  }

  if (existing.exists && !OVERWRITE) {
    console.log(`skip   quiz ${quizId} (already exists; pass --overwrite to replace)`);
    return;
  }

  console.log(`${APPLY ? "write " : "would "} quiz ${quizId}: ${course.topics.length} topics, ${course.questions.length} questions`);
  if (!APPLY) {
    return;
  }

  const batch = db.batch();
  const countsByTopic = course.questions.reduce((counts, question) => ({ ...counts, [question.topic]: (counts[question.topic] ?? 0) + 1 }), {});

  batch.set(quizRef, {
    organizationId: null,
    scope: "platform",
    accessType: "public",
    programId: null,
    programName: PROGRAM_NAME,
    ...(language ? { language } : {}),
    ...(course.translationOf ? { translationOf: `${course.translationOf}-quiz` } : {}),
    name: course.quiz.name,
    slug: course.quiz.slug,
    description: course.quiz.description,
    provider: "Zebron",
    type: quizType,
    ...(course.quiz.skillGroup ? { skillGroup: course.quiz.skillGroup } : {}),
    ...(course.quiz.icon ? { icon: course.quiz.icon } : {}),
    certificationCode: null,
    imageUrl: null,
    level: capitalize(course.level),
    tags: course.quiz.tags ?? [],
    active: true,
    questionCount: course.questions.length,
    createdAt: existing.exists ? existing.get("createdAt") ?? now : now,
    updatedAt: now,
  });

  // Topics: one per lesson, in lesson order.
  const topicIds = new Map();
  course.topics.forEach((topic, index) => {
    const topicId = `${quizId}--${topic.key}`;
    topicIds.set(topic.key, topicId);
    batch.set(db.collection("quizTopics").doc(topicId), {
      scope: "platform",
      organizationId: null,
      quizId,
      name: topic.name,
      slug: topic.key,
      description: topic.description,
      sortOrder: index,
      questionCount: countsByTopic[topic.key] ?? 0,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
  });

  // Questions.
  const keptQuestionIds = new Set();
  course.questions.forEach((question, index) => {
    const questionId = `${quizId}--q${String(index + 1).padStart(2, "0")}`;
    keptQuestionIds.add(questionId);
    const { topic, hint, scenario, vocabulary, ...fields } = question;
    batch.set(db.collection("quizQuestions").doc(questionId), {
      ...fields,
      scope: "platform",
      organizationId: null,
      quizId,
      topicId: topicIds.get(topic),
      hint: hint ?? null,
      tags: [course.id.startsWith(idPrefix) ? course.id.slice(idPrefix.length) : course.id, topic, ...(scenario ? ["scenario"] : []), ...(vocabulary ? ["vocabulary"] : [])],
      sourceType: "original",
      sourceReference: null,
      status: "published",
      importKey: questionId,
      createdAt: now,
      updatedAt: now,
    });
  });

  // On overwrite, remove topics and questions this program wrote before but no longer has.
  if (existing.exists) {
    const [oldTopics, oldQuestions] = await Promise.all([
      db.collection("quizTopics").where("quizId", "==", quizId).get(),
      db.collection("quizQuestions").where("quizId", "==", quizId).get(),
    ]);
    const keptTopicIds = new Set(topicIds.values());
    oldTopics.docs.filter((doc) => doc.id.startsWith(`${quizId}--`) && !keptTopicIds.has(doc.id)).forEach((doc) => batch.delete(doc.ref));
    oldQuestions.docs.filter((doc) => doc.id.startsWith(`${quizId}--`) && !keptQuestionIds.has(doc.id)).forEach((doc) => batch.delete(doc.ref));
  }

  await batch.commit();
}

async function seedCourse(course) {
  const courseRef = db.collection("courses").doc(course.id);
  const existing = await courseRef.get();

  if (existing.exists && !OVERWRITE) {
    console.log(`skip   course ${course.id} (already exists; pass --overwrite to replace)`);
    return;
  }

  let order = 0;
  const lessons = [];
  const modules = course.modules.map((module) => ({
    id: module.id,
    title: module.title,
    lessons: module.lessons.map((lesson) => {
      order += 1;
      lessons.push({ ...lesson, moduleId: module.id, order });
      return { id: lesson.id, title: lesson.title, minutes: lesson.minutes, hasCheck: lesson.blocks.some((block) => block.type === "check") };
    }),
  }));
  const estimatedMinutes = lessons.reduce((total, lesson) => total + lesson.minutes, 0);

  console.log(`${APPLY ? "write " : "would "} course ${course.id}: ${modules.length} modules, ${lessons.length} lessons, ${estimatedMinutes} min`);
  if (!APPLY) {
    return;
  }

  const batch = db.batch();
  batch.set(courseRef, {
    title: course.title,
    summary: course.summary,
    description: course.description,
    topic: courseTopic,
    program: PROGRAM_NAME,
    programOrder: course.order,
    ...(language ? { language } : {}),
    ...(course.translationOf ? { translationOf: course.translationOf } : {}),
    // Bilingual programs: the same course in the other language(s), for the app's language switch.
    ...(course.translationOf
      ? { translations: { [twinLanguage]: course.translationOf } }
      : translations.length
        ? { translations: Object.fromEntries(translations.map((item) => [item.language, `${course.id}-${item.language}`])) }
        : {}),
    level: course.level,
    cover: course.cover,
    outcomes: course.outcomes,
    skills: course.skills,
    modules,
    lessonCount: lessons.length,
    estimatedMinutes,
    finalExam: {
      quizId: quizIdOf(course),
      quizName: course.quiz.name,
      questionCount: Math.min(examQuestions, course.questions.length),
      passMark: 70,
      timeLimitMinutes: 30,
      maxAttempts: 3,
    },
    status: "published",
    providerName: "Zebron",
    authorId: "",
    authorName: "Zebron",
    organizationId: null,
    review: null,
    // The stars of the learners' reviews (functions/src/reviews.ts) survive a reload.
    ...(existing.exists && existing.get("rating") ? { rating: existing.get("rating") } : {}),
    createdAt: existing.exists ? existing.get("createdAt") ?? now : now,
    publishedAt: existing.exists ? existing.get("publishedAt") ?? now : now,
    updatedAt: now,
  });

  const keep = new Set(lessons.map((lesson) => lesson.id));
  if (existing.exists) {
    const current = await courseRef.collection("lessons").get();
    current.docs.filter((doc) => !keep.has(doc.id)).forEach((doc) => batch.delete(doc.ref));
  }

  for (const lesson of lessons) {
    batch.set(courseRef.collection("lessons").doc(lesson.id), {
      title: lesson.title,
      moduleId: lesson.moduleId,
      order: lesson.order,
      minutes: lesson.minutes,
      blocks: lesson.blocks,
      updatedAt: now,
    });
  }

  await batch.commit();
}

// ------------------------------------------------------------------
// Validation
// ------------------------------------------------------------------

function validateCourse(course) {
  if (!/^[a-z0-9-]{3,80}$/.test(course.id ?? "")) problem(course, "id must be lower-case letters, digits and dashes");
  if (!course.title || course.title.length > 200) problem(course, "title missing or too long");
  if ((course.summary ?? "").length > 400) problem(course, "summary over 400 characters");
  if (!LEVELS.includes(course.level)) problem(course, `level must be one of ${LEVELS.join(", ")}`);
  if (!COVERS.includes(course.cover)) problem(course, `cover must be one of ${COVERS.join(", ")}`);
  if (!course.quiz?.name || !/^[a-z0-9-]{3,80}$/.test(course.quiz?.slug ?? "")) problem(course, "quiz name or slug missing");

  const topicKeys = new Set(course.topics.map((topic) => topic.key));
  if (topicKeys.size !== course.topics.length) problem(course, "duplicate topic keys");

  const lessonIds = new Set();
  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      if (lessonIds.has(lesson.id)) problem(course, `duplicate lesson id ${lesson.id}`);
      lessonIds.add(lesson.id);
      if (!/^[a-z0-9-]{2,80}$/.test(lesson.id)) problem(course, `lesson id ${lesson.id} must be lower-case letters, digits and dashes`);
      if (lesson.blocks.length > 60) problem(course, `${lesson.id}: more than 60 blocks`);
      if (!lesson.blocks.some((block) => block.type === "check")) problem(course, `${lesson.id}: no quick check`);
      for (const block of lesson.blocks) {
        if (!BLOCK_TYPES.includes(block.type)) problem(course, `${lesson.id}: unknown block type ${block.type}`);
        if (block.type === "check" && !(block.answer >= 0 && block.answer < block.options.length)) {
          problem(course, `${lesson.id}: quick check answer out of range`);
        }
        if ((block.type === "text" || block.type === "tip") && !block.text) problem(course, `${lesson.id}: empty ${block.type} block`);
      }
    }
  }

  const seen = new Set();
  course.questions.forEach((question, index) => {
    const where = `question ${index + 1}`;
    if (!topicKeys.has(question.topic)) problem(course, `${where}: unknown topic ${question.topic}`);
    if (!TYPES.includes(question.type)) problem(course, `${where}: unknown type ${question.type}`);
    if (!DIFFICULTIES.includes(question.difficulty)) problem(course, `${where}: difficulty must be easy, medium or hard`);
    if (!question.question?.trim()) problem(course, `${where}: no text`);
    if (!question.explanation?.trim()) problem(course, `${where}: no explanation`);
    if (seen.has(question.question)) problem(course, `${where}: duplicate question`);
    seen.add(question.question);

    const ids = question.options.map((option) => option.id);
    if (question.options.some((option) => !option.text?.trim())) problem(course, `${where}: empty option`);
    if (new Set(question.options.map((option) => option.text.trim())).size !== question.options.length) {
      problem(course, `${where}: duplicate options`);
    }

    switch (question.type) {
      case "multiple-choice":
        if (ids.length < 3 || !ids.includes(question.correctAnswer)) problem(course, `${where}: needs 3+ options and a valid answer`);
        break;
      case "multiple-select":
        if (ids.length < 3 || !question.correctAnswers.length || question.correctAnswers.some((id) => !ids.includes(id))) {
          problem(course, `${where}: invalid multiple-select answers`);
        }
        if (question.correctAnswers.length === ids.length) problem(course, `${where}: every option is correct`);
        break;
      case "ordering":
        if (ids.length < 3) problem(course, `${where}: ordering needs 3+ steps`);
        break;
      case "short-text":
        if (!question.acceptedAnswers?.length) problem(course, `${where}: no accepted answers`);
        break;
      case "numeric":
        if (!Number.isFinite(question.numericAnswer)) problem(course, `${where}: no numeric answer`);
        break;
    }
  });

  for (const topic of course.topics) {
    const count = course.questions.filter((question) => question.topic === topic.key).length;
    if (count < 3) problem(course, `topic ${topic.key} has only ${count} questions`);
  }

  if (course.questions.length < examQuestions) {
    problem(course, `fewer than ${examQuestions} questions (the final exam draws ${examQuestions})`);
  }
}

/** Deterministic mix of options (see arrangeOptions); the key ties a question to its twins. */
function arrangeCourse(course) {
  const base = course.translationOf ?? course.id;
  course.questions.forEach((question, index) => {
    if (question.type !== "multiple-choice" && question.type !== "multiple-select") return;
    const order = permutation(question.options.length, `${base}:q${index}`);
    const oldIds = question.options.map((option) => option.id);
    const newIdOf = new Map(order.map((from, to) => [oldIds[from], oldIds[to]]));
    question.options = order.map((from, to) => ({ id: oldIds[to], text: question.options[from].text }));
    if (question.type === "multiple-choice") {
      question.correctAnswer = newIdOf.get(question.correctAnswer);
    } else {
      question.correctAnswers = question.correctAnswers.map((id) => newIdOf.get(id)).sort();
      question.correctAnswer = question.correctAnswers.join("|");
    }
  });
  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      lesson.blocks.forEach((block, blockIndex) => {
        if (block.type !== "check" || !Array.isArray(block.options)) return;
        const order = permutation(block.options.length, `${base}:${lesson.id}:${blockIndex}`);
        const options = order.map((from) => block.options[from]);
        block.answer = order.indexOf(block.answer);
        block.options = options;
      });
    }
  }
}

/** A permutation of 0..n-1 from a text seed (FNV-1a hash, then mulberry32). */
function permutation(n, seed) {
  let hash = 2166136261;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  let state = hash;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const order = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Production (default): the key file in GOOGLE_APPLICATION_CREDENTIALS.
 * GCLOUD_PROJECT=zebron-staging: signs in with `gcloud auth print-access-token`
 * (the token stays in memory; same as scripts/lib/seed-blog-posts.mjs), so the
 * production key is never used for staging.
 */
async function openFirestore() {
  if (PROJECT_ID === "zebron-staging") {
    stagingDb ??= await (async () => {
      const { execSync } = await import("node:child_process");
      const { createRequire } = await import("node:module");
      const { Firestore } = await import("firebase-admin/firestore");
      const require = createRequire(import.meta.url);
      const { OAuth2Client, GoogleAuth } = createRequire(require.resolve("google-gax"))("google-auth-library");
      const authClient = new OAuth2Client();
      authClient.setCredentials({ access_token: execSync("gcloud auth print-access-token", { encoding: "utf8", shell: true }).trim() });
      return new Firestore({ projectId: PROJECT_ID, auth: new GoogleAuth({ authClient, projectId: PROJECT_ID }) });
    })();
    return stagingDb;
  }
  const { initializeApp, applicationDefault, getApps } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  if (!getApps().length) initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
  return getFirestore();
}

function capitalize(value) {
  return value === "all" ? "All levels" : value.charAt(0).toUpperCase() + value.slice(1);
}
} // end seedProgram
