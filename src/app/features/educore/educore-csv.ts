import { parseCsv, readDate } from '../inventory/inventory-csv';
import { LIMITS, PupilForm, SchoolClass } from './educore-model';

/** Pupils from a spreadsheet saved as CSV, with English or French column names. The server checks every line again. */
export type PupilRow = PupilForm & { line: number; classId: string };
export interface FileProblem { line: number; text: string; params: Record<string, string | number> }
export interface PupilFile { rows: PupilRow[]; problems: FileProblem[]; ignored: string[] }

const COLUMNS = [
  { key: 'lastName', en: 'Name', fr: 'Nom', also: ['last name', 'surname', 'family name', 'nom de famille', 'noms'] },
  { key: 'firstName', en: 'First name', fr: 'Prénom', also: ['first names', 'given name', 'prenoms'] },
  { key: 'class', en: 'Class', fr: 'Classe', also: ['form', 'salle'] },
  { key: 'number', en: 'Number', fr: 'Matricule', also: ['pupil number', 'student number', 'numero', 'no', 'n'] },
  { key: 'birthDate', en: 'Date of birth', fr: 'Date de naissance', also: ['birth date', 'born', 'ne le', 'nee le', 'ne e le'] },
  { key: 'sex', en: 'Sex', fr: 'Sexe', also: ['gender', 'genre'] },
  { key: 'guardianName', en: 'Parent', fr: 'Parent', also: ['parent s name', 'guardian', 'nom du parent', 'tuteur'] },
  { key: 'guardianPhone', en: 'Parent’s telephone', fr: 'Téléphone du parent', also: ['telephone', 'phone', 'tel', 'parent telephone', 'telephone parent'] },
] as const;
type Key = (typeof COLUMNS)[number]['key'];

const plain = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const SEXES: Record<string, 'F' | 'M'> = { f: 'F', fille: 'F', female: 'F', girl: 'F', feminin: 'F', m: 'M', male: 'M', boy: 'M', garcon: 'M', g: 'M', masculin: 'M' };

/** The empty file to fill in, with an example line, for Excel (byte order mark, semicolons in French). */
export function pupilTemplate(language: string, classes: readonly SchoolClass[]): string {
  const french = language === 'fr';
  const example = [french ? 'EXEMPLE' : 'EXAMPLE', french ? 'À effacer' : 'Delete me', classes[0]?.name ?? '6e A', '', '31/01/2014', 'F', '', ''];
  const cells = [COLUMNS.map((column) => (french ? column.fr : column.en)), example];
  return `\ufeff${cells.map((row) => row.map((cell) => (/[;,"\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(french ? ';' : ',')).join('\r\n')}\r\n`;
}

/** Reads the file. `classId` is used for lines that name no class. */
export function readPupils(text: string, classes: readonly SchoolClass[], classId: string): PupilFile {
  const [header = [], ...lines] = parseCsv(text);
  const columns = header.map((title) => COLUMNS.find((column) => [column.en, column.fr, ...column.also].some((name) => plain(name) === plain(title)))?.key ?? null);
  const file: PupilFile = { rows: [], problems: [], ignored: header.filter((title, index) => title && !columns[index]) };
  if (!columns.includes('lastName')) {
    file.problems.push({ line: 1, text: 'The first line must name the columns, with at least a column “Name”.', params: {} });
    return file;
  }
  const filled = lines.map((cells, index) => ({ cells, line: index + 2 })).filter(({ cells }) => cells.some(Boolean));
  if (filled.length > LIMITS.importRows) {
    file.problems.push({ line: LIMITS.importRows + 2, text: 'A file holds at most {max} pupils. Split it.', params: { max: LIMITS.importRows } });
    return file;
  }
  for (const { cells, line } of filled) {
    const value = (key: Key) => cells[columns.indexOf(key)] ?? '';
    // The example line of the template, left in.
    if (/^(EXEMPLE|EXAMPLE)$/.test(value('lastName'))) continue;
    const named = value('class');
    const found = named ? classes.find((item) => plain(item.name) === plain(named))?.id : classId;
    const birthDate = readDate(value('birthDate'));
    const sex = value('sex') ? SEXES[plain(value('sex'))] : '';
    if (!value('lastName')) file.problems.push({ line, text: 'The name is missing.', params: {} });
    else if (!found) file.problems.push({ line, text: named ? 'The class “{name}” is not in the current school year.' : 'The class is missing.', params: { name: named } });
    else if (birthDate === null) file.problems.push({ line, text: '“{value}” is not a date such as 31/01/2014.', params: { value: value('birthDate') } });
    else if (sex === undefined) file.problems.push({ line, text: 'Write F or M for the sex, or nothing.', params: {} });
    else {
      file.rows.push({
        line, classId: found, number: value('number'), lastName: value('lastName'), firstName: value('firstName'), birthDate, sex,
        guardianName: value('guardianName'), guardianPhone: value('guardianPhone'),
      });
    }
  }
  return file;
}
