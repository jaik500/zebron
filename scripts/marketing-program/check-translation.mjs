/**
 * Check that every French course file (fr/NN-….mjs) matches its English twin:
 * same lesson ids and block types, same quick-check answers, same questions
 * in the same order (type, topic, difficulty, answer key, option count).
 *   node scripts/marketing-program/check-translation.mjs
 */
import { readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

process.env.ZEBRON_NO_BALANCE = "1";
const here = dirname(fileURLToPath(import.meta.url));
const files = (await readdir(here)).filter((name) => /^\d\d-.+\.mjs$/.test(name)).sort();
const load = async (path) => (await import(pathToFileURL(path).href)).default;
const problems = [];
for (const file of files) {
  const en = await load(join(here, file));
  let fr;
  try { fr = await load(join(here, "fr", file)); } catch { problems.push(`${file}: no French file`); continue; }
  const p = (message) => problems.push(`${file}: ${message}`);
  if (en.id !== fr.id || en.order !== fr.order || en.level !== fr.level) p("id, order or level differ");
  if (en.topics.map((t) => t.key).join() !== fr.topics.map((t) => t.key).join()) p("topic keys differ");
  const lessons = (course) => course.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleId: m.id })));
  const el = lessons(en), fl = lessons(fr);
  if (el.length !== fl.length) p(`lessons ${el.length} vs ${fl.length}`);
  el.forEach((lesson, i) => {
    const other = fl[i];
    if (!other) return;
    if (lesson.id !== other.id || lesson.moduleId !== other.moduleId || lesson.minutes !== other.minutes) p(`lesson ${lesson.id}: id, module or minutes differ`);
    if (lesson.blocks.map((b) => b.type).join() !== other.blocks.map((b) => b.type).join()) p(`lesson ${lesson.id}: block types differ`);
    lesson.blocks.forEach((b, j) => {
      const o = other.blocks[j];
      if (b.type === "check" && o?.type === "check" && (b.answer !== o.answer || b.options.length !== o.options.length)) p(`lesson ${lesson.id} check ${j}: answer or options differ`);
    });
  });
  if (en.questions.length !== fr.questions.length) p(`questions ${en.questions.length} vs ${fr.questions.length}`);
  en.questions.forEach((q, i) => {
    const o = fr.questions[i];
    if (!o) return;
    const key = (x) => [x.type, x.topic, x.difficulty, x.correctAnswer, x.options.length, x.numericAnswer ?? ""].join("/");
    if (key(q) !== key(o)) p(`question ${i + 1}: ${key(q)} vs ${key(o)}`);
  });
}
console.log(problems.length ? `${problems.length} problem(s):\n- ${problems.join("\n- ")}` : `All ${files.length} French files match their English twins.`);
process.exit(problems.length ? 1 : 0);
