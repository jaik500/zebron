import { CiClass, ItemType, StoreLocation } from './inventory-model';

/**
 * CSV import (ZEB-INV-ARC-001, phase 1): reads a spreadsheet saved as CSV
 * with English or French column names, and checks each row before anything is
 * sent. The server checks everything again.
 */

/** One row to send: the fields of the item, with the line in the file. */
export type ImportRow = Record<string, unknown> & { line: number; name: string };

export interface ImportCheck {
  rows: ImportRow[];
  problems: { line: number; text: string; params: Record<string, string | number> }[];
  /** Columns that were not recognised. */
  ignored: string[];
}

export const MAX_IMPORT = 2000;

/** Splits CSV text (comma, semicolon or tab; quoted fields; Excel's byte order mark). */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\ufeff/, '');
  const firstLine = source.split(/\r?\n/, 1)[0] ?? '';
  const count = (character: string) => firstLine.split(character).length;
  const separator = [';', '\t', ','].reduce((best, item) => (count(item) > count(best) ? item : best), ',');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (quoted) {
      if (character !== '"') field += character;
      else if (source[index + 1] === '"') {
        field += '"';
        index++;
      } else quoted = false;
    } else if (character === '"' && !field.trim()) {
      quoted = true;
      field = '';
    } else if (character === separator) {
      row.push(field);
      field = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && source[index + 1] === '\n') index++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += character;
  }
  if (field || row.length) rows.push([...row, field]);
  return rows.map((cells) => cells.map((cell) => cell.trim()));
}

const plain = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** The columns of the template, in order, with the names people may use. */
export const IMPORT_COLUMNS: { key: string; en: string; fr: string; also: string[] }[] = [
  { key: 'type', en: 'Type', fr: 'Type', also: ['category', 'categorie'] },
  { key: 'name', en: 'Name', fr: 'Nom', also: ['item', 'article', 'description', 'designation', 'model', 'modele'] },
  { key: 'tag', en: 'Tag', fr: 'Étiquette', also: ['asset tag', 'numero d etiquette', 'code'] },
  { key: 'serial', en: 'Serial number', fr: 'Numéro de série', also: ['serial', 'serie', 'n de serie', 'sn', 's n'] },
  { key: 'location', en: 'Location', fr: 'Lieu', also: ['site', 'store', 'office', 'emplacement', 'bureau', 'magasin'] },
  { key: 'cost', en: 'Cost', fr: 'Coût', also: ['price', 'prix', 'valeur', 'amount', 'montant'] },
  { key: 'currency', en: 'Currency', fr: 'Devise', also: ['monnaie'] },
  { key: 'purchasedAt', en: 'Bought on', fr: 'Acheté le', also: ['purchase date', 'date d achat', 'purchased'] },
  { key: 'supplier', en: 'Supplier', fr: 'Fournisseur', also: [] },
  { key: 'warrantyEnd', en: 'Warranty ends', fr: 'Fin de garantie', also: ['warranty', 'garantie'] },
  { key: 'insuranceEnd', en: 'Insurance ends', fr: "Fin d'assurance", also: ['insurance', 'assurance'] },
  { key: 'vendor', en: 'Vendor', fr: 'Éditeur', also: ['publisher'] },
  { key: 'version', en: 'Version', fr: 'Version', also: [] },
  { key: 'seats', en: 'Seats', fr: 'Postes', also: ['licences', 'places'] },
  { key: 'provider', en: 'Provider', fr: 'Opérateur', also: ['operator'] },
  { key: 'reference', en: 'Reference', fr: 'Référence', also: ['ref'] },
  { key: 'startDate', en: 'Starts', fr: 'Début', also: ['start date', 'date de debut'] },
  { key: 'endDate', en: 'Ends', fr: 'Fin', also: ['end date', 'date de fin', 'expiry', 'expiration'] },
  { key: 'notes', en: 'Notes', fr: 'Remarques', also: ['note', 'comments', 'commentaires'] },
];

const DATES = ['purchasedAt', 'warrantyEnd', 'insuranceEnd', 'startDate', 'endDate'];

/** 2026-01-31, 31/01/2026, 31-01-2026 or 31.01.2026 (day first, as in Cameroon). null: not a date. */
export function readDate(text: string): string | null {
  if (!text) return '';
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  let parts = match ? [match[1], match[2], match[3]] : null;
  if (!parts) {
    match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
    parts = match ? [match[3], match[2], match[1]] : null;
  }
  if (!parts) return null;
  const date = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
  const time = Date.parse(`${date}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date ? date : null;
}

/** "450 000", "450,000", "1 250,50", "450000 FCFA". null: not a number. */
export function readAmount(text: string): number | null | undefined {
  let value = text.replace(/fcfa|xaf|usd|eur|[€$\s\u00a0\u202f]/gi, '');
  if (!value) return undefined;
  // A comma or dot followed by one or two last digits is the decimal mark; the others group thousands.
  const decimals = /[.,](\d{1,2})$/.exec(value);
  value = decimals ? `${value.slice(0, decimals.index).replace(/[.,]/g, '')}.${decimals[1]}` : value.replace(/[.,]/g, '');
  return /^-?\d+(\.\d+)?$/.test(value) ? Number(value) : null;
}

function findType(types: ItemType[], text: string): ItemType | undefined {
  const wanted = plain(text);
  return types.find((type) => type.active && [type.name.en, type.name.fr, type.id, type.tagPrefix].some((name) => name && plain(name) === wanted));
}

/** Turns the file into rows to send. `storeId` is used for equipment whose row has no location. */
export function checkImport(text: string, types: ItemType[], stores: Pick<StoreLocation, 'id' | 'name'>[], storeId: string): ImportCheck {
  const [head = [], ...body] = parseCsv(text);
  const ignored: string[] = [];
  const columns = head.map((title) => {
    const wanted = plain(title);
    const column = IMPORT_COLUMNS.find((item) => [item.en, item.fr, ...item.also].some((name) => plain(name) === wanted));
    const field = column ? null : types.flatMap((type) => type.fields).find((item) => [item.label.en, item.label.fr].some((name) => plain(name) === wanted));
    if (!column && !field && title) ignored.push(title);
    return column?.key ?? (field ? `custom.${field.key}` : '');
  });
  const problems: ImportCheck['problems'] = [];
  const rows: ImportRow[] = [];
  const tags = new Map<string, number>();
  if (!columns.includes('type') || !columns.includes('name')) {
    return { rows, ignored, problems: [{ line: 1, text: 'The first line must name the columns, with at least Type and Name.', params: {} }] };
  }
  if (body.length > MAX_IMPORT) {
    return { rows, ignored, problems: [{ line: 1, text: 'At most {max} rows in one file.', params: { max: MAX_IMPORT } }] };
  }
  body.forEach((cells, index) => {
    if (!cells.some(Boolean)) return;
    const line = index + 2;
    const problem = (message: string, params: Record<string, string | number> = {}) => problems.push({ line, text: message, params });
    const get = (key: string) => (columns.includes(key) ? (cells[columns.indexOf(key)] ?? '') : '');
    const before = problems.length;
    const type = findType(types, get('type'));
    if (!type) problem('Unknown type “{type}”.', { type: get('type') });
    if (get('name').length < 2) problem('The name is missing.');
    const row: ImportRow = { line, name: get('name'), typeId: type?.id ?? '', custom: {} };
    for (const key of ['tag', 'serial', 'supplier', 'vendor', 'version', 'provider', 'reference', 'notes']) if (get(key)) row[key] = get(key);
    for (const key of DATES) {
      const date = readDate(get(key));
      if (date === null) problem('“{value}” is not a date. Use 31/01/2027 or 2027-01-31.', { value: get(key) });
      else if (date) row[key] = date;
    }
    for (const key of ['cost', 'seats']) {
      const amount = readAmount(get(key));
      if (amount === null || (amount ?? 0) < 0) problem('“{value}” is not a number.', { value: get(key) });
      else if (amount !== undefined) row[key] = amount;
    }
    const currency = get('currency').toUpperCase().replace('FCFA', 'XAF');
    if (currency) row['currency'] = currency;
    const place = get('location');
    const store = place ? stores.find((item) => plain(item.name) === plain(place)) : undefined;
    if (place && !store) problem('Unknown location “{location}”. Add it under Rules first.', { location: place });
    const needsPlace: CiClass[] = ['equipment', 'network'];
    if (type && needsPlace.includes(type.class)) {
      row['storeId'] = store?.id ?? storeId;
      if (!row['storeId'] && type.class === 'equipment' && !place) problem('The location is missing.');
    }
    if (row['tag']) {
      const tag = String(row['tag']).toUpperCase().replace(/\s+/g, '-');
      const first = tags.get(tag);
      if (first) problem('The tag {tag} is also on line {line}.', { tag, line: first });
      else tags.set(tag, line);
    }
    columns.forEach((column, position) => {
      if (!column.startsWith('custom.') || !cells[position]) return;
      const key = column.slice(7);
      const field = type?.fields.find((item) => item.key === key);
      if (!field) return;
      const cell = cells[position];
      const value = field.type === 'date' ? readDate(cell) : field.type === 'number' ? readAmount(cell) : field.type === 'yesno' ? /^(yes|oui|true|vrai|1|x)$/i.test(cell) : cell;
      if (value === null) problem('“{value}” cannot be used for “{field}”.', { value: cell, field: field.label.en });
      else (row['custom'] as Record<string, unknown>)[key] = value;
    });
    if (problems.length === before) rows.push(row);
  });
  return { rows, problems, ignored };
}

/** The file to fill in: the column names and two examples. */
export function importTemplate(language: string, types: ItemType[], stores: Pick<StoreLocation, 'name'>[]): string {
  const french = language === 'fr';
  const type = (id: string) => types.find((item) => item.id === id);
  const nameOf = (id: string, fallback: string) => {
    const found = type(id);
    return found ? (french ? found.name.fr : found.name.en) : fallback;
  };
  const place = stores[0]?.name ?? '';
  const examples: Record<string, string>[] = [
    { type: nameOf('laptop', 'Laptop'), name: 'HP ProBook 450', serial: '5CD1234XYZ', location: place, cost: '450000', currency: 'XAF', purchasedAt: '2026-01-15', warrantyEnd: '2027-01-15' },
    { type: nameOf('licence', 'Licence'), name: 'Microsoft 365', vendor: 'Microsoft', seats: '10', startDate: '2026-01-01', endDate: '2026-12-31' },
  ];
  const quote = (value: string) => (/[";\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
  const lines = [IMPORT_COLUMNS.map((column) => (french ? column.fr : column.en)), ...examples.map((example) => IMPORT_COLUMNS.map((column) => example[column.key] ?? ''))];
  // Semicolons and the byte order mark: Excel in French opens it in columns, with accents.
  return `\ufeff${lines.map((line) => line.map(quote).join(';')).join('\r\n')}\r\n`;
}
