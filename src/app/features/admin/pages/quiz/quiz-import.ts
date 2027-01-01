import { Text2 } from '../../../quiz/quiz.model';
import { parseCsv } from '../../../inventory/inventory-csv';
import { EditedQuestion, QuizLimits } from './quiz-admin.model';

/** Questions of a weekly quiz from a spreadsheet saved as CSV. They only fill the form: the server checks them again when the draft is saved. */
export interface ImportedQuestion extends EditedQuestion { line: number }
export interface QuizFile {
  questions: ImportedQuestion[];
  /** Nothing can be imported. */
  error: string;
  /** To complete or look at, by line of the file. */
  notes: { line: number; text: string }[];
  ignored: string[];
}

/** The longest text the form and the server keep. */
const LONGEST = { question: 400, choice: 160, explanation: 600 };
const LANGUAGES = [['en', 'English'], ['fr', 'French']] as const;
const EXAMPLE = /^EXAMPLE\b/;

const plain = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const clean = (value: string) => value.replace(/\s+/g, ' ').trim();
const empty = (): Text2 => ({ en: '', fr: '' });

/** "Choice 2 (French)" or "Choix 2 (français)" gives "choice2.fr"; null for a column that is not ours. */
function columnOf(title: string): string | null {
  const name = plain(title);
  if (/^(right|correct) (answer|choice)$|^answer$|^(bonne )?reponse$/.test(name)) return 'answer';
  const found = /^(question|explanation|explication|(?:choice|choix) ?(\d+)) (?:in |en )?(english|anglais|en|french|francais|fr)$/.exec(name);
  if (!found) return null;
  const part = found[2] ? `choice${+found[2]}` : found[1] === 'question' ? 'question' : 'explanation';
  return `${part}.${/^(english|anglais|en)$/.test(found[3]) ? 'en' : 'fr'}`;
}

/** The model file, with two example lines that the import leaves out. */
export function questionTemplate(limits: QuizLimits): string {
  const numbers = Array.from({ length: limits.choices.max }, (_, index) => index + 1);
  const header = ['Question (English)', 'Question (French)', ...numbers.flatMap((n) => [`Choice ${n} (English)`, `Choice ${n} (French)`]), 'Right answer', 'Explanation (English)', 'Explanation (French)'];
  const line = (question: Text2, choices: [string, string][], answer: number, explanation: Text2) =>
    [question.en, question.fr, ...numbers.flatMap((n) => choices[n - 1] ?? ['', '']), String(answer), explanation.en, explanation.fr];
  const rows = [
    header,
    line({ en: 'EXAMPLE, left out: Which is the longest river in Cameroon?', fr: 'EXEMPLE : Quel est le plus long fleuve du Cameroun ?' },
      [['The Wouri', 'Le Wouri'], ['The Sanaga', 'La Sanaga'], ['The Nyong', 'Le Nyong'], ['The Benue', 'La Bénoué']], 2,
      { en: 'The right answer is the number of the choice: here, choice 2.', fr: 'La Sanaga est le plus long fleuve du Cameroun.' }),
    line({ en: 'EXAMPLE, left out: Water boils at 100 °C at sea level.', fr: 'EXEMPLE : L’eau bout à 100 °C au niveau de la mer.' },
      [['True', 'Vrai'], ['False', 'Faux']], 1,
      { en: 'True or false: fill in two choices only.', fr: 'Plus on monte, plus l’eau bout à basse température.' }),
  ];
  return `\ufeff${rows.map((row) => row.map((cell) => (/[;,"\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(',')).join('\r\n')}\r\n`;
}

/** The text of a file: UTF-8, or what Excel writes for plain "CSV" on Windows. */
export function readText(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** Reads the file. A question with a missing part is kept, with a note: it can be completed in the form. */
export function readQuestions(text: string, limits: QuizLimits): QuizFile {
  const file: QuizFile = { questions: [], error: '', notes: [], ignored: [] };
  if (text.startsWith('PK')) return { ...file, error: 'This is an Excel file. In Excel, choose File → Save as → “CSV UTF-8”, then choose that file here.' };

  const [header = [], ...lines] = parseCsv(text);
  const columns = header.map(columnOf);
  file.ignored = header.filter((title, index) => title && !columns[index]);
  if (!columns.includes('question.en') && !columns.includes('question.fr')) {
    return { ...file, error: 'The first line must name the columns, as in the model file: “Question (English)”, “Question (French)”…' };
  }
  const twice = columns.find((column, index) => column && columns.indexOf(column) !== index);
  if (twice) return { ...file, error: `The column “${header[columns.lastIndexOf(twice)]}” is there twice.` };
  const most = Math.max(limits.choices.max, ...columns.map((column) => +(/^choice(\d+)/.exec(column ?? '')?.[1] ?? 0)));

  lines.forEach((cells, index) => {
    const line = index + 2;
    const cell = (column: string) => clean(cells[columns.indexOf(column)] ?? '');
    if (!cells.some(Boolean) || EXAMPLE.test(cell('question.en'))) return;
    const note = (text: string) => file.notes.push({ line, text });
    const read = (column: string, max: number, name: string): Text2 => {
      const value = empty();
      for (const [key, language] of LANGUAGES) {
        value[key] = cell(`${column}.${key}`);
        if (value[key].length > max) {
          value[key] = value[key].slice(0, max);
          note(`${name} in ${language} was longer than ${max} characters and has been cut.`);
        }
      }
      return value;
    };

    const question = read('question', LONGEST.question, 'The question');
    if (!question.en || !question.fr) note('The question is missing in English or in French.');

    // Empty choices are left out, so each keeps the number it has in the file.
    const numbered = Array.from({ length: most }, (_, i) => ({ number: i + 1, text: read(`choice${i + 1}`, LONGEST.choice, `Choice ${i + 1}`) })).filter(({ text }) => text.en || text.fr);
    const kept = numbered.slice(0, limits.choices.max);
    if (numbered.length > kept.length) note(`A question has ${limits.choices.max} choices at most: the others are left out.`);
    if (kept.length < limits.choices.min) note(`Write at least ${limits.choices.min} choices.`);
    if (kept.some(({ text }) => !text.en || !text.fr)) note('A choice is missing in English or in French.');
    for (const [key, language] of LANGUAGES) {
      const words = kept.map(({ text }) => text[key].toLowerCase()).filter(Boolean);
      if (new Set(words).size !== words.length) note(`Two choices are the same in ${language}.`);
    }

    const typed = cell('answer');
    const number = /^\d+$/.test(typed) ? +typed : /^[a-z]$/i.test(typed) ? typed.toLowerCase().charCodeAt(0) - 96 : 0;
    const answer = kept.findIndex((choice) => choice.number === number);
    if (!typed) note('The right answer is missing.');
    else if (answer < 0) note(`The right answer “${typed}” is not the number of a choice.`);
    else if (kept.some(({ text }, i) => i !== answer && [text.en, text.fr].some((words) => words.toLowerCase() === typed.toLowerCase()))) {
      note(`The right answer “${typed}” was read as choice number ${number}, “${kept[answer].text.en || kept[answer].text.fr}”. Another choice says “${typed}”: check it.`);
    }

    const explanation = read('explanation', LONGEST.explanation, 'The explanation');
    if (!explanation.en || !explanation.fr) note('The explanation is missing in English or in French.');

    const choices = kept.map(({ text }) => text);
    while (choices.length < limits.choices.min) choices.push(empty());
    file.questions.push({ line, text: question, choices, answer, explanation });
  });
  if (!file.questions.length) file.error = 'There is no question in this file. The example lines are left out.';
  return file;
}

/** Whether anything is typed in a question. */
export const isWritten = (question: EditedQuestion): boolean =>
  [question.text, question.explanation, ...question.choices].some((item) => item.en || item.fr);

/** The questions of the form after the import: empty ones make room, and a question already there is not added twice. */
export function withImported<T extends EditedQuestion>(
  current: readonly T[], incoming: readonly EditedQuestion[], replace: boolean, limits: QuizLimits,
): { questions: (T | EditedQuestion)[]; added: number; skipped: number; tooMany: boolean } {
  const words = (question: EditedQuestion) => clean(question.text.en || question.text.fr).toLowerCase();
  const questions: (T | EditedQuestion)[] = replace ? [] : current.filter(isWritten);
  const before = questions.length;
  const seen = new Set(questions.map(words).filter(Boolean));
  for (const { text, choices, answer, explanation } of incoming) {
    const key = words({ text, choices, answer, explanation });
    if (key && seen.has(key)) continue;
    seen.add(key);
    questions.push({ text, choices, answer, explanation });
  }
  const added = questions.length - before;
  const tooMany = questions.length > limits.questions.max;
  while (questions.length < limits.questions.min) {
    questions.push({ text: empty(), choices: Array.from({ length: limits.choices.start }, empty), answer: -1, explanation: empty() });
  }
  return { questions, added, skipped: incoming.length - added, tooMany };
}
