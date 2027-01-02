/**
 * Writes docs/KIDS-RIDDLES-TO-CHECK.md from src/app/features/kids/riddles.ts:
 * every riddle in both languages, for the person (a teacher) who checks them.
 *   node scripts/kids-riddles-sheet.mjs
 */
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';

const { outputFiles } = await build({ entryPoints: ['src/app/features/kids/riddles.ts'], bundle: true, format: 'esm', write: false });
const { RIDDLES } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
const lines = [
  '# Riddles to check / Devinettes à vérifier', '',
  'Made by `scripts/kids-riddles-sheet.mjs`: do not edit by hand. The right answer is in bold. For each riddle, please check: is there only one right answer, is it true, is it right for the age, and is the language good? Write the number and the correction.', '',
  'La bonne réponse est en gras. Pour chaque devinette, vérifiez : une seule bonne réponse, juste, adaptée à l’âge, et bien écrite. Notez le numéro et la correction.',
];
for (const ages of ['4-7', '8-12']) {
  lines.push('', `## ${ages}`, '');
  RIDDLES.forEach((riddle, i) => {
    if (riddle.ages !== ages) return;
    lines.push(`### ${i + 1}`, '');
    for (const language of ['en', 'fr']) {
      const [ask, answer, wrong1, wrong2, hint, why] = riddle[language];
      lines.push(`- ${language.toUpperCase()}: ${ask} **${answer}** / ${wrong1} / ${wrong2}. ${language === 'en' ? "Hint:" : "Indice :"} ${hint} ${language === 'en' ? "Explanation:" : "Explication :"} ${why}`);
    }
    lines.push('');
  });
}
writeFileSync('docs/KIDS-RIDDLES-TO-CHECK.md', lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n');
console.log(`${RIDDLES.length} riddles`);
