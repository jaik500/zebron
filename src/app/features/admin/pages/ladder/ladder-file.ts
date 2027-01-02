import { parseCsv } from '../../../inventory/inventory-csv';
import { Text2 } from '../../../quiz/quiz.model';

/** A question of Risk It or Keep It as Admin sends and receives it; the right answer is the first choice. */
export interface BankQuestion {
  id: string;
  round: number;
  subject: string;
  text: Text2;
  choices: Text2[];
  why: Text2;
  withdrawn?: boolean;
}

/** The names in functions/src/ladder-core.ts. */
export const SUBJECT_NAMES: Readonly<Record<string, string>> = {
  general: 'General knowledge', cameroon: 'Cameroon', africa: 'Africa', world: 'Geography', science: 'Science',
  maths: 'Mathematics', technology: 'Technology', history: 'History', sport: 'Sport', language: 'Language',
};
const PARTS = ['Question', 'Right answer', 'Wrong answer 1', 'Wrong answer 2', 'Wrong answer 3', 'Explanation'] as const;
const COLUMNS = ['Number', 'Round', 'Subject', ...PARTS.flatMap((part) => [`${part} (English)`, `${part} (French)`])];
const plain = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The questions as a spreadsheet: for a teacher to check and correct, and to load again. */
export function bankFile(questions: readonly BankQuestion[]): string {
  const both = (text: Text2 | undefined) => [text?.en ?? '', text?.fr ?? ''];
  const rows = questions.map((item) => [
    item.id, String(item.round), SUBJECT_NAMES[item.subject] ?? item.subject, ...both(item.text), ...[0, 1, 2, 3].flatMap((i) => both(item.choices[i])), ...both(item.why),
  ]);
  return `\ufeff${[COLUMNS, ...rows].map((row) => row.map((cell) => (/[;,"\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(',')).join('\r\n')}\r\n`;
}

/** Reads the spreadsheet. What is missing in a question is said by the server, which checks the whole list. */
export function readBank(text: string): { questions: BankQuestion[]; error: string } {
  const failed = (error: string) => ({ questions: [], error });
  if (text.startsWith('PK')) return failed('This is an Excel file. In Excel, choose File → Save as → “CSV UTF-8”, then choose that file here.');
  const [header = [], ...lines] = parseCsv(text);
  const at = new Map(header.map((title, index) => [plain(title), index]));
  const missing = COLUMNS.filter((title) => !at.has(plain(title)));
  if (missing.length) return failed(`These columns are missing: ${missing.join(', ')}.`);
  const questions = lines.filter((cells) => cells.some((cell) => cell.trim())).map((cells) => {
    const cell = (title: string) => (cells[at.get(plain(title)) ?? -1] ?? '').replace(/\s+/g, ' ').trim();
    const both = (part: string): Text2 => ({ en: cell(`${part} (English)`), fr: cell(`${part} (French)`) });
    const subject = cell('Subject');
    return {
      id: cell('Number'), round: Number(cell('Round')), subject: Object.keys(SUBJECT_NAMES).find((key) => plain(SUBJECT_NAMES[key]) === plain(subject)) ?? subject,
      text: both('Question'), choices: [both('Right answer'), ...[1, 2, 3].map((n) => both(`Wrong answer ${n}`))].filter((choice, index) => index === 0 || choice.en || choice.fr), why: both('Explanation'),
    };
  });
  return questions.length ? { questions, error: '' } : failed('There is no question in this file.');
}
